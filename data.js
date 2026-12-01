/* =========================================================
   ZB FASHION — Shared Data Layer
   Products (multi-image, optional video, rich description),
   categories, cart, orders, settings (delivery charge),
   and header logo are persisted in localStorage.
   ========================================================= */

const STORE_KEYS = {
  categories: 'zb_categories',
  products: 'zb_products',
  cart: 'zb_cart',
  orders: 'zb_orders',
  logo: 'zb_header_logo',
  settings: 'zb_settings',
};

const PAYMENT_NUMBER = '01334643732';
const SUPPORT = {
  phone: '01334643732',
  waLink: 'https://wa.me/8801334643732',
  tgLink: 'https://t.me/BDT588',
  tgHandle: '@BDT588',
  email: 'asjoy22369@gmail.com',
};

const BRAND = {
  name: 'ZB FASHION',
  sloganBn: 'স্টাইল ও আভিজাত্যের নতুন ঠিকানা',
  sloganEn: 'Style That Speaks Your Vibe',
  address: 'ঢাকা, টাঙ্গাইল',
  email: 'asjoy22369@gmail.com',
};

/* ---------- Default settings (editable from admin) ---------- */
const DEFAULT_SETTINGS = {
  deliveryDhaka: 100,
  deliveryOutside: 150,
  rulesText:
    'ডেলিভারি চার্জের নিয়ম:\n' +
    '- ঢাকার ভেতরে: ৳100 (বিকাশ/নগদ অগ্রিম পরিশোধ, বাকি মূল্য COD)\n' +
    '- ঢাকার বাইরে: ৳150 (বিকাশ/নগদ অগ্রিম পরিশোধ, বাকি মূল্য COD)\n' +
    '- ডেলিভারি চার্জ অর্ডার মোটে স্বয়ংক্রিয়ভাবে যুক্ত হয়।\n' +
    '- অগ্রিম ডেলিভারি চার্জ পরিশোধ: 01334643732 (BKash/Nagad)',
};

/* ---------- Default seed data ---------- */
const SEED_CATEGORIES = ['পার্স ব্যাগ', 'মানি ব্যাগ', 'শীতের জ্যাকেট', 'হুডি', 'ডেনিম', 'টি-শার্ট'];

