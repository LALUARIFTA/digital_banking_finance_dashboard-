import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './styles/dashboard.css';
import Chart from 'chart.js/auto';
import {
  createIcons,
  AlertCircle, ArrowUpRight, Bell, CheckCircle2, ChevronDown, ChevronRight, ChevronUp,
  ChevronsUpDown, Cloud, CreditCard, Download, Droplets, Eye, EyeOff, Home, Info,
  LogOut, Menu, Pencil, Plus, QrCode, Receipt, RotateCcw, Search, Send, Settings,
  Shield, Sliders, Smartphone, Trash2, TrendingUp, User, UserPlus, Wallet, Wifi, X, Zap,
} from 'lucide';
import { AVATARS, FX_RATES, getDefaultState } from './data/demo-data.js';

const icons = {
  AlertCircle, ArrowUpRight, Bell, CheckCircle2, ChevronDown, ChevronRight, ChevronUp,
  ChevronsUpDown, Cloud, CreditCard, Download, Droplets, Eye, EyeOff, Home, Info,
  LogOut, Menu, Pencil, Plus, QrCode, Receipt, RotateCcw, Search, Send, Settings,
  Shield, Sliders, Smartphone, Trash2, TrendingUp, User, UserPlus, Wallet, Wifi, X, Zap,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion) Chart.defaults.animation = false;

function refreshIcons() {
  createIcons({ icons });
}

/* =========================================================================
   VELORA FINTECH DASHBOARD — COMPLETE STATE, CHARTS, CRUD & MICRO-INTERACTIONS
   ========================================================================= */

const STORAGE_KEY = 'velora_fintech_state_v1';

let state = loadState();
let currentRoute = 'overview';
let chartInstances = {};
let activeCardReveal = false;

// Table UI state per view
const tableState = {
  transactions: { search: '', type: 'all', status: 'all', sortBy: 'date', sortDir: 'desc', page: 1, perPage: 6, selected: new Set() },
  bills: { search: '', status: 'all', category: 'all', sortBy: 'dueDays', sortDir: 'asc', page: 1, perPage: 6, selected: new Set() },
  contacts: { search: '', tag: 'all', sortBy: 'name', sortDir: 'asc', page: 1, perPage: 6, selected: new Set() },
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.user || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.bills) || !Array.isArray(parsed.contacts) || !Array.isArray(parsed.cards)) {
      return getDefaultState();
    }
    return parsed;
  } catch (e) {
    return getDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Safe ignore in restricted storage
  }
}

/* =========================================================================
   UTILITIES: ESCAPING, FORMATTING, AVATAR FALLBACK, COUNT-UP, TOASTS
   ========================================================================= */

function escHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(val, showSign = false) {
  const num = Number(val) || 0;
  const abs = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (showSign) {
    return (num >= 0 ? '+$' : '-$') + abs;
  }
  return (num < 0 ? '-$' : '$') + abs;
}

function getInitials(name) {
  return String(name || 'VL').trim().split(/\s+/).slice(0, 2).map(s => s[0] || '').join('').toUpperCase() || 'VL';
}

function handleAvatarError(imgEl, initials) {
  if (!imgEl || imgEl.dataset.fallbackApplied) return;
  imgEl.dataset.fallbackApplied = '1';
  const label = escHtml(initials || 'VL');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#312E81"/></linearGradient></defs><rect width="80" height="80" rx="40" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-size="28" font-weight="600">${label}</text></svg>`;
  imgEl.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function computeMetrics() {
  const initialDef = getDefaultState();
  const baseNet = initialDef.transactions.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const currNet = state.transactions.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const delta = currNet - baseNet;

  const availableBalance = 56751.23 + delta;

  const baseInc = initialDef.transactions.filter(t => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const currInc = state.transactions.filter(t => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const totalRevenue = 19270.56 + (currInc - baseInc);

  const baseExp = initialDef.transactions.filter(t => t.amount < 0).reduce((a, t) => a + Math.abs(t.amount), 0);
  const currExp = state.transactions.filter(t => t.amount < 0).reduce((a, t) => a + Math.abs(t.amount), 0);
  const monthlyExpense = 7142.81 + (currExp - baseExp);

  const weeklyEarning = 7.3 + ((currInc - baseInc) / 1000);

  return { availableBalance, totalRevenue, monthlyExpense, weeklyEarning: Math.max(0.1, weeklyEarning) };
}

function animateCountUp(el, targetValue, prefix = '$', decimals = 2, suffix = '') {
  if (!el) return;
  if (reducedMotion) {
    el.textContent = prefix + targetValue.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    return;
  }
  const start = 0;
  const duration = 520;
  const startTime = performance.now();
  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = start + (targetValue - start) * eased;
    el.textContent = prefix + val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function showToast(message, type = 'success') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const colors = {
    success: 'bg-[#1E1B4B] text-white border-indigo-400/30',
    error: 'bg-rose-600 text-white border-rose-400/40',
    info: 'bg-white text-[#1E1B4B] border-indigo-100 shadow-xl',
  };
  const iconName = type === 'error' ? 'alert-circle' : type === 'info' ? 'info' : 'check-circle-2';
  const iconColor = type === 'error' ? 'text-rose-200' : type === 'info' ? 'text-indigo-600' : 'text-emerald-400';

  const toast = document.createElement('div');
  toast.className = `toast-item pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-lg text-xs sm:text-sm font-medium ${colors[type] || colors.success}`;
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="w-4 h-4 shrink-0 ${iconColor}"></i>
    <span class="flex-1">${escHtml(message)}</span>
    <button type="button" class="opacity-70 hover:opacity-100 transition" aria-label="Dismiss toast">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>
  `;
  toast.querySelector('button').addEventListener('click', () => toast.remove());
  stack.appendChild(toast);
  refreshIcons();
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 3600);
}

/* =========================================================================
   MODAL & DRAWER CONTROLLERS (X, BACKDROP, ESC DISMISSAL)
   ========================================================================= */

function openModal(title, htmlContent) {
  const root = document.getElementById('modalRoot');
  const titleEl = document.getElementById('modalTitle');
  const bodyEl = document.getElementById('modalBody');
  if (!root || !titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  root.classList.remove('hidden');
  refreshIcons();
}

function closeModal() {
  const root = document.getElementById('modalRoot');
  if (root) root.classList.add('hidden');
}

function openDrawer(title, htmlContent) {
  const root = document.getElementById('drawerRoot');
  const box = document.getElementById('drawerBox');
  const titleEl = document.getElementById('drawerTitle');
  const bodyEl = document.getElementById('drawerBody');
  if (!root || !box || !titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  root.classList.remove('hidden');
  requestAnimationFrame(() => {
    box.classList.remove('translate-x-full');
  });
  refreshIcons();
}

function closeDrawer() {
  const root = document.getElementById('drawerRoot');
  const box = document.getElementById('drawerBox');
  if (!root || !box) return;
  box.classList.add('translate-x-full');
  setTimeout(() => root.classList.add('hidden'), 260);
}

function closeAllDropdowns() {
  ['globalSearchDropdown', 'notifDropdown', 'profileDropdown'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function closeMobileDrawer() {
  const drawer = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  if (drawer) drawer.classList.add('-translate-x-full');
  if (backdrop) backdrop.classList.add('hidden');
}

/* =========================================================================
   CHART LIFECYCLE MANAGER (ZERO "CANVAS ALREADY IN USE" ERRORS)
   ========================================================================= */

function destroyAllCharts() {
  Object.keys(chartInstances).forEach(key => {
    if (chartInstances[key]) {
      try { chartInstances[key].destroy(); } catch (e) {}
      delete chartInstances[key];
    }
  });
}

function destroyChart(key) {
  if (chartInstances[key]) {
    try { chartInstances[key].destroy(); } catch (e) {}
    delete chartInstances[key];
  }
}

/* =========================================================================
   TOPBAR INTERACTIONS: NOTIFICATIONS, GLOBAL SEARCH, PROFILE
   ========================================================================= */

function renderNotifications() {
  const list = document.getElementById('notifList');
  const dot = document.getElementById('notifDot');
  const badge = document.getElementById('notifCountBadge');
  if (!list) return;

  const unreadCount = state.notifications.filter(n => !n.read).length;
  if (dot) dot.classList.toggle('hidden', unreadCount === 0);
  if (badge) badge.textContent = String(unreadCount);

  if (state.notifications.length === 0) {
    list.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">All caught up! No notifications.</div>`;
    return;
  }

  list.innerHTML = state.notifications.map(n => `
    <button type="button" data-notif-id="${escHtml(n.id)}" class="w-full text-left px-4 py-3 hover:bg-indigo-50/50 transition flex items-start gap-3 ${n.read ? 'opacity-65' : 'bg-indigo-50/30'}">
      <span class="mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-slate-300' : 'bg-indigo-600'}"></span>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold text-[#1E1B4B]">${escHtml(n.title)}</p>
        <p class="text-xs text-slate-500 mt-0.5 leading-relaxed">${escHtml(n.body)}</p>
        <p class="text-[11px] text-slate-400 mt-1">${escHtml(n.time)}</p>
      </div>
    </button>
  `).join('');

  list.querySelectorAll('[data-notif-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.notifId;
      const item = state.notifications.find(x => x.id === id);
      if (item && !item.read) {
        item.read = true;
        saveState();
        renderNotifications();
      }
    });
  });
}

function renderGlobalSearch(query) {
  const container = document.getElementById('globalSearchResults');
  const clearBtn = document.getElementById('globalSearchClear');
  if (!container) return;
  const q = (query || '').trim().toLowerCase();
  if (clearBtn) clearBtn.classList.toggle('hidden', q.length === 0);

  const txMatches = state.transactions.filter(t => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)).slice(0, 4);
  const billMatches = state.bills.filter(b => b.title.toLowerCase().includes(q) || b.subtitle.toLowerCase().includes(q)).slice(0, 3);
  const contactMatches = state.contacts.filter(c => c.name.toLowerCase().includes(q) || c.account.toLowerCase().includes(q)).slice(0, 3);

  if (!txMatches.length && !billMatches.length && !contactMatches.length) {
    container.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">No matches for "${escHtml(query)}"</div>`;
    return;
  }

  let html = '';
  if (txMatches.length) {
    html += `<div class="py-1.5"><p class="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Transactions</p>`;
    html += txMatches.map(t => `
      <button type="button" data-search-tx="${escHtml(t.id)}" class="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-indigo-50/60 transition text-left">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${escHtml(t.avatar)}" alt="${escHtml(t.name)}" class="w-7 h-7 rounded-full object-cover shrink-0" data-avatar-initials="${escHtml(getInitials(t.name))}" />
          <div class="min-w-0">
            <p class="text-xs font-medium text-[#1E1B4B] truncate">${escHtml(t.name)}</p>
            <p class="text-[11px] text-slate-400">${escHtml(t.category)}</p>
          </div>
        </div>
        <span class="text-xs font-semibold ${t.amount >= 0 ? 'text-emerald-600' : 'text-slate-700'}">${formatMoney(t.amount, true)}</span>
      </button>
    `).join('') + `</div>`;
  }

  if (billMatches.length) {
    html += `<div class="py-1.5"><p class="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Upcoming Bills</p>`;
    html += billMatches.map(b => `
      <button type="button" data-search-bill="${escHtml(b.id)}" class="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-indigo-50/60 transition text-left">
        <div class="min-w-0">
          <p class="text-xs font-medium text-[#1E1B4B] truncate">${escHtml(b.title)}</p>
          <p class="text-[11px] text-slate-400">${escHtml(b.dueLabel)}</p>
        </div>
        <span class="text-xs font-semibold text-[#1E1B4B]">${formatMoney(b.amount)}</span>
      </button>
    `).join('') + `</div>`;
  }

  if (contactMatches.length) {
    html += `<div class="py-1.5"><p class="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Contacts</p>`;
    html += contactMatches.map(c => `
      <button type="button" data-search-contact="${escHtml(c.id)}" class="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-indigo-50/60 transition text-left">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${escHtml(c.avatar)}" alt="${escHtml(c.name)}" class="w-7 h-7 rounded-full object-cover shrink-0" data-avatar-initials="${escHtml(getInitials(c.name))}" />
          <div class="min-w-0">
            <p class="text-xs font-medium text-[#1E1B4B] truncate">${escHtml(c.name)}</p>
            <p class="text-[11px] text-slate-400 truncate">${escHtml(c.account)}</p>
          </div>
        </div>
        <span class="text-[11px] text-indigo-600 font-medium">Send</span>
      </button>
    `).join('') + `</div>`;
  }

  container.innerHTML = html;

  container.querySelectorAll('[data-search-tx]').forEach(el => {
    el.addEventListener('click', () => {
      closeAllDropdowns();
      openTransactionDetailDrawer(el.dataset.searchTx);
    });
  });
  container.querySelectorAll('[data-search-bill]').forEach(el => {
    el.addEventListener('click', () => {
      closeAllDropdowns();
      openBillDetailDrawer(el.dataset.searchBill);
    });
  });
  container.querySelectorAll('[data-search-contact]').forEach(el => {
    el.addEventListener('click', () => {
      closeAllDropdowns();
      state.selectedRecipientId = el.dataset.searchContact;
      saveState();
      navigateTo('overview');
      showToast('Recipient selected in Send Money', 'info');
    });
  });
}

/* =========================================================================
   NAVIGATION ROUTER
   ========================================================================= */

function navigateTo(route) {
  currentRoute = route;
  destroyAllCharts();
  closeMobileDrawer();

  const labels = {
    overview: 'Overview',
    transactions: 'Wallet & Transactions',
    cards: 'Cards & Bills',
    contacts: 'Contacts & Transfers',
    settings: 'Settings',
  };
  const bc = document.getElementById('breadcrumbCurrent');
  if (bc) bc.textContent = labels[route] || 'Overview';

  // Update Desktop Sidebar active pills
  document.querySelectorAll('[data-nav]').forEach(btn => {
    const isActive = btn.dataset.nav === route;
    if (btn.classList.contains('nav-pill')) {
      btn.classList.toggle('active', isActive);
    }
    if (btn.classList.contains('mobile-nav-btn')) {
      btn.className = `mobile-nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`;
    }
  });

  const container = document.getElementById('viewContainer');
  if (!container) return;

  if (route === 'overview') renderOverviewView(container);
  else if (route === 'transactions') renderTransactionsView(container);
  else if (route === 'cards') renderCardsBillsView(container);
  else if (route === 'contacts') renderContactsView(container);
  else if (route === 'settings') renderSettingsView(container);

  const main = document.getElementById('mainContent');
  if (main) main.scrollTop = 0;

  refreshIcons();
}

/* =========================================================================
   VIEW 1: OVERVIEW (1:1 PIXEL-PERFECT CLONE OF REFERENCE SCREENSHOT)
   ========================================================================= */

