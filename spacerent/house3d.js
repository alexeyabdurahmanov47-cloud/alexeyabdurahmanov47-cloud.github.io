/* SpaceRent — 3D-рендеры домов для карточек (Three.js).
   Дорогие (дом, вилла) — целый участок с домом, забором, садом и бассейном.
   Доступные (квартира, студия, комната) — многоэтажка, нужная квартира подсвечена.
   Каждый объект строится из своего зерна (seed), поэтому все разные. */
{
const LOADS = {};
window.loadScript = src => LOADS[src] ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete LOADS[src]; rej(new Error('load ' + src)); }; document.head.appendChild(s); });
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const RW = 800, RH = 520;
let T, ren, ready, live = null, owned = false, wantOwn = false;
const cache = new Map(), queue = []; let busy = false;

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const range = (r, a, b) => a + r() * (b - a);

async function init() {
 if (ready) return ready;
 ready = (async () => {
  await loadScript(THREE_URL); T = THREE;
  // Пробуем несколько вариантов: на слабых видеокартах и после сбоя GPU помогает режим без сглаживания
  const opts = [{antialias: true}, {antialias: false}, {antialias: false, powerPreference: 'low-power'}, {antialias: false, precision: 'mediump', powerPreference: 'low-power'}];
  let err;
  for (const o of opts) { const c = document.createElement('canvas'); c.width = RW; c.height = RH; try { ren = new T.WebGLRenderer({canvas: c, preserveDrawingBuffer: true, ...o}); err = null; break; } catch (e) { err = e; } }
  if (err) { ready = null; throw err; }
  setupRen(ren); ren.setPixelRatio(1); ren.setSize(RW, RH, false);
 })();
 return ready;
}
function setupRen(r) { r.shadowMap.enabled = !(window.PERF && PERF.lite); r.shadowMap.type = T.PCFShadowMap; r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; }

// ---------- Текстуры ----------
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
function facade(r, o) {
 // o: {wall, glass, frame, cols, floors, winW, winH, lit, style, door}
 const cw = 48, fh = 56;
 return canvasTex(o.cols * cw, o.floors * fh, (g, w, h) => {
  g.fillStyle = o.wall; g.fillRect(0, 0, w, h);
  if (o.style === 'brick') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
  if (o.style === 'panel') { g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2; for (let x = 0; x <= w; x += cw * 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += fh) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
  if (o.style === 'band') { for (let y = 0; y < h; y += fh) { g.fillStyle = o.glass; g.fillRect(0, y + fh * .22, w, fh * .6); } }
  for (let f = 0; f < o.floors; f++) for (let c = 0; c < o.cols; c++) {
   if (o.style === 'band') { if (r() < o.lit) { g.fillStyle = 'rgba(255,210,140,.85)'; g.fillRect(c * cw + 4, f * fh + fh * .26, cw - 8, fh * .52); } g.fillStyle = o.frame; g.fillRect(c * cw, f * fh + fh * .22, 2, fh * .6); continue; }
   if (o.door && f === o.floors - 1 && c === o.door) { g.fillStyle = '#3b2a20'; g.fillRect(c * cw + cw * .25, f * fh + fh * .2, cw * .5, fh * .8); g.fillStyle = '#c9a24a'; g.fillRect(c * cw + cw * .66, f * fh + fh * .55, 3, 3); continue; }
   if (o.shop && f === o.floors - 1) { const sg = g.createLinearGradient(0, f * fh, 0, f * fh + fh); sg.addColorStop(0, '#9fc4d6'); sg.addColorStop(1, '#2a3a44'); g.fillStyle = '#2b2f33'; g.fillRect(c * cw, f * fh + fh * .12, cw, fh * .88); g.fillStyle = r() < o.lit + .25 ? '#ffe2a8' : sg; g.fillRect(c * cw + 3, f * fh + fh * .3, cw - 6, fh * .68); if (c % 3 === 0) { g.fillStyle = o.sign[c % o.sign.length]; g.fillRect(c * cw, f * fh + fh * .12, cw * 3, fh * .14); } continue; }
   const ww = cw * o.winW, wh = fh * o.winH, x = c * cw + (cw - ww) / 2, y = f * fh + (fh - wh) / 2;
   g.fillStyle = o.frame; g.fillRect(x - 3, y - 3, ww + 6, wh + 6);
   const lit = r() < o.lit;
   const gr = g.createLinearGradient(x, y, x, y + wh);
   if (lit) { gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(1, '#f2a65a'); } else { gr.addColorStop(0, o.glass); gr.addColorStop(1, '#1b2a33'); }
   g.fillStyle = gr; g.fillRect(x, y, ww, wh);
   g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, ww * .35, wh);
   g.fillStyle = o.frame; g.fillRect(x + ww / 2 - 1, y, 2, wh);
   if (o.shutters) { g.fillStyle = o.shutters; g.fillRect(x - 3 - ww * .32, y - 2, ww * .3, wh + 4); g.fillRect(x + ww + 3 + ww * .02, y - 2, ww * .3, wh + 4); }
   if (o.sill) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 5, y + wh + 3, ww + 10, 3); }
  }
 });
}
function skyTex(r, top, mid, bot, sunX, cloudA) { return canvasTex(512, 256, (g, w, h) => {
 const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.6, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h);
 const sx = sunX * w, sy = h * .72, sg = g.createRadialGradient(sx, sy, 2, sx, sy, h * .7); sg.addColorStop(0, 'rgba(255,245,220,.75)'); sg.addColorStop(.25, 'rgba(255,230,180,.25)'); sg.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h);
 for (let i = 0; i < 9; i++) { const cx = r() * w, cy = h * (.15 + r() * .45), cw = 40 + r() * 90; for (let j = 0; j < 6; j++) { const x = cx + (r() - .5) * cw, y = cy + (r() - .5) * 12, rr = 10 + r() * 22; const cg = g.createRadialGradient(x, y, 1, x, y, rr); cg.addColorStop(0, `rgba(255,255,255,${cloudA})`); cg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, rr * 1.8, rr, 0, 0, 7); g.fill(); } }
}); }
function stripeTex(r, base) { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,30,0,.06)'; g.fillRect(i * 32, 0, 32, h); } for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,40,0'},${r() * .07})`; g.fillRect(r() * w, r() * h, 2, 3); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
function waterTex(r) { return canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5fd4ef'); gr.addColorStop(1, '#1f9fcf'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 40; i++) { g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.bezierCurveTo(x + 10, y - 6, x + 20, y + 6, x + 32, y); g.stroke(); } }); }
function aoTex() { return canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
function grassTex(r, base) { const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,40,0'},${r() * .08})`; g.fillRect(r() * w, r() * h, 2, 3); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }

// ---------- Сцена ----------
const LIGHTS = {
 noon: {sky: ['#5b9be0', '#a9d0f5', '#e8f2fb'], sun: '#fff6e8', si: 2.4, sh: [30, 60, 20], hemi: ['#cfe6ff', '#6b6b55', .55], lit: .04, fog: '#cfe3f3'},
 morning: {sky: ['#6fa3d6', '#c8dcef', '#f6e8d6'], sun: '#ffe7c4', si: 2.1, sh: [-45, 32, 25], hemi: ['#dbe8ff', '#6d6450', .55], lit: .06, fog: '#e4e4e0'},
 golden: {sky: ['#3f5f8f', '#e9a86a', '#f7d2a0'], sun: '#ffb46b', si: 2.2, sh: [50, 18, -10], hemi: ['#ffd9b0', '#4f4030', .45], lit: .35, fog: '#e8b88a'},
 dusk: {sky: ['#151d3f', '#5a4a7a', '#e08c64'], sun: '#ff9a6a', si: .9, sh: [-50, 10, 30], hemi: ['#8c8cc8', '#2a2430', .45], lit: .7, fog: '#5a4a6a'}};

function climate(lat) { const a = Math.abs(lat); return a < 24 ? 'tropic' : a > 50 ? 'cold' : a < 38 ? 'warm' : 'temperate'; }

