/* ═══════════════════════════════════════════════════════════════
   NyayaSahaya — Main Application
   Auth, routing, shared state, emoji-free professional UI
   ═══════════════════════════════════════════════════════════════ */
import './styles/index.css';
import { renderHome } from './pages/home.js';
import { renderChat } from './pages/chat.js';
import { renderAgents } from './pages/agents.js';
import { renderDeployAgents } from './pages/deploy-agents.js';
import { renderRights } from './pages/rights.js';
import { renderLegalAid } from './pages/legal-aid.js';
import { renderDrafts } from './pages/drafts.js';
import { renderEfir } from './pages/efir.js';
import { renderMyths } from './pages/myths.js';
import { renderTranslate } from './pages/translate.js';
import { renderEval } from './pages/eval.js';
import { initQuickExitGestures, quickExit, toggleDisguiseMode } from './components/disguise.js';
import { attachVoiceControls } from './components/voice.js';

window._attachVoiceToCaseInput = (containerId, inputId) => attachVoiceControls(containerId, inputId);

export function validatePhoneNumber(raw) {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  if (!/^\+?[1-9]\d{7,14}$/.test(cleaned)) return null;
  return cleaned.startsWith('+') ? cleaned : `+91${cleaned.length === 10 ? cleaned : cleaned.replace(/^0+/, '')}`;
}

export function getTrustedContact() {
  try {
    const raw = localStorage.getItem('nyaya_trusted_contact');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.name && parsed?.phone) return parsed;
  } catch {}
  return null;
}

export function saveTrustedContact(name, phone) {
  const normalized = validatePhoneNumber(phone);
  if (!normalized) return { ok: false, error: 'Enter a valid 10-digit or E.164 phone number (e.g. +919876543210).' };
  const cleanName = String(name || '').trim();
  if (!cleanName) return { ok: false, error: 'Enter a contact name.' };
  localStorage.setItem('nyaya_trusted_contact', JSON.stringify({ name: cleanName, phone: normalized }));
  return { ok: true, contact: { name: cleanName, phone: normalized } };
}

window.NyayaContact = { getTrustedContact, saveTrustedContact, validatePhoneNumber };

/* ── Shared global state ──────────────────────────────────── */
window.NyayaState = {
  authenticated: false,
  user: null,
  caseContext: null, // Persists case analysis context for chat
  customEmergency: JSON.parse(localStorage.getItem('nyaya_emergency') || '[]'),
};

const ROUTES = {
  home:           { name: 'Home',             icon: 'H',  render: renderHome,         section: 'main' },
  chat:           { name: 'AI Chat',          icon: 'C',  render: renderChat,         section: 'main' },
  agents:         { name: 'Case Analysis',    icon: 'A',  render: renderAgents,       section: 'main' },
  'deploy-agents':{ name: 'Deploy Agents',    icon: 'D',  render: renderDeployAgents, section: 'main' },
  rights:         { name: 'Know Your Rights', icon: 'R',  render: renderRights,       section: 'resources' },
  'legal-aid':    { name: 'Legal Aid',        icon: 'L',  render: renderLegalAid,     section: 'resources' },
  myths:          { name: 'Myth Buster',      icon: 'M',  render: renderMyths,        section: 'resources' },
  drafts:         { name: 'Draft Generator',  icon: 'G',  render: renderDrafts,       section: 'tools' },
  efir:           { name: 'e-FIR Guide',      icon: 'F',  render: renderEfir,         section: 'tools' },
  translate:      { name: 'Translator',       icon: 'T',  render: renderTranslate,    section: 'tools' },
  eval:           { name: 'Evaluation',       icon: 'E',  render: renderEval,         section: 'system' },
};

let currentPage = 'home';
let sidebarOpen = false;

