/* =========================================================
   ZB FASHION — Storefront logic (v2)
   Search, category filter, product modal with multi-image
   gallery, zoom, optional video, size pills, delivery
   charge calculation, cart drawer and checkout.
   ========================================================= */
initStore();

/* ---------- Logo in header ---------- */
function renderHeaderLogo() {
  const area = document.getElementById('brandLogo');
  const custom = getLogo();
  if (custom) {
    area.innerHTML = custom;
    const svg = area.querySelector('svg');
    if (svg) svg.style.maxHeight = '40px';
  } else {
    area.innerHTML = defaultLogoSvg();
  }
}
function defaultLogoSvg() {
  return `
  <svg viewBox="0 0 320 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ZB FASHION">
    <rect x="2" y="10" width="44" height="44" rx="12" fill="#141416"/>
    <text x="24" y="39" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="700" fill="#b0894f">ZB</text>
    <text x="56" y="36" font-family="Georgia, 'Times New Roman', serif" font-size="24" font-weight="700" letter-spacing="2" fill="#141416">ZB FASHION</text>
    <line x1="56" y1="43" x2="196" y2="43" stroke="#b0894f" stroke-width="2.5"/>
  </svg>`;
}

/* ---------- Toast ---------- */
function toast(msg, type) {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}

/* ---------- Helpers ---------- */
function productImages(p) { return (p.images && p.images.length) ? p.images : [p.image || '']; }
function productMainImage(p) {
  const imgs = productImages(p);
  const i = Math.min(Math.max(p.mainIndex || 0, 0), imgs.length - 1);
  return imgs[i];
}

/* ---------- Category tabs ---------- */
let currentCategory = 'all';

function renderCategories() {
  const bar = document.getElementById('catBar');
  bar.innerHTML = '';
  bar.appendChild(mkChip('সব প্রোডাক্ট', 'all', currentCategory === 'all'));
  getCategories().forEach(c => bar.appendChild(mkChip(c.name, c.name, currentCategory === c.name)));
}
function mkChip(label, value, active) {
  const b = document.createElement('button');
  b.className = 'cat-chip' + (active ? ' active' : '');
  b.textContent = label;
  b.onclick = () => { currentCategory = value; renderCategories(); renderProducts(); };
  return b;
}

/* ---------- Search ---------- */
function getSearchQuery() { return document.getElementById('searchInput').value.trim().toLowerCase(); }
document.getElementById('searchInput').addEventListener('input', () => {
  document.getElementById('searchClear').classList.toggle('show', !!getSearchQuery());
  renderProducts();
});
document.getElementById('searchClear').onclick = () => {
  document.getElementById('searchInput').value = '';
  document.getElementById('searchClear').classList.remove('show');
  renderProducts();
};

