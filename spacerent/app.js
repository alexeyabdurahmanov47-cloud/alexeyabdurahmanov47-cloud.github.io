/* SpaceRent — приложение */
{
const {CITIES, CTRY, RATES, TYPES, AMEN, T, LISTINGS, interior} = SR;
const $ = id => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const store = {get(k) { try { return localStorage.getItem('sr_' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('sr_' + k, v); } catch (e) {} }};
const use = n => (window.claude && window.claude.use) ? window.claude.use(n).catch(() => null) : Promise.resolve(null);

// ---------- Telegram Mini App ----------
// Имя бота поддержки (без @). Токен бота на сайте не хранится — он нужен только на сервере.
const SUPPORT_BOT = '';
const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData ? window.Telegram.WebApp : null;
if (tg) {
 try { tg.ready(); tg.expand(); tg.disableVerticalSwipes?.(); tg.setHeaderColor?.('#05070b'); tg.setBackgroundColor?.('#05070b'); } catch (e) {}
 document.documentElement.classList.add('in-tg');
}
const haptic = () => { try { tg?.HapticFeedback?.impactOccurred('light'); } catch (e) {} };

// ---------- Язык ----------
const LANGS = {ru: 'Русский', en: 'English', uz: 'Oʻzbekcha'};
const LOC = {ru: 'ru-RU', en: 'en-US', uz: 'uz-Latn-UZ'};
const nav = (navigator.language || 'ru').toLowerCase();
const tgLang = (tg?.initDataUnsafe?.user?.language_code || '').toLowerCase();
let lang = store.get('lang') || (tgLang && T[tgLang] ? tgLang : '') || (nav.startsWith('uz') ? 'uz' : /^(ru|kk|ky|tg|be|uk)/.test(nav) ? 'ru' : nav.startsWith('en') ? 'en' : 'ru');
if (!T[lang]) lang = 'ru';
const t = (k, v) => { let s = (T[lang][k] ?? T.ru[k] ?? k); if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };
let regionNames, curNames;
const mkNames = () => { regionNames = new Intl.DisplayNames([LOC[lang], 'en'], {type: 'region'}); try { curNames = new Intl.DisplayNames([LOC[lang], 'en'], {type: 'currency'}); } catch (e) { curNames = null; } };
mkNames();

// ---------- Страны (все ISO 3166-1) ----------
const enNames = new Intl.DisplayNames(['en'], {type: 'region', fallback: 'none'});
const SKIP = new Set(['EU', 'EZ', 'UN', 'ZZ', 'QO', 'XA', 'XB', 'AC', 'CP', 'DG', 'EA', 'IC', 'TA', 'CQ', 'QU']);
const CODES = [];
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b); if (SKIP.has(c)) continue; try { if (enNames.of(c)) CODES.push(c); } catch (e) {} }
const cname = cc => { try { return regionNames.of(cc); } catch (e) { return cc; } };
const cityName = c => lang === 'ru' ? c.ru : c.en;
const byCC = {}; CITIES.forEach(c => (byCC[c.cc] ||= []).push(c));

