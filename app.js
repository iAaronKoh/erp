const API = 'http://127.0.0.1:8000';

const THEMES = {
  indigo: {
    '--bg': '#f0f2f5', '--surface': 'rgba(255,255,255,0.85)', '--border': 'rgba(0,0,0,0.06)',
    '--text': '#0f172a', '--text-secondary': '#64748b', '--primary': '#6366f1',
    '--primary-hover': '#4f46e5', '--primary-light': 'rgba(99,102,241,0.08)',
    '--danger': '#f43f5e', '--success': '#10b981', '--warning': '#f59e0b',
    '--sidebar-bg': 'rgba(255,255,255,0.7)', '--sidebar-text': '#64748b',
    '--sidebar-active-bg': 'rgba(99,102,241,0.1)', '--sidebar-active-text': '#6366f1',
    '--topbar-bg': 'rgba(255,255,255,0.7)', '--card-bg': 'rgba(255,255,255,0.8)'
  },
  dark: {
    '--bg': '#0b0f19', '--surface': 'rgba(30,41,59,0.85)', '--border': 'rgba(255,255,255,0.08)',
    '--text': '#f8fafc', '--text-secondary': '#94a3b8', '--primary': '#818cf8',
    '--primary-hover': '#6366f1', '--primary-light': 'rgba(129,140,248,0.1)',
    '--danger': '#fb7185', '--success': '#34d399', '--warning': '#fbbf24',
    '--sidebar-bg': 'rgba(30,41,59,0.7)', '--sidebar-text': '#94a3b8',
    '--sidebar-active-bg': 'rgba(129,140,248,0.1)', '--sidebar-active-text': '#818cf8',
    '--topbar-bg': 'rgba(30,41,59,0.7)', '--card-bg': 'rgba(30,41,59,0.8)'
  },
  emerald: {
    '--bg': '#ecfdf5', '--surface': 'rgba(255,255,255,0.85)', '--border': 'rgba(0,0,0,0.06)',
    '--text': '#064e3b', '--text-secondary': '#059669', '--primary': '#10b981',
    '--primary-hover': '#059669', '--primary-light': 'rgba(16,185,129,0.08)',
    '--danger': '#f43f5e', '--success': '#10b981', '--warning': '#f59e0b',
    '--sidebar-bg': 'rgba(255,255,255,0.7)', '--sidebar-text': '#059669',
    '--sidebar-active-bg': 'rgba(16,185,129,0.1)', '--sidebar-active-text': '#059669',
    '--topbar-bg': 'rgba(255,255,255,0.7)', '--card-bg': 'rgba(255,255,255,0.8)'
  },
  rose: {
    '--bg': '#fff1f2', '--surface': 'rgba(255,255,255,0.85)', '--border': 'rgba(0,0,0,0.06)',
    '--text': '#881337', '--text-secondary': '#be123c', '--primary': '#e11d48',
    '--primary-hover': '#be123c', '--primary-light': 'rgba(225,29,72,0.08)',
    '--danger': '#f43f5e', '--success': '#10b981', '--warning': '#f59e0b',
    '--sidebar-bg': 'rgba(255,255,255,0.7)', '--sidebar-text': '#be123c',
    '--sidebar-active-bg': 'rgba(225,29,72,0.1)', '--sidebar-active-text': '#e11d48',
    '--topbar-bg': 'rgba(255,255,255,0.7)', '--card-bg': 'rgba(255,255,255,0.8)'
  },
  amber: {
    '--bg': '#fffbeb', '--surface': 'rgba(255,255,255,0.85)', '--border': 'rgba(0,0,0,0.06)',
    '--text': '#78350f', '--text-secondary': '#b45309', '--primary': '#f59e0b',
    '--primary-hover': '#d97706', '--primary-light': 'rgba(245,158,11,0.08)',
    '--danger': '#f43f5e', '--success': '#10b981', '--warning': '#f59e0b',
    '--sidebar-bg': 'rgba(255,255,255,0.7)', '--sidebar-text': '#b45309',
    '--sidebar-active-bg': 'rgba(245,158,11,0.1)', '--sidebar-active-text': '#f59e0b',
    '--topbar-bg': 'rgba(255,255,255,0.7)', '--card-bg': 'rgba(255,255,255,0.8)'
  },
  slate: {
    '--bg': '#f8fafc', '--surface': 'rgba(255,255,255,0.85)', '--border': 'rgba(0,0,0,0.06)',
    '--text': '#0f172a', '--text-secondary': '#475569', '--primary': '#475569',
    '--primary-hover': '#334155', '--primary-light': 'rgba(71,85,105,0.08)',
    '--danger': '#f43f5e', '--success': '#10b981', '--warning': '#f59e0b',
    '--sidebar-bg': 'rgba(255,255,255,0.7)', '--sidebar-text': '#475569',
    '--sidebar-active-bg': 'rgba(71,85,105,0.1)', '--sidebar-active-text': '#475569',
    '--topbar-bg': 'rgba(255,255,255,0.7)', '--card-bg': 'rgba(255,255,255,0.8)'
  }
};

function applyTheme(name) {
  const theme = THEMES[name] || THEMES.indigo;
  const style = document.getElementById('theme-style');
  let css = ':root { ';
  for (const [k, v] of Object.entries(theme)) css += `${k}: ${v}; `;
  css += '}';
  style.textContent = css;
  localStorage.setItem('erp_theme', name);
  setTimeout(() => {
    document.querySelectorAll('.theme-option').forEach(el => {
      el.classList.toggle('active', el.dataset.name === name);
    });
  }, 0);
}
function getCurrentTheme() { return localStorage.getItem('erp_theme') || 'indigo'; }

function getImageUrl(img) {
  if (!img) return '';
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  return `${API}/uploads/${img}`;
}

let pageState = {
  orders: { page: 1, limit: 20, total: 0, pages: 0 },
  products: { page: 1, limit: 20, total: 0, pages: 0 },
  categories: { page: 1, limit: 50, total: 0, pages: 0 },
  users: { page: 1, limit: 20, total: 0, pages: 0 },
  auditLogs: { page: 1, limit: 20, total: 0, pages: 0 },
  stockLogs: { page: 1, limit: 20, total: 0, pages: 0 },
  productLogs: { page: 1, limit: 20, total: 0, pages: 0 }
};

function renderPagination(containerId, pageStateKey, onChange) {
  const ps = pageState[pageStateKey];
  if (!ps || ps.pages <= 1) {
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = '';
    return;
  }
  const maxButtons = 7;
  let start = Math.max(1, ps.page - Math.floor(maxButtons / 2));
  let end = Math.min(ps.pages, start + maxButtons - 1);
  if (end - start + 1 < maxButtons) start = Math.max(1, end - maxButtons + 1);

  let html = '<div class="pagination">';
  html += `<button class="pagination-btn" ${ps.page <= 1 ? 'disabled' : ''} onclick="changePage('${pageStateKey}', ${ps.page - 1}, ${ps.limit}, ${onChange ? 'true' : 'false'})">←</button>`;
  if (start > 1) {
    html += `<button class="pagination-btn" onclick="changePage('${pageStateKey}', 1, ${ps.limit}, ${onChange ? 'true' : 'false'})">1</button>`;
    if (start > 2) html += `<span class="pagination-info">...</span>`;
  }
  for (let i = start; i <= end; i++) {
    html += `<button class="pagination-btn ${i === ps.page ? 'active' : ''}" onclick="changePage('${pageStateKey}', ${i}, ${ps.limit}, ${onChange ? 'true' : 'false'})">${i}</button>`;
  }
  if (end < ps.pages) {
    if (end < ps.pages - 1) html += `<span class="pagination-info">...</span>`;
    html += `<button class="pagination-btn" onclick="changePage('${pageStateKey}', ${ps.pages}, ${ps.limit}, ${onChange ? 'true' : 'false'})">${ps.pages}</button>`;
  }
  html += `<button class="pagination-btn" ${ps.page >= ps.pages ? 'disabled' : ''} onclick="changePage('${pageStateKey}', ${ps.page + 1}, ${ps.limit}, ${onChange ? 'true' : 'false'})">→</button>`;
  html += `<span class="pagination-info">共 ${ps.total} 条</span>`;
  html += `<select class="pagination-select" onchange="changeLimit('${pageStateKey}', this.value, ${onChange ? 'true' : 'false'})"><option value="10" ${ps.limit===10?'selected':''}>10条/页</option><option value="20" ${ps.limit===20?'selected':''}>20条/页</option><option value="50" ${ps.limit===50?'selected':''}>50条/页</option><option value="100" ${ps.limit===100?'selected':''}>100条/页</option></select>`;
  html += '</div>';
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = html;
}

function changePage(key, page, limit, shouldCall) {
  pageState[key].page = page;
  pageState[key].limit = parseInt(limit);
  if (shouldCall) {
    if (key === 'orders') loadOrders();
    else if (key === 'products') loadProducts();
    else if (key === 'categories') renderCategories();
    else if (key === 'users') renderUsers();
    else if (key === 'stockLogs') {
      const pid = document.getElementById('p_id')?.value;
      if (pid) loadStockLogs(pid);
    }
    else if (key === 'productLogs') {
      const pid = document.getElementById('p_id')?.value;
      if (pid) loadProductLogs(pid);
    }
  }
}

function changeLimit(key, limit, shouldCall) {
  pageState[key].limit = parseInt(limit);
  pageState[key].page = 1;
  if (shouldCall) {
    if (key === 'orders') loadOrders();
    else if (key === 'products') loadProducts();
    else if (key === 'categories') renderCategories();
    else if (key === 'users') renderUsers();
    else if (key === 'stockLogs') {
      const pid = document.getElementById('p_id')?.value;
      if (pid) loadStockLogs(pid);
    }
    else if (key === 'productLogs') {
      const pid = document.getElementById('p_id')?.value;
      if (pid) loadProductLogs(pid);
    }
  }
}

let authUser = null;
let authToken = localStorage.getItem('erp_token') || '';
let currentPage = 'dashboard';

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

function hasPerm(module, required = 'read') {
  if (!authUser) return false;
  if (authUser.role === 'admin') return true;
  if (!authUser.permissions) return false;
  const levels = { none: 0, read: 1, write: 2, admin: 3 };
  const userLevel = authUser.permissions[module] || 'none';
  return (levels[userLevel] || 0) >= (levels[required] || 0);
}

async function api(path, opts = {}) {
  const url = API + path;
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (authToken) headers['X-Token'] = authToken;
  const res = await fetch(url, { ...opts, headers });
  if (res.status === 401) { logout(); throw new Error('登录已过期'); }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

function toast(msg, type = 'success') {
  const c = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
  } else if (type === 'warning') {
    iconSvg = '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  } else {
    iconSvg = '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
  }
  el.innerHTML = iconSvg + '<span style="font-weight:500">' + msg + '</span>';
  c.appendChild(el);
  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

function badge(status) {
  const map = {
    pending: { cls: 'badge-pending', text: '待审核' },
    out_of_stock: { cls: 'badge-out-of-stock', text: '缺货/待采购' },
    purchased: { cls: 'badge-approved', text: '已采购' },
    approved: { cls: 'badge-in-stock', text: '有货' },
    shipped: { cls: 'badge-shipped', text: '已发货' },
    cancelled: { cls: 'badge-cancelled', text: '已取消' }
  };
  const s = map[status] || map.pending;
  return `<span class="badge ${s.cls}">${s.text}</span>`;
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function closeModal(id) {
  const modal = $(`#${id}`);
  if (modal) {
    modal.classList.remove('active');
    setTimeout(() => modal.remove(), 300);
  }
}

async function doLogin() {
  const username = $('#loginUsername').value.trim();
  const password = $('#loginPassword').value;
  if (!username || !password) { toast('请填写用户名和密码', 'error'); return; }
  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || '登录失败');
    authToken = data.token;
    authUser = { username: data.username, role: data.role, permissions: data.permissions || {} };
    localStorage.setItem('erp_token', authToken);
    enterApp();
  } catch (e) { toast(e.message, 'error'); }
}

function logout() {
  authToken = ''; authUser = null;
  localStorage.removeItem('erp_token');
  $('#app').classList.add('hidden');
  $('#loginPage').classList.remove('hidden');
  $('#loginUsername').value = ''; $('#loginPassword').value = '';
}

async function enterApp() {
  $('#loginPage').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#userName').textContent = authUser.username;
  const roleLabels = { admin: '管理员', sales: '销售', purchasing: '采购', developer: '开发' };
  $('#userRole').textContent = roleLabels[authUser.role] || authUser.role;
  $('#userAvatar').textContent = authUser.username.charAt(0).toUpperCase();
  
  $$('.nav-item').forEach(el => {
    const page = el.dataset.page;
    let visible = true;
    if (page === 'users' && !hasPerm('users', 'admin')) visible = false;
    if (page === 'categories' && !hasPerm('categories', 'read')) visible = false;
    if (page === 'orders' && !hasPerm('orders', 'read')) visible = false;
    if (page === 'products' && !hasPerm('products', 'read')) visible = false;
    if (page === 'settings' && !hasPerm('system', 'read')) visible = false;
    el.classList.toggle('hidden', !visible);
  });
  
  initNav();
  renderPage('dashboard');
}

async function checkAuth() {
  if (!authToken) return false;
  try {
    const data = await api('/api/auth/me');
    authUser = { username: data.username, role: data.role, permissions: data.permissions || {} };
    return true;
  } catch (e) {
    authToken = ''; localStorage.removeItem('erp_token');
    return false;
  }
}

