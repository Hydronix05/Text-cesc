// ═══════════════════════════════════════════════════════════════════
// CESC STUDY WORKSPACE — CONSOLIDATED SHARED JAVASCRIPT
// Used by index.html and login.html.
// ═══════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────
// SUPABASE CLIENT
// ─────────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://wojbqixkarjlvbgublsg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xiWgS4jcqKgfUhXqziklTA_0LaJrQFZ';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true },
  realtime: { params: { eventsPerSecond: 10 } }
});

// ─────────────────────────────────────────────────────────────────
// GLOBALS
// ─────────────────────────────────────────────────────────────────
let session = null;
let currentUser = null;
const pfpCache = {};

// ─────────────────────────────────────────────────────────────────
// THEME — NEBULA ONLY
// ─────────────────────────────────────────────────────────────────
const NEBULA_DARK = {
  '--bg': '#080a14',
  '--bg2': '#0e1020',
  '--surface': 'rgba(255,255,255,0.04)',
  '--surface2': 'rgba(255,255,255,0.07)',
  '--border': 'rgba(255,255,255,0.08)',
  '--border2': 'rgba(255,255,255,0.13)',
  '--neon': '#4a9eff',
  '--neon2': '#6c5ce7',
  '--neon-glow': 'rgba(74,158,255,0.3)',
  '--neon-glow2': 'rgba(108,92,231,0.3)',
  '--text': '#e8e8f0',
  '--text-bright': '#f0f0f8',
  '--muted': '#6b6b80',
  '--sidebar-bg': 'rgba(8,10,20,0.92)',
  '--header-bg': 'rgba(8,10,20,0.88)',
  '--overlay-bg': 'rgba(8,10,20,0.98)',
  '--shadow': '0 8px 32px rgba(0,0,0,0.35)',
  '--danger': '#ff4d6d',
  '--yellow': '#f5c400',
  '--sidebar-w': '240px',
  '--header-h': '62px',
  '--radius': '14px',
  '--transition-smooth': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  '--transition-bounce': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
};

const NEBULA_LIGHT = {
  '--bg': '#f0f4fc',
  '--bg2': '#e0e8f6',
  '--surface': 'rgba(0,0,0,0.04)',
  '--surface2': 'rgba(0,0,0,0.07)',
  '--border': 'rgba(0,0,0,0.10)',
  '--border2': 'rgba(0,0,0,0.16)',
  '--neon': '#2b7be4',
  '--neon2': '#5a6bd6',
  '--neon-glow': 'rgba(43,123,228,0.18)',
  '--neon-glow2': 'rgba(90,107,214,0.18)',
  '--text': '#1e2634',
  '--text-bright': '#0a0f1a',
  '--muted': '#7a8598',
  '--sidebar-bg': 'rgba(255,255,255,0.92)',
  '--header-bg': 'rgba(255,255,255,0.88)',
  '--overlay-bg': 'rgba(255,255,255,0.97)',
  '--shadow': '0 8px 32px rgba(0,0,0,0.10)',
  '--danger': '#d63d55',
  '--yellow': '#e0a500',
  '--sidebar-w': '240px',
  '--header-h': '62px',
  '--radius': '14px',
  '--transition-smooth': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  '--transition-bounce': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
};

const THEME_VARIANT_KEY = 'cesc_theme_variant';

function applyTheme(variant) {
  const v = variant === 'light' ? 'light' : 'dark';
  const vars = v === 'light' ? NEBULA_LIGHT : NEBULA_DARK;
  const root = document.documentElement;
  Object.keys(vars).forEach(key => root.style.setProperty(key, vars[key]));
  root.setAttribute('data-theme', 'nebula');
  root.setAttribute('data-variant', v);
  try { localStorage.setItem(THEME_VARIANT_KEY, v); } catch (e) {}
}

function initTheme() {
  let variant = 'dark';
  try {
    const saved = localStorage.getItem(THEME_VARIANT_KEY);
    if (saved === 'light' || saved === 'dark') variant = saved;
  } catch (e) {}
  applyTheme(variant);
}

function cycleTheme() {
  const current = document.documentElement.getAttribute('data-variant') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

// ─────────────────────────────────────────────────────────────────
// LOADING SCREEN
// ─────────────────────────────────────────────────────────────────
let _loadingSteps = [];
let _currentStepIndex = 0;
let _loadingInProgress = false;
let _loadingRetryCallback = null;

function showLoadingScreen() {
  const screen = document.getElementById('loading-screen');
  if (screen) { screen.style.display = 'flex'; screen.style.opacity = '1'; screen.style.visibility = 'visible'; }
  hideLoadingError();
  document.getElementById('loading-retry-btn')?.classList.remove('show');
}

function hideLoadingScreen() {
  const screen = document.getElementById('loading-screen');
  if (screen) { screen.style.display = 'none'; screen.style.opacity = '0'; screen.style.visibility = 'hidden'; }
  _loadingInProgress = false;
}

function updateLoadingProgress(percent, friendly, technical) {
  const fill = document.getElementById('loading-progress-fill');
  const text = document.getElementById('loading-progress-text');
  const friendlyEl = document.getElementById('loading-status-friendly');
  const technicalEl = document.getElementById('loading-status-technical');
  if (fill) fill.style.width = Math.min(100, Math.max(0, percent)) + '%';
  if (text) text.textContent = Math.min(100, Math.max(0, percent)) + '%';
  if (friendlyEl && friendly) friendlyEl.textContent = friendly;
  if (technicalEl && technical) technicalEl.textContent = technical;
}

function nextLoadingStep() {
  if (_currentStepIndex < _loadingSteps.length) {
    const step = _loadingSteps[_currentStepIndex];
    const percent = Math.round((_currentStepIndex / _loadingSteps.length) * 100);
    updateLoadingProgress(percent, step.label, step.technical);
    _currentStepIndex++;
    return step;
  }
  return null;
}

function completeLoading() {
  updateLoadingProgress(100, 'Done! ✨', 'All systems ready');
  setTimeout(hideLoadingScreen, 300);
}

function showLoadingError(friendly, technical) {
  document.getElementById('loading-error')?.classList.add('show');
  const f = document.getElementById('loading-error-friendly');
  const t = document.getElementById('loading-error-technical');
  if (f) f.textContent = friendly || 'Something went wrong';
  if (t) t.textContent = technical || 'Unknown error';
  document.getElementById('loading-retry-btn')?.classList.add('show');
  const fill = document.getElementById('loading-progress-fill');
  if (fill) fill.style.background = 'var(--danger)';
}

function hideLoadingError() {
  document.getElementById('loading-error')?.classList.remove('show');
  document.getElementById('loading-retry-btn')?.classList.remove('show');
  const fill = document.getElementById('loading-progress-fill');
  if (fill) fill.style.background = 'linear-gradient(90deg, var(--neon), var(--neon2))';
}

function setLoadingRetry(cb) { _loadingRetryCallback = cb; }
function retryLoading() {
  if (typeof _loadingRetryCallback === 'function') {
    hideLoadingError();
    _currentStepIndex = 0;
    _loadingInProgress = true;
    _loadingRetryCallback();
  }
}

// ─────────────────────────────────────────────────────────────────
// TOAST / HELPERS
// ─────────────────────────────────────────────────────────────────
function showToast(msg, type = 'error') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.className = 'toast';
  void t.offsetWidth;
  t.textContent = msg;
  t.classList.add(type, 'show');
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => t.classList.remove('show'), 2800);
}