// ---------- Валюты ----------
let CURS = []; try { CURS = Intl.supportedValuesOf('currency'); } catch (e) { CURS = Object.keys(RATES); }
const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
const TZ = {'Asia/Tashkent': 'UZ', 'Asia/Samarkand': 'UZ', 'Asia/Almaty': 'KZ', 'Asia/Qostanay': 'KZ', 'Asia/Aqtau': 'KZ', 'Asia/Bishkek': 'KG', 'Asia/Dushanbe': 'TJ', 'Asia/Ashgabat': 'TM', 'Europe/Moscow': 'RU', 'Europe/Istanbul': 'TR', 'Asia/Tbilisi': 'GE', 'Asia/Yerevan': 'AM', 'Asia/Baku': 'AZ', 'Asia/Dubai': 'AE', 'Europe/London': 'GB', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Bangkok': 'TH'};
const guessCC = TZ[tz] || ((navigator.language || '').split('-')[1] || '').toUpperCase() || 'UZ';
let cur = store.get('cur') || (CTRY[guessCC] && RATES[CTRY[guessCC][1]] ? CTRY[guessCC][1] : 'USD');
if (!RATES[cur]) cur = 'USD';
const fmt = (v, c = cur, compact) => { try { return new Intl.NumberFormat(LOC[lang], {style: 'currency', currency: c, maximumFractionDigits: 0, notation: compact && v >= 10000 ? 'compact' : 'standard'}).format(v); } catch (e) { return Math.round(v) + ' ' + c; } };
const conv = usd => usd * RATES[cur];
const money = (usd, compact) => fmt(conv(usd), cur, compact);

// ---------- Состояние ----------
const today = new Date(); const ds = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = n => { const d = new Date(today); d.setDate(d.getDate() + n); return ds(d); };
let FAV = new Set(); try { FAV = new Set(JSON.parse(store.get('fav') || '[]')); } catch (e) {}
const saveFav = () => store.set('fav', JSON.stringify([...FAV]));
const S = {favOnly: false, cc: CODES.includes(guessCC) ? guessCC : 'UZ', city: -1, type: '', rooms: 0, rating: 0, pmin: null, pmax: null, guests: 2, am: new Set(), only3d: false, sort: 'rating', ai: null, area: null, page: 1};
let hostL = []; // объявления хозяев (из базы)

const allListings = () => LISTINGS.concat(hostL.filter(l => l.status === 'approved' || l.host === meId));
const byId = id => allListings().find(l => l.id === id);
const hav = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const centre = () => S.city >= 0 ? [CITIES[S.city].lat, CITIES[S.city].lon] : (byCC[S.cc]?.find(c => c.cap) ? [byCC[S.cc].find(c => c.cap).lat, byCC[S.cc].find(c => c.cap).lon] : null);
const lTitle = l => l.demo ? `${t('t_' + l.type)} ${T[lang].feat[l.feat]}` : l.title;
const lCity = l => l.demo ? cityName(CITIES[l.city]) : (l.city >= 0 && CITIES[l.city] ? cityName(CITIES[l.city]) : l.cityName || '');

function baseOk(l) {
 if (S.type && l.type !== S.type) return false;
 if (S.rooms && l.rooms < S.rooms) return false;
 if (S.rating && (l.rating || 0) < S.rating) return false;
 if (S.guests && l.guests < S.guests) return false;
 if (S.pmin != null && l.usd < S.pmin / RATES[cur]) return false;
 if (S.pmax != null && l.usd > S.pmax / RATES[cur]) return false;
 if (S.only3d && !(l.has3d || l.tour)) return false;
 for (const a of S.am) if (!l.am.includes(a)) return false;
 return true;
}
let note = '';
function results() {
 note = '';
 let R;
 if (S.favOnly) R = allListings().filter(l => FAV.has(l.id) && baseOk(l));
 else if (S.ai) R = S.ai.map(byId).filter(Boolean);
 else {
  const all = allListings().filter(baseOk);
  R = all.filter(l => l.cc === S.cc);
  if (S.city >= 0) {
   const c = CITIES[S.city];
   const inCity = R.filter(l => l.city === S.city || (!l.demo && hav(c.lat, c.lon, l.lat, l.lon) < 30));
   if (inCity.length) R = inCity;
   else { R = []; for (const r of [10, 25, 50]) { R = all.filter(l => hav(c.lat, c.lon, l.lat, l.lon) <= r + 30); if (R.length) { note = t('nearby', {r}); break; } } }
  }
  if (S.area) R = R.filter(l => hav(S.area.c[1], S.area.c[0], l.lat, l.lon) <= S.area.r);
 }
 const ce = centre();
 R.forEach(l => l._d = ce ? hav(ce[0], ce[1], l.lat, l.lon) : 0);
 if (S.city < 0) R.forEach(l => l._show = false); else R.forEach(l => l._show = true);
 const so = {rating: (a, b) => (b.rating || 5) - (a.rating || 5), cheap: (a, b) => a.usd - b.usd, exp: (a, b) => b.usd - a.usd, near: (a, b) => a._d - b._d, new: (a, b) => (a.age ?? -1) - (b.age ?? -1)}[S.sort];
 if (!S.ai) R.sort(so);
 return R;
}

// ---------- Карта мира (amCharts geodata: низкая и высокая детализация, области стран) ----------
const GEO = 'https://cdn.jsdelivr.net/npm/@amcharts/amcharts5-geodata@5.1.4/';
const geo = n => import(GEO + n + '.js').then(m => prepGeo(m.default));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
let world = [], C2 = null; const regCache = {};
function loadRegions(cc) {
 if (!C2) return Promise.resolve(null);
 const maps = (C2[cc] && C2[cc].maps) || [];
 const name = maps.find(m => /High$/.test(m) && !/Crimea|Territor/i.test(m)) || maps.find(m => !/Crimea|Territor/i.test(m));
 if (!name) return Promise.resolve(null);
 return regCache[name] ||= geo(name).catch(() => null);
}
const featOf = cc => world.find(f => f.props.cc === cc);
const fname = f => CODES.includes(f.props.cc) ? cname(f.props.cc) : f.props.name;

// ---------- Глобусы ----------
let cityPts = [];
const mkCityPts = () => { cityPts = CITIES.map(c => ({lon: c.lon, lat: c.lat, cap: c.cap, has: true, name: cityName(c), i: c.i, cc: c.cc})); };
mkCityPts();
const priceFn = (l, short) => short ? money(l.usd, true) : money(l.usd, true);
const tip = $('gtip');
const wide = () => innerWidth > 820;
const heroG = new Globe($('globe'), {auto: true, rot: [-64, -28], k: 1, cx: () => wide() ? .64 : .5, cy: () => wide() ? .52 : .3, fill: () => wide() ? .94 : .66, pinK: 7, fitW: .5, name: fname, price: priceFn, cities: () => cityPts,
 onHover: (f, x, y) => { if (!f || innerWidth < 820) { tip.style.display = 'none'; return; } const n = f.props.cc ? allListings().filter(l => l.cc === f.props.cc).length : 0; tip.textContent = fname(f) + (n ? ' · ' + t('found', {n}) : ''); tip.style.display = 'block'; tip.style.left = (x + 14) + 'px'; tip.style.top = (y + 14) + 'px'; },
 onCountry: f => { if (CODES.includes(f.props.cc)) setCountry(f.props.cc, true); },
 onCity: c => { setCountry(c.cc, false); setCity(c.i, true); },
 onPin: l => openListing(l)});
const mapG = new Globe($('map'), {rot: [-64, -28], k: 1, stars: false, fill: .9, pinK: 0, pulse: true, name: fname, price: priceFn, cities: () => cityPts,
 onPin: l => pinToCard(l), onCountry: f => { if (CODES.includes(f.props.cc)) setCountry(f.props.cc, true); }, onCity: c => { setCountry(c.cc, false); setCity(c.i, true); }});
function pinToCard(l) {
 if (innerWidth < 900 || mapG.active === l) return openListing(l);
 const i = cur_R.indexOf(l); if (i < 0) return openListing(l);
 if (i >= S.page * 24) { S.page = Math.ceil((i + 1) / 24); render(true); }
 const el = document.querySelector(`#list .card[data-id="${CSS.escape(l.id)}"]`); if (!el) return openListing(l);
 el.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth', block: 'center'});
 el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setActive(l.id);
}
const pickG = new Globe($('pickMap'), {rot: [-64, -28], k: 1, stars: false, fill: .9, pinK: 99999, scale: true, name: fname, price: priceFn, cities: () => cityPts,
 onPoint: ll => { W.lat = ll[1]; W.lon = ll[0]; pickG.mark = [ll[0], ll[1]]; pickG.dirty = true; $('hPt').textContent = t('pt', {a: ll[1].toFixed(5), b: ll[0].toFixed(5)}); }});
$('zIn').onclick = () => heroG.zoomBy(1.8); $('zOut').onclick = () => heroG.zoomBy(1 / 1.8);

function selectWorld() {
 const cc = S.cc;
 [heroG, mapG, pickG].forEach(g => { g.world = world; g.dirty = true; });
 [heroG, mapG].forEach(g => { g.selCC = cc; if (g.regCC !== cc) { g.regions = null; g.regCC = cc; } });
 loadRegions(cc).then(r => { if (S.cc === cc) [heroG, mapG].forEach(g => { g.regions = r; g.dirty = true; }); });
}
function pickRegions() { const cc = W.cc; pickG.selCC = cc; pickG.regions = null; loadRegions(cc).then(r => { if (W.cc === cc) { pickG.regions = r; pickG.dirty = true; } }); }
function focusMaps(anim) {
 const f = featOf(S.cc);
 if (S.city >= 0) { const c = CITIES[S.city]; const kc = g => Math.min(900, g.W * 6371 / (40 * g.R)); heroG.fly(c.lon, c.lat, kc(heroG)); mapG.fly(c.lon, c.lat, kc(mapG), anim ? 1400 : 1); }
 else if (f) { heroG.fitFeature(f); mapG.fitFeature(f, anim ? 1400 : 1); }
}

// ---------- Форма поиска ----------
function fillCountrySel(sel, val) {
 const list = CODES.map(c => [c, cname(c)]).sort((a, b) => a[1].localeCompare(b[1], LOC[lang]));
 sel.innerHTML = list.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join(''); sel.value = val;
}
function fillCitySel(sel, cc, val, all = true) {
 const cs = (byCC[cc] || []).slice().sort((a, b) => b.cap - a.cap || cityName(a).localeCompare(cityName(b), LOC[lang]));
 sel.innerHTML = (cs.length ? (all ? `<option value="-1">${esc(t('allCities'))}</option>` : '') : `<option value="-1">${esc(t('noCities'))}</option>`) + cs.map(c => `<option value="${c.i}">${esc(cityName(c))}</option>`).join('');
 sel.value = String(cs.some(c => c.i === val) ? val : (all || !cs.length ? -1 : cs[0].i));
}
function setCountry(cc, anim) { S.cc = cc; S.city = -1; S.ai = null; S.area = null; $('fCountry').value = cc; fillCitySel($('fCity'), cc, -1); selectWorld(); render(); if (anim) focusMaps(true); }
function setCity(i, anim) { S.city = +i; S.ai = null; S.area = null; $('fCity').value = String(i); render(); if (anim) focusMaps(true); }
$('fCountry').onchange = e => setCountry(e.target.value, true);
$('fCity').onchange = e => setCity(e.target.value, true);
$('fIn').value = addD(7); $('fOut').value = addD(10); $('fIn').min = ds(today);
const syncDates = (from, to) => { $(to[0]).value = $(from[0]).value; $(to[1]).value = $(from[1]).value; };
syncDates(['fIn', 'fOut'], ['fIn2', 'fOut2']); $('fIn2').min = ds(today);
['fIn', 'fOut'].forEach(i => $(i).addEventListener('change', () => syncDates(['fIn', 'fOut'], ['fIn2', 'fOut2'])));
['fIn2', 'fOut2'].forEach(i => $(i).addEventListener('change', () => { syncDates(['fIn2', 'fOut2'], ['fIn', 'fOut']); render(); }));
$('fGuests').oninput = e => { S.guests = Math.max(1, +e.target.value || 1); render(); };
$('sform').onsubmit = e => { e.preventDefault(); S.ai = null; render(); focusMaps(true); $('catalog').scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); };

