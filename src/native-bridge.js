/* ============================================
   Native Bridge - Capacitor Plugin Communication
   ============================================ */

export class NativeBridge {
  constructor() {
    this.isNative = typeof window.Capacitor !== 'undefined' && window.Capacitor.isNativePlatform();
  }

  async callNative(method, args = {}) {
    if (!this.isNative) {
      console.log(`[NativeBridge] ${method}`, args);
      return this.mockResponse(method, args);
    }
    
    try {
      const result = await window.Capacitor.Plugins.StashPlugin[method](args);
      return result;
    } catch (e) {
      console.error(`[NativeBridge] ${method} failed:`, e);
      return this.mockResponse(method, args);
    }
  }

  mockResponse(method, args) {
    switch (method) {
      case 'getPreferences':
        return JSON.parse(localStorage.getItem('stash_prefs') || 'null');
      case 'savePreferences':
        localStorage.setItem('stash_prefs', JSON.stringify(args));
        return { success: true };
      case 'getStashItems':
        return JSON.parse(localStorage.getItem('stash_items') || '[]');
      case 'saveStashItems':
        localStorage.setItem('stash_items', JSON.stringify(args.items || args));
        return { success: true };
      case 'startService':
        return { success: true };
      case 'stopService':
        return { success: true };
      case 'getPermissionStatus':
        return {
          alertWindow: true,
          notifications: true,
          foregroundService: true,
        };
      case 'requestPermission':
        return { granted: true };
      case 'getBatteryLevel':
        return { level: 75, isCharging: false };
      case 'previewChargingAnimation':
        return { success: true };
      case 'addStashItem':
        return { success: true, id: Date.now().toString() };
      case 'removeStashItem':
        return { success: true };
      case 'copyToClipboard':
        return { success: true };
      default:
        return { success: true };
    }
  }

  async getPreferences() {
    return this.callNative('getPreferences');
  }

  async savePreferences(prefs) {
    return this.callNative('savePreferences', prefs);
  }

  async getStashItems() {
    return this.callNative('getStashItems');
  }

  async saveStashItems(items) {
    return this.callNative('saveStashItems', { items });
  }

  async startService() {
    return this.callNative('startService');
  }

  async stopService() {
    return this.callNative('stopService');
  }

  async getPermissionStatus() {
    return this.callNative('getPermissionStatus');
  }

  async requestPermission(permission) {
    return this.callNative('requestPermission', { permission });
  }

  async getBatteryLevel() {
    return this.callNative('getBatteryLevel');
  }

  async previewChargingAnimation(theme) {
    return this.callNative('previewChargingAnimation', { theme });
  }

  async addStashItem(item) {
    return this.callNative('addStashItem', item);
  }

  async removeStashItem(id) {
    return this.callNative('removeStashItem', { id });
  }

  async copyToClipboard(text) {
    return this.callNative('copyToClipboard', { text });
  }

  async vibrate(type = 'tap') {
    return this.callNative('vibrate', { type });
  }
}
