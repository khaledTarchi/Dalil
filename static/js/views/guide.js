/**
 * guide.js — View 3: The Smart AI Guide
 * Chat interface backed by Groq via /api/chat.
 * Geolocation is requested on view entry.
 * Emergency modal is always accessible.
 */

import { api } from '../api.js';
import { icons } from '../icons.js';

// Module-level state (scoped to this view)
let _userLocation    = 'Algeria';
let _locationLabel   = 'Locating...';
let _isWaitingForAI  = false;
let _messagesEl      = null;
let _inputEl         = null;
let _emergencyModal  = null;

const QUICK_PROMPTS = [
  'What should I visit in Tlemcen?',
  'Best time to visit the Sahara?',
  'Tell me about the Casbah of Algiers.',
  'Traditional Algerian foods to try?',
];

/**
 * Render View 3 — AI Smart Guide.
 * @param {HTMLElement} container
 * @param {object}      state
 */
export function renderGuide(container, state) {

  container.innerHTML = `
    <!-- Header with location and emergency button -->
    <div class="guide-header">
      <div class="guide-header-info">
        <span class="guide-header-title">Smart Guide</span>
        <span class="guide-location" id="guide-location-label">
          ${icons.location()} ${_locationLabel}
        </span>
      </div>
      <button id="emergency-btn">
        ${icons.emergency()} Emergency
      </button>
    </div>

    <!-- Message thread -->
    <div class="chat-messages" id="chat-messages">
      <!-- Welcome screen shown until first message -->
      <div class="chat-welcome" id="chat-welcome">
        <div class="chat-welcome-icon">${icons.compass()}</div>
        <h2>Your Algerian Expert</h2>
        <p>
          Ask anything about Algeria's history, culture, cuisine, or get
          personalised travel recommendations based on your location.
        </p>
        <div class="quick-prompts" id="quick-prompts">
          ${QUICK_PROMPTS.map(p =>
            `<button class="quick-prompt-btn" data-prompt="${p}">${p}</button>`
          ).join('')}
        </div>
      </div>
    </div>

    <!-- Input bar -->
    <div class="chat-input-area">
      <textarea
        id="chat-input"
        placeholder="Ask about Algeria..."
        rows="1"
        aria-label="Chat message input"
        autocomplete="off"
      ></textarea>
      <button id="chat-send-btn" aria-label="Send message">
        ${icons.send()}
      </button>
    </div>

    <!-- Emergency modal -->
    <div class="modal-backdrop" id="emergency-modal" role="dialog"
         aria-modal="true" aria-labelledby="emergency-modal-title">
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div style="font-size:var(--fs-xs);font-weight:700;letter-spacing:.1em;
                        text-transform:uppercase;color:var(--clr-danger);margin-bottom:.25rem">
              Emergency Numbers
            </div>
            <div id="emergency-modal-title" style="font-family:var(--ff-serif);font-size:var(--fs-2xl);font-weight:700">
              Algeria Emergency Services
            </div>
          </div>
          <button class="modal-close" id="emergency-close" aria-label="Close emergency modal">
            ${icons.close()}
          </button>
        </div>

        <div class="emergency-number">
          <div>
            <div class="emergency-service">Police Nationale</div>
            <div style="font-size:var(--fs-xs);color:var(--clr-text-muted)">24/7 nationwide</div>
          </div>
          <a href="tel:1548" class="emergency-num">1548</a>
        </div>

        <div class="emergency-number">
          <div>
            <div class="emergency-service">Civil Protection (DGPC)</div>
            <div style="font-size:var(--fs-xs);color:var(--clr-text-muted)">Fire & Rescue</div>
          </div>
          <a href="tel:14" class="emergency-num">14</a>
        </div>

        <div class="emergency-number">
          <div>
            <div class="emergency-service">SAMU (Medical Emergency)</div>
            <div style="font-size:var(--fs-xs);color:var(--clr-text-muted)">Ambulance</div>
          </div>
          <a href="tel:15" class="emergency-num">15</a>
        </div>

        <div class="emergency-number">
          <div>
            <div class="emergency-service">Gendarmerie Nationale</div>
            <div style="font-size:var(--fs-xs);color:var(--clr-text-muted)">Rural areas</div>
          </div>
          <a href="tel:1055" class="emergency-num">1055</a>
        </div>

        <button class="btn btn-danger btn-full" style="margin-top:1.5rem" id="emergency-close2">
          Close
        </button>
      </div>
    </div>
  `;

  // Cache references
  _messagesEl     = container.querySelector('#chat-messages');
  _inputEl        = container.querySelector('#chat-input');
  _emergencyModal = container.querySelector('#emergency-modal');

  // ── Geolocation ───────────────────────────────────────────
  _requestGeolocation(container);

  // ── Quick prompt buttons ──────────────────────────────────
  container.querySelectorAll('.quick-prompt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const prompt = btn.dataset.prompt;
      _sendMessage(prompt);
    });
  });

  // ── Send button ───────────────────────────────────────────
  container.querySelector('#chat-send-btn').addEventListener('click', _handleSend);

  // ── Keyboard enter to send (shift+enter = newline) ────────
  _inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      _handleSend();
    }
  });

  // Auto-resize textarea
  _inputEl.addEventListener('input', () => {
    _inputEl.style.height = 'auto';
    _inputEl.style.height = Math.min(_inputEl.scrollHeight, 120) + 'px';
  });

  // ── Emergency modal ───────────────────────────────────────
  container.querySelector('#emergency-btn').addEventListener('click', () => {
    _emergencyModal.classList.add('open');
  });

  ['#emergency-close', '#emergency-close2'].forEach(sel => {
    container.querySelector(sel)?.addEventListener('click', () => {
      _emergencyModal.classList.remove('open');
    });
  });

  _emergencyModal.addEventListener('click', e => {
    if (e.target === _emergencyModal) _emergencyModal.classList.remove('open');
  });
}


