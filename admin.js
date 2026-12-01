/* =========================================================
   ZB FASHION — Admin Panel logic (v2)
   Dashboard, products (multi-image, optional video, rich
   description), categories, orders, delivery charge
   settings, and the Brand & Logo AI generator.
   ========================================================= */
initStore();

const ADMIN_PASS = 'Zahirul22369';
const SESSION_KEY = 'zb_admin_session';
const MAX_VIDEO_SIZE = 3.5 * 1024 * 1024;

/* ---------- helpers ---------- */
function toast(msg, type) {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}
function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('bn-BD', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ---------- Auth ---------- */
function isLoggedIn() {
  const s = sessionStorage.getItem(SESSION_KEY);
  return s && new Date() - JSON.parse(s) < 1000 * 60 * 60 * 8; // 8h session
}
function doLogin() { sessionStorage.setItem(SESSION_KEY, JSON.stringify(Date.now())); }
function doLogout() { sessionStorage.removeItem(SESSION_KEY); }

function showLogin() {
  document.getElementById('loginScreen').style.display = 'grid';
  document.getElementById('adminShell').style.display = 'none';
}
function showAdmin() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminShell').style.display = 'grid';
  renderDashboard();
}

document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (document.getElementById('loginPass').value === ADMIN_PASS) {
    doLogin();
    showAdmin();
    toast('লগইন সফল ✓', 'success');
  } else {
    document.getElementById('loginErr').classList.add('show');
  }
});
document.getElementById('btnLogout').onclick = () => { doLogout(); showLogin(); };

if (isLoggedIn()) showAdmin(); else showLogin();

/* ---------- View router ---------- */
const VIEWS = ['dashboard', 'products', 'categories', 'orders', 'settings', 'logo'];
function setView(name) {
  VIEWS.forEach(v => document.getElementById('view-' + v).style.display = v === name ? '' : 'none');
  document.querySelectorAll('.admin-nav button').forEach(b => b.classList.toggle('active', b.getAttribute('data-view') === name));
  if (name === 'dashboard') renderDashboard();
  if (name === 'products') { renderProductFilter(); renderProductRows(); }
  if (name === 'categories') renderCategories();
  if (name === 'orders') renderOrders();
  if (name === 'settings') renderSettings();
  if (name === 'logo') initLogoGen();
}
document.querySelectorAll('.admin-nav button').forEach(b => b.onclick = () => setView(b.getAttribute('data-view')));

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const products = getProducts();
  const orders = getOrders();
  const pending = orders.filter(o => o.status !== 'Delivered').length;
  const revenue = orders.reduce((s, o) => s + o.codTotal, 0);

  document.getElementById('statGrid').innerHTML = `
    ${statCard('প্রোডাক্ট', products.length, 'প্রোডাক্ট রেজিস্ট্রিড', 'products')}
    ${statCard('ক্যাটাগরি', getCategories().length, 'ক্যাটাগরি সংখ্যা', 'categories')}
    ${statCard('সর্বমোট অর্ডার', orders.length, 'অর্ডার সংখ্যা', 'orders')}
    ${statCard('পেন্ডিং অর্ডার', pending, 'বিতরণ বাকি', 'orders')}
    ${statCard('মোট COD', money(revenue), 'সর্বমোট কোড মূল্য', 'orders')}
  `;

  document.getElementById('dashOrders').innerHTML = orders.slice(0, 8).map(o => `
    <tr>
      <td><b>${esc(o.id)}</b></td>
      <td>${esc(o.customer.name)}</td>
      <td>${esc(o.customer.area)}</td>
      <td>${money(o.codTotal)}</td>
      <td><span class="pill ${o.status.toLowerCase()}">${esc(o.status)}</span></td>
      <td class="muted">${fmtDate(o.date)}</td>
    </tr>`).join('') || `<tr><td colspan="6" class="empty-state">এখনো কোনো অর্ডার নেই</td></tr>`;
}
function statCard(label, val, sub, view) {
  const icons = {
    products: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
    categories: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  };
  return `<div class="stat-card">
    <div class="sc-top"><div class="sc-icon">${icons[view] || icons.orders}</div></div>
    <div class="sc-val">${val}</div>
    <div class="sc-label">${label} · ${sub}</div>
  </div>`;
}