// ---------- Фильтры ----------
function fillFilters() {
 $('fType').innerHTML = `<option value="">${esc(t('anyType'))}</option>` + TYPES.map(x => `<option value="${x}">${esc(t('t_' + x))}</option>`).join(''); $('fType').value = S.type;
 $('fSort').innerHTML = [['rating', 'sRating'], ['cheap', 'sCheap'], ['exp', 'sExp'], ['near', 'sNear'], ['new', 'sNew']].map(([v, k]) => `<option value="${v}">${esc(t(k))}</option>`).join(''); $('fSort').value = S.sort;
 const sym = fmt(0).replace(/[\d\s.,]/g, '') || cur;
 $('lMin').textContent = t('priceFrom') + ', ' + sym; $('lMax').textContent = t('priceTo') + ', ' + sym;
 $('chips').innerHTML = AMEN.map(a => `<button type="button" class="chip" data-a="${a}" aria-pressed="${S.am.has(a)}">${esc(t('a_' + a))}</button>`).join('') + `<button type="button" class="chip" data-a="3d" aria-pressed="${S.only3d}">${esc(t('only3d'))}</button><button type="button" class="chip" data-a="fav" aria-pressed="${S.favOnly}">♥ ${esc(t('favs'))} <span id="favN">${FAV.size || ''}</span></button>`;
}
$('chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const a = b.dataset.a; if (a === 'fav') { S.favOnly = !S.favOnly; b.setAttribute('aria-pressed', S.favOnly); S.page = 1; render(); return; } if (a === '3d') S.only3d = !S.only3d; else S.am.has(a) ? S.am.delete(a) : S.am.add(a); b.setAttribute('aria-pressed', a === '3d' ? S.only3d : S.am.has(a)); S.page = 1; render(); };
$('fType').onchange = e => { S.type = e.target.value; render(); };
$('fRooms').onchange = e => { S.rooms = +e.target.value; render(); };
$('fRating').onchange = e => { S.rating = +e.target.value; render(); };
$('fSort').onchange = e => { S.sort = e.target.value; render(); };
$('pMin').oninput = e => { S.pmin = e.target.value === '' ? null : +e.target.value; render(); };
$('pMax').oninput = e => { S.pmax = e.target.value === '' ? null : +e.target.value; render(); };
$('more').onclick = () => { S.page++; render(true); };
$('mCountry').onclick = () => { S.city = -1; S.area = null; $('fCity').value = '-1'; render(); const f = featOf(S.cc); if (f) mapG.fitFeature(f); };
$('mWorld').onclick = () => mapG.fly(mapG.center()[0], 20, 1);
$('mArea').onclick = () => { S.area = {c: mapG.center(), r: Math.max(2, mapG.kmView() / 2)}; S.ai = null; render(); };
$('tList').onclick = () => { $('cgrid').classList.remove('showmap'); $('tList').classList.remove('ghost'); $('tMap').classList.add('ghost'); };
$('tMap').onclick = () => { $('cgrid').classList.add('showmap'); $('tMap').classList.remove('ghost'); $('tList').classList.add('ghost'); requestAnimationFrame(() => mapG.resize()); };

// ---------- Карточки ----------
const plotN = l => 6 + (l.seed % 25);
const photoHTML = (l, v = 0) => {
 if (l.demo) return interior(l.seed, v);
 const p = l.photos && l.photos[v];
 return p ? `<img src="/_blob/${encodeURIComponent(p)}" alt="${esc(lTitle(l))}" loading="lazy" onload="this.parentNode.classList.remove('skel')">` : `<div style="display:grid;place-items:center;height:100%;color:#9aa3c7;font-weight:700">${esc(t('noPhoto'))}</div>`;
};
function card(l) {
 const tags = (l.demo ? '' : `<span class="tag host">${esc(t('hostBadge'))}</span>`) + (!l.demo && l.tour ? `<span class="tag t3d">${esc(t('d3'))}</span>` : '') + (l.status === 'pending' ? `<span class="tag">${esc(t('pending'))}</span>` : '');
 const rate = l.rating ? `★ ${l.rating.toFixed(1)}` : '';
 const d = l._d && l._show ? `<span>${esc(t('km', {d: l._d < 10 ? l._d.toFixed(1) : Math.round(l._d)}))}</span>` : '';
 return `<article class="card" tabindex="0" role="button" data-id="${esc(l.id)}" aria-label="${esc(lTitle(l))}"><div class="ph${(l.demo && !House3D.cached(l.id)) || (!l.demo && l.photos?.length) ? ' skel' : ''}">${l.demo ? (House3D.cached(l.id) ? `<img class="r3d ok" alt="${esc(lTitle(l))}" data-r="${esc(l.id)}" src="${House3D.cached(l.id)}">` : `<img class="r3d" alt="${esc(lTitle(l))}" data-r="${esc(l.id)}">`) + `<img class="scrub" alt=""><div class="dots"><i class="on"></i><i></i><i></i><i></i></div><span class="go3d${window.PERF && PERF.no3d ? ' no' : ''}"${window.PERF && PERF.no3d ? ' hidden' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7zm0 2.3L18.7 8 12 11.7 5.3 8zM5 9.7l6 3.3v6.7l-6-3.3zm8 10V13l6-3.3v6.7z" fill="currentColor"/></svg>${esc(t('v3go'))}</span>` : photoHTML(l)}<div class="tags">${tags}</div><button type="button" class="fav" aria-label="${esc(t('favAdd'))}" aria-pressed="${FAV.has(l.id)}"><svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.8 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.6 3.3 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg></button></div><div class="cb"><h3>${esc(lTitle(l))}</h3><div class="loc">${esc(lCity(l))}, ${esc(cname(l.cc))} · ${esc(t('roomsF', {n: l.rooms}))} · ${esc(t('guestsF', {n: l.guests}))}</div><div class="loc">${d}</div><div class="row"><span class="price">${esc(money(l.usd))} <small>${esc(t('perNight'))}</small></span><span class="rate">${esc(rate)}</span></div></div></article>`;
}
let cur_R = [], io;
function render(append) {
 if (!append) S.page = 1;
 const R = cur_R = results(), per = 24, shown = R.slice(0, S.page * per);
 const place = S.city >= 0 ? cityName(CITIES[S.city]) : cname(S.cc);
 $('count').innerHTML = esc(S.ai ? t('found', {n: R.length}) : t('foundIn', {p: place, n: R.length})) + (note ? ` <span class="note">· ${esc(note)}</span>` : '') + (S.ai ? ` <button class="btn small ghost" id="aiClr">${esc(t('aiReset'))}</button>` : '') + (S.area ? ` <button class="btn small ghost" id="areaClr">× ${esc(t('searchArea'))}</button>` : '');
 const first = new Map(), hadCards = !!document.querySelector('#list .card[data-id]');
 if (!RM.matches && hadCards) document.querySelectorAll('#list .card[data-id]').forEach(c => first.set(c.dataset.id, c.getBoundingClientRect()));
 $('list').innerHTML = shown.length ? shown.map(card).join('') : `<div class="empty">${esc(t('nothing'))}</div>`;
 if (!RM.matches) { let k = 0; document.querySelectorAll('#list .card[data-id]').forEach(c => { const r0 = first.get(c.dataset.id); if (r0) { const r1 = c.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top; if (dx || dy) c.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}], {duration: 520, easing: 'cubic-bezier(.2,.7,.1,1)'}); } else if (!append || k < 24) { const r1 = c.getBoundingClientRect(); if (r1.top < innerHeight && r1.bottom > 0) c.animate([{opacity: 0, transform: 'translateY(26px) scale(.96)'}, {opacity: 1, transform: 'none'}], {duration: 520, delay: Math.min(k++, 10) * 60, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'backwards'}); } }); }
 $('more').hidden = shown.length >= R.length;
 mapG.points = R; heroG.points = allListings(); mapG.dirty = heroG.dirty = true;
 if ($('aiClr')) $('aiClr').onclick = () => { S.ai = null; $('aiOut').textContent = ''; render(); };
 if ($('areaClr')) $('areaClr').onclick = () => { S.area = null; render(); };
 watchCards(); hydrate();
}
function hydrate() {
 document.querySelectorAll('#list img.r3d:not([src])').forEach(img => {
  const l = byId(img.dataset.r); if (!l) return; img.setAttribute('src', '');
  const ph = img.parentNode;
  House3D.thumb(l).then(u => { img.onload = () => { img.classList.add('ok'); ph.classList.remove('skel'); }; img.src = u; })
   .catch(() => { img.outerHTML = interior(l.seed, 0); ph.classList.remove('skel'); });
 });
}
function watchCards() {
 if (!RM.matches && matchMedia('(hover: hover)').matches) document.querySelectorAll('#list .card').forEach(c => {
  const l = byId(c.dataset.id); if (!l?.demo) return;
  const ph = c.querySelector('.ph'), sc = ph.querySelector('.scrub'), dots = ph.querySelectorAll('.dots i');
  let shots = null, zone = 0;
  c.addEventListener('mouseenter', () => { House3D.hover(ph, l); if (!shots) shots = House3D.roomShots(l).catch(() => null); });
  c.addEventListener('mouseleave', () => { House3D.unhover(); zone = 0; sc.classList.remove('on'); dots.forEach((d, i) => d.classList.toggle('on', i === 0)); });
  ph.addEventListener('mousemove', e => {
   const r = ph.getBoundingClientRect(), z = Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4));
   if (z === zone) return; zone = z; dots.forEach((d, i) => d.classList.toggle('on', i === z));
   if (z === 0) { sc.classList.remove('on'); return; }
   shots?.then(a => { if (zone !== z) return; const u = a && a[z - 1]; if (u) { sc.src = u; sc.classList.add('on'); } else { sc.classList.remove('on'); } });
  });
 });
 io?.disconnect();
 io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) setActive(e.target.dataset.id); }, {rootMargin: '-45% 0px -45% 0px'});
 document.querySelectorAll('#list .card').forEach(c => io.observe(c));
}
function setActive(id) { document.querySelectorAll('#list .card.on').forEach(c => c.classList.remove('on')); const el = document.querySelector(`#list .card[data-id="${CSS.escape(id)}"]`); el?.classList.add('on'); mapG.setActive(byId(id) || null); }
$('list').addEventListener('click', e => {
 const f = e.target.closest('.fav');
 if (f) { e.stopPropagation(); const id = f.closest('.card').dataset.id; FAV.has(id) ? FAV.delete(id) : FAV.add(id); saveFav(); f.setAttribute('aria-pressed', FAV.has(id)); f.classList.remove('pop'); void f.offsetWidth; if (FAV.has(id)) f.classList.add('pop'); haptic(); if ($('favN')) $('favN').textContent = FAV.size || ''; if (S.favOnly) render(); return; }
 const c = e.target.closest('.card'); if (!c) return;
 if (matchMedia('(hover: none)').matches && !RM.matches) { const ph = c.querySelector('.ph img.r3d'); if (ph) { ph.animate([{transform: 'scale(1)'}, {transform: 'scale(1.18)'}], {duration: 320, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards'}); setTimeout(() => openListing(byId(c.dataset.id), c), 300); return; } }
 openListing(byId(c.dataset.id), c);
});
$('list').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) { e.preventDefault(); openListing(byId(e.target.dataset.id), e.target); } });
$('list').addEventListener('pointerover', e => { const c = e.target.closest('.card'); if (c) setActive(c.dataset.id); });
addEventListener('claude:export', e => e.detail?.setRows?.('#list', cur_R.map(l => ({Title: lTitle(l), City: lCity(l), Country: cname(l.cc), Type: t('t_' + l.type), Rooms: l.rooms, Guests: l.guests, Price: money(l.usd), Rating: l.rating || '', Source: l.demo ? t('srcDemo') : t('srcHost')}))));

// ---------- Окно объявления ----------
const dlg = $('dlg');
function nights() { const a = new Date($('fIn').value), b = new Date($('fOut').value); const n = Math.round((b - a) / 864e5); return n > 0 ? n : 1; }
function openListing(l, cardEl) {
 if (!l) return;
 RECENT = [l.id, ...RECENT.filter(x => x !== l.id)].slice(0, 8); store.set('recent', JSON.stringify(RECENT));
 haptic();
 if (tg?.BackButton) { tg.BackButton.show(); tg.BackButton.onClick(closeDlg); }
 const go = () => { fillDialog(l); if (!dlg.open) dlg.showModal(); heroG.paused = mapG.paused = true; };
 const ph = cardEl?.querySelector('.ph');
 if (document.startViewTransition && ph && !RM.matches) {
  ph.style.viewTransitionName = 'lst';
  const tgt = () => l.demo ? $('v3') : $('gal')?.firstElementChild;
  const tr = document.startViewTransition(() => { ph.style.viewTransitionName = ''; go(); const g = tgt(); if (g) g.style.viewTransitionName = 'lst'; });
  tr.finished.finally(() => { const g = tgt(); if (g) g.style.viewTransitionName = ''; });
 } else go();
}
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { try { tg?.BackButton.offClick(closeDlg); tg?.BackButton.hide(); } catch (e) {} Tour.close(); heroG.paused = mapG.paused = false; heroG.dirty = mapG.dirty = true; });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function fillDialog(l) {
 House3D.unhover(); Tour.close();
 const n = l.demo ? 3 : Math.max(1, l.photos?.length || 0);
 const slides = Array.from({length: n}, (_, i) => `<div>${photoHTML(l, i)}<div class="night"></div></div>`).join('');
 const host = !l.demo ? hosts[l.host] : null;
 const upd = l.demo ? new Date(today - l.age * 864e5) : new Date(l.created || Date.now());
 const am = l.am.map(a => `<span>${esc(t('a_' + a))}</span>`).join('');
 const ratesOpts = Object.keys(RATES).map(c => `<option value="${c}"${c === cur ? ' selected' : ''}>${c}</option>`).join('');
 const viewer = l.demo ? `<div id="v3"><img id="ext" class="vposter${House3D.cached(l.id) ? ' ok' : ''}" alt="${esc(lTitle(l))}"${House3D.cached(l.id) ? ` src="${House3D.cached(l.id)}"` : ''}><div class="vtop"><button id="vOut" aria-pressed="true">${esc(t('v_out'))}</button><button id="vIn">${esc(t('v_in'))}</button><button id="vPlan" hidden>${esc(t('v_plan'))}</button></div><div class="vrooms" id="vRooms" hidden></div><div class="vcard" id="vCard" hidden aria-live="polite"></div><div class="vload" id="vLoad">${esc(t('v_load'))}</div><div class="vhint">${esc(t('v_hint'))}</div></div>` : '';
 $('dl').innerHTML = `<div class="dtop"><button class="xbtn" id="dX" aria-label="Закрыть">×</button>${viewer}<div class="gal" id="gal"${l.demo ? ' hidden' : ''}>${slides}</div>${n > 1 ? `<div class="gnav" id="gNav"${l.demo ? ' hidden' : ''}><button id="gP" aria-label="←">‹</button><button id="gN" aria-label="→">›</button></div>` : ''}</div>
 <div class="dbody"><div>
  ${l.demo ? '' : `<div><span class="tag host">${esc(t('hostBadge'))}</span></div>`}
  <h2>${esc(lTitle(l))}</h2>
  <div class="note">${esc(lCity(l))}, ${esc(cname(l.cc))}${l.addr ? ' · ' + esc(l.addr) : ''}</div>
  <div class="facts"><span>${esc(t('t_' + l.type))}</span><span>${esc(t('roomsF', {n: l.rooms}))}</span><span>${esc(t('guestsF', {n: l.guests}))}</span><span>${esc(t('area2', {n: l.area}))}</span>${l.demo && (l.type === 'house' || l.type === 'villa') ? `<span>${esc(t('plotF', {n: plotN(l), m: plotN(l) * 100}))}</span>` : ''}${l.rating ? `<span>★ ${l.rating.toFixed(1)} · ${l.reviews}</span>` : ''}${l.minN > 1 ? `<span>${esc(t('minNF', {n: l.minN}))}</span>` : ''}</div>
  ${l.desc ? `<p style="white-space:pre-line">${esc(l.desc)}</p>` : ''}
  <div class="facts">${am}</div>
  ${l.demo ? `<div class="plan tilt" id="plan" hidden><strong>${esc(t('planTitle'))}</strong><div class="note">${esc(t('planHint'))}</div><svg id="planSvg" role="img" aria-label="${esc(t('planTitle'))}"></svg></div>` : ''}
  <label class="dn">${esc(t('dayNight'))} ☀<input type="range" id="dn" min="0" max="1" step=".01" value="0">☾</label>
  ${l.demo ? `<p class="note">${esc(t('tourDemo'))}</p>` : ''}
  ${l.tour ? `<a class="btn ghost" href="${esc(l.tour)}" target="_blank" rel="noopener">${esc(t('extTour'))}</a>` : ''}
  <p class="note">${esc(t('source', {s: l.demo ? t('srcDemo') : t('srcHost')}))} · ${esc(t('updated', {d: upd.toLocaleDateString(LOC[lang])}))}</p>
 </div>
 <aside class="book">
  <div class="price" style="font-size:26px">${esc(money(l.usd))} <small>${esc(t('perNight'))}</small></div>
  ${!l.demo && l.cur && l.cur !== cur ? `<div class="note">${esc(fmt(l.price, l.cur))} · ${esc(t('rateNote'))}</div>` : `<div class="note">${esc(t('rateNote'))}</div>`}
  <div class="cal" id="cal"></div>
  <div class="sum" id="sum" aria-live="polite"></div>
  <button class="btn mag" id="bk">${esc(t('book'))}</button>
  <div class="note" id="bkMsg" aria-live="polite"></div>
  <button class="btn ghost mag" id="onMap">${esc(t('showMap'))}</button>
  <div><strong style="font-size:14px">${esc(t('conv'))}</strong><div class="conv"><input id="cvA" type="number" class="field" value="100" style="min-height:44px;border-radius:12px;border:1px solid var(--line);background:#080d1a;padding:0 10px;font-size:16px"><select id="cvC" style="min-height:44px;border-radius:12px;border:1px solid var(--line);background:#080d1a;padding:0 8px;font-size:16px">${ratesOpts}</select></div><div id="cvR" style="margin-top:8px;font-weight:700"></div></div>
 </aside></div>`;
 $('dX').onclick = () => dlg.close();
 const gal = $('gal');
 if ($('gN')) { $('gN').onclick = () => gal.scrollBy({left: gal.clientWidth, behavior: 'smooth'}); $('gP').onclick = () => gal.scrollBy({left: -gal.clientWidth, behavior: 'smooth'}); }
 gal.tabIndex = 0; gal.onkeydown = e => { if (e.key === 'ArrowRight') gal.scrollBy({left: gal.clientWidth}); if (e.key === 'ArrowLeft') gal.scrollBy({left: -gal.clientWidth}); };
 calendar(l);
 const cv = () => { const a = +$('cvA').value || 0, from = $('cvC').value; $('cvR').textContent = `${fmt(a, from)} ≈ ${fmt(a / RATES[from] * RATES[cur])}`; };
 $('cvA').oninput = cv; $('cvC').onchange = cv; cv();
 $('dn').oninput = e => { const v = +e.target.value; gal.style.setProperty('--n', v); gal.querySelectorAll('.nightsky').forEach(x => x.setAttribute('opacity', v * .95)); gal.querySelectorAll('.glow').forEach(x => x.setAttribute('opacity', v * .85)); Tour.cur?.night(v); };
 $('bk').onclick = () => { $('bkMsg').textContent = l.demo ? t('bookDemo') : t('bookNote') + (host?.contact ? ' ' + t('contactHost', {c: host.contact}) : ''); };
 $('onMap').onclick = () => { dlg.close(); $('catalog').scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); if (innerWidth < 900) $('tMap').click(); mapG.setActive(l); mapG.fly(l.lon, l.lat, Math.min(900, mapG.W * 6371 / (8 * mapG.R))); };
 if (l.demo) startViewer(l);
}
// Календарь с диапазоном и расчётом стоимости
function countTo(el, to) {
 const from = +el.dataset.v || 0; el.dataset.v = to;
 if (RM.matches) { el.textContent = money(to); return; }
 const t0 = performance.now(); const step = n => { const p = Math.min(1, (n - t0) / 450), e = 1 - Math.pow(1 - p, 3); el.textContent = money(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function calendar(l) {
 const box = $('cal'), sum = $('sum'); if (!box) return;
 const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
 let s = parse($('fIn').value), e = parse($('fOut').value); if (e <= s) { e = new Date(s); e.setDate(e.getDate() + 1); }
 let view = new Date(s.getFullYear(), s.getMonth(), 1);
 const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
 const wk = Array.from({length: 7}, (_, i) => new Intl.DateTimeFormat(LOC[lang], {weekday: 'short'}).format(new Date(2024, 0, 1 + i)));
 sum.innerHTML = `<div><span id="sN"></span><b id="sA"></b></div><div><span>${esc(t('clean'))}</span><b id="sC"></b></div><div class="tot"><span>${esc(t('totalPay'))}</span><b id="sT"></b></div><div class="note"><span>${esc(t('deposit'))}</span><b id="sD"></b></div><div class="note">${esc(t('calcNote'))}</div>`;
 const upd = () => {
  const n = e ? Math.max(1, Math.round((e - s) / 864e5)) : 0, clean = Math.round(l.usd * .3 + 6);
  $('sN').textContent = e ? t('nightsX', {n, p: money(l.usd)}) : t('pickDates');
  countTo($('sA'), l.usd * n); countTo($('sC'), e ? clean : 0); countTo($('sT'), e ? l.usd * n + clean : 0); countTo($('sD'), l.usd);
  if (e) { $('fIn').value = ds(s); $('fOut').value = ds(e); syncDates(['fIn', 'fOut'], ['fIn2', 'fOut2']); }
 };
 const draw = () => {
  const y = view.getFullYear(), m = view.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) { const dt = new Date(y, m, d), k = ds(dt), cls = +dt === +s ? 's' : e && +dt === +e ? 'e' : e && dt > s && dt < e ? 'in' : ''; cells += `<button type="button" data-d="${k}" class="${cls}"${dt < t0 ? ' disabled' : ''}>${d}</button>`; }
  box.innerHTML = `<div class="calh"><button type="button" id="cP" aria-label="‹">‹</button><span>${esc(new Intl.DateTimeFormat(LOC[lang], {month: 'long', year: 'numeric'}).format(view))}</span><button type="button" id="cN" aria-label="›">›</button></div><div class="calg">${wk.map(w => `<b>${esc(w)}</b>`).join('')}${cells}</div>`;
  $('cP').onclick = () => { view = new Date(y, m - 1, 1); draw(); }; $('cN').onclick = () => { view = new Date(y, m + 1, 1); draw(); };
 };
 box.onclick = ev => {
  const b = ev.target.closest('button[data-d]'); if (!b) return; const d = parse(b.dataset.d);
  if (!s || e) { s = d; e = null; } else if (d <= s) { s = d; } else { e = d; const mn = l.minN || 1; if ((e - s) / 864e5 < mn) { e = new Date(s); e.setDate(e.getDate() + mn); } }
  haptic(); draw(); upd();
 };
 draw(); upd();
}
// Интерактивная планировка с наклоном
function drawPlan(tr) {
 const svg = $('planSvg'); if (!svg) return;
 const R = tr.rooms, W = tr.intr.W, D = tr.intr.D, pad = .3;
 svg.setAttribute('viewBox', `${-W / 2 - pad} ${-D - pad} ${W + pad * 2} ${D * 2 + pad * 2}`);
 const cnt = {}, tot = {}; R.forEach(x => tot[x.k] = (tot[x.k] || 0) + 1);
 svg.innerHTML = R.map((x, i) => { cnt[x.k] = (cnt[x.k] || 0) + 1; const nm = t('rm_' + x.k) + (tot[x.k] > 1 ? ' ' + cnt[x.k] : ''); const fs = Math.min(.5, x.w / Math.max(4, nm.length) * 1.6);
  return `<rect class="r" data-i="${i}" x="${x.x0}" y="${x.z0}" width="${x.w}" height="${D}" fill="${x.k === 'terrace' || x.k === 'balcony' ? 'rgba(47,191,113,.18)' : 'rgba(58,123,255,.12)'}" stroke="#9aa6c2" stroke-width=".06"/><text x="${x.cx}" y="${x.cz - .1}" text-anchor="middle" style="font-size:${fs}px">${esc(nm)}</text><text x="${x.cx}" y="${x.cz + fs}" text-anchor="middle" style="font-size:${fs * .8}px;fill:#ffd23f">${x.area} m²</text>`; }).join('');
 svg.onclick = e => { const r = e.target.closest('rect.r'); if (!r) return; tr.room(+r.dataset.i); $('dl').scrollTo({top: 0, behavior: RM.matches ? 'auto' : 'smooth'}); };
 $('plan').hidden = false;
}
// 3D-осмотр: подлёт, вход, план, комнаты, карточка комнаты
async function startViewer(l) {
 const box = $('v3'); if (!box) return;
 if (window.PERF && PERF.no3d) { box.hidden = true; $('gal').hidden = false; if ($('gNav')) $('gNav').hidden = false; const n = document.createElement('p'); n.className = 'note'; n.style.color = '#ffd23f'; n.textContent = t('no3dNote'); $('gal').after(n); return; }
 const rooms = Tour.roomList(l), cnt = {}, tot = {};
 rooms.forEach(x => tot[x.k] = (tot[x.k] || 0) + 1);
 const label = rooms.map(x => { cnt[x.k] = (cnt[x.k] || 0) + 1; return t('rm_' + x.k) + (tot[x.k] > 1 ? ' ' + cnt[x.k] : ''); });
 const fade = () => { box.classList.add('fade'); setTimeout(() => box.classList.remove('fade'), 380); };
 const ui = {
  arrived: () => $('vIn')?.classList.add('pulse'),
  mode: m => { $('vIn')?.classList.remove('pulse'); $('vOut').setAttribute('aria-pressed', m === 'ext'); $('vIn').hidden = m !== 'ext'; $('vPlan').hidden = m === 'ext'; $('vPlan').setAttribute('aria-pressed', m === 'plan'); $('vRooms').hidden = m === 'ext'; },
  room: x => {
   const c = $('vCard'); document.querySelectorAll('#vRooms button').forEach(b => b.setAttribute('aria-pressed', x ? +b.dataset.i === Tour.cur?.rooms.indexOf(x) : false));
   document.querySelectorAll('#planSvg rect.r').forEach(r => r.classList.toggle('on', !!x && +r.dataset.i === Tour.cur?.rooms.indexOf(x)));
   if (!x) { c.hidden = true; return; }
   const i = Tour.cur.rooms.indexOf(x);
   c.innerHTML = `<h3>${esc(label[i] || t('rm_' + x.k))}</h3><div class="va">${esc(t('area2', {n: x.area}))}</div><b>${esc(t('v_why'))}</b><p>${esc(t('rd_' + x.k))}</p><b>${esc(t('v_what'))}</b><ul>${t('rf_' + x.k).split('|').map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="vnav"><button type="button" id="rPrev"${i === 0 ? ' disabled' : ''}>← ${esc(t('v_prev'))}</button><button type="button" id="rNext"${i >= Tour.cur.rooms.length - 1 ? ' disabled' : ''}>${esc(t('v_next'))} →</button></div>`;
   $('rPrev').onclick = () => Tour.cur.room(i - 1); $('rNext').onclick = () => Tour.cur.room(i + 1);
   c.hidden = false;
  }};
 House3D.thumb(l).then(u => { const im = $('ext'); if (im) { im.onload = () => im.classList.add('ok'); im.src = u; } }).catch(() => {});
 try {
  const tr = await Tour.open(box, l, t, ui);
  if (!$('v3')) return;
  $('vLoad').hidden = true; box.classList.add('live');
  tr.night(+$('dn').value);
  $('vRooms').innerHTML = `<span>${esc(t('v_rooms'))}</span>` + tr.rooms.map((x, i) => `<button data-i="${i}" aria-pressed="false">${esc(label[i])}</button>`).join('');
  $('vRooms').onclick = e => { const b = e.target.closest('button'); if (b) tr.room(+b.dataset.i); };
  $('vOut').onclick = () => { fade(); tr.exterior(); };
  $('vIn').onclick = () => { fade(); tr.plan(); };
  $('vPlan').onclick = () => tr.plan();
  drawPlan(tr);
 } catch (e) {
  if (!$('v3')) return; box.hidden = true; $('gal').hidden = false; if ($('gNav')) $('gNav').hidden = false;
  const n = document.createElement('p'); n.className = 'note'; n.style.color = '#ffd23f'; n.textContent = t('v_fail') + ' (' + String(e && e.message || e).slice(0, 120) + ')'; $('gal').after(n);
 }
}

// ---------- ИИ-поиск ----------
function findCity(s) { if (!s) return null; const q = norm(s) || s.toLowerCase(); return CITIES.find(c => norm(c.en) === q || c.ru.toLowerCase() === s.toLowerCase()) || CITIES.find(c => norm(c.en).includes(q) || c.ru.toLowerCase().includes(s.toLowerCase())); }
function toolSearch(i) {
 let R = allListings();
 if (i.country_code) R = R.filter(l => l.cc === String(i.country_code).toUpperCase());
 if (i.city) { const c = findCity(i.city); if (c) R = R.filter(l => l.city === c.i || hav(c.lat, c.lon, l.lat, l.lon) < 30); else R = []; }
 if (i.max_price_usd) R = R.filter(l => l.usd <= i.max_price_usd);
 if (i.min_price_usd) R = R.filter(l => l.usd >= i.min_price_usd);
 if (i.min_rooms) R = R.filter(l => l.rooms >= i.min_rooms);
 if (i.guests) R = R.filter(l => l.guests >= i.guests);
 if (i.type) R = R.filter(l => l.type === i.type);
 if (i.amenities?.length) R = R.filter(l => i.amenities.every(a => l.am.includes(a)));
 if (i.has_3d) R = R.filter(l => l.has3d || l.tour);
 R.sort(i.sort === 'cheap' ? (a, b) => a.usd - b.usd : i.sort === 'expensive' ? (a, b) => b.usd - a.usd : (a, b) => (b.rating || 5) - (a.rating || 5));
 return {total: R.length, items: R.slice(0, 25).map(l => ({id: l.id, city: l.demo ? CITIES[l.city].en : l.cityName, country: l.cc, type: l.type, rooms: l.rooms, guests: l.guests, area_m2: l.area, price_usd: l.usd, rating: l.rating, amenities: l.am, has_3d: !!(l.has3d || l.tour), demo: !!l.demo}))};
}
function localAI(q) {
 const s = q.toLowerCase(); const i = {};
 const c = CITIES.find(c => s.includes(c.ru.toLowerCase().slice(0, Math.max(4, c.ru.length - 2))) || s.includes(c.en.toLowerCase()));
 if (c) i.city = c.en;
 const m = s.match(/(?:\$|до|under|gacha)\s*(\d+)/) || s.match(/(\d+)\s*\$/); if (m) i.max_price_usd = +m[1];
 if (/двуш|2[- ]?(комн|xona|room)/.test(s)) i.min_rooms = 2; if (/тр[её]ш|3[- ]?(комн|xona|room)/.test(s)) i.min_rooms = 3;
 const am = []; if (/соба|кош|живот|pet|dog|it |mushuk|hayvon/.test(s)) am.push('pets'); if (/бассейн|pool|basseyn/.test(s)) am.push('pool'); if (/парков|parking/.test(s)) am.push('parking'); if (am.length) i.amenities = am;
 if (/3d|3д/.test(s)) i.has_3d = true;
 return {i, c};
}
$('aiForm').onsubmit = async e => {
 e.preventDefault(); const q = $('aiQ').value.trim(); if (!q) return;
 const out = $('aiOut'); out.textContent = t('aiWait');
 const sample = await use('sample');
 const apply = (ids, cc, city, reply) => {
  ids = ids.filter(id => byId(id));
  if (cc && CODES.includes(cc)) { S.cc = cc; $('fCountry').value = cc; fillCitySel($('fCity'), cc, -1); }
  const c = findCity(city); S.city = c && c.cc === S.cc ? c.i : -1; $('fCity').value = String(S.city);
  S.ai = ids; S.area = null; selectWorld(); render();
  const first = byId(ids[0]); if (first) { const k = g => Math.min(900, g.W * 6371 / (60 * g.R)); heroG.fly(first.lon, first.lat, k(heroG)); mapG.fly(first.lon, first.lat, k(mapG)); } else focusMaps(true);
  out.textContent = reply;
 };
 if (!sample) {
  const {i} = localAI(q); let r = toolSearch(i);
  for (const k of ['amenities', 'min_rooms', 'max_price_usd']) { if (r.items.length) break; delete i[k]; r = toolSearch(i); }
  apply(r.items.map(x => x.id), r.items[0]?.country, i.city, t('aiNone') + ' ' + t('found', {n: r.items.length}));
  return;
 }
 const lname = {ru: 'Russian', en: 'English', uz: 'Uzbek (Latin script)'}[lang];
 const tools = [{name: 'search_listings', description: 'Search the SpaceRent listings database. Returns the total count and up to 25 matching listings with their ids. Prices are USD per night.', inputSchema: {type: 'object', properties: {country_code: {type: 'string', description: 'ISO 3166-1 alpha-2 code'}, city: {type: 'string', description: 'City name in English'}, max_price_usd: {type: 'number'}, min_price_usd: {type: 'number'}, min_rooms: {type: 'integer'}, guests: {type: 'integer'}, type: {type: 'string', enum: TYPES}, amenities: {type: 'array', items: {type: 'string', enum: AMEN}}, has_3d: {type: 'boolean'}, sort: {type: 'string', enum: ['rating', 'cheap', 'expensive']}}}, execute: i => toolSearch(i || {})}];
 const prompt = `You are the search assistant of SpaceRent, an apartment rental website. Use the search_listings tool to find listings that fit the user's request; call it again with relaxed filters if nothing is found. Use only listings returned by the tool and never invent listings, prices or places. Convert prices the user gives in other currencies to USD approximately (1 USD ≈ ${RATES.UZS} UZS, ${RATES.RUB} RUB, ${RATES.KZT} KZT, ${RATES.EUR} EUR). When you are done, answer with only a JSON object and nothing else: {"reply": "1-2 short sentences in ${lname} about what you found, saying which filters you relaxed if any", "ids": ["up to 12 listing ids, best first"], "country_code": "ISO2 of the main place or empty string", "city": "main city in English or empty string"}.\n\nUser request: """${q.slice(0, 500)}"""`;
 try {
  const res = await sample(prompt, {tools, modelTier: 'default'});
  const txt = res.text || ''; const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  apply(Array.isArray(j.ids) ? j.ids.map(String) : [], String(j.country_code || '').toUpperCase(), String(j.city || ''), String(j.reply || ''));
 } catch (err) {
  if (err && err.code === 'not_granted') { const {i} = localAI(q); const r = toolSearch(i); apply(r.items.map(x => x.id), r.items[0]?.country, i.city, t('aiNone')); }
  else out.textContent = t('aiErr');
 }
};

// ---------- Хозяева: вход, профиль, мастер, модерация ----------
let db = null, user = null, assets = null, meId = null, meName = '', isAdmin = false, ready = false;
let hosts = {};
const W = {step: 1, cc: null, city: -1, lat: null, lon: null, photos: [], am: new Set()};
function hostToListing(hid, d, x) {
 const usd = RATES[x.cur] ? x.price / RATES[x.cur] : x.price;
 return {id: x.id, demo: false, host: hid, cc: x.cc, city: x.city, cityName: x.cityName, addr: x.addr, lat: x.lat, lon: x.lon, type: x.type, rooms: x.rooms, guests: x.guests, area: x.area, usd: Math.round(usd * 100) / 100, price: x.price, cur: x.cur, rating: null, reviews: 0, am: x.am || [], has3d: false, tour: x.tour, title: x.title, desc: x.desc, photos: x.photos || [], created: x.created, status: x.status, minN: x.minN};
}
function rebuildHost() {
 hostL = []; for (const [hid, d] of Object.entries(hosts)) for (const x of d.listings || []) hostL.push(hostToListing(hid, d, x));
 render(); renderMine(); renderMod(); renderDest();
}
function renderProfile() {
 const b = $('profBody');
 if (!db || !meId) { b.innerHTML = `<p class="note">${esc(t('noLogin'))}</p>`; $('who').textContent = ''; return; }
 const d = hosts[meId] || {};
 $('who').textContent = meName ? t('signedAs', {n: meName}) : '';
 b.innerHTML = `<div class="g2"><label class="field wide"><span>${esc(t('dispName'))}</span><input id="pName" maxlength="60" value="${esc(d.name || meName || '')}"></label><label class="field wide"><span>${esc(t('contact'))}</span><input id="pContact" maxlength="80" value="${esc(d.contact || '')}"></label></div><p class="note">${esc(t('contactNote'))}</p><button class="btn small mag" id="pSave">${esc(t('save'))}</button> <span class="note" id="pMsg"></span>`;
 $('pSave').onclick = async () => {
  if (!ready) return;
  const cur0 = hosts[meId] || {listings: []};
  try { await db.doc('hosts/' + meId).set({...cur0, name: $('pName').value.trim().slice(0, 60), contact: $('pContact').value.trim().slice(0, 80), updated: Date.now()}); $('pMsg').textContent = t('saved'); } catch (e) { $('pMsg').textContent = e?.message || 'error'; }
 };
}
function renderMine() {
 const m = $('mine'); if (!meId) { m.innerHTML = ''; return; }
 const L = (hosts[meId]?.listings || []);
 m.innerHTML = L.length ? L.map(x => `<div class="it"><span>${esc(x.title)} · ${esc(x.cityName || '')}</span><span class="st ${x.status === 'approved' ? 'ok' : ''}">${esc(t(x.status))}</span><button class="btn small ghost" data-del="${esc(x.id)}">${esc(t('del'))}</button></div>`).join('') : `<p class="note">${esc(t('noneMine'))}</p>`;
 m.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const d = hosts[meId]; await db.doc('hosts/' + meId).set({...d, listings: d.listings.filter(x => x.id !== b.dataset.del), updated: Date.now()}); });
}
function renderMod() {
 $('modWrap').hidden = !isAdmin; if (!isAdmin) return;
 const P = []; for (const [hid, d] of Object.entries(hosts)) for (const x of d.listings || []) if (x.status === 'pending') P.push([hid, d, x]);
 $('mod').innerHTML = P.length ? P.map(([hid, d, x]) => `<div class="it"><span>${esc(x.title)} · ${esc(x.cityName || '')}, ${esc(cname(x.cc))} · ${esc(fmt(x.price, x.cur))}</span><span><button class="btn small" data-ok="${esc(hid)}|${esc(x.id)}">${esc(t('approve'))}</button> <button class="btn small ghost" data-no="${esc(hid)}|${esc(x.id)}">${esc(t('reject'))}</button></span></div>`).join('') : `<p class="note">${esc(t('noPending'))}</p>`;
 const setSt = async (key, st) => { const [hid, id] = key.split('|'); const d = hosts[hid]; await db.doc('hosts/' + hid).set({...d, listings: d.listings.map(x => x.id === id ? {...x, status: st} : x)}); };
 $('mod').querySelectorAll('[data-ok]').forEach(b => b.onclick = () => setSt(b.dataset.ok, 'approved'));
 $('mod').querySelectorAll('[data-no]').forEach(b => b.onclick = () => setSt(b.dataset.no, 'rejected'));
}
// Мастер
function wizInit() {
 fillCountrySel($('hCountry'), W.cc || S.cc); W.cc = $('hCountry').value;
 fillCitySel($('hCity'), W.cc, W.city, false); W.city = +$('hCity').value;
 $('hType').innerHTML = TYPES.map(x => `<option value="${x}">${esc(t('t_' + x))}</option>`).join('');
 $('hCur').innerHTML = Object.keys(RATES).map(c => `<option value="${c}">${c}${curNames ? ' — ' + esc(curNames.of(c)) : ''}</option>`).join(''); $('hCur').value = CTRY[W.cc]?.[1] && RATES[CTRY[W.cc][1]] ? CTRY[W.cc][1] : cur;
 $('hAms').innerHTML = AMEN.map(a => `<button type="button" class="chip" data-a="${a}" aria-pressed="${W.am.has(a)}">${esc(t('a_' + a))}</button>`).join('');
 wizSteps();
}
function wizSteps() {
 $('steps').innerHTML = [1, 2, 3, 4].map(i => `<span class="${i === W.step ? 'on' : ''}">${esc(t('st' + i))}</span>`).join('');
 for (let i = 1; i <= 4; i++) $('w' + i).hidden = i !== W.step;
 $('wBack').style.visibility = W.step > 1 ? 'visible' : 'hidden';
 $('wNext').textContent = W.step === 4 ? t('send') : t('next');
 if (W.step === 1) requestAnimationFrame(() => pickG.resize());
}
const pickFocus = () => { const c = CITIES[W.city]; const f = featOf(W.cc); if (c) pickG.fly(c.lon, c.lat, Math.min(900, pickG.W * 6371 / (250 * pickG.R)), 900); else if (f) pickG.fitFeature(f, 900); };
$('hCountry').onchange = e => { W.cc = e.target.value; pickRegions(); fillCitySel($('hCity'), W.cc, -1, false); W.city = +$('hCity').value; W.lat = W.lon = null; pickG.mark = null; $('hPt').textContent = ''; pickFocus(); };
$('hCity').onchange = e => { W.city = +e.target.value; pickFocus(); };
$('hAms').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const a = b.dataset.a; W.am.has(a) ? W.am.delete(a) : W.am.add(a); b.setAttribute('aria-pressed', W.am.has(a)); };
$('wBack').onclick = () => { if (W.step > 1) { W.step--; wizSteps(); } };
$('wNext').onclick = async () => {
 const msg = $('msg'); msg.textContent = '';
 if (!db || !meId) { msg.textContent = t('noLogin'); return; }
 if (!hosts[meId]?.name) { msg.textContent = t('needProfile'); return; }
 if (W.step === 1 && W.lat == null) { msg.textContent = t('needPoint'); return; }
 if (W.step === 2 && !$('hTitle').value.trim()) { msg.textContent = t('needTitle'); return; }
 if (W.step < 4) { W.step++; wizSteps(); return; }
 const c = CITIES[W.city];
 const x = {id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cc: W.cc, city: c && c.cc === W.cc ? W.city : -1, cityName: c && c.cc === W.cc ? c.en : '', addr: $('hAddr').value.trim().slice(0, 120), lat: W.lat, lon: W.lon,
  title: $('hTitle').value.trim().slice(0, 80), type: $('hType').value, rooms: Math.max(1, +$('hRooms').value || 1), guests: Math.max(1, +$('hGuests').value || 1), area: Math.max(8, +$('hArea').value || 30), desc: $('hDesc').value.trim().slice(0, 1500),
  am: [...W.am], photos: W.photos.slice(0, 10), tour: /^https:\/\//.test($('hTour').value.trim()) ? $('hTour').value.trim().slice(0, 300) : '', price: Math.max(1, +$('hPrice').value || 1), cur: $('hCur').value, minN: Math.max(1, +$('hMinN').value || 1), status: isAdmin ? 'approved' : 'pending', created: Date.now()};
 const d = hosts[meId];
 try {
  await db.doc('hosts/' + meId).set({...d, listings: [...(d.listings || []), x], updated: Date.now()});
  msg.textContent = isAdmin ? t('sentOk') : t('sent');
  W.step = 1; W.photos = []; W.am = new Set(); W.lat = W.lon = null; pickG.mark = null; $('hPt').textContent = '';
  ['hTitle', 'hAddr', 'hDesc', 'hTour'].forEach(i => $(i).value = ''); $('thumbs').innerHTML = ''; wizInit();
 } catch (e) { msg.textContent = e?.message || 'error'; }
};
function thumbs() {
 $('thumbs').innerHTML = W.photos.map((id, i) => `<figure><img src="/_blob/${encodeURIComponent(id)}" alt=""><div><button data-m="${i}|-1" aria-label="←">←</button><button data-m="${i}|1" aria-label="→">→</button><button data-r="${i}" aria-label="${esc(t('remove'))}">×</button></div></figure>`).join('');
 $('thumbs').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.m.split('|').map(Number), j = i + d; if (j < 0 || j >= W.photos.length) return; [W.photos[i], W.photos[j]] = [W.photos[j], W.photos[i]]; thumbs(); });
 $('thumbs').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { W.photos.splice(+b.dataset.r, 1); thumbs(); });
}
async function shrink(file) {
 try { const bmp = await createImageBitmap(file); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)); const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); return await new Promise(r => cv.toBlob(b => r(b || file), 'image/jpeg', .85)); } catch (e) { return file; }
}
$('hFiles').onchange = async e => {
 const files = [...e.target.files].slice(0, 10 - W.photos.length); e.target.value = '';
 if (!assets) { $('upNote').textContent = t('noUpload'); return; }
 $('upNote').textContent = t('uploading');
 for (const f of files) { try { const r = await assets.upload(await shrink(f)); W.photos.push(r.id); thumbs(); } catch (err) { $('upNote').textContent = err?.message || 'error'; return; } }
 $('upNote').textContent = '';
};

