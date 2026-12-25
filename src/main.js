/* ============================================
   STASH - Main Application Entry
   ============================================ */

import { NativeBridge } from './native-bridge.js';
import { OnboardingScreen } from './screens/onboarding.js';
import { HomeScreen } from './screens/home.js';
import { ThemeStudioScreen } from './screens/theme-studio.js';
import { StashLibraryScreen } from './screens/stash-library.js';
import { SettingsScreen } from './screens/settings.js';

class StashApp {
  constructor() {
    this.currentScreen = null;
    this.nativeBridge = new NativeBridge();
    this.prefs = {
      onboarded: false,
      juiceDropEnabled: false,
      auraRingEnabled: false,
      stashEnabled: false,
      juiceDropTheme: 'neon-liquid',
      auraRingX: 0,
      auraRingY: 0,
      auraRingSize: 60,
      auraRingThickness: 4,
      edgeHandleSide: 'right',
      edgeHandleHeight: 50,
      hapticsEnabled: true,
      hapticIntensity: 80,
      effectIntensity: 100,
      reducedMotion: false,
    };
    this.stashItems = [];
  }

  async init() {
    await this.loadPrefs();
    await this.loadStashItems();
    
    if (!this.prefs.onboarded) {
      this.navigate('onboarding');
    } else {
      this.navigate('home');
    }
  }

  async loadPrefs() {
    try {
      const saved = await this.nativeBridge.getPreferences();
      if (saved) {
        Object.assign(this.prefs, saved);
      }
    } catch (e) {
      console.log('Using default preferences');
    }
  }

  async savePrefs() {
    try {
      await this.nativeBridge.savePreferences(this.prefs);
    } catch (e) {
      console.log('Failed to save preferences:', e);
    }
  }

  async loadStashItems() {
    try {
      const items = await this.nativeBridge.getStashItems();
      if (items && Array.isArray(items)) {
        this.stashItems = items;
      }
    } catch (e) {
      console.log('Using default stash items');
    }
  }

  async saveStashItems() {
    try {
      await this.nativeBridge.saveStashItems(this.stashItems);
    } catch (e) {
      console.log('Failed to save stash items:', e);
    }
  }

  navigate(screenName) {
    const app = document.getElementById('app');
    app.innerHTML = '';

    switch (screenName) {
      case 'onboarding':
        this.currentScreen = new OnboardingScreen(this);
        break;
      case 'home':
        this.currentScreen = new HomeScreen(this);
        break;
      case 'theme-studio':
        this.currentScreen = new ThemeStudioScreen(this);
        break;
      case 'stash-library':
        this.currentScreen = new StashLibraryScreen(this);
        break;
      case 'settings':
        this.currentScreen = new SettingsScreen(this);
        break;
      default:
        this.currentScreen = new HomeScreen(this);
    }

    const element = this.currentScreen.render();
    app.appendChild(element);
  }

  async completeOnboarding() {
    this.prefs.onboarded = true;
    await this.savePrefs();
    this.navigate('home');
  }
}

// Initialize app
const app = new StashApp();
app.init();
window.stashApp = app;
