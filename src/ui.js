// ui.js — hand-built components: icons, squish+spark press, liquid toggle,
// toasts, sheets, sliders. No framework, no UI kit.
import { bridge } from "./native.js";
import { springOn, springStyle, motion, ease } from "./spring.js";
import { burst, ripple } from "./fx.js";

export const h = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

export const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z"/></svg>',
  ring: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.2" opacity=".35"/><path d="M12 3.8a8.2 8.2 0 0 1 8.2 8.2"/><circle cx="12" cy="12" r="2.4"/></svg>',
  shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="7.5" height="15" rx="2.5"/><path d="M14 8h7M14 12h7M14 16h4.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10 3.05V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4 4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6 14.7 8l6 .9-4.4 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.3 8.9l6-.9Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  paste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="4.5" width="11" height="16" rx="2.6"/><path d="M9.5 4.5V3.8A1.8 1.8 0 0 1 11.3 2h1.4a1.8 1.8 0 0 1 1.8 1.8v.7"/><path d="M9.5 11.5h5M9.5 15h3.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 6.5V5.4A2.4 2.4 0 0 0 12.6 3H5.4A2.4 2.4 0 0 0 3 5.4v7.2A2.4 2.4 0 0 0 5.4 15h1.1"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5"/><path d="m8 7 4-4 4 4"/><path d="M5 14v5.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
};

export const LOGO_SVG = `
<svg viewBox="0 0 64 64" class="brand-mark" aria-hidden="true">
  <defs>
    <linearGradient id="lgLime" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E6FF9C"/><stop offset=".55" stop-color="#C6FF3D"/><stop offset="1" stop-color="#7FB916"/>
    </linearGradient>
    <linearGradient id="lgCyan" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3DF5FF" stop-opacity=".9"/><stop offset="1" stop-color="#3DF5FF" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="lgClip"><rect x="4" y="4" width="56" height="56" rx="17"/></clipPath>
  </defs>
  <rect x="4" y="4" width="56" height="56" rx="17" fill="#14141A" stroke="#2A2A32"/>
  <g clip-path="url(#lgClip)">
    <path d="M0 44c8-5 14 4 22 0s12-6 20-1 14 3 22-2v24H0Z" fill="url(#lgCyan)" opacity=".5"/>
    <path d="M32 12c0 0 15 16 15 23.4A15 15 0 0 1 17 35.4C17 28 32 12 32 12Z" fill="url(#lgLime)"/>
    <path d="M34 24.5 25.5 37h6.2l-1.8 8.4L39 33.2h-6.3Z" fill="#0E0E10"/>
  </g>
  <circle cx="32" cy="32" r="27.2" fill="none" stroke="#FF3D9A" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="42 130" stroke-linecap="round" transform="rotate(-38 32 32)"/>
  <circle cx="53.5" cy="20" r="2.4" fill="#FF3D9A"/>
  <circle cx="10" cy="45" r="1.7" fill="#3DF5FF"/>
</svg>`;