async function initHosts() {
 [db, user, assets] = await Promise.all([use('db'), use('user'), use('assets')]);
 if (user) { try { const me = await user.me(); meId = me?.id || await user.id(); meName = me?.name || ''; } catch (e) {} try { isAdmin = !!(await user.canEdit()); } catch (e) {} }
 renderProfile(); renderMod();
 if (!db) return;
 const timer = setTimeout(() => { if (!ready) $('msg').textContent = ''; }, 10000);
 db.collection('hosts').onSnapshot(snap => {
  clearTimeout(timer);
  const h = {}; snap.docs.forEach(d => { if (d.exists) h[d.id] = d.data(); }); hosts = h;
  if (!snap.metadata?.fromCache) ready = true;
  rebuildHost(); if (!$('pName') || document.activeElement?.closest('#profBody') == null) renderProfile();
 }, () => clearTimeout(timer));
}

// ---------- Шапка: язык и валюта ----------
function fillHeader() {
 $('lang').innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); $('lang').value = lang;
 const list = CURS.slice().sort((a, b) => (RATES[b] ? 1 : 0) - (RATES[a] ? 1 : 0) || a.localeCompare(b));
 const pop = ['USD', 'EUR', 'UZS', 'RUB', 'KZT', 'GBP', 'TRY', 'AED'];
 const opt = c => `<option value="${c}"${RATES[c] ? '' : ' disabled'}>${c}${curNames ? ' — ' + esc(curNames.of(c)) : ''}${RATES[c] ? '' : ' (' + esc(t('noRate')) + ')'}</option>`;
 $('cur').innerHTML = `<optgroup label="★">${pop.map(opt).join('')}</optgroup><optgroup label="ISO 4217">${list.filter(c => !pop.includes(c)).map(opt).join('')}</optgroup>`; $('cur').value = cur;
}
function applyLang() {
 document.documentElement.lang = lang;
 document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
 document.querySelectorAll('[data-tp]').forEach(e => e.placeholder = t(e.dataset.tp));
 mkNames(); mkCityPts(); fillHeader(); fillFilters();
 fillCountrySel($('fCountry'), S.cc); fillCitySel($('fCity'), S.cc, S.city);
 wizInit(); renderProfile(); renderMine(); renderMod(); render(); renderDest(); setupSupport();
 [heroG, mapG, pickG].forEach(g => { g.ver++; g.dirty = true; });
 if (window.FX) { FX.split($('heroH1')); requestAnimationFrame(() => { FX.watch(); FX.pinSetup(); }); }
}
$('lang').onchange = e => { lang = e.target.value; store.set('lang', lang); applyLang(); };
$('cur').onchange = e => { const old = cur; cur = e.target.value; store.set('cur', cur); if (S.pmin != null) { S.pmin = Math.round(S.pmin / RATES[old] * RATES[cur]); $('pMin').value = S.pmin; } if (S.pmax != null) { S.pmax = Math.round(S.pmax / RATES[old] * RATES[cur]); $('pMax').value = S.pmax; } fillFilters(); render(); renderDest(); };