function initNav() {
  $$('.nav-item').forEach(el => {
    el.addEventListener('click', () => {
      const page = el.dataset.page;
      if (!page) return;
      currentPage = page;
      $$('.nav-item').forEach(n => n.classList.remove('active'));
      el.classList.add('active');
      $('#pageTitle').textContent = { dashboard: '仪表盘', orders: '订单管理', products: '产品管理', categories: '分类管理', users: '用户管理', settings: '设置' }[page];
      renderPage(page);
    });
  });
}

function skeletonCard(count = 4) {
  return `<div class="grid grid-4">${Array(count).fill(0).map(() => `<div class="card skeleton skeleton-card"></div>`).join('')}</div>`;
}
function skeletonTable(rows = 5) {
  return `<div class="card"><div class="card-body">${Array(rows).fill(0).map(() => `<div class="skeleton skeleton-text" style="width:${60+Math.random()*40}%"></div>`).join('')}</div></div>`;
}

function animateCounter(el, target, duration = 800) {
  const start = parseInt(el.textContent) || 0;
  const startTime = performance.now();
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * easeOut);
    el.textContent = current.toLocaleString();
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

async function renderPage(page) {
  $('#topbarActions').innerHTML = '';
  const content = $('#contentArea');
  content.innerHTML = `<div class="page-content">${skeletonCard()}<div style="margin-top:24px">${skeletonTable()}</div></div>`;
  try {
    switch (page) {
      case 'dashboard': await renderDashboard(); break;
      case 'orders': await renderOrders(); break;
      case 'products': await renderProducts(); break;
      case 'categories': await renderCategories(); break;
      case 'users': await renderUsers(); break;
      case 'settings': renderSettings(); break;
    }
  } catch (e) {
    content.innerHTML = `<div class="empty animate-fade-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg><p>加载失败: ${e.message}</p><p class="text-secondary">请确认后端服务已启动: python backend.py</p></div>`;
  }
}

async function renderDashboard() {
  const stats = await api('/api/stats');
  const recent = await api('/api/orders?page=1&limit=5');
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="grid grid-4" style="margin-bottom:24px">
        <div class="card stat-card animate-fade-in-up stagger-1"><div class="stat-label">今日订单</div><div class="stat-value" data-target="${stats.today_orders}">0</div><div class="stat-delta up">实时</div></div>
        <div class="card stat-card animate-fade-in-up stagger-2"><div class="stat-label">今日销售额</div><div class="stat-value">¥${stats.today_sales.toFixed(0)}</div><div class="stat-delta up">实时</div></div>
        <div class="card stat-card animate-fade-in-up stagger-3"><div class="stat-label">待审核</div><div class="stat-value" data-target="${stats.pending}">0</div><div class="stat-delta ${stats.pending > 10 ? 'warn' : 'up'}">${stats.pending > 10 ? '需关注' : '正常'}</div></div>
        <div class="card stat-card animate-fade-in-up stagger-4"><div class="stat-label">缺货订单</div><div class="stat-value" data-target="${stats.out_of_stock}">0</div><div class="stat-delta ${stats.out_of_stock > 0 ? 'warn' : 'up'}">${stats.out_of_stock > 0 ? '需采购' : '正常'}</div></div>
      </div>
      <div class="card animate-fade-in-up" style="animation-delay:0.25s">
        <div class="card-header"><div class="card-title">最近订单</div></div>
        <div class="card-body">
          ${!recent.items || recent.items.length === 0 ? '<div class="empty">暂无数据</div>' : `
            <table><thead><tr><th>订单号</th><th>类型</th><th>商品</th><th>金额</th><th>状态</th></tr></thead><tbody>
            ${recent.items.map((o, i) => {
              const items = JSON.parse(o.items || '[]');
              let productText = '';
              if (items.length === 0) productText = o.product || '-';
              else if (items.length === 1) productText = `${items[0].product_name} <span class="text-secondary">x${items[0].qty}</span>`;
              else productText = `<div>${items[0].product_name} <span class="text-secondary">x${items[0].qty}</span></div><div class="text-secondary" style="font-size:11px">等共${items.length}种商品</div>`;
              const typeBadge = o.order_type === 'multi' 
                ? '<span class="order-type-badge order-type-multi">多品</span>' 
                : '<span class="order-type-badge order-type-single">单品</span>';
              return `<tr style="animation:fadeInUp 0.3s ease ${i*0.05}s both"><td class="text-mono text-primary" onclick="openOrderEdit('${o.id}')">${o.order_no}</td><td>${typeBadge}</td><td>${productText}</td><td>¥${parseFloat(o.amount).toFixed(2)}</td><td>${badge(o.status)}</td></tr>`;
            }).join('')}
            </tbody></table>
          `}
        </div>
      </div>
    </div>
  `;
  $$('.stat-value[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target);
    if (!isNaN(target)) animateCounter(el, target);
  });
}

let orderStatusTab = '';
async function renderOrders() {
  if (hasPerm('orders', 'write')) {
    $('#topbarActions').innerHTML = `<button class="btn btn-primary" onclick="openOrderCreate()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> 新建订单</button>`;
  }

  let allOrders = [];
  try { const res = await api('/api/orders?page=1&limit=1000'); allOrders = res.items || []; } catch(e) { allOrders = []; }
  const counts = {};
  allOrders.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
  counts[''] = allOrders.length;

  const tabs = [
    { key: '', label: '全部' }, { key: 'pending', label: '待审核' },
    { key: 'out_of_stock', label: '缺货/待采购' },
    { key: 'purchased', label: '已采购' }, 
    { key: 'approved', label: '有货' }, 
    { key: 'shipped', label: '已发货' },
    { key: 'cancelled', label: '已取消' }
  ];
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="tabs">${tabs.map(t => {
        const cnt = counts[t.key] || 0;
        const badgeHtml = cnt > 0 ? `<span class="tab-badge">${cnt}</span>` : '';
        return `<div class="tab ${orderStatusTab === t.key ? 'active' : ''}" onclick="switchOrderTab('${t.key}')">${t.label}${badgeHtml}</div>`;
      }).join('')}</div>
      
      <div class="card" style="margin-bottom:16px;padding:16px 20px;">
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;">
          <div style="flex:1;min-width:140px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">开始日期</label>
            <input type="date" class="form-input" id="orderDateFrom" style="padding:8px 12px;font-size:13px;" onchange="loadOrders()">
          </div>
          <div style="flex:1;min-width:140px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">结束日期</label>
            <input type="date" class="form-input" id="orderDateTo" style="padding:8px 12px;font-size:13px;" onchange="loadOrders()">
          </div>
          <div style="flex:1;min-width:100px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">最小金额</label>
            <input type="number" class="form-input" id="orderAmountMin" placeholder="0" style="padding:8px 12px;font-size:13px;" onchange="loadOrders()">
          </div>
          <div style="flex:1;min-width:100px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">最大金额</label>
            <input type="number" class="form-input" id="orderAmountMax" placeholder="∞" style="padding:8px 12px;font-size:13px;" onchange="loadOrders()">
          </div>
          <div style="flex:1;min-width:120px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">国家</label>
            <input type="text" class="form-input" id="orderCountry" placeholder="国家..." style="padding:8px 12px;font-size:13px;" oninput="searchOrders()">
          </div>
          <div style="flex:1;min-width:120px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">订单类型</label>
            <select class="form-select" id="orderTypeFilter" style="padding:8px 12px;font-size:13px;" onchange="loadOrders()">
              <option value="">全部</option>
              <option value="single">单品</option>
              <option value="multi">多品</option>
            </select>
          </div>
          <button class="btn btn-sm btn-ghost" onclick="clearOrderFilters()" style="margin-bottom:2px;">重置筛选</button>
        </div>
      </div>
      
      <div id="orderBatchBar" style="display:none;margin-bottom:12px;padding:12px 16px;background:var(--primary-light);border-radius:12px;border:1px solid rgba(99,102,241,0.15);align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:12px;">
          <input type="checkbox" id="orderSelectAll" onchange="toggleSelectAllOrders()" style="width:18px;height:18px;cursor:pointer;">
          <span style="font-size:13px;font-weight:600;">已选 <span id="orderSelectedCount">0</span> 项</span>
        </div>
        <div style="display:flex;gap:8px;" id="orderBatchActions">
          <button class="btn btn-sm btn-primary" onclick="batchApproveOrders()">批量审核</button>
          <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="batchCancelOrders()">批量取消</button>
          <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="batchDeleteOrders()">批量删除</button>
        </div>
      </div>
      
      <div class="toolbar">
        <div id="stock-alert-banner" class="card low-stock-alert-card animate-scale-in" style="display: none; margin-bottom: 24px; padding: 16px 24px;">
  <div style="display: flex; align-items: center; justify-content: space-between;">
    <div style="display: flex; align-items: center; gap: 12px;">
      <span class="badge badge-cancelled low-stock-badge-pill" style="padding: 6px 12px; font-size: 12px;">⚠️ 库存极度匮乏预警</span>
      <span id="stock-alert-msg" style="font-weight: 600; color: var(--text);">系统检测到部分高频出货 SKU 库存已经低于熔断水位，请采购员尽快跟进！</span>
    </div>
    <button class="btn btn-sm btn-ghost" onclick="document.getElementById('stock-alert-banner').style.display='none'">忽略</button>
  </div>