function build(L) {
 const r = rng((L.seed || 1) * 2654435761 % 4294967296 + 11);
 const scene = new T.Scene(), M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: .85}, o));
 const add = (geo, mat, x, y, z, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
 const box = (w, h, d, mat, x, y, z, cast) => add(new T.BoxGeometry(w, h, d), mat, x, y, z, cast);
 const cl = climate(L.lat || 40);
 const lt = LIGHTS[pick(r, cl === 'cold' ? ['noon', 'morning', 'golden', 'dusk'] : ['noon', 'noon', 'morning', 'golden', 'golden', 'dusk'])];
 scene.background = skyTex(r, ...lt.sky, lt.sh[0] > 0 ? .78 : .22, lt === LIGHTS.dusk ? .25 : .7);
 scene.fog = new T.Fog(lt.fog, 90, 260);
 const hemi = new T.HemisphereLight(lt.hemi[0], lt.hemi[1], lt.hemi[2]); scene.add(hemi);
 const sun = new T.DirectionalLight(lt.sun, lt.si); sun.position.set(...lt.sh); sun.castShadow = true;
 sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 200}); sun.shadow.bias = -.0005; sun.shadow.radius = 3; scene.add(sun);
 const fill = new T.DirectionalLight(lt.hemi[0], .35); fill.position.set(-lt.sh[0], 20, -lt.sh[2]); scene.add(fill);
 const aoM = new T.MeshBasicMaterial({map: aoTex(), transparent: true, depthWrite: false});
 const ao = (w, d, x, z) => { const m = new T.Mesh(new T.PlaneGeometry(w * 1.35, d * 1.35), aoM); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); scene.add(m); };
 const bush = (x, z, s = 1) => { const c = M(pick(r, ['#3f7a3a', '#4a8a40', '#2f6a35'])); add(new T.IcosahedronGeometry(.7 * s, 1), c, x, .5 * s, z); if (r() < .5) for (let i = 0; i < 4; i++) add(new T.SphereGeometry(.12, 6, 4), M(pick(r, ['#ff6b8a', '#ffd23f', '#ffffff', '#c86bff'])), x + range(r, -.6, .6), .9 * s, z + range(r, -.6, .6), false); };
 const grassC = cl === 'tropic' ? '#4f8a3a' : cl === 'warm' ? '#7c8f4a' : cl === 'cold' ? '#5d7a4f' : '#5f8f45';
 const grass = M('#ffffff', {map: grassTex(r, grassC)}); grass.map.repeat.set(30, 30);
 add(new T.PlaneGeometry(600, 600), grass, 0, 0, 0, false).rotation.x = -Math.PI / 2;

 const tree = (x, z, s = 1) => {
  const kind = cl === 'tropic' ? (r() < .75 ? 'palm' : 'round') : cl === 'cold' ? (r() < .7 ? 'pine' : 'round') : (r() < .25 ? 'pine' : 'round');
  const bark = M('#6b4a32');
  if (kind === 'palm') {
   const h = range(r, 6, 10) * s; const tr = add(new T.CylinderGeometry(.18, .3, h, 6), bark, x, h / 2, z); tr.rotation.z = range(r, -.12, .12);
   const leaf = M('#3f8f3a');
   for (let i = 0; i < 7; i++) { const l = add(new T.ConeGeometry(.5, 4.2 * s, 4), leaf, x, h, z); l.rotation.z = Math.PI / 2.4; l.rotation.y = i / 7 * Math.PI * 2; l.translateY(1.6 * s); l.scale.set(1, 1, .25); }
  } else if (kind === 'pine') {
   const h = range(r, 5, 9) * s; add(new T.CylinderGeometry(.2, .3, h * .3, 6), bark, x, h * .15, z);
   const c = M(pick(r, ['#2f5d3a', '#355f38', '#2a4f36']));
   for (let i = 0; i < 3; i++) add(new T.ConeGeometry((1.9 - i * .45) * s, h * .45, 8), c, x, h * (.32 + i * .2), z);
  } else {
   const h = range(r, 3, 5) * s; add(new T.CylinderGeometry(.22, .32, h, 6), bark, x, h / 2, z);
   const c = M(pick(r, ['#4f8f3f', '#5d9a45', '#6d9a3a', '#3f7f45', cl === 'warm' ? '#8a9a45' : '#4a8a40']));
   for (let i = 0; i < 3; i++) add(new T.IcosahedronGeometry(range(r, 1.3, 2) * s, 1), c, x + range(r, -.8, .8), h + range(r, .2, 1.4), z + range(r, -.8, .8));
  }
 };
 const car = (x, z, ry) => { const c = M(pick(r, ['#c9cdd2', '#20252b', '#8a1f1f', '#e8e8e8', '#2f4f7f', '#5a5f3a']), {roughness: .35, metalness: .5}); const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(4.2, 1, 1.9), c); b.position.y = .7; const t = new T.Mesh(new T.BoxGeometry(2.2, .75, 1.7), M('#1d2a33', {roughness: .2, metalness: .3})); t.position.set(-.2, 1.55, 0); [b, t].forEach(m => { m.castShadow = true; g.add(m); }); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); };

 const house = L.type === 'house' || L.type === 'villa';
 let target, camPos, focus;
 if (house) {
  // ---------- Участок с домом ----------
  const villa = L.type === 'villa';
  const PW = range(r, 34, 52) * (villa ? 1.25 : 1), PD = range(r, 30, 44) * (villa ? 1.2 : 1);
  const style = villa ? pick(r, cl === 'cold' ? ['modern', 'chalet'] : ['modern', 'modern', 'med']) : pick(r, cl === 'cold' ? ['chalet', 'classic', 'classic'] : cl === 'tropic' ? ['med', 'modern', 'classic'] : ['classic', 'classic', 'modern', 'med']);
  const lawn = M('#ffffff', {map: stripeTex(r, cl === 'warm' ? '#6f9a45' : '#5fa04a')}); lawn.map.repeat.set(PW / 16, PD / 16);
  add(new T.PlaneGeometry(PW, PD), lawn, 0, .03, 0, false).rotation.x = -Math.PI / 2;
  // Дорога перед участком
  add(new T.PlaneGeometry(400, 10), M('#3d4043'), 0, .02, PD / 2 + 7, false).rotation.x = -Math.PI / 2;
  add(new T.PlaneGeometry(400, 2.2), M('#b9b4a8'), 0, .025, PD / 2 + 1.3, false).rotation.x = -Math.PI / 2;
  // Забор
  const fenceM = M(pick(r, ['#f1efe8', '#3a3a3a', '#7a5a3a', '#c9c1b0']));
  const fh = villa ? 1.8 : 1.2, gate = range(r, -PW / 4, PW / 4);
  box(PW, fh, .2, fenceM, 0, fh / 2, -PD / 2); box(.2, fh, PD, fenceM, -PW / 2, fh / 2, 0); box(.2, fh, PD, fenceM, PW / 2, fh / 2, 0);
  box(gate - 3 + PW / 2, fh, .2, fenceM, (-PW / 2 + gate - 3) / 2, fh / 2, PD / 2); box(PW / 2 - gate - 3, fh, .2, fenceM, (PW / 2 + gate + 3) / 2, fh / 2, PD / 2);
  // Дом
  const wall = style === 'med' ? pick(r, ['#f4efe6', '#efe3cf', '#f6e7d5']) : style === 'chalet' ? pick(r, ['#8a5a3a', '#7a4f33', '#a06c45']) : style === 'modern' ? pick(r, ['#f2f2ef', '#e6e3dc', '#3a3d40', '#d9d4cb']) : pick(r, ['#e8dcc8', '#d9c4a8', '#c9d1d4', '#e6d0c0', '#b8a48a', '#d4b8a0']);
  const floors = villa ? (r() < .6 ? 2 : 3) : (r() < .7 ? 2 : 1);
  const HW = range(r, 12, 17) * (villa ? 1.3 : 1), HD = range(r, 9, 12) * (villa ? 1.15 : 1), fH = 3.2;
  const hx = range(r, -PW / 2 + HW / 2 + 3, PW / 2 - HW / 2 - 3) * .5, hz = -PD / 2 + HD / 2 + range(r, 4, 8);
  const modern = style === 'modern';
  const mk = (w, d, fl, sid) => {
   const opt = {wall, glass: modern ? '#5a7f95' : '#6f8fa3', frame: modern ? '#2b2f33' : '#ffffff', floors: fl, winW: modern ? .9 : .45, winH: modern ? .8 : .55, lit: lt.lit, style: modern && r() < .5 ? 'band' : style === 'classic' && r() < .4 ? 'brick' : 'plain', shutters: style === 'med' || (style === 'classic' && r() < .5) ? pick(r, ['#2f5d7a', '#3f6b45', '#7a3f2f', '#5a6b7a']) : style === 'chalet' ? '#4a3020' : null, sill: !modern};
   const front = facade(r, {...opt, cols: Math.max(2, Math.round(w / 3.4)), door: sid ? Math.floor(Math.round(w / 3.4) / 2) : 0});
   const side = facade(r, {...opt, cols: Math.max(2, Math.round(d / 3.4))});
   const top = M(modern ? '#bcbab4' : '#8a7f72');
   return [new T.MeshStandardMaterial({map: side, roughness: .8}), new T.MeshStandardMaterial({map: side, roughness: .8}), top, top, new T.MeshStandardMaterial({map: front, roughness: .8}), new T.MeshStandardMaterial({map: front, roughness: .8})];
  };
  const main = new T.Mesh(new T.BoxGeometry(HW, floors * fH, HD), mk(HW, HD, floors, true)); main.position.set(hx, floors * fH / 2, hz); main.castShadow = main.receiveShadow = true; scene.add(main);
  ao(HW, HD, hx, hz);
  box(HW + .3, .5, HD + .3, M(modern ? '#3a3d40' : '#8a8478'), hx, .25, hz);
  for (let x = hx - HW / 2 + 1; x < hx + HW / 2; x += range(r, 1.6, 2.6)) if (Math.abs(x - hx) > 1.6) bush(x, hz + HD / 2 + .9, range(r, .7, 1));
  if (!modern && floors > 1 && r() < .6) { box(HW * .35, .2, 1.4, M('#e8e2d6'), hx + HW * .2, fH, hz + HD / 2 + .7); box(HW * .35, .9, .08, M('#2b2f33'), hx + HW * .2, fH + .55, hz + HD / 2 + 1.38, false); }
  let topY = floors * fH;
  if (modern) {
   // Смещённый второй объём и навесы
   const w2 = HW * range(r, .5, .7), d2 = HD * range(r, .8, 1.1);
   const b2 = new T.Mesh(new T.BoxGeometry(w2, fH, d2), mk(w2, d2, 1, false)); b2.position.set(hx + range(r, -HW * .3, HW * .3), topY + fH / 2, hz + range(r, -1, 2)); b2.castShadow = b2.receiveShadow = true; scene.add(b2);
   box(HW + 1.2, .35, HD + 1.2, M('#2b2f33'), hx, topY + .18, hz);
   box(w2 + 1, .35, d2 + 1, M('#2b2f33'), b2.position.x, topY + fH + .18, b2.position.z);
   box(HW * .6, .25, 4, M('#2b2f33'), hx - HW * .2, fH, hz + HD / 2 + 2);
  } else {
   const roofC = style === 'med' ? pick(r, ['#b5532f', '#c0643a', '#a8492b']) : style === 'chalet' ? '#3b3530' : pick(r, ['#5a3d33', '#3f4a52', '#6b3a2e', '#4a4f55', '#8a4a35']);
   const rh = style === 'chalet' ? HD * .55 : style === 'med' ? HD * .28 : HD * .4;
   if (style === 'med' || r() < .3) {
    const roof = add(new T.ConeGeometry(Math.hypot(HW, HD) / 2 * 1.08, rh, 4), M(roofC), hx, topY + rh / 2, hz); roof.rotation.y = Math.PI / 4; roof.scale.set(HW / Math.hypot(HW, HD) * 1.41, 1, HD / Math.hypot(HW, HD) * 1.41);
   } else {
    const sh = new T.Shape(); sh.moveTo(-HD / 2 - .8, 0); sh.lineTo(0, rh); sh.lineTo(HD / 2 + .8, 0); sh.lineTo(-HD / 2 - .8, 0);
    const g = new T.ExtrudeGeometry(sh, {depth: HW + 1.2, bevelEnabled: false}); g.translate(0, 0, -(HW + 1.2) / 2);
    const roof = add(g, M(roofC), hx, topY, hz); roof.rotation.y = Math.PI / 2;
    const gab = new T.Shape(); gab.moveTo(-HD / 2, 0); gab.lineTo(0, rh * .92); gab.lineTo(HD / 2, 0); gab.lineTo(-HD / 2, 0);
    [-1, 1].forEach(s => { const gm = add(new T.ShapeGeometry(gab), M(wall, {side: T.DoubleSide}), hx + s * HW / 2, topY, hz); gm.rotation.y = Math.PI / 2; });
   }
   if (r() < .5) box(1, 2.5, 1, M('#7a6a5a'), hx + HW * .3, topY + rh * .6, hz - HD * .15);
  }
  // Терраса, дорожка, гараж/машина
  box(HW * .7, .3, 3.5, M(pick(r, ['#a88a68', '#c9c1b0', '#8a6f55'])), hx, .15, hz + HD / 2 + 1.75, false);
  const dw = add(new T.PlaneGeometry(4, PD / 2 - (hz + HD / 2) + 2), M(pick(r, ['#bdb6a8', '#8f8b84', '#c9b89a'])), gate, .04, (hz + HD / 2 + PD / 2) / 2, false); dw.rotation.x = -Math.PI / 2;
  if (r() < .75) car(gate, PD / 2 - 6, Math.PI / 2);
  const lampOn = lt.lit > .3;
  for (let z = hz + HD / 2 + 4; z < PD / 2 - 2; z += 5) for (const s of [-1, 1]) { box(.12, 1, .12, M('#2b2f33'), gate + s * 2.6, .5, z); add(new T.SphereGeometry(.18, 8, 6), new T.MeshStandardMaterial({color: '#fff4d6', emissive: '#ffd98a', emissiveIntensity: lampOn ? 2 : .1}), gate + s * 2.6, 1.05, z, false); }
  if (r() < .5 && !villa) { const px = -PW / 3, pz = -PD / 4; [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([a, b]) => box(.2, 2.6, .2, M('#7a5a3a'), px + a, 1.3, pz + b)); for (let i = -2; i <= 2; i += .8) box(.15, .15, 4.4, M('#7a5a3a'), px + i, 2.65, pz); box(2, .7, 1, M('#5a4a3a'), px, .35, pz); }
  // Бассейн
  if (villa || L.am?.includes('pool')) {
   const pw = range(r, 8, 13), pd = range(r, 4, 6), px = r() < .5 ? -PW / 4 : PW / 4, pz = PD / 4 - 1;
   box(pw + 2.4, .25, pd + 2.4, M('#e8e2d6'), px, .12, pz, false);
   box(pw, .3, pd, new T.MeshStandardMaterial({map: waterTex(r), roughness: .05, metalness: .1, emissive: '#0b5f7a', emissiveIntensity: .3}), px, .2, pz, false);
   for (let i = 0; i < 2; i++) box(.8, .35, 2, M('#f4f1ea'), px - pw / 2 + 1 + i * 1.4, .45, pz + pd / 2 + 2.2);
  }
  // Сад
  const nT = Math.floor(range(r, 4, 9) * (villa ? 1.3 : 1));
  for (let i = 0; i < nT; i++) { let x, z, ok = false, n = 0; while (!ok && n++ < 20) { x = range(r, -PW / 2 + 2, PW / 2 - 2); z = range(r, -PD / 2 + 2, PD / 2 - 2); ok = Math.abs(x - hx) > HW / 2 + 2 || Math.abs(z - hz) > HD / 2 + 2; } if (ok) tree(x, z, range(r, .8, 1.15)); }
  const hedge = M('#3f7a3a'); if (r() < .6) box(PW - 2, 1.1, 1, hedge, 0, .55, -PD / 2 + 1);
  // Соседние участки
  for (const s of [-1, 1]) { const nx = s * (PW + 14); box(14, 6, 11, M(pick(r, ['#d9d2c4', '#c9b8a0', '#e8e2d8'])), nx, 3, -6); tree(nx + range(r, -6, 6), 8); tree(nx + range(r, -8, 8), -16); }
  for (let i = 0; i < 10; i++) tree(range(r, -120, 120), range(r, -110, -40), range(r, .9, 1.3));
  focus = {pos: new T.Vector3(hx, floors * fH * .5, hz + HD / 2), cam: new T.Vector3(hx + HW * .55, floors * fH + 7, hz + HD / 2 + HW * 1.1 + 8)};
  target = new T.Vector3(hx * .5, 2.5, hz * .3);
  const ang = range(r, -.9, .9) + (r() < .5 ? 0 : 0), dist = Math.max(PW, PD) * range(r, 1.05, 1.3);
  camPos = new T.Vector3(Math.sin(ang) * dist, dist * range(r, .55, .8), Math.cos(ang) * dist + 6);
 } else {
  // ---------- Многоэтажка, квартира подсвечена ----------
  const floors = L.type === 'room' ? Math.floor(range(r, 4, 9)) : Math.floor(range(r, 5, 17)), fH = 3;
  const BW = range(r, 18, 32), BD = range(r, 11, 15), H = floors * fH;
  const style = pick(r, cl === 'tropic' || cl === 'warm' ? ['pastel', 'modern', 'panel', 'pastel'] : ['panel', 'brick', 'modern', 'panel', 'pastel']);
  const wall = style === 'brick' ? pick(r, ['#9a5a45', '#a8674c', '#8a4f3d']) : style === 'pastel' ? pick(r, ['#f2d7b6', '#e9c9c1', '#d9e4d0', '#f3e6b8', '#cfe0e6', '#efe2d2']) : style === 'modern' ? pick(r, ['#ecebe6', '#d8d6d0', '#3c4044']) : pick(r, ['#d9d4c8', '#cfd2cf', '#e2dccf', '#c8cbd0']);
  const opt = {wall, glass: '#6d8ea3', frame: style === 'modern' ? '#2b2f33' : '#f4f2ec', floors, winW: style === 'modern' ? .8 : .42, winH: style === 'modern' ? .7 : .55, lit: lt.lit, style: style === 'modern' && r() < .5 ? 'band' : style === 'brick' ? 'brick' : style === 'panel' ? 'panel' : 'plain', shutters: style === 'pastel' && r() < .5 ? pick(r, ['#2f5d7a', '#3f6b45', '#7a3f2f']) : null, sill: style !== 'modern'};
  const cols = Math.round(BW / 3), dcols = Math.round(BD / 3), shop = r() < .6;
  const signs = ['#ffd23f', '#3a7bff', '#2fbf71', '#e8553d', '#ffffff'];
  const fr = facade(r, {...opt, cols, shop, sign: signs, style: shop && opt.style === 'band' ? 'plain' : opt.style}), sd = facade(r, {...opt, cols: dcols});
  const roofM = M('#6f6f6a');
  const mats = [new T.MeshStandardMaterial({map: sd, roughness: .85}), new T.MeshStandardMaterial({map: sd, roughness: .85}), roofM, roofM, new T.MeshStandardMaterial({map: fr, roughness: .85}), new T.MeshStandardMaterial({map: fr, roughness: .85})];
  const b = new T.Mesh(new T.BoxGeometry(BW, H, BD), mats); b.position.set(0, H / 2, 0); b.castShadow = b.receiveShadow = true; scene.add(b);
  box(BW + .6, .5, BD + .6, M('#5a5a55'), 0, H + .25, 0); ao(BW, BD, 0, 0);
  if (r() < .5) for (let x = -BW / 2 + 2; x < BW / 2 - 2; x += 2.6) { const p = add(new T.BoxGeometry(2.2, .08, 1.4), M('#1f2f5a', {roughness: .3, metalness: .6}), x, H + .9, -BD / 4); p.rotation.x = -.45; }
  if (shop) for (let c = 0; c < cols; c += 3) { const aw = add(new T.BoxGeometry(BW / cols * 2.6, .12, 1.6), M(pick(r, ['#e8553d', '#2f6bff', '#2fbf71', '#ffd23f', '#3a3d40'])), -BW / 2 + (c + 1.3) * BW / cols, fH * .95, BD / 2 + .8); aw.rotation.x = .18; }
  else { box(4, .25, 2.2, M('#2b2f33'), 0, fH * .9, BD / 2 + 1.1); box(.12, fH * .9, .12, M('#2b2f33'), -1.8, fH * .45, BD / 2 + 2.1); box(.12, fH * .9, .12, M('#2b2f33'), 1.8, fH * .45, BD / 2 + 2.1); }
  for (let i = 0; i < 3; i++) box(range(r, 1.5, 3), range(r, 1, 2.2), range(r, 1.5, 3), M('#8a8a85'), range(r, -BW / 3, BW / 3), H + 1, range(r, -BD / 4, BD / 4));
  // Балконы
  const balc = r() < .75, bM = M(style === 'modern' ? '#2b2f33' : '#f0eee8'), glassM = new T.MeshStandardMaterial({color: '#9fc4d6', transparent: true, opacity: .45, roughness: .1});
  const bstep = r() < .5 ? 2 : 3;
  if (balc) for (let f = 1; f < floors; f++) for (let c = 0; c < cols; c += bstep) { const x = -BW / 2 + (c + .5) * BW / cols; box(BW / cols * .9, .2, 1.3, bM, x, f * fH, BD / 2 + .65); box(BW / cols * .9, 1, .08, glassM, x, f * fH + .6, BD / 2 + 1.28, false); }
  // Квартира гостя: светящаяся рамка
  const uf = Math.max(1, Math.min(floors - 1, Math.floor(range(r, 1, floors)))), uc = Math.floor(range(r, 0, cols - 1));
  const ux = -BW / 2 + (uc + 1) * BW / cols, uy = uf * fH + fH / 2, uw = BW / cols * 2;
  const glow = new T.MeshBasicMaterial({color: '#ffd23f'});
  [[uw + .3, .18, 0, fH / 2], [uw + .3, .18, 0, -fH / 2], [.18, fH, -uw / 2, 0], [.18, fH, uw / 2, 0]].forEach(([w, h, dx, dy]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .15), glow); m.position.set(ux + dx, uy + dy, BD / 2 + .06 + (balc ? 1.35 : 0)); scene.add(m); });
  const pl = new T.PointLight('#ffd23f', 1.4, 10); pl.position.set(ux, uy, BD / 2 + 3); scene.add(pl);
  // Улица, тротуар, деревья, машины, фонари
  add(new T.PlaneGeometry(400, 12), M('#3a3d40'), 0, .02, BD / 2 + 14, false).rotation.x = -Math.PI / 2;
  for (let x = -60; x < 60; x += 7) add(new T.PlaneGeometry(3, .3), M('#e8e2c8'), x, .03, BD / 2 + 14, false).rotation.x = -Math.PI / 2;
  add(new T.PlaneGeometry(400, 7), M('#b3ada3'), 0, .03, BD / 2 + 4.5, false).rotation.x = -Math.PI / 2;
  box(400, .2, .3, M('#d9d4c8'), 0, .1, BD / 2 + 8, false);
  for (let i = -5; i <= 5; i++) add(new T.PlaneGeometry(.7, 10), M('#f2f0e8'), BW / 2 + 6 + i * 1.3, .035, BD / 2 + 14, false).rotation.x = -Math.PI / 2;
  for (let x = -BW / 2 + 1; x < BW / 2; x += 2.2) if (r() < .55) bush(x, BD / 2 + 2.6, range(r, .6, .85));
  box(BW * .4, 3, .4, M('#2b2f33'), 0, 3, BD / 2 + 1, false);
  for (let x = -BW / 2 - 8; x < BW / 2 + 10; x += range(r, 6, 10)) if (r() < .8) tree(x, BD / 2 + range(r, 5.5, 7), range(r, .8, 1.05));
  for (let i = 0, n = Math.floor(range(r, 2, 5)); i < n; i++) car(range(r, -BW, BW), BD / 2 + 11, r() < .5 ? 0 : Math.PI);
  for (let x = -BW / 2; x <= BW / 2; x += BW / 2) { box(.15, 5, .15, M('#2b2f33'), x, 2.5, BD / 2 + 8); const lm = new T.MeshStandardMaterial({color: '#fff4d6', emissive: '#ffd98a', emissiveIntensity: lt.lit > .3 ? 1.5 : .2}); add(new T.SphereGeometry(.35, 8, 6), lm, x, 5.1, BD / 2 + 8, false); }
  // Соседние дома
  for (const s of [-1, 1]) { const nf = Math.floor(range(r, 4, 20)), nw = range(r, 14, 24), nh = nf * 3; const nb = new T.Mesh(new T.BoxGeometry(nw, nh, 12), [0, 1, 2, 3, 4, 5].map(i => i === 2 || i === 3 ? roofM : new T.MeshStandardMaterial({map: facade(r, {...opt, wall: pick(r, ['#d9d4c8', '#c8cbd0', '#e8d8c0', '#b8a090']), cols: Math.round((i < 2 ? 12 : nw) / 3), floors: nf, style: pick(r, ['plain', 'panel', 'brick'])}), roughness: .9}))); nb.position.set(s * (BW / 2 + nw / 2 + range(r, 8, 14)), nh / 2, range(r, -14, -4)); nb.castShadow = nb.receiveShadow = true; scene.add(nb); }
  for (let i = 0; i < 6; i++) { const h = range(r, 15, 60); box(range(r, 10, 20), h, range(r, 10, 20), M(pick(r, ['#b8bcc0', '#c9c4ba', '#a8adb3'])), range(r, -110, 110), h / 2, range(r, -120, -50)); }
  focus = {pos: new T.Vector3(ux, uy, BD / 2 + 1), cam: new T.Vector3(ux + 7, Math.max(uy + 5, 10), BD / 2 + 26)};
  target = new T.Vector3(ux * .35, Math.min(H * .5, uy + 2), 0);
  const ang = range(r, -.75, .75), dist = Math.max(BW * 1.35, H * 1.25) + 12;
  camPos = new T.Vector3(Math.sin(ang) * dist, range(r, 2, Math.min(14, H * .45)) + 4, BD / 2 + Math.cos(ang) * dist);
 }
 const cam = new T.PerspectiveCamera(36, RW / RH, .5, 600);
 cam.position.copy(camPos); cam.lookAt(target);
 return {scene, cam, target, camPos, focus, lit: lt};
}
function dispose(scene) { scene.traverse(o => { o.geometry?.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.map?.dispose(); x.dispose(); }); }); scene.background?.dispose?.(); }