// ---------- Эффекты: маска, параллакс, магнитные кнопки ----------
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), {threshold: .3});
document.querySelectorAll('.reveal').forEach(e => rio.observe(e));
let ticking = false;
addEventListener('scroll', () => {
 if (RM.matches || ticking) return; ticking = true;
 requestAnimationFrame(() => { ticking = false; const y = scrollY, h = $('top').offsetHeight; if (y > h) return;
  $('heroBox').style.transform = `translateY(${-y * .18}px)`; $('globe').style.transform = `translateY(${y * .3}px) scale(${1 - y / 2600})`; });
}, {passive: true});
let magEl = null;
document.addEventListener('pointermove', e => {
 if (RM.matches || e.pointerType !== 'mouse') return;
 const b = e.target.closest?.('.mag') || null;
 if (magEl && magEl !== b) magEl.style.transform = '';
 magEl = b; if (!b) return;
 const r = b.getBoundingClientRect(); const dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
 b.style.transform = `translate(${dx * 10}px,${dy * 8}px)`;
}, {passive: true});

// ---------- Направления и цифры ----------
const DEST = ['Tashkent', 'Samarkand', 'Istanbul', 'Dubai', 'Tbilisi', 'Bali (Denpasar)', 'Paris', 'Tokyo'];
const DCOL = [['#0d1f45', '#3a7bff'], ['#0e2a1c', '#2fbf71'], ['#2a2208', '#ffd23f'], ['#0d1f45', '#5fa3ff'], ['#0e2a1c', '#5fd39a'], ['#2a2208', '#ffb83f'], ['#0d1f45', '#2fbf71'], ['#13132a', '#ffd23f']];
function renderDest() {
 const all = allListings();
 $('stats').innerHTML = [[CODES.length, 'statC'], [CITIES.length, 'statCi'], [all.length, 'statL'], [CURS.length, 'statCur']].map(([n, k]) => `<div class="rv"><b data-n="${n}">${n.toLocaleString(LOC[lang])}</b><span>${esc(t(k))}</span></div>`).join('');
 requestAnimationFrame(() => window.FX && (FX.watch(), FX.pinSetup()));
 $('dest').innerHTML = DEST.map((en, i) => { const c = CITIES.find(c => c.en === en); if (!c) return ''; const L = all.filter(l => l.city === c.i); const min = L.reduce((m, l) => Math.min(m, l.usd), Infinity);
  return `<button class="dcard tilt holo curtain" data-c="${c.i}" style="--a:${DCOL[i][0]};--b:${DCOL[i][1]}"><span class="dn2">${esc(cityName(c))}</span><span class="dc">${esc(cname(c.cc))} · ${esc(t('found', {n: L.length}))}</span>${isFinite(min) ? `<span class="dp">${esc(t('fromP', {p: money(min)}))}</span>` : ''}</button>`; }).join('');
}
$('dest').onclick = e => { const b = e.target.closest('.dcard'); if (!b) return; const c = CITIES[+b.dataset.c]; setCountry(c.cc, false); setCity(c.i, true); $('catalog').scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); };

