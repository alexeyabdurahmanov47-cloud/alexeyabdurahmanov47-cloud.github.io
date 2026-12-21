/* SpaceRent — 3D-глобус и карта на одном движке (d3-geo, ортографическая проекция).
   Далеко — глобус с границами стран; ближе — подробные берега и границы (worldHigh),
   области выбранной страны, города и ценники. */
{
const RM = matchMedia('(prefers-reduced-motion: reduce)');
// Натуральные цвета суши: пустыни, степи, лёд, тропики, тайга — по стране и широте
const DESERT = new Set('DZ LY EG SD ML NE TD MR EH SA YE OM AE QA KW BH IQ JO IR AF PK TM UZ NA BW ER DJ SO AU IL PS'.split(' '));
const STEPPE = new Set('KZ MN SY TN MA KG TJ AZ AM ES TR CN ZA ZW AR'.split(' '));
const POLAR = new Set('GL AQ SJ'.split(' '));
const TROPIC = new Set('BR CO PE VE EC BO GY SR GF PY IN BD MM TH LA KH VN MY ID PH PG CD CG CM GA GQ CF NG GH CI LR SL GN GW SN UG RW BI KE TZ MZ MG AO ZM MW LK MX GT HN NI CR PA CU DO HT JM'.split(' '));
function landColor(f) {
 const cc = f.props.cc, lat = Math.abs(f.props.c[1]);
 if (POLAR.has(cc)) return '#eef3f7';
 if (DESERT.has(cc)) return lat > 30 && cc === 'AU' ? '#c9b27a' : '#d6bb80';
 if (cc === 'RU' || cc === 'CA') return '#5f8650';
 if (STEPPE.has(cc)) return '#b3a868';
 if (TROPIC.has(cc)) return '#3f8a3e';
 if (lat >= 66) return '#a9ab8e';
 if (lat >= 55) return '#557f4b';
 if (lat >= 35) return '#6c9a4e';
 if (lat >= 15) return '#93a458';
 return '#43893f';
}

class Globe {
 constructor(canvas, o = {}) {
  this.c = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
  this.rot = o.rot || [-60, -30]; this.k = o.k || 1; this.dirty = true;
  this.auto = !!o.auto; this.idle = 0; this.last = performance.now();
  this.hover = null; this.selCC = null; this.pins = []; this.points = []; this.active = null; this.mark = null;
  this.world = null; this.hi = null; this.regions = null;
  this.stars = Array.from({length: 320}, () => [Math.random(), Math.random(), Math.random() * 1.4 + .2, Math.random()]);
  this.pr = d3.geoOrthographic().clipAngle(90).precision(.35);
  // Кэш неподвижного слоя (океан, суша, подписи): пины рисуются поверх без перерисовки карты
  this.bc = document.createElement('canvas'); this.bctx = this.bc.getContext('2d');
  this.path = d3.geoPath(this.pr, this.bctx); this.key = ''; this.ver = 0;
  this.onScreen = true; this.paused = false; this.lastDraw = 0; this.wasMoving = false; this.lastWheel = 0;
  new IntersectionObserver(es => { this.onScreen = es[es.length - 1].isIntersecting; if (this.onScreen) this.dirty = true; }).observe(canvas);
  this.grat = d3.geoGraticule10();
  this.ptr = new Map(); this.moved = 0;
  new ResizeObserver(() => this.resize()).observe(canvas);
  this.bind(); this.resize();
  const loop = t => { this.tick(t); this.raf = requestAnimationFrame(loop); };
  this.raf = requestAnimationFrame(loop);
 }
 resize() {
  const r = this.c.getBoundingClientRect(), d = window.PERF && PERF.lite ? 1 : Math.min(devicePixelRatio || 1, 1.5);
  this.W = r.width; this.H = r.height; this.d = d;
  for (const [cv, cx] of [[this.c, this.ctx], [this.bc, this.bctx]]) { cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); cx.setTransform(d, 0, 0, d, 0, 0); }
  this.key = ''; this.dirty = true;
 }
 get R() { return Math.min(this.W, this.H) / 2 * (typeof this.o.fill === 'function' ? this.o.fill() : (this.o.fill || .86)); }
 setup(k = this.k, rot = this.rot) {
  const cx = this.W * (typeof this.o.cx === 'function' ? this.o.cx() : (this.o.cx ?? .5)), cy = this.H * (typeof this.o.cy === 'function' ? this.o.cy() : (this.o.cy ?? .5));
  this.pr.scale(this.R * k).translate([cx, cy]).rotate([rot[0], rot[1], 0]).clipExtent([[-10, -10], [this.W + 10, this.H + 10]]);
 }
 bind() {
  const c = this.c;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); this.ptr.set(e.pointerId, [e.offsetX, e.offsetY]); this.moved = 0; this.stop(); this.idle = 0; });
  c.addEventListener('pointermove', e => {
   const p = this.ptr.get(e.pointerId);
   if (!p) { this.hq = [e.offsetX, e.offsetY]; return; }
   const dx = e.offsetX - p[0], dy = e.offsetY - p[1];
   if (this.ptr.size === 2) {
    const [a, b] = [...this.ptr.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
    this.ptr.set(e.pointerId, [e.offsetX, e.offsetY]);
    const [a2, b2] = [...this.ptr.values()]; const d1 = Math.hypot(a2[0] - b2[0], a2[1] - b2[1]);
    if (d0 > 0) this.zoomBy(d1 / d0);
    this.moved += 10; return;
   }
   this.ptr.set(e.pointerId, [e.offsetX, e.offsetY]); this.moved += Math.abs(dx) + Math.abs(dy);
   const s = 57.3 / (this.R * this.k);
   this.rot = [this.rot[0] + dx * s, Math.max(-89, Math.min(89, this.rot[1] - dy * s))];
   this.dirty = true; this.idle = 0;
  });
  const up = e => { const was = this.ptr.has(e.pointerId); this.ptr.delete(e.pointerId); if (was && this.moved < 5 && e.type === 'pointerup') this.click(e.offsetX, e.offsetY); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.dirty = true; } this.o.onHover?.(null); });
  c.addEventListener('wheel', e => { e.preventDefault(); this.stop(); this.zoomBy(Math.exp(-e.deltaY * .0016)); this.idle = 0; this.lastWheel = performance.now(); }, {passive: false});
  c.addEventListener('keydown', e => {
   const m = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6]}[e.key];
   if (m) { e.preventDefault(); this.rot = [this.rot[0] - m[0] / this.k, Math.max(-89, Math.min(89, this.rot[1] - m[1] / this.k))]; this.dirty = true; this.idle = 0; }
   if (e.key === '+' || e.key === '=') this.zoomBy(1.4);
   if (e.key === '-') this.zoomBy(1 / 1.4);
  });
 }
 zoomBy(f) { this.k = Math.max(this.o.minK || .8, Math.min(900, this.k * f)); this.dirty = true; }
 stop() { this.anim = null; }
 fly(lon, lat, k, dur = 1400) {
  const r0 = this.rot.slice(), k0 = this.k; let tl = -lon;
  while (tl - r0[0] > 180) tl -= 360; while (tl - r0[0] < -180) tl += 360;
  const r1 = [tl, -lat];
  if (RM.matches || dur < 5) { this.rot = r1; this.k = k; this.dirty = true; return; }
  const lk0 = Math.log(k0), lk1 = Math.log(k), dist = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
  const dip = Math.min(1.6, dist / 50) * (Math.max(k0, k) > 2 ? 1 : 0);
  this.anim = {t0: performance.now(), dur, f: t => {
   const e = d3.easeCubicInOut(t);
   this.rot = [r0[0] + (r1[0] - r0[0]) * e, r0[1] + (r1[1] - r0[1]) * e];
   const lin = lk0 + (lk1 - lk0) * e, bump = -4 * t * (1 - t) * Math.min(dip, Math.max(0, Math.min(lk0, lk1)) + .3);
   this.k = Math.exp(lin + bump);
  }};
  this.idle = 0;
 }
 fitFeature(f, dur) {
  const c = f.props.c;
  const save = [this.rot, this.k]; this.setup(1, [-c[0], -c[1]]);
  this.pr.clipExtent(null);
  const b = this.path.bounds(f), w = b[1][0] - b[0][0], h = b[1][1] - b[0][1];
  this.rot = save[0]; this.k = save[1];
  const vw = this.W * (this.o.fitW || .84), vh = this.H * .8;
  const k = Math.max(1, Math.min(260, Math.min(vw / Math.max(w, 1), vh / Math.max(h, 1))));
  this.fly(c[0], c[1], k, dur);
 }
 kmView() { return this.W * 6371 / (this.R * this.k); }
 center() { return [-this.rot[0], -this.rot[1]]; }
 visible(lon, lat) { return d3.geoDistance([lon, lat], this.center()) < 1.52; }
 viewAngle() { return Math.min(Math.PI / 2, Math.hypot(this.W, this.H) / 2 / (this.R * this.k)) + .03; }
 inView(f, va, ce) { return d3.geoDistance(f.props.c, ce) - f.props.r < va; }
 setActive(it) { if (it !== this.active) { this.active = it; this.activeT = performance.now(); this.dirty = true; } }
 tick(t) {
  const dt = Math.min(64, t - this.last); this.last = t; this.idle += dt;
  if (!this.onScreen || this.paused || document.hidden || this.W <= 0) return;
  if (this.hq) { this.hoverAt(this.hq[0], this.hq[1]); this.hq = null; }
  let spin = false;
  if (this.anim) { const a = this.anim, p = Math.min(1, (t - a.t0) / a.dur); a.f(p); this.dirty = true; if (p >= 1) this.anim = null; }
  else if (this.auto && !RM.matches && this.idle > 5000 && !this.ptr.size && this.k < 1.6) { this.rot[0] += dt * .006; this.dirty = true; spin = true; }
  if (this.o.pulse && this.active && t - (this.activeT || 0) < 1600) this.dirty = true;
  const moving = !!this.anim || this.ptr.size > 0 || t - this.lastWheel < 180;
  if (!moving && this.wasMoving) { this.key = ''; this.dirty = true; }
  this.moving = moving || spin;
  if (spin && t - this.lastDraw < (window.PERF && PERF.lite ? 66 : 33)) return; // фоновое вращение — 30 кадров/с
  if (this.dirty) { this.dirty = false; this.lastDraw = t; this.wasMoving = moving; this.draw(t); }
 }
 hoverAt(x, y) {
  if (!this.world) return;
  this.setup(); const ll = this.pr.invert([x, y]);
  let hit = null;
  const pin = this.pinAt(x, y);
  if (!pin && ll && d3.geoDistance(ll, this.center()) < 1.57) hit = this.world.find(f => d3.geoDistance(f.props.c, ll) <= f.props.r + .01 && d3.geoContains(f, ll)) || null;
  this.c.style.cursor = pin || this.cityAt(x, y) ? 'pointer' : '';
  const cc = hit ? hit.props.cc : null;
  if (cc !== this.hover) { this.hover = cc; this.dirty = true; }
  this.o.onHover?.(hit, x, y);
 }
 pinAt(x, y) { for (let i = this.pins.length - 1; i >= 0; i--) { const p = this.pins[i]; if (x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return p; } return null; }
 click(x, y) {
  const p = this.pinAt(x, y);
  if (p) { if (p.items.length === 1 && this.o.onPin) return this.o.onPin(p.items[0]); this.fly(p.lon, p.lat, Math.min(900, this.k * 3)); return; }
  this.setup(); const ll = this.pr.invert([x, y]);
  if (!ll || d3.geoDistance(ll, this.center()) > 1.57) return;
  if (this.o.onPoint) return this.o.onPoint(ll);
  if (this.o.onCity) { const c = this.cityAt(x, y); if (c) return this.o.onCity(c); }
  const f = this.world && this.world.find(f => d3.geoDistance(f.props.c, ll) <= f.props.r + .01 && d3.geoContains(f, ll));
  if (f && this.o.onCountry) this.o.onCountry(f);
 }
 cityAt(x, y) { for (const c of this.cityDrawn || []) if (Math.hypot(c.x - x, c.y - y) < 12) return c.c; return null; }
 draw(t) {
  this.setup();
  const W = this.W, H = this.H;
  const key = [this.rot[0].toFixed(4), this.rot[1].toFixed(4), this.k.toFixed(5), W, H, this.selCC, this.hover, this.world ? this.world.length : 0, this.hi ? 1 : 0, this.regions ? this.regions.length : 0, this.mark && this.mark.join(), this.ver].join('|');
  if (key !== this.key) { this.key = key; this.pr.precision(this.moving ? 1.5 : .35); this.drawBase(); }
  const ctx = this.ctx;
  ctx.clearRect(0, 0, W, H); ctx.drawImage(this.bc, 0, 0, W, H);
  this.drawPins(ctx, t);
 }
 drawBase() {
  const ctx = this.bctx, W = this.W, H = this.H;
  const R = this.R * this.k, [cx, cy] = this.pr.translate(), k = this.k, mapMode = k > 3;
  const ce = this.center(), va = this.viewAngle();
  ctx.clearRect(0, 0, W, H);
  if (this.o.stars !== false && R < W * 2 && !(window.PERF && PERF.lite)) { for (const s of this.stars) { ctx.globalAlpha = .2 + .6 * s[3]; ctx.fillStyle = s[3] > .85 ? '#ffe9a8' : s[3] > .7 ? '#bcd3ff' : '#eef2f8'; ctx.fillRect(s[0] * W, s[1] * H, s[2], s[2]); } ctx.globalAlpha = 1; }
  if (R < W * 3) {
   const g = ctx.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.18);
   g.addColorStop(0, 'rgba(110,170,255,.55)'); g.addColorStop(1, 'rgba(110,170,255,0)');
   ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, 7); ctx.fill();
  }
  // Океан
  if (mapMode) ctx.fillStyle = '#1f5a9e';
  else { const oc = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .05, cx, cy, R); oc.addColorStop(0, '#3d86d6'); oc.addColorStop(.55, '#1f5aa6'); oc.addColorStop(1, '#0b2a63'); ctx.fillStyle = oc; }
  ctx.beginPath(); this.path({type: 'Sphere'}); ctx.fill();
  if (k < 8) { ctx.strokeStyle = 'rgba(200,225,255,.10)'; ctx.lineWidth = 1; ctx.beginPath(); this.path(this.grat); ctx.stroke(); }
  // Суша: подробная карта при приближении
  const feats = (mapMode && this.hi) ? this.hi : this.world;
  if (feats) {
   const vis = feats.filter(f => this.inView(f, va, ce));
   for (const f of vis) {
    const cc = f.props.cc, sel = cc && cc === this.selCC, hov = cc && cc === this.hover;
    ctx.beginPath(); this.path(f);
    ctx.fillStyle = f.props.col ||= landColor(f); ctx.fill();
    if (sel || hov) { ctx.fillStyle = sel ? 'rgba(255,210,63,.22)' : 'rgba(255,255,255,.2)'; ctx.fill(); }
   }
   ctx.strokeStyle = mapMode ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = mapMode ? 1.1 : .7;
   ctx.beginPath(); for (const f of vis) this.path(f); ctx.stroke();
   // Области выбранной страны
   if (this.regions && k > 1.8 && !(this.moving && this.regions.length > 40)) {
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(.5, (k - 1.8) * .22) + ')'; ctx.lineWidth = .8; ctx.setLineDash([4, 3]);
    ctx.beginPath(); for (const f of this.regions) if (this.inView(f, va, ce)) this.path(f); ctx.stroke(); ctx.setLineDash([]);
   }
   const sf = this.selCC && feats.find(f => f.props.cc === this.selCC);
   if (sf) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = mapMode ? 2.4 : 1.6; ctx.beginPath(); this.path(sf); ctx.stroke(); }
  }
  if (R < W * 3) {
   const sh = ctx.createRadialGradient(cx + R * .3, cy + R * .35, R * .2, cx, cy, R * 1.02);
   sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(2,8,30,.55)');
   ctx.fillStyle = sh; ctx.beginPath(); this.path({type: 'Sphere'}); ctx.fill();
  }
  this.labels(ctx, va, ce);
  if (this.mark) { const p = this.proj(this.mark[0], this.mark[1]); if (p) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(p[0], p[1] - 14, 8, Math.PI, 0); ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#05070b'; ctx.beginPath(); ctx.arc(p[0], p[1] - 14, 3, 0, 7); ctx.fill(); } }
  if (this.o.scale !== false && mapMode) this.scaleBar(ctx);
 }
 scaleBar(ctx) {
  const km = this.kmView() / this.W; // км на пиксель
  const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], target = 110 * km;
  const v = nice.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a), px = v / km;
  const x = this.W - px - 18, y = this.H - 18;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 5); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '700 12px Manrope,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(v + ' km', x + px / 2, y - 4);
 }
 proj(lon, lat) { if (!this.visible(lon, lat)) return null; const p = this.pr([lon, lat]); if (!p || p[0] < -40 || p[1] < -40 || p[0] > this.W + 40 || p[1] > this.H + 40) return null; return p; }
 labels(ctx, va, ce) {
  const k = this.k, used = [];
  const free = (x, y, w, h) => { for (const u of used) if (x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]) return false; used.push([x, y, w, h]); return true; };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  this.cityDrawn = [];
  // Города
  const cities = this.o.cities ? this.o.cities() : [];
  for (const c of cities) {
   if (!(c.cap || k > 2.6)) continue;
   const p = this.proj(c.lon, c.lat); if (!p) continue;
   const big = k > 12;
   ctx.fillStyle = '#05070b'; ctx.beginPath(); ctx.arc(p[0], p[1], (c.cap ? 4.5 : 3.6) + (big ? 1 : 0), 0, 7); ctx.fill();
   ctx.fillStyle = c.cap ? '#ffd23f' : '#ffffff'; ctx.beginPath(); ctx.arc(p[0], p[1], (c.cap ? 3 : 2.3) + (big ? 1 : 0), 0, 7); ctx.fill();
   this.cityDrawn.push({x: p[0], y: p[1], c});
   if (k > 2.6) {
    ctx.font = `${c.cap ? 800 : 700} ${big ? 15 : 12}px Manrope,sans-serif`;
    const w = ctx.measureText(c.name).width + 10;
    if (free(p[0] - w / 2, p[1] - 24, w, 18)) { ctx.fillStyle = 'rgba(5,8,16,.75)'; ctx.beginPath(); ctx.roundRect(p[0] - w / 2, p[1] - 24, w, 18, 6); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillText(c.name, p[0], p[1] - 15); }
   }
  }
  // Области
  if (this.regions && k > 3.2 && !this.moving) {
   ctx.font = `600 ${k > 15 ? 13 : 11}px Manrope,sans-serif`;
   for (const f of this.regions) {
    if (f.props.area * k * k * this.R * this.R < 1500) continue;
    const p = this.proj(f.props.c[0], f.props.c[1]); if (!p) continue;
    const nm = f.props.name, w = ctx.measureText(nm).width;
    if (!free(p[0] - w / 2, p[1] - 7, w, 14)) continue;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,20,10,.45)'; ctx.strokeText(nm, p[0], p[1]); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(nm, p[0], p[1]);
   }
  }
  // Страны
  if (this.world && k < 40) {
   for (const f of this.world) {
    const cc = f.props.cc, on = cc && (cc === this.selCC || cc === this.hover);
    const a = f.props.area * k * k * this.R * this.R; if (a < (k > 2 ? 900 : 2600) && !on) continue;
    if (k > 3.2 && cc === this.selCC && this.regions) continue;
    const p = this.proj(f.props.c[0], f.props.c[1]); if (!p) continue;
    const nm = this.o.name ? this.o.name(f) : f.props.name;
    ctx.font = `800 ${Math.min(18, 10 + k * 1.1)}px Manrope,sans-serif`;
    const w = ctx.measureText(nm).width;
    if (!free(p[0] - w / 2, p[1] - 9, w, 18)) continue;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(5,10,25,.7)'; ctx.strokeText(nm.toUpperCase(), p[0], p[1]);
    ctx.fillStyle = on ? '#ffd23f' : '#ffffff'; ctx.fillText(nm.toUpperCase(), p[0], p[1]);
   }
  }
 }
 drawPins(ctx, t) {
  this.pins = [];
  if (this.k < (this.o.pinK ?? 0)) return;
  const pts = this.points, cell = 78, grid = new Map();
  for (const it of pts) {
   const p = this.proj(it.lon, it.lat); if (!p) continue;
   const key = Math.floor(p[0] / cell) + ':' + Math.floor(p[1] / cell);
   let g = grid.get(key); if (!g) grid.set(key, g = {x: 0, y: 0, items: [], lon: 0, lat: 0});
   g.items.push(it); g.x += p[0]; g.y += p[1]; g.lon += it.lon; g.lat += it.lat;
  }
  const act = this.active;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const arr = [...grid.values()].sort((a, b) => a.items.includes(act) - b.items.includes(act));
  for (const g of arr) {
   const n = g.items.length; g.x /= n; g.y /= n; g.lon /= n; g.lat /= n;
   const on = act && g.items.includes(act);
   const bounce = on && !RM.matches ? Math.abs(Math.sin(t / 170)) * 7 : 0;
   const label = n === 1 ? this.o.price(g.items[0]) : n + ' · ' + this.o.price(g.items.reduce((m, x) => x.usd < m.usd ? x : m, g.items[0]), true);
   ctx.font = `800 ${on ? 15 : n === 1 ? 13 : 12}px Manrope,sans-serif`;
   const w = ctx.measureText(label).width + (on ? 24 : 18), h = on ? 32 : 26, x = g.x - w / 2, y = g.y - h - 6 - bounce;
   ctx.fillStyle = on ? '#ffd23f' : n === 1 ? '#ffffff' : '#cfe0ff';
   if (on) { ctx.shadowColor = 'rgba(255,210,63,.7)'; ctx.shadowBlur = 16; } ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
   ctx.beginPath(); ctx.moveTo(g.x - 5, y + h - 1); ctx.lineTo(g.x, y + h + 6); ctx.lineTo(g.x + 5, y + h - 1); ctx.fill();
   ctx.fillStyle = '#05070b'; ctx.fillText(label, g.x, y + h / 2 + .5);
   this.pins.push({x0: x, x1: x + w, y0: y, y1: y + h + 6, items: g.items, lon: g.lon, lat: g.lat});
  }
 }
}

// GeoJSON → признаки с центром, площадью и угловым радиусом (для быстрого отсечения невидимого)
function prepGeo(json) {
 const out = [];
 for (const f of (json && json.features) || []) {
  const g = f.geometry; if (!g || !g.coordinates) continue;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
  if (!polys) continue;
  const fixed = polys.map(p => d3.geoArea({type: 'Polygon', coordinates: p}) > 2 * Math.PI ? p.map(r => r.slice().reverse()) : p);
  const feat = {type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: fixed}, props: {name: (f.properties && f.properties.name) || '', cc: ((f.properties && f.properties.id) || f.id || '').toString()}};
  let best = fixed[0], ba = -1, tot = 0;
  for (const p of fixed) { const a = d3.geoArea({type: 'Polygon', coordinates: p}); tot += a; if (a > ba) { ba = a; best = p; } }
  feat.props.c = d3.geoCentroid({type: 'Polygon', coordinates: best}); feat.props.area = ba;
  let r = 0; for (const p of fixed) for (const pt of p[0]) { const d = d3.geoDistance(pt, feat.props.c); if (d > r) r = d; }
  feat.props.r = r;
  out.push(feat);
 }
 return out;
}

window.Globe = Globe; window.prepGeo = prepGeo;
}
