// native.js — bridge to the Kotlin StashNative plugin, with a browser fallback
// so the same UI runs in a desktop browser for development.
import { Capacitor, registerPlugin } from "@capacitor/core";

const Native = registerPlugin("StashNative");

export const isAndroid = Capacitor.getPlatform() === "android";

export const DEFAULT_CONFIG = {
  juice: true,
  aura: true,
  shelf: true,
  theme: "liquid",
  haptics: true,
  intensity: 0.85,
  reduced: false,
  auraX: -1,
  auraY: -1,
  auraSize: 38,
  auraThickness: 5,
  shelfSide: "right",
  shelfHeight: 44,
  onboarded: false,
};

const LS_KEY = "stash_browser_v1";

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "null") || null;
  } catch {
    return null;
  }
}

function saveLocal(state) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
}

const local = loadLocal() || {
  config: { ...DEFAULT_CONFIG },
  items: [],
  serviceRunning: false,
  permissions: { overlay: false, notifications: false, batteryOpt: false },
};

function localStatus() {
  return {
    platform: "web",
    sdk: 0,
    ...local.permissions,
    overlay: local.permissions.overlay,
    serviceRunning: local.serviceRunning,
    hasCutout: false,
    cutout: { x: -1, y: -1, w: 0, h: 0 },
    config: { ...local.config },
    itemCount: local.items.length,
    battery: navigator.getBattery ? 0 : 0,
  };
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** uniform async API for both platforms */
export const bridge = {
  async status() {
    if (!isAndroid) return localStatus();
    try {
      return await Native.status();
    } catch (e) {
      console.warn("status failed", e);
      return { ...localStatus(), platform: "android", error: String(e?.message || e) };
    }
  },

  async updateConfig(patch) {
    if (!isAndroid) {
      local.config = { ...local.config, ...patch };
      saveLocal(local);
      return { config: local.config };
    }
    return Native.updateConfig({ patch: JSON.stringify(patch) });
  },

  async setFeature(feature, enabled) {
    if (!isAndroid) {
      local.config[feature] = enabled;
      local.serviceRunning = local.config.juice || local.config.aura || local.config.shelf;
      saveLocal(local);
      return { ok: true };
    }
    return Native.setFeature({ feature, enabled });
  },

  async startService() {
    if (!isAndroid) {
      local.serviceRunning = true;
      saveLocal(local);
      return { ok: true };
    }
    return Native.startService();
  },

  async stopService() {
    if (!isAndroid) {
      local.serviceRunning = false;
      saveLocal(local);
      return { ok: true };
    }
    return Native.stopService();
  },

  async requestOverlay() {
    if (!isAndroid) {
      local.permissions.overlay = true;
      saveLocal(local);
      return { granted: true };
    }
    return Native.requestOverlay();
  },

  async requestNotifications() {
    if (!isAndroid) {
      local.permissions.notifications = true;
      saveLocal(local);
      return { granted: true };
    }
    return Native.requestNotifications();
  },

  async requestBatteryOpt() {
    if (!isAndroid) {
      local.permissions.batteryOpt = true;
      saveLocal(local);
      return { granted: true };
    }
    return Native.requestBatteryOpt();
  },

  async preview(theme) {
    if (!isAndroid) {
      return { ok: false, reason: "web" };
    }
    return Native.preview({ theme });
  },

  async openShelf() {
    if (!isAndroid) return { ok: false, reason: "web" };
    return Native.openShelf().catch(() => ({ ok: false }));
  },

  async restartService() {
    if (!isAndroid) return { ok: true };
    return Native.restartService().catch(() => ({ ok: false }));
  },

  async notifyServiceUpdate() {
    if (!isAndroid) return { ok: true };
    return Native.notifyServiceUpdate().catch(() => ({ ok: false }));
  },

  async listItems() {
    if (!isAndroid) {
      return { items: [...local.items].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt) };
    }
    return Native.listItems();
  },

  async addItem(item) {
    if (!isAndroid) {
      const it = {
        id: uid(),
        type: item.type || "text",
        text: item.text || "",
        url: item.url || "",
        image: item.image || "",
        pinned: false,
        createdAt: Date.now(),
      };
      local.items.unshift(it);
      saveLocal(local);
      return { item: it };
    }
    return Native.addItem({
      type: item.type || "text",
      text: item.text || "",
      url: item.url || "",
    });
  },

  async deleteItem(id) {
    if (!isAndroid) {
      local.items = local.items.filter((i) => i.id !== id);
      saveLocal(local);
      return { ok: true };
    }
    return Native.deleteItem({ id });
  },

  async setPinned(id, pinned) {
    if (!isAndroid) {
      const it = local.items.find((i) => i.id === id);
      if (it) it.pinned = pinned;
      saveLocal(local);
      return { ok: true };
    }
    return Native.setPinned({ id, pinned });
  },

  async copyText(text) {
    if (!isAndroid) {
      await navigator.clipboard?.writeText(text).catch(() => {});
      return { ok: true };
    }
    return Native.copyText({ text });
  },

  async shareItem(id) {
    if (!isAndroid) return { ok: false };
    return Native.shareItem({ id });
  },

  async readClipboard() {
    if (!isAndroid) {
      const t = await navigator.clipboard?.readText().catch(() => "");
      return { text: t || "" };
    }
    return Native.readClipboard();
  },

  async haptic(kind = "tap") {
    if (!isAndroid) return { ok: true };
    try {
      return await Native.haptic({ kind });
    } catch {
      return { ok: false };
    }
  },

  async refreshCutout() {
    if (!isAndroid) return { hasCutout: false, cutout: { x: -1, y: -1, w: 0, h: 0 } };
    return Native.getCutout();
  },

  async saveCalibration(calib) {
    if (!isAndroid) {
      local.config = { ...local.config, ...calib };
      saveLocal(local);
      return { ok: true };
    }
    return Native.saveCalibration({ patch: JSON.stringify(calib) });
  },

  async battery() {
    if (!isAndroid) {
      let b = null;
      try {
        b = navigator.getBattery ? await navigator.getBattery() : null;
      } catch {
        b = null;
      }
      return { level: b ? Math.round(b.level * 100) : 72, charging: b ? !!b.charging : true };
    }
    return Native.battery();
  },
};

export { Native };
