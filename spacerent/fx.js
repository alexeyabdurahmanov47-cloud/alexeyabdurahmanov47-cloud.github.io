/* SpaceRent — эффекты: прогресс чтения, подсветка за курсором, частицы, split-text,
   индикатор меню, 3D-наклон и голографические рамки, каскадное и «шторочное» появление,
   закреплённый горизонтальный скролл направлений, многослойный параллакс, липкая стеклянная панель. */
{
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const FINE = matchMedia('(hover: hover) and (pointer: fine)');
const wide = () => innerWidth > 900;
const LITE = () => window.PERF && PERF.lite;
const $ = id => document.getElementById(id);

// Прогресс чтения
const bar = document.createElement('div'); bar.id = 'progress'; document.body.prepend(bar);
// Световые пятна за курсором (двигаются transform-ом, без перерисовки)
const blobs = ['b1', 'b2', 'b3'].map(c => { const d = document.createElement('div'); d.className = 'blob ' + c; document.body.prepend(d); return {el: d, x: innerWidth / 2, y: innerHeight / 3}; });
let tx = innerWidth / 2, ty = innerHeight / 3, moving = false;
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; moving = true; }, {passive: true});

// Шапка: высота для липких элементов
const setHH = () => document.documentElement.style.setProperty('--hh', (document.querySelector('header')?.offsetHeight || 64) + 'px');
setHH(); addEventListener('resize', setHH);

// Индикатор меню
const nav = document.querySelector('header nav');
const ind = document.createElement('span'); ind.className = 'ind'; nav?.appendChild(ind);
let activeLink = null;
const moveInd = a => { if (!a || !nav) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; };
nav?.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a) moveInd(a); });
nav?.addEventListener('pointerleave', () => moveInd(activeLink));
const spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { activeLink = nav?.querySelector(`a[href="#${e.target.id}"]`) || null; moveInd(activeLink); } }, {rootMargin: '-45% 0px -50% 0px'});
['catalog', 'host', 'support'].forEach(id => $(id) && spy.observe($(id)));

// Split text: главный заголовок выезжает по словам
function split(el) {
 if (!el) return;
 const words = el.textContent.trim().split(/\s+/);
 el.innerHTML = words.map((w, i) => `<span class="sw"><span style="--i:${i}">${w.replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]))}</span></span>`).join(' ');
 el.classList.remove('split-in'); void el.offsetWidth; el.classList.add('split-in');
}

// Каскадное и «шторочное» появление
const rio = new IntersectionObserver(es => {
 let n = 0;
 for (const e of es) if (e.isIntersecting) { e.target.style.setProperty('--d', (n++ * 80) + 'ms'); e.target.classList.add('shown'); rio.unobserve(e.target); }
}, {threshold: .15});
// «Шторка» раскрывается каскадом, когда в кадр входит её раздел
const sio = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.querySelectorAll('.curtain:not(.shown)').forEach((el, i) => { el.style.setProperty('--d', i * 90 + 'ms'); el.classList.add('shown'); }); } }, {threshold: .2});
const watch = () => {
 document.querySelectorAll('.rv:not(.shown)').forEach(el => rio.observe(el));
 document.querySelectorAll('.curtain:not(.shown)').forEach(el => { const s = el.closest('section'); if (s) sio.observe(s); });
};

// 3D-наклон, блик и подсветка панелей за курсором
let tiltEl = null;
document.addEventListener('pointermove', e => {
 if (!FINE.matches || RM.matches || LITE()) return;
 const t = e.target.closest?.('.tilt');
 if (tiltEl && tiltEl !== t) { tiltEl.style.transform = ''; tiltEl.classList.remove('tilting'); }
 tiltEl = t;
 if (t) { const r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; t.classList.add('tilting'); t.style.transform = `perspective(900px) rotateX(${(.5 - py) * 7}deg) rotateY(${(px - .5) * 9}deg) translateZ(0)`; t.style.setProperty('--gx', px * 100 + '%'); t.style.setProperty('--gy', py * 100 + '%'); }
 const s = e.target.closest?.('.spot');
 if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('--sx', e.clientX - r.left + 'px'); s.style.setProperty('--sy', e.clientY - r.top + 'px'); }
}, {passive: true});