// ---------- Боковая панель ----------
let RECENT = []; try { RECENT = JSON.parse(store.get('recent') || '[]'); } catch (e) {}
let sideRet = null;
function setSide(open) {
 document.body.classList.toggle('side-open', open);
 $('side').setAttribute('aria-hidden', !open); $('side').inert = !open; $('burger').setAttribute('aria-expanded', open);
 if (open) { sideRet = document.activeElement; renderSide(); setTimeout(() => $('sClose').focus(), 50); haptic(); } else sideRet?.focus?.();
}
function renderSide() {
 $('sFavN').textContent = FAV.size || '';
 const ids = RECENT.map(byId).filter(Boolean).slice(0, 5);
 $('recent').innerHTML = ids.length ? ids.map(l => `<button type="button" data-id="${esc(l.id)}">${House3D.cached(l.id) ? `<img src="${House3D.cached(l.id)}" alt="">` : '<i></i>'}<span>${esc(lTitle(l))}<small>${esc(money(l.usd))} ${esc(t('perNight'))}</small></span></button>`).join('') : `<p class="note" style="padding:0 12px;margin:0">${esc(t('side_none'))}</p>`;
 const sync = (a, b) => { $(b).innerHTML = $(a).innerHTML; $(b).value = $(a).value; };
 sync('lang', 'sLang'); sync('cur', 'sCur'); $('sLite').checked = !!(window.PERF && PERF.lite);
 const y = scrollY + innerHeight * .4; let best = null;
 document.querySelectorAll('#snav a:not(#sFav)').forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s && s.offsetTop <= y) best = a; });
 document.querySelectorAll('#snav a').forEach(a => a.classList.toggle('on', a === best));
}
$('burger').onclick = () => setSide(true);
$('sClose').onclick = () => setSide(false);
$('scrim').onclick = () => setSide(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('side-open')) setSide(false); });
$('side').addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...$('side').querySelectorAll('a,button,select')]; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
$('snav').onclick = e => { const a = e.target.closest('a'); if (!a) return; if (a.id === 'sFav') { S.favOnly = true; fillFilters(); render(); } setSide(false); };
$('recent').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; setSide(false); setTimeout(() => openListing(byId(b.dataset.id)), 250); };
$('sLite').onchange = e => { store.set('lite', e.target.checked ? '1' : '0'); location.reload(); };
$('sLang').onchange = e => { $('lang').value = e.target.value; $('lang').dispatchEvent(new Event('change')); renderSide(); };
$('sCur').onchange = e => { $('cur').value = e.target.value; $('cur').dispatchEvent(new Event('change')); renderSide(); };