function buildLayout() {
  const app = document.getElementById('app');

  // Check if authenticated
  if (!window.NyayaState.authenticated && currentPage === 'home') {
    renderAuthGate(app);
    return;
  }

  app.innerHTML = `
    <!-- Mobile Header -->
    <div class="mobile-header">
      <button class="hamburger" id="hamburger-btn">III</button>
      <span class="mobile-brand">NyayaSahaya</span>
    </div>
    <div class="sidebar-overlay" id="sidebar-overlay"></div>

    <!-- Sidebar -->
    <nav class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="brand-icon">NS</div>
        <div class="brand-text">
          <h1>NyayaSahaya</h1>
          <div class="brand-sub">Legal Intelligence Platform</div>
        </div>
      </div>

      <div class="sidebar-nav">
        <div class="nav-section-label">Main</div>
        ${['home', 'chat', 'agents', 'deploy-agents'].map(id => navItem(id)).join('')}

        <div class="nav-section-label">Resources</div>
        ${['rights', 'legal-aid', 'myths'].map(id => navItem(id)).join('')}

        <div class="nav-section-label">Tools</div>
        ${['drafts', 'efir', 'translate'].map(id => navItem(id)).join('')}

        <div class="nav-section-label">System</div>
        ${navItem('eval')}
      </div>

      <div class="sidebar-emergency">
        ${window.NyayaState.user ? `
          <div style="padding: 8px 14px; margin-bottom: 8px; font-size: 0.72rem; color: #6b7280;">
            Local profile: <strong>${window.NyayaState.user}</strong>
          </div>
        ` : ''}
        <button class="btn btn-secondary" id="disguise-sidebar-btn" style="width:100%;margin-bottom:8px;font-size:0.75rem;padding:8px 12px;">
          Disguise Mode (Calculator)
        </button>
        <button class="emergency-btn" id="emergency-sidebar-btn">
          Emergency Helplines
        </button>
      </div>
    </nav>

    <!-- Main Content -->
    <main class="main-content">
      <div id="offline-banner" style="display:${navigator.onLine ? 'none' : 'flex'};align-items:center;justify-content:space-between;gap:10px;padding:10px 18px;background:#fffbeb;border-bottom:1px solid #fde68a;color:#92400e;font-size:0.78rem;font-weight:600;">
        <span>Offline: showing cached info (Rights, Helplines &amp; last case context remain available)</span>
        <a href="tel:181" style="color:#991b1b;font-weight:800;text-decoration:none;">Women Helpline: 181</a>
      </div>
      <div id="page-root"></div>
    </main>
  `;

  // Bind nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      navigateTo(item.dataset.page);
      closeSidebar();
    });
  });

  document.getElementById('hamburger-btn').addEventListener('click', toggleSidebar);
  document.getElementById('sidebar-overlay').addEventListener('click', closeSidebar);
  document.getElementById('emergency-sidebar-btn').addEventListener('click', () => { navigateTo('legal-aid'); closeSidebar(); });
  document.getElementById('disguise-sidebar-btn')?.addEventListener('click', () => { toggleDisguiseMode(); closeSidebar(); });

  renderPage();
}

/* ── Local Privacy Gate (No password / no server storage) ─── */
function renderAuthGate(app) {
  app.innerHTML = `
    <div class="auth-gate fade-in">
      <div class="auth-card">
        <div class="brand-icon" style="width: 48px; height: 48px; font-size: 1.1rem; margin: 0 auto 16px;">NS</div>
        <h1 style="font-size: 1.5rem; text-align: center; margin-bottom: 4px;">NyayaSaathi</h1>
        <p style="font-size: 0.78rem; color: #6b7280; text-align: center; margin-bottom: 20px;">Legal Intelligence Platform for Women</p>

        <div style="padding: 12px 14px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; margin-bottom: 20px;">
          <p style="font-size: 0.78rem; font-weight: 700; color: #166534;">Local profile: nothing leaves this device.</p>
          <p style="font-size: 0.7rem; color: #15803d; margin-top: 2px;">No account, no password, and no server database. Press Esc 3× or shake device for instant exit.</p>
        </div>

        <div style="margin-bottom: 14px;">
          <label style="font-size: 0.75rem; font-weight: 600; color: #374151; display: block; margin-bottom: 4px;">Optional Local Nickname</label>
          <input class="input" id="local-profile-name" type="text" placeholder="e.g. Meera (stored only in this browser)" />
        </div>

        <div style="padding: 12px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; margin-bottom: 16px;">
          <label style="font-size: 0.72rem; font-weight: 700; color: #374151; display: block; margin-bottom: 6px;">Trusted Contact (Optional — Browser Only)</label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <input class="input" id="trusted-contact-name" type="text" placeholder="Contact name" value="${escapeAttr(getTrustedContact()?.name || '')}" />
            <input class="input" id="trusted-contact-phone" type="tel" placeholder="+91 98765 43210" value="${escapeAttr(getTrustedContact()?.phone || '')}" />
          </div>
          <p id="trusted-contact-err" style="font-size: 0.68rem; color: #dc2626; margin-top: 4px; display: none;"></p>
        </div>

        <button class="btn btn-primary" id="auth-local-btn" style="width: 100%; padding: 12px; margin-bottom: 10px;">
          Enter with Local Profile
        </button>
        <button class="btn" id="auth-anon-btn" style="width: 100%; padding: 12px; background: #f9fafb; border: 1px solid #e5e7eb; color: #374151;">
          Continue Anonymously (Zero Storage)
        </button>

        <div style="margin-top: 24px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; text-align: center;">
          <p style="font-size: 0.72rem; color: #991b1b; margin-bottom: 6px;"><strong>In immediate danger?</strong></p>
          <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">
            <a href="tel:112" style="font-size: 0.68rem; padding: 4px 10px; background: white; border: 1px solid #fecaca; border-radius: 8px; color: #991b1b; text-decoration: none; font-weight: 600;">Police: 112</a>
            <a href="tel:181" style="font-size: 0.68rem; padding: 4px 10px; background: white; border: 1px solid #fecaca; border-radius: 8px; color: #991b1b; text-decoration: none; font-weight: 600;">Women: 181</a>
            <a href="tel:15100" style="font-size: 0.68rem; padding: 4px 10px; background: white; border: 1px solid #fecaca; border-radius: 8px; color: #991b1b; text-decoration: none; font-weight: 600;">NALSA: 15100</a>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('auth-local-btn').addEventListener('click', () => {
    const tcName = document.getElementById('trusted-contact-name')?.value.trim();
    const tcPhone = document.getElementById('trusted-contact-phone')?.value.trim();
    const errEl = document.getElementById('trusted-contact-err');
    if (tcName || tcPhone) {
      const res = saveTrustedContact(tcName, tcPhone);
      if (!res.ok) {
        if (errEl) { errEl.textContent = res.error; errEl.style.display = 'block'; }
        return;
      }
    }
    const name = document.getElementById('local-profile-name').value.trim() || 'Local User';
    window.NyayaState.authenticated = true;
    window.NyayaState.user = name;
    localStorage.setItem('nyaya_user', name);
    buildLayout();
  });

  document.getElementById('auth-anon-btn').addEventListener('click', () => {
    window.NyayaState.authenticated = true;
    window.NyayaState.user = null;
    buildLayout();
  });
}

function escapeAttr(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function navItem(id) {
  const route = ROUTES[id];
  const iconLetter = route.icon;
  return `
    <div class="nav-item ${currentPage === id ? 'active' : ''}" data-page="${id}">
      <span class="nav-icon-letter">${iconLetter}</span>
      ${route.name}
    </div>
  `;
}

function navigateTo(page) {
  if (!ROUTES[page]) return;
  currentPage = page;
  window.history.pushState({ page }, '', `#${page}`);
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });
  renderPage();
}