// Частицы-созвездие в фоне раздела «Как это работает»
function particles(host) {
 if (!host) return;
 const c = document.createElement('canvas'); c.className = 'pfx'; host.prepend(c);
 const g = c.getContext('2d'); let W = 0, H = 0, P = [], on = false, mx = -999, my = -999;
 const size = () => { const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio, 1.5); W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); const n = Math.round(Math.min(70, W * H / 16000)); P = Array.from({length: n}, () => ({x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, c: ['#ffd23f', '#2fbf71', '#3a7bff', '#ffffff'][Math.floor(Math.random() * 4)]})); };
 new ResizeObserver(size).observe(host);
 host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
 host.addEventListener('pointerleave', () => { mx = my = -999; });
 new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) requestAnimationFrame(step); }).observe(host);
 function step() {
  if (!on || RM.matches || LITE()) return;
  g.clearRect(0, 0, W, H);
  for (const p of P) {
   p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
   const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < 120) { p.x += dx / d * .8; p.y += dy / d * .8; }
  }
  g.lineWidth = 1;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 120) { g.strokeStyle = `rgba(150,180,255,${(1 - d / 120) * .22})`; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }
  for (const p of P) { g.fillStyle = p.c; g.globalAlpha = .75; g.beginPath(); g.arc(p.x, p.y, 1.8, 0, 7); g.fill(); } g.globalAlpha = 1;
  requestAnimationFrame(step);
 }
}

// Закреплённый горизонтальный скролл направлений
const pinSec = $('dests'), track = $('dest');
let pinOn = false, over = 0;
function pinSetup() {
 if (!pinSec || !track) return;
 pinOn = wide() && !RM.matches && !LITE();
 pinSec.classList.toggle('pinned', pinOn);
 if (!pinOn) { pinSec.style.height = ''; track.style.transform = ''; return; }
 over = Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
 pinSec.style.height = (innerHeight + over) + 'px';
}
addEventListener('resize', pinSetup);

// Липкая стеклянная панель фильтров
const filt = $('filters'); const sent = document.createElement('div'); sent.style.height = '1px';
filt?.before(sent);
new IntersectionObserver(es => filt?.classList.toggle('stuck', !es[0].isIntersecting && es[0].boundingClientRect.top < 0), {rootMargin: '-80px 0px 0px 0px'}).observe(sent);

// Один цикл кадров: прогресс, пятна, параллакс, закреплённый скролл
let lastY = -1;
function frame() {
 const y = scrollY;
 if (y !== lastY) {
  lastY = y;
  const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  if (!RM.matches && !LITE() && wide()) document.querySelectorAll('[data-depth]').forEach(el => { const r = el.parentElement.getBoundingClientRect(); const c = r.top + r.height / 2 - innerHeight / 2; el.style.transform = `translate3d(0,${(-c * +el.dataset.depth).toFixed(1)}px,0)`; });
  if (pinOn) { const r = pinSec.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); track.style.transform = `translate3d(${-p * over}px,0,0)`; $('destBar') && ($('destBar').style.transform = `scaleX(${p})`); }
 }
 if (moving && !RM.matches && !LITE()) {
  let still = true;
  blobs.forEach((b, i) => { const k = [.05, .03, .02][i]; b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; if (Math.abs(tx - b.x) > .5) still = false; b.el.style.transform = `translate3d(${b.x - 300}px,${b.y - 300}px,0)`; });
  if (still) moving = false;
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Если первые секунды страница рисуется медленно (< 35 кадров/с) — включаем облегчённый режим сами
if (window.PERF && PERF.auto && !PERF.lite) {
 let n = 0, t0 = 0;
 const probe = t => { if (!t0) t0 = t; n++; if (t - t0 < 2500) return requestAnimationFrame(probe); const fps = n * 1000 / (t - t0); if (fps < 35) { PERF.lite = true; document.documentElement.classList.add('lite'); pinSetup(); dispatchEvent(new Event('perf-lite')); } };
 addEventListener('load', () => setTimeout(() => requestAnimationFrame(probe), 1500));
}
window.FX = {split, watch, pinSetup, particles};
addEventListener('load', () => { pinSetup(); watch(); });
particles($('how'));
}
