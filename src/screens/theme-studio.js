/* ============================================
   Theme Studio Screen - Charging Animation Previews
   ============================================ */

export class ThemeStudioScreen {
  constructor(app) {
    this.app = app;
    this.selectedTheme = app.prefs.juiceDropTheme;
  }

  render() {
    const screen = document.createElement('div');
    screen.className = 'screen';
    
    screen.innerHTML = `
      <div class="screen-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <button class="btn btn-secondary" id="btn-back" style="padding:0.5rem 0.75rem;border-radius:var(--radius-full);">←</button>
          <div>
            <h2 style="font-size:1.25rem;">Theme Studio</h2>
            <p class="text-muted text-sm">Pick your charging vibe</p>
          </div>
        </div>
      </div>
      
      <div class="screen-content">
        <!-- Preview Area -->
        <div id="preview-area" class="panel mb-lg" style="aspect-ratio:9/16;max-height:400px;background:#0a0a0c;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;">
          <div id="preview-canvas" style="width:100%;height:100%;position:relative;"></div>
        </div>
        
        <!-- Theme Selection -->
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <!-- Neon Liquid -->
          <div class="card theme-card ${this.selectedTheme === 'neon-liquid' ? 'selected' : ''}" data-theme="neon-liquid" style="cursor:pointer;border:2px solid ${this.selectedTheme === 'neon-liquid' ? 'var(--accent-lime)' : 'var(--border-hairline)'};">
            <div style="display:flex;align-items:center;gap:1rem;">
              <div style="width:60px;height:60px;background:linear-gradient(135deg, #C6FF3D, #3DF5FF);border-radius:var(--radius-sm);flex-shrink:0;position:relative;overflow:hidden;">
                <div style="position:absolute;bottom:0;left:0;right:0;height:60%;background:rgba(0,0,0,0.3);animation:breathe 2s ease-in-out infinite;border-radius:50% 50% 0 0;"></div>
              </div>
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <h3 style="font-size:1rem;">Neon Liquid</h3>
                  <span class="badge badge-lime" style="font-size:0.6rem;">DEFAULT</span>
                </div>
                <p class="text-muted text-sm" style="font-size:0.8rem;">Wavy fill that sloshes with phone tilt</p>
              </div>
              <button class="btn btn-secondary btn-preview" data-theme="neon-liquid" style="padding:0.4rem 0.8rem;font-size:0.8rem;">Preview</button>
            </div>
          </div>
          
          <!-- Orbit Ring -->
          <div class="card theme-card ${this.selectedTheme === 'orbit-ring' ? 'selected' : ''}" data-theme="orbit-ring" style="cursor:pointer;border:2px solid ${this.selectedTheme === 'orbit-ring' ? 'var(--accent-cyan)' : 'var(--border-hairline)'};">
            <div style="display:flex;align-items:center;gap:1rem;">
              <div style="width:60px;height:60px;background:#18181C;border-radius:var(--radius-sm);flex-shrink:0;position:relative;display:flex;align-items:center;justify-content:center;">
                <div style="width:40px;height:40px;border:2px solid var(--accent-cyan);border-radius:50%;position:relative;">
                  <div style="position:absolute;top:-4px;left:50%;width:8px;height:8px;background:var(--accent-cyan);border-radius:50%;transform:translateX(-50%);box-shadow:0 0 10px var(--accent-cyan);"></div>
                </div>
                <div class="mono" style="position:absolute;font-size:0.7rem;color:var(--accent-cyan);">75%</div>
              </div>
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <h3 style="font-size:1rem;">Orbit Ring</h3>
                  <span class="badge badge-cyan" style="font-size:0.6rem;">MINIMAL</span>
                </div>
                <p class="text-muted text-sm" style="font-size:0.8rem;">Glowing particles circling your battery %</p>
              </div>
              <button class="btn btn-secondary btn-preview" data-theme="orbit-ring" style="padding:0.4rem 0.8rem;font-size:0.8rem;">Preview</button>
            </div>
          </div>
          
          <!-- Pixel Pet -->
          <div class="card theme-card ${this.selectedTheme === 'pixel-pet' ? 'selected' : ''}" data-theme="pixel-pet" style="cursor:pointer;border:2px solid ${this.selectedTheme === 'pixel-pet' ? 'var(--accent-pink)' : 'var(--border-hairline)'};">
            <div style="display:flex;align-items:center;gap:1rem;">
              <div style="width:60px;height:60px;background:#18181C;border-radius:var(--radius-sm);flex-shrink:0;position:relative;display:flex;align-items:center;justify-content:center;">
                <div style="font-size:2rem;animation:breathe 2s ease-in-out infinite;">🐾</div>
              </div>
              <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                  <h3 style="font-size:1rem;">Pixel Pet</h3>
                  <span class="badge badge-pink" style="font-size:0.6rem;">FUN</span>
                </div>
                <p class="text-muted text-sm" style="font-size:0.8rem;">Your pixel buddy that eats energy & celebrates at 100%</p>
              </div>
              <button class="btn btn-secondary btn-preview" data-theme="pixel-pet" style="padding:0.4rem 0.8rem;font-size:0.8rem;">Preview</button>
            </div>
          </div>
        </div>
      </div>
      
      <div class="screen-footer">
        <button class="btn btn-primary btn-block" id="btn-save-theme">Save Theme</button>
      </div>
    `;

    this.bindEvents(screen);
    this.showPreview(screen, this.selectedTheme);
    return screen;
  }

