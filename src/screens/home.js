/* ============================================
   Home Screen - Feature Dashboard
   ============================================ */

export class HomeScreen {
  constructor(app) {
    this.app = app;
    this.batteryLevel = 75;
    this.isCharging = false;
  }

  render() {
    const screen = document.createElement('div');
    screen.className = 'screen';
    
    screen.innerHTML = `
      <div class="screen-header">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <h2 style="display:flex;align-items:center;gap:0.5rem;">
              <svg width="28" height="28" viewBox="0 0 120 120" fill="none" style="display:inline-block;">
                <circle cx="60" cy="60" r="56" stroke="#C6FF3D" stroke-width="4" fill="#18181C"/>
                <circle cx="60" cy="60" r="20" fill="#C6FF3D"/>
                <text x="60" y="67" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="18" fill="#0E0E10">S</text>
              </svg>
              <span style="color:var(--accent-lime);">Stash</span>
            </h2>
            <p class="text-muted text-sm" style="margin-top:0.25rem;">Your phone, enhanced</p>
          </div>
          <button class="btn btn-secondary" id="btn-settings" style="padding:0.5rem;border-radius:var(--radius-full);">
            ⚙️
          </button>
        </div>
      </div>
      
      <div class="screen-content">
        <!-- Battery Status -->
        <div class="panel mb-lg animate-slide-up" id="battery-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div class="text-muted text-sm mb-sm">Battery</div>
              <div class="mono" style="font-size:2rem;font-weight:600;" id="battery-display">
                <span id="battery-level">${this.batteryLevel}</span><span style="font-size:1rem;color:var(--text-secondary);">%</span>
              </div>
            </div>
            <div id="battery-icon" style="width:48px;height:48px;position:relative;">
              <svg width="48" height="48" viewBox="0 0 48 48">
                <rect x="6" y="12" width="30" height="24" rx="4" stroke="var(--accent-lime)" stroke-width="2" fill="none"/>
                <rect x="36" y="18" width="6" height="12" rx="2" fill="var(--accent-lime)"/>
                <rect x="10" y="16" width="${(this.batteryLevel / 100) * 22}" height="16" rx="2" fill="var(--accent-lime)"/>
              </svg>
            </div>
          </div>
          <div id="charging-status" class="text-sm text-muted" style="margin-top:0.5rem;">Not charging</div>
        </div>
        
        <!-- Feature Cards -->
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <!-- Juice Drop -->
          <div class="card animate-slide-up" style="animation-delay:0.1s;border-left:3px solid var(--accent-lime);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <span style="font-size:1.25rem;">⚡</span>
                  <h3 style="font-size:1rem;">Juice Drop</h3>
                  <span class="badge badge-lime" style="font-size:0.6rem;">CHARGING</span>
                </div>
                <p class="text-muted text-sm" style="margin-bottom:0.75rem;">
                  Drip some personality into charging
                </p>
                <button class="btn btn-secondary" id="btn-theme-studio" style="padding:0.4rem 0.8rem;font-size:0.8rem;">
                  🎨 Theme Studio
                </button>
              </div>
              <div class="toggle ${this.app.prefs.juiceDropEnabled ? 'active' : ''}" data-feature="juiceDrop">
                <div class="toggle-thumb"></div>
              </div>
            </div>
          </div>
          
          <!-- Aura Ring -->
          <div class="card animate-slide-up" style="animation-delay:0.2s;border-left:3px solid var(--accent-cyan);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <span style="font-size:1.25rem;">💫</span>
                  <h3 style="font-size:1rem;">Aura Ring</h3>
                  <span class="badge badge-cyan" style="font-size:0.6rem;">OVERLAY</span>
                </div>
                <p class="text-muted text-sm" style="margin-bottom:0.75rem;">
                  Battery level around your camera cutout
                </p>
                <button class="btn btn-secondary" id="btn-calibrate" style="padding:0.4rem 0.8rem;font-size:0.8rem;">
                  🎯 Calibrate
                </button>
              </div>
              <div class="toggle ${this.app.prefs.auraRingEnabled ? 'active' : ''}" data-feature="auraRing">
                <div class="toggle-thumb"></div>
              </div>
            </div>
          </div>
          
          <!-- Stash -->
          <div class="card animate-slide-up" style="animation-delay:0.3s;border-left:3px solid var(--accent-pink);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <span style="font-size:1.25rem;">📋</span>
                  <h3 style="font-size:1rem;">Stash</h3>
                  <span class="badge badge-pink" style="font-size:0.6rem;">SHELF</span>
                </div>
                <p class="text-muted text-sm" style="margin-bottom:0.75rem;">
                  Swipe from edge to access your stash
                </p>
                <button class="btn btn-secondary" id="btn-library" style="padding:0.4rem 0.8rem;font-size:0.8rem;">
                  📚 Library (${this.app.stashItems.length})
                </button>
              </div>
              <div class="toggle ${this.app.prefs.stashEnabled ? 'active' : ''}" data-feature="stash">
                <div class="toggle-thumb"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Quick Tip -->
        <div class="panel mt-lg animate-slide-up" style="animation-delay:0.4s;background:linear-gradient(135deg, rgba(198,255,61,0.05), rgba(61,245,255,0.05));">
          <div style="display:flex;align-items:flex-start;gap:0.75rem;">
            <span style="font-size:1.5rem;">💡</span>
            <div>
              <h4 style="font-size:0.875rem;margin-bottom:0.25rem;">Quick Tip</h4>
              <p class="text-muted text-sm" style="font-size:0.8rem;">
                Enable features above, then plug in your charger to see the magic. Each feature works independently!
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(screen);
    this.updateBatteryStatus(screen);
    return screen;
  }

  bindEvents(screen) {
    // Settings button
    screen.querySelector('#btn-settings').addEventListener('click', () => {
      this.app.navigate('settings');
    });

    // Theme studio button
    screen.querySelector('#btn-theme-studio').addEventListener('click', () => {
      this.app.navigate('theme-studio');
    });

    // Library button
    screen.querySelector('#btn-library').addEventListener('click', () => {
      this.app.navigate('stash-library');
    });

    // Calibrate button
    screen.querySelector('#btn-calibrate').addEventListener('click', () => {
      this.showCalibrationPanel(screen);
    });

    // Toggle switches
    const toggles = screen.querySelectorAll('.toggle');
    toggles.forEach(toggle => {
      toggle.addEventListener('click', async () => {
        const feature = toggle.dataset.feature;
        const isActive = toggle.classList.contains('active');
        
        if (isActive) {
          toggle.classList.remove('active');
          this.app.prefs[`${feature}Enabled`] = false;
        } else {
          toggle.classList.add('active');
          this.app.prefs[`${feature}Enabled`] = true;
        }
        
        await this.app.savePrefs();
        await this.updateServiceState();
        
        if (this.app.prefs.hapticsEnabled) {
          this.app.nativeBridge.vibrate('tap');
        }
      });
    });
  }

  async updateServiceState() {
    const anyEnabled = this.app.prefs.juiceDropEnabled || this.app.prefs.auraRingEnabled || this.app.prefs.stashEnabled;
    if (anyEnabled) {
      await this.app.nativeBridge.startService();
    } else {
      await this.app.nativeBridge.stopService();
    }
  }

  async updateBatteryStatus(screen) {
    try {
      const battery = await this.app.nativeBridge.getBatteryLevel();
      this.batteryLevel = battery.level;
      this.isCharging = battery.isCharging;
      
      const levelEl = screen.querySelector('#battery-level');
      const statusEl = screen.querySelector('#charging-status');
      const iconEl = screen.querySelector('#battery-icon');
      
      if (levelEl) levelEl.textContent = battery.level;
      if (statusEl) {
        statusEl.textContent = battery.isCharging ? '⚡ Charging...' : 'Not charging';
        statusEl.style.color = battery.isCharging ? 'var(--accent-lime)' : 'var(--text-secondary)';
      }
    } catch (e) {
      // Use defaults
    }
  }

  showCalibrationPanel(screen) {
    const content = screen.querySelector('.screen-content');
    const existingCal = screen.querySelector('#calibration-panel');
    if (existingCal) {
      existingCal.remove();
      return;
    }

    const panel = document.createElement('div');
    panel.id = 'calibration-panel';
    panel.className = 'panel mt-md animate-slide-up';
    panel.innerHTML = `
      <h4 style="margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
        🎯 Aura Ring Calibration
      </h4>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        <div>
          <label class="text-sm text-muted" style="display:block;margin-bottom:0.25rem;">X Offset: <span id="cal-x-val">${this.app.prefs.auraRingX}</span>px</label>
          <input type="range" class="slider" id="cal-x" min="-100" max="100" value="${this.app.prefs.auraRingX}">
        </div>
        <div>
          <label class="text-sm text-muted" style="display:block;margin-bottom:0.25rem;">Y Offset: <span id="cal-y-val">${this.app.prefs.auraRingY}</span>px</label>
          <input type="range" class="slider" id="cal-y" min="-100" max="100" value="${this.app.prefs.auraRingY}">
        </div>
        <div>
          <label class="text-sm text-muted" style="display:block;margin-bottom:0.25rem;">Size: <span id="cal-size-val">${this.app.prefs.auraRingSize}</span>px</label>
          <input type="range" class="slider" id="cal-size" min="30" max="120" value="${this.app.prefs.auraRingSize}">
        </div>
        <div>
          <label class="text-sm text-muted" style="display:block;margin-bottom:0.25rem;">Thickness: <span id="cal-thick-val">${this.app.prefs.auraRingThickness}</span>px</label>
          <input type="range" class="slider" id="cal-thick" min="2" max="10" value="${this.app.prefs.auraRingThickness}">
        </div>
        <button class="btn btn-primary" id="btn-save-cal" style="margin-top:0.5rem;">Save Calibration</button>
      </div>
    `;
    content.appendChild(panel);

    // Bind slider events
    ['x', 'y', 'size', 'thick'].forEach(key => {
      const slider = panel.querySelector(`#cal-${key}`);
      const valEl = panel.querySelector(`#cal-${key}-val`);
      slider.addEventListener('input', () => {
        valEl.textContent = slider.value;
      });
    });

    panel.querySelector('#btn-save-cal').addEventListener('click', async () => {
      this.app.prefs.auraRingX = parseInt(panel.querySelector('#cal-x').value);
      this.app.prefs.auraRingY = parseInt(panel.querySelector('#cal-y').value);
      this.app.prefs.auraRingSize = parseInt(panel.querySelector('#cal-size').value);
      this.app.prefs.auraRingThickness = parseInt(panel.querySelector('#cal-thick').value);
      await this.app.savePrefs();
      panel.remove();
    });
  }
}