</div>
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="搜索订单号 / 商品 / 收件人..." id="orderSearch" oninput="searchOrders()">
        </div>
      </div>
      <div class="card"><div id="ordersTableWrap"></div><div id="ordersPagination"></div></div>
    </div>
  `;
  await loadOrders();
}
function switchOrderTab(status) { orderStatusTab = status; pageState.orders.page = 1; renderOrders(); }

async function loadOrders() {
  const search = $('#orderSearch')?.value || '';
  const dateFrom = $('#orderDateFrom')?.value || '';
  const dateTo = $('#orderDateTo')?.value || '';
  const amountMin = $('#orderAmountMin')?.value || '';
  const amountMax = $('#orderAmountMax')?.value || '';
  const country = $('#orderCountry')?.value || '';
  const orderType = $('#orderTypeFilter')?.value || '';
  
  const params = new URLSearchParams();
  if (orderStatusTab) params.append('status', orderStatusTab);
  if (search) params.append('search', search);
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  if (amountMin) params.append('amount_min', amountMin);
  if (amountMax) params.append('amount_max', amountMax);
  if (country) params.append('country', country);
  if (orderType) params.append('order_type', orderType);
  params.append('page', pageState.orders.page);
  params.append('limit', pageState.orders.limit);
  
  const batchBar = $('#orderBatchBar');
  if (batchBar) batchBar.style.display = 'none';
  const selectAll = $('#orderSelectAll');
  if (selectAll) selectAll.checked = false;
  const selectAllTop = $('#orderSelectAllTop');
  if (selectAllTop) selectAllTop.checked = false;
  
  try {
    const data = await api('/api/orders?' + params.toString());
    const orders = data.items || [];
    pageState.orders.total = data.total || 0;
    pageState.orders.pages = data.pages || 0;
    const wrap = $('#ordersTableWrap');
    if (orders.length === 0) {
      wrap.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg><p>没有找到订单</p></div>';
        // 根据当前 tab 动态显示批量操作按钮
  const batchActions = $('#orderBatchActions');
  if (batchActions) {
    let buttonsHtml = '';
    if (orderStatusTab === 'pending') {
      buttonsHtml += `<button class="btn btn-sm btn-primary" onclick="batchApproveOrders()">批量审核</button>`;
    }
    buttonsHtml += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="batchCancelOrders()">批量取消</button>`;
    if (hasPerm('orders', 'admin')) {
      buttonsHtml += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="batchDeleteOrders()">批量删除</button>`;
    }
    batchActions.innerHTML = buttonsHtml;
  }
      renderPagination('ordersPagination', 'orders', true);
      return;
    }
    wrap.innerHTML = `<table><thead><tr><th style="width:40px;"><input type="checkbox" id="orderSelectAllTop" onchange="toggleSelectAllOrders()" style="cursor:pointer;"></th><th>订单号</th><th>类型</th><th>商品</th><th>金额</th><th>收件人</th><th>状态</th><th>时间</th><th>操作</th></tr></thead><tbody>
    ${orders.map((o, i) => {
      const items = JSON.parse(o.items || '[]');
      let productCell = '';
      if (items.length === 0) productCell = o.product || '-';
      else if (items.length === 1) productCell = `${items[0].product_name} <span class="text-secondary">x${items[0].qty}</span>`;
      else productCell = `<div>${items[0].product_name} <span class="text-secondary">x${items[0].qty}</span></div><div class="text-secondary" style="font-size:11px">等共${items.length}种商品</div>`;
      
      const typeBadge = o.order_type === 'multi' 
        ? '<span class="order-type-badge order-type-multi">多品</span>' 
        : '<span class="order-type-badge order-type-single">单品</span>';
      
      let actions = `<button class="btn btn-sm btn-ghost" onclick="openOrderEdit('${o.id}')">查看</button>`;
      if (o.status === 'pending' && hasPerm('orders', 'write')) {
        actions += `<button class="btn btn-sm btn-primary" onclick="approveOrder('${o.id}')">审核</button>`;
        actions += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="updateOrderStatus('${o.id}', 'cancelled')">取消</button>`;
      }
      if (o.status === 'out_of_stock' && hasPerm('orders', 'write')) {
        actions += `<button class="btn btn-sm btn-primary" onclick="updateOrderStatus('${o.id}', 'purchased')">采购</button>`;
        actions += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="updateOrderStatus('${o.id}', 'cancelled')">取消</button>`;
      }
      if (o.status === 'purchased' && hasPerm('orders', 'write')) {
        actions += `<button class="btn btn-sm btn-primary" onclick="openRestockModal('${o.id}')">补充库存</button>`;
        actions += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="updateOrderStatus('${o.id}', 'cancelled')">取消</button>`;
      }
      if (o.status === 'approved' && hasPerm('orders', 'write')) {
        actions += `<button class="btn btn-sm btn-primary" onclick="shipOrder('${o.id}')">发货</button>`;
        actions += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="updateOrderStatus('${o.id}', 'cancelled')">取消</button>`;
      }
      if (o.status === 'cancelled' && hasPerm('orders', 'write')) {
        actions += `<button class="btn btn-sm btn-primary" onclick="restoreOrder('${o.id}')">恢复</button>`;
      }
      
      return `<tr style="animation:fadeInUp 0.3s ease ${i*0.03}s both"><td><input type="checkbox" class="order-checkbox" data-id="${o.id}" onchange="updateOrderSelection()"></td><td class="text-mono text-primary" onclick="openOrderEdit('${o.id}')">${o.order_no}</td><td>${typeBadge}</td><td>${productCell}</td><td>¥${parseFloat(o.amount).toFixed(2)}</td><td>${o.recipient||'-'}<br><span class="text-secondary">${o.country||''}</span></td><td>${badge(o.status)}</td><td class="text-secondary">${formatDate(o.created_at)}</td><td><div class="actions">${actions}</div></td></tr>`;
    }).join('')}
    </tbody></table>`;
    renderPagination('ordersPagination', 'orders', true);
  } catch (e) { $('#ordersTableWrap').innerHTML = `<div class="empty"><p>加载失败: ${e.message}</p></div>`; }
}
function searchOrders() { clearTimeout(window._orderSearchTimer); window._orderSearchTimer = setTimeout(() => { pageState.orders.page = 1; loadOrders(); }, 300); }

// 订单批量操作
function toggleSelectAllOrders() {
  const checked = $('#orderSelectAll')?.checked || $('#orderSelectAllTop')?.checked;
  $$('.order-checkbox').forEach(cb => cb.checked = checked);
  updateOrderSelection();
}

function updateOrderSelection() {
  const checked = $$('.order-checkbox:checked');
  const count = checked.length;
  $('#orderSelectedCount').textContent = count;
  $('#orderBatchBar').style.display = count > 0 ? 'flex' : 'none';
  const all = $$('.order-checkbox');
  const allChecked = count === all.length && count > 0;
  $('#orderSelectAll').checked = allChecked;
  $('#orderSelectAllTop').checked = allChecked;
}

function getSelectedOrderIds() {
  return Array.from($$('.order-checkbox:checked')).map(cb => cb.dataset.id);
}

async function batchApproveOrders() {
  const ids = getSelectedOrderIds();
  if (!ids.length) return;
  if (!hasPerm('orders', 'write')) { toast('没有权限', 'error'); return; }
  if (!confirm(`确定批量审核 ${ids.length} 个订单？`)) return;
  try {
    const res = await api('/api/orders/batch-update-status', {
      method: 'POST',
      body: JSON.stringify({ ids, status: 'approved' })
    });
    const success = res.results?.success?.length || 0;
    const failed = res.results?.failed?.length || 0;
    toast(`批量审核完成: ${success} 成功${failed > 0 ? ', ' + failed + ' 失败' : ''}`, failed > 0 ? 'warning' : 'success');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function batchCancelOrders() {
  const ids = getSelectedOrderIds();
  if (!ids.length) return;
  if (!hasPerm('orders', 'write')) { toast('没有权限', 'error'); return; }
  if (!confirm(`确定批量取消 ${ids.length} 个订单？`)) return;
  try {
    const res = await api('/api/orders/batch-update-status', {
      method: 'POST',
      body: JSON.stringify({ ids, status: 'cancelled' })
    });
    const success = res.results?.success?.length || 0;
    toast(`批量取消完成: ${success} 个订单`, 'success');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function batchDeleteOrders() {
  const ids = getSelectedOrderIds();
  if (!ids.length) return;
  if (!hasPerm('orders', 'admin')) { toast('需要管理员权限', 'error'); return; }
  if (!confirm(`确定批量删除 ${ids.length} 个订单？此操作不可恢复！`)) return;
  try {
    const res = await api('/api/orders/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    });
    toast(`已删除 ${res.deleted} 个订单`, 'success');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

function clearOrderFilters() {
  $('#orderDateFrom').value = '';
  $('#orderDateTo').value = '';
  $('#orderAmountMin').value = '';
  $('#orderAmountMax').value = '';
  $('#orderCountry').value = '';
  $('#orderTypeFilter').value = '';
  $('#orderSearch').value = '';
  orderStatusTab = '';
  pageState.orders.page = 1;
  renderOrders();
}

async function approveOrder(id) {
  if (!hasPerm('orders', 'write')) { toast('没有权限审核订单', 'error'); return; }
  try {
    const res = await api(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'approved' }) });
    if (res.status === 'approved') {
      toast('审核通过：有货', 'success');
    } else if (res.status === 'out_of_stock') {
      toast('审核完成：缺货/待采购', 'warning');
    }
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function shipOrder(id) {
  if (!hasPerm('orders', 'write')) { toast('没有权限发货', 'error'); return; }
  try {
    await api(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'shipped' }) });
    toast('订单已发货', 'success');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function restoreOrder(id) {
  if (!hasPerm('orders', 'write')) { toast('没有权限恢复订单', 'error'); return; }
  try {
    const o = await api(`/api/orders/${id}`);
    if (!o.previous_status) {
      toast('无法恢复：未记录之前的状态', 'error');
      return;
    }
    await api(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status: o.previous_status }) });
    toast('订单已恢复', 'success');
    closeModal('orderModal');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function updateOrderStatus(id, status) {
  try {
    await api(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
    toast('状态已更新', 'success');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}
async function openRestockModal(orderId) {
  if (!hasPerm('orders', 'write')) { toast('没有权限', 'error'); return; }
  
  // 获取订单详情
  const o = await api(`/api/orders/${orderId}`);
  const items = JSON.parse(o.items || '[]');
  
  if (items.length === 0) {
    toast('订单中没有产品', 'error');
    return;
  }
  
  // 获取产品最新库存信息
  const products = await api('/api/products?page=1&limit=1000');
  const productMap = {};
  (products.items || []).forEach(p => { productMap[p.id] = p; });
  
  $('#restockModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'restockModal'; modal.className = 'modal-backdrop';
  
  const rows = items.map((item, idx) => {
    const prod = productMap[item.product_id];
    const currentStock = prod ? prod.stock : 0;
    const needQty = item.qty || 1;
    const deficit = Math.max(0, needQty - currentStock);
    
    return `
      <div class="form-row" style="gap:12px;align-items:center;margin-bottom:12px;padding:12px;background:var(--bg);border-radius:10px;border:1px solid var(--border);">
        <div style="flex:2">
          <div style="font-weight:700;font-size:13px;">${item.product_name || prod?.name_cn || '未知产品'}</div>
          <div class="text-secondary" style="font-size:11px;">SKU: ${item.sku || prod?.sku || '-'} | 订单需: ${needQty}</div>
        </div>
        <div style="flex:1;text-align:center;">
          <div style="font-size:11px;color:var(--text-secondary);">当前库存</div>
          <div style="font-weight:800;font-size:16px;${currentStock < needQty ? 'color:var(--danger)' : 'color:var(--success)'};">${currentStock}</div>
        </div>
        <div style="flex:1;">
          <div style="font-size:11px;color:var(--text-secondary);margin-bottom:4px;">补充数量</div>
          <input class="form-input restock-qty" type="number" data-product-id="${item.product_id}" data-need="${deficit}" value="${deficit > 0 ? deficit : 0}" min="0" style="font-size:13px;padding:8px 12px;">
        </div>
      </div>
    `;
  }).join('');
  
  modal.innerHTML = `
    <div class="modal" style="max-width:600px;">
      <div class="modal-header">
        <div class="modal-title">补充库存 - 订单 ${o.order_no}</div>
        <div class="modal-close" onclick="closeModal('restockModal')">✕</div>
      </div>
      <div class="modal-body">
        <p class="text-secondary" style="font-size:12px;margin-bottom:16px;">为订单中的产品补充库存，库存数据与产品管理共享。补充后订单将自动转为"有货"状态。</p>
        ${rows}
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal('restockModal')">取消</button>
        <button class="btn btn-primary" onclick="doRestockAndApprove('${orderId}')">确认补充并转有货</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
}

