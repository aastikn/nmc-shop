(() => {
'use strict';
const app = document.getElementById('app');
let CFG = window.NMC, tab = 'pieces', P = [], O = [], form = null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => CFG.currency + Number(n).toLocaleString('en-IN');
function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2000); }
const SBU = CFG.supabaseUrl, KEY = CFG.supabaseKey;
const sess = { get: () => { try { return JSON.parse(localStorage.getItem('nmc_sess') || 'null'); } catch (e) { return null; } }, set: v => v ? localStorage.setItem('nmc_sess', JSON.stringify(v)) : localStorage.removeItem('nmc_sess') };
async function token() {
  let s = sess.get(); if (!s) throw new Error('login');
  if (s.expires_at * 1000 - Date.now() < 60000) {
    const r = await fetch(SBU + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (!r.ok) { sess.set(null); throw new Error('login'); } s = await r.json(); sess.set(s);
  }
  return s.access_token;
}
async function sb(path, { method = 'GET', body, headers = {}, raw } = {}) {
  let t; try { t = await token(); } catch (e) { login(); throw e; }
  const r = await fetch(SBU + path, { method, headers: { apikey: KEY, Authorization: 'Bearer ' + t, ...(raw ? {} : body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: raw ? raw : body !== undefined ? JSON.stringify(body) : undefined });
  if (r.status === 401) { sess.set(null); login(); throw new Error('login'); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) throw new Error((j && (j.message || j.error)) || 'Error ' + r.status);
  return j;
}
const pick = f => ({ name: String(f.name || '').trim().slice(0, 90) || 'Untitled kurti', price: Math.max(0, Math.round(+f.price || 0)), mrp: Math.max(0, Math.round(+f.mrp || 0)), category: f.category || '', fabric: f.fabric || '', description: f.description || '', colours: f.colours || [], sizes: f.sizes || [], stock: Object.fromEntries((f.sizes || []).map(s => [s, Math.max(0, Math.min(9999, parseInt((f.stock || {})[s], 10) || 0))])), images: f.images || [], active: f.active !== false, featured: !!f.featured });
const withTotal = p => ({ ...p, total: Object.values(p.stock || {}).reduce((a, b) => a + (b | 0), 0) });
async function api(path, method = 'GET', body, raw) {
  let m;
  if (path === '/me') { await token().catch(() => { login(); throw new Error('login'); }); return { ok: true, defaultPassword: false }; }
  if (path === '/logout') { sess.set(null); return { ok: true }; }
  if (path === '/products' && method === 'GET') return (await sb('/rest/v1/products?select=*&order=created_at.desc')).map(withTotal);
  if (path === '/products' && method === 'POST') return withTotal((await sb('/rest/v1/products', { method: 'POST', body: pick(body), headers: { Prefer: 'return=representation' } }))[0]);
  if ((m = path.match(/^\/products\/([\w-]+)$/))) {
    if (method === 'PUT') return withTotal((await sb('/rest/v1/products?id=eq.' + m[1], { method: 'PATCH', body: pick(body), headers: { Prefer: 'return=representation' } }))[0]);
    if (method === 'DELETE') { await sb('/rest/v1/products?id=eq.' + m[1], { method: 'DELETE' }); return { ok: true }; }
  }
  if ((m = path.match(/^\/products\/([\w-]+)\/stock$/))) return withTotal(await sb('/rest/v1/rpc/adjust_stock', { method: 'POST', body: { p_id: m[1], p_size: body.size, p_delta: body.delta } }));
  if (path === '/upload') { const name = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('') + '.jpg'; await sb('/storage/v1/object/products/' + name, { method: 'POST', raw: body, headers: { 'Content-Type': raw, 'Cache-Control': '31536000' } }); return { file: name }; }
  if (path === '/orders' && method === 'GET') return (await sb('/rest/v1/orders?select=*&order=created_at.desc')).map(o => ({ ...o, createdAt: Date.parse(o.created_at) }));
  if ((m = path.match(/^\/orders\/(\w+)$/)) && method === 'PUT') { const o = await sb('/rest/v1/rpc/set_order_status', { method: 'POST', body: { p_id: m[1], p_status: body.status } }); return { ...o, createdAt: Date.parse(o.created_at) }; }
  throw new Error('unknown route ' + path);
}
function login(msg = '') {
  app.innerHTML = `<div class="login"><h1>NMC</h1><p class="sub">Shop admin</p><input id="em" class="in" type="email" placeholder="Email" autocomplete="username" value="${esc(localStorage.getItem('nmc_email') || '')}" style="margin-bottom:10px"><input id="pw" class="in" type="password" placeholder="Password" autocomplete="current-password"><div class="err" id="er">${esc(msg)}</div><button class="big" id="go">Log in</button></div>`;
  const go = async () => { document.getElementById('er').textContent = ''; const r = await fetch(SBU + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value }) }); const j = await r.json(); if (r.ok) { localStorage.setItem('nmc_email', document.getElementById('em').value.trim()); sess.set(j); start(); } else document.getElementById('er').textContent = j.error_description === 'Invalid login credentials' || j.msg ? 'Wrong email or password' : (j.error_description || 'Could not log in'); };
  document.getElementById('go').onclick = go; document.getElementById('pw').onkeydown = e => e.key === 'Enter' && go();
}
async function start() {
  const me = await api('/me'); window.__defpw = me.defaultPassword;
  await refresh(); render();
}
async function refresh() { [P, O] = await Promise.all([api('/products'), api('/orders')]); }
const shell = inner => `<div class="bar"><h1>NMC Admin</h1><a href="/" target="_blank">View shop</a><button id="lo">Log out</button></div>
<div class="tabs"><button data-t="pieces" class="${tab === 'pieces' ? 'on' : ''}">Pieces (${P.length})</button><button data-t="orders" class="${tab === 'orders' ? 'on' : ''}">Orders${O.filter(o => o.status === 'new').length ? ' (' + O.filter(o => o.status === 'new').length + ' new)' : ''}</button></div><div class="pad">${inner}</div>`;
function bindShell() {
  document.getElementById('lo').onclick = async () => { await api('/logout', 'POST', {}); login(); };
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
}
function render() { form = null; tab === 'pieces' ? pieces() : orders(); }

