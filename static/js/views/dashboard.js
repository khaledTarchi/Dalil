/**
 * dashboard.js — View 4: User Dashboard
 * Handles Login / Register forms and Premium subscription flow.
 * All API calls go through api.js. State is pushed back via state.setUser().
 */

import { api } from '../api.js';
import { icons } from '../icons.js';

/**
 * Render View 4 — Dashboard.
 * @param {HTMLElement} container
 * @param {object}      state     { user, navigate, setUser, showToast }
 */
export function renderDashboard(container, state) {
  const { user } = state;

  if (user) {
    _renderLoggedIn(container, state);
  } else {
    _renderAuthForm(container, state, 'login');
  }
}


// ── Logged-in state ──────────────────────────────────────────

function _renderLoggedIn(container, state) {
  const { user } = state;

  container.innerHTML = `
    <!-- Profile header -->
    <div class="dashboard-header">
      <div class="dashboard-avatar">${icons.user()}</div>
      <div class="dashboard-email">${_escHtml(user.email)}</div>
      <div class="${user.is_premium ? 'premium-chip chip-premium' : 'premium-chip chip-free'}">
        ${user.is_premium ? icons.crown() : icons.lock()} 
        ${user.is_premium ? 'Premium Member' : 'Free Account'}
      </div>
    </div>

    <!-- Subscription card (only for free users) -->
    ${!user.is_premium ? `
    <div class="subscription-card">
      <div style="font-size:var(--fs-sm);font-weight:600;letter-spacing:.1em;text-transform:uppercase;
                  color:var(--clr-accent);margin-bottom:.5rem">Dalil Premium</div>
      <div class="subscription-price">990 <span style="font-size:1.2rem">DZD</span></div>
      <div class="subscription-period">per month — cancel anytime</div>

      <ul class="subscription-features">
        <li class="subscription-feature">${icons.check()} Direct phone numbers for all services</li>
        <li class="subscription-feature">${icons.check()} Priority AI guide responses</li>
        <li class="subscription-feature">${icons.check()} Exclusive curated itineraries</li>
        <li class="subscription-feature">${icons.check()} Offline content access</li>
        <li class="subscription-feature">${icons.check()} Early access to new provinces</li>
      </ul>

      <button class="btn btn-accent btn-lg btn-full" id="subscribe-btn">
        ${icons.crown()} Activate Premium — 990 DZD / month
      </button>
      <p style="font-size:var(--fs-xs);color:var(--clr-text-dim);margin-top:.75rem;text-align:center">
        Demo mode — no real payment is processed.
      </p>
    </div>
    ` : `
    <div style="margin:1.5rem;padding:2rem;background:rgba(0,200,150,.06);
                border:1px solid rgba(0,200,150,.2);border-radius:var(--radius-xl);text-align:center">
      <div style="margin-bottom:1rem;color:var(--clr-primary)">${icons.check()}</div>
      <div style="font-family:var(--ff-serif);font-size:var(--fs-2xl);margin-bottom:.5rem">
        You have full access
      </div>
      <p style="color:var(--clr-text-muted);font-size:var(--fs-sm)">
        All phone numbers, guides and exclusive content are unlocked for you.
        Explore the provinces to see full service details.
      </p>
      <button class="btn btn-primary btn-lg" style="margin-top:1.5rem" id="explore-btn">
        ${icons.compass()} Explore Provinces
      </button>
    </div>
    `}

    <!-- Logout -->
    <div style="padding:1rem 1.5rem 4rem;text-align:center">
      <button class="btn btn-outline" id="logout-btn">
        ${icons.logout()} Sign Out
      </button>
    </div>
  `;

  // ── Subscribe ─────────────────────────────────────────────
  container.querySelector('#subscribe-btn')?.addEventListener('click', async () => {
    const btn = container.querySelector('#subscribe-btn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Processing...`;
    try {
      const res = await api.subscribe();
      state.setUser(res.user);
      state.showToast('Premium activated! You now have full access.');
      _renderLoggedIn(container, state);
    } catch (err) {
      state.showToast(err.message || 'Subscription failed.');
      btn.disabled = false;
      btn.innerHTML = `${icons.crown()} Activate Premium — 990 DZD / month`;
    }
  });

  // ── Explore ───────────────────────────────────────────────
  container.querySelector('#explore-btn')?.addEventListener('click', () => {
    state.navigate('home');
  });

  // ── Logout ────────────────────────────────────────────────
  container.querySelector('#logout-btn').addEventListener('click', async () => {
    try {
      await api.logout();
    } catch { /* ignore */ }
    state.setUser(null);
    state.showToast('Signed out successfully.');
    _renderAuthForm(container, state, 'login');
  });
}


// ── Auth form ─────────────────────────────────────────────────

function _renderAuthForm(container, state, activeTab = 'login') {
  container.innerHTML = `
    <div class="dashboard-header">
      <div class="dashboard-avatar">${icons.user()}</div>
      <h2 style="font-family:var(--ff-serif);font-size:var(--fs-2xl)">Welcome to Dalil</h2>
      <p style="color:var(--clr-text-muted);font-size:var(--fs-sm);margin-top:.5rem">
        Sign in or create an account to continue.
      </p>
    </div>

    <div class="auth-container">
      <!-- Tabs -->
      <div class="auth-tabs" role="tablist">
        <button class="auth-tab ${activeTab === 'login' ? 'active' : ''}"
                id="tab-login" role="tab" data-tab="login">Sign In</button>
        <button class="auth-tab ${activeTab === 'register' ? 'active' : ''}"
                id="tab-register" role="tab" data-tab="register">Create Account</button>
      </div>

      <!-- Login form -->
      <form class="auth-form ${activeTab === 'login' ? '' : 'hidden'}"
            id="login-form" novalidate aria-label="Sign in form">
        <div class="form-group">
          <label for="login-email">Email Address</label>
          <input
            type="email" id="login-email" name="email"
            class="form-input" placeholder="you@example.com"
            autocomplete="email" required
          >
        </div>
        <div class="form-group">
          <label for="login-password">Password</label>
          <input
            type="password" id="login-password" name="password"
            class="form-input" placeholder="Your password"
            autocomplete="current-password" required
          >
        </div>
        <div class="form-error" id="login-error"></div>
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="login-submit-btn">
          Sign In
        </button>

        <div style="text-align:center;font-size:var(--fs-xs);color:var(--clr-text-dim);margin-top:.5rem">
          Demo: free@dalil.dz / demo1234 &nbsp;|&nbsp; premium@dalil.dz / demo1234
        </div>
      </form>

      <!-- Register form -->
      <form class="auth-form ${activeTab === 'register' ? '' : 'hidden'}"
            id="register-form" novalidate aria-label="Create account form">
        <div class="form-group">
          <label for="reg-email">Email Address</label>
          <input
            type="email" id="reg-email" name="email"
            class="form-input" placeholder="you@example.com"
            autocomplete="email" required
          >
        </div>
        <div class="form-group">
          <label for="reg-password">Password</label>
          <input
            type="password" id="reg-password" name="password"
            class="form-input" placeholder="Create a password (min 8 chars)"
            autocomplete="new-password" required minlength="8"
          >
        </div>
        <div class="form-error" id="register-error"></div>
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="register-submit-btn">
          Create Account
        </button>
      </form>
    </div>

    <!-- Logged-out premium promo -->
    <div class="subscription-card" style="margin-top:0">
      <div style="font-size:var(--fs-sm);font-weight:600;letter-spacing:.1em;text-transform:uppercase;
                  color:var(--clr-accent);margin-bottom:.5rem">Dalil Premium</div>
      <div class="subscription-price">990 <span style="font-size:1.2rem">DZD</span></div>
      <div class="subscription-period">per month</div>
      <ul class="subscription-features">
        <li class="subscription-feature">${icons.check()} Full contact details for every service</li>
        <li class="subscription-feature">${icons.check()} AI guide without limits</li>
        <li class="subscription-feature">${icons.check()} Curated offline itineraries</li>
      </ul>
    </div>
  `;

  // ── Tab switching ─────────────────────────────────────────
  container.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      _renderAuthForm(container, state, tab.dataset.tab);
    });
  });

  // ── Login submit ──────────────────────────────────────────
  container.querySelector('#login-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const email    = container.querySelector('#login-email').value.trim();
    const password = container.querySelector('#login-password').value;
    const errEl    = container.querySelector('#login-error');
    const btn      = container.querySelector('#login-submit-btn');

    _clearError(errEl);
    btn.disabled  = true;
    btn.innerHTML = `<span class="spinner"></span> Signing in...`;

    try {
      const res = await api.login(email, password);
      state.setUser(res.user);
      state.showToast(`Welcome back, ${res.user.email}`);
      _renderLoggedIn(container, state);
    } catch (err) {
      _showError(errEl, err.message);
      btn.disabled  = false;
      btn.innerHTML = 'Sign In';
    }
  });

  // ── Register submit ───────────────────────────────────────
  container.querySelector('#register-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const email    = container.querySelector('#reg-email').value.trim();
    const password = container.querySelector('#reg-password').value;
    const errEl    = container.querySelector('#register-error');
    const btn      = container.querySelector('#register-submit-btn');

    _clearError(errEl);

    if (password.length < 8) {
      _showError(errEl, 'Password must be at least 8 characters.');
      return;
    }

    btn.disabled  = true;
    btn.innerHTML = `<span class="spinner"></span> Creating account...`;

    try {
      const res = await api.register(email, password);
      state.setUser(res.user);
      state.showToast('Account created! Welcome to Dalil.');
      _renderLoggedIn(container, state);
    } catch (err) {
      _showError(errEl, err.message);
      btn.disabled  = false;
      btn.innerHTML = 'Create Account';
    }
  });
}


// ── Utility helpers ───────────────────────────────────────────

function _showError(el, msg) {
  if (el) { el.textContent = msg; el.classList.add('visible'); }
}

function _clearError(el) {
  if (el) { el.textContent = ''; el.classList.remove('visible'); }
}

function _escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
