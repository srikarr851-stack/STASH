import "./styles.css";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { bridge, DEFAULT_CONFIG, isAndroid, Native } from "./native.js";
import { motion, springOn, springStyle } from "./spring.js";
import { initFx, confetti } from "./fx.js";
import { h, ICONS, LOGO_SVG, levelBucket, toast } from "./ui.js";
import { createOnboarding } from "./screens/onboarding.js";
import { createHome } from "./screens/home.js";
import { createStudio } from "./screens/studio.js";
import { createLibrary } from "./screens/library.js";
import { createSettings } from "./screens/settings.js";

export const state = {
  config: { ...DEFAULT_CONFIG },
  status: { overlay: false, notifications: false, batteryOpt: false, serviceRunning: false, hasCutout: false, sdk: 0, platform: "web" },
  items: [],
  battery: { level: 76, charging: true },
  ready: false,
};

const NAV = [
  { id: "home", label: "Home", icon: "home" },
  { id: "studio", label: "Studio", icon: "spark" },
  { id: "library", label: "Stash", icon: "shelf" },
  { id: "settings", label: "Tune", icon: "gear" },
];

const ctx = {
  state,
  bridge,
  go: (name) => go(name),
  applyConfig: (patch, { silent = false } = {}) => applyConfig(patch, silent),
  setItems: (items) => {
    state.items = items;
  },
};

let current = "home";
const screens = {};
let dockEl;
let batteryChip;

const app = document.getElementById("app");
app.innerHTML = `
  <div class="topbar">
    <div class="brand">
      <span class="logo-slot"></span>
      <div>
        <div class="brand-word">STASH</div>
        <span class="brand-tag">phone enhancer</span>
      </div>
    </div>
    <div class="battery-chip" data-level="high"><span class="bolt"></span><span class="lvl">--%</span></div>
  </div>
  <div class="screens"></div>
  <div class="dock-wrap">
    <nav class="dock">
      ${NAV.map(
        (n) => `<button class="dock-btn" data-nav="${n.id}" aria-label="${n.label}">
            <span class="pip"></span>
            ${ICONS[n.icon]}
            <span>${n.label}</span>
          </button>`
      ).join("")}
    </nav>
  </div>
  <canvas id="fx-canvas"></canvas>
`;
app.querySelector(".logo-slot").outerHTML = LOGO_SVG;

const screensEl = app.querySelector(".screens");
dockEl = app.querySelector(".dock");
batteryChip = app.querySelector(".battery-chip");

screens.home = createHome(ctx);
screens.studio = createStudio(ctx);
screens.library = createLibrary(ctx);
screens.settings = createSettings(ctx);

for (const [id, s] of Object.entries(screens)) {
  s.el.hidden = id !== current;
  s.el.dataset.screen = id;
  screensEl.appendChild(s.el);
}

dockEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-nav]");
  if (btn) go(btn.dataset.nav);
});

function go(name) {
  if (!screens[name] || name === current) {
    if (name === current) bumpDock(name);
    return;
  }
  const from = screens[current];
  const to = screens[name];
  const dir = NAV.findIndex((n) => n.id === name) > NAV.findIndex((n) => n.id === current) ? 1 : -1;

  from.onHide?.();
  to.el.hidden = false;
  to.onShow?.();
  springOn({
    from: 26 * dir,
    to: 0,
    stiffness: 300,
    damping: 26,
    onUpdate: (v) => (to.el.style.transform = `translateX(${v}px)`),
  });
  const s = springStyle(from.el, { opacity: 1 });
  s.set("opacity", 0, { stiffness: 260, damping: 30 });
  setTimeout(() => {
    from.el.hidden = true;
    from.el.style.transform = "";
    from.el.style.opacity = "";
  }, 200);
  current = name;
  updateDock();
  if (motion.haptics) bridge.haptic("snap");
}

