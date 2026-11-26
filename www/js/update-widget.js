// ===== Reusable Update Widget for Navbar =====
const widgetCSS = `
<style>
    /* Container inside the nav menu */
    .nav-update-widget {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.9rem;
        color: var(--text-secondary);
        font-family: inherit;
        margin-left: auto; /* Pushes it to the far right/end on desktop */
    }

    /* Mobile adjustment: separate it at the bottom of the drawer */
    @media (max-width: 1024px) {
        .nav-update-widget {
            margin-left: 0;
            margin-top: 1rem;
            padding: 1rem 1.5rem;
            border-top: 1px solid var(--border-color);
            justify-content: space-between;
            width: 100%;
        }
    }

    #navAppVersion {
        opacity: 0.8;
        letter-spacing: 1px;
        white-space: nowrap;
    }

    .update-btn {
        padding: 4px 12px;
        border: 1px solid var(--accent-color);
        background-color: var(--accent-color);
        color: #fff;
        border-radius: 999px;
        font-family: inherit;
        font-size: 0.8rem;
        cursor: pointer;
        transition: transform 0.15s ease, opacity 0.15s ease;
        box-shadow: 0 2px 5px var(--shadow-color);
        white-space: nowrap;
    }
    
    .update-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        opacity: 0.9;
    }
    
    .update-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
    
    [data-theme="dark"] .update-btn {
        color: #12151e;
    }
</style>
`;

// Notice IDs are changed to navAppVersion and navUpdateBtn
const widgetHTML = `
<div class="nav-update-widget">
    <span id="navAppVersion">v—</span>
    <button id="navUpdateBtn" class="update-btn" hidden>Update Available</button>
</div>
`;

const VERSION_URL = 'https://danshehuisah.github.io/Deewan/www/version.json';
const VERSION_CACHE_KEY = 'remoteVersionCache_v2';
const VERSION_CACHE_TTL = 6 * 60 * 60 * 1000;
let localVersion = null;

async function loadLocalVersion() {
    try {
        const base = window.location.pathname.includes('/html/') ? '../' : '';
        const res = await fetch(`${base}version.json`, { cache: 'no-store' });
        const data = await res.json();
        localVersion = data.version;
        
        const el = document.getElementById('navAppVersion');
        if (el) el.textContent = `v${localVersion}`;
    } catch {
        localVersion = null;
    }
}

function compareVersions(a, b) {
    const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
        const x = pa[i] || 0, y = pb[i] || 0;
        if (x > y) return 1;
        if (x < y) return -1;
    }
    return 0;
}

async function fetchRemoteVersion() {
    try {
        const cached = JSON.parse(localStorage.getItem(VERSION_CACHE_KEY) || 'null');
        if (cached && Date.now() - cached.at < VERSION_CACHE_TTL && cached.version) {
            return cached.version;
        }
    } catch {}

    let body = null;
    if (window.Capacitor?.Plugins?.CapacitorHttp) {
        try {
            const res = await window.Capacitor.Plugins.CapacitorHttp.get({ url: VERSION_URL });
            body = res.data;
        } catch (e) {}
    }

    if (!body) {
        try {
            const res = await fetch(VERSION_URL, { cache: 'no-store' });
            if (res.ok) body = await res.text();
        } catch (e) {}
    }

    if (!body) return null;

    try {
        const json = typeof body === 'string' ? JSON.parse(body) : body;
        if (json.version) {
            localStorage.setItem(VERSION_CACHE_KEY, JSON.stringify({ version: json.version, at: Date.now() }));
            return json.version;
        }
    } catch {}
    return null;
}

function showUpdateButton() {
    const btn = document.getElementById('navUpdateBtn');
    if (!btn) return;
    btn.hidden = false;
    btn.disabled = false;
    btn.onclick = () => {
        const pkg = 'com.khodimuldiwan.diwan';
        if (window.Capacitor?.Plugins?.App) {
            window.Capacitor.Plugins.App.openUrl({ url: `market://details?id=${pkg}` })
                .catch(() => window.open(`https://play.google.com/store/apps/details?id=${pkg}`, '_blank'));
        } else {
            window.open(`https://play.google.com/store/apps/details?id=${pkg}`, '_blank');
        }
    };
}

function hideUpdateButton() {
    const btn = document.getElementById('navUpdateBtn');
    if (btn) { btn.hidden = true; btn.disabled = true; }
}

async function checkForUpdate() {
    if (!navigator.onLine) { hideUpdateButton(); return; }
    if (!localVersion) await loadLocalVersion();
    if (!localVersion) { hideUpdateButton(); return; }

    const remote = await fetchRemoteVersion();
    if (!remote) { hideUpdateButton(); return; }

    if (compareVersions(remote, localVersion) > 0) {
        showUpdateButton();
    } else {
        hideUpdateButton();
    }
}

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inject CSS
    document.head.insertAdjacentHTML('beforeend', widgetCSS);

    // 2. Find the nav menu and inject the widget
    const navMenu = document.getElementById('navMenu');
    if (navMenu) {
        navMenu.insertAdjacentHTML('beforeend', widgetHTML);
    } else {
        console.warn('Nav menu not found, update widget not injected.');
        return;
    }

    // 3. Run logic
    loadLocalVersion();
    checkForUpdate();
    
    window.addEventListener('online', checkForUpdate);
});