// ── Helpers ──────────────────────────────────────────────────

function _requestGeolocation(container) {
  const locationLabel = container.querySelector('#guide-location-label');
  if (!navigator.geolocation) {
    _locationLabel = 'Location unavailable';
    _updateLocationLabel(locationLabel);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      _userLocation  = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      _locationLabel = `Near ${latitude.toFixed(2)}°N ${longitude.toFixed(2)}°E`;
      _updateLocationLabel(locationLabel);
    },
    () => {
      _userLocation  = 'Algeria';
      _locationLabel = 'Location not shared';
      _updateLocationLabel(locationLabel);
    },
    { timeout: 8000, maximumAge: 300000 }
  );
}


function _updateLocationLabel(el) {
  if (el) {
    el.innerHTML = `${icons.location()} ${_locationLabel}`;
  }
}


function _handleSend() {
  const text = _inputEl.value.trim();
  if (!text || _isWaitingForAI) return;
  _inputEl.value        = '';
  _inputEl.style.height = 'auto';
  _sendMessage(text);
}


async function _sendMessage(text) {
  // Remove welcome screen on first message
  const welcome = _messagesEl.querySelector('#chat-welcome');
  if (welcome) welcome.remove();

  // Append user bubble
  _appendBubble('user', text);

  // Show typing indicator
  const typingId = _appendTyping();
  _isWaitingForAI = true;

  try {
    const data  = await api.chat(text, _userLocation);
    _removeById(typingId);
    _appendBubble('assistant', data.reply);
  } catch (err) {
    _removeById(typingId);
    _appendBubble('assistant',
      'I apologise — I am temporarily unreachable. Please check your connection and try again.'
    );
  } finally {
    _isWaitingForAI = false;
  }
}


function _appendBubble(role, text) {
  const div       = document.createElement('div');
  div.className   = `chat-bubble ${role}`;
  // Convert newlines to <br> and sanitise
  div.innerHTML   = _escapeHtml(text).replace(/\n/g, '<br>');
  _messagesEl.appendChild(div);
  _messagesEl.scrollTo({ top: _messagesEl.scrollHeight, behavior: 'smooth' });
  return div.id;
}


function _appendTyping() {
  const id        = 'typing-' + Date.now();
  const div       = document.createElement('div');
  div.id          = id;
  div.className   = 'chat-bubble assistant typing';
  div.innerHTML   = `
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  `;
  _messagesEl.appendChild(div);
  _messagesEl.scrollTo({ top: _messagesEl.scrollHeight, behavior: 'smooth' });
  return id;
}


function _removeById(id) {
  document.getElementById(id)?.remove();
}


function _escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