window.navigateTo = navigateTo;

function renderPage() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const route = ROUTES[currentPage];
  if (route?.render) route.render(root);
}

function toggleSidebar() {
  sidebarOpen = !sidebarOpen;
  document.getElementById('sidebar').classList.toggle('open', sidebarOpen);
  document.getElementById('sidebar-overlay').classList.toggle('open', sidebarOpen);
}

function closeSidebar() {
  sidebarOpen = false;
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('open');
}

// Panic button + Triple-Esc / Shake gestures
document.getElementById('panic-btn').addEventListener('click', quickExit);
initQuickExitGestures();

// Register offline helpline service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

// Back/forward
window.addEventListener('popstate', (e) => {
  if (e.state?.page) {
    currentPage = e.state.page;
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === currentPage);
    });
    renderPage();
  }
});

// Restore session & last cached caseContext
const savedUser = localStorage.getItem('nyaya_user');
if (savedUser) {
  window.NyayaState.authenticated = true;
  window.NyayaState.user = savedUser;
}
const savedCase = localStorage.getItem('nyaya_last_case_context');
if (savedCase && !window.NyayaState.caseContext) {
  window.NyayaState.caseContext = savedCase;
}

// Live online/offline indicator
function updateOfflineBanner() {
  const banner = document.getElementById('offline-banner');
  if (banner) banner.style.display = navigator.onLine ? 'none' : 'flex';
  if (currentPage === 'chat') renderPage();
}
window.addEventListener('online', updateOfflineBanner);
window.addEventListener('offline', updateOfflineBanner);

// Demo mode (?demo=1): pre-fill sample case from sample-cases/01_FIR_Domestic_Violence_Dowry_498A.pdf
const DEMO_SAMPLE_CASE = `Police Station: Indiranagar Women Police Station, Bengaluru East, Karnataka
Complainant: Smt. Ananya Sharma (Age 29) | Respondents: Vikram Verma (Husband), Suresh Verma, Meena Verma.
Married on 18 February 2024 in Bengaluru. Parents gifted 250g gold Stridhan (Rs. 16,27,600) and spent Rs. 18,00,000.
Since May 2024, Respondents demanded additional Rs. 10,00,000 dowry and a car. On 10 June 2024, father transferred Rs. 3,50,000 via NEFT (UTR SBIN241628849102).
On 22 September 2026, Husband assaulted Complainant with a wooden hanger; Manipal Hospital MLC/OPD record (MH-BLR-2026-0922-4418) documents forearm & shoulder contusions.
On 05 November 2026, Respondents confiscated keys, laptop, and Stridhan, and pushed Complainant out at 10:30 PM. Evidence: MLC report, WhatsApp dowry demands export, NEFT statement, Jeweller invoice.`;

const isDemoMode = new URLSearchParams(window.location.search).get('demo') === '1';
if (isDemoMode) {
  window.NyayaState.authenticated = true;
  window.NyayaState.user = 'Demo Mode';
  window.NyayaState.caseContext = DEMO_SAMPLE_CASE;
  try { localStorage.setItem('nyaya_last_case_context', DEMO_SAMPLE_CASE); } catch {}
}

// Init from hash
const hash = window.location.hash.slice(1);
if (ROUTES[hash]) currentPage = hash;
buildLayout();