const SEED_PRODUCTS = [
  {
    name: 'এলিগ্যান্ট লেদার পার্স ব্যাগ', category: 'পার্স ব্যাগ', price: 1850, stock: 20,
    image: 'assets/images/pars-bag-1.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    desc: 'উচ্চমানের কৃত্রিম লেদারের তৈরি এলিগ্যান্ট পার্স ব্যাগ — প্রতিষ্ঠান, দৈনন্দিন ব্যবহার ও বিশেষ অনুষ্ঠানের জন্য আদর্শ পছন্দ।\n- ফেব্রিক: প্রিমিয়াম কৃত্রিম লেদার, স্নিগ্ধ ফিনিশিং\n- সাইজ গাইড: পুরুষ ও মহিলা উভয়ের জন্য স্বাধীন সাইজ বিকল্প\n- ভিতরের বিন্যাস: মূল কামরা, জিপ পকেট ও কার্ড স্লট\n- টেকসই হাতল ও স্বাধীন ব্যান্ড সেট',
  },
  {
    name: 'মিনিমালিস্টিক ক্রসবোডি পার্স', category: 'পার্স ব্যাগ', price: 1650, stock: 15,
    image: 'assets/images/pars-bag-2.jpg',
    sizes: ['S', 'M', 'L'],
    desc: 'হালকা, টেকসই এবং স্টাইলিশ ক্রসবোডি পার্স ব্যাগ। মিনিমালিস্টিক ডিজাইনে প্রিমিয়াম ফিনিশিং।\n- ফেব্রিক: সিন্থেটিক লেদার, ম্যাট ফিনিশিং\n- সাইজ গাইড: দৈনন্দিন ব্যবহারের জন্য আদর্শ সাইজ সেট\n- কার্ড স্লট সহ সুব্যবস্থিত ভিতরের বিন্যাস\n- সর্বোচ্চ বহনসক্ষমতা: দিনকালীন আবশ্যকীয় দ্রুত',
  },
  {
    name: 'প্রিমিয়াম লেদার মানি ব্যাগ', category: 'মানি ব্যাগ', price: 1250, stock: 30,
    image: 'assets/images/wallet-1.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    desc: 'কার্ড, নোট ও আবশ্যকীয় ব্যাগের জন্য সুব্যবস্থিত প্রিমিয়াম লেদার মানি ব্যাগ।\n- ফেব্রিক: ফিল্ম-ধারণ কৃত্রিম লেদার\n- সাইজ গাইড: পকেটে সহজে ধরা যায় এমন স্বাধীন সাইজ\n- ৮টি কার্ড স্লট + নোট কামরা + জিপ পকেট\n- দীর্ঘস্থায়ী ফিনিশিং, উষ্ণতা ও আর্দ্রতা সহ্য',
  },
  {
    name: 'ক্লাসিক উইন্টার জ্যাকেট', category: 'শীতের জ্যাকেট', price: 2450, stock: 12,
    image: 'assets/images/jacket-1.jpg',
    sizes: ['M', 'L', 'XL', 'XXL'],
    desc: 'শীতের দিনের জন্য আরামদায়ক ও স্টাইলিশ ক্লাসিক উইন্টার জ্যাকেট।\n- ফেব্রিক: উচ্চমানের তারকা উইন্টার ফেব্রিক, শীত থেকে সুরক্ষা\n- সাইজ গাইড: স্বাধীন M–XXL সাইজ বিকল্প, আরামদায়ক ফিট\n- ডিটেইল: হুড, জিপ সিস্টেম, রিসোর্স পকেট\n- প্রিমিয়াম সিলুয়েট, দিনকালীন ও বাইরের পোশাকের জন্য উপযুক্ত',
  },
  {
    name: 'ওভারসাইজড ব্ল্যাক হুডি', category: 'হুডি', price: 1550, stock: 25,
    image: 'assets/images/hoodie-1.jpg',
    sizes: ['M', 'L', 'XL', 'XXL'],
    desc: 'সফট কটন ফেব্রিকের ওভারসাইজড ব্ল্যাক হুডি — ক্যাজুয়াল ও স্নোগি লুকের জন্য সর্বোত্তম।\n- ফেব্রিক: ব্রেথেবল কটন-মিশ্রণ, আরামদায়ক অনুভূত\n- সাইজ গাইড: ওভারসাইজড ফিট, স্বাধীন সাইজ বিকল্প\n- ডিটেইল: হুড, ফ্লি পকেট, রিব কাফ সিস্টেম\n- ব্যবহার: ক্যাজুয়াল ওয়ার্ডরোব, বাইরে যাওয়ার জন্য আদর্শ',
  },
  {
    name: 'স্ট্রেট-কাট ডেনিম জিন্স', category: 'ডেনিম', price: 1950, stock: 18,
    image: 'assets/images/denim-1.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    desc: 'টেকসই ডেনিমের তৈরি স্ট্রেট-কাট জিন্স — আরামদায়ক ফিট ও সময়সাশ্রয়ী ডিজাইন।\n- ফেব্রিক: ভারী ডেনিম, দীর্ঘস্থায়ী\n- সাইজ গাইড: S–XL স্বাধীন সাইজ বিকল্প\n- ডিটেইল: স্ট্রেট-কাট, প্যাচ পকেট, ক্লাসিক স্টিচ\n- ব্যবহার: দৈনন্দিন ক্যাজুয়াল, টেইলর করা যায়',
  },
  {
    name: 'প্রিমিয়াম ব্ল্যাক কটন টি-শার্ট', category: 'টি-শার্ট', price: 850, stock: 40,
    image: 'assets/images/tshirt-1.jpg',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    desc: 'ব্রেথেবল প্রিমিয়াম কটনের ব্ল্যাক টি-শার্ট — প্রতিদিনের ওয়ার্ডরোবের প্রিয় পছন্দ।\n- ফেব্রিক: ১০০% প্রিমিয়াম কটন, ব্রেথেবল\n- সাইজ গাইড: XS–XXL পূর্ণ সাইজ সেট\n- ডিটেইল: ম্যাট ফিনিশিং, টেকসই কলার\n- ব্যবহার: দৈনন্দিন, ব্যাক টপ, ক্যাজুয়াল ও ব্যবহারিক',
  },
];

/* ---------- Persistence helpers ---------- */
function _read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}
function _write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------- Migration: normalize legacy product shape ---------- */
function normalizeProduct(p) {
  const out = {
    id: p.id || 'p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    name: p.name || 'প্রোডাক্ট',
    category: p.category || '',
    price: Number(p.price) || 0,
    stock: Number(p.stock) || 0,
    image: p.image || '',
    images: Array.isArray(p.images) && p.images.length ? p.images.slice() : [p.image || ''],
    mainIndex: typeof p.mainIndex === 'number' ? p.mainIndex : 0,
    video: p.video || '',
    sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes.slice() : ['M', 'L', 'XL'],
    desc: p.desc || '',
    created: p.created || new Date().toISOString(),
  };
  return out;
}