async function doRestockAndApprove(orderId) {
  if (!hasPerm('orders', 'write') || !hasPerm('stock', 'write')) { 
    toast('需要订单和库存权限', 'error'); 
    return; 
  }
  
  const inputs = $$('.restock-qty');
  const updates = [];
  
  inputs.forEach(input => {
    const qty = parseInt(input.value) || 0;
    if (qty > 0) {
      updates.push({
        product_id: input.dataset.productId,
        change_qty: qty,
        reason: `订单补充库存: ${orderId}`
      });
    }
  });
  
  try {
    // 调用后端批量补充库存并转状态
    await api(`/api/orders/${orderId}/restock`, {
      method: 'POST',
      body: JSON.stringify({ stock_updates: updates })
    });
    toast('库存已补充，订单已转为有货', 'success');
    closeModal('restockModal');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}
function renderOrderFlow(status) {
  const isCancelled = status === 'cancelled';
  const isOutOfStock = status === 'out_of_stock';
  const isPurchased = status === 'purchased';
  const isApproved = status === 'approved';
  const isShipped = status === 'shipped';
  const isPending = status === 'pending';
  
  let html = '<div class="order-flow">';
  
  if (isCancelled) {
    html += `<div class="flow-step"><div class="flow-node cancelled-node">已取消</div></div>`;
    html += '<span class="flow-arrow">→</span>';
    html += `<div class="flow-step"><div class="flow-node pending">可恢复</div></div>`;
    html += '</div>';
    return html;
  }
  
  const pendingCls = isPending ? 'current' : 'completed';
  html += `<div class="flow-step"><div class="flow-node ${pendingCls}">待审核</div></div>`;
  
  if (isApproved || isShipped) {
    html += '<span class="flow-arrow">→</span>';
    html += `<div class="flow-step"><div class="flow-node ${isApproved ? 'current' : 'completed'}">有货</div></div>`;
    html += '<span class="flow-arrow">→</span>';
    if (isShipped) {
      html += `<div class="flow-step"><div class="flow-node current">已发货</div></div>`;
    } else {
      html += `<div class="flow-step"><div class="flow-node pending">已发货</div></div>`;
    }
  } else if (isOutOfStock || isPurchased) {
    html += '<span class="flow-arrow">→</span>';
    html += `<div class="flow-step"><div class="flow-node ${isOutOfStock ? 'current' : 'completed'}">缺货/待采购</div></div>`;
    html += '<span class="flow-arrow">→</span>';
    html += `<div class="flow-step"><div class="flow-node ${isPurchased ? 'current' : (isOutOfStock ? 'pending' : 'completed')}">已采购</div></div>`;
    if (isPurchased) {
      html += '<span class="flow-arrow">→</span>';
      html += `<div class="flow-step"><div class="flow-node pending">有货</div></div>`;
      html += '<span class="flow-arrow">→</span>';
      html += `<div class="flow-step"><div class="flow-node pending">已发货</div></div>`;
    } else if (isOutOfStock) {
      html += '<span class="flow-arrow">→</span>';
      html += `<div class="flow-step"><div class="flow-node pending">已采购</div></div>`;
    }
  } else if (isPending) {
    html += '<span class="flow-arrow">→</span>';
    html += `<div class="flow-step"><div class="flow-node pending">有货</div></div>`;
    html += `<div class="flow-branch"><span class="flow-branch-label">或</span><div class="flow-node pending">缺货/待采购</div></div>`;
  }
  
  html += '</div>';
  return html;
}

async function openOrderCreate() {
  if (!hasPerm('orders', 'write')) { toast('没有权限创建订单', 'error'); return; }
  const products = await api('/api/products?page=1&limit=1000');
  window._availableProducts = products.items || [];
  
  $('#orderModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'orderModal'; modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal" style="max-width:720px;">
      <div class="modal-header"><div class="modal-title">新建订单</div><div class="modal-close" onclick="closeModal('orderModal')">✕</div></div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group"><label class="form-label">订单号</label><input class="form-input" id="o_orderNo" value="SO${Date.now().toString().slice(-8)}"></div>
          <div class="form-group"><label class="form-label">状态</label><input class="form-input" value="待审核" disabled style="opacity:0.6"></div>
        </div>
        <div class="form-group">
          <label class="form-label">订单产品 <span class="text-secondary" style="font-weight:400">(库存不足将标红提示)</span></label>
          <div id="orderItemsContainer" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;"></div>
          <button class="btn btn-sm btn-ghost" onclick="addOrderItemRow()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加产品
          </button>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
            <div>订单类型: <span id="o_typeLabel" style="font-weight:700;color:var(--primary)">单品订单</span></div>
            <div style="font-size:18px;font-weight:800;">合计: <span style="color:var(--primary)">¥<span id="o_total">0.00</span></span></div>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">收件人</label><input class="form-input" id="o_recipient" placeholder="收件人姓名"></div>
          <div class="form-group"><label class="form-label">电话</label><input class="form-input" id="o_phone" placeholder="联系电话"></div>
        </div>
        <div class="form-group"><label class="form-label">地址</label><input class="form-input" id="o_address" placeholder="收货地址"></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">国家</label><input class="form-input" id="o_country" placeholder="如: 中国"></div>
          <div class="form-group"><label class="form-label">备注</label><input class="form-input" id="o_note" placeholder="可选"></div>
        </div>
      </div>
      <div class="modal-footer"><button class="btn" onclick="closeModal('orderModal')">取消</button><button class="btn btn-primary" onclick="saveOrder()">保存</button></div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
  addOrderItemRow();
}

function addOrderItemRow() {
  const container = $('#orderItemsContainer');
  const options = (window._availableProducts || []).map(p => 
    `<option value="${p.id}" data-price="${p.price}" data-stock="${p.stock}" data-name="${p.name_cn}" data-sku="${p.sku}">${p.sku} - ${p.name_cn} (库存: ${p.stock})</option>`
  ).join('');
  
  const div = document.createElement('div');
  div.className = 'order-item-row';
  div.innerHTML = `
    <div style="flex:2">
      <select class="form-select order-item-product" onchange="onOrderItemChange(this)" style="width:100%;">
        <option value="">-- 选择产品 --</option>
        ${options}
      </select>
      <div class="stock-warning" style="display:none;"></div>
    </div>
    <div style="flex:1"><input class="form-input order-item-qty" type="number" value="1" min="1" placeholder="数量" oninput="calcOrderTotal()"></div>
    <div style="flex:1"><input class="form-input order-item-price" type="number" step="0.01" placeholder="单价" oninput="calcOrderTotal()"></div>
    <div style="flex:1;display:flex;align-items:center;"><span class="order-item-subtotal" style="font-weight:700;font-size:13px;">¥0.00</span></div>
    <div style="width:36px;"><button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:4px 8px;" onclick="this.closest('.order-item-row').remove();calcOrderTotal();">✕</button></div>
  `;
  container.appendChild(div);
  calcOrderTotal();
}

function onOrderItemChange(select) {
  const option = select.options[select.selectedIndex];
  const row = select.closest('.order-item-row');
  const priceInput = row.querySelector('.order-item-price');
  const qtyInput = row.querySelector('.order-item-qty');
  const warning = row.querySelector('.stock-warning');
  
  if (option.value) {
    priceInput.value = option.dataset.price || 0;
    const stock = parseInt(option.dataset.stock) || 0;
    qtyInput.dataset.maxStock = stock;
    const qty = parseInt(qtyInput.value) || 1;
    if (qty > stock) {
      warning.textContent = `库存不足（当前库存: ${stock}）`;
      warning.style.display = 'block';
      row.dataset.invalid = 'true';
    } else {
      warning.style.display = 'none';
      row.dataset.invalid = 'false';
    }
  } else {
    priceInput.value = '';
    warning.style.display = 'none';
    row.dataset.invalid = 'false';
  }
  calcOrderTotal();
}

function calcOrderTotal() {
  const container = $('#orderItemsContainer');
  const rows = container.querySelectorAll('.order-item-row');
  let total = 0;
  let validItems = 0;
  
  rows.forEach(row => {
    const select = row.querySelector('.order-item-product');
    const qtyInput = row.querySelector('.order-item-qty');
    const priceInput = row.querySelector('.order-item-price');
    const subtotalEl = row.querySelector('.order-item-subtotal');
    const warning = row.querySelector('.stock-warning');
    
    if (select.value && qtyInput.value && priceInput.value) {
      const qty = parseInt(qtyInput.value) || 0;
      const price = parseFloat(priceInput.value) || 0;
      const subtotal = qty * price;
      subtotalEl.textContent = '¥' + subtotal.toFixed(2);
      total += subtotal;
      validItems++;
      
      const option = select.options[select.selectedIndex];
      const stock = parseInt(option.dataset.stock) || 0;
      if (qty > stock) {
        warning.textContent = `库存不足（当前库存: ${stock}）`;
        warning.style.display = 'block';
        row.dataset.invalid = 'true';
      } else {
        warning.style.display = 'none';
        row.dataset.invalid = 'false';
      }
    } else {
      subtotalEl.textContent = '¥0.00';
      row.dataset.invalid = 'false';
    }
  });
  
  $('#o_total').textContent = total.toFixed(2);
  const typeLabel = $('#o_typeLabel');
  if (validItems > 1) {
    typeLabel.textContent = '多品订单';
    typeLabel.style.color = 'var(--warning)';
  } else {
    typeLabel.textContent = '单品订单';
    typeLabel.style.color = 'var(--primary)';
  }
}

function getOrderItems() {
  const container = $('#orderItemsContainer');
  const rows = container.querySelectorAll('.order-item-row');
  const items = [];
  rows.forEach(row => {
    const select = row.querySelector('.order-item-product');
    const qtyInput = row.querySelector('.order-item-qty');
    const priceInput = row.querySelector('.order-item-price');
    if (select.value) {
      const option = select.options[select.selectedIndex];
      items.push({
        product_id: select.value,
        product_name: option.dataset.name || '',
        sku: option.dataset.sku || '',
        qty: parseInt(qtyInput.value) || 1,
        price: parseFloat(priceInput.value) || 0
      });
    }
  });
  return items;
}

async function saveOrder() {
  const id = $('#o_id')?.value;
  const items = getOrderItems();
  if (items.length === 0) { toast('请至少添加一个产品', 'error'); return; }
  
  const payload = {
    order_no: $('#o_orderNo').value.trim(),
    status: 'pending',
    items: JSON.stringify(items),
    recipient: $('#o_recipient').value.trim(),
    phone: $('#o_phone').value.trim(),
    address: $('#o_address').value.trim(),
    country: $('#o_country').value.trim(),
    note: $('#o_note').value.trim()
  };
  if (!payload.order_no) { toast('请填写订单号', 'error'); return; }
  
  try {
    if (id) {
      await api(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('订单已更新', 'success');
    } else {
      await api('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
      toast('订单已创建', 'success');
    }
    closeModal('orderModal');
    loadOrders();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function openOrderEdit(id) {
  const o = await api(`/api/orders/${id}`);
  const products = await api('/api/products?page=1&limit=1000');
  window._availableProducts = products.items || [];
  
  const items = JSON.parse(o.items || '[]');
  const isPending = o.status === 'pending';
  
  $('#orderModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'orderModal'; modal.className = 'modal-backdrop';
  
  let itemsHtml = '';
  if (items.length > 0) {
    itemsHtml = items.map((item, idx) => {
      const options = (window._availableProducts || []).map(p => {
        const selected = p.id === item.product_id ? 'selected' : '';
        return `<option value="${p.id}" data-price="${p.price}" data-stock="${p.stock}" data-name="${p.name_cn}" data-sku="${p.sku}" ${selected}>${p.sku} - ${p.name_cn} (库存: ${p.stock})</option>`;
      }).join('');
      return `
        <div class="order-item-row" data-index="${idx}">
          <div style="flex:2">
            <select class="form-select order-item-product" onchange="onOrderItemChange(this)" style="width:100%;" ${!isPending ? 'disabled' : ''}>
              <option value="">-- 选择产品 --</option>
              ${options}
            </select>
            <div class="stock-warning" style="display:none;"></div>
          </div>
          <div style="flex:1"><input class="form-input order-item-qty" type="number" value="${item.qty}" min="1" placeholder="数量" oninput="calcOrderTotal()" ${!isPending ? 'disabled' : ''}></div>
          <div style="flex:1"><input class="form-input order-item-price" type="number" step="0.01" value="${item.price}" placeholder="单价" oninput="calcOrderTotal()" ${!isPending ? 'disabled' : ''}></div>
          <div style="flex:1;display:flex;align-items:center;"><span class="order-item-subtotal" style="font-weight:700;font-size:13px;">¥${(item.qty * item.price).toFixed(2)}</span></div>
          ${isPending ? `<div style="width:36px;"><button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:4px 8px;" onclick="this.closest('.order-item-row').remove();calcOrderTotal();">✕</button></div>` : ''}
        </div>
      `;
    }).join('');
  }
  
  let footerButtons = `<button class="btn" onclick="closeModal('orderModal')">关闭</button>`;
  if (isPending && hasPerm('orders', 'write')) {
    footerButtons += `<button class="btn btn-primary" onclick="saveOrder()">保存</button>`;
  }
  if (o.status === 'cancelled' && hasPerm('orders', 'write')) {
    footerButtons += `<button class="btn btn-primary" onclick="restoreOrder('${o.id}')">恢复订单</button>`;
  }
  
  modal.innerHTML = `
    <div class="modal" style="max-width:720px;">
      <div class="modal-header"><div class="modal-title">编辑订单</div><div class="modal-close" onclick="closeModal('orderModal')">✕</div></div>
      <div class="modal-body">
        ${renderOrderFlow(o.status)}
        <input type="hidden" id="o_id" value="${o.id}">
        <div class="form-row">
          <div class="form-group"><label class="form-label">订单号</label><input class="form-input" id="o_orderNo" value="${o.order_no}" ${!isPending ? 'disabled' : ''}></div>
          <div class="form-group"><label class="form-label">状态</label><input class="form-input" value="${getStatusLabel(o.status)}" disabled style="opacity:0.6"></div>
        </div>
        <div class="form-group">
          <label class="form-label">订单产品</label>
          <div id="orderItemsContainer" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;">
            ${itemsHtml}
          </div>
          ${isPending ? `
          <button class="btn btn-sm btn-ghost" onclick="addOrderItemRow()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加产品
          </button>
          ` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
            <div>订单类型: <span id="o_typeLabel" style="font-weight:700;color:${o.order_type==='multi'?'var(--warning)':'var(--primary)'}">${o.order_type==='multi'?'多品订单':'单品订单'}</span></div>
            <div style="font-size:18px;font-weight:800;">合计: <span style="color:var(--primary)">¥<span id="o_total">${parseFloat(o.amount).toFixed(2)}</span></span></div>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">收件人</label><input class="form-input" id="o_recipient" value="${o.recipient||''}" ${!isPending ? 'disabled' : ''}></div>
          <div class="form-group"><label class="form-label">电话</label><input class="form-input" id="o_phone" value="${o.phone||''}" ${!isPending ? 'disabled' : ''}></div>
        </div>
        <div class="form-group"><label class="form-label">地址</label><input class="form-input" id="o_address" value="${o.address||''}" ${!isPending ? 'disabled' : ''}></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">国家</label><input class="form-input" id="o_country" value="${o.country||''}" ${!isPending ? 'disabled' : ''}></div>
          <div class="form-group"><label class="form-label">备注</label><input class="form-input" id="o_note" value="${o.note||''}" ${!isPending ? 'disabled' : ''}></div>
        </div>
      </div>
      <div class="modal-footer">${footerButtons}</div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
  if (items.length === 0 && isPending) addOrderItemRow();
}

function getStatusLabel(status) {
  const map = {
    pending: '待审核', approved: '有货', out_of_stock: '缺货/待采购',
    purchased: '已采购', shipped: '已发货', cancelled: '已取消'
  };
  return map[status] || status;
}

let productCategoryFilter = '';
async function renderProducts() {
  const cats = await api('/api/categories?page=1&limit=1000');
  let topbarHtml = '';
  if (hasPerm('scrape_1688', 'write')) {
    topbarHtml += `<button class="btn scrape-1688-btn" onclick="open1688ScrapeModal()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:4px"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
      从1688采集
    </button>`;
  }
  if (hasPerm('products', 'write')) {
    topbarHtml += `<button class="btn btn-primary" onclick="openProductCreate()">+ 新增产品</button>`;
  }
  $('#topbarActions').innerHTML = topbarHtml;
  
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="toolbar">
        <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" placeholder="搜索 SKU / 商品名称..." id="productSearch" oninput="searchProducts()">
          </div>
          <select class="form-select" style="width:160px;border-radius:10px;padding:10px 14px;" id="productCatFilter" onchange="filterProductCategory()">
            <option value="">全部分类</option>
            ${(cats.items || []).map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
          <div style="width:140px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">库存状态</label>
            <select class="form-select" id="productStockFilter" style="padding:8px 12px;font-size:13px;" onchange="loadProducts()">
              <option value="">全部</option>
              <option value="in_stock">有货</option>
              <option value="low_stock">低库存</option>
              <option value="out_of_stock">缺货</option>
            </select>
          </div>
          <div style="width:120px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">最低价格</label>
            <input type="number" class="form-input" id="productPriceMin" placeholder="0" style="padding:8px 12px;font-size:13px;" oninput="loadProducts()">
          </div>
                    <div style="width:120px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">最低价格</label>
            <input type="number" class="form-input" id="productPriceMin" placeholder="0" style="padding:8px 12px;font-size:13px;" onchange="loadProducts()">
          </div>
          <div style="width:120px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">最高价格</label>
            <input type="number" class="form-input" id="productPriceMax" placeholder="∞" style="padding:8px 12px;font-size:13px;" onchange="loadProducts()">
          </div>
          <div style="width:140px;">
            <label style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;display:block;">来源</label>
            <select class="form-select" id="productSourceFilter" style="padding:8px 12px;font-size:13px;" onchange="loadProducts()">
              <option value="">全部</option>
              <option value="1688">1688</option>
              <option value="manual">手动</option>
            </select>
          </div>
          <button class="btn btn-sm btn-ghost" onclick="clearProductFilters()" style="margin-bottom:2px;">重置筛选</button>
        </div>
      </div>
      
      <div id="productBatchBar" style="display:none;margin-bottom:12px;padding:12px 16px;background:var(--primary-light);border-radius:12px;border:1px solid rgba(99,102,241,0.15);align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:12px;">
          <input type="checkbox" id="productSelectAll" onchange="toggleSelectAllProducts()" style="width:18px;height:18px;cursor:pointer;">
          <span style="font-size:13px;font-weight:600;">已选 <span id="productSelectedCount">0</span> 项</span>
        </div>
        <div style="display:flex;gap:8px;">
          <select class="form-select" id="batchCategorySelect" style="width:140px;font-size:12px;padding:6px 10px;">
            <option value="">选择分类...</option>
            ${(cats.items || []).map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
          <button class="btn btn-sm btn-primary" onclick="batchUpdateProductCategory()">调整分类</button>
          <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="batchDeleteProducts()">批量删除</button>
        </div>
      </div>
      
      <div class="card"><div id="productsTableWrap"></div><div id="productsPagination"></div></div>
    </div>
  `;
  await loadProducts();
}
function filterProductCategory() { productCategoryFilter = $('#productCatFilter').value; pageState.products.page = 1; loadProducts(); }

async function loadProducts() {
  const search = $('#productSearch')?.value || '';
  const stockStatus = $('#productStockFilter')?.value || '';
  const priceMin = $('#productPriceMin')?.value || '';
  const priceMax = $('#productPriceMax')?.value || '';
  const sourcePlatform = $('#productSourceFilter')?.value || '';
  
  const params = new URLSearchParams();
  if (productCategoryFilter) params.append('category_id', productCategoryFilter);
  if (search) params.append('search', search);
  if (stockStatus) params.append('stock_status', stockStatus);
  if (priceMin) params.append('price_min', priceMin);
  if (priceMax) params.append('price_max', priceMax);
  if (sourcePlatform) params.append('source_platform', sourcePlatform);
  params.append('page', pageState.products.page);
  params.append('limit', pageState.products.limit);
  
  const batchBar = $('#productBatchBar');
  if (batchBar) batchBar.style.display = 'none';
  const selectAll = $('#productSelectAll');
  if (selectAll) selectAll.checked = false;
  const selectAllTop = $('#productSelectAllTop');
  if (selectAllTop) selectAllTop.checked = false;
  
  try {
    const data = await api('/api/products?' + params.toString());
    const products = data.items || [];
    pageState.products.total = data.total || 0;
    pageState.products.pages = data.pages || 0;
    const cats = await api('/api/categories?page=1&limit=1000');
    const wrap = $('#productsTableWrap');
    if (products.length === 0) {
      wrap.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg><p>没有找到产品</p></div>';
      renderPagination('productsPagination', 'products', true);
      return;
    }
    wrap.innerHTML = `<table><thead><tr><th style="width:40px;"><input type="checkbox" id="productSelectAllTop" onchange="toggleSelectAllProducts()" style="cursor:pointer;"></th><th>图片</th><th>SKU</th><th>商品名称</th><th>分类</th><th>价格</th><th>库存</th><th>销量</th><th>操作</th></tr></thead><tbody>
    ${products.map((p, i) => {
      const cat = (cats.items || []).find(c => c.id === p.category_id);
      const images = JSON.parse(p.images || '[]');
      const thumbHtml = images.length > 0 
        ? `<img src="${getImageUrl(images[0])}" class="product-thumb" alt="" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\\'product-thumb-placeholder\\'>无图</div>'">`
        : `<div class="product-thumb-placeholder">无图</div>`;
      const sourceBadge = p.source_platform === '1688' 
        ? `<span class="source-badge" title="${p.source_url || ''}">1688</span>` 
        : '';
      const canEdit = hasPerm('products', 'write');
      const canDelete = hasPerm('products', 'admin');
      let actions = `<button class="btn btn-sm btn-ghost" onclick="openProductView('${p.id}')">查看</button>`;
      if (canEdit) {
        actions += `<button class="btn btn-sm btn-ghost" onclick="openProductEdit('${p.id}')">编辑</button>`;
      }
      if (canDelete) {
        actions += `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="deleteProduct('${p.id}')">删除</button>`;
      }
      return `<tr style="animation:fadeInUp 0.3s ease ${i*0.03}s both"><td><input type="checkbox" class="product-checkbox" data-id="${p.id}" onchange="updateProductSelection()"></td><td>${thumbHtml}</td><td class="text-mono">${p.sku}</td><td><div style="font-weight:600">${p.name_cn} ${sourceBadge}</div><div class="text-secondary" style="font-size:12px">${p.name_en || ''}</div></td><td>${cat ? cat.name : '-'}</td><td>¥${parseFloat(p.price).toFixed(2)}</td><td>${p.stock}</td><td>${p.sales}</td><td><div class="actions">${actions}</div></td></tr>`;
    }).join('')}
    </tbody></table>`;
    renderPagination('productsPagination', 'products', true);
  } catch (e) { $('#productsTableWrap').innerHTML = `<div class="empty"><p>加载失败: ${e.message}</p></div>`; }
}
function searchProducts() { clearTimeout(window._productSearchTimer); window._productSearchTimer = setTimeout(() => { pageState.products.page = 1; loadProducts(); }, 300); }

// 产品批量操作
function toggleSelectAllProducts() {
  const checked = $('#productSelectAll')?.checked || $('#productSelectAllTop')?.checked;
  $$('.product-checkbox').forEach(cb => cb.checked = checked);
  updateProductSelection();
}

function updateProductSelection() {
  const checked = $$('.product-checkbox:checked');
  const count = checked.length;
  $('#productSelectedCount').textContent = count;
  $('#productBatchBar').style.display = count > 0 ? 'flex' : 'none';
  const all = $$('.product-checkbox');
  const allChecked = count === all.length && count > 0;
  $('#productSelectAll').checked = allChecked;
  $('#productSelectAllTop').checked = allChecked;
}

function getSelectedProductIds() {
  return Array.from($$('.product-checkbox:checked')).map(cb => cb.dataset.id);
}

async function batchUpdateProductCategory() {
  const ids = getSelectedProductIds();
  if (!ids.length) return;
  const categoryId = $('#batchCategorySelect').value;
  if (!categoryId) { toast('请选择目标分类', 'warning'); return; }
  if (!hasPerm('products', 'write')) { toast('没有权限', 'error'); return; }
  if (!confirm(`确定将 ${ids.length} 个产品调整到所选分类？`)) return;
  try {
    const res = await api('/api/products/batch-update-category', {
      method: 'POST',
      body: JSON.stringify({ ids, category_id: categoryId })
    });
    toast(`已更新 ${res.updated} 个产品的分类`, 'success');
    loadProducts();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function batchDeleteProducts() {
  const ids = getSelectedProductIds();
  if (!ids.length) return;
  if (!hasPerm('products', 'admin')) { toast('需要管理员权限', 'error'); return; }
  if (!confirm(`确定批量删除 ${ids.length} 个产品？此操作不可恢复！`)) return;
  try {
    const res = await api('/api/products/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    });
    toast(`已删除 ${res.deleted} 个产品`, 'success');
    loadProducts();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

function clearProductFilters() {
  $('#productSearch').value = '';
  $('#productCatFilter').value = '';
  $('#productStockFilter').value = '';
  $('#productPriceMin').value = '';
  $('#productPriceMax').value = '';
  $('#productSourceFilter').value = '';
  productCategoryFilter = '';
  pageState.products.page = 1;
  renderProducts();
}

async function openProductCreate() {
  if (!hasPerm('products', 'write')) { toast('没有权限创建产品', 'error'); return; }
  const draft = await api('/api/products', {
    method: 'POST',
    body: JSON.stringify({
      sku: 'SKU-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      name_cn: '新产品',
      price: 0,
      stock: 0,
      sales: 0
    })
  });
  openProductEdit(draft.id, true);
}

async function openProductEdit(id, isNew = false, scrapeData = null) {
  if (!hasPerm('products', 'write')) { toast('没有权限编辑产品', 'error'); return; }
  const p = await api(`/api/products/${id}`);
  const cats = await api('/api/categories?page=1&limit=1000');
  $('#productModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'productModal'; modal.className = 'modal-backdrop';
  const title = isNew ? '新增产品' : '编辑产品';
  const cancelText = isNew ? '放弃创建' : '取消';
  const saveText = isNew ? '完成创建' : '保存';
  const cancelAction = isNew ? `cancelNewProduct('${p.id}')` : `closeModal('productModal')`;

  const is1688 = p.source_platform === '1688' || scrapeData;
  const attrs = JSON.parse(p.attributes || '[]');
  const skus = JSON.parse(p.sku_list || '[]');
  const detailImgs = JSON.parse(p.detail_images || '[]');

  const sourceHtml = is1688 ? `
    <div class="form-group" style="background:var(--bg);padding:16px;border-radius:12px;border:1px solid var(--border);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:12px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;">来源信息</span>
        <span class="source-badge">1688</span>
      </div>
      ${p.source_url ? `<a href="${p.source_url}" target="_blank" class="source-link">${p.source_url}</a>` : ''}
      ${scrapeData && scrapeData.price_range ? `<div style="margin-top:8px;font-size:12px;color:var(--text-secondary)">1688价格: <span style="color:var(--danger);font-weight:700">${scrapeData.price_range}</span></div>` : ''}
      ${scrapeData && scrapeData.company ? `<div style="margin-top:4px;font-size:12px;color:var(--text-secondary)">供应商: ${scrapeData.company}</div>` : ''}
    </div>
  ` : '';

  const attrHtml = `
    <div class="form-group">
      <label class="form-label">商品属性</label>
      <div id="attrEditList" style="display:flex;flex-direction:column;gap:10px;">
        ${attrs.map((a, idx) => `
          <div class="form-row" style="gap:10px;">
            <input class="form-input" style="font-size:12px;" value="${a.key || ''}" placeholder="属性名 (如: 颜色)">
            <input class="form-input" style="font-size:12px;" value="${a.value || ''}" placeholder="属性值 (如: 红色)">
            <button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:2px 10px;" onclick="this.closest('.form-row').remove()">✕</button>
          </div>
        `).join('')}
      </div>
      <button class="btn btn-sm btn-ghost" style="margin-top:10px;" onclick="addAttrRow()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        添加属性
      </button>
    </div>
  `;

  const skuHtml = `
    <div class="form-group">
      <label class="form-label">子SKU规格 <span class="text-secondary" style="font-weight:400">(如: 颜色;尺寸)</span></label>
      <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden;">
        <table style="width:100%;font-size:12px;border-collapse:collapse;">
          <thead style="background:var(--bg);">
            <tr><th style="padding:10px 14px;text-align:left;font-weight:700;">规格名称</th><th style="padding:10px 14px;text-align:left;font-weight:700;">价格</th><th style="padding:10px 14px;text-align:left;font-weight:700;">库存</th><th style="padding:10px 14px;text-align:left;font-weight:700;width:40px;"></th></tr>
          </thead>
          <tbody id="skuEditTable">
            ${skus.map((s, idx) => `
              <tr data-idx="${idx}">
                <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="${s.name || ''}" placeholder="如: 红色;XL"></td>
                <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="${s.price || ''}" placeholder="价格"></td>
                <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="${s.stock || ''}" placeholder="库存"></td>
                <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:2px 8px;" onclick="this.closest('tr').remove()">✕</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div style="padding:10px 14px;">
          <button class="btn btn-sm btn-ghost" onclick="addSkuRow()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加规格
          </button>
        </div>
      </div>
    </div>
  `;

  const detailImgHtml = detailImgs.length > 0 ? `
    <div class="form-group">
      <label class="form-label">详情页图片 (${detailImgs.length}张)</label>
      <div class="detail-img-grid">
        ${detailImgs.map(url => `<div class="detail-img-item"><img src="${url}" alt="" onerror="this.parentElement.style.display='none'"></div>`).join('')}
      </div>
    </div>
  ` : '';

  const stockAdjustHtml = hasPerm('stock', 'write') ? `
    <div class="form-group">
      <label class="form-label">库存调整</label>
      <div class="form-row">
        <input class="form-input" id="p_stockChange" type="number" placeholder="+10 或 -5">
        <input class="form-input" id="p_stockReason" placeholder="调整原因">
        <button class="btn btn-primary" onclick="adjustStock('${p.id}')">调整</button>
      </div>
      <div id="stockLogs" style="margin-top:14px"></div>
    </div>
  ` : '<div id="stockLogs" style="display:none"></div>';

  modal.innerHTML = `
    <div class="modal" style="max-width:720px;">
      <div class="modal-header">
        <div class="modal-title">${title}</div>
        <div class="modal-close" onclick="${cancelAction}">✕</div>
      </div>
      <div class="modal-body">
        <input type="hidden" id="p_id" value="${p.id}">
        <input type="hidden" id="p_isNew" value="${isNew ? '1' : ''}">
        ${sourceHtml}
        <div class="form-row">
          <div class="form-group"><label class="form-label">SKU</label><input class="form-input" id="p_sku" value="${p.sku}"></div>
          <div class="form-group"><label class="form-label">分类</label><select class="form-select" id="p_category">${(cats.items || []).map(c => `<option value="${c.id}" ${p.category_id===c.id?'selected':''}>${c.name}</option>`).join('')}</select></div>
        </div>
        <div class="form-group"><label class="form-label">中文标题</label><input class="form-input" id="p_name_cn" value="${p.name_cn||''}" placeholder="商品中文名称"></div>
        <div class="form-group"><label class="form-label">英文标题</label><input class="form-input" id="p_name_en" value="${p.name_en||''}" placeholder="Product English Name"></div>
        <div class="form-group"><label class="form-label">描述</label><textarea class="form-textarea" id="p_desc" placeholder="产品描述...">${p.description||''}</textarea></div>
        <div class="form-row-3">
          <div class="form-group"><label class="form-label">价格 (¥)</label><input class="form-input" id="p_price" type="number" step="0.01" value="${p.price}"></div>
          <div class="form-group"><label class="form-label">库存</label><input class="form-input" id="p_stock" type="number" value="${p.stock}" min="0"></div>
          <div class="form-group"><label class="form-label">销量</label><input class="form-input" id="p_sales" type="number" value="${p.sales}" min="0"></div>
        </div>
        ${attrHtml}
        ${skuHtml}
        <div class="form-group">
          <label class="form-label">产品图片 (最多9张)</label>
          <div style="margin-bottom:12px;">
            <label class="btn batch-upload-btn" style="font-size:12px;padding:8px 14px;border-radius:10px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              批量上传图片
              <input type="file" accept="image/*" multiple onchange="uploadImagesBatch('${p.id}', this)">
            </label>
            <span class="text-secondary" style="font-size:11px;margin-left:10px">支持多选，最多9张</span>
          </div>
          <div class="image-grid" id="p_imageGrid"></div>
        </div>
        ${detailImgHtml}
        ${stockAdjustHtml}
        <div class="form-group">
          <label class="form-label">修改记录</label>
          <div id="productLogs" style="margin-top:14px"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="${cancelAction}">${cancelText}</button>
        <button class="btn btn-primary" onclick="saveProduct()">${saveText}</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
  renderImageGrid('p_imageGrid', JSON.parse(p.images || '[]'), p.id);
  if (hasPerm('stock', 'write')) loadStockLogs(p.id);
  if (!isNew) loadProductLogs(p.id);
  else $('#productLogs').innerHTML = '<p class="text-secondary" style="font-size:12px">新建产品暂无修改记录</p>';
}

function renderImageGrid(gridId, images, productId) {
  const grid = $(`#${gridId}`);
  if (!grid) return;
  const slots = [];
  for (let i = 0; i < 9; i++) {
    if (i < images.length) {
      const imgUrl = getImageUrl(images[i]);
      slots.push(`<div class="image-slot has-image"><img src="${imgUrl}" alt=""><div class="remove-img" onclick="removeImage('${productId}', '${encodeURIComponent(images[i])}')">✕</div></div>`);
    } else {
      if (productId) {
        slots.push(`<div class="image-slot"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span style="font-size:11px;margin-top:4px">上传</span><input type="file" class="img-upload-input" accept="image/*" onchange="uploadImage('${productId}', this)"></div>`);
      } else {
        slots.push(`<div class="image-slot" style="cursor:default"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="opacity:0.3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span style="font-size:11px;margin-top:4px;opacity:0.5">先保存</span></div>`);
      }
    }
  }
  grid.innerHTML = slots.join('');
}

async function uploadImage(productId, input) {
  const file = input.files[0];
  if (!file) return;
  const form = new FormData();
  form.append('file', file);
  try {
    const res = await fetch(`${API}/api/products/${productId}/images`, { method: 'POST', body: form, headers: { 'X-Token': authToken } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || '上传失败');
    renderImageGrid('p_imageGrid', data.images, productId);
    toast('图片上传成功', 'success');
  } catch (e) { toast(e.message, 'error'); }
  input.value = '';
}

async function uploadImagesBatch(productId, input) {
  const files = Array.from(input.files);
  if (files.length === 0) return;
  const form = new FormData();
  files.forEach(f => form.append('files', f));
  try {
    const res = await fetch(`${API}/api/products/${productId}/images/batch`, { method: 'POST', body: form, headers: { 'X-Token': authToken } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || '上传失败');
    renderImageGrid('p_imageGrid', data.images, productId);
    toast(`成功上传 ${data.uploaded.length} 张图片`, 'success');
  } catch (e) { toast(e.message, 'error'); }
  input.value = '';
}

async function removeImage(productId, img) {
  img = decodeURIComponent(img);
  if (!confirm('删除此图片？')) return;
  try {
    if (img.startsWith('http://') || img.startsWith('https://')) {
      const p = await api(`/api/products/${productId}`);
      const images = JSON.parse(p.images || '[]');
      const newImages = images.filter(x => x !== img);
      await api(`/api/products/${productId}`, { 
        method: 'PUT', 
        body: JSON.stringify({ images: JSON.stringify(newImages) }) 
      });
      renderImageGrid('p_imageGrid', newImages, productId);
      toast('图片已移除', 'success');
    } else {
      const data = await api(`/api/products/${productId}/images/${img}`, { method: 'DELETE' });
      renderImageGrid('p_imageGrid', data.images, productId);
      toast('图片已删除', 'success');
    }
  } catch (e) { toast(e.message, 'error'); }
}

async function loadStockLogs(productId, containerId = 'stockLogs') {
  try {
    const params = new URLSearchParams();
    params.append('page', pageState.stockLogs.page);
    params.append('limit', pageState.stockLogs.limit);
    const data = await api(`/api/products/${productId}/stock-logs?${params.toString()}`);
    const logs = data.items || [];
    pageState.stockLogs.total = data.total || 0;
    pageState.stockLogs.pages = data.pages || 0;
    const container = $(`#${containerId}`);
    if (!container) return;
    if (logs.length === 0) { container.innerHTML = '<p class="text-secondary" style="font-size:12px">暂无库存记录</p>'; return; }
    container.innerHTML = logs.slice(0, 10).map(l => `<div class="stock-log"><span class="qty ${l.change_qty > 0 ? 'pos' : 'neg'}">${l.change_qty > 0 ? '+' : ''}${l.change_qty}</span><span>→ ${l.after_qty}</span><span class="time">${l.reason || '手动调整'} · ${formatDate(l.created_at)}</span></div>`).join('') + '<div id="stockLogsPagination"></div>';
    renderPagination('stockLogsPagination', 'stockLogs', true);
  } catch (e) { 
    const container = $(`#${containerId}`);
    if (container) container.innerHTML = '<p class="text-secondary">加载失败</p>'; 
  }
}

async function adjustStock(productId) {
  if (!hasPerm('stock', 'write')) { toast('没有权限调整库存', 'error'); return; }
  const change = parseInt($('#p_stockChange').value);
  const reason = $('#p_stockReason').value.trim();
  if (isNaN(change)) { toast('请输入调整数量', 'error'); return; }
  try {
    await api(`/api/products/${productId}/stock`, { method: 'POST', body: JSON.stringify({ change_qty: change, reason }) });
    toast('库存已调整', 'success');
    $('#p_stockChange').value = ''; $('#p_stockReason').value = '';
    const p = await api(`/api/products/${productId}`);
    $('#p_stock').value = p.stock;
    loadStockLogs(productId);
    if (currentPage === 'products') loadProducts();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function saveProduct() {
  const id = $('#p_id')?.value;
  const isNew = $('#p_isNew')?.value === '1';

  const skuRows = $$('#skuEditTable tr');
  const skuList = [];
  skuRows.forEach(row => {
    const inputs = row.querySelectorAll('input');
    if (inputs[0] && inputs[0].value.trim()) {
      skuList.push({
        name: inputs[0].value.trim(),
        price: inputs[1] ? inputs[1].value.trim() : '',
        stock: inputs[2] ? inputs[2].value.trim() : ''
      });
    }
  });

  const attrRows = $$('#attrEditList .form-row');
  const attrList = [];
  attrRows.forEach(row => {
    const inputs = row.querySelectorAll('input');
    if (inputs[0] && inputs[0].value.trim()) {
      attrList.push({
        key: inputs[0].value.trim(),
        value: inputs[1] ? inputs[1].value.trim() : ''
      });
    }
  });

  const payload = {
    sku: $('#p_sku').value.trim(), name_cn: $('#p_name_cn').value.trim(),
    name_en: $('#p_name_en').value.trim(), description: $('#p_desc').value.trim(),
    category_id: $('#p_category').value, price: parseFloat($('#p_price').value) || 0,
    stock: parseInt($('#p_stock').value) || 0, sales: parseInt($('#p_sales').value) || 0,
    sku_list: JSON.stringify(skuList),
    attributes: JSON.stringify(attrList)
  };
  if (!payload.sku || !payload.name_cn) { toast('请填写 SKU 和中文标题', 'error'); return; }
  try {
    await api(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    toast(isNew ? '产品创建完成' : '产品已更新', 'success');
    closeModal('productModal');
    loadProducts();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

function addSkuRow() {
  const tbody = $('#skuEditTable');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="" placeholder="如: 红色;XL"></td>
    <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="" placeholder="价格"></td>
    <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><input class="form-input" style="font-size:12px;padding:5px 10px;" value="" placeholder="库存"></td>
    <td style="padding:8px 14px;border-bottom:1px solid var(--border);"><button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:2px 8px;" onclick="this.closest('tr').remove()">✕</button></td>
  `;
  tbody.appendChild(tr);
}

function addAttrRow() {
  const list = $('#attrEditList');
  if (!list) return;
  const div = document.createElement('div');
  div.className = 'form-row';
  div.style = 'gap:10px;';
  div.innerHTML = `
    <input class="form-input" style="font-size:12px;" value="" placeholder="属性名 (如: 颜色)">
    <input class="form-input" style="font-size:12px;" value="" placeholder="属性值 (如: 红色)">
    <button class="btn btn-sm btn-ghost" style="color:var(--danger);padding:2px 10px;" onclick="this.closest('.form-row').remove()">✕</button>
  `;
  list.appendChild(div);
}

async function cancelNewProduct(id) {
  if (!confirm('确定放弃创建此产品？')) return;
  try {
    await api(`/api/products/${id}`, { method: 'DELETE' });
    closeModal('productModal');
    loadProducts();
    if (currentPage === 'dashboard') renderDashboard();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteProduct(id) {
  if (!hasPerm('products', 'admin')) { toast('没有权限删除产品', 'error'); return; }
  if (!confirm('确定删除此产品？')) return;
  try { await api(`/api/products/${id}`, { method: 'DELETE' }); toast('产品已删除', 'success'); loadProducts(); if (currentPage === 'dashboard') renderDashboard(); }
  catch (e) { toast(e.message, 'error'); }
}

async function openProductView(id) {
  if (!hasPerm('products', 'read')) { toast('没有权限查看产品', 'error'); return; }
  const p = await api(`/api/products/${id}`);
  const cats = await api('/api/categories?page=1&limit=1000');
  const cat = (cats.items || []).find(c => c.id === p.category_id);
  const images = JSON.parse(p.images || '[]');
  const attrs = JSON.parse(p.attributes || '[]');
  const skus = JSON.parse(p.sku_list || '[]');
  const detailImgs = JSON.parse(p.detail_images || '[]');
  const is1688 = p.source_platform === '1688';

  $('#productModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'productModal'; modal.className = 'modal-backdrop';

  let imagesHtml = '';
  if (images.length > 0) {
    imagesHtml = `<div style="display:grid;grid-template-columns:repeat(${Math.min(images.length, 3)}, 1fr);gap:10px;margin-bottom:20px;">${images.map(img => `<div style="aspect-ratio:1;border-radius:12px;overflow:hidden;border:1px solid var(--border);box-shadow:var(--shadow);"><img src="${getImageUrl(img)}" style="width:100%;height:100%;object-fit:cover;transition:transform 0.3s;" onerror="this.style.display='none'" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'"></div>`).join('')}</div>`;
  } else {
    imagesHtml = '<p class="text-secondary" style="margin-bottom:20px;font-size:12px;">暂无图片</p>';
  }

  const sourceHtml = is1688 ? `
    <div style="background:var(--bg);border-radius:12px;padding:14px;margin-bottom:20px;border:1px solid var(--border);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:12px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;">来源信息</span>
        <span class="source-badge">1688</span>
      </div>
      ${p.source_url ? `<a href="${p.source_url}" target="_blank" class="source-link">${p.source_url}</a>` : ''}
    </div>
  ` : '';

  const attrHtml = attrs.length > 0 ? `
    <div style="margin-bottom:20px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px;">商品属性</div>
      <div class="attr-grid">
        ${attrs.map(a => `<div class="attr-item"><span class="attr-key">${a.key}</span><span class="attr-val">${a.value}</span></div>`).join('')}
      </div>
    </div>
  ` : '';

  const skuHtml = skus.length > 0 ? `
    <div style="margin-bottom:20px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px;">SKU规格 (${skus.length}种)</div>
      <div style="max-height:200px;overflow-y:auto;border:1px solid var(--border);border-radius:12px;">
        <table class="sku-table">
          <thead><tr><th>规格</th><th>价格</th><th>库存</th></tr></thead>
          <tbody>
            ${skus.map(s => `<tr><td>${s.name}</td><td>${s.price || '-'}</td><td>${s.stock || '-'}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  ` : '';

  const detailImgHtml = detailImgs.length > 0 ? `
    <div style="margin-bottom:20px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px;">详情页图片 (${detailImgs.length}张)</div>
      <div class="detail-img-grid">
        ${detailImgs.map(url => `<div class="detail-img-item"><img src="${url}" alt="" onerror="this.parentElement.style.display='none'"></div>`).join('')}
      </div>
    </div>
  ` : '';

  const editBtnHtml = hasPerm('products', 'write') 
    ? `<button class="btn btn-primary" onclick="closeModal('productModal');setTimeout(()=>openProductEdit('${p.id}'),100)">编辑</button>`
    : '';

  modal.innerHTML = `
    <div class="modal" style="max-width:720px;">
      <div class="modal-header">
        <div class="modal-title">产品详情</div>
        <div class="modal-close" onclick="closeModal('productModal')">✕</div>
      </div>
      <div class="modal-body">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px;">
          <div>
            <div style="font-size:20px;font-weight:800;">${p.name_cn}</div>
            <div class="text-secondary" style="font-size:13px;">${p.name_en || ''}</div>
            <div class="text-mono" style="font-size:12px;margin-top:6px;color:var(--text-secondary);">${p.sku}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:28px;font-weight:800;color:var(--primary);letter-spacing:-1px;">¥${parseFloat(p.price).toFixed(2)}</div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">库存: ${p.stock} &nbsp; 销量: ${p.sales}</div>
          </div>
        </div>
        <div style="margin-bottom:10px;"><span class="badge badge-approved">${cat ? cat.name : '未分类'}</span></div>
        ${sourceHtml}
        ${imagesHtml}
        <div style="background:var(--bg);border-radius:12px;padding:14px;margin-bottom:20px;border:1px solid var(--border);">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px;">产品描述</div>
          <div style="font-size:13px;line-height:1.7;">${p.description || '<span class="text-secondary">无描述</span>'}</div>
        </div>
        ${attrHtml}
        ${skuHtml}
        ${detailImgHtml}
        <div style="margin-bottom:20px;">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px;">库存记录</div>
          <div id="viewStockLogs"></div>
        </div>
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px;">修改记录</div>
          <div id="viewProductLogs"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal('productModal')">关闭</button>
        ${editBtnHtml}
      </div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
  loadStockLogs(p.id, 'viewStockLogs');
  loadProductLogs(p.id, 'viewProductLogs');
}

async function loadProductLogs(productId, containerId = 'productLogs') {
  try {
    const params = new URLSearchParams();
    params.append('page', pageState.productLogs.page);
    params.append('limit', pageState.productLogs.limit);
    const data = await api(`/api/products/${productId}/logs?${params.toString()}`);
    const logs = data.items || [];
    pageState.productLogs.total = data.total || 0;
    pageState.productLogs.pages = data.pages || 0;
    const container = $(`#${containerId}`);
    if (!container) return;
    if (logs.length === 0) { container.innerHTML = '<p class="text-secondary" style="font-size:12px">暂无修改记录</p>'; return; }
    const fieldLabels = { sku: 'SKU', name_cn: '中文标题', name_en: '英文标题', description: '描述', category_id: '分类', price: '价格', stock: '库存', sales: '销量', images: '图片' };
    container.innerHTML = logs.map(l => {
      const label = fieldLabels[l.field_name] || l.field_name;
      return `<div class="stock-log"><span style="font-weight:700;color:var(--text);">${label}</span><span style="color:var(--text-secondary);text-decoration:line-through;margin:0 4px;">${l.old_value || '空'}</span><span style="color:var(--primary);font-weight:700;">→ ${l.new_value || '空'}</span><span class="time">${l.changed_by} · ${formatDate(l.changed_at)}</span></div>`;
    }).join('') + '<div id="productLogsPagination"></div>';
    renderPagination('productLogsPagination', 'productLogs', true);
  } catch (e) { 
    const container = $(`#${containerId}`);
    if (container) container.innerHTML = '<p class="text-secondary">加载失败</p>'; 
  }
}

async function renderCategories() {
  if (!hasPerm('categories', 'read')) {
    $('#contentArea').innerHTML = '<div class="empty"><p>没有权限查看分类</p></div>';
    return;
  }
  if (hasPerm('categories', 'admin')) {
    $('#topbarActions').innerHTML = `<button class="btn btn-primary" onclick="openCategoryModal()">+ 新增分类</button>`;
  } else {
    $('#topbarActions').innerHTML = '';
  }
  const data = await api(`/api/categories?page=${pageState.categories.page}&limit=${pageState.categories.limit}`);
  const cats = data.items || [];
  pageState.categories.total = data.total || 0;
  pageState.categories.pages = data.pages || 0;
  
  const canAdmin = hasPerm('categories', 'admin');
  
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="card">
        <div class="card-header"><div class="card-title">分类列表</div></div>
        <div class="card-body">
          ${cats.length === 0 ? '<div class="empty">暂无分类</div>' : `
            <div style="display:flex;flex-direction:column;gap:10px">
              ${cats.map((c, i) => {
                let actions = '';
                if (canAdmin) {
                  actions = `<div class="category-actions"><button class="btn btn-sm btn-ghost" onclick="editCategory('${c.id}', '${c.name}')">编辑</button><button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="deleteCategory('${c.id}')">删除</button></div>`;
                }
                return `<div class="category-item" style="animation:fadeInUp 0.3s ease ${i*0.05}s both"><span class="category-name">${c.name}</span>${actions}</div>`;
              }).join('')}
            </div>
          `}
          <div id="categoriesPagination"></div>
        </div>
      </div>
    </div>
  `;
  renderPagination('categoriesPagination', 'categories', true);
}

function openCategoryModal() {
  if (!hasPerm('categories', 'admin')) { toast('没有权限创建分类', 'error'); return; }
  const name = prompt('输入分类名称:');
  if (!name) return;
  api('/api/categories', { method: 'POST', body: JSON.stringify({ name, sort_order: 0 }) })
    .then(() => { toast('分类已创建', 'success'); renderCategories(); })
    .catch(e => toast(e.message, 'error'));
}

function editCategory(id, currentName) {
  if (!hasPerm('categories', 'admin')) { toast('没有权限编辑分类', 'error'); return; }
  const name = prompt('修改分类名称:', currentName);
  if (!name || name === currentName) return;
  api(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name, sort_order: 0 }) })
    .then(() => { toast('分类已更新', 'success'); renderCategories(); })
    .catch(e => toast(e.message, 'error'));
}

async function deleteCategory(id) {
  if (!hasPerm('categories', 'admin')) { toast('没有权限删除分类', 'error'); return; }
  if (!confirm('确定删除此分类？关联产品将变为无分类。')) return;
  try { await api(`/api/categories/${id}`, { method: 'DELETE' }); toast('分类已删除', 'success'); renderCategories(); }
  catch (e) { toast(e.message, 'error'); }
}

const ROLE_LABELS = {
  admin: '管理员',
  user: '普通用户',
  sales: '销售',
  purchasing: '采购',
  developer: '开发'
};

async function renderUsers() {
  if (!hasPerm('users', 'admin')) {
    $('#contentArea').innerHTML = '<div class="empty"><p>没有权限查看用户列表</p></div>';
    return;
  }
  $('#topbarActions').innerHTML = `<button class="btn btn-primary" onclick="openUserCreateModal()">+ 添加用户</button>`;
  const data = await api(`/api/users?page=${pageState.users.page}&limit=${pageState.users.limit}`);
  const users = data.items || [];
  pageState.users.total = data.total || 0;
  pageState.users.pages = data.pages || 0;
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="card">
        <div class="card-header"><div class="card-title">用户列表</div></div>
        <div class="card-body">
          ${users.length === 0 ? '<div class="empty">暂无用户</div>' : `
            <div>
              ${users.map((u, i) => `<div class="user-table-row" style="animation:fadeInUp 0.3s ease ${i*0.05}s both;align-items:flex-start;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;width:100%;align-items:center">
                  <div><div style="font-weight:700">${u.username}</div><div class="text-secondary" style="font-size:12px">${ROLE_LABELS[u.role] || u.role} · ${formatDate(u.created_at)}</div></div>
                  <div style="display:flex;gap:10px;align-items:center">
                    ${u.username !== authUser.username ? `
                      <select class="form-select" style="width:110px;font-size:12px;padding:6px 10px;border-radius:10px;" onchange="updateUserRole('${u.id}', this.value)">
                        <option value="sales" ${u.role === 'sales' ? 'selected' : ''}>销售</option>
                        <option value="purchasing" ${u.role === 'purchasing' ? 'selected' : ''}>采购</option>
                        <option value="developer" ${u.role === 'developer' ? 'selected' : ''}>开发</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>管理员</option>
                      </select>
                      <button class="btn btn-sm btn-ghost" onclick="openUserPermissionsModal('${u.id}', '${u.username}', ${JSON.stringify(u.permissions || {}).replace(/"/g, '&quot;')})">权限</button>
                      <button class="btn btn-sm btn-ghost" onclick="viewUserLogs('${u.id}', '${u.username}')">日志</button>
                      <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="deleteUser('${u.id}')">删除</button>
                    ` : '<span class="badge badge-approved" style="font-size:11px">当前用户</span>'}
                  </div>
                </div>
              </div>`).join('')}
            </div>
          `}
          <div id="usersPagination"></div>
        </div>
      </div>
    </div>
  `;
  renderPagination('usersPagination', 'users', true);
}

async function deleteUser(id) {
  if (!hasPerm('users', 'admin')) { toast('没有权限删除用户', 'error'); return; }
  if (!confirm('确定删除此用户？')) return;
  try { await api(`/api/users/${id}`, { method: 'DELETE' }); toast('用户已删除', 'success'); renderUsers(); }
  catch (e) { toast(e.message, 'error'); }
}

function openUserCreateModal() {
  if (!hasPerm('users', 'admin')) { toast('没有权限添加用户', 'error'); return; }
  $('#userModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'userModal'; modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header"><div class="modal-title">添加用户</div><div class="modal-close" onclick="closeModal('userModal')">✕</div></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">用户名</label><input class="form-input" id="u_username" placeholder="输入用户名"></div>
        <div class="form-group"><label class="form-label">密码</label><input class="form-input" id="u_password" type="password" placeholder="输入密码"></div>
        <div class="form-group"><label class="form-label">角色</label><select class="form-select" id="u_role">
          <option value="sales">销售</option>
          <option value="purchasing">采购</option>
          <option value="developer">开发</option>
          <option value="admin">管理员</option>
        </select></div>
      </div>
      <div class="modal-footer"><button class="btn" onclick="closeModal('userModal')">取消</button><button class="btn btn-primary" onclick="saveUser()">保存</button></div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
}

async function saveUser() {
  if (!hasPerm('users', 'admin')) { toast('没有权限添加用户', 'error'); return; }
  const username = $('#u_username').value.trim();
  const password = $('#u_password').value;
  const role = $('#u_role').value;
  if (!username || !password) { toast('请填写用户名和密码', 'error'); return; }
  try {
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ username, password, role }) });
    toast('用户已添加', 'success');
    closeModal('userModal');
    renderUsers();
  } catch (e) { toast(e.message, 'error'); }
}

async function updateUserRole(userId, newRole) {
  if (!hasPerm('users', 'admin')) { toast('没有权限修改用户角色', 'error'); return; }
  if (!confirm('确定修改此用户角色？权限将重置为角色默认值。')) return;
  try {
    await api(`/api/users/${userId}`, { method: 'PUT', body: JSON.stringify({ role: newRole }) });
    toast('角色已更新', 'success');
    renderUsers();
  } catch (e) { toast(e.message, 'error'); renderUsers(); }
}

function openUserPermissionsModal(userId, username, currentPermissions) {
  if (!hasPerm('users', 'admin')) { toast('没有权限修改用户权限', 'error'); return; }
  const modules = [
    { key: 'orders', label: '订单管理' },
    { key: 'products', label: '产品管理' },
    { key: 'categories', label: '分类管理' },
    { key: 'users', label: '用户管理' },
    { key: 'stock', label: '库存管理' },
    { key: 'audit_logs', label: '操作日志' },
    { key: 'stats', label: '统计数据' },
    { key: 'scrape_1688', label: '1688采集' },
    { key: 'system', label: '系统设置' }
  ];
  const levels = [
    { key: 'none', label: '无权限' },
    { key: 'read', label: '只读' },
    { key: 'write', label: '读写' },
    { key: 'admin', label: '管理' }
  ];
  
  $('#permModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'permModal'; modal.className = 'modal-backdrop';
  
  const rows = modules.map(m => {
    const current = (currentPermissions && currentPermissions[m.key]) || 'none';
    return `
      <div class="perm-matrix-row">
        <div class="perm-matrix-label">${m.label}</div>
        <select class="form-select perm-matrix-select perm-level-select" data-module="${m.key}">
          ${levels.map(l => `<option value="${l.key}" ${current === l.key ? 'selected' : ''}>${l.label}</option>`).join('')}
        </select>
      </div>
    `;
  }).join('');
  
  modal.innerHTML = `
    <div class="modal" style="max-width:520px;">
      <div class="modal-header">
        <div class="modal-title">${username} - 权限设置</div>
        <div class="modal-close" onclick="closeModal('permModal')">✕</div>
      </div>
      <div class="modal-body">
        <p class="text-secondary" style="font-size:12px;margin-bottom:16px;">为每个模块设置权限级别，保存后立即生效。</p>
        ${rows}
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal('permModal')">取消</button>
        <button class="btn btn-primary" onclick="saveUserPermissions('${userId}')">保存权限</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
}

async function saveUserPermissions(userId) {
  if (!hasPerm('users', 'admin')) { toast('没有权限修改用户权限', 'error'); return; }
  const selects = $$('.perm-level-select');
  const permissions = {};
  selects.forEach(s => {
    permissions[s.dataset.module] = s.value;
  });
  try {
    await api(`/api/users/${userId}/permissions`, { 
      method: 'PUT', 
      body: JSON.stringify({ permissions }) 
    });
    toast('权限已更新', 'success');
    closeModal('permModal');
    renderUsers();
  } catch (e) { toast(e.message, 'error'); }
}

async function viewUserLogs(userId, username) {
  if (!hasPerm('audit_logs', 'read')) { toast('没有权限查看操作日志', 'error'); return; }
  try {
    const data = await api(`/api/audit-logs/user/${userId}?page=${pageState.auditLogs.page}&limit=${pageState.auditLogs.limit}`);
    const logs = data.items || [];
    pageState.auditLogs.total = data.total || 0;
    pageState.auditLogs.pages = data.pages || 0;
    $('#auditLogModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'auditLogModal'; modal.className = 'modal-backdrop';

    const actionLabels = {
      create: '创建', update: '更新', delete: '删除',
      upload_image: '上传图片', delete_image: '删除图片',
      adjust_stock: '调整库存', export: '导出数据', import: '导入数据'
    };
    const entityLabels = {
      order: '订单', product: '产品', category: '分类',
      user: '用户', system: '系统'
    };

    let logsHtml = '';
    if (logs.length === 0) {
      logsHtml = '<div class="audit-log-empty">该用户暂无操作记录</div>';
    } else {
      logsHtml = logs.map((l, i) => {
        const action = actionLabels[l.action] || l.action;
        const entity = entityLabels[l.entity_type] || l.entity_type;
        const actionClass = l.action === 'delete' ? 'delete' : (l.action === 'create' ? 'create' : 'update');
        let detailsHtml = '';
        try {
          const details = JSON.parse(l.details || '{}');
          detailsHtml = Object.entries(details).map(([k, v]) => {
            if (typeof v === 'object') return `${k}: ${JSON.stringify(v)}`;
            return `${k}: ${v}`;
          }).join(' | ');
        } catch { detailsHtml = l.details || ''; }
        return `
          <div class="audit-log-item ${actionClass}" style="animation:fadeInUp 0.3s ease ${i*0.03}s both">
            <div class="audit-log-header">
              <span><span class="audit-log-action">${action}</span> <span style="color:var(--text-secondary)">${entity}</span></span>
              <span class="audit-log-time">${formatDate(l.created_at)}</span>
            </div>
            <div class="audit-log-entity">对象ID: <span class="text-mono">${l.entity_id || '-'}</span></div>
            ${detailsHtml ? `<div class="audit-log-details">${detailsHtml}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    modal.innerHTML = `
      <div class="modal" style="max-width:680px;">
        <div class="modal-header">
          <div class="modal-title">${username} 的操作日志</div>
          <div class="modal-close" onclick="closeModal('auditLogModal')">✕</div>
        </div>
        <div class="modal-body" style="max-height:60vh;overflow-y:auto;">
          ${logsHtml}
          <div id="auditLogsPagination"></div>
        </div>
        <div class="modal-footer">
          <button class="btn" onclick="closeModal('auditLogModal')">关闭</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add('active'));
    renderPagination('auditLogsPagination', 'auditLogs', true);
  } catch (e) { toast(e.message, 'error'); }
}

function open1688ScrapeModal() {
  if (!hasPerm('scrape_1688', 'write')) { toast('没有权限使用1688采集功能', 'error'); return; }
  $('#scrape1688Modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'scrape1688Modal'; modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header"><div class="modal-title">从1688采集产品</div><div class="modal-close" onclick="closeModal('scrape1688Modal')">✕</div></div>
      <div class="modal-body">
        <div class="form-group">
          <label class="form-label">1688商品链接</label>
          <input class="form-input" id="scrapeUrl" placeholder="https://detail.1688.com/offer/xxxxxx.html">
          <p class="text-secondary" style="font-size:12px;margin-top:8px">支持 detail.1688.com 的商品详情页链接</p>
        </div>
        <div id="scrapeResult" style="display:none"></div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal('scrape1688Modal')">取消</button>
        <button class="btn btn-primary" id="scrapeBtn" onclick="doScrape1688()">开始采集</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));
}

async function doScrape1688() {
  if (!hasPerm('scrape_1688', 'write')) { toast('没有权限使用1688采集功能', 'error'); return; }
  const url = $('#scrapeUrl').value.trim();
  if (!url) { toast('请输入1688商品链接', 'error'); return; }
  if (!url.includes('1688.com')) { toast('请输入有效的1688链接', 'error'); return; }

  $('#scrapeBtn').disabled = true;
  $('#scrapeBtn').innerHTML = '<span class="loading loading-sm" style="margin-right:8px"></span>采集中...';

  try {
    const data = await api('/api/products/scrape-1688', { method: 'POST', body: JSON.stringify({ url }) });

    if (data.error) {
      toast('采集出错: ' + data.error, 'error');
      $('#scrapeBtn').disabled = false;
      $('#scrapeBtn').innerHTML = '重新采集';
      return;
    }

    if (!data.title) {
      toast('未能识别商品信息，请检查链接是否正确', 'error');
      $('#scrapeBtn').disabled = false;
      $('#scrapeBtn').innerHTML = '重新采集';
      return;
    }

    const draft = await api('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        sku: '1688-' + data.item_id,
        name_cn: data.title || '1688商品-' + data.item_id,
        name_en: '',
        description: data.title || '',
        price: 0,
        stock: 0,
        source_url: data.url,
        source_platform: '1688',
        attributes: JSON.stringify(data.attributes || []),
        sku_list: JSON.stringify(data.sku_list || []),
        detail_images: JSON.stringify(data.detail_images || []),
        images: JSON.stringify(data.main_images || [])
      })
    });

    closeModal('scrape1688Modal');
    toast('采集成功，正在打开编辑...', 'success');
    openProductEdit(draft.id, true, data);

  } catch (e) {
    toast(e.message, 'error');
    $('#scrapeBtn').disabled = false;
    $('#scrapeBtn').innerHTML = '重新采集';
  }
}

function renderSettings() {
  $('#contentArea').innerHTML = `
    <div class="page-content">
      <div class="grid grid-2">
        <div class="card animate-fade-in-up stagger-1">
          <div class="card-header"><div class="card-title">界面主题</div></div>
          <div class="card-body">
            <p class="text-secondary" style="margin-bottom:20px">选择您喜欢的配色方案</p>
            <div class="theme-selector">
              ${Object.keys(THEMES).map(name => {
                const t = THEMES[name];
                const active = getCurrentTheme() === name ? 'active' : '';
                return `<div class="theme-option ${active}" data-name="${name}" onclick="applyTheme('${name}'); renderSettings();" style="background:${t['--primary']}" title="${name}"></div>`;
              }).join('')}
            </div>
            <div style="margin-top:24px;display:flex;gap:16px;font-size:12px;color:var(--text-secondary);text-transform:capitalize;">
              ${Object.keys(THEMES).map(n => `<span>${n}</span>`).join(' · ')}
            </div>
          </div>
        </div>
        <div class="card animate-fade-in-up stagger-2">
          <div class="card-header"><div class="card-title">数据管理</div></div>
          <div class="card-body">
            <p class="text-secondary" style="margin-bottom:20px">数据保存在后端 SQLite 数据库中。${hasPerm('system', 'admin') ? '管理员可导出/导入全部数据。' : '请联系管理员进行备份。'}</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${hasPerm('system', 'admin') ? `
                <button class="btn btn-primary" onclick="exportData()">导出 JSON 备份</button>
                <label class="btn" style="position:relative;overflow:hidden;border-radius:10px;">
                  <input type="file" accept=".json" style="position:absolute;inset:0;opacity:0;cursor:pointer" onchange="importData(this)">
                  导入 JSON 恢复
                </label>
                <button class="btn btn-danger" onclick="clearData()">清空所有数据</button>
              ` : '<span class="text-secondary">需要管理员权限</span>'}
            </div>
          </div>
        </div>
        <div class="card animate-fade-in-up stagger-3" style="grid-column:1/-1">
          <div class="card-header"><div class="card-title">关于</div></div>
          <div class="card-body">
            <p style="font-size:16px;font-weight:700;">KOH ERP v2.2</p>
            <p class="text-secondary" style="margin-top:10px;line-height:1.7">FastAPI + SQLite 后端，前端通过 AJAX 调用 REST API。支持 JWT 登录、RBAC 权限、多主题配色、多产品订单、自动缺货判断、订单流程图、产品缩略图、操作审计日志、订单库存联动、分页、批量操作。</p>
            <p class="text-secondary" style="margin-top:10px">当前用户: <strong style="color:var(--text)">${authUser.username}</strong> (${authUser.role === 'admin' ? '管理员' : '普通用户'})</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function exportData() {
  if (!hasPerm('system', 'admin')) { toast('没有权限导出数据', 'error'); return; }
  const data = await api('/api/export');
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'erp_backup_' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  URL.revokeObjectURL(url);
  toast('数据已导出', 'success');
}

async function importData(input) {
  if (!hasPerm('system', 'admin')) { toast('没有权限导入数据', 'error'); return; }
  const file = input.files[0];
  if (!file) return;
  const text = await file.text();
  try {
    const data = JSON.parse(text);
    await api('/api/import', { method: 'POST', body: JSON.stringify(data) });
    toast('数据已恢复', 'success');
    renderPage(currentPage);
  } catch (e) { toast(e.message || '导入失败', 'error'); }
  input.value = '';
}

async function clearData() {
  if (!hasPerm('system', 'admin')) { toast('没有权限清空数据', 'error'); return; }
  if (!confirm('确定清空所有数据？此操作不可恢复！')) return;
  try {
    await api('/api/import', { method: 'POST', body: JSON.stringify({ orders: [], products: [], categories: [], stock_logs: [], users: [], audit_logs: [] }) });
    toast('数据已清空', 'success');
    renderPage(currentPage);
  } catch (e) { toast(e.message, 'error'); }
}

document.addEventListener('DOMContentLoaded', async () => {
  applyTheme(getCurrentTheme());
  if (authToken && await checkAuth()) {
    enterApp();
  } else {
    $('#loginPage').classList.remove('hidden');
    $('#app').classList.add('hidden');
  }
});
// =====================================================================
// 📊 KOH ERP v2.2 - 前端智能渲染引擎（请直接追加在 index.html 的 script 尾部）
// =====================================================================

async function loadAdvancedDashboard() {
  try {
    // 1. 同步加载后端近 7 日销售趋势与爆款排行数据
    const res = await api('/api/stats/advanced-dashboard');
    if (!res) return;

    // 2. 自动化触发全货品安全库存水位扫描
    await checkGlobalStockAlerts();

    const container = document.getElementById('content');
    // 如果当前处于统计视图(stats)，则无缝重构为可视化奢华大屏
    if (currentPage === 'stats') {
      let topProductsHtml = res.top_products.map((p, index) => {
        // 计算相对占比高度
        const maxQty = res.top_products[0]?.qty || 1;
        const percent = (p.qty / maxQty) * 100;
        return `
          <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
              <span style="font-weight: 600;">TOP ${index + 1}: ${p.name}</span>
              <span style="color: var(--text-secondary);">已售 ${p.qty} 件 | 营收 ￥${p.revenue.toFixed(2)}</span>
            </div>
            <div class="glass-progress-bar">
              <div class="glass-progress-fill" style="width: ${percent}%"></div>
            </div>
          </div>
        `;
      }).join('');

      // 无损插入更漂亮的交互组件，保留原有统计页数据的同时，拓展可视化边界
      const dashboardAddon = document.createElement('div');
      dashboardAddon.className = 'stats-advanced-grid animate-fade-in-up';
      dashboardAddon.innerHTML = `
        <div class="card hover-lift" style="padding: 24px;">
          <div class="card-title" style="margin-bottom: 20px;">📈 近期经营趋势追踪 (7日流水动态)</div>
          <div style="display: flex; align-items: flex-end; gap: 12px; height: 180px; padding-top: 20px; border-bottom: 2px solid var(--border);">
            ${res.trends.map(t => {
              const maxTotal = Math.max(...res.trends.map(x => x.total)) || 1;
              const heightHeight = (t.total / maxTotal) * 120 + 20;
              return `
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px;">
                  <div style="font-size: 10px; font-weight:700; color: var(--primary);">￥${t.total.toFixed(0)}</div>
                  <div style="width: 100%; max-width: 32px; height: ${heightHeight}px; background: linear-gradient(to top, var(--primary), #8b5cf6); border-radius: 6px 6px 0 0; opacity: 0.85; transition: all 0.3s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.85'"></div>
                  <div style="font-size: 11px; color: var(--text-secondary); transform: scale(0.9); white-space: nowrap;">${t.date.slice(5)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        <div class="card hover-lift" style="padding: 24px;">
          <div class="card-title" style="margin-bottom: 20px;">🏆 核心爆款销货热盘排行</div>
          <div>${topProductsHtml || '<p style="color:var(--text-secondary);font-size:13px;">暂无订单出货数据</p>'}</div>
        </div>
      `;
      container.appendChild(dashboardAddon);
    }
  } catch (e) {
    console.error("加载高级看板失败", e);
  }
}

async function checkGlobalStockAlerts() {
  try {
    // 智能抓取库存小于 8 件的商品进行静默排查
    const lowStockItems = await api('/api/stock/low-alerts?threshold=8');
    const banner = document.getElementById('stock-alert-banner');
    if (lowStockItems && lowStockItems.length > 0) {
      if (banner) {
        document.getElementById('stock-alert-msg').innerText = 
          `库存熔断预警：有 ${lowStockItems.length} 个爆款商品（如 SKU: ${lowStockItems[0].sku} 等）当前库存极度危险，请及时采购补货！`;
        banner.style.display = 'block';
      }
    } else {
      if (banner) banner.style.display = 'none';
    }
  } catch(e) {
    console.error("库存预警扫描中断", e);
  }
}

// 挂载到您原有的单页渲染钩子(renderPage)中，在渲染 stats 模块后顺带激活大屏
const originalRenderPage = window.renderPage;
if (typeof originalRenderPage === 'function') {
  window.renderPage = async function(page) {
    await originalRenderPage(page);
    if (page === 'stats') {
      setTimeout(loadAdvancedDashboard, 100);
    }
  };
} else {
  // 定时执行轮询，确保系统右上角预警指示灯永不熄灭
  setInterval(checkGlobalStockAlerts, 30000);
}