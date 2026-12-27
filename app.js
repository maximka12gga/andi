/* Усе, що показує сайт, приходить з адмінки у файлі data.json */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const home = $('#home'), page = $('#product'), grid = $('#grid');
let D = null, GOODS = [], TEL = '';
const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ' грн';
const full = g => g.color ? `${g.name}, ${g.color}` : g.name;
const low = t => t.charAt(0).toLowerCase() + t.slice(1);
const pic = (g, n = 0, small) => { const p = g.pics[n]; return p ? (small ? p.s : p.b) : ''; };
const price = g => g.price ? `<p class="price">${money(g.price)}${g.old ? ` <s>${money(g.old)}</s>` : ''}</p>` : '';
const hit = (k, g = '') => { if (D.stats && !/admin|edit/.test(location.search)) fetch('/api/hit', { method: 'POST', body: JSON.stringify({ k, g }), keepalive: true }).catch(() => {}); };

const off = g => g.old && g.price ? Math.round((1 - g.price / g.old) * 100) : 0;
const marks = g => { const o = off(g); return o || g.fresh || g.sample ? `<span class="marks">${o ? `<b class="sale">−${o}%</b>` : ''}${g.fresh ? '<b>Новинка</b>' : ''}${g.sample ? '<b class="demo">Для прикладу</b>' : ''}</span>` : ''; };
const HEART = '<svg width="24" height="22" viewBox="0 0 22 20" aria-hidden="true"><path d="M11 18S2 12.6 2 6.8A4.6 4.6 0 0 1 11 5a4.6 4.6 0 0 1 9 1.8C20 12.6 11 18 11 18z"/></svg>';
const heart = g => `<button type="button" class="fav" data-fav="${esc(g.id)}" aria-pressed="${FAV.has(g.id)}" aria-label="В обране: ${esc(full(g))}">${HEART}</button>`;
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
/* під назвою: колір, скільки ще кольорів і які розміри є */
const facts = g => {
  const k = g.group ? GOODS.filter(x => x.group === g.group).length : 1, z = g.sizes.filter(s => !s.no).map(s => s.s);
  const nums = z.length > 2 && z.every(v => /^\d+$/.test(v)), line = nums ? `${z[0]}–${z.at(-1)}` : z.join(' ');
  return `<p>${esc(g.color)}${k > 1 ? `, ${k} ${plural(k, 'колір', 'кольори', 'кольорів')}` : ''}</p>${g.sizes.length ? `<p class="sz">${z.length ? esc(line) : 'Немає в наявності'}</p>` : ''}`;
};
const card = (g, i = 0) => `<li data-id="${esc(g.id)}"><a href="#/${esc(g.id)}">
  <img src="${esc(pic(g, 0, 1))}" width="560" height="700" alt="${esc(full(g))}"${i > 3 ? ' loading="lazy"' : ''}>${marks(g)}
  <h3>${esc(g.name)}</h3>${facts(g)}${price(g)}</a>${heart(g)}</li>`;
/* добираємо до чотирьох речей, щоб ряд не був напівпорожнім */
const fill = (L, skip, n = 4) => [...L, ...GOODS.filter(g => !L.includes(g) && !skip.includes(g) && !(g.group && [...L, ...skip].some(x => x.group === g.group)))].slice(0, n);

/* Поява при прокручуванні: картки, заголовки й текст виїжджають, коли до них дійшли.
   Без JavaScript, у режимі правки й для тих, хто вимкнув анімацію, усе видно одразу */
const MOVE = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches && !/[?&]edit\b/.test(location.search);
const eye = MOVE && new IntersectionObserver(L => {
  let k = 0;
  L.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach(e => {
    const t = e.target; eye.unobserve(t); t.style.setProperty('--d', Math.min(k++, 7) * 70 + 'ms'); t.classList.add('in');
    setTimeout(() => { t.classList.remove('rv', 'in'); t.style.removeProperty('--d'); }, 1500);
  });
});
function words(el) { // заголовок збирається по словах
  if (!el || el.querySelector('.w') || !el.textContent.trim()) return;
  el.innerHTML = el.textContent.trim().split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');
}
function appear() {
  if (!MOVE) return;
  document.querySelectorAll('.near, .how h2, .visit h2, .ptitle, .textpage h1').forEach(words);
  document.querySelectorAll('main:not([hidden]) .grid li, main:not([hidden]) .near, .ptitle, .mid .ban, .info > *, .textpage > *, .cart li, .checkout, .blank, .how li, .visit > *').forEach(t => {
    if (t.dataset.rv) return; t.dataset.rv = 1; t.classList.add('rv'); eye.observe(t);
  });
}

/* Обране, кошик і «Ви дивились» зберігаються в браузері покупця */
const keep = { get(k) { try { const v = JSON.parse(localStorage.getItem('andi-' + k)); return Array.isArray(v) ? v : []; } catch { return []; } }, set(k, v) { try { localStorage.setItem('andi-' + k, JSON.stringify(v)); } catch { /* приватний режим */ } } };
const FAV = new Set(keep.get('fav'));
let CART = keep.get('cart').filter(x => x && typeof x.id === 'string' && x.qty > 0);
const byId = id => GOODS.find(g => g.id === id);
const alive = () => CART.map(x => ({ ...x, g: byId(x.id) })).filter(x => x.g && (!x.g.sizes.length || x.g.sizes.some(s => s.s === x.size && !s.no)));
function counts() {
  const f = [...FAV].filter(byId).length, c = alive().reduce((a, x) => a + x.qty, 0);
  for (const [id, n] of [['#nfav', f], ['#ncart', c]]) { const e = $(id); if (MOVE && e.textContent !== '' && +e.textContent !== n) { e.parentNode.classList.remove('hop'); void e.offsetWidth; e.parentNode.classList.add('hop'); } e.textContent = n; e.hidden = !n; }
  $('#tocart').hidden = !D.stats;
}
function saveCart() { keep.set('cart', CART); counts(); }
/* Вирізає річ із білого фону фото: стираємо лише те біле, що з'єднане з краями. Готуємо наперед, щоб політ почався без затримки */
const CUTS = new Map();
function cutout(src) {
  if (!CUTS.has(src)) CUTS.set(src, (async () => {
    const im = new Image(); im.src = src; await im.decode();
    const w = 400, h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h), Q = [], white = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
    const put = i => { if (!seen[i] && white(i) > 246) { seen[i] = 1; Q.push(i); } };
    for (let i = 0; i < w; i++) { put(i); put((h - 1) * w + i); } for (let j = 0; j < h; j++) { put(j * w); put(j * w + w - 1); }
    while (Q.length) { const i = Q.pop(), a = i % w; if (a) put(i - 1); if (a < w - 1) put(i + 1); if (i >= w) put(i - w); if (i < w * (h - 1)) put(i + w); }
    for (let i = 0; i < w * h; i++) if (seen[i]) p[i * 4 + 3] = 0; else { const a = i % w, near = (a && seen[i - 1]) || (a < w - 1 && seen[i + 1]) || seen[i - w] || seen[i + w]; if (near) p[i * 4 + 3] = Math.min(255, (255 - white(i)) * 3 + 40); }
    x.putImageData(d, 0, 0); return c;
  })().catch(() => null)); // відкрито файлом із папки: браузер не дає читати пікселі
  return CUTS.get(src);
}

