/**
 * wilaya.js — View 2: Marketplace & Catalog
 * Shows wilaya details, service list, and the freemium gate.
 */

import { api } from '../api.js';
import { icons } from '../icons.js';

const CATEGORY_LABELS = {
  hotel:     'Hotel',
  guide:     'Guide',
  agency:    'Agency',
  transport: 'Transport',
};

const CATEGORY_ICONS = {
  hotel:     icons.hotel,
  guide:     icons.guide,
  agency:    icons.agency,
  transport: icons.transport,
};

/**
 * Render View 2 into the #view-wilaya element.
 * @param {HTMLElement} container
 * @param {object}      state     { user, navigate, wilayaId }
 */
export async function renderWilaya(container, state) {
  const { wilayaId } = state;

  // Loading state
  container.innerHTML = `
    <div style="padding:3rem 1.5rem;text-align:center;color:var(--clr-text-muted)">
      <div class="spinner" style="margin:0 auto 1rem"></div>
      <p>Loading destination...</p>
    </div>
  `;

  try {
    const data = await api.getServices(wilayaId);
    _renderContent(container, data, state);
  } catch (err) {
    container.innerHTML = `
      <div style="padding:3rem 1.5rem;text-align:center;color:var(--clr-text-muted)">
        <p>${err.message || 'Failed to load destination.'}</p>
        <button class="btn btn-outline" style="margin-top:1rem"
          id="retry-wilaya-btn">Retry</button>
      </div>
    `;
    container.querySelector('#retry-wilaya-btn')
      ?.addEventListener('click', () => renderWilaya(container, state));
  }
}


function _renderContent(container, data, state) {
  const { wilaya, services, is_premium } = data;
  const hasLockedItems = services.some(s => s.requires_subscription);
  const activeFilter   = 'all';

  container.innerHTML = `
    <!-- Wilaya hero image -->
    <div class="wilaya-hero">
      <img
        src="${wilaya.cover_image_url || 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1200&q=80'}"
        alt="${wilaya.name}"
      >
      <div class="wilaya-hero-overlay"></div>
      <div class="wilaya-hero-content">
        <button class="back-btn" id="back-btn">
          ${icons.back()} Back to Provinces
        </button>
        <h2 class="wilaya-detail-name">${wilaya.name}</h2>
        <p class="wilaya-detail-desc">${wilaya.description || ''}</p>
      </div>
    </div>

    <!-- Freemium gate banner (shown only for non-premium users with locked items) -->
    ${hasLockedItems && !is_premium ? `
    <div class="freemium-gate">
      <div class="freemium-gate-icon">${icons.lock()}</div>
      <h3>Unlock Full Access</h3>
      <p>
        Direct phone numbers and booking details are exclusively available
        to Dalil Premium subscribers. Upgrade for 990 DZD / month.
      </p>
      <button class="btn btn-accent btn-lg" id="upgrade-btn">
        ${icons.crown()} Upgrade to Premium
      </button>
    </div>
    ` : ''}

    <!-- Category filter tabs -->
    <div class="filter-tabs" id="filter-tabs" role="tablist">
      <button class="filter-tab active" data-filter="all" role="tab" aria-selected="true">
        ${icons.compass()} All
      </button>
      <button class="filter-tab" data-filter="hotel" role="tab" aria-selected="false">
        ${icons.hotel()} Hotels
      </button>
      <button class="filter-tab" data-filter="guide" role="tab" aria-selected="false">
        ${icons.guide()} Guides
      </button>
      <button class="filter-tab" data-filter="transport" role="tab" aria-selected="false">
        ${icons.transport()} Transport
      </button>
      <button class="filter-tab" data-filter="agency" role="tab" aria-selected="false">
        ${icons.agency()} Agencies
      </button>
    </div>

    <!-- Services list -->
    <div class="services-list" id="services-list" aria-live="polite">
      ${services.length ? services.map(s => buildServiceCard(s, is_premium)).join('') : `
        <p style="color:var(--clr-text-muted);text-align:center;padding:3rem 0">
          No services listed yet for this province.
        </p>
      `}
    </div>
  `;

  // ── Back button ───────────────────────────────────────────
  container.querySelector('#back-btn')?.addEventListener('click', () => {
    state.navigate('home');
  });

  // ── Upgrade button ────────────────────────────────────────
  container.querySelector('#upgrade-btn')?.addEventListener('click', () => {
    state.navigate('dashboard');
  });

  // Locked phone hints navigate to dashboard
  container.querySelectorAll('.phone-locked').forEach(btn => {
    btn.addEventListener('click', () => state.navigate('dashboard'));
  });

  // ── Filter tabs ───────────────────────────────────────────
  const tabsContainer  = container.querySelector('#filter-tabs');
  const servicesList   = container.querySelector('#services-list');

  tabsContainer.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      // Update active tab
      tabsContainer.querySelectorAll('.filter-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const filter      = tab.dataset.filter;
      const filtered    = filter === 'all' ? services : services.filter(s => s.category === filter);
      servicesList.innerHTML = filtered.length
        ? filtered.map(s => buildServiceCard(s, is_premium)).join('')
        : `<p style="color:var(--clr-text-muted);text-align:center;padding:3rem 0">
             No ${CATEGORY_LABELS[filter] || filter}s listed for this province.
           </p>`;

      // Re-attach locked click handlers after re-render
      servicesList.querySelectorAll('.phone-locked').forEach(btn => {
        btn.addEventListener('click', () => state.navigate('dashboard'));
      });
    });
  });
}


function buildServiceCard(service, isPremium) {
  const catLabel = CATEGORY_LABELS[service.category] || service.category;
  const catClass = `badge-${service.category}`;
  const catIcon  = (CATEGORY_ICONS[service.category] || icons.compass)();

  const phoneSection = isPremium && service.phone_number
    ? `<a href="tel:${service.phone_number}" class="btn btn-primary btn-sm">
         ${icons.phone()} ${service.phone_number}
       </a>`
    : `<button class="phone-locked" title="Upgrade to unlock contact details">
         ${icons.lock()} <span class="phone-blur">+213 XXX XXX XXX</span>
       </button>`;

  return `
    <article class="service-card" data-id="${service.id}" data-category="${service.category}">
      <div class="service-img">
        <img
          src="${service.image_url || 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&q=80'}"
          alt="${service.name}"
          loading="lazy"
        >
      </div>
      <div class="service-body">
        <div class="service-category-badge ${catClass}">
          ${catIcon} ${catLabel}
        </div>
        <div class="service-name">${service.name}</div>
        <div class="service-desc">${service.description || ''}</div>
        ${service.address ? `
          <div class="service-address">
            ${icons.location()} ${service.address}
          </div>` : ''}
        <div class="service-footer">
          ${service.price_range
            ? `<span class="service-price">${service.price_range}</span>`
            : ''}
          ${phoneSection}
        </div>
      </div>
    </article>
  `;
}