function renderOverviewView(container) {
  const m = computeMetrics();
  const recipient = state.contacts.find(c => c.id === state.selectedRecipientId) || state.contacts[0];
  const activeCard = state.cards.find(c => c.id === state.selectedCardId) || state.cards[0];
  const fx = FX_RATES[state.sendCurrency] || FX_RATES.USD;
  const recentSix = state.transactions.slice(0, 6);
  const upcomingFour = state.bills.filter(b => b.status !== 'Paid').slice(0, 4);

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

      <!-- COLUMN 1 (LEFT — Available Balance + Recent Transactions) -->
      <div class="lg:col-span-4 flex flex-col gap-5">

        <!-- Available Balance Card -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-1">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-slate-500">
              <span class="w-7 h-7 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-xs">
                <i data-lucide="wallet" class="w-3.5 h-3.5 text-[#312E81]"></i>
              </span>
              <span class="text-[13px] font-medium text-slate-600">Available Balance</span>
            </div>
            <button
              id="balanceExpandBtn"
              type="button"
              title="Open Wallet Analytics"
              class="w-9 h-9 rounded-full bg-gradient-to-br from-[#312E81] to-[#4F46E5] text-white flex items-center justify-center shadow-cta hover:scale-105 transition"
            >
              <i data-lucide="arrow-up-right" class="w-4 h-4"></i>
            </button>
          </div>

          <div class="mt-5 flex items-center gap-3">
            <h1 id="overviewBalanceVal" class="text-[32px] sm:text-[36px] font-semibold tracking-tight text-[#1E1B4B] leading-none">
              ${state.user.balanceHidden ? '••••••••' : formatMoney(m.availableBalance)}
            </h1>
            <button
              id="toggleBalanceVisBtn"
              type="button"
              title="${state.user.balanceHidden ? 'Show Balance' : 'Hide Balance'}"
              class="w-8 h-8 rounded-full hover:bg-indigo-50 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition"
            >
              <i data-lucide="${state.user.balanceHidden ? 'eye' : 'eye-off'}" class="w-[18px] h-[18px]"></i>
            </button>
          </div>

          <button
            id="editLimitPillBtn"
            type="button"
            class="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/75 border border-white text-[11px] text-slate-500 hover:bg-white hover:text-indigo-700 transition shadow-xs"
          >
            <i data-lucide="info" class="w-3 h-3 text-slate-400"></i>
            <span>Available Limit • <strong class="text-[#1E1B4B] font-semibold">${formatMoney(state.user.availableLimit).replace('.00', '')} Left</strong></span>
            <i data-lucide="chevron-right" class="w-3 h-3 text-slate-400"></i>
          </button>

          <!-- Quick Actions -->
          <div class="mt-6">
            <p class="text-[13px] font-medium text-slate-700 mb-3.5">Quick Actions</p>
            <div class="grid grid-cols-4 gap-2.5">
              <button id="qaSendBtn" type="button" class="group flex flex-col items-center gap-2 focus:outline-none">
                <span class="w-12 h-12 rounded-full bg-white/90 border border-white shadow-pill flex items-center justify-center text-[#1E1B4B] group-hover:bg-indigo-600 group-hover:text-white group-hover:-translate-y-0.5 transition">
                  <i data-lucide="send" class="w-[18px] h-[18px]"></i>
                </span>
                <span class="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700">Send</span>
              </button>
              <button id="qaAddFundsBtn" type="button" class="group flex flex-col items-center gap-2 focus:outline-none">
                <span class="w-12 h-12 rounded-full bg-white/90 border border-white shadow-pill flex items-center justify-center text-[#1E1B4B] group-hover:bg-indigo-600 group-hover:text-white group-hover:-translate-y-0.5 transition">
                  <i data-lucide="plus" class="w-[18px] h-[18px]"></i>
                </span>
                <span class="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700">Add Funds</span>
              </button>
              <button id="qaPayBillsBtn" type="button" class="group flex flex-col items-center gap-2 focus:outline-none">
                <span class="w-12 h-12 rounded-full bg-white/90 border border-white shadow-pill flex items-center justify-center text-[#1E1B4B] group-hover:bg-indigo-600 group-hover:text-white group-hover:-translate-y-0.5 transition">
                  <i data-lucide="receipt" class="w-[18px] h-[18px]"></i>
                </span>
                <span class="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700">Pay Bills</span>
              </button>
              <button id="qaQrBtn" type="button" class="group flex flex-col items-center gap-2 focus:outline-none">
                <span class="w-12 h-12 rounded-full bg-white/90 border border-white shadow-pill flex items-center justify-center text-[#1E1B4B] group-hover:bg-indigo-600 group-hover:text-white group-hover:-translate-y-0.5 transition">
                  <i data-lucide="qr-code" class="w-[18px] h-[18px]"></i>
                </span>
                <span class="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700">QR</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Recent Transactions Card -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-2">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-[15px] font-semibold text-[#1E1B4B]">Recent transactions</h2>
            <button type="button" data-nav-jump="transactions" class="text-xs font-medium text-slate-500 hover:text-indigo-600 transition">View All</button>
          </div>

          <div class="space-y-3" id="overviewRecentTxList">
            ${recentSix.map(tx => `
              <button type="button" data-tx-detail="${escHtml(tx.id)}" class="w-full flex items-center justify-between p-2 -mx-2 rounded-2xl hover:bg-white/80 transition text-left group">
                <div class="flex items-center gap-3 min-w-0">
                  <img
                    src="${escHtml(tx.avatar)}"
                    alt="${escHtml(tx.name)}"
                    class="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-xs shrink-0"
                    data-avatar-initials="${escHtml(getInitials(tx.name))}"
                  />
                  <div class="min-w-0">
                    <p class="text-[13.5px] font-medium text-[#1E1B4B] truncate group-hover:text-indigo-700 transition">${escHtml(tx.name)}</p>
                    <p class="text-[11.5px] text-slate-400">${escHtml(tx.timeLabel)}</p>
                  </div>
                </div>
                <span class="text-[13.5px] font-semibold shrink-0 ml-2 ${tx.amount >= 0 ? 'text-[#1E1B4B]' : 'text-slate-600'}">
                  ${formatMoney(tx.amount, true)}
                </span>
              </button>
            `).join('')}
          </div>
        </section>
      </div>

      <!-- COLUMN 2 (CENTER — Total Revenue + Monthly Expense + Earning Activity + Upcoming Payments) -->
      <div class="lg:col-span-4 flex flex-col gap-5">

        <!-- Top KPI Pair over atmospheric mist -->
        <div class="grid grid-cols-2 gap-4 animate-stagger delay-2">
          <section class="glass-mist-card rounded-[24px] p-4 sm:p-5 flex flex-col justify-between min-h-[126px]">
            <p class="text-[12.5px] font-medium text-slate-600">Total Revenue</p>
            <div class="mt-4 flex items-center justify-between gap-1.5 flex-nowrap">
              <span id="overviewRevVal" class="text-[18px] xl:text-[20px] font-semibold tracking-tight text-[#1E1B4B] whitespace-nowrap">${formatMoney(m.totalRevenue)}</span>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-100/90 text-emerald-700">+8%</span>
            </div>
          </section>

          <section class="glass-mist-card rounded-[24px] p-4 sm:p-5 flex flex-col justify-between min-h-[126px]">
            <p class="text-[12.5px] font-medium text-slate-600">Monthly Expense</p>
            <div class="mt-4 flex items-center justify-between gap-1.5 flex-nowrap">
              <span id="overviewExpVal" class="text-[18px] xl:text-[20px] font-semibold tracking-tight text-[#1E1B4B] whitespace-nowrap">${formatMoney(m.monthlyExpense)}</span>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-rose-100/90 text-rose-600">-5%</span>
            </div>
          </section>
        </div>

        <!-- Earning Activity Card with Interactive Rounded Bar Chart -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-3">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h2 class="text-[14px] font-medium text-slate-600">Earning Activity</h2>
            <select
              id="earningPeriodSelect"
              aria-label="Earning Activity Period"
              class="text-[11.5px] font-medium text-slate-600 bg-white/85 border border-white rounded-full px-3 py-1 shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-400/40 cursor-pointer"
            >
              <option value="week" ${state.earningPeriod === 'week' ? 'selected' : ''}>This Week</option>
              <option value="month" ${state.earningPeriod === 'month' ? 'selected' : ''}>This Month</option>
              <option value="year" ${state.earningPeriod === 'year' ? 'selected' : ''}>This Year</option>
            </select>
          </div>

          <div class="grid grid-cols-12 items-end gap-3">
            <div class="col-span-5 pb-1">
              <p id="overviewEarningKpi" class="text-[30px] sm:text-[32px] font-semibold tracking-tight text-[#1E1B4B] leading-none">
                $${m.weeklyEarning.toFixed(1)}K
              </p>
              <div class="mt-2.5 flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-600">
                <i data-lucide="trending-up" class="w-3.5 h-3.5"></i>
                <span id="earningTrendLabel">+4.2%</span>
              </div>
              <p id="earningSelectedDayNote" class="mt-2 text-[11px] text-slate-400">Click a bar to inspect</p>
            </div>
            <div class="col-span-7">
              <div class="relative h-[112px] w-full">
                <canvas id="earningActivityChart"></canvas>
              </div>
            </div>
          </div>
        </section>

        <!-- Upcoming Payments Card -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-4">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-[15px] font-semibold text-[#1E1B4B]">Upcoming Payments</h2>
            <button type="button" data-nav-jump="cards" class="text-xs font-medium text-slate-500 hover:text-indigo-600 transition">View All</button>
          </div>

          <div class="space-y-2.5">
            ${upcomingFour.length ? upcomingFour.map(bill => `
              <button type="button" data-bill-detail="${escHtml(bill.id)}" class="glass-inner w-full rounded-[18px] p-3.5 flex items-center justify-between gap-3 text-left group">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-10 h-10 rounded-full bg-indigo-50/80 text-[#312E81] flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition">
                    <i data-lucide="${escHtml(bill.icon || 'receipt')}" class="w-4 h-4"></i>
                  </span>
                  <div class="min-w-0">
                    <p class="text-[13.5px] font-semibold text-[#1E1B4B] truncate">${escHtml(bill.title)}</p>
                    <p class="text-[11px] text-slate-400 truncate">${escHtml(bill.subtitle)}</p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-[13.5px] font-semibold text-[#1E1B4B]">${formatMoney(bill.amount)}</p>
                  <p class="text-[11px] ${bill.dueDays <= 2 ? 'text-amber-600 font-medium' : 'text-slate-400'}">${escHtml(bill.dueLabel)}</p>
                </div>
              </button>
            `).join('') : `
              <div class="glass-inner rounded-2xl p-6 text-center">
                <p class="text-xs text-slate-500">All upcoming bills are paid!</p>
                <button type="button" data-nav-jump="cards" class="mt-2 text-xs font-semibold text-indigo-600 hover:underline">Add a new bill</button>
              </div>
            `}
          </div>
        </section>
      </div>

      <!-- COLUMN 3 (RIGHT — Send Money + Credit Card) -->
      <div class="lg:col-span-4 flex flex-col gap-5">

        <!-- Send Money Card -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-3">
          <h2 class="text-[15px] font-semibold text-[#1E1B4B] mb-4">Send Money</h2>

          <!-- Recipient Picker Row -->
          <div class="glass-inner rounded-[20px] p-3 flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-3 min-w-0">
              <img
                src="${escHtml(recipient.avatar)}"
                alt="${escHtml(recipient.name)}"
                class="w-10 h-10 rounded-full object-cover ring-2 ring-white shrink-0"
                data-avatar-initials="${escHtml(getInitials(recipient.name))}"
              />
              <div class="min-w-0">
                <p class="text-[13.5px] font-semibold text-[#1E1B4B] truncate">${escHtml(recipient.name)}</p>
                <p class="text-[11px] text-slate-400 truncate">${escHtml(recipient.account)}</p>
              </div>
            </div>
            <button id="changeRecipientBtn" type="button" class="px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 bg-slate-100/80 hover:bg-indigo-50 hover:text-indigo-700 transition shrink-0">
              Change
            </button>
          </div>

          <!-- Amount Box -->
          <div class="glass-inner rounded-[20px] p-4 mt-3">
            <div class="flex items-center justify-between gap-2">
              <label for="sendMoneyInput" class="text-[11.5px] font-medium text-slate-400">Enter Amount</label>
              <select
                id="sendCurrencySelect"
                aria-label="Select currency"
                class="text-xs font-semibold text-[#1E1B4B] bg-slate-100/80 rounded-full px-2.5 py-1 border border-slate-200/60 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 cursor-pointer"
              >
                ${Object.keys(FX_RATES).map(code => `
                  <option value="${code}" ${state.sendCurrency === code ? 'selected' : ''}>${FX_RATES[code].flag} ${code}</option>
                `).join('')}
              </select>
            </div>

            <div class="mt-2.5 flex items-baseline gap-1">
              <span class="text-[28px] font-semibold text-[#1E1B4B] select-none">${fx.symbol}</span>
              <input
                id="sendMoneyInput"
                type="text"
                inputmode="decimal"
                value="${escHtml(state.sendAmount)}"
                class="w-full text-[30px] font-semibold tracking-tight text-[#1E1B4B] bg-transparent border-none focus:outline-none"
                placeholder="0.00"
              />
            </div>
            <p id="sendFxPreview" class="text-[11px] text-indigo-600/80 mt-0.5 ${state.sendCurrency === 'USD' ? 'hidden' : ''}"></p>

            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span class="flex items-center gap-1.5 text-slate-400">
                <i data-lucide="info" class="w-3.5 h-3.5"></i> Estimated Delivery
              </span>
              <span class="font-semibold text-[#1E1B4B]">Instant – 10 min</span>
            </div>
          </div>

          <!-- Source Card Selector -->
          <div class="glass-inner rounded-[20px] p-3 mt-3 flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-9 h-9 rounded-xl bg-indigo-50 text-[#312E81] flex items-center justify-center shrink-0">
                <i data-lucide="credit-card" class="w-4 h-4"></i>
              </span>
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#1E1B4B] truncate">${escHtml(activeCard.name)}</p>
                <p class="text-[11px] text-slate-400">•••• •••• ${escHtml(activeCard.last4)}</p>
              </div>
            </div>
            <button id="changeCardBtn" type="button" class="px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 bg-slate-100/80 hover:bg-indigo-50 hover:text-indigo-700 transition shrink-0">
              Change
            </button>
          </div>

          <!-- Continue CTA -->
          <button
            id="sendContinueBtn"
            type="button"
            class="mt-4 w-full py-3.5 rounded-full bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#4F46E5] text-white text-sm font-semibold shadow-cta hover:brightness-110 active:scale-[0.99] transition"
          >
            Continue
          </button>
        </section>

        <!-- Credit Card Showcase -->
        <section class="glass-card glass-card-hover rounded-[26px] p-5 sm:p-6 animate-stagger delay-4">
          <div class="flex items-center justify-between mb-3.5">
            <h2 class="text-[15px] font-semibold text-[#1E1B4B]">Credit Card</h2>
            <button type="button" data-nav-jump="cards" class="text-xs font-medium text-slate-500 hover:text-indigo-600 transition">Manage</button>
          </div>

          <button
            id="overviewCardBtn"
            type="button"
            class="velora-visa-card w-full aspect-[1.68/1] rounded-[20px] p-5 flex flex-col justify-between text-left focus:outline-none"
            title="Click to view card details & controls"
          >
            <div class="flex items-center justify-between relative z-10">
              <span class="text-lg font-semibold tracking-tight text-[#2A2566]/55">velora</span>
              <!-- Realistic Metallic EMV Chip -->
              <svg width="34" height="26" viewBox="0 0 34 26" fill="none" aria-hidden="true">
                <rect x="0.75" y="0.75" width="32.5" height="24.5" rx="4.5" fill="rgba(255,255,255,0.72)" stroke="#312E81" stroke-opacity="0.45" stroke-width="1.2"/>
                <path d="M11 1V25M23 1V25M1 9H11M1 17H11M23 9H33M23 17H33M11 13H23" stroke="#312E81" stroke-opacity="0.45" stroke-width="1.1"/>
              </svg>
            </div>

            <div class="relative z-10 flex items-end justify-between">
              <div class="flex items-center gap-2.5">
                <i data-lucide="wifi" class="w-5 h-5 text-slate-400/80 rotate-90"></i>
                ${activeCard.frozen ? '<span class="px-2 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-semibold">FROZEN</span>' : ''}
              </div>
              <span class="text-xl font-extrabold italic tracking-wider text-white drop-shadow-xs">VISA</span>
            </div>
          </button>
        </section>
      </div>
    </div>
  `;

  // Animate KPI numbers cleanly
  if (!state.user.balanceHidden) {
    animateCountUp(document.getElementById('overviewBalanceVal'), m.availableBalance, '$', 2);
  }
  animateCountUp(document.getElementById('overviewRevVal'), m.totalRevenue, '$', 2);
  animateCountUp(document.getElementById('overviewExpVal'), m.monthlyExpense, '$', 2);

  // Bind Overview Events
  bindOverviewEvents();
  renderEarningActivityChart();
}

function bindOverviewEvents() {
  const expandBtn = document.getElementById('balanceExpandBtn');
  if (expandBtn) expandBtn.addEventListener('click', () => navigateTo('transactions'));

  const toggleVis = document.getElementById('toggleBalanceVisBtn');
  if (toggleVis) {
    toggleVis.addEventListener('click', () => {
      state.user.balanceHidden = !state.user.balanceHidden;
      saveState();
      renderOverviewView(document.getElementById('viewContainer'));
      refreshIcons();
    });
  }

  const limitBtn = document.getElementById('editLimitPillBtn');
  if (limitBtn) limitBtn.addEventListener('click', openEditLimitModal);

  // Quick Actions
  const qaSend = document.getElementById('qaSendBtn');
  if (qaSend) {
    qaSend.addEventListener('click', () => {
      const inp = document.getElementById('sendMoneyInput');
      if (inp) { inp.focus(); inp.select(); }
      showToast('Enter an amount in Send Money to transfer', 'info');
    });
  }

  const qaAdd = document.getElementById('qaAddFundsBtn');
  if (qaAdd) qaAdd.addEventListener('click', openAddFundsModal);

  const qaBills = document.getElementById('qaPayBillsBtn');
  if (qaBills) qaBills.addEventListener('click', () => navigateTo('cards'));

  const qaQr = document.getElementById('qaQrBtn');
  if (qaQr) qaQr.addEventListener('click', openQrModal);

  // Earning Period Filter
  const periodSel = document.getElementById('earningPeriodSelect');
  if (periodSel) {
    periodSel.addEventListener('change', (e) => {
      state.earningPeriod = e.target.value;
      state.selectedEarningBarIdx = 1;
      saveState();
      renderEarningActivityChart();
    });
  }

  // Send Money Controls
  const currSel = document.getElementById('sendCurrencySelect');
  const amtInp = document.getElementById('sendMoneyInput');
  const updateFxPreview = () => {
    const preview = document.getElementById('sendFxPreview');
    if (!preview || !amtInp) return;
    const raw = parseFloat(String(amtInp.value).replace(/[^0-9.]/g, '')) || 0;
    const fx = FX_RATES[state.sendCurrency] || FX_RATES.USD;
    if (state.sendCurrency === 'USD') {
      preview.classList.add('hidden');
    } else {
      const usdVal = raw / fx.rate;
      preview.textContent = `≈ ${formatMoney(usdVal)} USD at live rate`;
      preview.classList.remove('hidden');
    }
  };

  if (currSel) {
    currSel.addEventListener('change', (e) => {
      state.sendCurrency = e.target.value;
      saveState();
      renderOverviewView(document.getElementById('viewContainer'));
      refreshIcons();
    });
  }

  if (amtInp) {
    amtInp.addEventListener('input', (e) => {
      state.sendAmount = e.target.value;
      updateFxPreview();
    });
    updateFxPreview();
  }

  const chRec = document.getElementById('changeRecipientBtn');
  if (chRec) chRec.addEventListener('click', openRecipientPickerModal);

  const chCard = document.getElementById('changeCardBtn');
  if (chCard) chCard.addEventListener('click', openCardPickerModal);

  const sendBtn = document.getElementById('sendContinueBtn');
  if (sendBtn) sendBtn.addEventListener('click', handleSendMoneySubmit);

  const cardBtn = document.getElementById('overviewCardBtn');
  if (cardBtn) cardBtn.addEventListener('click', () => openCardDetailDrawer(state.selectedCardId));

  // Row details
  document.querySelectorAll('[data-tx-detail]').forEach(el => {
    el.addEventListener('click', () => openTransactionDetailDrawer(el.dataset.txDetail));
  });
  document.querySelectorAll('[data-bill-detail]').forEach(el => {
    el.addEventListener('click', () => openBillDetailDrawer(el.dataset.billDetail));
  });
  document.querySelectorAll('[data-nav-jump]').forEach(el => {
    el.addEventListener('click', () => navigateTo(el.dataset.navJump));
  });
}

function renderEarningActivityChart() {
  destroyChart('earning');
  const canvas = document.getElementById('earningActivityChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const m = computeMetrics();
  const extraBoost = Math.max(0, (m.weeklyEarning - 7.3) * 1000);

  const datasetsByPeriod = {
    week: {
      labels: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      fullLabels: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      data: [620, Math.round(1890 + extraBoost), 1380, 890, 1210, 740, 570],
      kpi: `$${m.weeklyEarning.toFixed(1)}K`,
      trend: '+4.2%'
    },
    month: {
      labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'],
      fullLabels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 'Week 7'],
      data: [3400, Math.round(5200 + extraBoost), 4600, 3900, 4850, 3100, 4200],
      kpi: `$${(29.2 + extraBoost / 1000).toFixed(1)}K`,
      trend: '+11.8%'
    },
    year: {
      labels: ['J', 'F', 'M', 'A', 'M', 'J', 'J'],
      fullLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
      data: [12400, Math.round(19200 + extraBoost), 15800, 14100, 17900, 13200, 16500],
      kpi: `$${(109.1 + extraBoost / 1000).toFixed(1)}K`,
      trend: '+18.4%'
    }
  };

  const cfg = datasetsByPeriod[state.earningPeriod] || datasetsByPeriod.week;
  const kpiEl = document.getElementById('overviewEarningKpi');
  const trendEl = document.getElementById('earningTrendLabel');
  const noteEl = document.getElementById('earningSelectedDayNote');
  if (kpiEl) kpiEl.textContent = cfg.kpi;
  if (trendEl) trendEl.textContent = cfg.trend;
  if (noteEl) {
    const idx = state.selectedEarningBarIdx;
    noteEl.textContent = `${cfg.fullLabels[idx]}: ${formatMoney(cfg.data[idx])}`;
  }

  // Custom plugin: draw tiny white indicator dot near top of active bar (1:1 screenshot detail!)
  const activeDotPlugin = {
    id: 'activeBarDot',
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      const bar = meta.data[state.selectedEarningBarIdx];
      if (!bar) return;
      const ctx = chart.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bar.x, bar.y + 8, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    }
  };

  chartInstances.earning = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: cfg.labels,
      datasets: [{
        label: 'Earnings',
        data: cfg.data,
        backgroundColor: (ctx) => ctx.dataIndex === state.selectedEarningBarIdx ? '#312E81' : 'rgba(203, 213, 238, 0.58)',
        hoverBackgroundColor: (ctx) => ctx.dataIndex === state.selectedEarningBarIdx ? '#4F46E5' : 'rgba(99, 102, 241, 0.45)',
        borderRadius: 999,
        borderSkipped: false,
        barPercentage: 0.58,
        categoryPercentage: 0.85,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_, elements) => {
        if (elements && elements.length > 0) {
          state.selectedEarningBarIdx = elements[0].index;
          saveState();
          renderEarningActivityChart();
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1E1B4B',
          titleColor: '#E0E7FF',
          bodyColor: '#FFFFFF',
          padding: 10,
          cornerRadius: 10,
          displayColors: false,
          callbacks: {
            title: (items) => cfg.fullLabels[items[0].dataIndex],
            label: (item) => `Earned: ${formatMoney(item.raw)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: (ctx) => ctx.index === state.selectedEarningBarIdx ? '#312E81' : '#94A3B8',
            font: { size: 10, weight: 600 },
            padding: 4
          }
        },
        y: {
          display: false,
          beginAtZero: true
        }
      }
    },
    plugins: [activeDotPlugin]
  });
}