/* Річ летить у кошик по дузі: фото зменшується, лічильник оновлюється, коли долетіла */
async function fly(img, light) {
  if (!MOVE || !img || !img.animate || document.hidden) return;
  const a = img.getBoundingClientRect(), icon = $('#tocart svg'); let t = icon.getBoundingClientRect(), bag = null;
  if (t.bottom < 0 || t.top > innerHeight) { // кошик за краєм екрана: показуємо його вгорі на час польоту
    document.querySelector('.bag')?.remove(); bag = document.createElement('a'); bag.className = 'bag'; bag.href = '#/koshyk'; bag.setAttribute('aria-label', 'Кошик'); bag.append(icon.cloneNode(true)); document.body.append(bag); t = bag.getBoundingClientRect();
  }
  const side = Math.min(a.width, a.height), x0 = a.left + a.width / 2, y0 = Math.max(side / 2 + 8, Math.min(innerHeight - side / 2 - 8, a.top + a.height / 2)), x1 = t.left + t.width / 2, y1 = t.top + t.height / 2;
  const o = document.createElement('div'), i = document.createElement('div'), ready = await Promise.race([cutout(light || img.currentSrc), new Promise(r => setTimeout(() => r(null), 300))]), p = ready ? ready.cloneNode() : new Image(); if (ready) p.getContext('2d').drawImage(ready, 0, 0); else { p.src = light || img.currentSrc; o.style.mixBlendMode = 'multiply'; } o.className = 'fly'; o.setAttribute('aria-hidden', 'true'); i.append(p); o.append(i); document.body.append(o);
  o.style.cssText += `;left:${x0 - side / 2}px;top:${y0 - side / 2}px;width:${side}px;height:${side}px`;
  const T = { duration: 950, fill: 'forwards' }, dx = x1 - x0, dy = y1 - y0, end = 26 / side;
  o.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { ...T, easing: 'cubic-bezier(.45,.05,.55,.95)' });
  const go = i.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-Math.min(60, y0 / 6)}px) scale(.7) rotate(-5deg)`, opacity: 1, offset: .28 }, { transform: `translateY(${dy}px) scale(${end}) rotate(8deg)`, opacity: 1, offset: .94 }, { transform: `translateY(${dy}px) scale(${end * .4}) rotate(8deg)`, opacity: 0 }], { ...T, easing: 'cubic-bezier(.5,0,.4,1)' });
  await Promise.race([go.finished.catch(() => {}), new Promise(r => setTimeout(r, 1300))]); o.remove();
  if (bag) { bag.classList.add('hop'); setTimeout(() => bag.remove(), 1500); }
}
let toastT = 0;
function toast(html) { let t = $('.note-pop'); if (!t) { t = document.createElement('div'); t.className = 'note-pop'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = html; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]'); if (!b) return;
  e.preventDefault(); const id = b.dataset.fav; FAV.has(id) ? FAV.delete(id) : FAV.add(id); keep.set('fav', [...FAV]); counts();
  document.querySelectorAll('[data-fav]').forEach(x => { if (x.dataset.fav === id) x.setAttribute('aria-pressed', FAV.has(id)); });
  if (location.hash === '#/obrane') render();
});

/* Вигляд: кольори, вивіска, тексти, контакти */
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ink = h => lum(h) > .28 ? '#000' : '#fff';
const phone = p => { const m = p.match(/^\+?38(0\d{2})(\d{3})(\d{2})(\d{2})$/); return m ? m.slice(1).join('\u00a0') : p; };
const bg = u => `url("${encodeURI(u)}")`;
function dress() {
  const { shop, look, hero, strip } = D, root = document.documentElement.style;
  root.setProperty('--bar', look.bar); root.setProperty('--bart', ink(look.bar));
  root.setProperty('--w', look.page); root.setProperty('--k', ink(look.page)); root.setProperty('--sign', shop.logoColor);
  root.setProperty('--rack', look.rack); root.setProperty('--rackt', ink(look.rack));
  document.body.classList.toggle('tint', look.page !== '#ffffff' && lum(look.page) > .4);
  document.body.style.backgroundImage = look.pageImg ? bg(look.pageImg) : '';
  $('meta[name=theme-color]').content = look.bar;
  const ht = $('.hero-text');
  ht.style.backgroundImage = look.heroImg ? `linear-gradient(color-mix(in srgb, ${look.bar} 55%, transparent) 0 0), ${bg(look.heroImg)}` : '';
  $('#left').textContent = shop.left; $('#right').textContent = shop.right;
  if (shop.logo) $('#logo').innerHTML = `<img src="${esc(shop.logo)}" alt="${esc(shop.name)}">`;
  else if (shop.name !== 'ANDI') $('#logo').innerHTML = `<b>${esc(shop.name)}</b>`;
  $('.hero h1').textContent = hero.title; $('#addr').textContent = shop.address; $('#addr2').textContent = shop.address;
  $('#hours').textContent = shop.hours; $('#hours').hidden = !shop.hours;
  $('#map').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop.address);
  $('#channel').hidden = !shop.channel; if (shop.channel) $('#channel').href = shop.channel;
  $('.sample').textContent = shop.note; $('.sample').hidden = !shop.note;
  TEL = 'tel:' + shop.phone;
  document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = TEL; if (!a.classList.contains('btn')) a.textContent = phone(shop.phone); });
  const st = $('#strip'); st.hidden = !strip.on;
  if (strip.on) { st.style.background = strip.bg; st.style.color = ink(strip.bg); st.innerHTML = strip.link ? `<a href="${esc(strip.link)}">${esc(strip.text)}</a>` : esc(strip.text); }
  $('#fcats').innerHTML = D.cats.map(c => `<a class="link" href="#/r/${esc(c.id)}">${esc(c.name)}</a>`).join('');
  $('#how').hidden = !D.stats;
  $('#pages').innerHTML = D.pages.map(p => `<a class="link" href="#/s/${esc(p.id)}">${esc(p.title)}</a>`).join('');
}

/* Розділи */
let cat = 'all';
function drawTabs() {
  $('#tabs').innerHTML = [{ id: 'all', name: 'Усе' }, ...(GOODS.some(g => g.fresh) ? [{ id: '*new', name: 'Новинки' }] : []), ...D.cats].map(c => `<button type="button" data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    F.q = ''; $('#find').value = ''; show(b.dataset.cat);
    const top = $('#tabs').offsetTop; if (scrollY > top) scrollTo(0, top);
  });
}
/* Пошук і фільтри. Слова порівнюємо без закінчень: «футболки» знаходить «футболка» */
const F = { q: '', size: '', max: '', sort: '', sale: false };
const plain = t => t.toLowerCase().replace(/[’'`ʼ]/g, '').replace(/ё/g, 'е');
const stem = w => { const t = w.length > 6 ? w.slice(0, -2) : w.replace(/(ого|ому|ими|ою|ів|ий|ій|их|ої|ам|ах|[аяиіїуюеєоьй])$/u, ''); return t.length > 2 ? t : w; };
function matches(g, q) { const hay = plain(`${g.name} ${g.color} ${g.cat.map(c => D.cats.find(x => x.id === c)?.name || '').join(' ')}`).split(/[^\p{L}\d]+/u); return plain(q).split(/[^\p{L}\d]+/u).filter(Boolean).every(w => hay.some(h => h.startsWith(stem(w)))); }
const inCat = c => GOODS.filter(g => c === 'all' || (c === '*new' ? g.fresh : g.cat.includes(c)));
const order123 = (a, b) => { const K = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL'], x = K.indexOf(a), y = K.indexOf(b); return x >= 0 && y >= 0 ? x - y : x >= 0 ? -1 : y >= 0 ? 1 : parseFloat(a) - parseFloat(b) || a.localeCompare(b); };
function drawFilters() {
  const L = inCat(F.q ? 'all' : cat), sizes = [...new Set(L.flatMap(g => g.sizes.filter(s => !s.no).map(s => s.s)))].sort(order123), P = L.filter(g => g.price).map(g => g.price), top = Math.max(0, ...P);
  if (!sizes.includes(F.size)) F.size = '';
  const steps = [300, 500, 800, 1000, 1500, 2000, 3000, 5000].filter(v => v > Math.min(...P) && v < top), on = F.size || F.max || F.sort || F.sale;
  $('#filt').innerHTML = `<label>Розмір<select data-f="size"><option value="">усі</option>${sizes.map(v => `<option${v === F.size ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    ${steps.length ? `<label>Ціна<select data-f="max"><option value="">будь-яка</option>${steps.map(v => `<option value="${v}"${+F.max === v ? ' selected' : ''}>до ${money(v)}</option>`).join('')}</select></label>` : ''}
    <label>Порядок<select data-f="sort"><option value="">звичайний</option>${P.length > 1 ? `<option value="up"${F.sort === 'up' ? ' selected' : ''}>дешевші спочатку</option><option value="down"${F.sort === 'down' ? ' selected' : ''}>дорожчі спочатку</option>` : ''}<option value="name"${F.sort === 'name' ? ' selected' : ''}>за назвою</option></select></label>
    ${GOODS.some(off) ? `<label class="tick"><input type="checkbox" data-f="sale"${F.sale ? ' checked' : ''}>Лише зі знижкою</label>` : ''}${on ? '<button type="button" id="freset">Скинути</button>' : ''}`;
}
$('#filt').addEventListener('change', e => { const k = e.target.dataset.f; if (!k) return; F[k] = k === 'sale' ? e.target.checked : e.target.value; show(cat); });
$('#filt').addEventListener('click', e => { if (e.target.id === 'freset') { Object.assign(F, { size: '', max: '', sort: '', sale: false }); show(cat); } });
let findT = 0;
$('#find').addEventListener('input', e => { clearTimeout(findT); findT = setTimeout(() => { F.q = e.target.value.trim(); if (F.q && location.hash.length > 2) { back = 0; location.hash = '#/'; } show(cat); }, 160); });
$('#find').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = ''; F.q = ''; show(cat); } });
function show(c) {
  cat = c; drawFilters();
  let L = inCat(F.q ? 'all' : c).filter(g => (!F.q || matches(g, F.q)) && (!F.size || g.sizes.some(s => s.s === F.size && !s.no)) && (!F.max || (g.price && g.price <= +F.max)) && (!F.sale || off(g)));
  const far = 1e12; if (F.sort === 'up') L.sort((a, b) => (a.price || far) - (b.price || far)); if (F.sort === 'down') L.sort((a, b) => (b.price || 0) - (a.price || 0)); if (F.sort === 'name') L.sort((a, b) => full(a).localeCompare(full(b), 'uk'));
  const busy = F.q || F.size || F.max || F.sale;
  /* каталог починається з новинок (позначка в адмінці, найсвіжіші перші), далі ряд хітів і решта речей; порядок задає адмінка */
  let C = L.map(card);
  if (c === 'all' && !busy && !F.sort && L.length > 7) {
    const N = L.filter(g => g.fresh), news = N.slice(0, N.length > 7 ? 8 : 4), R = L.filter(g => !news.includes(g)), k = R.length > 7 ? 4 : 0, hd = (t, x) => `<li class="hd ${x}"><h2>${t}</h2></li>`;
    C = [...(news.length ? [hd('Новинки', 'news'), ...news.map(g => card(g).replace('<li ', '<li class="isnew" '))] : []), ...(k ? [hd('Хіт продажу', 'hits'), ...R.slice(0, k).map(card)] : []), hd('Усі речі', ''), ...R.slice(k).map(card)];
  }
  grid.innerHTML = C.join('') || `<li class="none">${busy ? 'Нічого не знайшлося. Спробуйте інше слово або скиньте фільтри.' : 'У цьому розділі ще немає речей. Зателефонуйте, підкажемо, що є в магазині.'}</li>`;
  $('#found').hidden = !busy; $('#found').textContent = `${F.q ? `«${F.q}»: ` : ''}знайдено ${L.length}`;
  document.body.classList.toggle('searching', !!F.q);
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', !F.q && b.dataset.cat === c));
  appear();
}

/* Банери */
const banner = b => bannerHTML(b, esc);
function initBanners() {
  const top = D.banners.filter(b => b.place === 'hero'), mid = D.banners.filter(b => b.place === 'mid');
  $('#mid').innerHTML = mid.map(banner).join(''); $('#mid').hidden = !mid.length;
  if (D.hero.mode !== 'banners' || !top.length) return false;
  const box = $('#rack'); box.className = 'slider';
  box.innerHTML = `<div class="track" id="track">${top.map(banner).join('')}</div>${top.length > 1 ? `<div class="dots">${top.map((_, i) => `<button type="button" aria-label="Банер ${i + 1}"></button>`).join('')}</div>` : ''}`;
  if (top.length < 2) return true;
  const track = $('#track'), dots = [...box.querySelectorAll('.dots button')], at = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = i => track.scrollTo({ left: i * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  const mark = () => dots.forEach((d, i) => d.setAttribute('aria-current', i === at()));
  track.addEventListener('scroll', mark, { passive: true }); mark();
  let still = false;
  ['pointerenter', 'pointerdown', 'focusin'].forEach(e => box.addEventListener(e, () => { still = true; })); box.addEventListener('pointerleave', () => { still = false; });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  setInterval(() => { if (!still && !document.hidden && !home.hidden) go((at() + 1) % top.length); }, 6000);
  return true;
}

/* Сніг: легкий, зупиняється, коли вкладка неактивна */
function snow() {
  if (!D.look.snow || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'snow'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
  let w, h; const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; }; size(); addEventListener('resize', size);
  const f = Array.from({ length: innerWidth < 600 ? 34 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1.4 + Math.random() * 2.6, v: .02 + Math.random() * .035, p: Math.random() * 6 }));
  let last = 0;
  (function fall(t) {
    requestAnimationFrame(fall); if (document.hidden || t - last < 30) return;
    const dt = Math.min(.1, (t - last) / 1000); last = t; x.clearRect(0, 0, w, h);
    for (const q of f) { q.y = (q.y + q.v * dt * 2) % 1.03; x.beginPath(); x.arc(q.x * w + Math.sin(t / 1600 + q.p) * 14, q.y * h, q.r, 0, 7); x.fillStyle = '#c9dcec'; x.fill(); }
  })(0);
}

/* Сторінка товару */
let size = null;
function product(g) {
  const can = g.sizes.filter(s => !s.no);
  size = g.sizes.length === 1 && can.length ? g.sizes[0].s : null;
  const kin = g.group ? GOODS.filter(x => x.group === g.group) : [];
  const near = GOODS.filter(x => x !== g && !kin.includes(x) && x.cat.some(c => g.cat.includes(c))).slice(0, 4);
  const pair = (g.pairs || []).map(byId).filter(Boolean).slice(0, 4);
  const more = fill(near, [g, ...kin]);
  const seen = keep.get('seen').filter(x => x !== g.id && !more.some(n => n.id === x)).map(byId).filter(Boolean).slice(0, 4);
  page.innerHTML = `
  <a class="back" href="#/">Усі речі</a>
  <div class="item">
    <div class="gallery">${marks(g)}${heart(g)}
      <div class="slides" id="slides">${g.pics.map((p, n) => `<button type="button" data-n="${n}" aria-label="Збільшити фото ${n + 1}">
        <img src="${esc(p.b)}" width="1200" height="1500" alt="${esc(full(g))}"></button>`).join('')}</div>
      ${g.pics.length > 1 ? `<div class="thumbs">${g.pics.map((p, n) => `<button type="button" data-t="${n}" aria-label="Фото ${n + 1}" aria-current="${n === 0}"><img src="${esc(p.s)}" width="560" height="700" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="info">
      <h1>${esc(g.name)}</h1>
      <p class="color">${esc(g.color)}</p>
      ${price(g) || '<p class="ask">Ціну уточнить магазин</p>'}
      ${kin.length > 1 ? `<div class="colors">${kin.map(c => `<a href="#/${esc(c.id)}" data-color="${esc(c.id)}" aria-label="${esc(c.color)}" title="${esc(c.color)}"${c === g ? ' aria-current="true"' : ''}><img src="${esc(pic(c, 0, 1))}" width="560" height="700" alt=""></a>`).join('')}</div>` : ''}
      ${g.sizes.length ? `<fieldset><legend>${g.height ? 'Розмір, зріст дитини в см' : 'Розмір'}</legend><div class="sizes">${g.sizes.map(s => `<label><input type="radio" name="size" value="${esc(s.s)}"${s.no ? ' disabled' : ''}><span${s.no ? ' title="Немає в наявності"' : ''}>${esc(s.s)}</span></label>`).join('')}</div></fieldset>` : ''}
      <p class="choice" id="choice" aria-live="polite">${g.sizes.length && !can.length ? 'Зараз немає в наявності. Зателефонуйте, підкажемо, коли буде.' : g.sizes.length ? D.stats ? 'Оберіть розмір і замовте тут або телефоном.' : 'Оберіть розмір і зателефонуйте, щоб дізнатися про наявність.' : 'Зателефонуйте, щоб дізнатися про наявність.'}</p>
      ${D.stats && (can.length || !g.sizes.length) ? '<button type="button" class="btn" id="add">У кошик</button><button type="button" class="btn ghost" id="buy">Замовити зараз</button>' : ''}
      <div class="more"><a class="btn ghost" href="${esc(TEL)}" data-call="${esc(g.id)}">Подзвонити</a><button type="button" class="btn ghost" id="send">Надіслати в месенджер</button></div>
      ${D.pages.some(p => p.id === 'rozmiry') && g.sizes.length ? '<button type="button" class="link" id="table">Таблиця розмірів</button>' : ''}
      ${pair.length ? `<section class="pair"><h2>Пасує до цього</h2><ul>${pair.map(x => `<li><a href="#/${esc(x.id)}"><img src="${esc(pic(x, 0, 1))}" width="560" height="700" alt=""><span><b>${esc(x.name)}</b>${esc(x.color)}${x.price ? `<em>${money(x.price)}</em>` : ''}</span></a></li>`).join('')}</ul></section>` : ''}
      ${g.descr ? `<div class="descr"><h2>Опис</h2>${about(g.descr)}</div>` : ''}
    </div>
  </div>
  ${more.length ? `<h2 class="near">${near.length > 3 ? 'Ще в цьому розділі' : 'Подивіться також'}</h2><ul class="grid">${more.map(card).join('')}</ul>` : ''}
  ${seen.length ? `<h2 class="near">Ви дивились</h2><ul class="grid">${seen.map(card).join('')}</ul>` : ''}`;
  keep.set('seen', [g.id, ...keep.get('seen').filter(x => x !== g.id)].slice(0, 9));

  page.querySelectorAll('[data-color]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const keep = size, top = scrollY;
    history.replaceState(null, '', a.getAttribute('href')); render(); scrollTo(0, top);
    const r = [...page.querySelectorAll('input[name=size]:not(:disabled)')].find(i => i.value === keep);
    if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
  }));

  const slides = $('#slides'), thumbs = [...page.querySelectorAll('.thumbs button')];
  thumbs.forEach((b, i) => b.addEventListener('click', () => slides.scrollTo({ left: i * slides.clientWidth, behavior: 'smooth' })));
  slides.addEventListener('scroll', () => {
    const i = Math.round(slides.scrollLeft / slides.clientWidth);
    thumbs.forEach((b, j) => b.setAttribute('aria-current', i === j));
  }, { passive: true });
  slides.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) openZoom(pic(g, +b.dataset.n), b.querySelector('img').alt);
  });
  page.querySelectorAll('input[name=size]').forEach(r => r.addEventListener('change', () => {
    size = r.value; $('#choice').classList.remove('need');
    $('#choice').textContent = `Ваш вибір: ${low(full(g))}, розмір ${size}.${D.stats ? '' : ' Назвіть це продавцю.'}`;
  }));
  const add = $('#add'); if (add) add.addEventListener('click', () => {
    if (g.sizes.length && !size) { const c = $('#choice'); c.textContent = 'Спершу оберіть розмір.'; c.classList.add('need'); page.querySelector('input[name=size]:not(:disabled)').focus(); return; }
    const x = CART.find(q => q.id === g.id && q.size === (size || '')); x ? x.qty = Math.min(20, x.qty + 1) : CART.push({ id: g.id, size: size || '', qty: 1 }); keep.set('cart', CART); add.classList.add('ok'); add.textContent = 'Додано'; setTimeout(() => { add.classList.remove('ok'); add.textContent = 'У кошик'; }, 1300);
    const chosen = size, box = $('#slides'), n = Math.round(box.scrollLeft / box.clientWidth);
    fly(box.querySelectorAll('img')[n], pic(g, n, 1)).then(() => { counts(); toast(`У кошику: ${esc(low(full(g)))}${chosen ? ', ' + esc(chosen) : ''}. <a href="#/koshyk">Відкрити кошик</a>`); });
  });
  const table = $('#table'); if (table) table.addEventListener('click', () => { const p = D.pages.find(q => q.id === 'rozmiry'), d = document.createElement('dialog'); d.className = 'buy'; d.innerHTML = `<div class="textpage"><h2>${esc(p.title)}</h2>${prose(p.text)}<button type="button" class="btn">Закрити</button></div>`; document.body.append(d); d.showModal(); d.querySelector('.btn').onclick = () => d.close(); d.addEventListener('close', () => d.remove()); });
  if (add && MOVE) (window.requestIdleCallback || setTimeout)(() => cutout(pic(g, 0, 1)));
  const buy = $('#buy'); if (buy) buy.addEventListener('click', () => order(g));
  $('#send').addEventListener('click', async e => {
    const say = `Добрий день! Чи є в наявності: ${low(full(g))}${size ? ', розмір ' + size : ''}?`, b = e.currentTarget;
    hit('send', g.id);
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text: say, url: location.href });
      await navigator.clipboard.writeText(say + ' ' + location.href);
      b.textContent = 'Скопійовано, вставте в чат';
    } catch (err) {
      if (err.name !== 'AbortError') b.textContent = 'Не вдалося, зателефонуйте';
    }
    setTimeout(() => { b.textContent = 'Надіслати в месенджер'; }, 2600);
  });
}

/* Замовлення: ім'я й телефон, без оплати онлайн */
function order(g) {
  const d = document.createElement('dialog'); d.className = 'buy'; d.setAttribute('aria-labelledby', 'buy-t');
  d.innerHTML = `<form novalidate><h2 id="buy-t">Замовлення</h2><div class="what"><img src="${esc(pic(g, 0, 1))}" alt=""><p><b>${esc(full(g))}</b><br>${g.price ? money(g.price) : 'Ціну уточнить магазин'}</p></div>
    ${g.sizes.length ? `<label>Розмір<select name="size"><option value="">Оберіть</option>${g.sizes.map(s => `<option value="${esc(s.s)}"${s.no ? ' disabled' : ''}${s.s === size ? ' selected' : ''}>${esc(s.s)}${s.no ? ', немає' : ''}</option>`).join('')}</select></label>` : ''}
    <label>Кількість<input name="qty" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
    <label>Ваше ім’я<input name="name" autocomplete="name" maxlength="80"></label><label>Телефон<input name="phone" type="tel" autocomplete="tel" placeholder="067 123 45 67"></label><label>Коментар, якщо потрібно<textarea name="note" maxlength="500" rows="2"></textarea></label>
    <input class="hp" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="bad" role="alert" hidden></p>
    <button class="btn">Надіслати замовлення</button><button type="button" class="btn ghost" data-x>Закрити</button><p class="fine">Оплата в магазині, готівкою чи карткою. Ім’я й телефон потрібні лише для цього замовлення.</p></form>`;
  document.body.append(d); d.showModal(); d.addEventListener('close', () => d.remove());
  const f = d.querySelector('form'), bad = d.querySelector('.bad'); d.querySelector('[data-x]').onclick = () => d.close();
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('.btn'); b.disabled = true; bad.hidden = true;
    try {
      const a = await sendOrder({ ...Object.fromEntries(new FormData(f)), id: g.id }); remember(a);
      // замовлене прибираємо з кошика, щоб не замовити вдруге
      const sz = f.elements.size?.value || '', n = +f.elements.qty.value || 1, inCart = CART.find(x => x.id === g.id && x.size === sz); if (inCart) { inCart.qty -= n; CART = CART.filter(x => x.qty > 0); saveCart(); }
      f.innerHTML = `<h2 id="buy-t">Дякуємо, замовлення прийнято</h2><p>Номер ${a.id}. ${esc(full(g))}. Магазин відкладе речі, а оплата на місці.</p>${a.token ? `<a class="btn" href="#/z/${esc(a.token)}" data-go>Стежити за замовленням</a>` : ''}<button type="button" class="btn ghost" data-x>Добре</button>`; f.querySelector('[data-go]')?.addEventListener('click', () => d.close()); f.querySelector('[data-x]').onclick = () => d.close(); f.querySelector('[data-x]').focus();
      refresh();
    } catch (x) { bad.textContent = x.message; bad.hidden = false; b.disabled = false; }
  };
}

/* Текст із адмінки: порожній рядок починає абзац, рядки з рискою | стають таблицею */
function prose(t) {
  return esc(t).split(/\n{2,}/).map(b => { const L = b.split('\n'); return L.length > 1 && L.every(x => x.includes('|')) ? `<table>${L.map((x, i) => `<tr>${x.split('|').map(c => `<${i ? 'td' : 'th'}>${c.trim()}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table>` : `<p>${L.join('<br>')}</p>`; }).join('');
}
/* Опис товару: абзаци й рядки «ознака | значення» */
const about = t => esc(t).split(/\n{2,}/).map(b => { const L = b.split('\n'); return L.every(x => x.includes('|')) ? `<dl>${L.map(x => { const [k, ...v] = x.split('|'); return `<div><dt>${k.trim()}</dt><dd>${v.join('|').trim()}</dd></div>`; }).join('')}</dl>` : `<p>${L.join('<br>')}</p>`; }).join('');
function favPage() {
  const L = [...FAV].map(byId).filter(Boolean);
  page.innerHTML = `<a class="back" href="#/">Усі речі</a><h1 class="ptitle">Обране</h1>${L.length ? `<ul class="grid">${L.map(card).join('')}</ul>` : '<div class="blank"><p>Тут будуть речі, які ви позначите сердечком.</p><p><a class="btn" href="#/">До каталогу</a></p></div>'}<h2 class="near">Подивіться також</h2><ul class="grid">${fill([], L.map(x => x.g || x)).map(card).join('')}</ul>`;
}
function cartPage() {
  const L = alive(), sum = L.reduce((a, x) => a + (x.g.price || 0) * x.qty, 0), open = L.some(x => !x.g.price);
  page.innerHTML = `<a class="back" href="#/">Усі речі</a><h1 class="ptitle">Кошик</h1>${L.length ? `<div class="cart"><ul>${L.map((x, i) => `<li data-i="${i}"><a href="#/${esc(x.id)}"><img src="${esc(pic(x.g, 0, 1))}" alt=""></a><div><a href="#/${esc(x.id)}"><b>${esc(full(x.g))}</b></a><span>${x.size ? `Розмір ${esc(x.size)}` : ''}</span><span>${x.g.price ? money(x.g.price) : 'Ціну уточнить магазин'}</span></div><div class="qty"><button type="button" data-q="-1" aria-label="Менше">−</button><output>${x.qty}</output><button type="button" data-q="1" aria-label="Більше">+</button></div><button type="button" class="rm" data-q="0">Прибрати</button></li>`).join('')}</ul>
    <form class="checkout" novalidate><p class="sum"><span>Разом</span><b>${sum ? money(sum) : 'уточнить магазин'}</b></p>${sum && open ? '<p class="fine">Не враховано речі, ціну яких уточнить магазин.</p>' : ''}
    <label>Ваше ім’я<input name="name" autocomplete="name" maxlength="80"></label><label>Телефон<input name="phone" type="tel" autocomplete="tel" placeholder="067 123 45 67"></label><label>Коментар, якщо потрібно<textarea name="note" maxlength="500" rows="2"></textarea></label><input class="hp" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="bad" role="alert" hidden></p><button class="btn">Надіслати замовлення</button><p class="fine">Оплата в магазині, готівкою чи карткою. Ім’я й телефон потрібні лише для цього замовлення.</p></form></div>` : '<div class="blank"><p>Кошик поки порожній.</p><p><a class="btn" href="#/">До каталогу</a></p></div>'}<h2 class="near">Подивіться також</h2><ul class="grid">${fill([], L.map(x => x.g || x)).map(card).join('')}</ul>`;
  appear();
  page.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { const x = L[b.closest('li').dataset.i], r = CART.find(q => q.id === x.id && q.size === x.size), d = +b.dataset.q; r.qty = d ? Math.min(20, r.qty + d) : 0; CART = CART.filter(q => q.qty > 0); saveCart(); const f = page.querySelector('.checkout'), v = f && Object.fromEntries(new FormData(f)); cartPage(); page.querySelectorAll('.cart li, .checkout, .ptitle').forEach(t => { t.dataset.rv = 1; }); const n = page.querySelector('.checkout'); if (n && v) for (const k in v) n.elements[k].value = v[k]; }; });
  const f = page.querySelector('.checkout'); if (!f) return; const bad = f.querySelector('.bad');
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('.btn'); b.disabled = true; bad.hidden = true;
    try {
      const a = await sendOrder({ ...Object.fromEntries(new FormData(f)), items: L.map(x => ({ id: x.id, size: x.size, qty: x.qty })) }); remember(a); CART = []; saveCart();
      page.innerHTML = `<div class="blank"><h1>Дякуємо, замовлення прийнято</h1><p>Номер ${a.id}. Магазин відкладе речі, а оплата на місці.</p>${a.token ? `<p><a class="btn" href="#/z/${esc(a.token)}">Стежити за замовленням</a></p>` : ''}<p><a href="#/">До каталогу</a></p></div>`; scrollTo(0, 0); refresh();
    } catch (x) { bad.textContent = x.message; bad.hidden = false; b.disabled = false; }
  };
}
async function sendOrder(body) {
  let r; try { r = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('Немає зв’язку. Спробуйте ще раз або зателефонуйте'); }
  const a = await r.json().catch(() => ({})); if (!r.ok) throw new Error(a.error || 'Не вдалося надіслати. Зателефонуйте нам, будь ласка'); return a;
}
const refresh = () => fetch('data.json').then(q => q.json()).then(n => { D = n; GOODS = n.goods; counts(); }).catch(() => {});

/* Замовлення покупця: статус береться з адмінки за секретним посиланням, яке знає лише його браузер */
const STEPS = [['new', 'Прийнято', 'Магазин отримав замовлення. Дочекайтеся, поки речі відкладуть, і приходьте.'], ['ok', 'Відкладено', 'Речі чекають на вас у магазині.'], ['done', 'Отримано', 'Дякуємо за покупку!']];
const stepOf = st => st === 'cancel' ? ['cancel', 'Скасовано', 'Замовлення скасовано. Якщо це помилка, зателефонуйте нам.'] : STEPS.find(x => x[0] === st) || STEPS[0];
const mine = () => keep.get('orders').filter(o => o && typeof o.token === 'string');
function remember(a) { if (a.token) { keep.set('orders', [{ id: a.id, token: a.token, status: 'new', news: false }, ...mine().filter(o => o.token !== a.token)].slice(0, 20)); tools(); } }
function tools() { const L = mine(); $('#toorders').hidden = !D.stats || !L.length; $('#nord').hidden = !L.some(o => o.news); }
async function ask(token) { const r = await fetch('/api/order/' + encodeURIComponent(token)); if (r.status === 404) return null; if (!r.ok) throw new Error(); return r.json(); }
let shownOrder = '';
async function orderPage(token) {
  let o; try { o = await ask(token); } catch { page.innerHTML = '<a class="back" href="#/">Усі речі</a><div class="blank"><p>Немає зв’язку. Оновіть сторінку трохи пізніше.</p></div>'; return; }
  if (location.hash !== '#/z/' + token) return;
  if (!o) { keep.set('orders', mine().filter(x => x.token !== token)); tools(); page.innerHTML = '<a class="back" href="#/">Усі речі</a><div class="blank"><p>Такого замовлення немає. Можливо, магазин його видалив.</p></div>'; return; }
  const L = mine(), m = L.find(x => x.token === token); if (m) { m.id = o.id; m.status = o.status; m.news = false; keep.set('orders', L); tools(); }
  if (shownOrder === token + o.status && page.querySelector('.ordst')) return; shownOrder = token + o.status;
  const at = STEPS.findIndex(x => x[0] === o.status), now = stepOf(o.status);
  page.innerHTML = `<a class="back" href="#/zamovlennia">Мої замовлення</a><section class="ordst"><p>Замовлення №${o.id}</p><h1 class="${o.status}">${now[1]}</h1><p class="say" role="status">${now[2]}</p>
    ${o.status === 'cancel' ? '' : `<ol>${STEPS.map((x, i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}>${x[1]}</li>`).join('')}</ol>`}
    ${['new', 'ok'].includes(o.status) ? `<dl class="pick"><div><dt>Де забрати</dt><dd>${esc(D.shop.address)}<a class="link" href="${esc($('#map').href)}" target="_blank" rel="noopener">Відкрити на карті</a></dd></div>${D.shop.hours ? `<div><dt>Години роботи</dt><dd>${esc(D.shop.hours)}</dd></div>` : ''}<div><dt>Оплата</dt><dd>У магазині, готівкою чи карткою</dd></div><div><dt>Що сказати продавцю</dt><dd>Номер замовлення: ${o.id}</dd></div></dl>` : ''}
    <ul class="got">${o.items.map(i => `<li>${i.pic ? `<img src="${esc(i.pic)}" alt="">` : ''}<span><b>${esc(i.name)}</b>${i.size ? `Розмір ${esc(i.size)}, ` : ''}${i.qty} шт.</span><em>${i.price ? money(i.price * i.qty) : 'ціну уточнять'}</em></li>`).join('')}</ul>
    ${o.total ? `<p class="tot">${['new', 'ok'].includes(o.status) ? 'До сплати в магазині' : 'Разом'} <b>${money(o.total)}</b></p>` : ''}<p><a class="btn ghost" href="${esc(TEL)}">Подзвонити</a></p><p class="fine">Сторінка оновлюється сама. Збережіть посилання, щоб відкрити її з іншого телефона.</p></section>`;
}
function ordersPage() {
  const L = mine(); page.innerHTML = `<a class="back" href="#/">Усі речі</a><h1 class="ptitle">Мої замовлення</h1>${L.length ? `<ul class="olist">${L.map(o => `<li><a href="#/z/${esc(o.token)}"><b>№${o.id}</b><span class="${o.status}">${stepOf(o.status)[1]}</span>${o.news ? '<i>Оновлено</i>' : ''}</a></li>`).join('')}</ul>` : '<div class="blank"><p>Тут з’являться ваші замовлення.</p></div>'}`;
}
async function watchOrders() {
  if (!D.stats || document.hidden) return; const h = location.hash;
  if (h.startsWith('#/z/')) await orderPage(h.slice(4));
  for (const x of mine().filter(o => !['done', 'cancel'].includes(o.status))) {
    if (h === '#/z/' + x.token) continue; let o; try { o = await ask(x.token); } catch { return; }
    const L = mine(), m = L.find(q => q.token === x.token); if (!m) continue;
    if (o && o.id !== m.id) { m.id = o.id; keep.set('orders', L); if (location.hash === '#/zamovlennia') ordersPage(); }
    if (!o) keep.set('orders', L.filter(q => q !== m)); else if (o.status !== m.status) { m.status = o.status; m.news = true; keep.set('orders', L); toast(`Замовлення №${o.id}: ${stepOf(o.status)[1].toLowerCase()}. <a href="#/z/${esc(m.token)}">Подивитися</a>`); if (location.hash === '#/zamovlennia') ordersPage(); }
  }
  tools();
}
setInterval(() => { if (D) watchOrders(); }, 10000);
document.addEventListener('visibilitychange', () => { if (D && !document.hidden) watchOrders(); });

/* Переходи: каталог, товар, обране, кошик, текстова сторінка */
let back = 0;
function render() {
  const id = decodeURIComponent(location.hash.slice(2)), g = GOODS.find(x => x.id === id), t = id.startsWith('s/') && D.pages.find(p => p.id === id.slice(2));
  if (g) { product(g); hit('view', g.id); }
  if (t) page.innerHTML = `<a class="back" href="#/">Усі речі</a><article class="textpage"><h1>${esc(t.title)}</h1>${prose(t.text)}</article>`;
  const sec = id.startsWith('r/') && D.cats.find(c => c.id === id.slice(2));
  const fav = id === 'obrane', crt = id === 'koshyk' && D.stats; if (fav) favPage(); if (crt) cartPage();
  const ord = id === 'zamovlennia' && D.stats, one = id.startsWith('z/') && D.stats; if (ord) ordersPage(); if (one) { page.innerHTML = '<div class="blank"><p>Завантажую замовлення…</p></div>'; shownOrder = ''; orderPage(id.slice(2)); }
  const inside = !!(g || t || fav || crt || ord || one);
  home.hidden = inside; page.hidden = !inside;
  document.body.classList.toggle('in-item', inside);
  document.title = g ? `${full(g)}. ${D.shop.name}` : t ? `${t.title}. ${D.shop.name}` : fav ? `Обране. ${D.shop.name}` : crt ? `Кошик. ${D.shop.name}` : ord || one ? `Замовлення. ${D.shop.name}` : `${D.shop.name}: одяг і взуття, Кілія`;
  if (sec) { F.q = ''; $('#find').value = ''; show(sec.id); scrollTo(0, $('#tabs').offsetTop); } // банер може вести одразу в розділ
  else scrollTo(0, inside ? 0 : back);
  appear();
}
document.addEventListener('click', e => {
  if (!home.hidden && e.target.closest('.grid a, .stand a, .ban')) back = scrollY;
  const c = e.target.closest('[data-call]'); if (c) hit('call', c.dataset.call);
}, true);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* Збільшення фото: щипок, подвійний дотик, коліщатко, кнопки */
const dlg = $('#zoom'), stage = $('#stage'), zimg = $('#zimg');
let k = 1, x = 0, y = 0, pts = new Map(), start = null, lastTap = 0, moved = false;
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(w / 1200, h / 1500);
  const mx = Math.max(0, (1200 * r * k - w) / 2), my = Math.max(0, (1500 * r * k - h) / 2);
  x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
  zimg.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  stage.classList.toggle('big', k > 1);
}
function zoomAt(nk, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
  nk = Math.min(5, Math.max(1, nk));
  const ox = cx - stage.clientWidth / 2, oy = cy - stage.clientHeight / 2;
  x = ox - (ox - x) * nk / k; y = oy - (oy - y) * nk / k; k = nk; fit();
}
function openZoom(src, alt) {
  zimg.src = src; zimg.alt = alt; k = 1; x = y = 0;
  dlg.showModal(); dlg.focus(); fit();
}
const mid = () => { const p = [...pts.values()]; return p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) } : { ...p[0], d: 0 }; };
const smooth = on => zimg.classList.toggle('smooth', on);
stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); start = { ...mid(), k, px: x, py: y }; moved = pts.size > 1; smooth(false); });
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const m = mid();
  if (Math.hypot(m.x - start.x, m.y - start.y) > 6) moved = true;
  if (pts.size > 1 && start.d) { k = start.k; x = start.px; y = start.py; zoomAt(start.k * m.d / start.d, start.x, start.y); }
  x = (pts.size > 1 ? x : start.px) + m.x - start.x; y = (pts.size > 1 ? y : start.py) + m.y - start.y; fit();
});
function up(e) {
  if (!pts.delete(e.pointerId)) return;
  if (pts.size) { start = { ...mid(), k, px: x, py: y }; return; }
  if (e.type === 'pointerup' && !moved) {
    const now = Date.now(), mouse = e.pointerType === 'mouse';
    if (mouse || now - lastTap < 320) { smooth(true); zoomAt(k > 1 ? 1 : 2.6, e.clientX, e.clientY); lastTap = 0; } else lastTap = now;
  }
}
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
stage.addEventListener('wheel', e => { e.preventDefault(); smooth(false); zoomAt(k * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); }, { passive: false });
dlg.addEventListener('click', e => {
  const a = e.target.dataset.z;
  if (a === 'close') dlg.close();
  if (a === 'in' || a === 'out') { smooth(true); zoomAt(k * (a === 'in' ? 1.6 : 1 / 1.6)); }
});
addEventListener('resize', () => dlg.open && fit());
addEventListener('hashchange', () => dlg.open && dlg.close());