addEventListener('perf-lite', () => [heroG, mapG, pickG].forEach(g => g.resize()));

// ---------- Техподдержка ----------
function setupSupport() {
 const b = $('supBtn'), url = SUPPORT_BOT ? 'https://t.me/' + SUPPORT_BOT.replace(/^@/, '') : '';
 b.hidden = !url; $('supNote').textContent = url ? '' : t('sup_soon');
 if (url) { b.href = url; b.onclick = e => { haptic(); if (tg?.openTelegramLink) { e.preventDefault(); tg.openTelegramLink(url); } }; }
}

// ---------- Старт ----------
$('list').innerHTML = Array.from({length: 6}, () => `<div class="card"><div class="ph skel"></div><div class="cb"><div class="skel" style="height:18px;width:80%"></div><div class="skel" style="height:14px;width:55%;margin-top:6px"></div></div></div>`).join('');
applyLang();
selectWorld();
{ const c = (byCC[S.cc] || []).find(c => c.cap); if (c) { heroG.rot = [-c.lon - 20, -Math.max(-40, Math.min(40, c.lat))]; mapG.rot = [-c.lon, -c.lat]; mapG.k = 3; pickG.rot = [-c.lon, -c.lat]; pickG.k = 3; } }
geo('worldLow').then(w => {
 world = w; world.forEach(f => f.props.has = !!byCC[f.props.cc]);
 selectWorld(); renderDest();
 const f = featOf(S.cc); if (f) mapG.fitFeature(f, 1); pickRegions(); pickFocus();
 const idle = f => (window.requestIdleCallback || setTimeout)(f, {timeout: 2500});
 idle(() => geo('worldHigh').then(h => [heroG, mapG, pickG].forEach(g => { g.hi = h; g.dirty = true; })).catch(() => {}));
}).catch(() => {});
import(GEO + 'data/countries2.js').then(m => { C2 = m.default; selectWorld(); pickRegions(); }).catch(() => {});
initHosts();
}