  bindEvents(screen) {
    // Back button
    screen.querySelector('#btn-back').addEventListener('click', () => {
      this.app.navigate('home');
    });

    // Theme cards
    const themeCards = screen.querySelectorAll('.theme-card');
    themeCards.forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-preview')) return;
        
        const theme = card.dataset.theme;
        this.selectedTheme = theme;
        
        // Update selection
        themeCards.forEach(c => {
          c.classList.remove('selected');
          c.style.border = '2px solid var(--border-hairline)';
        });
        card.classList.add('selected');
        card.style.border = `2px solid var(--accent-${theme === 'neon-liquid' ? 'lime' : theme === 'orbit-ring' ? 'cyan' : 'pink'})`;
        
        this.showPreview(screen, theme);
      });
    });

    // Preview buttons
    const previewBtns = screen.querySelectorAll('.btn-preview');
    previewBtns.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const theme = btn.dataset.theme;
        await this.app.nativeBridge.previewChargingAnimation(theme);
      });
    });

    // Save button
    screen.querySelector('#btn-save-theme').addEventListener('click', async () => {
      this.app.prefs.juiceDropTheme = this.selectedTheme;
      await this.app.savePrefs();
      
      const btn = screen.querySelector('#btn-save-theme');
      btn.textContent = '✓ Saved!';
      btn.style.background = 'var(--accent-lime)';
      
      setTimeout(() => {
        this.app.navigate('home');
      }, 800);
    });
  }

  showPreview(screen, theme) {
    const canvas = screen.querySelector('#preview-canvas');
    canvas.innerHTML = '';

    switch (theme) {
      case 'neon-liquid':
        this.renderNeonLiquid(canvas);
        break;
      case 'orbit-ring':
        this.renderOrbitRing(canvas);
        break;
      case 'pixel-pet':
        this.renderPixelPet(canvas);
        break;
    }
  }

  renderNeonLiquid(canvas) {
    canvas.innerHTML = `
      <div style="width:100%;height:100%;position:relative;overflow:hidden;">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, #0a0a0c 0%, #1a1a1f 100%);"></div>
        <div id="liquid-wave" style="position:absolute;bottom:0;left:0;right:0;height:60%;background:linear-gradient(180deg, rgba(198,255,61,0.8), rgba(61,245,255,0.6));border-radius:50% 50% 0 0;animation:breathe 3s ease-in-out infinite;"></div>
        <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;">
          <div class="mono" style="font-size:3rem;font-weight:700;color:white;text-shadow:0 0 20px rgba(198,255,61,0.8);">⚡</div>
          <div class="mono" style="font-size:1.5rem;color:white;margin-top:0.5rem;">75%</div>
        </div>
      </div>
    `;
  }

  renderOrbitRing(canvas) {
    canvas.innerHTML = `
      <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative;">
        <div style="position:relative;width:200px;height:200px;">
          <div style="position:absolute;inset:0;border:3px solid var(--accent-cyan);border-radius:50%;opacity:0.3;"></div>
          <div style="position:absolute;inset:0;animation:spin 4s linear infinite;">
            <div style="position:absolute;top:0;left:50%;width:12px;height:12px;background:var(--accent-cyan);border-radius:50%;transform:translateX(-50%);box-shadow:0 0 20px var(--accent-cyan);"></div>
          </div>
          <div style="position:absolute;inset:0;animation:spin 3s linear infinite reverse;">
            <div style="position:absolute;bottom:0;left:50%;width:8px;height:8px;background:var(--accent-lime);border-radius:50%;transform:translateX(-50%);box-shadow:0 0 15px var(--accent-lime);"></div>
          </div>
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
            <div style="text-align:center;">
              <div class="mono" style="font-size:2.5rem;font-weight:700;color:var(--accent-cyan);text-shadow:0 0 20px rgba(61,245,255,0.6);">75%</div>
              <div class="text-sm" style="color:var(--text-secondary);margin-top:0.25rem;">Charging</div>
            </div>
          </div>
        </div>
      </div>
      <style>
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      </style>
    `;
  }

  renderPixelPet(canvas) {
    canvas.innerHTML = `
      <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative;">
        <div style="text-align:center;">
          <div style="font-size:5rem;animation:bounce 1s ease-in-out infinite;">🐾</div>
          <div style="margin-top:1rem;padding:0.5rem 1rem;background:var(--bg-panel);border:1px solid var(--border-hairline);border-radius:var(--radius-full);display:inline-block;">
            <div class="mono text-sm" style="color:var(--accent-pink);">Nom nom... ⚡</div>
          </div>
          <div class="mono" style="margin-top:1rem;font-size:2rem;color:var(--accent-pink);text-shadow:0 0 15px rgba(255,61,154,0.6);">75%</div>
        </div>
      </div>
      <style>
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-20px); }
        }
      </style>
    `;
  }
}