// ---------- Очередь статичных рендеров ----------
const done = new Map(), shotCache = new Map();
function thumb(L) {
 if (window.PERF && PERF.no3d) return Promise.reject(new Error('no3d'));
 if (cache.has(L.id)) return cache.get(L.id);
 const p = new Promise((res, rej) => queue.push({key: L.id, res, rej, run: async () => {
  const {scene, cam} = build(L); ren.render(scene, cam);
  const blob = await new Promise(r => ren.domElement.toBlob(r, 'image/jpeg', .86)); dispose(scene);
  const u = URL.createObjectURL(blob); done.set(L.id, u); return u;
 }}));
 cache.set(L.id, p); pump(); return p;
}
// Снимки трёх комнат для быстрого превью (по наведению)
function roomShots(L) {
 if (window.PERF && PERF.no3d) return Promise.reject(new Error('no3d'));
 if (shotCache.has(L.id)) return shotCache.get(L.id);
 const p = new Promise((res, rej) => queue.unshift({key: 's' + L.id, res, rej, run: async () => {
  const I = Tour.buildInterior(L), indoor = I.rooms.filter(x => x.k !== 'hall' && x.k !== 'terrace' && x.k !== 'balcony' && x.k !== 'bath');
  const pref = ['living', 'studio', 'bedroom', 'kitchen', 'dining', 'office'];
  indoor.sort((a, b) => pref.indexOf(a.k) - pref.indexOf(b.k));
  const pickR = [...new Map(indoor.map(x => [x.k, x])).values()].slice(0, 3);
  while (pickR.length < 3 && indoor.length) pickR.push(indoor[pickR.length % indoor.length]);
  const cam = new T.PerspectiveCamera(70, RW / RH, .05, 100), out = [];
  for (const x of pickR) {
   cam.position.set(x.cx - x.w * .38, 1.6, x.cz - x.o * x.d * .38); cam.lookAt(x.cx + x.w * .2, .9, x.cz + x.o * x.d * .2);
   ren.render(I.scene, cam);
   const blob = await new Promise(r => ren.domElement.toBlob(r, 'image/jpeg', .84)); out.push(URL.createObjectURL(blob));
  }
  dispose(I.scene); return out;
 }}));
 shotCache.set(L.id, p); pump(); return p;
}
async function pump() {
 if (busy || owned || wantOwn) return; busy = true;
 try { await init(); } catch (e) { while (queue.length) { const j = queue.shift(); cache.delete(j.key); shotCache.delete(j.key.slice(1)); j.rej(e); } busy = false; return; }
 while (queue.length && !wantOwn) {
  const j = queue.shift();
  try { j.res(await j.run()); } catch (e) { cache.delete(j.key); shotCache.delete(j.key.slice(1)); j.rej(e); }
  await new Promise(r => setTimeout(r, window.PERF && PERF.lite ? 120 : 16)); // отдаём кадры браузеру
 }
 busy = false;
}

// ---------- Один общий WebGL-контекст ----------
// Браузеры (особенно телефоны и Telegram) дают мало WebGL-контекстов, поэтому
// и снимки для карточек, и 3D-осмотр используют один рендерер по очереди.
async function acquire(box) {
 await init(); wantOwn = true;
 while (busy) await new Promise(r => setTimeout(r, 30));
 owned = true; wantOwn = false;
 ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.setSize(box.clientWidth, box.clientHeight);
 box.prepend(ren.domElement); return ren;
}
function release() {
 if (!owned) return;
 ren.domElement.remove(); ren.setPixelRatio(1); ren.setSize(RW, RH, false); ren.domElement.removeAttribute('style');
 ren.toneMappingExposure = 1.05; owned = false; pump();
}
// Наведение: оживление делает CSS-зум снимка, отдельный контекст не нужен
function hover() {}
function unhover() {}
window.House3D = {thumb, roomShots, cached: id => done.get(id), hover, unhover, init, acquire, release, build: L => build(L), setupRen: r => setupRen(r), dispose: s => dispose(s), rng};
}
