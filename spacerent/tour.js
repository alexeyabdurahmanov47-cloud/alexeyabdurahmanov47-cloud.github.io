/* SpaceRent — 3D-осмотр объявления: подлёт к дому или квартире, вход внутрь,
   план-«кукольный домик», осмотр каждой комнаты и карточка о комнате. (Three.js) */
{
const OC = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js';
let cur = null;

// ---------- Состав комнат по типу жилья ----------
function roomList(L) {
 const r = House3D.rng((L.seed || 3) + 77), am = L.am || [], n = L.rooms || 1, R = [];
 const push = (k, a) => R.push({k, a});
 if (L.type === 'studio') { push('hall', 4); push('studio', 22); push('bath', 4); }
 else if (L.type === 'room') { push('hall', 5); push('bedroom', 13); push('kitchen', 9); push('bath', 4); }
 else if (L.type === 'apartment') { push('hall', 6); push('living', 18); push('kitchen', 10); for (let i = 1; i < n; i++) push('bedroom', 12 + r() * 4); push('bath', 5); if (am.includes('workspace') && n > 1) push('office', 8); if (am.includes('balcony')) push('balcony', 4); }
 else { // дом, вилла
  const villa = L.type === 'villa';
  push('hall', 8); push('living', villa ? 34 : 24); push('kitchen', villa ? 16 : 12); push('dining', villa ? 18 : 12);
  for (let i = 0; i < n; i++) push('bedroom', (i === 0 ? 18 : 13) + r() * 4);
  push('bath', 6); if (villa || n > 2) push('bath', 5);
  if (am.includes('workspace') || villa) push('office', 10);
  push('terrace', villa ? 30 : 16);
 }
 const tot = R.reduce((s, x) => s + x.a, 0), k = Math.max(.7, Math.min(1.6, (L.area || tot) / tot));
 R.forEach(x => x.a = Math.round(x.a * (x.k === 'terrace' || x.k === 'balcony' ? 1 : k) * 10) / 10);
 return R;
}

// ---------- Интерьер ----------
function buildInterior(L) {
 const T = THREE, r = House3D.rng((L.seed || 5) + 991), scene = new T.Scene();
 const M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: .8}, o));
 const add = (g, m, x, y, z, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; scene.add(o); return o; };
 const box = (w, h, d, m, x, y, z, sh) => add(new T.BoxGeometry(w, h, d), m, x, y, z, sh);
 const pick = a => a[Math.floor(r() * a.length)];
 const villa = L.type === 'villa', house = villa || L.type === 'house';
 const acc = M(pick(['#2f6bff', '#2fbf71', '#d9a42a', '#c8553d', '#5b6c9e', '#3f7d58', '#8a5a83'])), acc2 = M(pick(['#f2c14e', '#e9e3d5', '#9bc1bc', '#f4a259', '#c9cba3']));
 const wood = M(pick(['#b98a5e', '#a8774d', '#c9a27a', '#8f6a4a', '#d4b48e'])), dark = M('#2f2622'), white = M('#f4f1ea'), steel = M('#c9cdd2', {metalness: .6, roughness: .3});
 const floors = {wood, tile: M(pick(['#d9d6cf', '#c9c4ba', '#e6e2da'])), carpet: M(pick(['#c9c3d8', '#d8cdbb', '#b8c7c1', '#cfd5c8'])), deck: M('#9a7350'), stone: M('#bdb7aa')};
 const wallM = M(pick(['#efe9df', '#e8ecef', '#f2ede4', '#e9e4ea', '#eae6dc']));
 const rooms = roomList(L), D = house ? 5.6 : 4.6, H = 2.8, t = .12;
 // Раскладка в два ряда
 const rowW = [0, 0];
 const sorted = rooms.map((x, i) => ({...x, i})).sort((a, b) => (a.k === 'hall') - (b.k === 'hall') || b.a - a.a);
 for (const x of sorted) { x.w = Math.max(x.k === 'hall' ? 1.8 : 2.3, x.a / D); x.row = x.k === 'terrace' || x.k === 'balcony' ? 1 : rowW[0] <= rowW[1] ? 0 : 1; x.x0 = rowW[x.row]; rowW[x.row] += x.w; }
 const W = Math.max(rowW[0], rowW[1]);
 for (const row of [0, 1]) { const inRow = sorted.filter(x => x.row === row); if (!inRow.length) continue; const sc = W / rowW[row]; let x0 = -W / 2; for (const x of inRow) { x.w *= sc; x.x0 = x0; x0 += x.w; x.x1 = x0; x.z0 = row ? 0 : -D; x.z1 = row ? D : 0; x.o = row ? 1 : -1; x.cx = (x.x0 + x.x1) / 2; x.cz = (x.z0 + x.z1) / 2; x.d = D; x.area = Math.round(x.w * D * 10) / 10; } }
 const R2 = sorted.sort((a, b) => a.i - b.i);
 const floorMeshes = [];
 const outdoor = x => x.k === 'terrace' || x.k === 'balcony';
 for (const x of R2) {
  const fm = outdoor(x) ? floors.deck : x.k === 'kitchen' || x.k === 'bath' ? floors.tile : x.k === 'bedroom' ? floors.carpet : x.k === 'hall' ? floors.stone : floors.wood;
  const f = box(x.w - .02, .1, D - .02, fm, x.cx, -.05, x.cz, false); f.userData.room = x; floorMeshes.push(f);
 }
 // Стены
 const wall = (x0, z0, x1, z1, h = H) => { const len = Math.hypot(x1 - x0, z1 - z0); if (len < .05) return; box(x0 === x1 ? t : len + t, h, x0 === x1 ? len : t, wallM, (x0 + x1) / 2, h / 2, (z0 + z1) / 2); };
 const gapWall = (x0, z0, x1, z1, gaps, h) => { // стена с проёмами
  const horiz = z0 === z1, a0 = horiz ? x0 : z0, a1 = horiz ? x1 : z1; let p = a0;
  for (const g of gaps.sort((a, b) => a - b)) { const s = Math.max(a0, g - .5), e = Math.min(a1, g + .5); if (s > p) horiz ? wall(p, z0, s, z0, h) : wall(x0, p, x0, s, h); if (horiz) box(e - s, H - 2.1, t, wallM, (s + e) / 2, 2.1 + (H - 2.1) / 2, z0); else box(t, H - 2.1, e - s, wallM, x0, 2.1 + (H - 2.1) / 2, (s + e) / 2); p = e; }
  if (a1 > p) horiz ? wall(p, z0, a1, z0, h) : wall(x0, p, x0, a1, h);
 };
 const windows = [], skyM = new T.MeshBasicMaterial({color: '#9fd4ff'});
 for (const x of R2) {
  const oz = x.o > 0 ? x.z1 : x.z0, h = outdoor(x) ? 1 : H;
  if (outdoor(x)) { box(x.w, 1, .06, new T.MeshStandardMaterial({color: '#9fc4d6', transparent: true, opacity: .4}), x.cx, .5, oz, false); }
  else {
   const ww = Math.min(x.w * .55, 2.6); gapWall(x.x0, oz, x.x1, oz, [], H);
   const wp = add(new T.PlaneGeometry(ww, 1.3), skyM, x.cx, 1.5, oz - x.o * .07, false); wp.rotation.y = x.o > 0 ? Math.PI : 0; windows.push(wp);
   box(ww + .12, .08, .25, white, x.cx, .82, oz - x.o * .12);
  }
 }
 // торцевые стены
 wall(-W / 2, -D, -W / 2, D); wall(W / 2, -D, W / 2, D);
 // перегородки внутри рядов (с дверями)
 for (const x of R2) if (x.x1 < W / 2 - .01) { const h = outdoor(x) || outdoor(R2.find(y => y.row === x.row && Math.abs(y.x0 - x.x1) < .01) || {}) ? H : H; gapWall(x.x1, x.z0, x.x1, x.z1, [x.cz], h); }
 // средняя стена: дверь в центре каждой комнаты верхнего ряда
 gapWall(-W / 2, 0, W / 2, 0, R2.filter(x => x.row === 0).map(x => x.cx));

 // ---------- Мебель ----------
 const hot = [];
 const H_ = (k, x, y, z) => hot.push({k, p: [x, y, z]});
 const plant = (x, z) => { box(.4, .45, .4, M('#7a5c45'), x, .23, z); add(new T.SphereGeometry(.42, 12, 10), M('#4e8a5a'), x, .85, z); };
 const lamp = (x, z, h = 1.6) => { box(.05, h, .05, dark, x, h / 2, z); add(new T.SphereGeometry(.18, 12, 8), new T.MeshStandardMaterial({color: '#fff1cf', emissive: '#ffcf7a', emissiveIntensity: .2}), x, h, z, false).userData.glow = true; };
 const chair = (x, z, ry) => { const g = new T.Group(); [[.45, .06, .45, 0, .45, 0], [.45, .5, .06, 0, .7, -.2]].forEach(([w, h, d, a, b, c]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), acc); m.position.set(a, b, c); m.castShadow = true; g.add(m); }); [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([a, c]) => { const m = new T.Mesh(new T.BoxGeometry(.04, .45, .04), dark); m.position.set(a, .22, c); g.add(m); }); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); };
 for (const x of R2) {
  const {cx, cz, w, o} = x, d = D, inZ = cz - o * (d / 2 - .45), outZ = cz + o * (d / 2 - .45);
  if (x.k === 'living' || x.k === 'studio') {
   const sx = x.k === 'studio' ? cx + w * .15 : cx;
   box(2.2, .45, .9, acc, sx, .3, outZ - o * .2); box(2.2, .5, .22, acc, sx, .75, outZ + o * .15); box(.22, .3, .9, acc, sx - 1.1, .55, outZ - o * .2); box(.22, .3, .9, acc, sx + 1.1, .55, outZ - o * .2);
   box(.5, .2, .35, acc2, sx - .5, .62, outZ - o * .05); box(.5, .2, .35, acc2, sx + .5, .62, outZ - o * .05);
   box(1.1, .06, .55, dark, sx, .42, cz); box(2.4, .02, 1.6, M(pick(['#d9c7a7', '#a9b4c2', '#c9a98a', '#9aa58a'])), sx, .01, cz, false);
   box(1.8, .45, .4, dark, sx, .23, inZ); const tv = box(1.5, .85, .05, M('#111', {roughness: .25}), sx, 1.05, inZ + o * .05); H_('hot_tv', sx, 1.1, inZ + o * .1);
   plant(x.x0 + .5, outZ); lamp(x.x1 - .5, outZ); H_('hot_floor', sx + .8, .05, cz);
   if (x.k === 'studio') { box(1.6, .4, 2, white, x.x0 + 1.05, .2, cz); box(1.6, .15, 1.6, acc2, x.x0 + 1.05, .45, cz + .1); box(.1, .9, 2, dark, x.x0 + .2, .5, cz); H_('hot_matt', x.x0 + 1.05, .6, cz);
    box(.6, .9, Math.min(2.6, d - 1.4), white, x.x1 - .35, .45, cz); box(.62, .04, Math.min(2.6, d - 1.4), M('#555'), x.x1 - .35, .92, cz); H_('hot_kitchen', x.x1 - .35, 1, cz); }
  } else if (x.k === 'bedroom') {
   const bx = x.x0 + 1.15; box(1.7, .4, 2.1, white, bx, .2, cz); box(1.7, .16, 1.7, acc, bx, .47, cz + .15); box(.12, 1, 1.9, dark, x.x0 + .2, .55, cz); box(.45, .14, .55, white, bx - .55, .58, cz - .55); box(.45, .14, .55, white, bx - .55, .58, cz + .2);
   box(.45, .5, .4, dark, x.x0 + .35, .25, cz - 1.3); box(.45, .5, .4, dark, x.x0 + .35, .25, cz + 1.3); lamp(x.x0 + .35, cz - 1.3, .75);
   box(.6, 2.1, Math.min(2, d - 1.6), wood, x.x1 - .35, 1.05, cz); H_('hot_matt', bx, .6, cz);
   box(1.8, .02, 1.3, M('#d8cdbb'), bx + .9, .01, cz, false); if (w > 3.2) plant(x.x1 - .5, outZ);
  } else if (x.k === 'kitchen') {
   const len = Math.max(1.2, w - .8); box(len, .9, .6, white, cx, .45, outZ); box(len, .04, .64, M('#3a3a3a', {roughness: .3}), cx, .92, outZ); box(len, .6, .35, acc, cx, 2, outZ + o * .12);
   box(.7, 1.9, .65, steel, x.x0 + .45, .95, inZ + o * .1); add(new T.CylinderGeometry(.02, .02, 1, 6), dark, x.x0 + .75, 1, inZ + o * .45);
   box(.6, .02, .5, M('#111'), cx - len * .2, .95, outZ); H_('hot_kitchen', cx + len * .2, 1, outZ);
   if (d > 3.8) { box(1.2, .05, .8, wood, cx + .3, .75, cz); [[-.4, -.55, 0], [.4, -.55, 0], [-.4, .55, Math.PI], [.4, .55, Math.PI]].forEach(([a, b, ry]) => chair(cx + .3 + a, cz + b, ry)); box(.06, .72, .06, dark, cx + .3, .37, cz); }
  } else if (x.k === 'dining') {
   const tl = Math.min(2.4, w - 1); box(tl, .06, 1, wood, cx, .76, cz); box(.08, .72, .5, dark, cx - tl / 2 + .2, .37, cz); box(.08, .72, .5, dark, cx + tl / 2 - .2, .37, cz);
   for (let i = 0; i < 3; i++) { const px = cx - tl / 3 + i * tl / 3; chair(px, cz - .75, 0); chair(px, cz + .75, Math.PI); }
   box(Math.min(2, w - .6), .8, .45, dark, cx, .4, inZ); add(new T.SphereGeometry(.25, 12, 8), new T.MeshStandardMaterial({color: '#fff1cf', emissive: '#ffcf7a', emissiveIntensity: .2}), cx, 2.2, cz, false).userData.glow = true; plant(x.x1 - .5, outZ);
  } else if (x.k === 'bath') {
   box(.75, .55, 1.7, white, x.x0 + .45, .28, cz - .2); box(.6, .1, 1.5, M('#9fd4ef', {roughness: .1}), x.x0 + .45, .5, cz - .2, false);
   box(.4, .4, .55, white, x.x1 - .35, .2, inZ + o * .4); add(new T.CylinderGeometry(.18, .18, .1, 12), white, x.x1 - .35, .45, inZ + o * .55);
   box(Math.min(1.2, w - .6), .8, .5, wood, cx + .2, .4, outZ); box(.5, .08, .38, white, cx + .2, .84, outZ); box(Math.min(1.2, w - .6), .8, .04, M('#cfe3ef', {metalness: .7, roughness: .1}), cx + .2, 1.55, outZ + o * .22, false);
   H_('hot_floor', cx, .05, cz); if (L.am?.includes('washer')) box(.6, .85, .6, white, x.x1 - .4, .43, outZ);
  } else if (x.k === 'hall') {
   box(.55, 2.1, Math.min(1.8, d - 1.2), wood, x.x0 + .35, 1.05, cz - .4); box(Math.min(1, w - .5), .45, .4, acc, cx + .2, .23, inZ); box(.04, 1.2, .6, M('#cfe3ef', {metalness: .7, roughness: .1}), x.x1 - .12, 1.4, cz, false);
   box(.9, .02, 2.2, acc2, cx, .01, cz, false); lamp(x.x1 - .4, outZ, 1.4);
  } else if (x.k === 'office') {
   box(Math.min(1.6, w - .6), .05, .7, wood, cx, .75, outZ); box(.05, .73, .65, dark, cx - .7, .37, outZ); box(.05, .73, .65, dark, cx + .7, .37, outZ);
   box(.6, .38, .04, M('#111', {roughness: .2}), cx, 1.0, outZ + o * .2); chair(cx, outZ - o * .7, o > 0 ? 0 : Math.PI); box(.4, 1.9, Math.min(1.6, d - 1.6), wood, x.x0 + .25, .95, cz);
   for (let i = 0; i < 4; i++) box(.3, .25, Math.min(1.4, d - 1.8), M(pick(['#c8553d', '#2f6bff', '#2fbf71', '#d9a42a'])), x.x0 + .3, .45 + i * .4, cz, false);
   H_('hot_desk', cx, .9, outZ); lamp(x.x1 - .4, inZ, 1.5);
  } else if (outdoor(x)) {
   for (let i = 0; i < Math.min(3, Math.floor(w / 1.4)); i++) { const lx = x.x0 + .9 + i * 1.3; box(.7, .3, 1.8, white, lx, .2, cz + .2); const b = box(.7, .1, .7, white, lx, .55, cz - .55); b.rotation.x = -.6; }
   plant(x.x0 + .4, outZ); plant(x.x1 - .4, outZ);
   if (villa && w > 5) { box(Math.min(6, w - 2.5), .3, 2, new T.MeshStandardMaterial({color: '#2bb3d6', roughness: .05, emissive: '#0b5f7a', emissiveIntensity: .3}), x.x1 - Math.min(6, w - 2.5) / 2 - .8, .05, cz + .9, false); }
   H_('hot_view', cx, 1.2, outZ);
  }
 }
 // Свет
 const hemi = new T.HemisphereLight('#e8f1ff', '#8a7a6a', .7); scene.add(hemi);
 const sun = new T.DirectionalLight('#fff3dd', 1.1); sun.position.set(-8, 14, -10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16}); scene.add(sun);
 const lamps = R2.filter(x => !outdoor(x)).map(x => { const l = new T.PointLight('#ffcf8a', 0, Math.max(x.w, D) * 1.6, 1.6); l.position.set(x.cx, 2.4, x.cz); scene.add(l); return l; });
 add(new T.PlaneGeometry(W + 30, 2 * D + 30), M('#5f8f45'), 0, -.12, 0, false).rotation.x = -Math.PI / 2;
 const night = v => {
  const c = (a, b) => new T.Color(a).lerp(new T.Color(b), v);
  sun.intensity = 1.1 * (1 - v) + .03; hemi.intensity = .7 - .55 * v; hemi.color = c('#e8f1ff', '#2a3260');
  lamps.forEach(l => l.intensity = 1.3 * v); skyM.color = c('#9fd4ff', '#141c48'); scene.background = c('#cfe3f1', '#06080f');
  scene.traverse(o => { if (o.userData.glow) o.material.emissiveIntensity = .2 + 2 * v; });
 };
 night(0);
 return {scene, rooms: R2, floorMeshes, hot, night, W, D};
}