function updateDock() {
  dockEl.querySelectorAll("[data-nav]").forEach((b) => {
    b.classList.toggle("active", b.dataset.nav === current);
  });
}
function bumpDock(id) {
  const b = dockEl.querySelector(`[data-nav="${id}"]`);
  if (!b) return;
  b.classList.remove("bump");
  void b.offsetWidth;
  b.classList.add("bump");
}

async function applyConfig(patch, silent = false) {
  state.config = { ...state.config, ...patch };
  motion.intensity = state.config.intensity;
  motion.reduced = state.config.reduced;
  motion.haptics = state.config.haptics;
  try {
    await bridge.updateConfig(patch);
  } catch (e) {
    console.warn("config sync failed", e);
  }
  if (!silent) screens.settings?.onExternalChange?.();
}

function paintBattery() {
  const { level, charging } = state.battery;
  const bucket = levelBucket(level);
  batteryChip.dataset.level = bucket;
  batteryChip.classList.toggle("charging", !!charging);
  batteryChip.querySelector(".lvl").textContent = `${level}%`;
  batteryChip.querySelector(".bolt").style.opacity = charging ? "1" : "0.28";
}

async function refreshStatus({ quiet = true } = {}) {
  try {
    const st = await bridge.status();
    state.status = { ...state.status, ...st };
    if (st.config) {
      state.config = { ...state.config, ...st.config };
      motion.intensity = state.config.intensity ?? 0.85;
      motion.reduced = !!state.config.reduced;
      motion.haptics = state.config.haptics !== false;
    }
    const [items, bat] = await Promise.all([
      bridge.listItems().catch(() => ({ items: [] })),
      bridge.battery().catch(() => ({ level: state.battery.level, charging: state.battery.charging })),
    ]);
    state.items = items.items || [];
    if (bat && typeof bat.level === "number") state.battery = { level: bat.level, charging: !!bat.charging };
    paintBattery();
    screens[current]?.onRefresh?.();
  } catch (e) {
    if (!quiet) console.warn(e);
  }
}
ctx.refreshStatus = refreshStatus;

let pollTimer = null;
function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") refreshStatus();
  }, 8000);
}
function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

async function boot() {
  initFx();
  updateDock();
  paintBattery();
  await refreshStatus({ quiet: false });
  state.ready = true;

  // first paint of home after data
  screens[current].onShow?.();

  if (!state.config.onboarded) {
    const ob = createOnboarding(ctx, {
      onDone: async () => {
        await applyConfig({ onboarded: true });
        state.config.onboarded = true;
        ob.el.remove();
        screens[current].onRefresh?.();
      },
    });
    app.appendChild(ob.el);
  } else if (state.config.juice && state.config.aura && state.config.shelf && state.status.overlay && !state.status.serviceRunning) {
    // user already set things up but the service died: quietly restart it
    bridge.startService().then(() => refreshStatus()).catch(() => {});
  }
  startPolling();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshStatus();
  });

  if (isAndroid && Capacitor.isNativePlatform()) {
    try {
      Native.addListener("stashChanged", () => refreshStatus()).catch(() => {});
    } catch (e) {
      console.warn("listener unavailable", e);
    }
    try {
      CapApp.addListener("appStateChange", ({ isActive }) => {
        if (isActive) refreshStatus();
      });
      CapApp.addListener("backButton", ({ canGoBack }) => {
        if (current !== "home") {
          go("home");
        } else if (!canGoBack) {
          CapApp.minimizeApp();
        }
      });
    } catch (e) {
      console.warn("app listeners unavailable", e);
    }
  }

  // celebrate 100% once
  let celebratedAt = -1;
  setInterval(() => {
    const p = state.battery.level;
    if (p >= 100 && celebratedAt !== 100 && state.battery.charging) {
      celebratedAt = 100;
      confetti();
      if (motion.haptics) bridge.haptic("full");
      toast("100% — absolutely juiced", { icon: "FULL", duration: 2600 });
    }
    if (p < 98) celebratedAt = p;
  }, 4000);
}

boot();

// expose a tiny handle for debugging in the browser console
window.__stash = { state, ctx, go };