/* =========================================================================
   VIEW 2: WALLET & TRANSACTIONS (INTERACTIVE CHART + FULL CRUD TABLE)
   ========================================================================= */

function renderTransactionsView(container) {
  const m = computeMetrics();
  const ts = tableState.transactions;

  // Filter & Sort
  let rows = state.transactions.filter(tx => {
    const q = ts.search.trim().toLowerCase();
    const matchQ = !q || tx.name.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q) || (tx.note || '').toLowerCase().includes(q);
    const matchType = ts.type === 'all' || tx.type === ts.type;
    const matchStatus = ts.status === 'all' || tx.status === ts.status;
    return matchQ && matchType && matchStatus;
  });

  rows.sort((a, b) => {
    let va = a[ts.sortBy], vb = b[ts.sortBy];
    if (ts.sortBy === 'amount') { va = Number(va); vb = Number(vb); }
    else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
    if (va < vb) return ts.sortDir === 'asc' ? -1 : 1;
    if (va > vb) return ts.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / ts.perPage));
  if (ts.page > totalPages) ts.page = totalPages;
  const startIdx = (ts.page - 1) * ts.perPage;
  const pageRows = rows.slice(startIdx, startIdx + ts.perPage);
  const allPageSelected = pageRows.length > 0 && pageRows.every(r => ts.selected.has(r.id));

  container.innerHTML = `
    <div class="space-y-5 animate-stagger">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-[#1E1B4B]">Wallet & Transactions</h1>
          <p class="text-xs text-slate-500 mt-0.5">Real-time ledger synced with your Velora balance and charts.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button id="addTxBtn" type="button" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta hover:brightness-110 transition">
            <i data-lucide="plus" class="w-4 h-4"></i> Add Transaction
          </button>
        </div>
      </div>

      <!-- KPI Summary Row -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="glass-card rounded-[22px] p-5">
          <p class="text-xs text-slate-500 font-medium">Available Balance</p>
          <p class="text-2xl font-semibold text-[#1E1B4B] mt-2">${formatMoney(m.availableBalance)}</p>
        </div>
        <div class="glass-card rounded-[22px] p-5">
          <p class="text-xs text-slate-500 font-medium">Total Revenue</p>
          <p class="text-2xl font-semibold text-emerald-600 mt-2">${formatMoney(m.totalRevenue)}</p>
        </div>
        <div class="glass-card rounded-[22px] p-5">
          <p class="text-xs text-slate-500 font-medium">Monthly Expense</p>
          <p class="text-2xl font-semibold text-rose-600 mt-2">${formatMoney(m.monthlyExpense)}</p>
        </div>
      </div>

      <!-- Cashflow Chart Card -->
      <section class="glass-card rounded-[26px] p-5 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 class="text-[15px] font-semibold text-[#1E1B4B]">Cashflow Analytics</h2>
            <p class="text-xs text-slate-400">Click legend items to toggle series; updates live on CRUD changes.</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">${state.transactions.length} Ledger Entries</span>
          </div>
        </div>
        <div class="relative h-64 w-full">
          <canvas id="cashflowChart"></canvas>
        </div>
      </section>

      <!-- Interactive Transactions Table -->
      <section class="glass-card rounded-[26px] p-5 sm:p-6">
        <!-- Toolbar -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div class="flex flex-wrap items-center gap-2.5 flex-1">
            <div class="relative flex-1 min-w-[200px] max-w-xs">
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input id="txSearchInput" type="text" value="${escHtml(ts.search)}" placeholder="Search name, category, note..." class="w-full pl-9 pr-3 py-2 text-xs bg-white/85 border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400/30" />
            </div>
            <select id="txTypeFilter" class="text-xs font-medium bg-white/85 border border-slate-200/80 rounded-full px-3.5 py-2 text-slate-600 focus:outline-none">
              <option value="all" ${ts.type === 'all' ? 'selected' : ''}>All Types</option>
              <option value="income" ${ts.type === 'income' ? 'selected' : ''}>Income</option>
              <option value="expense" ${ts.type === 'expense' ? 'selected' : ''}>Expense</option>
            </select>
            <select id="txStatusFilter" class="text-xs font-medium bg-white/85 border border-slate-200/80 rounded-full px-3.5 py-2 text-slate-600 focus:outline-none">
              <option value="all" ${ts.status === 'all' ? 'selected' : ''}>All Status</option>
              <option value="Completed" ${ts.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Pending" ${ts.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Failed" ${ts.status === 'Failed' ? 'selected' : ''}>Failed</option>
            </select>
          </div>
          <div class="flex items-center gap-2">
            <label class="text-xs text-slate-500">Rows:</label>
            <select id="txPerPage" class="text-xs font-medium bg-white/85 border border-slate-200/80 rounded-full px-2.5 py-1.5 text-slate-600">
              <option value="5" ${ts.perPage === 5 ? 'selected' : ''}>5</option>
              <option value="6" ${ts.perPage === 6 ? 'selected' : ''}>6</option>
              <option value="10" ${ts.perPage === 10 ? 'selected' : ''}>10</option>
            </select>
          </div>
        </div>

        <!-- Bulk Actions Bar -->
        ${ts.selected.size > 0 ? `
          <div class="mb-4 px-4 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200/70 flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold text-indigo-800">${ts.selected.size} transaction(s) selected</span>
            <div class="flex items-center gap-2">
              <button id="txBulkCompleteBtn" type="button" class="px-3 py-1.5 rounded-full bg-white text-emerald-700 border border-emerald-200 text-xs font-medium hover:bg-emerald-50 transition">Mark Completed</button>
              <button id="txBulkDeleteBtn" type="button" class="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition">Delete Selected</button>
            </div>
          </div>
        ` : ''}

        <!-- Responsive Table -->
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr class="border-b border-slate-200/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-3 w-10">
                  <input id="txSelectAll" type="checkbox" ${allPageSelected ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer" />
                </th>
                <th class="py-3 px-3"><button type="button" data-tx-sort="name" class="inline-flex items-center gap-1 hover:text-indigo-600">Counterparty ${sortIcon(ts, 'name')}</button></th>
                <th class="py-3 px-3"><button type="button" data-tx-sort="category" class="inline-flex items-center gap-1 hover:text-indigo-600">Category ${sortIcon(ts, 'category')}</button></th>
                <th class="py-3 px-3"><button type="button" data-tx-sort="date" class="inline-flex items-center gap-1 hover:text-indigo-600">Date ${sortIcon(ts, 'date')}</button></th>
                <th class="py-3 px-3"><button type="button" data-tx-sort="status" class="inline-flex items-center gap-1 hover:text-indigo-600">Status ${sortIcon(ts, 'status')}</button></th>
                <th class="py-3 px-3 text-right"><button type="button" data-tx-sort="amount" class="inline-flex items-center gap-1 hover:text-indigo-600">Amount ${sortIcon(ts, 'amount')}</button></th>
                <th class="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100/80 text-xs">
              ${pageRows.length ? pageRows.map(tx => `
                <tr class="hover:bg-white/75 transition group">
                  <td class="py-3 px-3">
                    <input type="checkbox" data-tx-check="${escHtml(tx.id)}" ${ts.selected.has(tx.id) ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 cursor-pointer" />
                  </td>
                  <td class="py-3 px-3">
                    <button type="button" data-tx-detail="${escHtml(tx.id)}" class="flex items-center gap-2.5 text-left">
                      <img src="${escHtml(tx.avatar)}" alt="${escHtml(tx.name)}" class="w-8 h-8 rounded-full object-cover shrink-0" data-avatar-initials="${escHtml(getInitials(tx.name))}" />
                      <div>
                        <p class="font-semibold text-[#1E1B4B] group-hover:text-indigo-700">${escHtml(tx.name)}</p>
                        <p class="text-[11px] text-slate-400">${escHtml(tx.account)}</p>
                      </div>
                    </button>
                  </td>
                  <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">${escHtml(tx.category)}</span></td>
                  <td class="py-3 px-3 text-slate-500">${escHtml(tx.date)}</td>
                  <td class="py-3 px-3">
                    <button type="button" data-tx-toggle-status="${escHtml(tx.id)}" title="Click to cycle status" class="px-2.5 py-1 rounded-full font-semibold transition ${statusPillClass(tx.status)}">${escHtml(tx.status)}</button>
                  </td>
                  <td class="py-3 px-3 text-right font-semibold ${tx.amount >= 0 ? 'text-emerald-600' : 'text-[#1E1B4B]'}">${formatMoney(tx.amount, true)}</td>
                  <td class="py-3 px-3 text-right">
                    <div class="inline-flex items-center gap-1">
                      <button type="button" data-tx-detail="${escHtml(tx.id)}" title="View Details" class="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>
                      <button type="button" data-tx-edit="${escHtml(tx.id)}" title="Edit" class="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                      <button type="button" data-tx-delete="${escHtml(tx.id)}" title="Delete" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="7" class="py-12 text-center">
                    <p class="text-sm font-medium text-slate-600">No transactions match your filters</p>
                    <button id="txResetFiltersBtn" type="button" class="mt-3 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition">Reset Filter</button>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        <div class="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Showing ${total ? startIdx + 1 : 0}–${Math.min(startIdx + ts.perPage, total)} of ${total} transactions</span>
          <div class="flex items-center gap-1.5">
            <button id="txPrevPage" type="button" ${ts.page <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40 hover:bg-indigo-50 transition">Previous</button>
            <span class="px-2.5 font-semibold text-[#1E1B4B]">Page ${ts.page} / ${totalPages}</span>
            <button id="txNextPage" type="button" ${ts.page >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40 hover:bg-indigo-50 transition">Next</button>
          </div>
        </div>
      </section>
    </div>
  `;

  bindTransactionsEvents(pageRows, totalPages);
  renderCashflowChart();
}

function bindTransactionsEvents(pageRows, totalPages) {
  const ts = tableState.transactions;
  const reRender = () => {
    renderTransactionsView(document.getElementById('viewContainer'));
    refreshIcons();
  };

  const addBtn = document.getElementById('addTxBtn');
  if (addBtn) addBtn.addEventListener('click', () => openTxFormModal(null));

  const searchInp = document.getElementById('txSearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', (e) => {
      ts.search = e.target.value;
      ts.page = 1;
      reRender();
      const newInp = document.getElementById('txSearchInput');
      if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
    });
  }

  const typeSel = document.getElementById('txTypeFilter');
  if (typeSel) typeSel.addEventListener('change', (e) => { ts.type = e.target.value; ts.page = 1; reRender(); });

  const statusSel = document.getElementById('txStatusFilter');
  if (statusSel) statusSel.addEventListener('change', (e) => { ts.status = e.target.value; ts.page = 1; reRender(); });

  const perPageSel = document.getElementById('txPerPage');
  if (perPageSel) perPageSel.addEventListener('change', (e) => { ts.perPage = Number(e.target.value); ts.page = 1; reRender(); });

  const resetBtn = document.getElementById('txResetFiltersBtn');
  if (resetBtn) resetBtn.addEventListener('click', () => { ts.search = ''; ts.type = 'all'; ts.status = 'all'; ts.page = 1; reRender(); });

  const selAll = document.getElementById('txSelectAll');
  if (selAll) {
    selAll.addEventListener('change', (e) => {
      pageRows.forEach(r => e.target.checked ? ts.selected.add(r.id) : ts.selected.delete(r.id));
      reRender();
    });
  }

  document.querySelectorAll('[data-tx-check]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const id = cb.dataset.txCheck;
      if (e.target.checked) ts.selected.add(id); else ts.selected.delete(id);
      reRender();
    });
  });

  const bulkDel = document.getElementById('txBulkDeleteBtn');
  if (bulkDel) {
    bulkDel.addEventListener('click', () => {
      openConfirmModal('Delete Selected Transactions', `Delete ${ts.selected.size} selected transaction(s)? Your balance and charts will recalculate immediately.`, () => {
        state.transactions = state.transactions.filter(t => !ts.selected.has(t.id));
        ts.selected.clear();
        saveState();
        reRender();
        showToast('Selected transactions deleted');
      });
    });
  }

  const bulkComp = document.getElementById('txBulkCompleteBtn');
  if (bulkComp) {
    bulkComp.addEventListener('click', () => {
      state.transactions.forEach(t => { if (ts.selected.has(t.id)) t.status = 'Completed'; });
      ts.selected.clear();
      saveState();
      reRender();
      showToast('Selected transactions marked Completed');
    });
  }

  document.querySelectorAll('[data-tx-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.txSort;
      if (ts.sortBy === field) ts.sortDir = ts.sortDir === 'asc' ? 'desc' : 'asc';
      else { ts.sortBy = field; ts.sortDir = 'asc'; }
      reRender();
    });
  });

  document.querySelectorAll('[data-tx-toggle-status]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tx = state.transactions.find(t => t.id === btn.dataset.txToggleStatus);
      if (!tx) return;
      const order = ['Completed', 'Pending', 'Failed'];
      tx.status = order[(order.indexOf(tx.status) + 1) % order.length];
      saveState();
      reRender();
      showToast(`Status updated to ${tx.status}`, 'info');
    });
  });

  document.querySelectorAll('[data-tx-detail]').forEach(el => {
    el.addEventListener('click', () => openTransactionDetailDrawer(el.dataset.txDetail));
  });
  document.querySelectorAll('[data-tx-edit]').forEach(el => {
    el.addEventListener('click', () => openTxFormModal(el.dataset.txEdit));
  });
  document.querySelectorAll('[data-tx-delete]').forEach(el => {
    el.addEventListener('click', () => {
      const tx = state.transactions.find(t => t.id === el.dataset.txDelete);
      if (!tx) return;
      openConfirmModal('Delete Transaction', `Remove "${tx.name}" (${formatMoney(tx.amount, true)})?`, () => {
        state.transactions = state.transactions.filter(t => t.id !== tx.id);
        ts.selected.delete(tx.id);
        saveState();
        reRender();
        showToast('Transaction deleted');
      });
    });
  });

  const prevBtn = document.getElementById('txPrevPage');
  if (prevBtn) prevBtn.addEventListener('click', () => { if (ts.page > 1) { ts.page--; reRender(); } });
  const nextBtn = document.getElementById('txNextPage');
  if (nextBtn) nextBtn.addEventListener('click', () => { if (ts.page < totalPages) { ts.page++; reRender(); } });
}

function renderCashflowChart() {
  destroyChart('cashflow');
  const canvas = document.getElementById('cashflowChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const byDate = {};
  state.transactions.forEach(t => {
    if (!byDate[t.date]) byDate[t.date] = { inc: 0, exp: 0 };
    if (t.amount >= 0) byDate[t.date].inc += t.amount;
    else byDate[t.date].exp += Math.abs(t.amount);
  });
  const dates = Object.keys(byDate).sort().slice(-7);
  const incData = dates.map(d => Number(byDate[d].inc.toFixed(2)));
  const expData = dates.map(d => Number(byDate[d].exp.toFixed(2)));

  const ctx = canvas.getContext('2d');
  const gradInc = ctx.createLinearGradient(0, 0, 0, 240);
  gradInc.addColorStop(0, 'rgba(79, 70, 229, 0.28)');
  gradInc.addColorStop(1, 'rgba(79, 70, 229, 0.01)');

  const gradExp = ctx.createLinearGradient(0, 0, 0, 240);
  gradExp.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
  gradExp.addColorStop(1, 'rgba(245, 158, 11, 0.01)');

  chartInstances.cashflow = new Chart(canvas, {
    type: 'line',
    data: {
      labels: dates,
      datasets: [
        {
          label: 'Income ($)',
          data: incData,
          borderColor: '#4F46E5',
          backgroundColor: gradInc,
          fill: true,
          tension: 0.4,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#4F46E5',
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 2,
        },
        {
          label: 'Expense ($)',
          data: expData,
          borderColor: '#F59E0B',
          backgroundColor: gradExp,
          fill: true,
          tension: 0.4,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#F59E0B',
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 2,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { usePointStyle: true, boxWidth: 8, font: { size: 11, weight: 600 }, color: '#475569' }
        },
        tooltip: {
          backgroundColor: '#1E1B4B',
          padding: 12,
          cornerRadius: 12,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatMoney(ctx.raw)}`
          }
        }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: '#64748B', font: { size: 11 } } },
        y: { grid: { color: 'rgba(148, 163, 184, 0.16)', borderDash: [4, 4] }, border: { display: false }, ticks: { color: '#64748B', font: { size: 11 }, callback: v => '$' + v } }
      }
    }
  });
}

