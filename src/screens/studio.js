// Theme Studio — live, code-drawn previews of the three Juice Drop themes.
import { h, ICONS, pressable, toast } from "../ui.js";
import { bridge } from "../native.js";
import { mountPreview, levelColor } from "../previews.js";
import { burst } from "../fx.js";
import { motion } from "../spring.js";

const THEMES = [
  {
    id: "liquid",
    name: "Neon Liquid",
    dot: "var(--lime)",
    blurb: "A neon tide that sloshes when you tilt the phone. Bubbles rise, the surface glows, the number floats on top.",
    notes: ["accelerometer slosh", "gradient flood", "2.5s then shrinks into the ring"],
  },
  {
    id: "orbit",
    name: "Orbit Ring",
    dot: "var(--cyan)",
    blurb: "Thirty-four particles circle the battery number on a glowing arc. Charging speeds the orbit up.",
    notes: ["34 live particles", "arc tracks the %", "sparkles at 100%"],
  },
  {
    id: "pet",
    name: "Pixel Pet",
    dot: "var(--pink)",
    blurb: "Pip — an original pixel creature drawn from a 14×14 grid. Eats energy pellets, naps under 20%, celebrates at full.",
    notes: ["hand-drawn grid art", "eats · sleeps · celebrates", "no borrowed characters"],
  },
];

export function createStudio(ctx) {
  const { state } = ctx;
  let theme = state.config.theme || "liquid";
  let simLevel = state.battery.level ?? 76;
  let charging = true;
  let userAdjusted = false;
  let preview = null;

  const el = h(`<section class="screen">
    <div class="scroll">
      <div class="section-head" style="margin-top:6px">
        <div class="h2">Theme studio</div>
        <span class="count">live canvas</span>
      </div>

      <div class="theme-stage">
        <div class="notch"></div>
        <canvas data-stage></canvas>
        <div class="stage-top">
          <span class="badge" data-stage-badge>${charging ? "charging" : "on battery"}</span>
          <span class="badge lime" data-stage-level>${simLevel}%</span>
        </div>
      </div>

      <div class="theme-tabs" data-tabs>
        ${THEMES.map(
          (t) => `<button data-theme="${t.id}" class="${t.id === theme ? "active" : ""}">
            <span class="t-dot" style="background:${t.dot}"></span>${t.name}
          </button>`
        ).join("")}
      </div>

      <div class="panel mt-12" style="border-radius:22px">
        <div class="row" style="border:none;padding:0 0 10px">
          <div class="row-main">
            <div class="row-title" data-t-name>Neon Liquid</div>
            <div class="sub" data-t-blurb style="margin-top:6px;font-size:12.5px"></div>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px" data-t-notes></div>
      </div>

      <div class="panel flat mt-12" style="border-radius:22px;padding:6px 14px">
        <div class="slider-row">
          <div class="lab"><span>Test at a battery level</span><b data-lvl>76%</b></div>
          <input type="range" min="1" max="100" value="${simLevel}" data-lvl-slider />
        </div>
        <div class="row" style="border:none">
          <div class="row-main">
            <div class="row-title">Simulate charging</div>
            <div class="row-sub">breathes · particles speed up</div>
          </div>
          <button class="chip" data-charge-toggle>charging</button>
        </div>
      </div>

      <button class="btn primary wide mt-12" data-play>Play full-screen preview ${ICONS.bolt}</button>
      <p class="tiny mt-8 center">Runs the real native overlay for 2.5s, then shrinks into the Aura Ring. Needs overlay permission.</p>
      <div style="height:14px"></div>
    </div>
  </section>`);

  const stage = el.querySelector("[data-stage]");
  const badge = el.querySelector("[data-stage-badge]");
  const lvlBadge = el.querySelector("[data-stage-level]");
  const slider = el.querySelector("[data-lvl-slider]");

  function paintThemeMeta() {
    const t = THEMES.find((x) => x.id === theme) || THEMES[0];
    el.querySelector("[data-t-name]").textContent = t.name;
    el.querySelector("[data-t-blurb]").textContent = t.blurb;
    el.querySelector("[data-t-notes]").innerHTML = t.notes.map((n) => `<span class="badge">${n}</span>`).join("");
    el.querySelectorAll("[data-theme]").forEach((b) => b.classList.toggle("active", b.dataset.theme === theme));
  }

  function remount() {
    preview?.destroy();
    preview = mountPreview(stage, theme, { level: simLevel, charging });
    preview.setLevel(simLevel);
    preview.setCharging(charging);
  }

  function paintSim() {
    lvlBadge.textContent = `${simLevel}%`;
    lvlBadge.style.color = levelColor(simLevel);
    lvlBadge.style.borderColor = `${levelColor(simLevel)}66`;
    badge.textContent = charging ? "charging" : "on battery";
    badge.classList.toggle("lime", charging);
    el.querySelector("[data-lvl]").textContent = `${simLevel}%`;
    slider.style.setProperty("--fill", `${simLevel}%`);
    preview?.setLevel(simLevel);
    preview?.setCharging(charging);
    el.querySelector("[data-charge-toggle]").classList.toggle("active", charging);
    el.querySelector("[data-charge-toggle]").textContent = charging ? "charging" : "on battery";
  }

  el.querySelector("[data-tabs]").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme]");
    if (!btn || btn.dataset.theme === theme) return;
    theme = btn.dataset.theme;
    paintThemeMeta();
    remount();
    if (motion.haptics) bridge.haptic("snap");
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { color: THEMES.find((t) => t.id === theme).dot.includes("lime") ? "lime" : theme === "orbit" ? "cyan" : "pink", count: 10, speed: 160 });
    ctx.applyConfig({ theme });
  });

  slider.addEventListener("input", () => {
    userAdjusted = true;
    simLevel = Number(slider.value);
    paintSim();
  });

  el.querySelector("[data-charge-toggle]").addEventListener("click", () => {
    charging = !charging;
    paintSim();
  });

  el.querySelector("[data-play]").addEventListener("click", async (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { color: "lime", count: 14, speed: 220 });
    if (motion.haptics) bridge.haptic("snap");
    const res = await bridge.preview(theme).catch(() => ({ ok: false }));
    if (!res?.ok) {
      toast(state.status.overlay ? "Turn a feature on first, then preview" : "Overlay permission is off", { tone: "pink" });
    }
  });

  el.querySelector("[data-lvl-slider]").addEventListener("pointerdown", () => {
    if (motion.haptics) bridge.haptic("tap");
  });

  paintThemeMeta();
  paintSim();

  return {
    el,
    onShow() {
      if (!preview) remount();
      paintSim();
    },
    onHide() {},
    onRefresh() {
      if (!userAdjusted) {
        simLevel = state.battery.level ?? simLevel;
        slider.value = String(simLevel);
        charging = state.battery.charging ?? charging;
      }
      if (state.config.theme && state.config.theme !== theme) {
        theme = state.config.theme;
        paintThemeMeta();
        remount();
      }
      paintSim();
    },
    destroy() {
      preview?.destroy();
    },
  };
}