function timeAgo(ts) {
  if (!ts) return 'never';
  const d = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (d < 60) return 'just now';
  if (d < 3600) return Math.floor(d / 60) + 'm ago';
  if (d < 86400) return Math.floor(d / 3600) + 'h ago';
  if (d < 604800) return Math.floor(d / 86400) + 'd ago';
  return Math.floor(d / 604800) + 'w ago';
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(ts) {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHTML(s) {
  if (!s) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(s).replace(/[&<>"']/g, m => map[m]);
}

function debounce(fn, delay = 300) {
  let timer;
  return function (...args) { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), delay); };
}

// ─────────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────────
async function initAuth() {
  try {
    const { data } = await supabaseClient.auth.getSession();
    session = data.session;
    return session;
  } catch (e) {
    console.error('initAuth error:', e);
    return null;
  }
}

async function loadUserProfile() {
  if (!session) return null;
  try {
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('id, username, display_name, pfp_url, bio, streak, last_active_date, is_timed_out, timeout_until, roles, onboarding_completed_at, is_private, follower_count, following_count, verified, banner_url, links, pinned_post_id, location, created_at')
      .eq('id', session.user.id)
      .maybeSingle();
    if (profile) currentUser = profile;
    return profile;
  } catch (e) {
    console.error('loadUserProfile error:', e);
    return null;
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  session = null;
  currentUser = null;
  window.location.href = '/login.html';
}

// ─────────────────────────────────────────────────────────────────
// PFP CACHE
// ─────────────────────────────────────────────────────────────────
async function loadPfpCache() {
  // Keep only the signed-in user's avatar locally. Fetching every profile at startup
  // creates unnecessary database egress; chat queries hydrate only needed users.
  if (currentUser?.username) pfpCache[currentUser.username] = currentUser.pfp_url || null;
}

function buildAvatar(username, pfpUrl, size = 40, cls = '') {
  const div = document.createElement('div');
  div.className = cls || 'avatar';
  div.style.width = size + 'px';
  div.style.height = size + 'px';
  div.style.flexShrink = '0';
  div.style.position = 'relative';
  div.style.overflow = 'hidden';
  div.style.borderRadius = '50%';
  div.style.background = 'linear-gradient(135deg, var(--neon), var(--neon2))';
  div.style.display = 'flex';
  div.style.alignItems = 'center';
  div.style.justifyContent = 'center';
  div.style.fontWeight = '800';
  div.style.color = '#000';
  div.style.fontSize = (size * 0.4) + 'px';

  const span = document.createElement('span');
  span.textContent = (username?.[0] || '?').toUpperCase();
  span.style.position = 'relative';
  span.style.zIndex = '1';
  div.appendChild(span);

  const url = pfpUrl || pfpCache[username] || null;
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = username || 'avatar';
    img.style.position = 'absolute';
    img.style.inset = '0';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    img.style.display = 'none';
    img.style.borderRadius = '50%';
    img.loading = 'eager';
    img.decoding = 'async';
    img.onload = () => { img.style.display = 'block'; span.style.display = 'none'; img.classList.add('loaded'); };
    img.onerror = () => { img.remove(); span.style.display = ''; };
    div.appendChild(img);
  }
  return div;
}

// ─────────────────────────────────────────────────────────────────
// LAST SEEN / STREAK
// ─────────────────────────────────────────────────────────────────
let _lastSeenUpdate = 0;

async function updateLastSeen() {
  if (!session) return;
  const now = Date.now();
  if (now - _lastSeenUpdate < 45000) return;
  try {
    const { error } = await supabaseClient.from('profiles')
      .update({ last_seen: new Date(now).toISOString() })
      .eq('id', session.user.id);
    if (error) throw error;
    _lastSeenUpdate = now;
  } catch (e) { console.error('updateLastSeen error:', e); }
}

async function updateStreak() {
  if (!session || !currentUser) return;
  try {
    const today = new Date().toISOString().split('T')[0];
    const lastDate = currentUser?.last_active_date;
    let streak = currentUser?.streak || 0;
    let newStreak = null;
    if (lastDate !== today) {
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      newStreak = (lastDate === yest.toISOString().split('T')[0]) ? streak + 1 : 1;
      await supabaseClient.from('profiles').update({ streak: newStreak, last_active_date: today }).eq('id', session.user.id);
      currentUser.streak = newStreak;
      currentUser.last_active_date = today;
    }
  } catch (e) { console.error('updateStreak error:', e); }
}

// ─────────────────────────────────────────────────────────────────
// ONLINE COUNT
// ─────────────────────────────────────────────────────────────────
function loadOnlineCount() {
  // Online state is driven by Supabase Realtime Presence, not repeated count queries.
  if (window.Chat?.refreshOnlineUI) window.Chat.refreshOnlineUI();
}

initTheme();

// ─────────────────────────────────────────────────────────────────
// WORKSPACE — PANELS, RESOURCES, VIEWER (unchanged from prior answer)
// ─────────────────────────────────────────────────────────────────
const Workspace = (() => {
  const STORAGE_KEY = 'cesc_workspace_resources';
  const PANEL_WIDTH_KEY = 'cesc_right_panel_width';

  let resources = [];
  let activeResourceId = null;
  const pdfObjectUrls = new Map();
  let lastExternalUrl = '';
  let panelOpen = false;
  let topPanelOpen = false;
  let resizing = false;
  let currentWidth = 380;

  const MIN_WIDTH = 320;
  const MAX_WIDTH = 720;

  function el(id) { return document.getElementById(id); }

  function init() {
    loadResources();
    renderResourceList();
    restorePanelWidth();
    bindKeyboardShortcuts();
    bindResizeHandle();
    bindTopPanelListeners();
    restoreRightPanelState();
    showEmptyState();
  }

  function loadResources() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        resources = JSON.parse(raw);
        if (!Array.isArray(resources)) resources = [];
      }
    } catch (e) { resources = []; }
  }

  function saveResources() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(resources)); } catch (e) {}
  }

  function addResourceFromInput() {
    const input = el('rm-url-input');
    if (!input) return;
    const url = input.value.trim();
    if (!url) { showToast('Paste a URL first', 'error'); return; }
    addUrlResource(url);
    input.value = '';
  }

  function addUrlResource(rawUrl) {
    let url = rawUrl.trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    const youtube = parseYouTube(url);
    if (youtube) {
      addResource({ type: 'youtube', title: 'YouTube video', url: youtube.embedUrl, originalUrl: url });
      return;
    }
    addResource({ type: 'url', title: url.replace(/^https?:\/\//, '').split('/')[0], url });
  }

  function addResource(res) {
    const id = 'res_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    resources.unshift({ id, ...res, addedAt: Date.now() });
    saveResources();
    renderResourceList();
    selectResource(id);
  }

  function removeResource(id, event) {
    if (event) event.stopPropagation();
    const idx = resources.findIndex(r => r.id === id);
    if (idx === -1) return;
    resources.splice(idx, 1);
    const pdfUrl = pdfObjectUrls.get(id);
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfObjectUrls.delete(id); }
    if (activeResourceId === id) { activeResourceId = null; showEmptyState(); }
    saveResources();
    renderResourceList();
  }

  function clearResources() {
    if (resources.length === 0) return;
    resources = [];
    activeResourceId = null;
    pdfObjectUrls.forEach(url => URL.revokeObjectURL(url));
    pdfObjectUrls.clear();
    saveResources();
    renderResourceList();
    showEmptyState();
    showToast('All resources cleared', 'success');
  }

  function parseYouTube(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        videoId = parsed.searchParams.get('v') || '';
        if (!videoId) {
          const parts = parsed.pathname.split('/').filter(Boolean);
          if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) videoId = parts[1] || '';
        }
      }
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
      return { videoId, embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0` };
    } catch (e) { return null; }
  }

  function renderResourceList() {
    const list = el('rm-list');
    const empty = el('rm-empty');
    if (!list) return;
    if (resources.length === 0) {
      if (empty) empty.style.display = 'flex';
      list.querySelectorAll('.rm-item').forEach(n => n.remove());
      return;
    }
    if (empty) empty.style.display = 'none';
    list.querySelectorAll('.rm-item').forEach(n => n.remove());
    resources.forEach(res => {
      const item = document.createElement('div');
      item.className = 'rm-item' + (res.id === activeResourceId ? ' active' : '');
      item.onclick = () => selectResource(res.id);
      const icon = res.type === 'pdf' ? 'fa-file-pdf' :
                   res.type === 'youtube' ? 'fa-brands fa-youtube' :
                   res.type === 'image' ? 'fa-image' :
                   res.type === 'text' ? 'fa-file-lines' : 'fa-link';
      const typeLabel = res.type === 'pdf' ? 'PDF' :
                        res.type === 'youtube' ? 'YouTube' :
                        res.type === 'image' ? 'Image' :
                        res.type === 'text' ? 'Text' : 'Web';
      item.innerHTML = `
        <div class="rm-item-icon"><i class="fas ${icon}"></i></div>
        <div class="rm-item-info">
          <div class="rm-item-title">${escapeHTML(res.title || 'Untitled')}</div>
          <div class="rm-item-meta">${typeLabel}</div>
        </div>
        <button class="rm-item-remove" title="Remove"><i class="fas fa-xmark"></i></button>
      `;
      item.querySelector('.rm-item-remove').onclick = (e) => removeResource(res.id, e);
      list.appendChild(item);
    });
  }

  function bindFileUpload() {
    const input = el('rm-file-input');
    if (!input) return;
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const ext = file.name.split('.').pop().toLowerCase();
      const reader = new FileReader();
      if (ext === 'pdf') {
        reader.onload = () => addResource({ type: 'pdf', title: file.name, url: reader.result });
        reader.readAsDataURL(file);
      } else if (['png','jpg','jpeg','gif','webp'].includes(ext)) {
        reader.onload = () => addResource({ type: 'image', title: file.name, url: reader.result });
        reader.readAsDataURL(file);
      } else if (['txt','md'].includes(ext)) {
        reader.onload = () => addResource({ type: 'text', title: file.name, url: reader.result });
        reader.readAsText(file);
      } else {
        showToast('Unsupported file type', 'error');
      }
      input.value = '';
    };
  }

  function selectResource(id) {
    const res = resources.find(r => r.id === id);
    if (!res) return;
    activeResourceId = id;
    renderResourceList();
    displayResource(res);
    if (topPanelOpen) closeTopPanel();
  }

  async function displayResource(res) {
    hideAllViewerStates();
    const label = el('study-active-label');
    if (label) label.textContent = res.title || 'Resource';
    lastExternalUrl = res.originalUrl || res.url || '';

    const pdfFrame = el('viewer-pdf-iframe');
    const urlFrame = el('viewer-url-iframe');
    if (res.type !== 'pdf' && pdfFrame) pdfFrame.src = 'about:blank';
    if (res.type !== 'youtube' && res.type !== 'url' && urlFrame) urlFrame.src = 'about:blank';

    if (res.type === 'pdf') {
      showViewerLoading();
      if (!pdfFrame) { showViewerError('PDF viewer is unavailable.'); return; }
      try {
        let pdfUrl = res.url;
        if (typeof pdfUrl === 'string' && pdfUrl.startsWith('data:application/pdf')) {
          let objectUrl = pdfObjectUrls.get(res.id);
          if (!objectUrl) {
            const response = await fetch(pdfUrl);
            if (!response.ok) throw new Error('Could not read saved PDF.');
            const blob = await response.blob();
            objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
            pdfObjectUrls.set(res.id, objectUrl);
          }
          pdfUrl = objectUrl;
        }
        if (activeResourceId !== res.id) return;
        pdfFrame.onload = () => { if (activeResourceId === res.id) showViewerFrame('viewer-pdf'); };
        pdfFrame.onerror = () => { if (activeResourceId === res.id) showViewerError('This PDF could not be displayed in the browser.'); };
        pdfFrame.src = pdfUrl;
      } catch (error) {
        console.error('[PDF viewer]', error);
        if (activeResourceId === res.id) showViewerError('Could not open this PDF. Try uploading it again or opening it in a new tab.');
      }
      return;
    }

    if (res.type === 'youtube' || res.type === 'url') {
      showViewerLoading();
      if (!urlFrame) { showViewerError('Resource viewer is unavailable.'); return; }
      urlFrame.onload = () => { if (activeResourceId === res.id) showViewerFrame('viewer-url'); };
      urlFrame.src = res.url;
      clearTimeout(urlFrame._t);
      urlFrame._t = setTimeout(() => {
        if (activeResourceId === res.id && el('viewer-loading')?.style.display !== 'none') showViewerFrame('viewer-url');
      }, 2200);
      return;
    }

    if (res.type === 'image') {
      const img = el('viewer-local-img');
      const txt = el('viewer-local-text');
      if (img && txt) {
        img.onload = () => { if (activeResourceId === res.id) showViewerFrame('viewer-local'); };
        img.onerror = () => { if (activeResourceId === res.id) showViewerError('Image could not be loaded.'); };
        img.src = res.url;
        img.style.display = 'block';
        txt.style.display = 'none';
      }
      return;
    }
    if (res.type === 'text') {
      const img = el('viewer-local-img');
      const txt = el('viewer-local-text');
      if (img && txt) {
        img.src = '';
        img.style.display = 'none';
        txt.textContent = res.url;
        txt.style.display = 'block';
        showViewerFrame('viewer-local');
      }
      return;
    }
    showViewerError('Unsupported resource type.');
  }

  function hideAllViewerStates() {
    ['viewer-empty','viewer-loading','viewer-error','viewer-pdf','viewer-url','viewer-local'].forEach(id => {
      const n = el(id); if (n) n.style.display = 'none';
    });
  }

  function showEmptyState() {
    hideAllViewerStates();
    const pdfFrame = el('viewer-pdf-iframe');
    const urlFrame = el('viewer-url-iframe');
    if (pdfFrame) pdfFrame.src = 'about:blank';
    if (urlFrame) urlFrame.src = 'about:blank';
    const empty = el('viewer-empty'); if (empty) empty.style.display = 'flex';
    const label = el('study-active-label'); if (label) label.textContent = 'No resource selected';
    activeResourceId = null;
    renderResourceList();
  }

  function showViewerLoading() {
    hideAllViewerStates();
    const l = el('viewer-loading'); if (l) l.style.display = 'flex';
  }

  function showViewerFrame(frameId) {
    hideAllViewerStates();
    const f = el(frameId); if (f) f.style.display = 'block';
  }

  function showViewerError(msg) {
    hideAllViewerStates();
    const err = el('viewer-error');
    const m = el('viewer-error-msg');
    if (m) m.textContent = msg || 'This website may block embedding.';
    if (err) err.style.display = 'flex';
  }

  function openResourceExternally() {
    if (lastExternalUrl) window.open(lastExternalUrl, '_blank', 'noopener');
  }

  function openRightPanel() {
    const panel = el('right-panel');
    const handle = el('right-resize-handle');
    if (!panel) return;
    panel.classList.add('open');
    if (handle) handle.classList.add('visible');
    panelOpen = true;
    localStorage.setItem('cesc_right_panel_open', 'true');
    applyPanelWidth(currentWidth);
  }

  function closeRightPanel() {
    const panel = el('right-panel');
    const handle = el('right-resize-handle');
    if (!panel) return;
    panel.classList.remove('open');
    if (handle) handle.classList.remove('visible');
    panelOpen = false;
    localStorage.setItem('cesc_right_panel_open', 'false');
    applyPanelWidth(0);
  }

  function toggleRightPanel() { panelOpen ? closeRightPanel() : openRightPanel(); }

  function restoreRightPanelState() {
    // The panel must start closed; the Enter button is its only opener.
    try { localStorage.setItem('cesc_right_panel_open', 'false'); } catch (e) {}
    closeRightPanel();
  }

  function restorePanelWidth() {
    const saved = parseInt(localStorage.getItem(PANEL_WIDTH_KEY) || '', 10);
    if (!isNaN(saved) && saved >= MIN_WIDTH && saved <= MAX_WIDTH) currentWidth = saved;
    applyPanelWidth(panelOpen ? currentWidth : 0);
  }

  function applyPanelWidth(px) {
    document.documentElement.style.setProperty('--right-panel-width', px + 'px');
  }

  function bindResizeHandle() {
    const handle = el('right-resize-handle');
    if (!handle) return;
    const onStart = (e) => {
      if (!panelOpen) return;
      resizing = true;
      handle.classList.add('dragging');
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    };
    const onMove = (e) => {
      if (!resizing) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      let w = window.innerWidth - clientX;
      w = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, w));
      currentWidth = w;
      applyPanelWidth(w);
    };
    const onEnd = () => {
      if (!resizing) return;
      resizing = false;
      handle.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      try { localStorage.setItem(PANEL_WIDTH_KEY, String(currentWidth)); } catch (e) {}
    };
    handle.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    handle.addEventListener('touchstart', onStart, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
  }

  function openTopPanel() {
    const panel = el('top-panel');
    if (panel) { panel.classList.add('open'); topPanelOpen = true; }
  }

  function closeTopPanel() {
    const panel = el('top-panel');
    if (panel) { panel.classList.remove('open'); topPanelOpen = false; }
  }

  function toggleTopPanel() { topPanelOpen ? closeTopPanel() : openTopPanel(); }

  function bindTopPanelListeners() { bindFileUpload(); }

  function bindKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        const target = e.target;
        const isTyping = target instanceof HTMLElement && (
          target.matches('input, textarea, select, button, a, [contenteditable="true"]') ||
          !!target.closest('button, a, [contenteditable="true"]')
        );
        if (!isTyping) {
          e.preventDefault();
          if (panelOpen) closeRightPanel();
          else openRightPanel();
          return;
        }
      }

      if (e.ctrlKey && e.key === ']') { e.preventDefault(); closeRightPanel(); }
      else if (e.ctrlKey && e.key === 'ArrowDown') { e.preventDefault(); openTopPanel(); }
      else if (e.ctrlKey && e.key === 'ArrowUp') { e.preventDefault(); closeTopPanel(); }
      else if (e.key === 'Escape') {
        if (topPanelOpen) closeTopPanel();
        if (Chat.isModalOpen && Chat.isModalOpen()) Chat.closeNewChatPicker();
      }
    });
  }

  return {
    init, toggleRightPanel, openRightPanel, closeRightPanel,
    toggleTopPanel, openTopPanel, closeTopPanel,
    addResourceFromInput, clearResources, showEmptyState, openResourceExternally,
  };
})();

// ─────────────────────────────────────────────────────────────────
// CHAT — REWRITTEN FOR REAL SCHEMA
//
// Key facts from schema inspection:
//  • conversation_members: conversation_id, user_id, last_read_at, role, joined_at
//  • conversations: id, type, last_message_at  (NO `name` column)
//  • dm_messages: stores username + display_name INLINE — no profiles FK!
//  • Only type = 'dm' conversations exist in this DB
//  • Filter soft-deleted via `deleted_at IS NULL`
// ─────────────────────────────────────────────────────────────────
const Chat = (() => {
  let currentTab = 'conversations';
  let currentConvo = null;
  let conversations = [];
  let allUsers = [];
  let listRealtimeChannel = null;
  let messageRealtimeChannel = null;
  let presenceChannel = null;
  let onlineUsers = [];
  let onlineListOpen = false;
  let loadedMessageIds = new Set();
  let oldestMessageAt = null;
  let hasMoreMessages = true;
  let loadingOlderMessages = false;
  let initialized = false;

  function el(id) { return document.getElementById(id); }

  async function init() {
    if (initialized) return;
    initialized = true;

    if (!session) {
      el('chat-auth-gate').style.display = 'flex';
      el('chat-mobile-shell').style.display = 'none';
      return;
    }

    el('chat-auth-gate').style.display = 'none';
    el('chat-mobile-shell').style.display = 'flex';

    await loadConversations();
    renderConversationList();

    // Disable non-DM tabs since this DB only has DM conversations
    const globalTab = document.querySelector('.clt-tab[data-tab="global"]');
    if (globalTab) globalTab.style.opacity = '0.35';
    await loadRequests();
    startListRealtime();
    startPresenceRealtime();
    setInterval(() => {
      if (onlineListOpen) renderOnlineUsers();
    }, 60000);
    updateLastSeen();
    setInterval(updateLastSeen, 45000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') updateLastSeen();
    });

    const input = el('conversation-input');
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
      });
    }
  }

  function setTab(tab) {
    if (tab === 'global' || tab === 'requests') {
      // still allow switching (will show empty state)
    }
    currentTab = tab;
    document.querySelectorAll('.clt-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.chat-list-panel').forEach(p => p.classList.toggle('active', p.id === 'chat-list-' + tab));
  }

  // ─────────────────────────────────────────────────────────────
  // LOAD CONVERSATIONS — REAL SCHEMA
  //
  // 1. Fetch my conversation_members rows (has conversation_id + last_read_at)
  // 2. Fetch those conversations (id, type, last_message_at)
  // 3. Fetch ALL members of those conversations (conversation_id + user_id)
  // 4. Fetch profiles for all other user_ids in one query
  // 5. For each DM, pick the other user's profile → name + pfp
  // ─────────────────────────────────────────────────────────────
  async function loadConversations() {
    if (!session) return;
    const myId = session.user.id;

    try {
      // Step 1: my memberships
      const { data: myMemberships, error: memErr } = await supabaseClient
        .from('conversation_members')
        .select('conversation_id, last_read_at')
        .eq('user_id', myId);

      if (memErr) { console.error('[loadConversations] memberships:', memErr); conversations = []; return; }
      if (!myMemberships || myMemberships.length === 0) { conversations = []; return; }

      const convoIds = myMemberships.map(m => m.conversation_id);

      // Step 2: conversations
      const { data: convos, error: cErr } = await supabaseClient
        .from('conversations')
        .select('id, type, last_message_at')
        .in('id', convoIds);

      if (cErr) { console.error('[loadConversations] conversations:', cErr); conversations = []; return; }
      const convoMap = {};
      (convos || []).forEach(c => { convoMap[c.id] = c; });

      // Step 3: all members of those conversations
      const { data: allMembers, error: amErr } = await supabaseClient
        .from('conversation_members')
        .select('conversation_id, user_id')
        .in('conversation_id', convoIds);

      if (amErr) { console.error('[loadConversations] all members:', amErr); conversations = []; return; }

      // Group other-member user_ids per conversation
      const otherIdsByConvo = {};
      const allOtherIds = new Set();
      (allMembers || []).forEach(m => {
        if (m.user_id === myId) return;
        if (!otherIdsByConvo[m.conversation_id]) otherIdsByConvo[m.conversation_id] = [];
        otherIdsByConvo[m.conversation_id].push(m.user_id);
        allOtherIds.add(m.user_id);
      });

      // Step 4: hydrate profiles for all other users in one query
      const profileById = {};
      if (allOtherIds.size > 0) {
        const { data: profs, error: pErr } = await supabaseClient
          .from('profiles')
          .select('id, username, display_name, pfp_url')
          .in('id', [...allOtherIds]);
        if (pErr) console.warn('[loadConversations] profiles:', pErr);
        (profs || []).forEach(p => { profileById[p.id] = p; });
      }

      // Step 5: build conversation objects
      conversations = myMemberships.map(m => {
        const c = convoMap[m.conversation_id];
        if (!c) return null;
        if (c.type !== 'dm') return null; // this DB only has DMs
        const otherIds = otherIdsByConvo[c.id] || [];
        const other = profileById[otherIds[0]] || null;
        return {
          id: c.id,
          type: c.type,
          name: other?.display_name || other?.username || 'Unknown user',
          avatarUrl: other?.pfp_url || null,
          otherUser: other,
          lastMessageAt: c.last_message_at,
          lastReadAt: m.last_read_at,
        };
      }).filter(Boolean);

      conversations.sort((a, b) => {
        const aT = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bT = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bT - aT;
      });
    } catch (e) {
      console.error('loadConversations exception:', e);
      conversations = [];
    }
  }

  function renderConversationList() {
    const panel = el('chat-list-conversations');
    if (!panel) return;

    if (conversations.length === 0) {
      panel.innerHTML = `
        <div class="chat-list-empty">
          <i class="fas fa-comments"></i>
          <p>No conversations yet</p>
          <span>Tap + to start chatting</span>
        </div>`;
      return;
    }

    panel.innerHTML = '';
    conversations.forEach(c => {
      const item = document.createElement('div');
      item.className = 'chat-convo-item';
      item.onclick = () => openConversation(c);

      const unread = c.lastMessageAt && (!c.lastReadAt || new Date(c.lastMessageAt) > new Date(c.lastReadAt));

      const avWrap = document.createElement('div');
      avWrap.className = 'chat-convo-av-wrap';
      avWrap.appendChild(buildAvatar(c.name, c.avatarUrl, 44, 'chat-convo-av'));
      const isOnline = onlineUsers.some(user => user.user_id === c.otherUser?.id);
      if (isOnline) {
        const onlineDot = document.createElement('span');
        onlineDot.className = 'chat-convo-online-dot';
        onlineDot.setAttribute('aria-label', 'Online');
        onlineDot.title = 'Online';
        avWrap.appendChild(onlineDot);
      }
      item.appendChild(avWrap);

      const info = document.createElement('div');
      info.className = 'chat-convo-info';
      info.innerHTML = `
        <div class="chat-convo-name">${escapeHTML(c.name)}</div>
        <div class="chat-convo-preview">${c.lastMessageAt ? timeAgo(c.lastMessageAt) : 'No messages yet'}</div>
      `;
      item.appendChild(info);

      if (unread) {
        const dot = document.createElement('span');
        dot.className = 'chat-convo-unread';
        item.appendChild(dot);
      }

      panel.appendChild(item);
    });
  }

  async function openConversation(convo) {
    currentConvo = convo;
    el('chat-view-list').style.display = 'none';
    el('chat-view-conversation').style.display = 'flex';
    el('chat-fab').style.display = 'none';
    el('cmh-back').style.display = 'inline-flex';
    el('cmh-title').textContent = convo.name || 'Chat';

    const messages = el('conversation-messages');
    messages.innerHTML = '<div class="chat-list-loading"><div class="mini-spinner"></div></div>';

    loadedMessageIds = new Set();
    oldestMessageAt = null;
    hasMoreMessages = true;
    loadingOlderMessages = false;
    messages.onscroll = () => {
      if (messages.scrollTop <= 48 && hasMoreMessages && !loadingOlderMessages && currentConvo?.id === convo.id) {
        loadOlderMessages(convo);
      }
    };
    startMessageRealtime(convo);
    await loadMessages(convo);
    markAsRead(convo);
  }

  function backToList() {
    currentConvo = null;
    el('chat-view-list').style.display = 'flex';
    el('chat-view-conversation').style.display = 'none';
    el('chat-fab').style.display = 'flex';
    el('cmh-back').style.display = 'none';
    el('cmh-title').textContent = 'Chat';
    stopMessageRealtime();
    loadConversations().then(renderConversationList);
  }

  // ─────────────────────────────────────────────────────────────
  // LOAD MESSAGES — uses dm_messages inline username/display_name
  // ─────────────────────────────────────────────────────────────
  async function loadMessages(convo) {
    if (!session || currentConvo?.id !== convo.id) return;
    const messages = el('conversation-messages');
    if (!messages) return;
    try {
      const { data, error } = await supabaseClient
        .from('dm_messages')
        .select('id, conversation_id, user_id, username, display_name, content, image_url, edited, reply_to, reply_username, reply_preview, created_at, seen_at, system_type')
        .eq('conversation_id', convo.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      const latest = (data || []).reverse();
      messages.innerHTML = '';
      loadedMessageIds = new Set();
      if (latest.length === 0) {
        hasMoreMessages = false;
        oldestMessageAt = null;
        messages.innerHTML = `<div class="chat-list-empty"><i class="fas fa-comment"></i><p>No messages yet</p><span>Say hi!</span></div>`;
        return;
      }
      latest.forEach(m => appendMessage(m));
      oldestMessageAt = latest[0].created_at;
      hasMoreMessages = latest.length === 20;
      scrollToBottom();
    } catch (e) {
      console.error('[loadMessages]', e);
      messages.innerHTML = '<div class="chat-list-empty"><p>Could not load messages</p></div>';
    }
  }

  async function loadOlderMessages(convo) {
    if (!session || !convo || currentConvo?.id !== convo.id || !hasMoreMessages || loadingOlderMessages || !oldestMessageAt) return;
    const messages = el('conversation-messages');
    if (!messages) return;
    loadingOlderMessages = true;
    const previousHeight = messages.scrollHeight;
    const previousTop = messages.scrollTop;
    try {
      const { data, error } = await supabaseClient
        .from('dm_messages')
        .select('id, conversation_id, user_id, username, display_name, content, image_url, edited, reply_to, reply_username, reply_preview, created_at, seen_at, system_type')
        .eq('conversation_id', convo.id)
        .is('deleted_at', null)
        .lt('created_at', oldestMessageAt)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      const older = data || [];
      if (older.length === 0) { hasMoreMessages = false; return; }
      older.forEach(m => appendMessage(m, true));
      oldestMessageAt = older[older.length - 1].created_at;
      hasMoreMessages = older.length === 20;
      messages.scrollTop = messages.scrollHeight - previousHeight + previousTop;
    } catch (e) {
      console.error('[loadOlderMessages]', e);
    } finally {
      loadingOlderMessages = false;
    }
  }

  function appendMessage(m, prepend = false) {
    const messages = el('conversation-messages');
    if (!messages) return;

    if (!m?.id || loadedMessageIds.has(m.id)) return;
    loadedMessageIds.add(m.id);
    const isMine = m.user_id === session?.user?.id;
    // Prefer inline display_name; fall back to inline username; fall back to pfpCache
    const displayName = m.display_name || m.username || 'Unknown';
    const pfp = pfpCache[m.username] || null;

    const wrap = document.createElement('div');
    wrap.className = 'chat-msg ' + (isMine ? 'mine' : 'theirs');
    wrap.dataset.messageId = String(m.id);

    if (!isMine) {
      const av = buildAvatar(m.username || displayName, pfp, 28, 'chat-msg-av');
      wrap.appendChild(av);
    }

    const bubble = document.createElement('div');
    bubble.className = 'chat-msg-bubble';
    bubble.innerHTML = `
      ${!isMine ? `<div class="chat-msg-author">${escapeHTML(displayName)}</div>` : ''}
      <div class="chat-msg-text">${escapeHTML(m.content)}</div>
      <div class="chat-msg-time">${formatTime(m.created_at)}</div>
    `;
    wrap.appendChild(bubble);
    if (prepend) messages.insertBefore(wrap, messages.firstChild);
    else messages.appendChild(wrap);
  }

  function scrollToBottom() {
    const messages = el('conversation-messages');
    if (messages) messages.scrollTop = messages.scrollHeight;
  }

  async function sendMessage() {
    if (!session || !currentConvo) return;
    const input = el('conversation-input');
    const content = input?.value.trim();
    if (!content) return;
    input.value = '';
    autoGrowInput(input);
    try {
      const myUsername = currentUser?.username || session.user.email?.split('@')[0] || 'user';
      const myDisplay = currentUser?.display_name || currentUser?.username || myUsername;
      const { data: inserted, error } = await supabaseClient
        .from('dm_messages')
        .insert({
          conversation_id: currentConvo.id,
          user_id: session.user.id,
          username: myUsername,
          display_name: myDisplay,
          content,
        })
        .select('id, conversation_id, user_id, username, display_name, content, image_url, edited, reply_to, reply_username, reply_preview, created_at, seen_at, system_type')
        .single();
      if (error) throw error;
      if (inserted) { appendMessage(inserted); scrollToBottom(); }
      await supabaseClient.from('conversations').update({
        last_message_at: new Date().toISOString()
      }).eq('id', currentConvo.id);
    } catch (e) {
      console.error('sendMessage error:', e);
      if (input) input.value = content;
      autoGrowInput(input);
      showToast('Failed to send message', 'error');
    }
  }

  function autoGrowInput(node) {
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = Math.min(node.scrollHeight, 120) + 'px';
  }

  async function markAsRead(convo) {
    if (!session) return;
    try {
      await supabaseClient.from('conversation_members').update({
        last_read_at: new Date().toISOString()
      }).eq('conversation_id', convo.id).eq('user_id', session.user.id);
    } catch (e) {}
  }

  async function loadRequests() {
    if (!session) return;
    const panel = el('chat-list-requests');
    if (!panel) return;
    try {
      const { data, error } = await supabaseClient.rpc('get_pending_follow_requests');
      if (error) throw error;
      const requests = data || [];
      const badge = el('clt-requests-badge');
      if (badge) {
        badge.textContent = String(requests.length);
        badge.style.display = requests.length ? 'inline-flex' : 'none';
      }
      if (!requests.length) {
        panel.innerHTML = '<div class="chat-list-empty"><p>No pending requests</p></div>';
        return;
      }
      panel.innerHTML = '';
      requests.forEach(r => {
        const item = document.createElement('div');
        item.className = 'chat-request-item';
        item.appendChild(buildAvatar(r.username, r.pfp_url, 44, 'chat-convo-av'));
        const info = document.createElement('div');
        info.className = 'chat-convo-info';
        info.innerHTML = `<div class="chat-convo-name">${escapeHTML(r.display_name || r.username || 'User')}</div>
                          <div class="chat-convo-preview">wants to follow you</div>`;
        item.appendChild(info);
        panel.appendChild(item);
      });
    } catch (e) {
      console.error('loadRequests error:', e);
      panel.innerHTML = '<div class="chat-list-empty"><p>Could not load requests</p></div>';
    }
  }

  async function openNewChatPicker() {
    const modal = el('chat-new-chat-modal');
    if (modal) modal.style.display = 'flex';
    await loadAllUsers();
    renderNewChatUsers(allUsers);
  }

  function closeNewChatPicker() {
    const modal = el('chat-new-chat-modal');
    if (modal) modal.style.display = 'none';
  }

  function isModalOpen() {
    const modal = el('chat-new-chat-modal');
    return modal && modal.style.display === 'flex';
  }

  async function loadAllUsers() {
    if (!session) return;
    try {
      const { data } = await supabaseClient
        .from('profiles')
        .select('id, username, display_name, pfp_url')
        .neq('id', session.user.id)
        .limit(100);
      allUsers = data || [];
    } catch (e) { console.error('loadAllUsers error:', e); allUsers = []; }
  }

  function renderNewChatUsers(users) {
    const list = el('chat-new-chat-list');
    if (!list) return;
    if (!users.length) { list.innerHTML = '<div class="chat-list-empty"><p>No users found</p></div>'; return; }
    list.innerHTML = '';
    users.forEach(u => {
      const item = document.createElement('div');
      item.className = 'chat-user-item';
      item.onclick = () => startDmWith(u);
      item.appendChild(buildAvatar(u.username, u.pfp_url, 40, 'chat-convo-av'));
      const info = document.createElement('div');
      info.className = 'chat-convo-info';
      info.innerHTML = `<div class="chat-convo-name">${escapeHTML(u.display_name || u.username)}</div>
                        <div class="chat-convo-preview">@${escapeHTML(u.username)}</div>`;
      item.appendChild(info);
      list.appendChild(item);
    });
  }

  function filterNewChatUsers(query) {
    const q = query.toLowerCase();
    const filtered = allUsers.filter(u =>
      (u.username || '').toLowerCase().includes(q) ||
      (u.display_name || '').toLowerCase().includes(q)
    );
    renderNewChatUsers(filtered);
  }

  async function startDmWith(user) {
    if (!session) return;
    closeNewChatPicker();
    const myId = session.user.id;

    try {
      // Look for existing DM between me and user
      const { data: myConvos } = await supabaseClient
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', myId);

      const myConvoIds = (myConvos || []).map(m => m.conversation_id);
      if (myConvoIds.length > 0) {
        const { data: dms } = await supabaseClient
          .from('conversations')
          .select('id')
          .in('id', myConvoIds)
          .eq('type', 'dm');

        const dmIds = (dms || []).map(c => c.id);
        if (dmIds.length > 0) {
          const { data: members } = await supabaseClient
            .from('conversation_members')
            .select('conversation_id, user_id')
            .in('conversation_id', dmIds);

          // Group user_ids per convo
          const usersByConvo = {};
          (members || []).forEach(m => {
            if (!usersByConvo[m.conversation_id]) usersByConvo[m.conversation_id] = [];
            usersByConvo[m.conversation_id].push(m.user_id);
          });

          // Find the convo that has exactly [me, user]
          for (const [cid, ids] of Object.entries(usersByConvo)) {
            if (ids.length === 2 && ids.includes(myId) && ids.includes(user.id)) {
              await loadConversations();
              const existing = conversations.find(c => c.id === cid);
              if (existing) { openConversation(existing); return; }
            }
          }
        }
      }

      // The current schema requires a slug and both participant usernames.
      const myUsername = currentUser?.username || session.user.email?.split('@')[0] || 'user';
      const otherUsername = user.username;
      if (!otherUsername) { showToast('This user has no username yet', 'error'); return; }

      const dmSlug = 'dm-' + [myUsername, otherUsername].sort().join('-') + '-' + Date.now().toString(36);
      const { data: newConvo, error } = await supabaseClient
        .from('conversations')
        .insert({
          type: 'dm',
          slug: dmSlug,
          dm_user_a: myUsername,
          dm_user_b: otherUsername,
          last_message_at: new Date().toISOString()
        })
        .select('id, type, last_message_at')
        .single();

      if (error) { console.error('[startDmWith] create convo:', error); showToast('Could not create chat', 'error'); return; }

      const { error: membersError } = await supabaseClient.from('conversation_members').insert([
        { conversation_id: newConvo.id, user_id: myId },
        { conversation_id: newConvo.id, user_id: user.id }
      ]);
      if (membersError) {
        console.error('[startDmWith] add members:', membersError);
        showToast('Chat was created but participants could not be added', 'error');
        return;
      }

      await loadConversations();
      renderConversationList();
      const created = conversations.find(c => c.id === newConvo.id);
      if (created) openConversation(created);
    } catch (e) {
      console.error('startDmWith error:', e);
      showToast('Could not start chat', 'error');
    }
  }

  function openGlobalChat() {
    showToast('Global chat is not available in this build', 'info');
  }

  function startListRealtime() {
    if (!session || listRealtimeChannel) return;
    listRealtimeChannel = supabaseClient
      .channel('text-cesc-chat-list')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages' }, (payload) => {
        const message = payload?.new;
        if (!message?.conversation_id) return;

        // Minimal in-app alert when another person messages while the chat panel is closed.
        const rightPanel = document.getElementById('right-panel');
        const panelIsOpen = !!rightPanel?.classList.contains('open');
        if (message.user_id && message.user_id !== session?.user?.id && !panelIsOpen) {
          showToast('New notification', 'info');
        }

        const convo = conversations.find(c => c.id === message.conversation_id);
        if (!convo) {
          // A new conversation appeared on another device: hydrate only in this uncommon case.
          if (!currentConvo) loadConversations().then(renderConversationList);
          return;
        }
        if (!convo.lastMessageAt || new Date(message.created_at) > new Date(convo.lastMessageAt)) {
          convo.lastMessageAt = message.created_at;
          conversations.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
          if (!currentConvo) renderConversationList();
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, (payload) => {
        const updated = payload?.new;
        const convo = conversations.find(c => c.id === updated?.id);
        if (!convo || !updated.last_message_at) return;
        convo.lastMessageAt = updated.last_message_at;
        conversations.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
        if (!currentConvo) renderConversationList();
      })
      .subscribe();
  }

  function startPresenceRealtime() {
    if (!session || presenceChannel) return;
    presenceChannel = supabaseClient.channel('text-cesc-presence-v1', {
      config: { presence: { key: session.user.id } }
    });

    presenceChannel
      .on('presence', { event: 'sync' }, syncOnlineUsers)
      .on('presence', { event: 'join' }, syncOnlineUsers)
      .on('presence', { event: 'leave' }, syncOnlineUsers)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: session.user.id,
            username: currentUser?.username || session.user.email?.split('@')[0] || 'user',
            display_name: currentUser?.display_name || currentUser?.username || 'User',
            pfp_url: currentUser?.pfp_url || null,
            online_at: new Date().toISOString()
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[presence] subscription status:', status);
        }
      });
  }

  function syncOnlineUsers() {
    if (!presenceChannel) return;
    const state = presenceChannel.presenceState();
    const byUser = new Map();
    Object.values(state || {}).flat().forEach(meta => {
      if (!meta?.user_id) return;
      const existing = byUser.get(meta.user_id);
      if (!existing || new Date(meta.online_at || 0) < new Date(existing.online_at || 0)) {
        byUser.set(meta.user_id, meta);
      }
    });
    onlineUsers = [...byUser.values()].sort((a, b) =>
      String(a.display_name || a.username).localeCompare(String(b.display_name || b.username))
    );
    renderOnlineUsers();
    // Keep inbox presence dots in sync without reloading conversations.
    if (!currentConvo) renderConversationList();
  }

  function formatOnlineDuration(onlineAt) {
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(onlineAt || Date.now()).getTime()) / 1000));
    if (seconds < 60) return 'Online for less than a minute';
    if (seconds < 3600) return 'Online for ' + Math.floor(seconds / 60) + 'm';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return 'Online for ' + hours + 'h' + (minutes ? ' ' + minutes + 'm' : '');
  }

  function renderOnlineUsers() {
    const list = el('cmh-online-users');
    const count = el('cmh-online-count');
    if (count) count.textContent = onlineUsers.length + ' online';
    if (!list) return;
    if (!onlineUsers.length) {
      list.innerHTML = '<div class="cmh-online-empty">No one else is online in Text-CESC right now.</div>';
      return;
    }
    list.innerHTML = '';
    onlineUsers.forEach(user => {
      const row = document.createElement('div');
      row.className = 'cmh-online-user';
      row.appendChild(buildAvatar(user.username, user.pfp_url, 34, 'cmh-online-avatar'));
      const info = document.createElement('div');
      info.className = 'cmh-online-user-info';
      const name = document.createElement('div');
      name.className = 'cmh-online-user-name';
      name.textContent = user.user_id === session?.user?.id ? (user.display_name || user.username) + ' (you)' : (user.display_name || user.username || 'User');
      const duration = document.createElement('div');
      duration.className = 'cmh-online-user-duration';
      duration.textContent = formatOnlineDuration(user.online_at);
      info.append(name, duration);
      row.append(info);
      const dot = document.createElement('span');
      dot.className = 'cmh-online-user-dot';
      row.append(dot);
      list.append(row);
    });
  }

  function toggleOnlineList() {
    const list = el('cmh-online-list');
    if (!list) return;
    onlineListOpen = !onlineListOpen;
    list.hidden = !onlineListOpen;
    const button = el('cmh-online');
    if (button) button.setAttribute('aria-expanded', String(onlineListOpen));
    if (onlineListOpen) renderOnlineUsers();
  }

  function refreshOnlineUI() { renderOnlineUsers(); }

  function startMessageRealtime(convo) {
    stopMessageRealtime();
    messageRealtimeChannel = supabaseClient
      .channel('msg-' + convo.id)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `conversation_id=eq.${convo.id}` },
        (payload) => {
          if (currentConvo?.id !== convo.id) return;
          const incoming = payload?.new;
          if (!incoming || incoming.deleted_at) return;
          const messages = el('conversation-messages');
          const wasNearBottom = messages
            ? messages.scrollHeight - messages.scrollTop - messages.clientHeight < 120
            : true;
          appendMessage(incoming);
          if (wasNearBottom) scrollToBottom();
        })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[message realtime] subscription status:', status);
        }
      });
  }

  function stopMessageRealtime() {
    if (messageRealtimeChannel) {
      supabaseClient.removeChannel(messageRealtimeChannel);
      messageRealtimeChannel = null;
    }
  }

  return {
    init, setTab, backToList, openConversation, openGlobalChat,
    sendMessage, autoGrowInput, openNewChatPicker, closeNewChatPicker,
    filterNewChatUsers, isModalOpen, toggleOnlineList, refreshOnlineUI,
  };
})();

// ─────────────────────────────────────────────────────────────────
// PAGE INIT
// ─────────────────────────────────────────────────────────────────
async function initPage(pageInitFn) {
  if (_loadingInProgress) return;
  _loadingInProgress = true;

  showLoadingScreen();
  setLoadingRetry(() => { _loadingInProgress = true; _currentStepIndex = 0; initPage(pageInitFn); });

  try {
    nextLoadingStep(); initTheme();
    nextLoadingStep(); const sess = await initAuth();
    nextLoadingStep();
    if (sess) {
      const profile = await loadUserProfile();
      if (profile) { try { await updateStreak(); } catch (e) {} }
    }
    nextLoadingStep(); await loadPfpCache();
    nextLoadingStep(); if (typeof pageInitFn === 'function') await pageInitFn();
    nextLoadingStep();
    if (sess) await Promise.all([loadOnlineCount(), updateLastSeen()]);
    nextLoadingStep(); completeLoading();
    _loadingInProgress = false;
  } catch (error) {
    console.error('initPage error:', error);
    _loadingInProgress = false;
    showLoadingError('Something went wrong', error.message || 'Unknown');
  }
}

// ─────────────────────────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────────────────────────
const Login = (() => {
  function init() {
    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const errorEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-submit');
    if (!form) return;

    supabaseClient.auth.getSession().then(({ data }) => {
      if (data.session) window.location.href = '/';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errorEl) errorEl.textContent = '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in…'; }
      try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: emailInput.value.trim(),
          password: passwordInput.value
        });
        if (error) throw error;
        if (data.session) window.location.href = '/';
      } catch (err) {
        if (errorEl) errorEl.textContent = err.message || 'Login failed';
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-right-to-bracket"></i> Sign In'; }
      }
    });
  }
  return { init };
})();

// ─────────────────────────────────────────────────────────────────
// EXPOSE
// ─────────────────────────────────────────────────────────────────
Object.defineProperty(window, 'session', { get: () => session, set: (v) => { session = v; } });
Object.defineProperty(window, 'currentUser', { get: () => currentUser, set: (v) => { currentUser = v; } });

window.supabaseClient = supabaseClient;
window.pfpCache = pfpCache;
window.showToast = showToast;
window.timeAgo = timeAgo;
window.formatTime = formatTime;
window.formatDate = formatDate;
window.escapeHTML = escapeHTML;
window.debounce = debounce;
window.buildAvatar = buildAvatar;
window.loadPfpCache = loadPfpCache;
window.initAuth = initAuth;
window.loadUserProfile = loadUserProfile;
window.updateLastSeen = updateLastSeen;
window.updateStreak = updateStreak;
window.initPage = initPage;
window.initTheme = initTheme;
window.cycleTheme = cycleTheme;
window.applyTheme = applyTheme;
window.logout = logout;
window.showLoadingScreen = showLoadingScreen;
window.hideLoadingScreen = hideLoadingScreen;
window.updateLoadingProgress = updateLoadingProgress;
window.nextLoadingStep = nextLoadingStep;
window.completeLoading = completeLoading;
window.showLoadingError = showLoadingError;
window.hideLoadingError = hideLoadingError;
window.setLoadingRetry = setLoadingRetry;
window.retryLoading = retryLoading;

window.Workspace = Workspace;
window.Chat = Chat;
window.Login = Login;

console.log('✅ CESC Study Workspace shared.js loaded');