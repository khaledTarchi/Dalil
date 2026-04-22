/**
 * api.js — Fetch wrapper for all Dalil backend API calls.
 * Centralises base URL, credentials, error handling, and JSON parsing.
 */

const API_BASE = '';  // same-origin; Flask serves on / 

/**
 * Core fetch wrapper.
 * @param {string} path   - API path e.g. '/api/wilayas'
 * @param {object} opts   - Fetch options override
 * @returns {Promise<any>} Parsed JSON body
 */
async function apiFetch(path, opts = {}) {
  const defaultOpts = {
    credentials: 'include',          // send session cookies
    headers: { 'Content-Type': 'application/json', ...opts.headers },
  };

  const response = await fetch(API_BASE + path, { ...defaultOpts, ...opts });

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const msg = data.error || `HTTP ${response.status}`;
    throw new Error(msg);
  }

  return data;
}

// ── Public API methods ───────────────────────────────────────

export const api = {
  /** Fetch all wilayas */
  getWilayas() {
    return apiFetch('/api/wilayas');
  },

  /** Fetch services for a given wilaya */
  getServices(wilayaId) {
    return apiFetch(`/api/services/${wilayaId}`);
  },

  /** Get current session user */
  getMe() {
    return apiFetch('/api/auth/me');
  },

  /** Register a new account */
  register(email, password) {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  /** Log in */
  login(email, password) {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  /** Log out */
  logout() {
    return apiFetch('/api/auth/logout', { method: 'POST' });
  },

  /** Upgrade session user to premium */
  subscribe() {
    return apiFetch('/api/auth/subscribe', { method: 'POST' });
  },

  /** Send a message to the AI guide */
  chat(message, location) {
    return apiFetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, location }),
    });
  },
};