/* =========================================================================
   VIEW 3: CARDS & BILLS (VIRTUAL CARDS + DONUT CHART + BILLS CRUD TABLE)
   ========================================================================= */

function renderCardsBillsView(container) {
  const bs = tableState.bills;

  let rows = state.bills.filter(b => {
    const q = bs.search.trim().toLowerCase();
    const matchQ = !q || b.title.toLowerCase().includes(q) || b.subtitle.toLowerCase().includes(q);
    const matchStatus = bs.status === 'all' || b.status === bs.status;
    const matchCat = bs.category === 'all' || b.category === bs.category;
    return matchQ && matchStatus && matchCat;
  });

  rows.sort((a, b) => {
    let va = a[bs.sortBy], vb = b[bs.sortBy];
    if (bs.sortBy === 'amount' || bs.sortBy === 'dueDays') { va = Number(va); vb = Number(vb); }
    else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
    if (va < vb) return bs.sortDir === 'asc' ? -1 : 1;
    if (va > vb) return bs.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / bs.perPage));
  if (bs.page > totalPages) bs.page = totalPages;
  const startIdx = (bs.page - 1) * bs.perPage;
  const pageRows = rows.slice(startIdx, startIdx + bs.perPage);
  const allPageSelected = pageRows.length > 0 && pageRows.every(r => bs.selected.has(r.id));

  container.innerHTML = `
    <div class="space-y-5 animate-stagger">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-[#1E1B4B]">Cards & Upcoming Bills</h1>
          <p class="text-xs text-slate-500 mt-0.5">Manage virtual VISA cards, freeze controls, and scheduled recurring bills.</p>
        </div>
        <button id="addBillBtn" type="button" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta hover:brightness-110 transition">
          <i data-lucide="plus" class="w-4 h-4"></i> Schedule New Bill
        </button>
      </div>

      <!-- Top Grid: Virtual Cards + Bills Breakdown Donut -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 glass-card rounded-[26px] p-5 sm:p-6">
          <h2 class="text-[15px] font-semibold text-[#1E1B4B] mb-4">Your Velora Cards</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${state.cards.map(c => {
              const pct = Math.min(100, Math.round((c.spent / Math.max(1, c.limit)) * 100));
              return `
                <div class="space-y-3">
                  <button type="button" data-card-open="${escHtml(c.id)}" class="${c.style === 'obsidian' ? 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4F46E5] text-white' : 'velora-visa-card'} w-full aspect-[1.68/1] rounded-[20px] p-4 flex flex-col justify-between text-left shadow-lg hover:-translate-y-1 transition">
                    <div class="flex items-center justify-between relative z-10">
                      <span class="text-sm font-semibold ${c.style === 'obsidian' ? 'text-indigo-200' : 'text-[#2A2566]/65'}">${escHtml(c.name)}</span>
                      <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.frozen ? 'bg-rose-500 text-white' : 'bg-white/25 text-white'}">${c.frozen ? 'FROZEN' : 'ACTIVE'}</span>
                    </div>
                    <div class="relative z-10">
                      <p class="text-xs tracking-widest font-mono ${c.style === 'obsidian' ? 'text-white/90' : 'text-[#1E1B4B]/80'}">•••• •••• •••• ${escHtml(c.last4)}</p>
                      <div class="flex items-center justify-between mt-2">
                        <span class="text-[10px] ${c.style === 'obsidian' ? 'text-indigo-200' : 'text-slate-600'}">EXP ${escHtml(c.expiry)}</span>
                        <span class="text-base font-extrabold italic text-white">VISA</span>
                      </div>
                    </div>
                  </button>
                  <div class="glass-inner rounded-2xl p-3">
                    <div class="flex items-center justify-between text-[11px] mb-1.5">
                      <span class="text-slate-500">Monthly Usage (${pct}%)</span>
                      <span class="font-semibold text-[#1E1B4B]">${formatMoney(c.spent)} / ${formatMoney(c.limit)}</span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div class="h-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] rounded-full" style="width:${pct}%"></div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="lg:col-span-5 glass-card rounded-[26px] p-5 sm:p-6 flex flex-col">
          <div class="flex items-center justify-between mb-2">
            <div>
              <h2 class="text-[15px] font-semibold text-[#1E1B4B]">Bills by Category</h2>
              <p class="text-[11px] text-slate-400">Click a slice to filter the table below</p>
            </div>
            ${bs.category !== 'all' ? `<button id="clearBillCatFilter" type="button" class="text-[11px] font-semibold text-indigo-600 hover:underline">Clear: ${escHtml(bs.category)}</button>` : ''}
          </div>
          <div class="relative h-56 w-full my-auto">
            <canvas id="billsDonutChart"></canvas>
          </div>
        </div>
      </div>

      <!-- Bills CRUD Table -->
      <section class="glass-card rounded-[26px] p-5 sm:p-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div class="flex flex-wrap items-center gap-2.5 flex-1">
            <div class="relative flex-1 min-w-[200px] max-w-xs">
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input id="billSearchInput" type="text" value="${escHtml(bs.search)}" placeholder="Search bill title or plan..." class="w-full pl-9 pr-3 py-2 text-xs bg-white/85 border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400/30" />
            </div>
            <select id="billStatusFilter" class="text-xs font-medium bg-white/85 border border-slate-200/80 rounded-full px-3.5 py-2 text-slate-600">
              <option value="all" ${bs.status === 'all' ? 'selected' : ''}>All Status</option>
              <option value="Upcoming" ${bs.status === 'Upcoming' ? 'selected' : ''}>Upcoming</option>
              <option value="Scheduled" ${bs.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="Paid" ${bs.status === 'Paid' ? 'selected' : ''}>Paid</option>
            </select>
          </div>
        </div>

        ${bs.selected.size > 0 ? `
          <div class="mb-4 px-4 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200/70 flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold text-indigo-800">${bs.selected.size} bill(s) selected</span>
            <div class="flex items-center gap-2">
              <button id="billBulkPayBtn" type="button" class="px-3 py-1.5 rounded-full bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition">Pay Selected</button>
              <button id="billBulkDelBtn" type="button" class="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition">Delete Selected</button>
            </div>
          </div>
        ` : ''}

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr class="border-b border-slate-200/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-3 w-10"><input id="billSelectAll" type="checkbox" ${allPageSelected ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 cursor-pointer" /></th>
                <th class="py-3 px-3"><button type="button" data-bill-sort="title" class="inline-flex items-center gap-1 hover:text-indigo-600">Bill ${sortIcon(bs, 'title')}</button></th>
                <th class="py-3 px-3"><button type="button" data-bill-sort="category" class="inline-flex items-center gap-1 hover:text-indigo-600">Category ${sortIcon(bs, 'category')}</button></th>
                <th class="py-3 px-3"><button type="button" data-bill-sort="dueDays" class="inline-flex items-center gap-1 hover:text-indigo-600">Due ${sortIcon(bs, 'dueDays')}</button></th>
                <th class="py-3 px-3"><button type="button" data-bill-sort="status" class="inline-flex items-center gap-1 hover:text-indigo-600">Status ${sortIcon(bs, 'status')}</button></th>
                <th class="py-3 px-3 text-right"><button type="button" data-bill-sort="amount" class="inline-flex items-center gap-1 hover:text-indigo-600">Amount ${sortIcon(bs, 'amount')}</button></th>
                <th class="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100/80 text-xs">
              ${pageRows.length ? pageRows.map(b => `
                <tr class="hover:bg-white/75 transition">
                  <td class="py-3 px-3"><input type="checkbox" data-bill-check="${escHtml(b.id)}" ${bs.selected.has(b.id) ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 cursor-pointer" /></td>
                  <td class="py-3 px-3">
                    <button type="button" data-bill-detail="${escHtml(b.id)}" class="flex items-center gap-2.5 text-left">
                      <span class="w-8 h-8 rounded-full bg-indigo-50 text-[#312E81] flex items-center justify-center shrink-0"><i data-lucide="${escHtml(b.icon || 'receipt')}" class="w-4 h-4"></i></span>
                      <div>
                        <p class="font-semibold text-[#1E1B4B]">${escHtml(b.title)}</p>
                        <p class="text-[11px] text-slate-400">${escHtml(b.subtitle)}</p>
                      </div>
                    </button>
                  </td>
                  <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">${escHtml(b.category)}</span></td>
                  <td class="py-3 px-3 text-slate-600">${escHtml(b.dueLabel)}</td>
                  <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full font-semibold ${statusPillClass(b.status)}">${escHtml(b.status)}</span></td>
                  <td class="py-3 px-3 text-right font-semibold text-[#1E1B4B]">${formatMoney(b.amount)}</td>
                  <td class="py-3 px-3 text-right">
                    <div class="inline-flex items-center gap-1">
                      ${b.status !== 'Paid' ? `<button type="button" data-bill-pay="${escHtml(b.id)}" class="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 transition mr-1">Pay</button>` : ''}
                      <button type="button" data-bill-edit="${escHtml(b.id)}" title="Edit" class="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                      <button type="button" data-bill-delete="${escHtml(b.id)}" title="Delete" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="7" class="py-12 text-center">
                    <p class="text-sm font-medium text-slate-600">No bills match your filter</p>
                    <button id="billResetFiltersBtn" type="button" class="mt-3 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">Reset Filter</button>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing ${total ? startIdx + 1 : 0}–${Math.min(startIdx + bs.perPage, total)} of ${total} bills</span>
          <div class="flex items-center gap-1.5">
            <button id="billPrevPage" type="button" ${bs.page <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40">Previous</button>
            <span class="px-2 font-semibold text-[#1E1B4B]">${bs.page} / ${totalPages}</span>
            <button id="billNextPage" type="button" ${bs.page >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  `;

  bindCardsBillsEvents(pageRows, totalPages);
  renderBillsDonutChart();
}

function bindCardsBillsEvents(pageRows, totalPages) {
  const bs = tableState.bills;
  const reRender = () => {
    renderCardsBillsView(document.getElementById('viewContainer'));
    refreshIcons();
  };

  const addBtn = document.getElementById('addBillBtn');
  if (addBtn) addBtn.addEventListener('click', () => openBillFormModal(null));

  document.querySelectorAll('[data-card-open]').forEach(btn => {
    btn.addEventListener('click', () => openCardDetailDrawer(btn.dataset.cardOpen));
  });

  const clearCat = document.getElementById('clearBillCatFilter');
  if (clearCat) clearCat.addEventListener('click', () => { bs.category = 'all'; bs.page = 1; reRender(); });

  const searchInp = document.getElementById('billSearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', (e) => {
      bs.search = e.target.value;
      bs.page = 1;
      reRender();
      const ni = document.getElementById('billSearchInput');
      if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
    });
  }

  const stSel = document.getElementById('billStatusFilter');
  if (stSel) stSel.addEventListener('change', (e) => { bs.status = e.target.value; bs.page = 1; reRender(); });

  const resetBtn = document.getElementById('billResetFiltersBtn');
  if (resetBtn) resetBtn.addEventListener('click', () => { bs.search = ''; bs.status = 'all'; bs.category = 'all'; bs.page = 1; reRender(); });

  const selAll = document.getElementById('billSelectAll');
  if (selAll) {
    selAll.addEventListener('change', (e) => {
      pageRows.forEach(r => e.target.checked ? bs.selected.add(r.id) : bs.selected.delete(r.id));
      reRender();
    });
  }

  document.querySelectorAll('[data-bill-check]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const id = cb.dataset.billCheck;
      if (e.target.checked) bs.selected.add(id); else bs.selected.delete(id);
      reRender();
    });
  });

  const bulkPay = document.getElementById('billBulkPayBtn');
  if (bulkPay) {
    bulkPay.addEventListener('click', () => {
      let paidCount = 0;
      state.bills.forEach(b => {
        if (bs.selected.has(b.id) && b.status !== 'Paid') {
          payBillById(b.id, true);
          paidCount++;
        }
      });
      bs.selected.clear();
      saveState();
      reRender();
      showToast(paidCount ? `Paid ${paidCount} bill(s) & updated ledger` : 'Selected bills are already paid');
    });
  }

  const bulkDel = document.getElementById('billBulkDelBtn');
  if (bulkDel) {
    bulkDel.addEventListener('click', () => {
      openConfirmModal('Delete Selected Bills', `Delete ${bs.selected.size} selected bill(s)?`, () => {
        state.bills = state.bills.filter(b => !bs.selected.has(b.id));
        bs.selected.clear();
        saveState();
        reRender();
        showToast('Selected bills deleted');
      });
    });
  }

  document.querySelectorAll('[data-bill-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.billSort;
      if (bs.sortBy === f) bs.sortDir = bs.sortDir === 'asc' ? 'desc' : 'asc';
      else { bs.sortBy = f; bs.sortDir = 'asc'; }
      reRender();
    });
  });

  document.querySelectorAll('[data-bill-pay]').forEach(btn => {
    btn.addEventListener('click', () => {
      payBillById(btn.dataset.billPay);
      reRender();
    });
  });

  document.querySelectorAll('[data-bill-detail]').forEach(btn => {
    btn.addEventListener('click', () => openBillDetailDrawer(btn.dataset.billDetail));
  });
  document.querySelectorAll('[data-bill-edit]').forEach(btn => {
    btn.addEventListener('click', () => openBillFormModal(btn.dataset.billEdit));
  });
  document.querySelectorAll('[data-bill-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      const b = state.bills.find(x => x.id === btn.dataset.billDelete);
      if (!b) return;
      openConfirmModal('Delete Bill', `Remove "${b.title}" (${formatMoney(b.amount)})?`, () => {
        state.bills = state.bills.filter(x => x.id !== b.id);
        bs.selected.delete(b.id);
        saveState();
        reRender();
        showToast('Bill removed');
      });
    });
  });

  const prevBtn = document.getElementById('billPrevPage');
  if (prevBtn) prevBtn.addEventListener('click', () => { if (bs.page > 1) { bs.page--; reRender(); } });
  const nextBtn = document.getElementById('billNextPage');
  if (nextBtn) nextBtn.addEventListener('click', () => { if (bs.page < totalPages) { bs.page++; reRender(); } });
}