function pieces() {
  app.innerHTML = shell(`${window.__defpw ? '<div class="warn"><b>Change the password.</b> The shop is using the starter password. Set ADMIN_PASSWORD on the server.</div>' : ''}<button class="big" id="new">＋ Add a new piece</button>
  ${P.length ? P.map(p => `<div class="card" data-id="${p.id}"><div class="pc">${p.images[0] ? `<img src="${NMC.img(p.images[0])}" alt="">` : '<div class="np">No photo</div>'}<div><h3>${esc(p.name)}</h3><div class="sub">${money(p.price)}${p.category ? ' · ' + esc(p.category) : ''}</div><div style="margin-top:6px">${!p.active ? '<span class="pill hid">Hidden</span>' : p.total > 0 ? `<span class="pill">${p.total} in stock</span>` : '<span class="pill no">Sold out</span>'}</div></div></div>
  <div class="stk">${p.sizes.map(s => `<div class="st"><b>${esc(s)}</b><button data-a="dec" data-s="${esc(s)}">−</button><span>${p.stock[s]}</span><button data-a="inc" data-s="${esc(s)}">+</button></div>`).join('')}</div>
  <div class="row"><button class="sm" data-a="edit">Edit</button><button class="sm" data-a="vis">${p.active ? 'Hide from shop' : 'Show in shop'}</button><button class="sm red" data-a="del">Delete</button></div></div>`).join('') : '<div class="card" style="text-align:center;color:#777">No pieces yet. Tap the red button, take a photo and fill in sizes.</div>'}`);
  bindShell(); document.getElementById('new').onclick = () => edit();
  app.querySelectorAll('.card[data-id]').forEach(c => c.addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const p = P.find(x => x.id === c.dataset.id);
    try {
      if (b.dataset.a === 'edit') return edit(p);
      if (b.dataset.a === 'vis') { await api('/products/' + p.id, 'PUT', { ...p, active: !p.active }); }
      if (b.dataset.a === 'del') { if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return; await api('/products/' + p.id, 'DELETE', {}); }
      if (b.dataset.a === 'inc' || b.dataset.a === 'dec') await api(`/products/${p.id}/stock`, 'POST', { size: b.dataset.s, delta: b.dataset.a === 'inc' ? 1 : -1 });
      await refresh(); const y = scrollY; pieces(); scrollTo(0, y);
    } catch (er) { toast(er.message); }
  }));
}