/* ---------- Product grid ---------- */
function renderProducts() {
  const grid = document.getElementById('productGrid');
  const empty = document.getElementById('emptyState');
  const q = getSearchQuery();
  let products = getProducts();
  if (currentCategory !== 'all') products = products.filter(p => p.category === currentCategory);
  if (q) products = products.filter(p =>
    p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));

  document.getElementById('productCount').textContent = products.length + ' টি প্রোডাক্ট';
  grid.innerHTML = '';
  if (!products.length) { empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  products.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'card anim-up';
    card.style.animationDelay = Math.min(i * 0.05, 0.4) + 's';
    const hasVideo = !!p.video;
    card.innerHTML = `
      <div class="card-img">
        ${p.stock > 0 ? '<span class="card-badge">নতুন</span>' : ''}
        ${hasVideo ? '<span class="video-badge"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>ভিডিও</span>' : ''}
        <img src="${esc(productMainImage(p))}" alt="${esc(p.name)}" loading="lazy">
      </div>
      <div class="card-body">
        <div class="card-cat">${esc(p.category)}</div>
        <div class="card-name">${esc(p.name)}</div>
        <div class="card-price">${money(p.price)}${p.stock > 0 ? '' : ' <span class="muted" style="font-size:12px;font-weight:500">(কোনো নেই)</span>'}</div>
        <div class="size-row">
          <label>সাইজ</label>
          <select class="size-select" data-pid="${p.id}">
            ${(p.sizes || []).map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="card-actions">
          <button class="btn btn-outline btn-sm" data-add="${p.id}">কার্টে যোগ</button>
          <button class="btn btn-gold btn-sm" data-buy="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>সরাসরি অর্ডার</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });

  grid.querySelectorAll('[data-add]').forEach(btn => {
    btn.onclick = () => {
      const pid = btn.getAttribute('data-add');
      const sel = grid.querySelector(`select[data-pid="${pid}"]`);
      if (!sel.value) { toast('সাইজ নির্বাচন করুন', 'error'); return; }
      const p = getProduct(pid);
      if (!p || p.stock <= 0) { toast('প্রোডাক্ট স্টকে নেই', 'error'); return; }
      addToCart(pid, sel.value, 1);
      toast('কার্টে যোগ হয়েছে ✓', 'success');
      updateCartUI();
    };
  });
  grid.querySelectorAll('[data-buy]').forEach(btn => {
    btn.onclick = () => openProductModal(getProduct(btn.getAttribute('data-buy')));
  });
  grid.querySelectorAll('.card-img').forEach(el => {
    el.style.cursor = 'pointer';
    el.onclick = () => {
      const card = el.closest('.card');
      openProductModal(getProduct(card.querySelector('[data-buy]').getAttribute('data-buy')));
    };
  });
}

/* ---------- Rich description renderer ---------- */
function renderRichDesc(desc) {
  if (!desc) return '';
  const lines = desc.split('\n');
  let html = '';
  let listOpen = false;
  const closeList = () => { if (listOpen) { html += '</ul>'; listOpen = false; } };
  lines.forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    if (/^[-•]\s*/.test(line)) {
      if (!listOpen) { html += '<ul class="rd-ul">'; listOpen = true; }
      html += '<li>' + esc(line.replace(/^[-•]\s*/, '')) + '</li>';
    } else {
      closeList();
      html += '<p class="rd-p">' + esc(line) + '</p>';
    }
  });
  closeList();
  return html;
}

/* ---------- Delivery info ---------- */
function renderDeliveryInfo() {
  const s = getSettings();
  const dhaka = money(s.deliveryDhaka), outside = money(s.deliveryOutside);
  document.getElementById('diDhaka').textContent = dhaka;
  document.getElementById('diOutside').textContent = outside;
  document.getElementById('areaDhakaFee').textContent = 'ডেলিভারি চার্জ ' + dhaka;
  document.getElementById('areaOutsideFee').textContent = 'ডেলিভারি চার্জ ' + outside;
  document.getElementById('diRules').textContent = s.rulesText || '';
}

/* ---------- Product modal (gallery + video + zoom) ---------- */
let modalState = { pid: null, size: null, qty: 1, imgIndex: 0, media: 'image' };

function openProductModal(p) {
  if (!p) return;
  const imgs = productImages(p);
  modalState = { pid: p.id, size: (p.sizes && p.sizes[0]) || null, qty: 1, imgIndex: Math.min(p.mainIndex || 0, imgs.length - 1), media: 'image' };
  const s = getSettings();

  const inner = document.getElementById('modalInner');
  inner.innerHTML = `
    <button class="modal-close" id="modalClose" aria-label="বন্ধ করুন">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
    <div class="product-modal">
      <div class="pm-left">
        <div class="gallery">
          <div class="stage" id="pmStage">
            <img id="pmMainImg" src="${esc(imgs[modalState.imgIndex])}" alt="${esc(p.name)}">
            ${p.video ? `
              <div class="video-badge" id="pmVideoBadge"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>ভিডিও দেখুন</div>
              <video class="stage-video" id="pmVideo" src="${esc(p.video)}" controls preload="none"></video>` : ''}
          </div>
          ${imgs.length > 1 ? `
          <div class="thumbs" id="pmThumbs">
            ${imgs.map((src, i) => `
              <div class="thumb-item ${i === modalState.imgIndex ? 'active' : ''}" data-i="${i}">
                <img src="${esc(src)}" alt="thumb ${i + 1}">
              </div>`).join('')}
          </div>` : '<div></div>'}
        </div>
      </div>
      <div class="pm-body">
        <div class="card-cat">${esc(p.category)}</div>
        <h3>${esc(p.name)}</h3>
        <div class="card-price" style="font-size:26px">${money(p.price)}</div>

        <div class="size-row">
          <label>সাইজ নির্বাচন</label>
          <div class="size-pills" id="pmSizes">
            ${(p.sizes || []).map(sz => `<button class="size-pill ${modalState.size === sz ? 'active' : ''}" data-size="${esc(sz)}">${esc(sz)}</button>`).join('')}
            <button class="size-pill custom" id="pmCustomSize">অন্য</button>
          </div>
        </div>

        <div class="qty-row">
          <label style="font-size:13.5px;font-weight:600">পরিমাণ</label>
          <div class="qty-control">
            <button id="qtyMinus">−</button><span id="qtyVal">1</span><button id="qtyPlus">+</button>
          </div>
          <span class="muted" id="modalStock">স্টক: ${p.stock}</span>
        </div>

        ${p.video ? '<p class="muted" style="font-size:13px">🎬 এই প্রোডাক্টে ভিডিও আছে — ছবির উপরে ▶ বাটনে ক্লিক করে দেখুন।</p>' : ''}

        <div class="delivery-info">
          <div class="di-title">🚚 ডেলিভারি চার্জ</div>
          <div class="di-row"><span>ঢাকার ভেতরে</span><b>${money(s.deliveryDhaka)}</b></div>
          <div class="di-row"><span>ঢাকার বাইরে</span><b>${money(s.deliveryOutside)}</b></div>
          <div class="di-rules" style="margin-top:8px;padding-top:8px;border-top:1px dashed #e8dcc9">মোট = প্রোডাক্ট মূল্য + ডেলিভারি চার্জ (অর্ডারে স্বয়ংক্রিয়ভাবে যুক্ত হবে)</div>
        </div>

        <div style="display:flex;gap:10px;margin-top:auto" >
          <button class="btn btn-outline" style="flex:1" id="modalAddCart">কার্টে যোগ</button>
          <button class="btn btn-gold" style="flex:1" id="modalBuyNow">সরাসরি অর্ডার করুন</button>
        </div>
      </div>
    </div>
    ${p.desc ? `
    <div style="padding:0 26px 26px">
      <div class="rich-desc" id="pmDescBox">${renderRichDesc(p.desc)}</div>
    </div>` : ''}`;
  document.getElementById('productModal').classList.add('open');

  /* ---- gallery interactions ---- */
  const stage = document.getElementById('pmStage');
  const mainImg = document.getElementById('pmMainImg');
  const showImage = (i) => {
    modalState.imgIndex = i;
    modalState.media = 'image';
    mainImg.src = imgs[i];
    mainImg.style.display = 'block';
    const video = document.getElementById('pmVideo');
    if (video) video.style.display = 'none';
    const badge = document.getElementById('pmVideoBadge');
    if (badge) badge.style.display = 'flex';
    document.querySelectorAll('#pmThumbs .thumb-item').forEach(t =>
      t.classList.toggle('active', Number(t.getAttribute('data-i')) === i));
  };
  document.querySelectorAll('#pmThumbs .thumb-item').forEach(t =>
    t.onclick = () => showImage(Number(t.getAttribute('data-i'))));

  if (p.video) {
    const video = document.getElementById('pmVideo');
    const badge = document.getElementById('pmVideoBadge');
    stage.style.cursor = 'default';
    const playVideo = () => {
      modalState.media = 'video';
      mainImg.style.display = 'none';
      badge.style.display = 'none';
      video.style.display = 'block';
      video.load();
      try { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (err) { /* jsdom/no-support guard */ }
    };
    badge.onclick = playVideo;
    video.addEventListener('click', playVideo);
    const backBtn = document.createElement('button');
    backBtn.className = 'stage-back';
    backBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>';
    backBtn.style.display = 'none';
    backBtn.onclick = () => showImage(modalState.imgIndex);
    stage.appendChild(backBtn);
    video.addEventListener('play', () => backBtn.style.display = 'grid');
  }

  /* ---- zoom ---- */
  stage.onclick = (e) => {
    if (modalState.media === 'video') return;
    if (e.target.closest('.stage-back')) return;
    openZoom(imgs[modalState.imgIndex]);
  };

  /* ---- sizes ---- */
  const setSize = (sz) => {
    modalState.size = sz;
    document.querySelectorAll('#pmSizes .size-pill[data-size]').forEach(b =>
      b.classList.toggle('active', b.getAttribute('data-size') === sz));
  };
  document.querySelectorAll('#pmSizes [data-size]').forEach(b => b.onclick = () => setSize(b.getAttribute('data-size')));
  document.getElementById('pmCustomSize').onclick = () => {
    const name = prompt('অন্য সাইজের নাম দিন (যেমন: 32, 34, FREE):');
    if (name && name.trim()) setSize(name.trim());
  };

  /* ---- qty ---- */
  const qtyVal = () => document.getElementById('qtyVal');
  document.getElementById('qtyMinus').onclick = () => { if (modalState.qty > 1) { modalState.qty--; qtyVal().textContent = modalState.qty; } };
  document.getElementById('qtyPlus').onclick = () => {
    if (modalState.qty < p.stock) { modalState.qty++; qtyVal().textContent = modalState.qty; }
  };

  /* ---- actions ---- */
  document.getElementById('modalClose').onclick = closeProductModal;
  const submit = (direct) => {
    if (!modalState.size) { toast('সাইজ নির্বাচন করুন', 'error'); return; }
    if (p.stock <= 0) { toast('প্রোডাক্ট স্টকে নেই', 'error'); return; }
    if (modalState.qty > p.stock) { toast('স্টকের সীমা অতিক্রম হয়েছে', 'error'); return; }
    if (direct) {
      pendingDirectOrder = { key: modalState.pid + '|' + modalState.size, productId: modalState.pid, size: modalState.size, qty: modalState.qty };
    } else {
      addToCart(modalState.pid, modalState.size, modalState.qty);
      toast('কার্টে যোগ হয়েছে ✓', 'success');
      updateCartUI();
    }
    closeProductModal();
    if (direct) showCheckout();
  };
  document.getElementById('modalAddCart').onclick = () => submit(false);
  document.getElementById('modalBuyNow').onclick = () => submit(true);
}
function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
  const v = document.getElementById('pmVideo');
  if (v) { v.pause(); v.removeAttribute('src'); }
}
document.getElementById('productModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('productModal')) closeProductModal();
});

/* ---------- Zoom overlay ---------- */
let zoomed = false;
function openZoom(src) {
  const ov = document.getElementById('zoomOverlay');
  document.getElementById('zoomImg').src = src;
  ov.classList.add('open');
  zoomed = false;
  ov.classList.remove('zoomed');
}
document.getElementById('zoomOverlay').addEventListener('click', (e) => {
  const ov = document.getElementById('zoomOverlay');
  if (e.target === document.getElementById('zoomImg')) {
    // click on image toggles zoom
    zoomed = !zoomed;
    ov.classList.toggle('zoomed', zoomed);
  } else if (!zoomed) {
    // click on background closes
    ov.classList.remove('open');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.getElementById('zoomOverlay').classList.remove('open', 'zoomed');
    closeProductModal();
  }
});

/* ---------- Cart ---------- */
let pendingDirectOrder = null;

function cartLines() {
  return pendingDirectOrder ? [pendingDirectOrder] : getCart();
}
function cartSubtotal() {
  return cartLines().reduce((sum, l) => {
    const p = getProduct(l.productId);
    return sum + (p ? p.price * l.qty : 0);
  }, 0);
}

function updateCartUI() {
  const cart = getCart();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const badge = document.getElementById('cartCount');
  badge.textContent = count;
  badge.style.display = count > 0 ? 'grid' : 'none';

  const body = document.getElementById('cartItems');
  const foot = document.getElementById('cartFoot');
  body.innerHTML = '';
  const lines = cartLines();

  if (!lines.length) {
    foot.style.display = 'none';
    body.innerHTML = `<div class="empty-state" style="padding:40px 10px"><p>কার্ট এখনো শূন্য।<br>প্রোডাক্ট যোগ করুন!</p></div>`;
    return;
  }
  foot.style.display = 'block';
  lines.forEach((l, i) => {
    const p = getProduct(l.productId);
    if (!p) return;
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${esc(productMainImage(p))}" alt="${esc(p.name)}">
      <div class="ci-info">
        <div class="ci-top">
          <div class="ci-name">${esc(p.name)}</div>
          <div style="font-weight:700">${money(p.price * l.qty)}</div>
        </div>
        <div class="ci-meta">সাইজ: ${esc(l.size)} · একক মূল্য ${money(p.price)}</div>
        <div class="ci-qty">
          <div class="qty-control">
            <button data-ci-minus>−</button><span>${l.qty}</span><button data-ci-plus>+</button>
          </div>
          <button class="ci-remove" data-ci-remove>আনুমানিক করুন</button>
        </div>
      </div>`;
    body.appendChild(row);
  });

  const sub = cartSubtotal();
  const s = getSettings();
  document.getElementById('cartSubtotal').textContent = money(sub);
  document.getElementById('cartTotal').textContent = money(sub + s.deliveryDhaka);
  document.getElementById('cartDeliveryNote').textContent = `৳${s.deliveryDhaka} (ঢাকার ভেতরে) / ৳${s.deliveryOutside} (বাইরে)`;

  body.querySelectorAll('[data-ci-plus]').forEach((b, i) => b.onclick = () => {
    const line = lines[i];
    updateCartQty(line.key, line.qty + 1);
    if (pendingDirectOrder) pendingDirectOrder.qty += 1;
    updateCartUI();
  });
  body.querySelectorAll('[data-ci-minus]').forEach((b, i) => b.onclick = () => {
    const line = lines[i];
    if (line.qty > 1) {
      updateCartQty(line.key, line.qty - 1);
      if (pendingDirectOrder) pendingDirectOrder.qty -= 1;
    } else {
      if (pendingDirectOrder) pendingDirectOrder = null; else removeFromCart(line.key);
    }
    updateCartUI();
  });
  body.querySelectorAll('[data-ci-remove]').forEach((b, i) => b.onclick = () => {
    const line = lines[i];
    if (pendingDirectOrder) pendingDirectOrder = null; else removeFromCart(line.key);
    updateCartUI();
  });
}