/* Вішалка: ведемо мишкою чи пальцем уздовж неї, футболки розсуваються й повертаються обличчям.
   Розміри в одиницях знімка рами: 2010 x 1820 */
function initRack(set) {
  const stand = $('#stand'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const LO = 455, HI = 1535, WIDE = 430, N = set.length;
  const els = set.map((g, i) => {
    const el = document.createElement('a');
    el.href = '#/' + g.id; el.draggable = false; el.style.zIndex = N - i;
    el.setAttribute('aria-label', full(g));
    if (set.indexOf(g) !== i) { el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); }
    el.innerHTML = `<img src="${g.hang}" width="460" height="850" alt="" draggable="false">`;
    stand.append(el);
    return el;
  });
  const near = d => Math.exp(-d * d / .5625); // широка хвиля: сусідні футболки рушають разом, а не по черзі
  function spots(f) { // де висить кожна футболка, коли обрана f
    const w = []; let sum = 0;
    for (let j = 1; j < N; j++) { w[j] = near(j - f); sum += w[j]; }
    const base = N > 1 ? (HI - LO - WIDE * sum) / (N - 1) : 0, x = [N > 1 ? LO : 995];
    for (let j = 1; j < N; j++) x[j] = x[j - 1] + base + WIDE * w[j];
    return x;
  }
  let f = 0, fv = 0, aim = 0, goal = 0, rest = 0, sw = 0, sv = 0, raf = 0, last = 0, touched = false, down = null;
  function draw() {
    const x = spots(f), k = stand.clientWidth / 2010;
    els.forEach((el, i) => {
      const turn = 42 * Math.tanh(1.15 * (f - i));
      el.style.transform = `translate3d(${((x[i] - 345) * k).toFixed(2)}px,0,0) rotate(${(sw * (1 + i % 3 * .25)).toFixed(3)}deg) rotateY(${turn.toFixed(2)}deg)`;
    });
  }
  function tick(t) {
    const dt = Math.min(.03, (t - last) / 1000 || .016); last = t;
    // м'яка пружина без відскоку: два малі кроки, щоб рух був рівним і на слабкому телефоні
    for (let q = 0; q < 2; q++) {
      const h = dt / 2;
      goal += (aim - goal) * (1 - Math.exp(-h * 7));
      fv += (Math.tanh(goal - f) * 20 - fv * 9) * h; f += fv * h;
      sv += ((-fv * .7 - sw) * 16 - sv * 6.5) * h; sw += sv * h;
    }
    draw();
    raf = Math.abs(aim - f) > .001 || Math.abs(fv) > .01 || Math.abs(sw) > .03 || Math.abs(sv) > .1 ? requestAnimationFrame(tick) : 0;
  }
  function to(n) {
    aim = Math.max(0, Math.min(N - 1, n));
    if (calm) { f = Math.round(aim); draw(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  const AT = Array.from({ length: N }, (_, i) => i ? (N > 2 ? .405 + (i - 1) * .385 / (N - 2) : .7) : .28); // де «ловиться» кожна річ
  function under(clientX) { // плавне значення між футболками, рівномірно
    const r = stand.getBoundingClientRect(), p = (clientX - r.left) / r.width;
    if (p <= AT[0]) return 0;
    for (let i = 1; i < N; i++) if (p < AT[i]) {
      const t = (p - AT[i - 1]) / (AT[i] - AT[i - 1]);
      return i - 1 + t;
    }
    return N - 1;
  }
  function follow(clientX) {
    const n = under(clientX);
    to(n); clearTimeout(rest);
    rest = setTimeout(() => to(Math.round(n)), 320); // рука зупинилась: футболка стає обличчям
  }
  const rack = $('#rack');
  rack.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || down) { touched = true; follow(e.clientX); } if (down && Math.abs(e.clientX - down) > 10) rack.dataset.moved = 1; });
  rack.addEventListener('pointerdown', e => { down = e.clientX; delete rack.dataset.moved; });
  addEventListener('pointerup', () => { down = null; }); addEventListener('pointercancel', () => { down = null; });
  rack.addEventListener('click', e => { if (rack.dataset.moved) { e.preventDefault(); delete rack.dataset.moved; } });
  els.forEach((el, i) => el.addEventListener('focus', () => { if (el.matches(':focus-visible')) to(i); }));
  new ResizeObserver(draw).observe(stand);
  draw();
  if (!calm) [[800, 3], [3200, 1]].forEach(([ms, n]) => setTimeout(() => { if (!touched && !home.hidden) to(n); }, ms));
}