/* ------------------------------- press fx ------------------------------- */
export function pressable(el, { color = "lime", onPress, scale = 0.955, haptic = "tap" } = {}) {
  let active = false;
  const down = (e) => {
    active = true;
    const r = el.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    const x = p.clientX - r.left;
    const y = p.clientY - r.top;
    springOn({
      from: 1,
      to: scale,
      stiffness: 520,
      damping: 26,
      onUpdate: (v) => (el.style.transform = `scale(${v})`),
    });
    ripple(p.clientX, p.clientY, { color, from: 4, to: Math.max(r.width, 40) * 0.5, life: 0.34 });
    if (motion.haptics && haptic) bridge.haptic(haptic);
    el._pressPoint = { x, y };
  };
  const up = (e) => {
    if (!active) return;
    active = false;
    springOn({
      from: scale,
      to: 1,
      stiffness: 300,
      damping: 13,
      onUpdate: (v) => (el.style.transform = `scale(${v})`),
    });
    const p = e.changedTouches ? e.changedTouches[0] : e;
    if (el._pressPoint && p) {
      const r = el.getBoundingClientRect();
      burst(r.left + el._pressPoint.x, r.top + el._pressPoint.y, { color, count: 7, speed: 170, gravity: 480, shape: "spark" });
    }
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", up);
  if (onPress) el.addEventListener("click", onPress);
  return el;
}

/* ------------------------------ toggle -------------------------------- */
export function makeToggle({ on = false, color = "lime", onChange } = {}) {
  const el = h(`<button type="button" class="toggle" role="switch" aria-checked="${on}" data-on="${on}">
      <span class="liquid"></span><span class="knob"></span>
    </button>`);
  const knob = el.querySelector(".knob");
  const s = springStyle(knob, { x: on ? 24 : 0, scale: 1 });
  const setVisual = (v) => {
    el.dataset.on = String(v);
    el.setAttribute("aria-checked", String(v));
    s.set("x", v ? 24 : 0, { stiffness: 420, damping: 15, mass: 1.1 });
    s.set("scale", 1, { stiffness: 300, damping: 18 });
  };
  let value = on;
  setVisual(on);
  const fire = (e) => {
    value = !value;
    setVisual(value);
    if (motion.haptics) bridge.haptic(value ? "tap" : "tap");
    const r = el.getBoundingClientRect();
    if (value) {
      burst(r.left + 46, r.top + r.height / 2, { color, count: 9, speed: 150, gravity: 300 });
      ripple(r.left + 46, r.top + r.height / 2, { color, from: 2, to: 34, life: 0.36 });
    }
    onChange?.(value, e);
  };
  el.addEventListener("click", fire);
  return {
    el,
    get value() {
      return value;
    },
    set(v, silent = true) {
      value = v;
      setVisual(v);
      if (!silent) onChange?.(v);
    },
  };
}

/* ------------------------------- toast -------------------------------- */
let toastStack = null;
export function toast(msg, { action, onAction, tone = "", duration = 3200, icon = "" } = {}) {
  if (!toastStack) {
    toastStack = h(`<div class="toast-stack"></div>`);
    document.body.appendChild(toastStack);
  }
  const el = h(`<div class="toast ${tone}">
      ${icon ? `<span class="badge ${tone === "pink" ? "pink" : "lime"}">${icon}</span>` : ""}
      <span class="msg">${msg}</span>
      ${action ? `<button class="t-act">${action}</button>` : ""}
    </div>`);
  toastStack.appendChild(el);
  const s = springStyle(el, { y: 30, scale: 0.94, opacity: 0 });
  s.set("y", 0, { stiffness: 330, damping: 20 });
  s.set("scale", 1);
  s.set("opacity", 1, { stiffness: 400, damping: 30 });
  const close = () => {
    s.set("y", 20);
    s.set("opacity", 0, { stiffness: 400, damping: 34 });
    setTimeout(() => {
      el.remove();
      s.done();
    }, 260);
  };
  const t = setTimeout(close, duration);
  if (action) {
    el.querySelector(".t-act").addEventListener("click", () => {
      clearTimeout(t);
      onAction?.();
      close();
    });
  }
  return { close, el };
}

/* -------------------------------- sheet ------------------------------- */
export function sheet({ title, body, confirm = "Got it", cancel = null, onConfirm, onCancel }) {
  const backdrop = h(`<div class="sheet-backdrop"></div>`);
  const el = h(`<div class="sheet" role="dialog">
      <div class="grabber"></div>
      <h3>${title}</h3>
      <div class="sheet-body">${body || ""}</div>
      <div class="sheet-actions">
        ${cancel ? `<button class="btn ghost" data-a="cancel">${cancel}</button>` : ""}
        <button class="btn primary" data-a="ok">${confirm}</button>
      </div>
    </div>`);
  document.body.append(backdrop, el);
  const tf = (v) => (window.innerWidth >= 560 ? `translate(-50%, ${v}px)` : `translateY(${v}px)`);
  const s = springStyle(el, { y: 0 });
  const bd = springOn({ from: 0, to: 1, stiffness: 260, damping: 26, onUpdate: (v) => (backdrop.style.opacity = v) });
  requestAnimationFrame(() => {
    el.style.transform = "";
    s.snap("y", 0);
    springOn({
      from: 420,
      to: 0,
      stiffness: 300,
      damping: 26,
      mass: 1.1,
      onUpdate: (v) => (el.style.transform = tf(v)),
    });
  });
  const close = (cb) => {
    bd.cancel();
    springOn({
      from: 0,
      to: 460,
      stiffness: 320,
      damping: 30,
      onUpdate: (v) => (el.style.transform = tf(v)),
    });
    springOn({ from: 1, to: 0, stiffness: 300, damping: 30, onUpdate: (v) => (backdrop.style.opacity = v) });
    setTimeout(() => {
      el.remove();
      backdrop.remove();
      cb?.();
    }, 240);
  };
  backdrop.addEventListener("click", () => close(onCancel));
  el.querySelector('[data-a="ok"]').addEventListener("click", () => close(onConfirm));
  el.querySelector('[data-a="cancel"]')?.addEventListener("click", () => close(onCancel));
  return { close };
}

/* ------------------------------- slider ------------------------------- */
export function slider({ label, min, max, step = 1, value, format = (v) => v, onInput }) {
  const el = h(`<div class="slider-row">
      <div class="lab"><span>${label}</span><b>${format(value)}</b></div>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
    </div>`);
  const input = el.querySelector("input");
  const out = el.querySelector("b");
  const paint = () => {
    const pct = ((input.value - min) / (max - min)) * 100;
    input.style.setProperty("--fill", `${pct}%`);
    out.textContent = format(Number(input.value));
  };
  paint();
  input.addEventListener("input", () => {
    paint();
    onInput?.(Number(input.value));
  });
  return el;
}

export function fmtAgo(ts) {
  const d = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (d < 60) return `${d}s ago`;
  if (d < 3600) return `${Math.round(d / 60)}m ago`;
  if (d < 86400) return `${Math.round(d / 3600)}h ago`;
  return `${Math.round(d / 86400)}d ago`;
}

export function levelBucket(pct) {
  return pct <= 20 ? "low" : pct <= 50 ? "mid" : "high";
}

export { ease };