// ---------- Просмотрщик ----------
async function openTour(box, L, t, ui) {
 closeTour();
 await House3D.init(); await window.loadScript(OC);
 const T = THREE;
 const ren = await House3D.acquire(box);
 if (!box.isConnected) { House3D.release(); throw new Error('closed'); }
 const cam = new T.PerspectiveCamera(50, box.clientWidth / box.clientHeight, .05, 800);
 const ctl = new T.OrbitControls(cam, ren.domElement); ctl.enableDamping = true;
 const ext = House3D.build(L), intr = buildInterior(L);
 let mode = 'ext', scene = ext.scene, tween = null, nightV = 0, room = null;

 const hotEls = intr.hot.map(o => { const b = document.createElement('button'); b.className = 'hs'; b.type = 'button'; const s = document.createElement('span'); s.textContent = t(o.k); b.append(s); b.setAttribute('aria-label', t(o.k)); b.style.display = 'none'; box.appendChild(b); return {...o, el: b, v: new T.Vector3(...o.p)}; });
 const fly = (pos, tgt, dur = 1600, after) => { tween = {t0: performance.now(), dur, p0: cam.position.clone(), q0: ctl.target.clone(), p1: pos.clone(), q1: tgt.clone(), after}; };
 const limits = (minD, maxD, maxP) => { ctl.minDistance = minD; ctl.maxDistance = maxD; ctl.maxPolarAngle = maxP; };

 function showExterior(close) {
  mode = 'ext'; scene = ext.scene; room = null; ui.room(null); ui.mode('ext');
  ren.toneMappingExposure = 1.05 - .55 * nightV; limits(3, 220, 1.5);
  const far = ext.camPos.clone().sub(ext.target).multiplyScalar(1.6).add(ext.target);
  if (!close) { cam.position.copy(far); ctl.target.copy(ext.target); cam.fov = 40; cam.updateProjectionMatrix(); }
  fly(ext.focus.cam, ext.focus.pos, close ? 1400 : 2600, () => ui.arrived?.());
 }
 function showPlan() {
  const from = mode;
  mode = 'int'; scene = intr.scene; room = null; ui.room(null); ui.mode('plan');
  ren.toneMappingExposure = 1.05; limits(3, 60, 1.35); cam.fov = 45; cam.updateProjectionMatrix();
  const s = Math.max(intr.W, intr.D * 2);
  if (from === 'ext') { cam.position.set(s * .9, s * 1.4, s * 1.3); ctl.target.set(0, 0, 0); }
  fly(new T.Vector3(s * .45, s * .85, s * .8), new T.Vector3(0, 0, 0), 1200);
 }
 function showRoom(i) {
  const x = intr.rooms[i]; if (!x) return;
  if (mode === 'ext') { const s = Math.max(intr.W, intr.D * 2); cam.position.set(s * .45, s * .85, s * .8); ctl.target.set(0, 0, 0); }
  mode = 'int'; scene = intr.scene; room = x; ui.room(x); ui.mode('room');
  cam.fov = 62; cam.updateProjectionMatrix();
  const r = Math.min(x.w, x.d) * .42;
  limits(.2, Math.max(.6, r), Math.PI * .92);
  const tgt = new T.Vector3(x.cx, 1.1, x.cz);
  const pos = new T.Vector3(x.cx - x.w * .32, 1.55, x.cz - x.o * x.d * .3);
  const dist = pos.distanceTo(tgt); if (dist > r) pos.sub(tgt).setLength(r * .95).add(tgt);
  fly(pos, tgt, 1300);
 }
 // клик по полу плана — переход в комнату
 const ray = new T.Raycaster(), mv = new T.Vector2(); let down = null;
 const onDown = e => down = [e.clientX, e.clientY];
 ren.domElement.addEventListener('pointerdown', onDown);
 const onUp = e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || mode !== 'int') return;
  const b = ren.domElement.getBoundingClientRect(); mv.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
  ray.setFromCamera(mv, cam); const hit = ray.intersectObjects(intr.floorMeshes)[0];
  if (hit) showRoom(intr.rooms.indexOf(hit.object.userData.room));
 };
 ren.domElement.addEventListener('pointerup', onUp);
 const ro = new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; ren.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); });
 ro.observe(box);
 let raf;
 const loop = now => {
  raf = requestAnimationFrame(loop);
  if (tween) { const p = Math.min(1, (now - tween.t0) / tween.dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; cam.position.lerpVectors(tween.p0, tween.p1, e); ctl.target.lerpVectors(tween.q0, tween.q1, e); if (p >= 1) { const a = tween.after; tween = null; a && a(); } }
  ctl.update(); ren.render(scene, cam);
  const w = box.clientWidth, h = box.clientHeight;
  for (const o of hotEls) {
   let show = mode === 'int' && (!room || (o.p[0] >= room.x0 && o.p[0] <= room.x1 && o.p[2] >= room.z0 && o.p[2] <= room.z1));
   if (show) { const p = o.v.clone().project(cam); show = p.z < 1 && p.x > -1 && p.x < 1 && p.y > -1 && p.y < 1; if (show) { o.el.style.left = (p.x + 1) / 2 * w + 'px'; o.el.style.top = (1 - p.y) / 2 * h + 'px'; } }
   o.el.style.display = show ? '' : 'none';
  }
 };
 raf = requestAnimationFrame(loop);
 showExterior(false);
 cur = {ren, ro, stop: () => { cancelAnimationFrame(raf); ctl.dispose(); ren.domElement.removeEventListener('pointerdown', onDown); ren.domElement.removeEventListener('pointerup', onUp); }, hotEls, ext, intr, rooms: intr.rooms,
  exterior: () => showExterior(true), plan: showPlan, room: showRoom,
  night: v => { nightV = v; intr.night(v); if (mode === 'ext') ren.toneMappingExposure = 1.05 - .55 * v; }};
 return cur;
}
function closeTour() {
 if (!cur) return;
 cur.stop(); cur.ro.disconnect(); cur.hotEls.forEach(o => o.el.remove());
 House3D.dispose(cur.ext.scene); House3D.dispose(cur.intr.scene);
 House3D.release(); cur = null;
}
window.Tour = {open: openTour, close: closeTour, roomList, buildInterior, get cur() { return cur; }};
}
