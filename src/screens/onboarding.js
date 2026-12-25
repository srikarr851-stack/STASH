/* ============================================
   Onboarding Screen
   ============================================ */

export class OnboardingScreen {
  constructor(app) {
    this.app = app;
    this.step = 0;
    this.permissions = {
      alertWindow: false,
      notifications: false,
      foregroundService: false,
    };
  }

  render() {
    const screen = document.createElement('div');
    screen.className = 'screen';
    
    screen.innerHTML = `
      <div class="screen-content" style="display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:2rem;">
        <div class="onboarding-logo animate-slide-up" style="margin-bottom:2rem;">
          <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="56" stroke="#C6FF3D" stroke-width="3" fill="#18181C"/>
            <circle cx="60" cy="60" r="38" stroke="#FF3D9A" stroke-width="2" fill="none" stroke-dasharray="8 4"/>
            <circle cx="60" cy="60" r="20" fill="#C6FF3D" opacity="0.9"/>
            <text x="60" y="67" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="18" fill="#0E0E10">S</text>
            <circle cx="85" cy="25" r="5" fill="#3DF5FF"/>
            <circle cx="35" cy="95" r="3" fill="#FF3D9A"/>
            <circle cx="95" cy="85" r="4" fill="#C6FF3D" opacity="0.6"/>
          </svg>
        </div>
        
        <h1 class="animate-slide-up" style="margin-bottom:0.5rem;">
          <span style="color:var(--accent-lime);">Stash</span>
        </h1>
        
        <p class="text-muted animate-slide-up" style="margin-bottom:2rem;max-width:280px;">
          Your phone, but way better. Three power features, zero bloat.
        </p>
        
        <div class="onboarding-features animate-slide-up" style="display:flex;flex-direction:column;gap:1rem;width:100%;max-width:320px;margin-bottom:2rem;">
          <div class="feature-row" style="display:flex;align-items:center;gap:1rem;padding:0.75rem 1rem;background:var(--bg-panel);border:1px solid var(--border-hairline);border-radius:var(--radius-md);">
            <div style="width:40px;height:40px;background:rgba(198,255,61,0.15);border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <span style="font-size:1.25rem;">⚡</span>
            </div>
            <div style="text-align:left;">
              <div style="font-weight:600;font-size:0.875rem;">Juice Drop</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">Charging animations that slap</div>
            </div>
          </div>
          
          <div class="feature-row" style="display:flex;align-items:center;gap:1rem;padding:0.75rem 1rem;background:var(--bg-panel);border:1px solid var(--border-hairline);border-radius:var(--radius-md);">
            <div style="width:40px;height:40px;background:rgba(61,245,255,0.15);border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <span style="font-size:1.25rem;">💫</span>
            </div>
            <div style="text-align:left;">
              <div style="font-weight:600;font-size:0.875rem;">Aura Ring</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">Battery glow around your camera</div>
            </div>
          </div>
          
          <div class="feature-row" style="display:flex;align-items:center;gap:1rem;padding:0.75rem 1rem;background:var(--bg-panel);border:1px solid var(--border-hairline);border-radius:var(--radius-md);">
            <div style="width:40px;height:40px;background:rgba(255,61,154,0.15);border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <span style="font-size:1.25rem;">📋</span>
            </div>
            <div style="text-align:left;">
              <div style="font-weight:600;font-size:0.875rem;">Stash</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">Edge shelf for stuff you need</div>
            </div>
          </div>
        </div>
        
        <div id="permission-status" class="animate-slide-up" style="margin-bottom:1.5rem;">
          <div class="badge badge-cyan">Checking permissions...</div>
        </div>
        
        <button class="btn btn-primary btn-block animate-slide-up" id="btn-get-started" style="max-width:320px;">
          Let's Go →
        </button>
        
        <p class="text-muted text-sm animate-slide-up" style="margin-top:1rem;font-size:0.7rem;">
          No ads. No analytics. Your data stays on your phone.
        </p>
      </div>
    `;

    this.checkPermissions(screen);
    this.bindEvents(screen);
    return screen;
  }

  async checkPermissions(screen) {
    const statusEl = screen.querySelector('#permission-status');
    try {
      const status = await this.app.nativeBridge.getPermissionStatus();
      this.permissions = status;
      
      const allGranted = status.alertWindow && status.notifications;
      if (allGranted) {
        statusEl.innerHTML = `
          <div class="badge badge-lime">✓ All permissions ready</div>
        `;
      } else {
        const missing = [];
        if (!status.alertWindow) missing.push('Overlay');
        if (!status.notifications) missing.push('Notifications');
        statusEl.innerHTML = `
          <div class="badge badge-pink">Needs: ${missing.join(', ')}</div>
        `;
      }
    } catch (e) {
      statusEl.innerHTML = `<div class="badge badge-cyan">Will request permissions on setup</div>`;
    }
  }

  bindEvents(screen) {
    const btn = screen.querySelector('#btn-get-started');
    btn.addEventListener('click', async () => {
      btn.style.transform = 'scale(0.95)';
      setTimeout(() => {
        this.app.completeOnboarding();
      }, 150);
    });

    // Stagger animation for feature rows
    const rows = screen.querySelectorAll('.feature-row');
    rows.forEach((row, i) => {
      row.style.animationDelay = `${0.1 + i * 0.1}s`;
      row.style.animation = `slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${0.1 + i * 0.1}s both`;
    });
  }
}