document.getElementById('dashNewOrder').onclick = () => {
  const p = getProducts()[0];
  if (!p) return toast('প্রোডাক্ট তৈরি করুন প্রথমে', 'error');
  createOrder({
    id: nextOrderId(),
    items: [{ productId: p.id, name: p.name, price: p.price, size: (p.sizes[0] || 'M'), qty: 1, image: p.image }],
    customer: { name: 'ডেমো কাস্টমার', phone: '01334643732', address: 'ঢাকা', area: 'ঢাকার ভেতরে', note: '' },
    deliveryCharge: getDeliveryCharge('dhaka'),
    advanceTx: 'DEMO-12345',
    codTotal: p.price,
    total: p.price + getDeliveryCharge('dhaka'),
    status: 'Pending',
    date: new Date().toISOString(),
  });
  toast('ডেমো অর্ডার তৈরি হয়েছে ✓', 'success');
  renderDashboard();
};

/* ---------- Products ---------- */
const SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
let pmEditing = { id: '', name: '', category: '', price: '', stock: 10, sizes: ['M', 'L', 'XL'], images: [], mainIndex: 0, video: '', desc: '' };

function renderProductFilter() {
  const sel = document.getElementById('productCatFilter');
  sel.innerHTML = '<option value="">সব ক্যাটাগরি</option>' +
    getCategories().map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
}

function renderProductRows() {
  const q = document.getElementById('productSearch').value.trim().toLowerCase();
  const cat = document.getElementById('productCatFilter').value;
  let products = getProducts();
  if (q) products = products.filter(p => p.name.toLowerCase().includes(q));
  if (cat) products = products.filter(p => p.category === cat);

  const rows = document.getElementById('productRows');
  rows.innerHTML = products.map(p => {
    const imgs = p.images && p.images.length ? p.images : [p.image || ''];
    return `
    <tr>
      <td><img class="thumb" src="${esc(imgs[Math.min(p.mainIndex || 0, imgs.length - 1)] || imgs[0])}" alt="${esc(p.name)}"><div style="margin-top:8px;font-weight:600">${esc(p.name)}</div></td>
      <td>${esc(p.category)}</td>
      <td><b>${money(p.price)}</b></td>
      <td>${p.stock}</td>
      <td>${(p.sizes || []).map(s => `<span class="pill" style="background:var(--gold-soft);color:var(--gold-dark);margin-right:4px">${esc(s)}</span>`).join('')}</td>
      <td>${imgs.length} ছবি${p.video ? ' + 🎬' : ''}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-ghost btn-sm" data-edit="${p.id}">এডিট</button>
        <button class="btn btn-danger btn-sm" data-del="${p.id}">ডিলিট</button>
      </td>
    </tr>`;
  }).join('') || `<tr><td colspan="7" class="empty-state">খুঁজে পাওয়া গেলো না</td></tr>`;

  rows.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openProductModal(getProduct(b.getAttribute('data-edit'))));
  rows.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const p = getProduct(b.getAttribute('data-del'));
    if (confirm(`'${p.name}' ডিলিট করতে চান?`)) {
      deleteProduct(p.id);
      toast('প্রোডাক্ট ডিলিট হয়েছে ✓', 'success');
      renderProductRows();
    }
  });
}
document.getElementById('productSearch').addEventListener('input', renderProductRows);
document.getElementById('productCatFilter').addEventListener('change', renderProductRows);

document.getElementById('btnAddProduct').onclick = () => openProductModal(null);

