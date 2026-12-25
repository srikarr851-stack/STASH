/* ============================================
   Settings Screen
   ============================================ */

export class SettingsScreen {
  constructor(app) {
    this.app = app;
  }

  render() {
    const screen = document.createElement('div');
    screen.className = 'screen';
    
    screen.innerHTML = `
      <div class="screen-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <button class="btn btn-secondary" id="btn-back" style="padding:0.5rem 0.75rem;border-radius:var(--radius-full);">←</button>
          <div>
            <h2 style="font-size:1.25rem;">Settings</h2>
            <p class="text-muted text-sm">Customize your experience</p>
          </div>
        </div>
      </div>
      
      <div class="screen-content">
        <!-- Haptics Section -->
        <div class="panel mb-lg">
          <h3 style="font-size:1rem;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            📳 Haptics & Feedback
          </h3>
          
          <div style="display:flex;flex-direction:column;gap:1rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-weight:500;">Haptic Feedback</div>
                <div class="text-muted text-sm">Vibration on taps and actions</div>
              </div>
              <div class="toggle ${this.app.prefs.hapticsEnabled ? 'active' : ''}" data-setting="hapticsEnabled">
                <div class="toggle-thumb"></div>
              </div>
            </div>
            
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <div>
                  <div style="font-weight:500;">Intensity</div>
                  <div class="text-muted text-sm">How strong the vibrations feel</div>
                </div>
                <span class="mono text-sm" id="haptic-intensity-val">${this.app.prefs.hapticIntensity}%</span>
              </div>
              <input type="range" class="slider" id="haptic-intensity" min="0" max="100" value="${this.app.prefs.hapticIntensity}">
            </div>
          </div>
        </div>
        
        <!-- Effects Section -->
        <div class="panel mb-lg">
          <h3 style="font-size:1rem;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            ✨ Visual Effects
          </h3>
          
          <div style="display:flex;flex-direction:column;gap:1rem;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <div>
                  <div style="font-weight:500;">Effect Intensity</div>
                  <div class="text-muted text-sm">Brightness of glows and particles</div>
                </div>
                <span class="mono text-sm" id="effect-intensity-val">${this.app.prefs.effectIntensity}%</span>
              </div>
              <input type="range" class="slider" id="effect-intensity" min="0" max="100" value="${this.app.prefs.effectIntensity}">
            </div>
            
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-weight:500;">Reduced Motion</div>
                <div class="text-muted text-sm">Minimize animations</div>
              </div>
              <div class="toggle ${this.app.prefs.reducedMotion ? 'active' : ''}" data-setting="reducedMotion">
                <div class="toggle-thumb"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Edge Handle Section -->
        <div class="panel mb-lg">
          <h3 style="font-size:1rem;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            📋 Stash Edge Handle
          </h3>
          
          <div style="display:flex;flex-direction:column;gap:1rem;">
            <div>
              <div style="font-weight:500;margin-bottom:0.5rem;">Handle Side</div>
              <div style="display:flex;gap:0.5rem;">
                <button class="btn btn-secondary ${this.app.prefs.edgeHandleSide === 'left' ? 'btn-primary' : ''}" data-side="left" style="flex:1;">
                  ← Left
                </button>
                <button class="btn btn-secondary ${this.app.prefs.edgeHandleSide === 'right' ? 'btn-primary' : ''}" data-side="right" style="flex:1;">
                  Right →
                </button>
              </div>
            </div>
            
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <div>
                  <div style="font-weight:500;">Handle Height</div>
                  <div class="text-muted text-sm">Size of the edge trigger</div>
                </div>
                <span class="mono text-sm" id="handle-height-val">${this.app.prefs.edgeHandleHeight}px</span>
              </div>
              <input type="range" class="slider" id="handle-height" min="30" max="100" value="${this.app.prefs.edgeHandleHeight}">
            </div>
          </div>
        </div>
        
        <!-- Permissions Section -->
        <div class="panel mb-lg">
          <h3 style="font-size:1rem;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            🔐 Permissions
          </h3>
          
          <div id="permissions-list" style="display:flex;flex-direction:column;gap:0.75rem;">
            <div class="text-muted text-sm">Loading...</div>
          </div>
        </div>
        
        <!-- About Section -->
        <div class="panel">
          <h3 style="font-size:1rem;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            ℹ️ About
          </h3>
          
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            <div style="display:flex;justify-content:space-between;">
              <span class="text-muted">Version</span>
              <span class="mono text-sm">1.0.0</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span class="text-muted">Build</span>
              <span class="mono text-sm">2024.12</span>
            </div>
            <div style="padding-top:0.75rem;border-top:1px solid var(--border-hairline);margin-top:0.5rem;">
              <p class="text-muted text-sm" style="font-size:0.75rem;line-height:1.6;">
                Stash enhances your phone with charging animations, a battery ring, and an edge shelf. 
                All data stays on your device. No ads, no analytics, no internet access.
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(screen);
    this.loadPermissions(screen);
    return screen;
  }

  bindEvents(screen) {
    // Back button
    screen.querySelector('#btn-back').addEventListener('click', () => {
      this.app.navigate('home');
    });

    // Toggle switches
    const toggles = screen.querySelectorAll('.toggle');
    toggles.forEach(toggle => {
      toggle.addEventListener('click', async () => {
        const setting = toggle.dataset.setting;
        const isActive = toggle.classList.contains('active');
        
        if (isActive) {
          toggle.classList.remove('active');
          this.app.prefs[setting] = false;
        } else {
          toggle.classList.add('active');
          this.app.prefs[setting] = true;
        }
        
        await this.app.savePrefs();
        
        if (this.app.prefs.hapticsEnabled) {
          this.app.nativeBridge.vibrate('tap');
        }
      });
    });

    // Sliders
    const hapticSlider = screen.querySelector('#haptic-intensity');
    const hapticVal = screen.querySelector('#haptic-intensity-val');
    hapticSlider.addEventListener('input', (e) => {
      hapticVal.textContent = `${e.target.value}%`;
    });
    hapticSlider.addEventListener('change', async (e) => {
      this.app.prefs.hapticIntensity = parseInt(e.target.value);
      await this.app.savePrefs();
    });

    const effectSlider = screen.querySelector('#effect-intensity');
    const effectVal = screen.querySelector('#effect-intensity-val');
    effectSlider.addEventListener('input', (e) => {
      effectVal.textContent = `${e.target.value}%`;
    });
    effectSlider.addEventListener('change', async (e) => {
      this.app.prefs.effectIntensity = parseInt(e.target.value);
      await this.app.savePrefs();
    });

    const handleSlider = screen.querySelector('#handle-height');
    const handleVal = screen.querySelector('#handle-height-val');
    handleSlider.addEventListener('input', (e) => {
      handleVal.textContent = `${e.target.value}px`;
    });
    handleSlider.addEventListener('change', async (e) => {
      this.app.prefs.edgeHandleHeight = parseInt(e.target.value);
      await this.app.savePrefs();
    });

    // Handle side buttons
    const sideBtns = screen.querySelectorAll('[data-side]');
    sideBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const side = btn.dataset.side;
        this.app.prefs.edgeHandleSide = side;
        await this.app.savePrefs();
        
        sideBtns.forEach(b => {
          b.classList.remove('btn-primary');
          b.classList.add('btn-secondary');
        });
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
      });
    });
  }

  async loadPermissions(screen) {
    const listEl = screen.querySelector('#permissions-list');
    
    try {
      const status = await this.app.nativeBridge.getPermissionStatus();
      
      listEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Overlay Permission</span>
          <span class="badge ${status.alertWindow ? 'badge-lime' : 'badge-pink'}">
            ${status.alertWindow ? '✓ Granted' : '✗ Required'}
          </span>
        </div>
        
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Notifications</span>
          <span class="badge ${status.notifications ? 'badge-lime' : 'badge-pink'}">
            ${status.notifications ? '✓ Granted' : '✗ Required'}
          </span>
        </div>
        
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Foreground Service</span>
          <span class="badge ${status.foregroundService ? 'badge-lime' : 'badge-pink'}">
            ${status.foregroundService ? '✓ Granted' : '✗ Required'}
          </span>
        </div>
        
        ${!status.alertWindow || !status.notifications ? `
          <button class="btn btn-primary btn-block" id="btn-request-perms" style="margin-top:0.5rem;">
            Grant Permissions
          </button>
        ` : ''}
      `;
      
      const requestBtn = listEl.querySelector('#btn-request-perms');
      if (requestBtn) {
        requestBtn.addEventListener('click', async () => {
          requestBtn.textContent = 'Requesting...';
          requestBtn.disabled = true;
          
          if (!status.alertWindow) {
            await this.app.nativeBridge.requestPermission('alertWindow');
          }
          if (!status.notifications) {
            await this.app.nativeBridge.requestPermission('notifications');
          }
          
          // Reload permissions
          await this.loadPermissions(screen);
        });
      }
    } catch (e) {
      listEl.innerHTML = `
        <div class="text-muted text-sm">
          Unable to check permissions. Run the app on a device to manage permissions.
        </div>
      `;
    }
  }
}