function renderBillsDonutChart() {
  destroyChart('billsDonut');
  const canvas = document.getElementById('billsDonutChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const byCat = {};
  state.bills.forEach(b => {
    byCat[b.category] = (byCat[b.category] || 0) + Number(b.amount || 0);
  });
  const labels = Object.keys(byCat);
  const data = labels.map(k => Number(byCat[k].toFixed(2)));
  const palette = ['#312E81', '#4F46E5', '#818CF8', '#F59E0B', '#10B981', '#EC4899'];

  chartInstances.billsDonut = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: labels.map((_, i) => palette[i % palette.length]),
        borderWidth: 3,
        borderColor: '#FFFFFF',
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      onClick: (_, elements) => {
        if (elements && elements.length > 0) {
          const cat = labels[elements[0].index];
          tableState.bills.category = tableState.bills.category === cat ? 'all' : cat;
          tableState.bills.page = 1;
          renderCardsBillsView(document.getElementById('viewContainer'));
          refreshIcons();
        }
      },
      plugins: {
        legend: {
          position: 'right',
          labels: { usePointStyle: true, boxWidth: 8, font: { size: 11, weight: 500 }, color: '#475569' }
        },
        tooltip: {
          backgroundColor: '#1E1B4B',
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatMoney(ctx.raw)}`
          }
        }
      }
    }
  });
}

/* =========================================================================
   VIEW 4: CONTACTS & TRANSFERS (CHART + FULL CRUD TABLE)
   ========================================================================= */

function renderContactsView(container) {
  const cs = tableState.contacts;
  let rows = state.contacts.filter(c => {
    const q = cs.search.trim().toLowerCase();
    const matchQ = !q || c.name.toLowerCase().includes(q) || c.account.toLowerCase().includes(q) || c.bank.toLowerCase().includes(q);
    const matchTag = cs.tag === 'all' || c.tag === cs.tag;
    return matchQ && matchTag;
  });

  rows.sort((a, b) => {
    let va = a[cs.sortBy], vb = b[cs.sortBy];
    if (cs.sortBy === 'totalSent') { va = Number(va); vb = Number(vb); }
    else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
    if (va < vb) return cs.sortDir === 'asc' ? -1 : 1;
    if (va > vb) return cs.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / cs.perPage));
  if (cs.page > totalPages) cs.page = totalPages;
  const startIdx = (cs.page - 1) * cs.perPage;
  const pageRows = rows.slice(startIdx, startIdx + cs.perPage);
  const allPageSelected = pageRows.length > 0 && pageRows.every(r => cs.selected.has(r.id));

  container.innerHTML = `
    <div class="space-y-5 animate-stagger">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-[#1E1B4B]">Contacts & Transfers</h1>
          <p class="text-xs text-slate-500 mt-0.5">Manage saved recipients for instant Send Money transfers.</p>
        </div>
        <button id="addContactBtn" type="button" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta hover:brightness-110 transition">
          <i data-lucide="user-plus" class="w-4 h-4"></i> Add Recipient
        </button>
      </div>

      <!-- Transfer Volume Chart -->
      <section class="glass-card rounded-[26px] p-5 sm:p-6">
        <h2 class="text-[15px] font-semibold text-[#1E1B4B] mb-3">Transfer Volume by Recipient</h2>
        <div class="relative h-56 w-full">
          <canvas id="contactsVolumeChart"></canvas>
        </div>
      </section>

      <!-- Contacts Table -->
      <section class="glass-card rounded-[26px] p-5 sm:p-6">
        <div class="flex flex-wrap items-center gap-2.5 mb-4">
          <div class="relative flex-1 min-w-[200px] max-w-xs">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input id="ctSearchInput" type="text" value="${escHtml(cs.search)}" placeholder="Search recipient, account, bank..." class="w-full pl-9 pr-3 py-2 text-xs bg-white/85 border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400/30" />
          </div>
          <select id="ctTagFilter" class="text-xs font-medium bg-white/85 border border-slate-200/80 rounded-full px-3.5 py-2 text-slate-600">
            <option value="all" ${cs.tag === 'all' ? 'selected' : ''}>All Groups</option>
            <option value="Favorite" ${cs.tag === 'Favorite' ? 'selected' : ''}>Favorite</option>
            <option value="Team" ${cs.tag === 'Team' ? 'selected' : ''}>Team</option>
            <option value="Partner" ${cs.tag === 'Partner' ? 'selected' : ''}>Partner</option>
            <option value="Vendor" ${cs.tag === 'Vendor' ? 'selected' : ''}>Vendor</option>
          </select>
        </div>

        ${cs.selected.size > 0 ? `
          <div class="mb-4 px-4 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200/70 flex items-center justify-between">
            <span class="text-xs font-semibold text-indigo-800">${cs.selected.size} contact(s) selected</span>
            <button id="ctBulkDelBtn" type="button" class="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition">Delete Selected</button>
          </div>
        ` : ''}

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr class="border-b border-slate-200/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-3 w-10"><input id="ctSelectAll" type="checkbox" ${allPageSelected ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 cursor-pointer" /></th>
                <th class="py-3 px-3"><button type="button" data-ct-sort="name" class="inline-flex items-center gap-1 hover:text-indigo-600">Recipient ${sortIcon(cs, 'name')}</button></th>
                <th class="py-3 px-3"><button type="button" data-ct-sort="bank" class="inline-flex items-center gap-1 hover:text-indigo-600">Bank ${sortIcon(cs, 'bank')}</button></th>
                <th class="py-3 px-3"><button type="button" data-ct-sort="tag" class="inline-flex items-center gap-1 hover:text-indigo-600">Group ${sortIcon(cs, 'tag')}</button></th>
                <th class="py-3 px-3 text-right"><button type="button" data-ct-sort="totalSent" class="inline-flex items-center gap-1 hover:text-indigo-600">Total Sent ${sortIcon(cs, 'totalSent')}</button></th>
                <th class="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100/80 text-xs">
              ${pageRows.length ? pageRows.map(c => `
                <tr class="hover:bg-white/75 transition">
                  <td class="py-3 px-3"><input type="checkbox" data-ct-check="${escHtml(c.id)}" ${cs.selected.has(c.id) ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 cursor-pointer" /></td>
                  <td class="py-3 px-3">
                    <div class="flex items-center gap-2.5">
                      <img src="${escHtml(c.avatar)}" alt="${escHtml(c.name)}" class="w-9 h-9 rounded-full object-cover shrink-0" data-avatar-initials="${escHtml(getInitials(c.name))}" />
                      <div>
                        <p class="font-semibold text-[#1E1B4B]">${escHtml(c.name)}</p>
                        <p class="text-[11px] text-slate-400">${escHtml(c.account)}</p>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-3 text-slate-600">${escHtml(c.bank)}</td>
                  <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">${escHtml(c.tag)}</span></td>
                  <td class="py-3 px-3 text-right font-semibold text-[#1E1B4B]">${formatMoney(c.totalSent)}</td>
                  <td class="py-3 px-3 text-right">
                    <div class="inline-flex items-center gap-1">
                      <button type="button" data-ct-send="${escHtml(c.id)}" class="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 transition mr-1">Send</button>
                      <button type="button" data-ct-edit="${escHtml(c.id)}" title="Edit" class="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                      <button type="button" data-ct-delete="${escHtml(c.id)}" title="Delete" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="6" class="py-12 text-center">
                    <p class="text-sm font-medium text-slate-600">No contacts found</p>
                    <button id="ctResetFiltersBtn" type="button" class="mt-3 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">Reset Filter</button>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing ${total ? startIdx + 1 : 0}–${Math.min(startIdx + cs.perPage, total)} of ${total} contacts</span>
          <div class="flex items-center gap-1.5">
            <button id="ctPrevPage" type="button" ${cs.page <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40">Previous</button>
            <span class="px-2 font-semibold text-[#1E1B4B]">${cs.page} / ${totalPages}</span>
            <button id="ctNextPage" type="button" ${cs.page >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  `;

  bindContactsEvents(pageRows, totalPages);
  renderContactsVolumeChart();
}

function bindContactsEvents(pageRows, totalPages) {
  const cs = tableState.contacts;
  const reRender = () => {
    renderContactsView(document.getElementById('viewContainer'));
    refreshIcons();
  };

  const addBtn = document.getElementById('addContactBtn');
  if (addBtn) addBtn.addEventListener('click', () => openContactFormModal(null));

  const searchInp = document.getElementById('ctSearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', (e) => {
      cs.search = e.target.value;
      cs.page = 1;
      reRender();
      const ni = document.getElementById('ctSearchInput');
      if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
    });
  }

  const tagSel = document.getElementById('ctTagFilter');
  if (tagSel) tagSel.addEventListener('change', (e) => { cs.tag = e.target.value; cs.page = 1; reRender(); });

  const resetBtn = document.getElementById('ctResetFiltersBtn');
  if (resetBtn) resetBtn.addEventListener('click', () => { cs.search = ''; cs.tag = 'all'; cs.page = 1; reRender(); });

  const selAll = document.getElementById('ctSelectAll');
  if (selAll) {
    selAll.addEventListener('change', (e) => {
      pageRows.forEach(r => e.target.checked ? cs.selected.add(r.id) : cs.selected.delete(r.id));
      reRender();
    });
  }

  document.querySelectorAll('[data-ct-check]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const id = cb.dataset.ctCheck;
      if (e.target.checked) cs.selected.add(id); else cs.selected.delete(id);
      reRender();
    });
  });

  const bulkDel = document.getElementById('ctBulkDelBtn');
  if (bulkDel) {
    bulkDel.addEventListener('click', () => {
      if (state.contacts.length - cs.selected.size < 1) {
        showToast('Keep at least one recipient in contacts', 'error');
        return;
      }
      openConfirmModal('Delete Contacts', `Delete ${cs.selected.size} selected contact(s)?`, () => {
        state.contacts = state.contacts.filter(c => !cs.selected.has(c.id));
        cs.selected.clear();
        if (!state.contacts.find(c => c.id === state.selectedRecipientId)) {
          state.selectedRecipientId = state.contacts[0].id;
        }
        saveState();
        reRender();
        showToast('Selected contacts deleted');
      });
    });
  }

  document.querySelectorAll('[data-ct-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.ctSort;
      if (cs.sortBy === f) cs.sortDir = cs.sortDir === 'asc' ? 'desc' : 'asc';
      else { cs.sortBy = f; cs.sortDir = 'asc'; }
      reRender();
    });
  });

  document.querySelectorAll('[data-ct-send]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedRecipientId = btn.dataset.ctSend;
      saveState();
      navigateTo('overview');
      showToast('Recipient loaded in Send Money', 'info');
    });
  });

  document.querySelectorAll('[data-ct-edit]').forEach(btn => {
    btn.addEventListener('click', () => openContactFormModal(btn.dataset.ctEdit));
  });

  document.querySelectorAll('[data-ct-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.contacts.length <= 1) {
        showToast('Keep at least one recipient in contacts', 'error');
        return;
      }
      const c = state.contacts.find(x => x.id === btn.dataset.ctDelete);
      if (!c) return;
      openConfirmModal('Delete Contact', `Remove "${c.name}" from saved recipients?`, () => {
        state.contacts = state.contacts.filter(x => x.id !== c.id);
        cs.selected.delete(c.id);
        if (state.selectedRecipientId === c.id) state.selectedRecipientId = state.contacts[0].id;
        saveState();
        reRender();
        showToast('Contact removed');
      });
    });
  });

  const prevBtn = document.getElementById('ctPrevPage');
  if (prevBtn) prevBtn.addEventListener('click', () => { if (cs.page > 1) { cs.page--; reRender(); } });
  const nextBtn = document.getElementById('ctNextPage');
  if (nextBtn) nextBtn.addEventListener('click', () => { if (cs.page < totalPages) { cs.page++; reRender(); } });
}