/* Файл відкрито напряму з папки: браузер не дає читати data.json, тому беремо той самий вміст із data.js */
const load = () => location.protocol !== 'file:' ? fetch('data.json').then(r => r.json()) : new Promise((ok, no) => {
  const t = document.createElement('script'); t.src = 'data.js'; t.onload = () => ok(window.ANDI_DATA); t.onerror = no; document.head.append(t);
});
load().then(d => {
  D = d; GOODS = d.goods;
  dress(); drawTabs(); counts(); tools(); watchOrders(); show('all');
  if (!initBanners()) { $('.hint').textContent = d.hero.hint; initRack(d.hero.rack.map(id => GOODS.find(g => g.id === id)).filter(g => g && g.hang)); }
  addEventListener('hashchange', render); render(); hit('open'); snow();
  document.body.classList.add('ready');
  if (D.stats && /[?&]edit\b/.test(location.search)) { // режим правки для власника, код лежить в адмінці
    document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="/admin/editor.css">');
    ['/admin/editor.js', '/admin/inline.js'].forEach(u => { const t = document.createElement('script'); t.src = u; t.async = false; document.head.append(t); });
  }
}).catch(() => { grid.innerHTML = '<li class="none">Не вдалося завантажити товари. Оновіть сторінку або зателефонуйте.</li>'; });
