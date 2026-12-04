(() => {
'use strict';
const $ = s => document.querySelector(s), app = $('#app');
let CFG = window.NMC, PRODUCTS = [];
const H = { apikey: CFG.supabaseKey };
const shape = p => { const total = Object.values(p.stock || {}).reduce((a, b) => a + (b | 0), 0); return { ...p, inStock: p.active && total > 0, total }; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => CFG.currency + Number(n).toLocaleString('en-IN');
const img = f => NMC.img(f);
const bag = { get: () => { try { return JSON.parse(localStorage.getItem('nmc_bag') || '[]'); } catch (e) { return []; } }, set: v => { localStorage.setItem('nmc_bag', JSON.stringify(v)); count(); } };
function count() { const n = bag.get().reduce((a, b) => a + b.qty, 0), el = $('#bagcount'); el.hidden = !n; el.textContent = n; }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2200); }
const off = p => p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
const priceHtml = p => `<div class="price">${money(p.price)}${off(p) ? `<s>${money(p.mrp)}</s><span class="off">${off(p)}% off</span>` : ''}</div>`;
const dots = p => `<div class="dots">${(p.colours || []).slice(0, 6).map(c => `<span class="dot" title="${esc(c)}" style="background:${CFG.colours[c] || '#ccc'}"></span>`).join('')}</div>`;
const thumb = p => p.images[0] ? `<img loading="lazy" src="${img(p.images[0])}" alt="${esc(p.name)}">` : `<div class="noimg">NMC</div>`;

function card(p) {
  const tag = !p.inStock ? '<span class="tag sold">Sold out</span>' : (p.total <= 3 ? `<span class="tag">Only ${p.total} left</span>` : (p.featured ? '<span class="tag">Featured</span>' : ''));
  return `<a class="card" href="#/p/${p.id}"><div class="ph">${thumb(p)}${tag}</div><h3>${esc(p.name)}</h3>${priceHtml(p)}${dots(p)}</a>`;
}

function nav(cat) {
  const cats = [...new Set(PRODUCTS.map(p => p.category).filter(Boolean))];
  $('#catnav').innerHTML = `<a href="#/" class="${!cat ? 'on' : ''}">All</a>` + cats.map(c => `<a href="#/c/${encodeURIComponent(c)}" class="${cat === c ? 'on' : ''}">${esc(c)}</a>`).join('');
}

function home(cat) {
  nav(cat);
  let list = PRODUCTS.slice();
  const f = { size: '', colour: '', sort: 'new', hideSold: false };
  const hero = cat ? '' : `<section class="hero"><div class="wrap"><div><h1>Everyday kurtis, <em>made modern</em></h1><p>Clean fits and easy fabrics, with the prints and borders you grew up around. New pieces added often.</p><a class="btn" href="#shop">Shop the collection</a></div><div class="art" role="img" aria-label="Paisley inspired panel"></div></div><div class="rule"></div></section>`;
  const sizes = [...new Set(PRODUCTS.flatMap(p => p.sizes))].sort((a, b) => CFG.sizes.indexOf(a) - CFG.sizes.indexOf(b));
  const cols = [...new Set(PRODUCTS.flatMap(p => p.colours))];
  app.innerHTML = hero + `<section class="sec wrap" id="shop"><div class="sechead"><h2>${cat ? esc(cat) : 'New in'}</h2><div class="filters">
   <select id="fs"><option value="">Size</option>${sizes.map(s => `<option>${esc(s)}</option>`).join('')}</select>
   <select id="fc"><option value="">Colour</option>${cols.map(s => `<option>${esc(s)}</option>`).join('')}</select>
   <select id="fo"><option value="new">Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option></select></div></div><div class="grid" id="grid"></div></section>`;
  const draw = () => {
    let l = list.filter(p => (!cat || p.category === cat) && (!f.size || (p.stock[f.size] > 0)) && (!f.colour || p.colours.includes(f.colour)));
    if (f.sort === 'lo') l.sort((a, b) => a.price - b.price); if (f.sort === 'hi') l.sort((a, b) => b.price - a.price);
    $('#grid').innerHTML = l.length ? l.map(card).join('') : `<div class="empty" style="grid-column:1/-1"><h3>${PRODUCTS.length ? 'Nothing matches those filters' : 'New pieces are on the way'}</h3><p>${PRODUCTS.length ? 'Try a different size or colour.' : 'Check back soon.'}</p></div>`;
  };
  $('#fs').onchange = e => { f.size = e.target.value; draw(); }; $('#fc').onchange = e => { f.colour = e.target.value; draw(); }; $('#fo').onchange = e => { f.sort = e.target.value; draw(); };
  draw();
}

function pdp(id) {
  const p = PRODUCTS.find(x => x.id === id); nav(p && p.category);
  if (!p) { app.innerHTML = '<div class="empty"><h2>This piece is no longer available</h2><a class="btn" href="#/">Back to shop</a></div>'; return; }
  document.title = p.name + ' | NMC';
  let size = '', colour = p.colours.length === 1 ? p.colours[0] : '', cur = 0;
  const imgs = p.images.length ? p.images : [];
  app.innerHTML = `<div class="wrap pdp"><div class="gal"><div class="thumbs" id="th">${imgs.map((f, i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><img src="${img(f)}" alt=""></button>`).join('')}</div><div class="main" id="mn">${imgs[0] ? `<img src="${img(imgs[0])}" alt="${esc(p.name)}">` : '<div class="noimg">NMC</div>'}</div></div>
  <div class="info"><h1>${esc(p.name)}</h1>${priceHtml(p)}<div class="meta">${[p.category, p.fabric].filter(Boolean).map(esc).join(' · ')}</div>
  ${p.colours.length ? `<div class="lbl">Colour: <span id="cn">${esc(colour || 'select')}</span></div><div class="chips" id="cc">${p.colours.map(c => `<button class="sw" data-c="${esc(c)}" title="${esc(c)}" style="background:${CFG.colours[c] || '#ccc'}"></button>`).join('')}</div>` : ''}
  <div class="lbl">Size</div><div class="chips" id="sc">${p.sizes.map(s => `<button class="chip ${p.stock[s] > 0 ? '' : 'out'}" data-s="${esc(s)}" ${p.stock[s] > 0 ? '' : 'disabled'}>${esc(s)}</button>`).join('')}</div><div class="note" id="nt"></div>
  <div style="margin-top:18px;display:grid;gap:10px"><button class="btn block" id="add" ${p.inStock ? '' : 'disabled'}>${p.inStock ? 'Add to bag' : 'Sold out'}</button>${CFG.whatsapp ? `<a class="btn alt block" target="_blank" rel="noopener" href="https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent('Hi, I am interested in ' + p.name + ' (' + location.href + ')')}">Ask on WhatsApp</a>` : ''}</div>
  ${p.description ? `<div class="desc">${esc(p.description)}</div>` : ''}</div></div>`;
  const sel = (box, attr, cls) => box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset[attr] === cls));
  if (colour) sel($('#cc'), 'c', colour);
  $('#th').onclick = e => { const b = e.target.closest('button'); if (!b) return; cur = +b.dataset.i; $('#mn').innerHTML = `<img src="${img(imgs[cur])}" alt="">`; $('#th').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
  if ($('#cc')) $('#cc').onclick = e => { const b = e.target.closest('button'); if (!b) return; colour = b.dataset.c; $('#cn').textContent = colour; sel($('#cc'), 'c', colour); };
  $('#sc').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; size = b.dataset.s; sel($('#sc'), 's', size); const n = p.stock[size]; $('#nt').textContent = n <= 3 ? `Only ${n} left in ${size}` : ''; };
  $('#add').onclick = () => {
    if (p.colours.length && !colour) return $('#nt').textContent = 'Please choose a colour', void 0;
    if (!size) return $('#nt').textContent = 'Please choose a size', void 0;
    const b = bag.get(), ex = b.find(x => x.id === p.id && x.size === size && x.colour === colour);
    if (ex) ex.qty = Math.min(p.stock[size], ex.qty + 1); else b.push({ id: p.id, size, colour, qty: 1 });
    bag.set(b); toast('Added to bag'); };
}

function bagView() {
  nav(); const b = bag.get().map(x => ({ ...x, p: PRODUCTS.find(p => p.id === x.id) })).filter(x => x.p && x.p.stock[x.size] > 0);
  bag.set(b.map(({ p, ...r }) => ({ ...r, qty: Math.min(r.qty, p.stock[r.size]) })));
  if (!b.length) { app.innerHTML = '<div class="bag"><h1>Your bag</h1><div class="empty"><p>Your bag is empty.</p><a class="btn" href="#/">Start shopping</a></div></div>'; return; }
  const tot = b.reduce((a, x) => a + x.p.price * x.qty, 0);
  app.innerHTML = `<div class="bag"><h1>Your bag</h1>${b.map((x, i) => `<div class="line"><a href="#/p/${x.p.id}">${x.p.images[0] ? `<img src="${img(x.p.images[0])}" alt="">` : '<div class="noimg" style="width:84px;aspect-ratio:3/4">N</div>'}</a><div><b>${esc(x.p.name)}</b><div class="meta">${esc(x.colour)}${x.colour ? ' · ' : ''}Size ${esc(x.size)}</div><div class="qty"><button data-i="${i}" data-d="-1">−</button><span>${x.qty}</span><button data-i="${i}" data-d="1">+</button></div><button class="rm" data-i="${i}" data-d="x">Remove</button></div><div class="price">${money(x.p.price * x.qty)}</div></div>`).join('')}
  <div class="total"><span>Total</span><span>${money(tot)}</span></div><a class="btn block" href="#/checkout">Checkout</a></div>`;
  app.querySelector('.bag').onclick = e => { const t = e.target.closest('button[data-i]'); if (!t) return; const i = +t.dataset.i, l = b[i], cur = bag.get(); const k = cur.findIndex(y => y.id === l.id && y.size === l.size && y.colour === l.colour);
    if (t.dataset.d === 'x') cur.splice(k, 1); else cur[k].qty = Math.max(1, Math.min(l.p.stock[l.size], cur[k].qty + +t.dataset.d)); bag.set(cur); bagView(); };
}

function checkout() {
  nav(); const b = bag.get(); if (!b.length) return (location.hash = '#/bag');
  const saved = JSON.parse(localStorage.getItem('nmc_cust') || '{}');
  const tot = b.reduce((a, x) => { const p = PRODUCTS.find(y => y.id === x.id); return a + (p ? p.price * x.qty : 0); }, 0);
  app.innerHTML = `<div class="wrap co" style="padding:26px 20px 60px"><h1>Checkout</h1><form id="f"><div><label>Name</label><input name="name" required autocomplete="name" value="${esc(saved.name)}"></div><div><label>Phone (WhatsApp)</label><input name="phone" required inputmode="tel" autocomplete="tel" value="${esc(saved.phone)}"></div><div><label>Full address with pincode</label><textarea name="address" rows="3" required autocomplete="street-address">${esc(saved.address)}</textarea></div><div><label>Note (optional)</label><input name="note"></div>
  <div class="meta">Payment: pay on delivery, or we will share a UPI link on WhatsApp. We confirm every order by phone.</div><div class="total"><span>Total</span><span>${money(tot)}</span></div><div class="note" id="er"></div><button class="btn block" id="go">Place order</button></form></div>`;
  $('#f').onsubmit = async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); localStorage.setItem('nmc_cust', JSON.stringify({ name: fd.name, phone: fd.phone, address: fd.address }));
    $('#go').disabled = true; $('#er').textContent = '';
    const r = await fetch(CFG.supabaseUrl + '/rest/v1/rpc/place_order', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_name: fd.name, p_phone: fd.phone, p_address: fd.address, p_note: fd.note || '', p_items: b }) }); const j = await r.json();
    if (!r.ok) { $('#er').textContent = j.message || 'Something went wrong'; $('#go').disabled = false; await load(); return; }
    bag.set([]); await load(); done(j); };
}
function done(o) {
  const msg = `Hi NMC, I placed order ${o.id}.\n` + o.items.map(i => `${i.qty} x ${i.name} (${i.colour ? i.colour + ', ' : ''}${i.size})`).join('\n') + `\nTotal ${money(o.total)}`;
  app.innerHTML = `<div class="done"><div class="tick">✓</div><h1 style="font-family:var(--serif)">Thank you, ${esc(o.name.split(' ')[0])}</h1><p>Your order <b>${esc(o.id)}</b> is placed. Total ${money(o.total)}. We will call or message you on ${esc(o.phone)} to confirm.</p>${CFG.whatsapp ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(msg)}">Send order on WhatsApp</a>` : ''}<p><a href="#/" style="text-decoration:underline">Keep shopping</a></p></div>`;
}

function route() {
  const h = location.hash.slice(1) || '/'; window.scrollTo(0, 0); document.title = 'NMC | Kurtis for women';
  let m; if ((m = h.match(/^\/p\/([a-f0-9]+)/))) return pdp(m[1]); if ((m = h.match(/^\/c\/(.+)/))) return home(decodeURIComponent(m[1]));
  if (h === '/bag') return bagView(); if (h === '/checkout') return checkout(); if (h === '/' || h.startsWith('shop')) return home();
  home();
}
async function load() { const r = await fetch(CFG.supabaseUrl + '/rest/v1/products?select=*&active=eq.true&order=created_at.desc', { headers: H }); PRODUCTS = (await r.json()).map(shape); }
(async () => {
  try { await load(); } catch (e) { PRODUCTS = []; } count();
  document.title = CFG.shopName + ' | Kurtis for women';
  $('#footline').textContent = CFG.tagline + (CFG.whatsapp ? '' : '');
  addEventListener('hashchange', route); route();
})();
})();
