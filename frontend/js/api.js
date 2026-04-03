// ── API Configuration ───────────────────────────────────────
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'
  : '/api';  // same-origin in production

// ── Token Management ────────────────────────────────────────
const Auth = {
  getToken:  () => localStorage.getItem('token'),
  getUser:   () => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } },
  setSession:(token, user) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); },
  clear:     () => { localStorage.removeItem('token'); localStorage.removeItem('user'); },
  isLoggedIn:() => !!localStorage.getItem('token'),
  isAdmin:   () => { const u = Auth.getUser(); return u?.role === 'admin'; },
};

// ── Core fetch wrapper ──────────────────────────────────────
async function apiFetch(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}

// ── API Methods ─────────────────────────────────────────────
const API = {
  // Auth
  register:       (body)          => apiFetch('/auth/register', { method:'POST', body: JSON.stringify(body) }),
  login:          (body)          => apiFetch('/auth/login',    { method:'POST', body: JSON.stringify(body) }),
  getMe:          ()              => apiFetch('/auth/me'),
  updateProfile:  (body)          => apiFetch('/auth/profile',  { method:'PUT',  body: JSON.stringify(body) }),

  // Products
  getProducts:    (params = {})   => apiFetch('/products?' + new URLSearchParams(params).toString()),
  getFeatured:    ()              => apiFetch('/products/featured'),
  getProduct:     (id)            => apiFetch(`/products/${id}`),
  createProduct:  (body)          => apiFetch('/products',      { method:'POST', body: JSON.stringify(body) }),
  updateProduct:  (id, body)      => apiFetch(`/products/${id}`,{ method:'PUT',  body: JSON.stringify(body) }),
  deleteProduct:  (id)            => apiFetch(`/products/${id}`,{ method:'DELETE' }),

  // Categories
  getCategories:  ()              => apiFetch('/categories'),
  getCategoryTree:()              => apiFetch('/categories/tree'),
  createCategory: (body)          => apiFetch('/categories',    { method:'POST', body: JSON.stringify(body) }),
  updateCategory: (id, body)      => apiFetch(`/categories/${id}`,{ method:'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id)            => apiFetch(`/categories/${id}`,{ method:'DELETE' }),

  // Orders
  placeOrder:     (body)          => apiFetch('/orders',        { method:'POST', body: JSON.stringify(body) }),
  getOrders:      ()              => apiFetch('/orders'),
  getOrder:       (id)            => apiFetch(`/orders/${id}`),
  updateStatus:   (id, status)    => apiFetch(`/orders/${id}/status`,{ method:'PUT', body: JSON.stringify({ status }) }),

  // Reviews
  submitReview:   (body)          => apiFetch('/reviews',       { method:'POST', body: JSON.stringify(body) }),
  deleteReview:   (id)            => apiFetch(`/reviews/${id}`, { method:'DELETE' }),

  // Admin
  getDashboard:   ()              => apiFetch('/admin/dashboard'),
  getAdminUsers:  ()              => apiFetch('/admin/users'),
};

// ── Cart Management (localStorage) ─────────────────────────
const Cart = {
  get:    () => { try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; } },
  save:   (c) => localStorage.setItem('cart', JSON.stringify(c)),
  add:    (product, qty = 1) => {
    const cart = Cart.get();
    const idx  = cart.findIndex(i => i.product_id === product.product_id);
    if (idx >= 0) cart[idx].quantity = Math.min(cart[idx].quantity + qty, product.stock);
    else cart.push({ product_id: product.product_id, name: product.name,
                     price: product.price, image_url: product.image_url,
                     stock: product.stock, quantity: qty });
    Cart.save(cart);
    Cart.updateBadge();
  },
  remove: (id) => { Cart.save(Cart.get().filter(i => i.product_id !== id)); Cart.updateBadge(); },
  clear:  ()   => { localStorage.removeItem('cart'); Cart.updateBadge(); },
  total:  ()   => Cart.get().reduce((s, i) => s + i.price * i.quantity, 0),
  count:  ()   => Cart.get().reduce((s, i) => s + i.quantity, 0),
  updateBadge: () => {
    document.querySelectorAll('.cart-badge').forEach(el => {
      const c = Cart.count();
      el.textContent = c;
      el.style.display = c > 0 ? 'flex' : 'none';
    });
  }
};

// ── Toast Notifications ─────────────────────────────────────
function toast(message, type = 'success', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position:fixed;top:1.2rem;right:1.2rem;z-index:9999;display:flex;flex-direction:column;gap:.5rem;';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  const colors = { success:'#10b981', error:'#ef4444', info:'#3b82f6', warning:'#f59e0b' };
  t.style.cssText = `background:${colors[type]||colors.info};color:#fff;padding:.75rem 1.25rem;
    border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.25);font-size:.9rem;font-weight:500;
    max-width:320px;animation:slideIn .3s ease;opacity:1;transition:opacity .3s;`;
  t.textContent = message;
  container.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, duration);
}

// ── Format helpers ──────────────────────────────────────────
const fmt = {
  currency: (n) => '₹' + parseFloat(n).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
  date:     (d) => new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }),
  stars:    (r) => '★'.repeat(Math.round(r||0)) + '☆'.repeat(5 - Math.round(r||0)),
  statusBadge: (s) => {
    const map = { pending:'#f59e0b', confirmed:'#3b82f6', shipped:'#8b5cf6',
                  delivered:'#10b981', cancelled:'#ef4444' };
    return `<span style="background:${map[s]||'#6b7280'}22;color:${map[s]||'#6b7280'};
      padding:.2rem .7rem;border-radius:20px;font-size:.78rem;font-weight:600;
      text-transform:capitalize;">${s}</span>`;
  }
};

// run on every page
document.addEventListener('DOMContentLoaded', () => Cart.updateBadge());