function renderContactsVolumeChart() {
  destroyChart('contactsVol');
  const canvas = document.getElementById('contactsVolumeChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const sorted = [...state.contacts].sort((a, b) => b.totalSent - a.totalSent).slice(0, 7);
  chartInstances.contactsVol = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: sorted.map(c => c.name.split(' ')[0]),
      datasets: [{
        label: 'Total Sent ($)',
        data: sorted.map(c => c.totalSent),
        backgroundColor: sorted.map((_, i) => i === 0 ? '#312E81' : '#6366F1'),
        borderRadius: 10,
        barPercentage: 0.55,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1E1B4B',
          padding: 10,
          cornerRadius: 10,
          callbacks: { label: (ctx) => `Total Sent: ${formatMoney(ctx.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: '#64748B', font: { size: 11 } } },
        y: { grid: { color: 'rgba(148,163,184,0.16)' }, border: { display: false }, ticks: { color: '#64748B', callback: v => '$' + v } }
      }
    }
  });
}

/* =========================================================================
   VIEW 5: SETTINGS & PREFERENCES
   ========================================================================= */

function renderSettingsView(container) {
  container.innerHTML = `
    <div class="max-w-3xl space-y-5 animate-stagger">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-[#1E1B4B]">Account Settings</h1>
        <p class="text-xs text-slate-500 mt-0.5">Configure Velora profile, security preferences, and local data storage.</p>
      </div>

      <section class="glass-card rounded-[26px] p-6 space-y-5">
        <div class="flex items-center gap-4 pb-5 border-b border-slate-100">
          <img src="${escHtml(state.user.avatar)}" alt="${escHtml(state.user.name)}" class="w-16 h-16 rounded-full object-cover ring-4 ring-white shadow-md" data-avatar-initials="EV" />
          <div>
            <h2 class="text-base font-semibold text-[#1E1B4B]">${escHtml(state.user.name)}</h2>
            <p class="text-xs text-slate-500">${escHtml(state.user.email)} • ${escHtml(state.user.role)}</p>
          </div>
        </div>

        <form id="settingsForm" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-600 mb-1.5">Full Name</label>
              <input id="setUserName" type="text" value="${escHtml(state.user.name)}" required class="w-full px-3.5 py-2.5 text-sm bg-white/90 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400/40" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-600 mb-1.5">Email Address</label>
              <input id="setUserEmail" type="email" value="${escHtml(state.user.email)}" required class="w-full px-3.5 py-2.5 text-sm bg-white/90 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400/40" />
            </div>
          </div>

          <div class="space-y-3 pt-2">
            <label class="glass-inner rounded-2xl p-3.5 flex items-center justify-between cursor-pointer">
              <div>
                <p class="text-xs font-semibold text-[#1E1B4B]">Two-Factor Authentication (2FA)</p>
                <p class="text-[11px] text-slate-400">Require biometric or code verification on transfers over $500.</p>
              </div>
              <input id="set2FA" type="checkbox" ${state.user.twoFactorEnabled ? 'checked' : ''} class="w-4 h-4 accent-indigo-600" />
            </label>

            <label class="glass-inner rounded-2xl p-3.5 flex items-center justify-between cursor-pointer">
              <div>
                <p class="text-xs font-semibold text-[#1E1B4B]">Instant Transfer Alerts</p>
                <p class="text-[11px] text-slate-400">Push real-time notifications for incoming and outgoing transfers.</p>
              </div>
              <input id="setNotif" type="checkbox" ${state.user.notificationsEnabled ? 'checked' : ''} class="w-4 h-4 accent-indigo-600" />
            </label>

            <label class="glass-inner rounded-2xl p-3.5 flex items-center justify-between cursor-pointer">
              <div>
                <p class="text-xs font-semibold text-[#1E1B4B]">Auto-Pay Recurring Bills</p>
                <p class="text-[11px] text-slate-400">Automatically pay utility bills 24 hours before due date.</p>
              </div>
              <input id="setAutoPay" type="checkbox" ${state.user.autoPayBills ? 'checked' : ''} class="w-4 h-4 accent-indigo-600" />
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button id="settingsResetDataBtn" type="button" class="px-4 py-2.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition">
              Reset Data Default
            </button>
            <button type="submit" class="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta hover:brightness-110 transition">
              Save Preferences
            </button>
          </div>
        </form>
      </section>
    </div>
  `;

  const form = document.getElementById('settingsForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      state.user.name = document.getElementById('setUserName').value.trim() || state.user.name;
      state.user.email = document.getElementById('setUserEmail').value.trim() || state.user.email;
      state.user.twoFactorEnabled = document.getElementById('set2FA').checked;
      state.user.notificationsEnabled = document.getElementById('setNotif').checked;
      state.user.autoPayBills = document.getElementById('setAutoPay').checked;
      saveState();
      showToast('Account preferences saved');
      renderSettingsView(document.getElementById('viewContainer'));
      refreshIcons();
    });
  }

  const resetBtn = document.getElementById('settingsResetDataBtn');
  if (resetBtn) resetBtn.addEventListener('click', confirmResetDefaultData);
}

/* =========================================================================
   SHARED HELPERS, MODALS, DRAWERS & CRUD OPERATIONS
   ========================================================================= */

function sortIcon(ts, field) {
  if (ts.sortBy !== field) return `<i data-lucide="chevrons-up-down" class="w-3 h-3 opacity-45"></i>`;
  return ts.sortDir === 'asc'
    ? `<i data-lucide="chevron-up" class="w-3.5 h-3.5 text-indigo-600"></i>`
    : `<i data-lucide="chevron-down" class="w-3.5 h-3.5 text-indigo-600"></i>`;
}

function statusPillClass(status) {
  if (status === 'Completed' || status === 'Paid') return 'bg-emerald-100 text-emerald-700';
  if (status === 'Pending' || status === 'Upcoming' || status === 'Scheduled') return 'bg-amber-100 text-amber-700';
  return 'bg-rose-100 text-rose-700';
}

function openConfirmModal(title, message, onConfirm) {
  openModal(title, `
    <p class="text-sm text-slate-600 leading-relaxed">${escHtml(message)}</p>
    <div class="mt-6 flex items-center justify-end gap-2.5">
      <button id="confirmCancelBtn" type="button" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold hover:bg-slate-200 transition">Cancel</button>
      <button id="confirmOkBtn" type="button" class="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition">Confirm</button>
    </div>
  `);
  document.getElementById('confirmCancelBtn').addEventListener('click', closeModal);
  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

function confirmResetDefaultData() {
  openConfirmModal('Reset Data Default', 'Restore all Velora balances, transactions, bills, cards, and contacts to their original default values?', () => {
    state = getDefaultState();
    saveState();
    renderNotifications();
    navigateTo(currentRoute);
    showToast('All Velora data reset to default');
  });
}

function handleSendMoneySubmit() {
  const inp = document.getElementById('sendMoneyInput');
  const raw = parseFloat(String(inp ? inp.value : state.sendAmount).replace(/[^0-9.]/g, ''));
  if (!raw || raw <= 0) {
    showToast('Please enter a valid transfer amount greater than 0', 'error');
    return;
  }
  const fx = FX_RATES[state.sendCurrency] || FX_RATES.USD;
  const usdAmount = Number((raw / fx.rate).toFixed(2));
  const m = computeMetrics();
  if (usdAmount > m.availableBalance) {
    showToast('Insufficient Available Balance for this transfer', 'error');
    return;
  }

  const recipient = state.contacts.find(c => c.id === state.selectedRecipientId) || state.contacts[0];
  const card = state.cards.find(c => c.id === state.selectedCardId) || state.cards[0];
  if (card.frozen) {
    showToast(`${card.name} is currently frozen. Unfreeze or pick another card.`, 'error');
    return;
  }

  openModal('Confirm Demo Transfer', `
    <div class="space-y-4">
      <div class="glass-inner rounded-2xl p-4 flex items-center gap-3">
        <img src="${escHtml(recipient.avatar)}" alt="${escHtml(recipient.name)}" class="w-11 h-11 rounded-full object-cover" data-avatar-initials="${escHtml(getInitials(recipient.name))}" />
        <div>
          <p class="text-sm font-semibold text-[#1E1B4B]">${escHtml(recipient.name)}</p>
          <p class="text-xs text-slate-400">${escHtml(recipient.account)} • ${escHtml(recipient.bank)}</p>
        </div>
      </div>
      <div class="rounded-2xl bg-indigo-50/70 p-4 space-y-2 text-xs">
        <div class="flex justify-between"><span class="text-slate-500">Transfer Amount</span><span class="font-semibold text-[#1E1B4B]">${fx.symbol}${raw.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${fx.label}</span></div>
        <div class="flex justify-between"><span class="text-slate-500">USD Equivalent</span><span class="font-semibold text-[#1E1B4B]">${formatMoney(usdAmount)}</span></div>
        <div class="flex justify-between"><span class="text-slate-500">Source Card</span><span class="font-semibold text-[#1E1B4B]">${escHtml(card.name)} •••• ${escHtml(card.last4)}</span></div>
        <div class="flex justify-between"><span class="text-slate-500">Delivery</span><span class="font-semibold text-emerald-600">Instant – 10 min ($0 fee)</span></div>
      </div>
      <div class="flex justify-end gap-2.5 pt-2">
        <button id="cancelSendBtn" type="button" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">Cancel</button>
        <button id="confirmSendBtn" type="button" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta">Simulate ${formatMoney(usdAmount)}</button>
      </div>
    </div>
  `);

  document.getElementById('cancelSendBtn').addEventListener('click', closeModal);
  document.getElementById('confirmSendBtn').addEventListener('click', () => {
    const nowStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    state.transactions.unshift({
      id: 'tx_' + Date.now(),
      name: recipient.name,
      avatar: recipient.avatar,
      date: '2026-12-25',
      timeLabel: `Today, ${nowStr}`,
      amount: -usdAmount,
      type: 'expense',
      category: 'Transfer',
      status: 'Completed',
      account: recipient.account,
      note: `Instant transfer via ${card.name}`
    });
    recipient.totalSent = Number((recipient.totalSent + usdAmount).toFixed(2));
    card.spent = Number((card.spent + usdAmount).toFixed(2));
    state.notifications.unshift({
      id: 'n_' + Date.now(),
      title: 'Transfer Sent Successfully',
      body: `You sent ${formatMoney(usdAmount)} to ${recipient.name}.`,
      time: 'Just now',
      read: false,
      type: 'info'
    });
    saveState();
    closeModal();
    renderNotifications();
    navigateTo('overview');
    showToast(`Sent ${formatMoney(usdAmount)} to ${recipient.name}`);
  });
}

function openAddFundsModal() {
  openModal('Add Funds to Velora', `
    <form id="addFundsForm" class="space-y-4">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1.5">Deposit Amount (USD)</label>
        <input id="depositAmountInput" type="number" step="0.01" min="1" value="500.00" required class="w-full px-4 py-2.5 text-lg font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400/40" />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1.5">Funding Source</label>
        <select id="depositSourceInput" class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl">
          <option value="External Bank ACH">External Bank ACH (Instant)</option>
          <option value="Apple Pay / Debit">Apple Pay / Debit Card</option>
          <option value="Wire Transfer">Domestic Wire Transfer</option>
        </select>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" id="cancelFundsBtn" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">Cancel</button>
        <button type="submit" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta">Add Funds</button>
      </div>
    </form>
  `);
  document.getElementById('cancelFundsBtn').addEventListener('click', closeModal);
  document.getElementById('addFundsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = parseFloat(document.getElementById('depositAmountInput').value);
    const src = document.getElementById('depositSourceInput').value;
    if (!amt || amt <= 0) return;
    const nowStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    state.transactions.unshift({
      id: 'tx_' + Date.now(),
      name: src,
      avatar: state.user.avatar,
      date: '2026-12-25',
      timeLabel: `Today, ${nowStr}`,
      amount: amt,
      type: 'income',
      category: 'Deposit',
      status: 'Completed',
      account: 'Velora Vault',
      note: 'Quick Actions Top-up'
    });
    saveState();
    closeModal();
    navigateTo(currentRoute);
    showToast(`Added ${formatMoney(amt)} to Available Balance`);
  });
}

function openEditLimitModal() {
  openModal('Adjust Available Spending Limit', `
    <form id="limitForm" class="space-y-4">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1.5">Available Limit Remaining (USD)</label>
        <input id="limitInputVal" type="number" min="100" max="50000" step="50" value="${state.user.availableLimit}" required class="w-full px-4 py-2.5 text-base font-semibold bg-slate-50 border border-slate-200 rounded-xl" />
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" id="cancelLimitBtn" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-full bg-indigo-600 text-white text-xs font-semibold">Update Limit</button>
      </div>
    </form>
  `);
  document.getElementById('cancelLimitBtn').addEventListener('click', closeModal);
  document.getElementById('limitForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.user.availableLimit = Math.max(100, Number(document.getElementById('limitInputVal').value) || 3600);
    saveState();
    closeModal();
    navigateTo('overview');
    showToast(`Available limit updated to ${formatMoney(state.user.availableLimit)}`);
  });
}

function openQrModal() {
  openModal('Velora Instant QR Pay', `
    <div class="text-center space-y-4">
      <p class="text-xs text-slate-500">Scan to pay <strong>${escHtml(state.user.name)}</strong> directly into Velora Vault.</p>
      <div class="inline-flex p-5 rounded-3xl bg-white border border-indigo-100 shadow-lg">
        <svg width="160" height="160" viewBox="0 0 160 160" fill="none" aria-label="Velora Payment QR">
          <rect width="160" height="160" rx="14" fill="#FFFFFF"/>
          <rect x="14" y="14" width="42" height="42" rx="8" stroke="#312E81" stroke-width="6"/>
          <rect x="26" y="26" width="18" height="18" rx="3" fill="#4F46E5"/>
          <rect x="104" y="14" width="42" height="42" rx="8" stroke="#312E81" stroke-width="6"/>
          <rect x="116" y="26" width="18" height="18" rx="3" fill="#4F46E5"/>
          <rect x="14" y="104" width="42" height="42" rx="8" stroke="#312E81" stroke-width="6"/>
          <rect x="26" y="116" width="18" height="18" rx="3" fill="#4F46E5"/>
          <rect x="70" y="18" width="10" height="10" rx="2" fill="#312E81"/>
          <rect x="84" y="34" width="10" height="10" rx="2" fill="#4F46E5"/>
          <rect x="70" y="52" width="22" height="10" rx="2" fill="#312E81"/>
          <rect x="18" y="70" width="22" height="10" rx="2" fill="#312E81"/>
          <rect x="52" y="70" width="10" height="24" rx="2" fill="#4F46E5"/>
          <rect x="70" y="70" width="20" height="20" rx="5" fill="#F59E0B"/>
          <rect x="100" y="70" width="20" height="10" rx="2" fill="#312E81"/>
          <rect x="130" y="70" width="16" height="26" rx="2" fill="#4F46E5"/>
          <rect x="70" y="104" width="18" height="14" rx="2" fill="#312E81"/>
          <rect x="98" y="104" width="14" height="28" rx="2" fill="#4F46E5"/>
          <rect x="122" y="116" width="24" height="14" rx="2" fill="#312E81"/>
          <rect x="70" y="132" width="20" height="14" rx="2" fill="#4F46E5"/>
        </svg>
      </div>
      <div class="glass-inner rounded-xl px-3 py-2 flex items-center justify-between text-xs">
        <span class="font-mono text-slate-600">@elena.velora / AC-4125</span>
        <button id="copyQrIdBtn" type="button" class="text-indigo-600 font-semibold hover:underline">Copy ID</button>
      </div>
    </div>
  `);
  document.getElementById('copyQrIdBtn').addEventListener('click', () => {
    copyText('@elena.velora / AC-4125');
    showToast('Velora QR Pay ID copied');
  });
}

function openRecipientPickerModal() {
  openModal('Choose Recipient', `
    <div class="space-y-2 max-h-80 overflow-y-auto">
      ${state.contacts.map(c => `
        <button type="button" data-pick-rec="${escHtml(c.id)}" class="w-full p-3 rounded-2xl border ${c.id === state.selectedRecipientId ? 'bg-indigo-50 border-indigo-300' : 'bg-white border-slate-100 hover:bg-slate-50'} flex items-center justify-between transition text-left">
          <div class="flex items-center gap-3">
            <img src="${escHtml(c.avatar)}" alt="${escHtml(c.name)}" class="w-10 h-10 rounded-full object-cover" data-avatar-initials="${escHtml(getInitials(c.name))}" />
            <div>
              <p class="text-xs font-semibold text-[#1E1B4B]">${escHtml(c.name)}</p>
              <p class="text-[11px] text-slate-400">${escHtml(c.account)} • ${escHtml(c.bank)}</p>
            </div>
          </div>
          ${c.id === state.selectedRecipientId ? '<span class="text-[11px] font-semibold text-indigo-600">Selected</span>' : ''}
        </button>
      `).join('')}
    </div>
  `);
  document.querySelectorAll('[data-pick-rec]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedRecipientId = btn.dataset.pickRec;
      saveState();
      closeModal();
      navigateTo('overview');
    });
  });
}

function openCardPickerModal() {
  openModal('Choose Payment Card', `
    <div class="space-y-2.5">
      ${state.cards.map(c => `
        <button type="button" data-pick-card="${escHtml(c.id)}" class="w-full p-3.5 rounded-2xl border ${c.id === state.selectedCardId ? 'bg-indigo-50 border-indigo-300' : 'bg-white border-slate-100 hover:bg-slate-50'} flex items-center justify-between transition text-left">
          <div>
            <p class="text-xs font-semibold text-[#1E1B4B]">${escHtml(c.name)}</p>
            <p class="text-[11px] text-slate-400">•••• •••• ${escHtml(c.last4)} • Limit ${formatMoney(c.limit)}</p>
          </div>
          <span class="text-[11px] font-semibold ${c.frozen ? 'text-rose-600' : 'text-indigo-600'}">${c.frozen ? 'Frozen' : (c.id === state.selectedCardId ? 'Active' : 'Select')}</span>
        </button>
      `).join('')}
    </div>
  `);
  document.querySelectorAll('[data-pick-card]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedCardId = btn.dataset.pickCard;
      saveState();
      closeModal();
      navigateTo('overview');
    });
  });
}

function openTransactionDetailDrawer(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  openDrawer('Transaction Details', `
    <div class="space-y-5">
      <div class="flex items-center gap-3.5 pb-4 border-b border-slate-100">
        <img src="${escHtml(tx.avatar)}" alt="${escHtml(tx.name)}" class="w-14 h-14 rounded-full object-cover ring-4 ring-indigo-50" data-avatar-initials="${escHtml(getInitials(tx.name))}" />
        <div>
          <h4 class="text-base font-semibold text-[#1E1B4B]">${escHtml(tx.name)}</h4>
          <p class="text-xs text-slate-400">${escHtml(tx.account)}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-indigo-50/60 p-4 text-center">
        <p class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">${tx.amount >= 0 ? 'Credit Received' : 'Debit Sent'}</p>
        <p class="text-3xl font-bold mt-1 ${tx.amount >= 0 ? 'text-emerald-600' : 'text-[#1E1B4B]'}">${formatMoney(tx.amount, true)}</p>
        <span class="inline-block mt-2 px-3 py-0.5 rounded-full text-[11px] font-semibold ${statusPillClass(tx.status)}">${escHtml(tx.status)}</span>
      </div>

      <div class="space-y-2.5 text-xs">
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Category</span><span class="font-semibold text-[#1E1B4B]">${escHtml(tx.category)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Date & Time</span><span class="font-semibold text-[#1E1B4B]">${escHtml(tx.date)} (${escHtml(tx.timeLabel)})</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Reference Note</span><span class="font-medium text-slate-700 text-right max-w-[60%]">${escHtml(tx.note || '—')}</span></div>
      </div>

      <div class="flex items-center gap-2.5 pt-3">
        <button id="drawerEditTxBtn" type="button" class="flex-1 py-2.5 rounded-full bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Edit Entry</button>
        <button id="drawerDelTxBtn" type="button" class="px-4 py-2.5 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition">Delete</button>
      </div>
    </div>
  `);

  document.getElementById('drawerEditTxBtn').addEventListener('click', () => {
    closeDrawer();
    openTxFormModal(tx.id);
  });
  document.getElementById('drawerDelTxBtn').addEventListener('click', () => {
    closeDrawer();
    openConfirmModal('Delete Transaction', `Delete "${tx.name}" (${formatMoney(tx.amount, true)})?`, () => {
      state.transactions = state.transactions.filter(t => t.id !== tx.id);
      saveState();
      navigateTo(currentRoute);
      showToast('Transaction deleted');
    });
  });
}

function openTxFormModal(editId) {
  const existing = editId ? state.transactions.find(t => t.id === editId) : null;
  openModal(existing ? 'Edit Transaction' : 'Add New Transaction', `
    <form id="txCrudForm" class="space-y-3.5 text-xs">
      <div>
        <label class="block font-medium text-slate-600 mb-1">Counterparty Name *</label>
        <input id="txFormName" type="text" value="${escHtml(existing ? existing.name : '')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" placeholder="e.g. Jerome Bell" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Type *</label>
          <select id="txFormType" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <option value="income" ${existing && existing.type === 'income' ? 'selected' : ''}>Income (+)</option>
            <option value="expense" ${!existing || existing.type === 'expense' ? 'selected' : ''}>Expense (-)</option>
          </select>
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Amount (USD) *</label>
          <input id="txFormAmount" type="number" step="0.01" min="0.01" value="${existing ? Math.abs(existing.amount) : ''}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" placeholder="125.00" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Category</label>
          <select id="txFormCategory" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            ${['Transfer', 'Freelance', 'Revenue', 'Subscription', 'Dining', 'Shopping', 'Travel', 'Utilities', 'Deposit'].map(c => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Status</label>
          <select id="txFormStatus" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            ${['Completed', 'Pending', 'Failed'].map(s => `<option value="${s}" ${existing && existing.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block font-medium text-slate-600 mb-1">Date</label>
        <input id="txFormDate" type="date" value="${escHtml(existing ? existing.date : '2026-12-25')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
      </div>
      <div>
        <label class="block font-medium text-slate-600 mb-1">Note</label>
        <input id="txFormNote" type="text" value="${escHtml(existing ? existing.note : '')}" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Optional memo..." />
      </div>
      <p id="txFormErr" class="hidden text-rose-600 font-medium"></p>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" id="txFormCancel" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 font-semibold">Cancel</button>
        <button type="submit" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white font-semibold shadow-cta">${existing ? 'Save Changes' : 'Create Transaction'}</button>
      </div>
    </form>
  `);

  document.getElementById('txFormCancel').addEventListener('click', closeModal);
  document.getElementById('txCrudForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('txFormName').value.trim();
    const type = document.getElementById('txFormType').value;
    const absAmt = parseFloat(document.getElementById('txFormAmount').value);
    const category = document.getElementById('txFormCategory').value;
    const status = document.getElementById('txFormStatus').value;
    const date = document.getElementById('txFormDate').value;
    const note = document.getElementById('txFormNote').value.trim();
    const errEl = document.getElementById('txFormErr');

    if (!name || !absAmt || absAmt <= 0) {
      errEl.textContent = 'Please provide a valid name and positive amount.';
      errEl.classList.remove('hidden');
      return;
    }

    const signedAmt = type === 'income' ? absAmt : -absAmt;
    if (existing) {
      existing.name = name;
      existing.type = type;
      existing.amount = signedAmt;
      existing.category = category;
      existing.status = status;
      existing.date = date;
      existing.note = note;
    } else {
      const matchedContact = state.contacts.find(c => c.name.toLowerCase() === name.toLowerCase());
      state.transactions.unshift({
        id: 'tx_' + Date.now(),
        name,
        avatar: matchedContact ? matchedContact.avatar : AVATARS.user,
        date,
        timeLabel: 'Just now',
        amount: signedAmt,
        type,
        category,
        status,
        account: matchedContact ? matchedContact.account : 'AC: 5501 8820 VL01',
        note
      });
    }
    saveState();
    closeModal();
    navigateTo(currentRoute);
    showToast(existing ? 'Transaction updated' : 'Transaction added to ledger');
  });
}

function payBillById(billId, silent = false) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill || bill.status === 'Paid') return;
  bill.status = 'Paid';
  bill.dueLabel = 'Paid Today';
  const nowStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  state.transactions.unshift({
    id: 'tx_' + Date.now() + Math.floor(Math.random() * 99),
    name: bill.title,
    avatar: state.user.avatar,
    date: '2026-12-25',
    timeLabel: `Today, ${nowStr}`,
    amount: -Math.abs(bill.amount),
    type: 'expense',
    category: bill.category,
    status: 'Completed',
    account: bill.subtitle,
    note: 'Bill payment via Velora'
  });
  saveState();
  if (!silent) showToast(`Paid ${bill.title} (${formatMoney(bill.amount)})`);
}

function openBillDetailDrawer(billId) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill) return;
  openDrawer('Upcoming Payment Details', `
    <div class="space-y-5">
      <div class="flex items-center gap-3.5 pb-4 border-b border-slate-100">
        <span class="w-12 h-12 rounded-2xl bg-indigo-50 text-[#312E81] flex items-center justify-center">
          <i data-lucide="${escHtml(bill.icon || 'receipt')}" class="w-5 h-5"></i>
        </span>
        <div>
          <h4 class="text-base font-semibold text-[#1E1B4B]">${escHtml(bill.title)}</h4>
          <p class="text-xs text-slate-400">${escHtml(bill.subtitle)}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-indigo-50/60 p-4 text-center">
        <p class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Amount Due</p>
        <p class="text-3xl font-bold text-[#1E1B4B] mt-1">${formatMoney(bill.amount)}</p>
        <span class="inline-block mt-2 px-3 py-0.5 rounded-full text-[11px] font-semibold ${statusPillClass(bill.status)}">${escHtml(bill.dueLabel)}</span>
      </div>

      <div class="space-y-2.5 text-xs">
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Category</span><span class="font-semibold text-[#1E1B4B]">${escHtml(bill.category)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Status</span><span class="font-semibold text-[#1E1B4B]">${escHtml(bill.status)}</span></div>
      </div>

      <div class="flex items-center gap-2.5 pt-2">
        ${bill.status !== 'Paid' ? `<button id="drawerPayBillBtn" type="button" class="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta">Pay Now (${formatMoney(bill.amount)})</button>` : ''}
        <button id="drawerEditBillBtn" type="button" class="px-4 py-2.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition">Edit</button>
      </div>
    </div>
  `);

  const payBtn = document.getElementById('drawerPayBillBtn');
  if (payBtn) {
    payBtn.addEventListener('click', () => {
      payBillById(bill.id);
      closeDrawer();
      navigateTo(currentRoute);
    });
  }
  document.getElementById('drawerEditBillBtn').addEventListener('click', () => {
    closeDrawer();
    openBillFormModal(bill.id);
  });
}

function openBillFormModal(editId) {
  const existing = editId ? state.bills.find(b => b.id === editId) : null;
  openModal(existing ? 'Edit Bill' : 'Schedule New Bill', `
    <form id="billCrudForm" class="space-y-3.5 text-xs">
      <div>
        <label class="block font-medium text-slate-600 mb-1">Bill Title *</label>
        <input id="billFormTitle" type="text" value="${escHtml(existing ? existing.title : '')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" placeholder="e.g. Studio Rent" />
      </div>
      <div>
        <label class="block font-medium text-slate-600 mb-1">Account / Plan Subtitle *</label>
        <input id="billFormSub" type="text" value="${escHtml(existing ? existing.subtitle : '')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" placeholder="e.g. Monthly Auto-Draft" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Amount (USD) *</label>
          <input id="billFormAmount" type="number" step="0.01" min="0.01" value="${existing ? existing.amount : ''}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Due In (Days)</label>
          <input id="billFormDays" type="number" min="1" max="60" value="${existing ? existing.dueDays : 7}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Category</label>
          <select id="billFormCat" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            ${['Utilities', 'Internet', 'Telecom', 'Software', 'Insurance', 'Housing'].map(c => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Status</label>
          <select id="billFormStatus" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            ${['Upcoming', 'Scheduled', 'Paid'].map(s => `<option value="${s}" ${existing && existing.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" id="billFormCancel" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 font-semibold">Cancel</button>
        <button type="submit" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white font-semibold shadow-cta">${existing ? 'Save Bill' : 'Add Bill'}</button>
      </div>
    </form>
  `);
  document.getElementById('billFormCancel').addEventListener('click', closeModal);
  document.getElementById('billCrudForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('billFormTitle').value.trim();
    const subtitle = document.getElementById('billFormSub').value.trim();
    const amount = parseFloat(document.getElementById('billFormAmount').value);
    const dueDays = parseInt(document.getElementById('billFormDays').value, 10) || 5;
    const category = document.getElementById('billFormCat').value;
    const status = document.getElementById('billFormStatus').value;
    if (!title || !amount || amount <= 0) return;

    const iconMap = { Utilities: 'zap', Internet: 'wifi', Telecom: 'smartphone', Software: 'cloud', Insurance: 'shield', Housing: 'home' };
    const dueLabel = status === 'Paid' ? 'Paid' : dueDays === 1 ? 'Due Tomorrow' : `Due in ${dueDays} days`;

    if (existing) {
      Object.assign(existing, { title, subtitle, amount, dueDays, dueLabel, category, status, icon: iconMap[category] || 'receipt' });
    } else {
      state.bills.unshift({ id: 'bill_' + Date.now(), title, subtitle, amount, dueDays, dueLabel, category, status, icon: iconMap[category] || 'receipt' });
    }
    saveState();
    closeModal();
    navigateTo(currentRoute);
    showToast(existing ? 'Bill updated' : 'New bill scheduled');
  });
}

function openContactFormModal(editId) {
  const existing = editId ? state.contacts.find(c => c.id === editId) : null;
  openModal(existing ? 'Edit Recipient' : 'Add New Recipient', `
    <form id="ctCrudForm" class="space-y-3.5 text-xs">
      <div class="flex items-center gap-3">
        <img id="ctAvatarPreview" src="${escHtml(existing ? existing.avatar : AVATARS.courtney)}" alt="Preview" class="w-12 h-12 rounded-full object-cover ring-2 ring-indigo-100 shrink-0" data-avatar-initials="CT" />
        <div class="flex-1">
          <label class="block font-medium text-slate-600 mb-1">Avatar URL (optional)</label>
          <input id="ctFormAvatar" type="text" value="${escHtml(existing ? existing.avatar : '')}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl" placeholder="Leave blank for default HD portrait" />
        </div>
      </div>
      <div>
        <label class="block font-medium text-slate-600 mb-1">Full Name *</label>
        <input id="ctFormName" type="text" value="${escHtml(existing ? existing.name : '')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Account Number *</label>
          <input id="ctFormAcc" type="text" value="${escHtml(existing ? existing.account : 'AC: 4410 9921 VL10')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Bank *</label>
          <input id="ctFormBank" type="text" value="${escHtml(existing ? existing.bank : 'Velora Bank')}" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-600 mb-1">Email</label>
          <input id="ctFormEmail" type="email" value="${escHtml(existing ? existing.email : '')}" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
        <div>
          <label class="block font-medium text-slate-600 mb-1">Group Tag</label>
          <select id="ctFormTag" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            ${['Favorite', 'Team', 'Partner', 'Vendor'].map(t => `<option value="${t}" ${existing && existing.tag === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" id="ctFormCancel" class="px-4 py-2 rounded-full bg-slate-100 text-slate-600 font-semibold">Cancel</button>
        <button type="submit" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white font-semibold shadow-cta">${existing ? 'Save Contact' : 'Add Recipient'}</button>
      </div>
    </form>
  `);

  const avInp = document.getElementById('ctFormAvatar');
  const avPrev = document.getElementById('ctAvatarPreview');
  if (avInp && avPrev) {
    avInp.addEventListener('input', () => {
      avPrev.dataset.fallbackApplied = '';
      avPrev.src = avInp.value.trim() || AVATARS.courtney;
    });
  }
  document.getElementById('ctFormCancel').addEventListener('click', closeModal);
  document.getElementById('ctCrudForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('ctFormName').value.trim();
    const account = document.getElementById('ctFormAcc').value.trim();
    const bank = document.getElementById('ctFormBank').value.trim();
    const email = document.getElementById('ctFormEmail').value.trim() || 'member@velora.io';
    const tag = document.getElementById('ctFormTag').value;
    const avatar = document.getElementById('ctFormAvatar').value.trim() || (existing ? existing.avatar : AVATARS.jasmine);
    if (!name || !account) return;

    if (existing) {
      Object.assign(existing, { name, account, bank, email, tag, avatar });
    } else {
      state.contacts.unshift({ id: 'ct_' + Date.now(), name, account, bank, email, tag, avatar, totalSent: 0 });
    }
    saveState();
    closeModal();
    navigateTo(currentRoute);
    showToast(existing ? 'Recipient updated' : 'Recipient added');
  });
}

function openCardDetailDrawer(cardId) {
  const card = state.cards.find(c => c.id === cardId) || state.cards[0];
  if (!card) return;
  activeCardReveal = false;

  const renderDrawerInner = () => {
    openDrawer('Card Controls', `
      <div class="space-y-5">
        <div class="${card.style === 'obsidian' ? 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4F46E5] text-white' : 'velora-visa-card'} w-full aspect-[1.68/1] rounded-[20px] p-5 flex flex-col justify-between shadow-xl">
          <div class="flex items-center justify-between relative z-10">
            <span class="text-base font-semibold ${card.style === 'obsidian' ? 'text-indigo-200' : 'text-[#2A2566]/65'}">${escHtml(card.name)}</span>
            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full ${card.frozen ? 'bg-rose-500 text-white' : 'bg-white/25 text-white'}">${card.frozen ? 'FROZEN' : 'ACTIVE'}</span>
          </div>
          <div class="relative z-10 space-y-2">
            <p class="text-base font-mono tracking-widest ${card.style === 'obsidian' ? 'text-white' : 'text-[#1E1B4B]'}">${activeCardReveal ? escHtml(card.fullNumber) : '•••• •••• •••• ' + escHtml(card.last4)}</p>
            <div class="flex items-center justify-between text-xs">
              <span class="${card.style === 'obsidian' ? 'text-indigo-200' : 'text-slate-600'}">EXP ${escHtml(card.expiry)} • CVV ${activeCardReveal ? escHtml(card.cvv) : '•••'}</span>
              <span class="text-lg font-extrabold italic text-white">VISA</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <button id="toggleCardRevealBtn" type="button" class="py-2.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-xs font-semibold text-[#1E1B4B] transition">${activeCardReveal ? 'Mask Details' : 'Reveal Number'}</button>
          <button id="copyCardNumBtn" type="button" class="py-2.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-xs font-semibold text-[#1E1B4B] transition">Copy Number</button>
        </div>

        <div class="glass-inner rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-500">Card Status</span>
            <button id="toggleFreezeCardBtn" type="button" class="px-3.5 py-1.5 rounded-full text-xs font-semibold ${card.frozen ? 'bg-emerald-600 text-white' : 'bg-rose-50 text-rose-600 hover:bg-rose-100'} transition">
              ${card.frozen ? 'Unfreeze Card' : 'Freeze Card'}
            </button>
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1.5">Monthly Spending Limit ($${card.limit.toLocaleString()})</label>
            <input id="cardLimitRange" type="range" min="2000" max="50000" step="500" value="${card.limit}" class="w-full accent-indigo-600" />
          </div>
        </div>
      </div>
    `);

    document.getElementById('toggleCardRevealBtn').addEventListener('click', () => {
      activeCardReveal = !activeCardReveal;
      renderDrawerInner();
    });
    document.getElementById('copyCardNumBtn').addEventListener('click', () => {
      copyText(card.fullNumber);
      showToast('Card number copied to clipboard');
    });
    document.getElementById('toggleFreezeCardBtn').addEventListener('click', () => {
      card.frozen = !card.frozen;
      saveState();
      renderDrawerInner();
      navigateTo(currentRoute);
      showToast(card.frozen ? `${card.name} is now frozen` : `${card.name} unfrozen`, 'info');
    });
    document.getElementById('cardLimitRange').addEventListener('change', (e) => {
      card.limit = Number(e.target.value);
      saveState();
      navigateTo(currentRoute);
      showToast(`Card limit updated to ${formatMoney(card.limit)}`);
    });
  };

  renderDrawerInner();
}

function openLockSessionModal() {
  openModal('Session Locked', `
    <div class="text-center space-y-4 py-2">
      <img src="${escHtml(state.user.avatar)}" alt="${escHtml(state.user.name)}" class="w-16 h-16 rounded-full object-cover mx-auto ring-4 ring-indigo-50" data-avatar-initials="EV" />
      <div>
        <h4 class="text-base font-semibold text-[#1E1B4B]">${escHtml(state.user.name)}</h4>
        <p class="text-xs text-slate-500 mt-0.5">Your Velora workspace is protected. Click below to resume.</p>
      </div>
      <button id="unlockSessionBtn" type="button" class="w-full py-3 rounded-full bg-gradient-to-r from-[#312E81] to-[#4F46E5] text-white text-xs font-semibold shadow-cta hover:brightness-110 transition">Unlock Workspace</button>
    </div>
  `);
  document.getElementById('unlockSessionBtn').addEventListener('click', () => {
    closeModal();
    showToast('Welcome back, ' + state.user.name);
  });
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  ta.remove();
}

function exportStateJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'velora-dashboard-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Exported Velora data as JSON');
}

/* =========================================================================
   GLOBAL EVENT LISTENERS & INIT
   ========================================================================= */

function initApp() {
  // Nav Buttons
  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
  });
  document.querySelectorAll('[data-nav-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeAllDropdowns();
      navigateTo(btn.dataset.navJump);
    });
  });

  const brandBtn = document.getElementById('brandLogoBtn');
  if (brandBtn) brandBtn.addEventListener('click', () => navigateTo('overview'));

  // Mobile Drawer
  const mobBtn = document.getElementById('mobileMenuBtn');
  const mobDrawer = document.getElementById('mobileDrawer');
  const mobBackdrop = document.getElementById('mobileDrawerBackdrop');
  const closeMob = document.getElementById('closeMobileDrawerBtn');
  if (mobBtn && mobDrawer && mobBackdrop) {
    mobBtn.addEventListener('click', () => {
      mobDrawer.classList.remove('-translate-x-full');
      mobBackdrop.classList.remove('hidden');
    });
    mobBackdrop.addEventListener('click', closeMobileDrawer);
  }
  if (closeMob) closeMob.addEventListener('click', closeMobileDrawer);

  // Topbar Dropdowns
  const searchToggle = document.getElementById('globalSearchToggle');
  const searchDrop = document.getElementById('globalSearchDropdown');
  const searchInp = document.getElementById('globalSearchInput');
  const searchClear = document.getElementById('globalSearchClear');

  if (searchToggle && searchDrop) {
    searchToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasHidden = searchDrop.classList.contains('hidden');
      closeAllDropdowns();
      if (wasHidden) {
        searchDrop.classList.remove('hidden');
        renderGlobalSearch(searchInp ? searchInp.value : '');
        if (searchInp) searchInp.focus();
      }
    });
  }
  if (searchInp) {
    searchInp.addEventListener('input', (e) => renderGlobalSearch(e.target.value));
  }
  if (searchClear && searchInp) {
    searchClear.addEventListener('click', () => {
      searchInp.value = '';
      renderGlobalSearch('');
      searchInp.focus();
    });
  }

  const notifToggle = document.getElementById('notifToggle');
  const notifDrop = document.getElementById('notifDropdown');
  if (notifToggle && notifDrop) {
    notifToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasHidden = notifDrop.classList.contains('hidden');
      closeAllDropdowns();
      if (wasHidden) {
        renderNotifications();
        notifDrop.classList.remove('hidden');
      }
    });
  }

  const markAll = document.getElementById('markAllReadBtn');
  if (markAll) {
    markAll.addEventListener('click', () => {
      state.notifications.forEach(n => n.read = true);
      saveState();
      renderNotifications();
      showToast('All notifications marked read', 'info');
    });
  }

  const profToggle = document.getElementById('profileToggle');
  const profDrop = document.getElementById('profileDropdown');
  if (profToggle && profDrop) {
    profToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasHidden = profDrop.classList.contains('hidden');
      closeAllDropdowns();
      if (wasHidden) profDrop.classList.remove('hidden');
    });
  }

  // Profile & Sidebar Utility Buttons
  const expBtn = document.getElementById('exportJsonBtn');
  if (expBtn) expBtn.addEventListener('click', () => { closeAllDropdowns(); exportStateJson(); });
  const resTop = document.getElementById('resetDefaultBtnTop');
  if (resTop) resTop.addEventListener('click', () => { closeAllDropdowns(); confirmResetDefaultData(); });
  const lockTop = document.getElementById('lockSessionBtnTop');
  if (lockTop) lockTop.addEventListener('click', () => { closeAllDropdowns(); openLockSessionModal(); });
  const sideOut = document.getElementById('sidebarLogoutBtn');
  if (sideOut) sideOut.addEventListener('click', openLockSessionModal);
  const mobOut = document.getElementById('mobileLogoutBtn');
  if (mobOut) mobOut.addEventListener('click', () => { closeMobileDrawer(); openLockSessionModal(); });

  // Modal & Drawer Backdrop + Close
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
  document.getElementById('drawerCloseBtn').addEventListener('click', closeDrawer);

  // Outside click closes dropdowns
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#globalSearchWrap') && !e.target.closest('#notifWrap') && !e.target.closest('#profileWrap')) {
      closeAllDropdowns();
    }
  });

  // Keyboard Shortcuts (Esc closes overlays, Ctrl/Cmd+K opens search)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeDrawer();
      closeAllDropdowns();
      closeMobileDrawer();
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      closeAllDropdowns();
      if (searchDrop) {
        searchDrop.classList.remove('hidden');
        renderGlobalSearch(searchInp ? searchInp.value : '');
        if (searchInp) searchInp.focus();
      }
    }
  });

  renderNotifications();
  navigateTo('overview');
}

document.addEventListener('error', (event) => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.hasAttribute('data-avatar-initials')) {
    handleAvatarError(image, image.dataset.avatarInitials);
  }
}, true);

window.addEventListener('DOMContentLoaded', initApp);