function resize(file, max = 1400) {
  return new Promise((ok, no) => { const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? ok(b) : no(new Error('photo')), 'image/jpeg', .85); };
    im.onerror = () => no(new Error('Could not read that photo')); im.src = url; });
}

function edit(p) {
  form = p ? JSON.parse(JSON.stringify(p)) : { name: '', price: '', mrp: '', category: '', fabric: '', description: '', colours: [], sizes: [], stock: {}, images: [], active: true, featured: false };
  const f = form, busy = { n: 0 };
  const draw = () => {
    app.innerHTML = `<div class="bar"><button id="bk">← Back</button><h1>${p ? 'Edit piece' : 'New piece'}</h1></div><div class="pad">
    <label class="l">1. Photos</label><div class="photos" id="ph">${f.images.map((x, i) => `<div class="ph"><img src="${NMC.img(x)}" alt=""><button data-i="${i}" aria-label="Remove">×</button>${i === 0 ? '<i>Cover</i>' : ''}</div>`).join('')}${busy.n ? `<div class="ph wait">Uploading…</div>`.repeat(busy.n) : ''}</div>
    <div class="row"><label class="big" style="cursor:pointer">📷 Take photo<input type="file" id="cam" accept="image/*" capture="environment" hidden></label><label class="big ghost" style="cursor:pointer">🖼 From gallery<input type="file" id="gal" accept="image/*" multiple hidden></label></div>
    <label class="l">2. Name</label><input class="in" id="name" placeholder="e.g. Maroon block print kurti" value="${esc(f.name)}">
    <label class="l">3. Price (${CFG.currency})</label><div class="row"><input class="in" id="price" inputmode="numeric" placeholder="Selling price" value="${f.price || ''}"><input class="in" id="mrp" inputmode="numeric" placeholder="MRP (optional)" value="${f.mrp || ''}"></div>
    <label class="l">4. Type</label><div class="chips" id="cat">${CFG.categories.map(c => `<button class="ch ${f.category === c ? 'on' : ''}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <label class="l">5. Colours available</label><div class="chips" id="col">${Object.keys(CFG.colours).map(c => `<button class="cs ${f.colours.includes(c) ? 'on' : ''}" data-v="${esc(c)}"><i style="background:${CFG.colours[c]}"></i>${esc(c)}</button>`).join('')}</div>
    <label class="l">6. Sizes available</label><div class="chips" id="siz">${CFG.sizes.map(s => `<button class="ch ${f.sizes.includes(s) ? 'on' : ''}" data-v="${s}">${s}</button>`).join('')}</div>
    <div id="stk">${f.sizes.length ? '<label class="l">7. How many of each size?</label>' : ''}${f.sizes.map(s => `<div class="sz"><b>${esc(s)}</b><div class="st"><button data-s="${s}" data-d="-1">−</button><span>${f.stock[s] || 0}</span><button data-s="${s}" data-d="1">+</button></div></div>`).join('')}</div>
    <label class="l">Fabric (optional)</label><input class="in" id="fab" placeholder="e.g. Cotton" value="${esc(f.fabric)}">
    <label class="l">Description (optional)</label><textarea class="in" id="desc" rows="3" placeholder="Fit, length, wash care">${esc(f.description)}</textarea>
    <label class="l" style="display:flex;gap:10px;align-items:center;text-transform:none"><input type="checkbox" id="feat" ${f.featured ? 'checked' : ''} style="width:22px;height:22px"> Mark as featured</label>
    <div class="err" id="er"></div></div>
    <div class="save"><button class="big green" id="sv">${p ? 'Save changes' : 'Save piece'}</button></div>`;
    bind();
  };
  const read = () => { f.name = v('name'); f.price = v('price'); f.mrp = v('mrp'); f.fabric = v('fab'); f.description = v('desc'); f.featured = document.getElementById('feat').checked; };
  const v = id => document.getElementById(id).value;
  const addFiles = async files => {
    read(); for (const file of files) { busy.n++; draw(); try { const b = await resize(file); const r = await api('/upload', 'POST', b, 'image/jpeg'); f.images.push(r.file); } catch (e) { toast(e.message); } busy.n--; draw(); }
  };
  const toggle = (arr, x) => { const i = arr.indexOf(x); i < 0 ? arr.push(x) : arr.splice(i, 1); };
  function bind() {
    document.getElementById('bk').onclick = () => { if (!f.name && !f.images.length || confirm('Leave without saving?')) render(); };
    document.getElementById('cam').onchange = e => addFiles([...e.target.files]); document.getElementById('gal').onchange = e => addFiles([...e.target.files]);
    document.getElementById('ph').onclick = e => { const b = e.target.closest('button'); if (!b) return; read(); f.images.splice(+b.dataset.i, 1); draw(); };
    document.getElementById('cat').onclick = e => { const b = e.target.closest('button'); if (!b) return; read(); f.category = f.category === b.dataset.v ? '' : b.dataset.v; draw(); };
    document.getElementById('col').onclick = e => { const b = e.target.closest('button'); if (!b) return; read(); toggle(f.colours, b.dataset.v); draw(); };
    document.getElementById('siz').onclick = e => { const b = e.target.closest('button'); if (!b) return; read(); const s = b.dataset.v; toggle(f.sizes, s); f.sizes.sort((a, c) => CFG.sizes.indexOf(a) - CFG.sizes.indexOf(c)); if (f.sizes.includes(s) && !f.stock[s]) f.stock[s] = 1; draw(); };
    document.getElementById('stk').onclick = e => { const b = e.target.closest('button'); if (!b) return; read(); f.stock[b.dataset.s] = Math.max(0, (f.stock[b.dataset.s] || 0) + +b.dataset.d); draw(); };
    document.getElementById('sv').onclick = async () => {
      read(); const er = document.getElementById('er');
      if (busy.n) return er.textContent = 'Wait for photos to finish uploading.', void 0;
      if (!f.images.length) return er.textContent = 'Add at least one photo.', void 0;
      if (!f.name.trim()) return er.textContent = 'Add a name.', void 0;
      if (!(+f.price > 0)) return er.textContent = 'Add the price.', void 0;
      if (!f.colours.length) return er.textContent = 'Pick at least one colour.', void 0;
      if (!f.sizes.length) return er.textContent = 'Pick at least one size.', void 0;
      const btn = document.getElementById('sv'); btn.disabled = true;
      try { p ? await api('/products/' + p.id, 'PUT', f) : await api('/products', 'POST', f); await refresh(); toast('Saved'); render(); } catch (e) { er.textContent = e.message; btn.disabled = false; }
    };
  }
  draw(); scrollTo(0, 0);
}

function orders() {
  const L = { new: 'New', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
  app.innerHTML = shell(O.length ? O.map(o => `<div class="card" data-id="${o.id}"><b>${esc(o.id)}</b> · ${money(o.total)} <span class="sub">· ${new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
   <div style="margin:8px 0">${o.items.map(i => `<div class="item"><span>${i.qty}×</span><span>${esc(i.name)} (${esc(i.colour)}${i.colour ? ', ' : ''}${esc(i.size)})</span></div>`).join('')}</div>
   <div><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a target="_blank" rel="noopener" href="https://wa.me/${esc(o.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}">WhatsApp</a></div><div class="sub">${esc(o.address)}${o.note ? '<br>Note: ' + esc(o.note) : ''}</div>
   <div class="os">${Object.keys(L).map(s => `<button data-s="${s}" class="${o.status === s ? 'on' : ''}">${L[s]}</button>`).join('')}</div></div>`).join('') : '<div class="card" style="text-align:center;color:#777">No orders yet.</div>');
  bindShell();
  app.querySelectorAll('.card[data-id]').forEach(c => c.onclick = async e => { const b = e.target.closest('button[data-s]'); if (!b) return;
    if (b.dataset.s === 'cancelled' && !confirm('Cancel this order? Stock will be put back.')) return;
    try { await api('/orders/' + c.dataset.id, 'PUT', { status: b.dataset.s }); await refresh(); const y = scrollY; orders(); scrollTo(0, y); } catch (er) { toast(er.message); } });
}
sess.get() ? start().catch(() => login()) : login();
})();