function openProductModal(p) {
  pmEditing = p ? {
    id: p.id, name: p.name, category: p.category, price: p.price, stock: p.stock,
    sizes: [...(p.sizes || [])],
    images: (p.images && p.images.length) ? [...p.images] : [p.image || ''],
    mainIndex: p.mainIndex || 0, video: p.video || '', desc: p.desc || '',
  } : { id: '', name: '', category: '', price: '', stock: 10, sizes: ['M', 'L', 'XL'], images: [], mainIndex: 0, video: '', desc: '' };

  document.getElementById('pmId').value = pmEditing.id;
  document.getElementById('pmTitle').textContent = p ? 'প্রোডাক্ট এডিট' : 'নতুন প্রোডাক্ট';
  document.getElementById('pmName').value = pmEditing.name;
  document.getElementById('pmCategory').innerHTML = getCategories().map(c =>
    `<option ${pmEditing.category === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('') || '<option value="">ক্যাটাগরি যোগ করুন</option>';
  document.getElementById('pmPrice').value = pmEditing.price;
  document.getElementById('pmStock').value = pmEditing.stock;
  document.getElementById('pmDesc').value = pmEditing.desc;
  renderSizeChecks();
  renderMediaGrid();
  renderVideoPreview();
  document.getElementById('adminModal').classList.add('open');
}

/* ---- sizes ---- */
function renderSizeChecks() {
  document.getElementById('pmSizes').innerHTML = SIZE_PRESETS.map(s => `
    <label class="size-check ${pmEditing.sizes.includes(s) ? 'on' : ''}">
      <input type="checkbox" value="${s}" ${pmEditing.sizes.includes(s) ? 'checked' : ''}> ${s}
    </label>`).join('') + `
    <label class="size-check"><input type="checkbox" value="custom" data-custom> অন্য (নিজে দিন)</label>`;
  document.querySelectorAll('#pmSizes input').forEach(cb => {
    cb.onchange = () => {
      const val = cb.value;
      if (val === 'custom') {
        const name = prompt('অন্য সাইজের নাম দিন (যেমন: 32, 34, FREE):');
        if (name && name.trim()) {
          if (!pmEditing.sizes.includes(name.trim())) pmEditing.sizes.push(name.trim());
          cb.checked = false;
        }
      } else if (cb.checked) {
        if (!pmEditing.sizes.includes(val)) pmEditing.sizes.push(val);
      } else {
        pmEditing.sizes = pmEditing.sizes.filter(x => x !== val);
      }
      renderSizeChecks();
    };
  });
}

/* ---- multi-image manager ---- */
function renderMediaGrid() {
  const grid = document.getElementById('pmMedia');
  grid.innerHTML = '';
  if (!pmEditing.images.length) {
    grid.innerHTML = '<p class="muted" style="grid-column:1/-1">ছবি যোগ করুন — প্রোডাক্ট কার্ডে এই ছবি দেখা যাবে</p>';
  }
  pmEditing.images.forEach((src, i) => {
    const cell = document.createElement('div');
    cell.className = 'media-cell';
    cell.innerHTML = `
      <img src="${esc(src)}" alt="image ${i + 1}">
      ${i === pmEditing.mainIndex ? '<span class="mc-main">প্রধান</span>' : ''}
      <div class="mc-actions">
        <button data-main="${i}" title="প্রধান ছবি করুন"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg></button>
        <button data-remove="${i}" title="বাদ দিন"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>`;
    grid.appendChild(cell);
  });
  grid.querySelectorAll('[data-main]').forEach(b => b.onclick = () => {
    pmEditing.mainIndex = Number(b.getAttribute('data-main'));
    renderMediaGrid();
  });
  grid.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
    const i = Number(b.getAttribute('data-remove'));
    pmEditing.images.splice(i, 1);
    if (pmEditing.mainIndex >= pmEditing.images.length) pmEditing.mainIndex = Math.max(0, pmEditing.images.length - 1);
    renderMediaGrid();
  });
}
document.getElementById('pmImage').addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  files.forEach(file => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 1.8 * 1024 * 1024) { toast(`'${file.name}' ১.৮ MB-এর নিচে হতে হবে`, 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      pmEditing.images.push(reader.result);
      if (pmEditing.images.length === 1) pmEditing.mainIndex = 0;
      renderMediaGrid();
    };
    reader.readAsDataURL(file);
  });
});

/* ---- video ---- */
function renderVideoPreview() {
  const box = document.getElementById('pmVideoPreview');
  const removeBtn = document.getElementById('pmVideoRemove');
  if (pmEditing.video) {
    box.innerHTML = `<video src="${esc(pmEditing.video)}" controls muted></video>`;
    removeBtn.style.display = 'inline-block';
  } else {
    box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 5v14l11-7z"/></svg>';
    removeBtn.style.display = 'none';
  }
}
document.getElementById('pmVideoFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > MAX_VIDEO_SIZE) { toast('ভিডিওটি ৩.৫MB-এর নিচে হতে হবে (localStorage সীমা)', 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => { pmEditing.video = reader.result; document.getElementById('pmVideoUrl').value = ''; renderVideoPreview(); };
  reader.readAsDataURL(file);
});
document.getElementById('pmVideoUrl').addEventListener('input', (e) => {
  const url = e.target.value.trim();
  if (url) { pmEditing.video = url; renderVideoPreview(); }
});
document.getElementById('pmVideoRemove').onclick = () => { pmEditing.video = ''; document.getElementById('pmVideoUrl').value = ''; renderVideoPreview(); };

/* ---- save ---- */
document.getElementById('pmSave').onclick = () => {
  const name = document.getElementById('pmName').value.trim();
  const cat = document.getElementById('pmCategory').value;
  const price = parseFloat(document.getElementById('pmPrice').value);
  const stock = parseInt(document.getElementById('pmStock').value) || 0;
  if (!name) { toast('প্রোডাক্ট নাম দিন', 'error'); return; }
  if (!cat) { toast('ক্যাটাগরি নির্বাচন করুন', 'error'); return; }
  if (!price || price <= 0) { toast('প্রাইস দিন', 'error'); return; }
  if (!pmEditing.sizes.length) { toast('একটি সাইজ চিহ্ন দিন', 'error'); return; }
  if (!pmEditing.images.length) { toast('একটি ছবি যোগ করুন', 'error'); return; }

  pmEditing.name = name; pmEditing.category = cat; pmEditing.price = price; pmEditing.stock = stock;
  pmEditing.desc = document.getElementById('pmDesc').value.trim();
  if (!pmEditing.images.length) pmEditing.images = ['assets/images/tshirt-1.jpg'];
  if (pmEditing.mainIndex >= pmEditing.images.length) pmEditing.mainIndex = 0;

  saveProduct({
    id: pmEditing.id || ('p-' + Date.now()),
    name: pmEditing.name, category: pmEditing.category, price: pmEditing.price, stock: pmEditing.stock,
    images: pmEditing.images, mainIndex: pmEditing.mainIndex, video: pmEditing.video,
    sizes: pmEditing.sizes, desc: pmEditing.desc,
    created: pmEditing.id ? undefined : new Date().toISOString(),
  });
  document.getElementById('adminModal').classList.remove('open');
  toast(pmEditing.id ? 'প্রোডাক্ট এডিট হয়েছে ✓' : 'প্রোডাক্ট তৈরি হয়েছে ✓', 'success');
  renderProductRows();
};
document.getElementById('pmClose').onclick = () => document.getElementById('adminModal').classList.remove('open');
document.getElementById('pmCancel').onclick = () => document.getElementById('adminModal').classList.remove('open');
document.getElementById('adminModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('adminModal')) document.getElementById('adminModal').classList.remove('open');
});

/* ---------- Categories ---------- */
let catEditingId = null;
function renderCategories() {
  const rows = document.getElementById('catRows');
  rows.innerHTML = getCategories().map(c => {
    const count = getProducts().filter(p => p.category === c.name).length;
    return `<tr>
      <td><b>${esc(c.name)}</b></td>
      <td>${count}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-ghost btn-sm" data-cedit="${c.id}">এডিট</button>
        <button class="btn btn-danger btn-sm" data-cdel="${c.id}">ডিলিট</button>
      </td>
    </tr>`;
  }).join('') || `<tr><td colspan="3" class="empty-state">কোনো ক্যাটাগরি নেই</td></tr>`;

  rows.querySelectorAll('[data-cedit]').forEach(b => b.onclick = () => {
    catEditingId = b.getAttribute('data-cedit');
    document.getElementById('catTitle').textContent = 'ক্যাটাগরি এডিট';
    document.getElementById('catName').value = findCategoryName(catEditingId) || '';
    document.getElementById('catModal').classList.add('open');
  });
  rows.querySelectorAll('[data-cdel]').forEach(b => b.onclick = () => {
    const name = findCategoryName(b.getAttribute('data-cdel'));
    if (confirm(`'${name}' ক্যাটাগরি ডিলিট করতে চান? (এই ক্যাটাগরির প্রোডাক্ট গুলোও ডিলিট হবে)`)) {
      deleteCategory(b.getAttribute('data-cdel'));
      toast('ক্যাটাগরি ডিলিট হয়েছে ✓', 'success');
      renderCategories();
    }
  });
}
document.getElementById('btnAddCat').onclick = () => {
  catEditingId = null;
  document.getElementById('catTitle').textContent = 'নতুন ক্যাটাগরি';
  document.getElementById('catName').value = '';
  document.getElementById('catModal').classList.add('open');
};
document.getElementById('catSave').onclick = () => {
  const name = document.getElementById('catName').value.trim();
  if (!name) { toast('ক্যাটাগরির নাম দিন', 'error'); return; }
  if (catEditingId) {
    const list = getCategories();
    const c = list.find(x => x.id === catEditingId);
    if (c) {
      if (list.some(x => x.id !== catEditingId && x.name === name)) { toast('ক্যাটাগরি আগে থেকেই আছে', 'error'); return; }
      const oldName = c.name;
      c.name = name;
      saveCategories(list);
      const products = getProducts().map(p => (p.category === oldName) ? { ...p, category: name } : p);
      saveProducts(products);
      toast('ক্যাটাগরি এডিট হয়েছে ✓', 'success');
    }
  } else {
    if (!addCategory(name)) { toast('ক্যাটাগরি আগে থেকেই আছে', 'error'); return; }
    toast('ক্যাটাগরি তৈরি হয়েছে ✓', 'success');
  }
  document.getElementById('catModal').classList.remove('open');
  renderCategories();
};
document.getElementById('catClose').onclick = () => document.getElementById('catModal').classList.remove('open');
document.getElementById('catCancel').onclick = () => document.getElementById('catModal').classList.remove('open');
document.getElementById('catModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('catModal')) document.getElementById('catModal').classList.remove('open');
});

/* ---------- Orders ---------- */
function renderOrders() {
  const orders = getOrders();
  document.getElementById('orderStats').innerHTML = `
    ${statCard('সর্বমোট', orders.length, 'অর্ডার সংখ্যা', 'orders')}
    ${statCard('Pending', orders.filter(o => o.status === 'Pending').length, 'বাকি অর্ডার', 'orders')}
    ${statCard('Confirmed', orders.filter(o => o.status === 'Confirmed').length, 'কনফার্মড', 'orders')}
    ${statCard('Delivered', orders.filter(o => o.status === 'Delivered').length, 'বিতরিত', 'orders')}
  `;
  const rows = document.getElementById('orderRows');
  rows.innerHTML = orders.map(o => `
    <tr>
      <td><b>${esc(o.id)}</b></td>
      <td>${esc(o.customer.name)}${o.customer.note ? `<div class="muted" style="font-size:12px">📝 ${esc(o.customer.note)}</div>` : ''}</td>
      <td>${esc(o.customer.phone)}</td>
      <td class="truncate" title="${esc(o.customer.address)}">${esc(o.customer.address)}</td>
      <td>${esc(o.customer.area)}</td>
      <td><b>${money(o.deliveryCharge)}</b></td>
      <td class="truncate" title="${esc(o.advanceTx)}">${esc(o.advanceTx)}</td>
      <td><b>${money(o.codTotal)}</b></td>
      <td>
        <select class="status-select" data-status="${o.id}">
          <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="Confirmed" ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
          <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
        </select>
      </td>
      <td class="muted">${fmtDate(o.date)}</td>
    </tr>`).join('') || `<tr><td colspan="10" class="empty-state">এখনো কোনো অর্ডার নেই — স্টোরফ্রেন্ট থেকে অর্ডার করলে এখানে দেখা যাবে</td></tr>`;
  rows.querySelectorAll('[data-status]').forEach(sel => {
    sel.onchange = () => {
      updateOrderStatus(sel.getAttribute('data-status'), sel.value);
      toast('স্ট্যাটাস আপডেট হয়েছে ✓', 'success');
    };
  });
}

/* =========================================================
   DELIVERY CHARGE SETTINGS
   ========================================================= */
function renderSettings() {
  const s = getSettings();
  document.getElementById('setDhaka').value = s.deliveryDhaka;
  document.getElementById('setOutside').value = s.deliveryOutside;
  document.getElementById('setRules').value = s.rulesText;
  document.getElementById('settingsBanner').classList.remove('show');
}
document.getElementById('btnSaveSettings').onclick = () => {
  const dhaka = parseFloat(document.getElementById('setDhaka').value);
  const outside = parseFloat(document.getElementById('setOutside').value);
  if (isNaN(dhaka) || dhaka < 0 || isNaN(outside) || outside < 0) {
    toast('অবশ্য সঠিক টাকার  amount দিন', 'error'); return;
  }
  saveSettings({
    deliveryDhaka: dhaka,
    deliveryOutside: outside,
    rulesText: document.getElementById('setRules').value.trim() ||
      `ডেলিভারি চার্জের নিয়ম:\n- ঢাকার ভেতরে: ৳${dhaka}\n- ঢাকার বাইরে: ৳${outside}`,
  });
  document.getElementById('settingsBanner').classList.add('show');
  toast('ডেলিভারি সেটিংস সেভ হয়েছে ✓', 'success');
  setTimeout(() => document.getElementById('settingsBanner').classList.remove('show'), 4000);
};

/* =========================================================
   BRAND & LOGO AI GENERATOR (customizable)
   ========================================================= */
let logoStyle = 'minimal';
let logoAccent = '#b0894f';
let logoBrand = 'ZB FASHION';
let logoGenCount = 0;
const LOGO_STYLES = [
  { id: 'minimal',  name: 'মিনিমাল ওয়ার্মারক', desc: 'সরাসরি, ক্লিন ও প্রফেশনাল' },
  { id: 'monogram', name: 'মনোগ্রাম ব্যাড',     desc: 'ZB পিচ্ছিমার সহ শক্তিশালী লোগো' },
  { id: 'badge',    name: 'ক্রিস্টাল সিগিল',    desc: 'গোল সিগিল, ক্লাসিক আভিজাত্য' },
  { id: 'serif',    name: 'এলিগ্যান্ট সারিফ',   desc: 'প্রিমিয়াম সারিফ টাইপোগ্রাফি' },
  { id: 'modern',   name: 'মডার্ন জিয়োমেট্রিক', desc: 'আধুনিক জ্যামিতিক ফর্ম' },
];
const ACCENTS = ['#b0894f', '#c9a227', '#8f6d3d', '#1c1c1e', '#2e7d5b', '#c0392b', '#2c6bbf'];

function initLogoGen() {
  document.getElementById('styleGrid').innerHTML = LOGO_STYLES.map(s => `
    <label class="style-opt ${logoStyle === s.id ? 'on' : ''}">
      <input type="radio" name="logoStyle" value="${s.id}" ${logoStyle === s.id ? 'checked' : ''}>
      <div><div class="so-name">${s.name}</div><div class="so-desc">${s.desc}</div></div>
    </label>`).join('');
  document.querySelectorAll('#styleGrid input').forEach(r => {
    r.onchange = () => { logoStyle = r.value; renderLogoPreview(); };
  });
  document.getElementById('logoSwatches').innerHTML = ACCENTS.map(c =>
    `<div class="swatch ${c === logoAccent ? 'on' : ''} ${['#1c1c1e'].includes(c) ? 'light' : ''}" style="background:${c}" data-color="${c}" title="${c}"></div>`).join('');
  document.querySelectorAll('#logoSwatches .swatch').forEach(s => {
    s.onclick = () => { logoAccent = s.getAttribute('data-color'); initLogoGen(); };
  });
  const nameInput = document.getElementById('logoBrandName');
  nameInput.value = logoBrand;
  nameInput.oninput = () => { logoBrand = nameInput.value.trim() || 'ZB FASHION'; renderLogoPreview(); };
  renderLogoPreview();
}

function renderLogoPreview() {
  logoGenCount++;
  const svg = generateLogoSvg(logoStyle, logoBrand, logoAccent, logoGenCount);
  document.getElementById('logoPreview').innerHTML = svg;
  window.__lastLogoSvg = svg;
}

function generateLogoSvg(style, brand, g, seed) {
  const ink = '#141416';
  const variants = [g, '#c09a5e', '#a5803f', '#8f6d3d', '#c4a06a'];
  const col = variants[seed % variants.length] === g ? g : variants[seed % variants.length];
  const bn = esc(brand || 'ZB FASHION');

  if (style === 'minimal') {
    return `<svg viewBox="0 0 420 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="16" width="56" height="56" rx="14" fill="${ink}"/>
      <text x="30" y="49" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-weight="700" fill="${col}">ZB</text>
      <text x="70" y="50" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="700" letter-spacing="3" fill="${ink}">${bn}</text>
      <line x1="70" y1="58" x2="${70 + Math.max(bn.length * 13, 190)}" y2="58" stroke="${col}" stroke-width="2.5"/>
      <text x="70" y="80" font-family="Georgia, serif" font-size="12" letter-spacing="3" fill="${col}">STYLE · ELEGANCE · NEW ADDRESS</text>
    </svg>`;
  }
  if (style === 'monogram') {
    return `<svg viewBox="0 0 360 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="50" r="40" fill="${ink}"/>
      <circle cx="48" cy="50" r="33" fill="none" stroke="${col}" stroke-width="1.5" opacity="0.5"/>
      <path d="M30 64 L40 36 L48 52 L56 36 L66 64 M34 52 H62" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <text x="104" y="46" font-family="Georgia, serif" font-size="26" font-weight="700" letter-spacing="2" fill="${ink}">${bn}</text>
      <text x="104" y="68" font-family="Georgia, serif" font-size="12" letter-spacing="4" fill="${col}">EST. STYLE & SOPHISTICATION</text>
      <path d="M104 78 L280 78" stroke="${col}" stroke-width="2" stroke-dasharray="6 5"/>
    </svg>`;
  }
  if (style === 'badge') {
    return `<svg viewBox="0 0 380 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="44" fill="${col}"/>
      <circle cx="50" cy="50" r="44" fill="none" stroke="${ink}" stroke-width="2"/>
      <text x="50" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-weight="700" fill="${ink}">ZB</text>
      <path d="M104 60 a34 34 0 0 1 0 -68" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.35"/>
      <text x="104" y="44" font-family="Georgia, serif" font-size="24" font-weight="700" letter-spacing="2" fill="${ink}">${bn}</text>
      <text x="104" y="64" font-family="Georgia, serif" font-size="11" letter-spacing="3" fill="${col}">PREMIUM FASHION HOUSE</text>
    </svg>`;
  }
  if (style === 'serif') {
    return `<svg viewBox="0 0 460 110" xmlns="http://www.w3.org/2000/svg">
      <text x="230" y="52" text-anchor="middle" font-family="'Times New Roman', Georgia, serif" font-size="44" font-weight="700" letter-spacing="6" fill="${ink}">${bn}</text>
      <path d="M150 64 C 190 58, 270 58, 310 64" stroke="${col}" stroke-width="2.5" fill="none"/>
      <circle cx="230" cy="82" r="3.5" fill="${col}"/>
      <text x="230" y="98" text-anchor="middle" font-family="Georgia, serif" font-size="11" letter-spacing="5" fill="${col}">STYLE THAT SPEAKS YOUR VIBE</text>
    </svg>`;
  }
  // modern
  return `<svg viewBox="0 0 420 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 50 L50 16 L84 50 L50 84 Z" fill="${ink}"/>
    <path d="M30 50 L50 30 L70 50 L50 70 Z" fill="${col}"/>
    <rect x="94" y="22" width="2" height="56" rx="1" fill="${col}"/>
    <text x="110" y="50" font-family="'Helvetica Neue', Arial, sans-serif" font-size="28" font-weight="800" letter-spacing="1.5" fill="${ink}">${bn}</text>
    <text x="110" y="72" font-family="Arial, sans-serif" font-size="10.5" letter-spacing="4" fill="${col}">MODERN · MINIMAL · PREMIUM</text>
  </svg>`;
}

document.getElementById('btnGenerateLogo').onclick = renderLogoPreview;
document.getElementById('btnSetLogo').onclick = () => {
  if (!window.__lastLogoSvg) { toast('প্রথমে লোগো তৈরি করুন', 'error'); return; }
  setLogo(window.__lastLogoSvg);
  toast('হেডারে লোগো সেট হয়েছে ✓ — স্টোরফ্রেন্ট রিফ্রেশ করুন', 'success');
};
document.getElementById('btnDownloadLogo').onclick = () => {
  if (!window.__lastLogoSvg) { toast('প্রথমে লোগো তৈরি করুন', 'error'); return; }
  const blob = new Blob([window.__lastLogoSvg], { type: 'image/svg+xml' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'zb-fashion-logo.svg';
  a.click();
  toast('লোগো SVG ডাউনলোড হয়েছে ✓', 'success');
};
document.getElementById('btnResetLogo').onclick = () => {
  clearLogo();
  toast('ডিফল্ট লোগোতে ফিরিয়ে আনা হয়েছে ✓', 'success');
};
