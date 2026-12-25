(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))s(t);new MutationObserver(t=>{for(const a of t)if(a.type==="childList")for(const n of a.addedNodes)n.tagName==="LINK"&&n.rel==="modulepreload"&&s(n)}).observe(document,{childList:!0,subtree:!0});function i(t){const a={};return t.integrity&&(a.integrity=t.integrity),t.referrerPolicy&&(a.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?a.credentials="include":t.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function s(t){if(t.ep)return;t.ep=!0;const a=i(t);fetch(t.href,a)}})();class u{constructor(){this.isNative=typeof window.Capacitor<"u"&&window.Capacitor.isNativePlatform()}async callNative(e,i={}){if(!this.isNative)return console.log(`[NativeBridge] ${e}`,i),this.mockResponse(e,i);try{return await window.Capacitor.Plugins.StashPlugin[e](i)}catch(s){return console.error(`[NativeBridge] ${e} failed:`,s),this.mockResponse(e,i)}}mockResponse(e,i){switch(e){case"getPreferences":return JSON.parse(localStorage.getItem("stash_prefs")||"null");case"savePreferences":return localStorage.setItem("stash_prefs",JSON.stringify(i)),{success:!0};case"getStashItems":return JSON.parse(localStorage.getItem("stash_items")||"[]");case"saveStashItems":return localStorage.setItem("stash_items",JSON.stringify(i.items||i)),{success:!0};case"startService":return{success:!0};case"stopService":return{success:!0};case"getPermissionStatus":return{alertWindow:!0,notifications:!0,foregroundService:!0};case"requestPermission":return{granted:!0};case"getBatteryLevel":return{level:75,isCharging:!1};case"previewChargingAnimation":return{success:!0};case"addStashItem":return{success:!0,id:Date.now().toString()};case"removeStashItem":return{success:!0};case"copyToClipboard":return{success:!0};default:return{success:!0}}}async getPreferences(){return this.callNative("getPreferences")}async savePreferences(e){return this.callNative("savePreferences",e)}async getStashItems(){return this.callNative("getStashItems")}async saveStashItems(e){return this.callNative("saveStashItems",{items:e})}async startService(){return this.callNative("startService")}async stopService(){return this.callNative("stopService")}async getPermissionStatus(){return this.callNative("getPermissionStatus")}async requestPermission(e){return this.callNative("requestPermission",{permission:e})}async getBatteryLevel(){return this.callNative("getBatteryLevel")}async previewChargingAnimation(e){return this.callNative("previewChargingAnimation",{theme:e})}async addStashItem(e){return this.callNative("addStashItem",e)}async removeStashItem(e){return this.callNative("removeStashItem",{id:e})}async copyToClipboard(e){return this.callNative("copyToClipboard",{text:e})}async vibrate(e="tap"){return this.callNative("vibrate",{type:e})}}class y{constructor(e){this.app=e,this.step=0,this.permissions={alertWindow:!1,notifications:!1,foregroundService:!1}}render(){const e=document.createElement("div");return e.className="screen",e.innerHTML=`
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
    `,this.checkPermissions(e),this.bindEvents(e),e}async checkPermissions(e){const i=e.querySelector("#permission-status");try{const s=await this.app.nativeBridge.getPermissionStatus();if(this.permissions=s,s.alertWindow&&s.notifications)i.innerHTML=`
          <div class="badge badge-lime">✓ All permissions ready</div>
        `;else{const a=[];s.alertWindow||a.push("Overlay"),s.notifications||a.push("Notifications"),i.innerHTML=`
          <div class="badge badge-pink">Needs: ${a.join(", ")}</div>
        `}}catch{i.innerHTML='<div class="badge badge-cyan">Will request permissions on setup</div>'}}bindEvents(e){const i=e.querySelector("#btn-get-started");i.addEventListener("click",async()=>{i.style.transform="scale(0.95)",setTimeout(()=>{this.app.completeOnboarding()},150)}),e.querySelectorAll(".feature-row").forEach((t,a)=>{t.style.animationDelay=`${.1+a*.1}s`,t.style.animation=`slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${.1+a*.1}s both`})}}class v{constructor(e){this.app=e,this.batteryLevel=75,this.isCharging=!1}render(){const e=document.createElement("div");return e.className="screen",e.innerHTML=`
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
                <rect x="10" y="16" width="${this.batteryLevel/100*22}" height="16" rx="2" fill="var(--accent-lime)"/>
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
              <div class="toggle ${this.app.prefs.juiceDropEnabled?"active":""}" data-feature="juiceDrop">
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
              <div class="toggle ${this.app.prefs.auraRingEnabled?"active":""}" data-feature="auraRing">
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
              <div class="toggle ${this.app.prefs.stashEnabled?"active":""}" data-feature="stash">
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
    `,this.bindEvents(e),this.updateBatteryStatus(e),e}bindEvents(e){e.querySelector("#btn-settings").addEventListener("click",()=>{this.app.navigate("settings")}),e.querySelector("#btn-theme-studio").addEventListener("click",()=>{this.app.navigate("theme-studio")}),e.querySelector("#btn-library").addEventListener("click",()=>{this.app.navigate("stash-library")}),e.querySelector("#btn-calibrate").addEventListener("click",()=>{this.showCalibrationPanel(e)}),e.querySelectorAll(".toggle").forEach(s=>{s.addEventListener("click",async()=>{const t=s.dataset.feature;s.classList.contains("active")?(s.classList.remove("active"),this.app.prefs[`${t}Enabled`]=!1):(s.classList.add("active"),this.app.prefs[`${t}Enabled`]=!0),await this.app.savePrefs(),await this.updateServiceState(),this.app.prefs.hapticsEnabled&&this.app.nativeBridge.vibrate("tap")})})}async updateServiceState(){this.app.prefs.juiceDropEnabled||this.app.prefs.auraRingEnabled||this.app.prefs.stashEnabled?await this.app.nativeBridge.startService():await this.app.nativeBridge.stopService()}async updateBatteryStatus(e){try{const i=await this.app.nativeBridge.getBatteryLevel();this.batteryLevel=i.level,this.isCharging=i.isCharging;const s=e.querySelector("#battery-level"),t=e.querySelector("#charging-status"),a=e.querySelector("#battery-icon");s&&(s.textContent=i.level),t&&(t.textContent=i.isCharging?"⚡ Charging...":"Not charging",t.style.color=i.isCharging?"var(--accent-lime)":"var(--text-secondary)")}catch{}}showCalibrationPanel(e){const i=e.querySelector(".screen-content"),s=e.querySelector("#calibration-panel");if(s){s.remove();return}const t=document.createElement("div");t.id="calibration-panel",t.className="panel mt-md animate-slide-up",t.innerHTML=`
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
    `,i.appendChild(t),["x","y","size","thick"].forEach(a=>{const n=t.querySelector(`#cal-${a}`),l=t.querySelector(`#cal-${a}-val`);n.addEventListener("input",()=>{l.textContent=n.value})}),t.querySelector("#btn-save-cal").addEventListener("click",async()=>{this.app.prefs.auraRingX=parseInt(t.querySelector("#cal-x").value),this.app.prefs.auraRingY=parseInt(t.querySelector("#cal-y").value),this.app.prefs.auraRingSize=parseInt(t.querySelector("#cal-size").value),this.app.prefs.auraRingThickness=parseInt(t.querySelector("#cal-thick").value),await this.app.savePrefs(),t.remove()})}}class g{constructor(e){this.app=e,this.selectedTheme=e.prefs.juiceDropTheme}render(){const e=document.createElement("div");return e.className="screen",e.innerHTML=`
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
          <div class="card theme-card ${this.selectedTheme==="neon-liquid"?"selected":""}" data-theme="neon-liquid" style="cursor:pointer;border:2px solid ${this.selectedTheme==="neon-liquid"?"var(--accent-lime)":"var(--border-hairline)"};">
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
          <div class="card theme-card ${this.selectedTheme==="orbit-ring"?"selected":""}" data-theme="orbit-ring" style="cursor:pointer;border:2px solid ${this.selectedTheme==="orbit-ring"?"var(--accent-cyan)":"var(--border-hairline)"};">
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
          <div class="card theme-card ${this.selectedTheme==="pixel-pet"?"selected":""}" data-theme="pixel-pet" style="cursor:pointer;border:2px solid ${this.selectedTheme==="pixel-pet"?"var(--accent-pink)":"var(--border-hairline)"};">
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
    `,this.bindEvents(e),this.showPreview(e,this.selectedTheme),e}bindEvents(e){e.querySelector("#btn-back").addEventListener("click",()=>{this.app.navigate("home")});const i=e.querySelectorAll(".theme-card");i.forEach(t=>{t.addEventListener("click",a=>{if(a.target.classList.contains("btn-preview"))return;const n=t.dataset.theme;this.selectedTheme=n,i.forEach(l=>{l.classList.remove("selected"),l.style.border="2px solid var(--border-hairline)"}),t.classList.add("selected"),t.style.border=`2px solid var(--accent-${n==="neon-liquid"?"lime":n==="orbit-ring"?"cyan":"pink"})`,this.showPreview(e,n)})}),e.querySelectorAll(".btn-preview").forEach(t=>{t.addEventListener("click",async a=>{a.stopPropagation();const n=t.dataset.theme;await this.app.nativeBridge.previewChargingAnimation(n)})}),e.querySelector("#btn-save-theme").addEventListener("click",async()=>{this.app.prefs.juiceDropTheme=this.selectedTheme,await this.app.savePrefs();const t=e.querySelector("#btn-save-theme");t.textContent="✓ Saved!",t.style.background="var(--accent-lime)",setTimeout(()=>{this.app.navigate("home")},800)})}showPreview(e,i){const s=e.querySelector("#preview-canvas");switch(s.innerHTML="",i){case"neon-liquid":this.renderNeonLiquid(s);break;case"orbit-ring":this.renderOrbitRing(s);break;case"pixel-pet":this.renderPixelPet(s);break}}renderNeonLiquid(e){e.innerHTML=`
      <div style="width:100%;height:100%;position:relative;overflow:hidden;">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, #0a0a0c 0%, #1a1a1f 100%);"></div>
        <div id="liquid-wave" style="position:absolute;bottom:0;left:0;right:0;height:60%;background:linear-gradient(180deg, rgba(198,255,61,0.8), rgba(61,245,255,0.6));border-radius:50% 50% 0 0;animation:breathe 3s ease-in-out infinite;"></div>
        <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;">
          <div class="mono" style="font-size:3rem;font-weight:700;color:white;text-shadow:0 0 20px rgba(198,255,61,0.8);">⚡</div>
          <div class="mono" style="font-size:1.5rem;color:white;margin-top:0.5rem;">75%</div>
        </div>
      </div>
    `}renderOrbitRing(e){e.innerHTML=`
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
    `}renderPixelPet(e){e.innerHTML=`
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
    `}}class f{constructor(e){this.app=e,this.searchQuery="",this.filteredItems=[]}render(){const e=document.createElement("div");return e.className="screen",e.innerHTML=`
      <div class="screen-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <button class="btn btn-secondary" id="btn-back" style="padding:0.5rem 0.75rem;border-radius:var(--radius-full);">←</button>
          <div style="flex:1;">
            <h2 style="font-size:1.25rem;">Stash Library</h2>
            <p class="text-muted text-sm">${this.app.stashItems.length} items stashed</p>
          </div>
        </div>
        
        <!-- Search -->
        <div style="margin-top:1rem;">
          <input type="text" class="input" id="search-input" placeholder="Search your stash..." style="padding-left:2.5rem;">
          <span style="position:absolute;left:1rem;top:50%;transform:translateY(-50%);color:var(--text-secondary);">🔍</span>
        </div>
      </div>
      
      <div class="screen-content">
        <div id="stash-list" style="display:flex;flex-direction:column;gap:0.75rem;">
          ${this.renderStashItems()}
        </div>
        
        ${this.app.stashItems.length===0?this.renderEmptyState():""}
      </div>
      
      <div class="screen-footer">
        <div style="display:flex;gap:0.5rem;">
          <button class="btn btn-secondary" id="btn-paste" style="flex:1;">📋 Paste</button>
          <button class="btn btn-primary" id="btn-add" style="flex:1;">+ Add Item</button>
        </div>
      </div>
    `,this.bindEvents(e),e}renderStashItems(){const e=this.searchQuery?this.app.stashItems.filter(i=>i.content.toLowerCase().includes(this.searchQuery.toLowerCase())):this.app.stashItems;return e.length===0?"":e.map((i,s)=>`
      <div class="card stash-item animate-slide-up" data-id="${i.id}" style="animation-delay:${s*.05}s;position:relative;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
              <span style="font-size:0.875rem;">${this.getItemIcon(i.type)}</span>
              <span class="badge" style="font-size:0.6rem;">${i.type.toUpperCase()}</span>
              ${i.pinned?'<span class="badge badge-lime" style="font-size:0.6rem;">📌 PINNED</span>':""}
            </div>
            <p style="font-size:0.9rem;word-break:break-word;margin-bottom:0.5rem;">${this.truncateContent(i.content)}</p>
            <div class="text-muted" style="font-size:0.7rem;">
              ${this.formatDate(i.createdAt)}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.25rem;">
            <button class="btn-icon btn-copy" data-id="${i.id}" title="Copy">📋</button>
            <button class="btn-icon btn-pin ${i.pinned?"active":""}" data-id="${i.id}" title="Pin">${i.pinned?"📌":"📍"}</button>
            <button class="btn-icon btn-delete" data-id="${i.id}" title="Delete">🗑️</button>
          </div>
        </div>
      </div>
      <style>
        .btn-icon {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-base);
          border: 1px solid var(--border-hairline);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.875rem;
        }
        .btn-icon:hover {
          background: var(--border-hairline);
          transform: scale(1.1);
        }
        .btn-icon:active {
          transform: scale(0.9);
        }
        .btn-pin.active {
          background: rgba(198, 255, 61, 0.2);
          border-color: var(--accent-lime);
        }
      </style>
    `).join("")}renderEmptyState(){return`
      <div style="text-align:center;padding:3rem 1rem;">
        <div style="font-size:4rem;margin-bottom:1rem;">📋</div>
        <h3 style="margin-bottom:0.5rem;">Your stash is empty</h3>
        <p class="text-muted text-sm" style="margin-bottom:1.5rem;">
          Save text, links, and images from anywhere using the share sheet or paste button
        </p>
        <button class="btn btn-primary" id="btn-add-first">Add Your First Item</button>
      </div>
    `}getItemIcon(e){switch(e){case"text":return"📝";case"link":return"🔗";case"image":return"🖼️";default:return"📦"}}truncateContent(e){return e.length>100?e.substring(0,100)+"...":e}formatDate(e){const i=new Date(e),t=new Date-i;return t<6e4?"Just now":t<36e5?`${Math.floor(t/6e4)}m ago`:t<864e5?`${Math.floor(t/36e5)}h ago`:i.toLocaleDateString()}bindEvents(e){e.querySelector("#btn-back").addEventListener("click",()=>{this.app.navigate("home")}),e.querySelector("#search-input").addEventListener("input",t=>{this.searchQuery=t.target.value;const a=e.querySelector("#stash-list");a.innerHTML=this.renderStashItems(),this.bindItemEvents(e)}),e.querySelector("#btn-add").addEventListener("click",()=>{this.showAddDialog(e)}),e.querySelector("#btn-paste").addEventListener("click",async()=>{try{const t=await navigator.clipboard.readText();t&&await this.addItem(e,"text",t)}catch{alert("Unable to read clipboard. Please use the Add button instead.")}});const s=e.querySelector("#btn-add-first");s&&s.addEventListener("click",()=>{this.showAddDialog(e)}),this.bindItemEvents(e)}bindItemEvents(e){e.querySelectorAll(".btn-copy").forEach(a=>{a.addEventListener("click",async()=>{const n=a.dataset.id,l=this.app.stashItems.find(d=>d.id===n);l&&(await this.app.nativeBridge.copyToClipboard(l.content),a.textContent="✓",setTimeout(()=>{a.textContent="📋"},1e3))})}),e.querySelectorAll(".btn-pin").forEach(a=>{a.addEventListener("click",async()=>{const n=a.dataset.id,l=this.app.stashItems.find(d=>d.id===n);if(l){l.pinned=!l.pinned,await this.app.saveStashItems();const d=e.querySelector("#stash-list");d.innerHTML=this.renderStashItems(),this.bindItemEvents(e)}})}),e.querySelectorAll(".btn-delete").forEach(a=>{a.addEventListener("click",async()=>{const n=a.dataset.id;if(this.app.stashItems.find(d=>d.id===n)&&confirm("Delete this item?")){this.app.stashItems=this.app.stashItems.filter(c=>c.id!==n),await this.app.saveStashItems();const d=e.querySelector("#stash-list");if(d.innerHTML=this.renderStashItems(),this.app.stashItems.length===0){const c=e.querySelector(".screen-content");c.innerHTML=this.renderEmptyState();const r=c.querySelector("#btn-add-first");r&&r.addEventListener("click",()=>{this.showAddDialog(e)})}else this.bindItemEvents(e)}})})}showAddDialog(e){const i=document.createElement("div");i.style.cssText=`
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.2s ease-out;
    `,i.innerHTML=`
      <div class="panel" style="width:90%;max-width:400px;animation:slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">
        <h3 style="margin-bottom:1rem;">Add to Stash</h3>
        
        <div style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:1rem;">
          <select class="input" id="item-type">
            <option value="text">Text</option>
            <option value="link">Link</option>
            <option value="image">Image URL</option>
          </select>
          
          <textarea class="input" id="item-content" rows="4" placeholder="Paste or type content..." style="resize:none;"></textarea>
        </div>
        
        <div style="display:flex;gap:0.5rem;">
          <button class="btn btn-secondary" id="btn-cancel" style="flex:1;">Cancel</button>
          <button class="btn btn-primary" id="btn-save" style="flex:1;">Save</button>
        </div>
      </div>
    `,document.body.appendChild(i),i.querySelector("#btn-cancel").addEventListener("click",()=>{i.remove()}),i.querySelector("#btn-save").addEventListener("click",async()=>{const s=i.querySelector("#item-type").value,t=i.querySelector("#item-content").value.trim();t&&(await this.addItem(e,s,t),i.remove())}),i.addEventListener("click",s=>{s.target===i&&i.remove()})}async addItem(e,i,s){const t={id:Date.now().toString(),type:i,content:s,pinned:!1,createdAt:Date.now()};this.app.stashItems.unshift(t),await this.app.saveStashItems();const a=e.querySelector("#stash-list");a.innerHTML=this.renderStashItems(),this.bindItemEvents(e);const n=e.querySelector(".screen-header p");n&&(n.textContent=`${this.app.stashItems.length} items stashed`)}}class b{constructor(e){this.app=e}render(){const e=document.createElement("div");return e.className="screen",e.innerHTML=`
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
              <div class="toggle ${this.app.prefs.hapticsEnabled?"active":""}" data-setting="hapticsEnabled">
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
              <div class="toggle ${this.app.prefs.reducedMotion?"active":""}" data-setting="reducedMotion">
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
                <button class="btn btn-secondary ${this.app.prefs.edgeHandleSide==="left"?"btn-primary":""}" data-side="left" style="flex:1;">
                  ← Left
                </button>
                <button class="btn btn-secondary ${this.app.prefs.edgeHandleSide==="right"?"btn-primary":""}" data-side="right" style="flex:1;">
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
    `,this.bindEvents(e),this.loadPermissions(e),e}bindEvents(e){e.querySelector("#btn-back").addEventListener("click",()=>{this.app.navigate("home")}),e.querySelectorAll(".toggle").forEach(r=>{r.addEventListener("click",async()=>{const p=r.dataset.setting;r.classList.contains("active")?(r.classList.remove("active"),this.app.prefs[p]=!1):(r.classList.add("active"),this.app.prefs[p]=!0),await this.app.savePrefs(),this.app.prefs.hapticsEnabled&&this.app.nativeBridge.vibrate("tap")})});const s=e.querySelector("#haptic-intensity"),t=e.querySelector("#haptic-intensity-val");s.addEventListener("input",r=>{t.textContent=`${r.target.value}%`}),s.addEventListener("change",async r=>{this.app.prefs.hapticIntensity=parseInt(r.target.value),await this.app.savePrefs()});const a=e.querySelector("#effect-intensity"),n=e.querySelector("#effect-intensity-val");a.addEventListener("input",r=>{n.textContent=`${r.target.value}%`}),a.addEventListener("change",async r=>{this.app.prefs.effectIntensity=parseInt(r.target.value),await this.app.savePrefs()});const l=e.querySelector("#handle-height"),d=e.querySelector("#handle-height-val");l.addEventListener("input",r=>{d.textContent=`${r.target.value}px`}),l.addEventListener("change",async r=>{this.app.prefs.edgeHandleHeight=parseInt(r.target.value),await this.app.savePrefs()});const c=e.querySelectorAll("[data-side]");c.forEach(r=>{r.addEventListener("click",async()=>{const p=r.dataset.side;this.app.prefs.edgeHandleSide=p,await this.app.savePrefs(),c.forEach(m=>{m.classList.remove("btn-primary"),m.classList.add("btn-secondary")}),r.classList.remove("btn-secondary"),r.classList.add("btn-primary")})})}async loadPermissions(e){const i=e.querySelector("#permissions-list");try{const s=await this.app.nativeBridge.getPermissionStatus();i.innerHTML=`
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Overlay Permission</span>
          <span class="badge ${s.alertWindow?"badge-lime":"badge-pink"}">
            ${s.alertWindow?"✓ Granted":"✗ Required"}
          </span>
        </div>
        
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Notifications</span>
          <span class="badge ${s.notifications?"badge-lime":"badge-pink"}">
            ${s.notifications?"✓ Granted":"✗ Required"}
          </span>
        </div>
        
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>Foreground Service</span>
          <span class="badge ${s.foregroundService?"badge-lime":"badge-pink"}">
            ${s.foregroundService?"✓ Granted":"✗ Required"}
          </span>
        </div>
        
        ${!s.alertWindow||!s.notifications?`
          <button class="btn btn-primary btn-block" id="btn-request-perms" style="margin-top:0.5rem;">
            Grant Permissions
          </button>
        `:""}
      `;const t=i.querySelector("#btn-request-perms");t&&t.addEventListener("click",async()=>{t.textContent="Requesting...",t.disabled=!0,s.alertWindow||await this.app.nativeBridge.requestPermission("alertWindow"),s.notifications||await this.app.nativeBridge.requestPermission("notifications"),await this.loadPermissions(e)})}catch{i.innerHTML=`
        <div class="text-muted text-sm">
          Unable to check permissions. Run the app on a device to manage permissions.
        </div>
      `}}}class x{constructor(){this.currentScreen=null,this.nativeBridge=new u,this.prefs={onboarded:!1,juiceDropEnabled:!1,auraRingEnabled:!1,stashEnabled:!1,juiceDropTheme:"neon-liquid",auraRingX:0,auraRingY:0,auraRingSize:60,auraRingThickness:4,edgeHandleSide:"right",edgeHandleHeight:50,hapticsEnabled:!0,hapticIntensity:80,effectIntensity:100,reducedMotion:!1},this.stashItems=[]}async init(){await this.loadPrefs(),await this.loadStashItems(),this.prefs.onboarded?this.navigate("home"):this.navigate("onboarding")}async loadPrefs(){try{const e=await this.nativeBridge.getPreferences();e&&Object.assign(this.prefs,e)}catch{console.log("Using default preferences")}}async savePrefs(){try{await this.nativeBridge.savePreferences(this.prefs)}catch(e){console.log("Failed to save preferences:",e)}}async loadStashItems(){try{const e=await this.nativeBridge.getStashItems();e&&Array.isArray(e)&&(this.stashItems=e)}catch{console.log("Using default stash items")}}async saveStashItems(){try{await this.nativeBridge.saveStashItems(this.stashItems)}catch(e){console.log("Failed to save stash items:",e)}}navigate(e){const i=document.getElementById("app");switch(i.innerHTML="",e){case"onboarding":this.currentScreen=new y(this);break;case"home":this.currentScreen=new v(this);break;case"theme-studio":this.currentScreen=new g(this);break;case"stash-library":this.currentScreen=new f(this);break;case"settings":this.currentScreen=new b(this);break;default:this.currentScreen=new v(this)}const s=this.currentScreen.render();i.appendChild(s)}async completeOnboarding(){this.prefs.onboarded=!0,await this.savePrefs(),this.navigate("home")}}const h=new x;h.init();window.stashApp=h;