function initStore() {
  if (!localStorage.getItem(STORE_KEYS.categories)) {
    _write(STORE_KEYS.categories, SEED_CATEGORIES.map((name, i) => ({ id: 'cat-' + i, name })));
  }
  if (!localStorage.getItem(STORE_KEYS.products)) {
    _write(STORE_KEYS.products, SEED_PRODUCTS.map(p => normalizeProduct(p)));
  }
  if (!localStorage.getItem(STORE_KEYS.cart)) _write(STORE_KEYS.cart, []);
  if (!localStorage.getItem(STORE_KEYS.orders)) _write(STORE_KEYS.orders, []);
  if (!localStorage.getItem(STORE_KEYS.settings)) _write(STORE_KEYS.settings, DEFAULT_SETTINGS);
  if (!localStorage.getItem(STORE_KEYS.logo)) localStorage.removeItem(STORE_KEYS.logo);

  // migrate legacy stored products (single image string → images[])
  const products = _read(STORE_KEYS.products, null);
  if (products && products.some(p => !Array.isArray(p.images))) {
    _write(STORE_KEYS.products, products.map(normalizeProduct));
  }
}

/* ---------- Settings (delivery charge etc.) ---------- */
function getSettings() {
  const s = _read(STORE_KEYS.settings, null);
  return Object.assign({}, DEFAULT_SETTINGS, s || {});
}
function saveSettings(s) { _write(STORE_KEYS.settings, s); }
function getDeliveryCharge(area) {
  const s = getSettings();
  return area === 'outside' ? s.deliveryOutside : s.deliveryDhaka;
}

/* ---------- Categories ---------- */
function getCategories() { return _read(STORE_KEYS.categories, []); }
function saveCategories(list) { _write(STORE_KEYS.categories, list); }
function addCategory(name) {
  const list = getCategories();
  if (!name || list.some(c => c.name === name.trim())) return false;
  list.push({ id: 'cat-' + Date.now(), name: name.trim() });
  saveCategories(list);
  return true;
}
function deleteCategory(id) {
  const name = findCategoryName(id);
  saveCategories(getCategories().filter(c => c.id !== id));
  if (name) _write(STORE_KEYS.products, getProducts().filter(p => p.category !== name));
}
function findCategoryName(id) { const c = getCategories().find(c => c.id === id); return c ? c.name : null; }

/* ---------- Products ---------- */
function getProducts() { return _read(STORE_KEYS.products, []).map(normalizeProduct); }
function saveProducts(list) { _write(STORE_KEYS.products, list.map(normalizeProduct)); }
function getProduct(id) { return getProducts().find(p => p.id === id); }
function saveProduct(p) {
  const list = getProducts();
  const idx = list.findIndex(x => x.id === p.id);
  if (idx >= 0) list[idx] = normalizeProduct(p); else list.push(normalizeProduct(p));
  saveProducts(list);
}
function deleteProduct(id) { saveProducts(getProducts().filter(p => p.id !== id)); }

/* ---------- Cart ---------- */
function getCart() { return _read(STORE_KEYS.cart, []); }
function saveCart(c) { _write(STORE_KEYS.cart, c); }
function addToCart(productId, size, qty) {
  const cart = getCart();
  const key = productId + '|' + size;
  const line = cart.find(i => i.key === key);
  if (line) line.qty += qty;
  else cart.push({ key, productId, size, qty });
  saveCart(cart);
}
function removeFromCart(key) { saveCart(getCart().filter(i => i.key !== key)); }
function updateCartQty(key, qty) {
  const cart = getCart();
  const line = cart.find(i => i.key === key);
  if (line) { line.qty = Math.max(1, qty); saveCart(cart); }
}
function clearCart() { saveCart([]); }

/* ---------- Orders ---------- */
function getOrders() { return _read(STORE_KEYS.orders, []); }
function saveOrders(list) { _write(STORE_KEYS.orders, list); }
function createOrder(order) { const list = getOrders(); list.unshift(order); saveOrders(list); }
function updateOrderStatus(orderId, status) {
  const list = getOrders();
  const o = list.find(x => x.id === orderId);
  if (o) { o.status = status; saveOrders(list); }
}
function nextOrderId() {
  const n = getOrders().length + 1;
  const d = new Date();
  const stamp = d.getFullYear().toString().slice(-2) +
    String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return 'ZB' + stamp + String(n).padStart(4, '0');
}

/* ---------- Logo ---------- */
function getLogo() { return localStorage.getItem(STORE_KEYS.logo); }
function setLogo(svg) { localStorage.setItem(STORE_KEYS.logo, svg); }
function clearLogo() { localStorage.removeItem(STORE_KEYS.logo); }

/* ---------- Formatting ---------- */
function money(n) { return '৳' + Number(n || 0).toLocaleString('en-US'); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
