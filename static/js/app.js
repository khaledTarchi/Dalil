/**
 * app.js — Dalil PWA: SPA Router & Application Shell
 *
 * Responsibilities:
 *   1. Render the persistent header and bottom navigation bar.
 *   2. Manage view switching (home, wilaya, guide, dashboard).
 *   3. Maintain shared application state (current user).
 *   4. Register the service worker (PWA).
 *   5. Provide toast notification utility.
 */

import { icons }            from './icons.js';
import { api }              from './api.js';
import { renderHome }       from './views/home.js';
import { renderWilaya }     from './views/wilaya.js';
import { renderGuide }      from './views/guide.js';
import { renderDashboard }  from './views/dashboard.js';

// ── App-level state ───────────────────────────────────────────
const appState = {
  currentView: 'home',
  wilayaId:    null,
  user:        null,           // populated from /api/auth/me on boot
};

// ── DOM references ────────────────────────────────────────────
const viewContainers = {};   // { home, wilaya, guide, dashboard }
let toastTimer = null;

// ── Navigation definitions ────────────────────────────────────
const NAV_ITEMS = [
  { id: 'home',      label: 'Explore',   icon: 'home'    },
  { id: 'wilaya',    label: 'Services',  icon: 'map'     },
  { id: 'guide',     label: 'AI Guide',  icon: 'chat'    },
  { id: 'dashboard', label: 'Account',   icon: 'user'    },
];


// ── Initialisation ────────────────────────────────────────────

async function init() {
  // Build the application shell
  _buildShell();

  // Load current user session (non-blocking)
  try {
    const res = await api.getMe();
    if (res.authenticated) appState.user = res.user;
  } catch { /* offline or server down — continue */ }

  // Update nav badge if logged in
  _updateAuthBadge();

  // Navigate to initial view
  navigate('home');

  // Register service worker
  _registerServiceWorker();
}


// ── Shell builder ─────────────────────────────────────────────

function _buildShell() {
  const appEl = document.getElementById('app');

  // ---- Header --------------------------------------------------------
  appEl.innerHTML = `
    <header id="app-header" role="banner">
      <div class="header-logo">
        <div class="header-logo-mark">${icons.dalil()}</div>
        <span class="header-logo-text">Dalil</span>
      </div>
      <span class="header-badge" id="header-badge">Free</span>
    </header>

    <!-- View containers -->
    <main id="main-content">
      <div id="view-home"      class="view" role="main" aria-label="Home view"></div>
      <div id="view-wilaya"    class="view" role="main" aria-label="Province detail view"></div>
      <div id="view-guide"     class="view" role="main" aria-label="AI guide view"></div>
      <div id="view-dashboard" class="view" role="main" aria-label="User dashboard view"></div>
    </main>

    <!-- Bottom navigation -->
    <nav id="bottom-nav" role="navigation" aria-label="Main navigation">
      ${NAV_ITEMS.map(item => `
        <button
          class="nav-item"
          id="nav-${item.id}"
          data-view="${item.id}"
          role="tab"
          aria-selected="false"
          aria-label="${item.label}"
        >
          <span class="nav-icon">${icons[item.icon]()}</span>
          <span>${item.label}</span>
        </button>
      `).join('')}
    </nav>

    <!-- Toast notification -->
    <div id="toast" role="status" aria-live="polite"></div>
  `;

  // Cache view containers
  NAV_ITEMS.forEach(item => {
    viewContainers[item.id] = document.getElementById(`view-${item.id}`);
  });

  // Attach nav click handlers
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const viewId = btn.dataset.view;
      // Clicking "Services" tab with no wilaya selected → go home first
      if (viewId === 'wilaya' && !appState.wilayaId) {
        navigate('home');
        showToast('Select a province to see its services.');
        return;
      }
      navigate(viewId);
    });
  });
}


// ── Router ────────────────────────────────────────────────────

/**
 * Navigate to a named view.
 * @param {string} viewId   - 'home' | 'wilaya' | 'guide' | 'dashboard'
 * @param {object} [params] - Optional params (e.g. { wilayaId: 3 })
 */
function navigate(viewId, params = {}) {
  if (params.wilayaId !== undefined) {
    appState.wilayaId = params.wilayaId;
  }

  appState.currentView = viewId;

  // Update view visibility
  NAV_ITEMS.forEach(item => {
    const container = viewContainers[item.id];
    if (!container) return;
    const isActive = item.id === viewId;
    container.classList.toggle('active', isActive);
  });

  // Update bottom nav active state
  document.querySelectorAll('.nav-item').forEach(btn => {
    const isActive = btn.dataset.view === viewId;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  // Render the target view
  const stateProxy = _buildStateProxy();

  switch (viewId) {
    case 'home':
      renderHome(viewContainers.home, stateProxy);
      break;
    case 'wilaya':
      renderWilaya(viewContainers.wilaya, { ...stateProxy, wilayaId: appState.wilayaId });
      break;
    case 'guide':
      renderGuide(viewContainers.guide, stateProxy);
      break;
    case 'dashboard':
      renderDashboard(viewContainers.dashboard, stateProxy);
      break;
  }

  // Scroll main content to top
  window.scrollTo({ top: 0, behavior: 'instant' });
}


// ── State proxy passed to views ───────────────────────────────

function _buildStateProxy() {
  return {
    get user()     { return appState.user; },
    navigate:      (viewId, params) => navigate(viewId, params),
    setUser:       (user) => {
      appState.user = user;
      _updateAuthBadge();
    },
    showToast:     showToast,
  };
}


// ── UI helpers ────────────────────────────────────────────────

function _updateAuthBadge() {
  const badge = document.getElementById('header-badge');
  if (!badge) return;
  if (appState.user?.is_premium) {
    badge.textContent  = 'Premium';
    badge.style.color  = 'var(--clr-accent)';
    badge.style.background = 'rgba(232,160,60,0.12)';
    badge.style.borderColor = 'rgba(232,160,60,0.3)';
  } else if (appState.user) {
    badge.textContent  = 'Free';
    badge.style.color  = '';
    badge.style.background = '';
    badge.style.borderColor = '';
  } else {
    badge.textContent  = 'Guest';
    badge.style.color  = '';
    badge.style.background = '';
    badge.style.borderColor = '';
  }
}


/**
 * Show a brief toast notification.
 * @param {string} message
 * @param {number} [duration=3000]
 */
function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), duration);
}


// ── PWA: Service Worker registration ─────────────────────────

function _registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/static/service-worker.js', { scope: '/' })
        .then(reg => console.log('[SW] Registered, scope:', reg.scope))
        .catch(err => console.warn('[SW] Registration failed:', err));
    });
  }
}


// ── Bootstrap ─────────────────────────────────────────────────
init();