function openCart() { updateCartUI(); document.getElementById('cartDrawer').classList.add('open'); document.getElementById('cartBackdrop').classList.add('open'); }
function closeCart() { document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('cartBackdrop').classList.remove('open'); }
document.getElementById('btnCart').onclick = openCart;
document.getElementById('btnCloseCart').onclick = closeCart;
document.getElementById('cartBackdrop').onclick = closeCart;
document.getElementById('btnCheckout').onclick = () => { closeCart(); showCheckout(); };

/* ---------- Checkout ---------- */
let checkoutArea = 'dhaka';

document.querySelectorAll('#areaRow .radio-card').forEach(card => {
  card.onclick = () => {
    document.querySelectorAll('#areaRow .radio-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    checkoutArea = card.getAttribute('data-area');
    updateCheckoutSummary();
  };
});

function updateCheckoutSummary() {
  const sub = cartSubtotal();
  const dc = getDeliveryCharge(checkoutArea);
  document.getElementById('ckSubtotal').textContent = money(sub);
  document.getElementById('ckDelivery').textContent = money(dc);
  document.getElementById('ckTotal').textContent = money(sub + dc);
  document.getElementById('ckCod').textContent = money(sub);
  document.getElementById('advanceLabel').textContent = money(dc);

  document.getElementById('checkoutItems').innerHTML = cartLines().map(l => {
    const p = getProduct(l.productId);
    return `<div class="cart-item"><img src="${esc(productMainImage(p))}" alt="${esc(p.name)}">
      <div class="ci-info"><div class="ci-top"><div class="ci-name">${esc(p.name)}</div><div style="font-weight:700">${money(p.price * l.qty)}</div></div>
      <div class="ci-meta">সাইজ: ${esc(l.size)} × ${l.qty}</div></div></div>`;
  }).join('');
}

function showCheckout() {
  if (!cartLines().length) { toast('কার্টে কোনো প্রোডাক্ট নেই', 'error'); return; }
  renderDeliveryInfo();
  document.querySelectorAll('#home, #products, #about').forEach(s => s.style.display = 'none');
  document.getElementById('contact').style.display = 'none';
  document.getElementById('btnSupportFab').style.display = 'none';
  document.getElementById('checkoutSec').style.display = 'block';
  updateCheckoutSummary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function showHome() {
  document.querySelectorAll('#home, #products, #about').forEach(s => s.style.display = '');
  document.getElementById('contact').style.display = '';
  document.getElementById('btnSupportFab').style.display = '';
  document.getElementById('checkoutSec').style.display = 'none';
  document.getElementById('confirmSec').style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateField(id) {
  const f = document.getElementById(id);
  const input = f.querySelector('input, textarea, select');
  let ok = !!input.value.trim();
  if (id === 'f-phone') ok = /^01\d{9}$/.test(input.value.trim());
  f.classList.toggle('invalid', !ok);
  return ok;
}
document.querySelectorAll('#checkoutSec input, #checkoutSec textarea').forEach(el => {
  el.addEventListener('input', () => {
    const f = el.closest('.field');
    if (f) f.classList.remove('invalid');
  });
});

document.getElementById('btnPlaceOrder').onclick = () => {
  const ok = validateField('f-name') && validateField('f-phone') && validateField('f-address') && validateField('f-tx');
  if (!document.querySelector('#areaRow input:checked')) {
    document.getElementById('f-area').classList.add('invalid');
  } else {
    document.getElementById('f-area').classList.remove('invalid');
  }
  if (!ok) { toast('প্রয়োজনীয় তথ্য দিন', 'error'); return; }

  const lines = cartLines().map(l => {
    const p = getProduct(l.productId);
    return { productId: l.productId, name: p.name, price: p.price, size: l.size, qty: l.qty, image: productMainImage(p) };
  });
  const dc = getDeliveryCharge(checkoutArea);
  const s = getSettings();
  const order = {
    id: nextOrderId(),
    items: lines,
    customer: {
      name: document.getElementById('cName').value.trim(),
      phone: document.getElementById('cPhone').value.trim(),
      address: document.getElementById('cAddress').value.trim(),
      area: checkoutArea === 'dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে',
      note: document.getElementById('cNote').value.trim(),
    },
    deliveryCharge: dc,
    advanceTx: document.getElementById('cTx').value.trim(),
    codTotal: lines.reduce((s, i) => s + i.price * i.qty, 0),
    total: lines.reduce((s, i) => s + i.price * i.qty, 0) + dc,
    status: 'Pending',
    date: new Date().toISOString(),
  };
  createOrder(order);
  clearCart();
  pendingDirectOrder = null;

  document.getElementById('checkoutSec').style.display = 'none';
  document.getElementById('confOrderId').textContent = order.id;
  document.getElementById('confirmSec').style.display = 'block';
  updateCartUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  toast('অর্ডার কনফার্ম হয়েছে ✓', 'success');
};

document.getElementById('btnBackShop').onclick = () => {
  if (pendingDirectOrder) { pendingDirectOrder = null; clearCart(); }
  updateCartUI();
  showHome();
};
document.getElementById('btnContinueShop').onclick = () => { updateCartUI(); showHome(); };

/* ---------- Support ---------- */
document.getElementById('btnSupportFab').onclick = () => {
  document.getElementById('supportPanel').classList.toggle('open');
};
document.getElementById('footerSupport').onclick = (e) => {
  e.preventDefault();
  document.getElementById('supportPanel').classList.add('open');
  document.getElementById('btnSupportFab').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
document.getElementById('btnSupport').onclick = () => {
  document.getElementById('supportPanel').classList.toggle('open');
};

/* ---------- Header shadow on scroll ---------- */
window.addEventListener('scroll', () => {
  document.getElementById('siteHeader').classList.toggle('scrolled', window.scrollY > 8);
});

/* ---------- Init ---------- */
renderHeaderLogo();
renderCategories();
renderProducts();
renderDeliveryInfo();
updateCartUI();
document.getElementById('year').textContent = new Date().getFullYear();
