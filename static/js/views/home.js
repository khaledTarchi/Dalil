/**
 * home.js — View 1: Landing & Inspiration
 * Renders the hero video, stats bar, and Wilaya discovery grid.
 */

import { api } from '../api.js';
import { icons } from '../icons.js';

// Direct Pexels CDN MP4 sources — free public domain
// Source 1: Sandy Saharan dunes (Pexels video 2169880, 1280x720)
const HERO_VIDEO_SRC_1 = 'https://videos.pexels.com/video-files/2169880/2169880-uhd_2560_1440_24fps.mp4';
// Source 2: Coastal waves (smaller fallback)
const HERO_VIDEO_SRC_2 = 'https://videos.pexels.com/video-files/1093662/1093662-hd_1920_1080_30fps.mp4';
// Poster image — shown while video loads
const HERO_VIDEO_FALLBACK = 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1600&q=80';

/**
 * Render View 1 into the #view-home element.
 * @param {HTMLElement} container - The #view-home div
 * @param {object}      state     - Shared app state { user, navigate }
 */
export async function renderHome(container, state) {
  // ── Static shell ───────────────────────────────────────────
  container.innerHTML = `
    <!-- Hero with video background -->
    <section class="hero" id="hero-section">
      <div class="hero-video-wrap">
        <video
          id="hero-video"
          autoplay muted loop playsinline
          poster="${HERO_VIDEO_FALLBACK}"
        >
          <source src="${HERO_VIDEO_SRC_1}" type="video/mp4">
          <source src="${HERO_VIDEO_SRC_2}" type="video/mp4">
        </video>
      </div>
      <div class="hero-overlay"></div>
      <div class="hero-content">
        <span class="hero-eyebrow">Algeria — Discover the Unexpected</span>
        <h1 class="hero-title">
          Your journey through<br><span>Authentic Algeria</span><br>begins here.
        </h1>
        <p class="hero-subtitle">
          48 provinces. Endless stories. One intelligent guide.
        </p>
        <div class="hero-cta-group">
          <button id="hero-explore-btn" class="btn btn-primary btn-lg">
            ${icons.compass()} Explore Provinces
          </button>
          <button id="hero-guide-btn" class="btn btn-outline btn-lg">
            ${icons.chat()} Ask the AI Guide
          </button>
        </div>
      </div>
    </section>

    <!-- Stats bar -->
    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-value">58</div>
        <div class="stat-label">Provinces</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">3</div>
        <div class="stat-label">Climates</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">7</div>
        <div class="stat-label">UNESCO Sites</div>
      </div>
    </div>

    <!-- Freemium promo banner -->
    <div class="promo-banner">
      <div class="promo-icon">${icons.crown()}</div>
      <div class="promo-text">
        <h3>Unlock Premium Access</h3>
        <p>Get direct booking numbers, exclusive guides, and priority AI support for just 990 DZD / month.</p>
      </div>
      <button id="promo-upgrade-btn" class="btn btn-accent btn-sm">Upgrade</button>
    </div>

    <!-- Wilaya discovery grid -->
    <section class="section">
      <div class="section-header">
        <p class="section-eyebrow">Destinations</p>
        <h2 class="section-title">Explore the Provinces</h2>
        <p class="section-desc">
          From Mediterranean coastlines to Saharan dunes — select a province to discover services, guides, and more.
        </p>
      </div>

      <div class="wilaya-grid" id="wilaya-grid">
        <!-- Skeleton loaders while fetching -->
        ${Array(8).fill('<div class="skeleton skeleton-card"></div>').join('')}
      </div>
    </section>
  `;

  // ── Event listeners ────────────────────────────────────────
  container.querySelector('#hero-explore-btn').addEventListener('click', () => {
    document.getElementById('wilaya-grid').scrollIntoView({ behavior: 'smooth' });
  });

  container.querySelector('#hero-guide-btn').addEventListener('click', () => {
    state.navigate('guide');
  });

  container.querySelector('#promo-upgrade-btn').addEventListener('click', () => {
    state.navigate('dashboard');
  });

  // ── Load wilayas from API ──────────────────────────────────
  await loadWilayas(container, state);
}


async function loadWilayas(container, state) {
  const grid = container.querySelector('#wilaya-grid');
  try {
    const wilayas = await api.getWilayas();
    grid.innerHTML = wilayas.map(w => buildWilayaCard(w)).join('');

    // Attach click handlers to each card
    grid.querySelectorAll('.wilaya-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = parseInt(card.dataset.id, 10);
        state.navigate('wilaya', { wilayaId: id });
      });
    });
  } catch (err) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--clr-text-muted)">
        <p>Could not load provinces. Please check your connection.</p>
        <button class="btn btn-outline" style="margin-top:1rem" id="retry-btn">Retry</button>
      </div>
    `;
    grid.querySelector('#retry-btn')?.addEventListener('click', () => loadWilayas(container, state));
  }
}


function buildWilayaCard(wilaya) {
  return `
    <div class="wilaya-card" data-id="${wilaya.id}" role="button" tabindex="0"
         aria-label="Explore ${wilaya.name}">
      <img
        src="${wilaya.cover_image_url || 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600&q=80'}"
        alt="${wilaya.name} landscape"
        loading="lazy"
      >
      <div class="wilaya-card-overlay"></div>
      <div class="wilaya-card-body">
        <div class="wilaya-card-name">${wilaya.name}</div>
        <div class="wilaya-card-badge">
          ${icons.location()} Explore
        </div>
      </div>
    </div>
  `;
}
