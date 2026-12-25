// previews.js — code-drawn Juice Drop themes + the Aura Ring mini preview.
// Every visual here is drawn with Canvas 2D primitives: no image assets, no
// copyrighted characters. Pause the loop whenever nothing is on screen.

import { motion } from "./spring.js";

const C = {
  bg: "#0E0E10",
  panel: "#18181C",
  line: "#2A2A32",
  text: "#F4F4F6",
  muted: "#8B8B96",
  lime: "#C6FF3D",
  pink: "#FF3D9A",
  cyan: "#3DF5FF",
  amber: "#FFB03D",
};

export function levelColor(pct) {
  if (pct <= 20) return C.pink;
  if (pct <= 50) return C.amber;
  return C.lime;
}

function fit(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width));
  const h = Math.max(1, Math.round(r.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * (0.4 + motion.intensity * 0.9);
}
function noGlow(ctx) {
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function ghostHud(ctx, w, h, label) {
  ctx.save();
  ctx.fillStyle = "rgba(244,244,246,0.42)";
  ctx.font = '500 9px "IBM Plex Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText(String(label).toUpperCase(), w / 2, h - 16);
  ctx.restore();
}

/* ============================ NEON LIQUID ============================ */
class NeonLiquid {
  constructor(canvas) {
    this.name = "Neon Liquid";
    this.canvas = canvas;
    this.t = 0;
    this.level = 0.72;
    this.target = 0.72;
    this.charging = true;
    this.tilt = 0;
    this.tiltTarget = 0;
    this.bubbles = [];
  }
  setLevel(p) {
    this.target = p / 100;
    if (this.target >= 0.999) this.charge();
  }
  setCharging(c) {
    this.charging = c;
  }
  charge() {
    this.chargeAt = this.t;
  }
  frame(dt) {
    const { ctx, w, h } = fit(this.canvas);
    this.t += dt;
    this.level += (this.target - this.level) * Math.min(1, dt * 5);
    this.tiltTarget = Math.sin(this.t * 0.7) * 0.09 + (motion.reduced ? 0 : Math.sin(this.t * 1.9) * 0.025);
    this.tilt += (this.tiltTarget - this.tilt) * Math.min(1, dt * 6);

    ctx.clearRect(0, 0, w, h);

    // phone silhouette
    const px = w * 0.07;
    const py = h * 0.055;
    const pw = w * 0.86;
    const ph = h * 0.855;
    ctx.save();
    roundRect(ctx, px, py, pw, ph, Math.min(pw, ph) * 0.14);
    ctx.fillStyle = "#101013";
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const innerX = px + 3;
    const innerY = py + 3;
    const innerW = pw - 6;
    const innerH = ph - 6;
    const surf = innerY + innerH * (1 - this.level);

    ctx.save();
    roundRect(ctx, innerX, innerY, innerW, innerH, Math.min(innerW, innerH) * 0.13);
    ctx.clip();

    // liquid body
    const amp = 5 + 5 * motion.intensity;
    const phase = this.t * 2.1;
    const grad = ctx.createLinearGradient(0, surf, 0, innerY + innerH);
    grad.addColorStop(0, "rgba(198,255,61,0.92)");
    grad.addColorStop(0.35, "rgba(61,245,255,0.55)");
    grad.addColorStop(1, "rgba(61,245,255,0.16)");
    ctx.beginPath();
    ctx.moveTo(innerX, innerY + innerH);
    ctx.lineTo(innerX, surf + Math.sin(phase + this.tilt * 9) * amp);
    for (let x = 0; x <= innerW; x += 4) {
      const k = x / innerW;
      const y =
        surf +
        Math.sin(phase + k * 4.4 + this.tilt * 12) * amp +
        Math.sin(phase * 1.7 - k * 7.1) * amp * 0.32;
      ctx.lineTo(innerX + x, y);
    }
    ctx.lineTo(innerX + innerW, innerY + innerH);
    ctx.closePath();
    glow(ctx, C.lime, 26);
    ctx.fillStyle = grad;
    ctx.fill();
    noGlow(ctx);

    // surface highlight
    ctx.beginPath();
    for (let x = 0; x <= innerW; x += 4) {
      const k = x / innerW;
      const y = surf + Math.sin(phase + k * 4.4 + this.tilt * 12) * amp;
      if (x === 0) ctx.moveTo(innerX + x, y);
      else ctx.lineTo(innerX + x, y);
    }
    ctx.strokeStyle = "rgba(244,255,220,0.85)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // bubbles
    if (Math.random() < dt * 8) {
      this.bubbles.push({ x: innerX + Math.random() * innerW, y: innerY + innerH, r: 1.5 + Math.random() * 3.4, v: 18 + Math.random() * 34, a: 0.24 + Math.random() * 0.45 });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.v * dt;
      b.x += Math.sin(this.t * 2 + b.r) * 0.35;
      if (b.y < surf + 8) {
        this.bubbles.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244,255,220,${b.a})`;
      ctx.fill();
    }
    ctx.restore();

    // percentage
    const pct = Math.round(this.level * 100);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = C.text;
    ctx.font = `600 ${Math.round(w * 0.2)}px "IBM Plex Mono", monospace`;
    glow(ctx, C.cyan, 18);
    ctx.fillText(`${pct}`, w / 2, h * 0.47);
    noGlow(ctx);
    ctx.font = `500 ${Math.round(w * 0.045)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = C.lime;
    ctx.fillText("%", w / 2 + w * 0.09, h * 0.4);
    ctx.font = `500 ${Math.round(w * 0.037)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = "rgba(244,244,246,0.5)";
    ctx.fillText(this.charging ? "JUICE IN" : "ON BATTERY", w / 2, h * 0.6);
    ctx.restore();

    ghostHud(ctx, w, h, "neon liquid");
  }
  destroy() {}
}

/* ============================= ORBIT RING ============================= */
class OrbitRing {
  constructor(canvas) {
    this.name = "Orbit Ring";
    this.canvas = canvas;
    this.t = 0;
    this.level = 0;
    this.target = 0.62;
    this.charging = true;
    this.parts = Array.from({ length: 34 }, () => ({
      a: Math.random() * Math.PI * 2,
      rad: 0.62 + Math.random() * 0.62,
      sp: (0.35 + Math.random() * 0.9) * (Math.random() > 0.5 ? 1 : -1),
      s: 0.6 + Math.random() * 2.4,
      hue: Math.random(),
    }));
  }
  setLevel(p) {
    this.target = p / 100;
    if (this.target >= 0.999) this.celebrateAt = this.t;
  }
  setCharging(c) {
    this.charging = c;
  }
  frame(dt) {
    const { ctx, w, h } = fit(this.canvas);
    this.t += dt;
    this.level += (this.target - this.level) * Math.min(1, dt * 4);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h * 0.46;
    const R = Math.min(w, h) * 0.29;
    const col = levelColor(this.level * 100);
    const breathe = this.charging ? 1 + Math.sin(this.t * 2.4) * 0.014 : 1;

    // ambient halo
    const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.9);
    halo.addColorStop(0, "rgba(198,255,61,0.10)");
    halo.addColorStop(1, "rgba(14,14,16,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // track
    ctx.beginPath();
    ctx.arc(cx, cy, R * breathe, 0, Math.PI * 2);
    ctx.strokeStyle = "#24242C";
    ctx.lineWidth = Math.max(6, R * 0.14);
    ctx.stroke();

    // progress arc
    const start = -Math.PI / 2;
    const end = start + Math.PI * 2 * Math.max(0.004, this.level);
    ctx.save();
    glow(ctx, col, 26);
    ctx.beginPath();
    ctx.arc(cx, cy, R * breathe, start, end);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(6, R * 0.14);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // inner hairline ring
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(61,245,255,0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // orbiting particles
    for (const p of this.parts) {
      p.a += p.sp * dt * (this.charging ? 1.5 : 0.7);
      const rr = R * p.rad * (1 + Math.sin(this.t * 1.4 + p.a) * 0.02);
      const x = cx + Math.cos(p.a) * rr;
      const y = cy + Math.sin(p.a) * rr * 0.98;
      const c = p.hue > 0.62 ? C.cyan : p.hue > 0.3 ? C.lime : C.text;
      ctx.beginPath();
      ctx.arc(x, y, p.s, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(p.a * 1.7));
      glow(ctx, c, 10);
      ctx.fill();
      noGlow(ctx);
      ctx.globalAlpha = 1;
    }

    // centre digits
    const pct = Math.round(this.level * 100);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(w * 0.135)}px "IBM Plex Mono", monospace`;
    glow(ctx, col, 20);
    ctx.fillStyle = C.text;
    ctx.fillText(`${pct}`, cx, cy - w * 0.008);
    noGlow(ctx);
    ctx.font = `500 ${Math.round(w * 0.032)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = col;
    ctx.fillText("%", cx, cy + w * 0.075);
    ctx.fillStyle = "rgba(244,244,246,0.45)";
    ctx.fillText(this.charging ? "CHARGING" : "BATTERY", cx, cy + w * 0.135);
    ctx.restore();

    // 100% sparkles
    if (this.level > 0.99) {
      for (let i = 0; i < 6; i++) {
        const a = this.t * 1.1 + (i * Math.PI) / 3;
        const rr = R * 1.34;
        const s = 2 + Math.abs(Math.sin(this.t * 3 + i)) * 4;
        star(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s, C.lime);
      }
    }
    ghostHud(ctx, w, h, "orbit ring");
  }
  destroy() {}
}

function star(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? s : s * 0.32;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  glow(ctx, color, 12);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  noGlow(ctx);
}

/* ============================== PIXEL PET ==============================
   "Pip" — an original 14x14 pixel creature drawn from a character map.
   Body '#' , belly ':', eye 'o', pupil 'p', antenna bulb '*', mouth 'v',
   cheek '+'. Nothing borrowed; the map is authored here.
   ===================================================================== */
const PET_MAP = [
  "..............",
  "......*.......",
  "......#.......",
  "......#.......",
  "...#########..",
  "..#o##...##o#.",
  "..#op#...#op#.",
  "..#o##...##o#.",
  "..####vvv####.",
  "..##+#####+##.",
  "..###########.",
  "...###...###..",
  "..##.......##.",
  "..............",
];

class PixelPet {
  constructor(canvas) {
    this.name = "Pixel Pet";
    this.canvas = canvas;
    this.t = 0;
    this.level = 0.4;
    this.target = 0.55;
    this.charging = true;
    this.pellets = [];
    this.blinkAt = 2.4;
    this.hop = 0;
    this.hopV = 0;
    this.sleeping = false;
    this.celebrateUntil = 0;
    this.unlocked = 0;
  }
  setLevel(p) {
    this.target = p / 100;
    this.sleeping = !this.charging && p < 20;
    if (p >= 100) {
      this.celebrateUntil = this.t + 3.6;
      this.celebrateAt = this.t;
      this.hopV = -2.6;
    }
  }
  setCharging(c) {
    this.charging = c;
  }
  frame(dt) {
    const { ctx, w, h } = fit(this.canvas);
    this.t += dt;
    this.level += (this.target - this.level) * Math.min(1, dt * 3);
    ctx.clearRect(0, 0, w, h);

    const celebrating = this.t < this.celebrateUntil;
    const col = levelColor(this.level * 100);
    const cx = w / 2;
    const baseY = h * 0.52;

    // floor glow
    const g = ctx.createRadialGradient(cx, baseY + h * 0.14, 4, cx, baseY + h * 0.14, w * 0.52);
    g.addColorStop(0, "rgba(198,255,61,0.13)");
    g.addColorStop(1, "rgba(14,14,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // energy bar under the pet
    const barW = w * 0.46;
    const barX = cx - barW / 2;
    const barY = h * 0.76;
    roundRect(ctx, barX, barY, barW, 6, 3);
    ctx.fillStyle = "#24242C";
    ctx.fill();
    roundRect(ctx, barX, barY, Math.max(4, barW * this.level), 6, 3);
    glow(ctx, col, 14);
    ctx.fillStyle = col;
    ctx.fill();
    noGlow(ctx);
    ctx.font = `500 ${Math.round(w * 0.035)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = "rgba(244,244,246,0.42)";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(this.level * 100)}% FED`, cx, barY + 24);

    // hop physics
    this.hop += this.hopV * dt * 60;
    this.hopV += 7.4 * dt;
    if (this.hop > 0) {
      this.hop = 0;
      this.hopV = 0;
    }

    const bob = this.sleeping ? Math.sin(this.t * 1.2) * 1.2 : Math.sin(this.t * 3.1) * (1.6 + 2.4 * motion.intensity);
    const pxSize = Math.round(Math.min(w, h) * 0.028);
    const grid = PET_MAP.length;
    const petW = grid * pxSize;
    const ox = cx - petW / 2;
    const oy = baseY - (grid * pxSize) / 2 + bob + this.hop * 26;

    // shadow
    ctx.beginPath();
    ctx.ellipse(cx, baseY + (grid * pxSize) / 2 + 10, petW * 0.36, pxSize * 1.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();

    // pellets flying in while charging
    if (this.charging && !celebrating && Math.random() < dt * 6) {
      const fromLeft = Math.random() > 0.5;
      this.pellets.push({
        x: fromLeft ? -10 : w + 10,
        y: h * (0.6 + Math.random() * 0.28),
        tx: cx,
        ty: oy + grid * pxSize * 0.68,
        life: 1,
      });
    }

    const blink = this.t % 3.4 > 3.24 || this.sleeping;
    // body pixels
    for (let ry = 0; ry < grid; ry++) {
      const row = PET_MAP[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === ".") continue;
        let fill = "#2E2E38";
        if (ch === "#") fill = "#F4F4F6";
        else if (ch === ":") fill = "#C6FF3D";
        else if (ch === "+") fill = "rgba(255,61,154,0.55)";
        else if (ch === "v") fill = celebrating ? "#FF3D9A" : "#0E0E10";
        else if (ch === "*") fill = C.lime;
        else if (ch === "o" || ch === "p") fill = blink ? "#2E2E38" : "#101013";
        if (ch === "p" && !blink) fill = col;
        if (celebrating && ch === "#") fill = Math.sin(this.t * 16 + rx * 0.6 + ry * 0.4) > 0 ? C.lime : "#F4F4F6";

        const x = ox + rx * pxSize;
        const y = oy + ry * pxSize;
        const inset = pxSize > 6 ? 0.6 : 0.2;
        ctx.fillStyle = fill;
        if (ch === "*" || ch === "o" || ch === "p") glow(ctx, ch === "*" ? C.lime : col, 10);
        ctx.fillRect(x + inset, y + inset, pxSize - inset * 2, pxSize - inset * 2);
        noGlow(ctx);
      }
    }

    // pellets
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      p.x += dx * Math.min(1, dt * 3.4) + Math.cos(this.t * 8) * 0.4;
      p.y += dy * Math.min(1, dt * 3.4);
      if (Math.hypot(dx, dy) < 12) {
        this.pellets.splice(i, 1);
        this.hopV = Math.min(this.hopV, -0.7);
        continue;
      }
      star(ctx, p.x, p.y, 4.2, C.cyan);
    }

    // zzz when sleeping
    if (this.sleeping) {
      ctx.save();
      ctx.fillStyle = "rgba(139,139,150,0.8)";
      ctx.font = `600 ${Math.round(w * 0.045)}px "IBM Plex Mono", monospace`;
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.55 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.fillText("z", ox + petW * 0.82 + k * 22, oy - 6 - k * 30);
      }
      ctx.restore();
    }

    // celebration sparks
    if (celebrating) {
      for (let i = 0; i < 10; i++) {
        const a = this.t * 2.6 + i * 0.63;
        const rr = petW * (0.62 + 0.2 * Math.sin(this.t * 3 + i));
        star(ctx, cx + Math.cos(a) * rr, oy + grid * pxSize * 0.5 + Math.sin(a) * rr * 0.8, 3 + (i % 3), i % 2 ? C.pink : C.cyan);
      }
    }

    // speech bubble microcopy
    const msg = celebrating ? "FULL! LET'S GO" : this.sleeping ? "need juice..." : this.charging ? "nom nom" : "chillin";
    ctx.font = `500 ${Math.round(w * 0.033)}px "IBM Plex Mono", monospace`;
    const tw = ctx.measureText(msg).width + 18;
    roundRect(ctx, cx - tw / 2, baseY - (grid * pxSize) / 2 - 34, tw, 20, 7);
    ctx.fillStyle = "#1F1F26";
    ctx.fill();
    ctx.strokeStyle = "#33333D";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = celebrating ? C.lime : "rgba(244,244,246,0.7)";
    ctx.textAlign = "center";
    ctx.fillText(msg, cx, baseY - (grid * pxSize) / 2 - 20);

    ghostHud(ctx, w, h, "pixel pet · pip");
  }
  destroy() {}
}

const THEMES = { liquid: NeonLiquid, orbit: OrbitRing, pet: PixelPet };

/** mount a looping preview, returns controller */
export function mountPreview(canvas, theme = "liquid", { level = 72, charging = true } = {}) {
  const Klass = THEMES[theme] || NeonLiquid;
  const inst = new Klass(canvas);
  inst.setCharging(charging);
  inst.setLevel(level);
  let raf = null;
  let last = 0;
  let disposed = false;
  const loop = (t) => {
    if (disposed) return;
    if (!last) last = t;
    const dt = Math.min((t - last) / 1000, 1 / 30);
    last = t;
    // pause entirely when the canvas is off screen
    if (canvas.offsetParent === null) {
      raf = requestAnimationFrame(loop);
      return;
    }
    inst.frame(dt);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    instance: inst,
    setLevel: (p) => inst.setLevel(p),
    setCharging: (c) => inst.setCharging(c),
    restart: () => {
      inst.t = 0;
    },
    destroy: () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      inst.destroy();
    },
  };
}

/* ====================== AURA RING (mini, hero) ====================== */
export function mountAuraRing(canvas, { level = 72, charging = true } = {}) {
  let raf = null;
  let last = 0;
  let disposed = false;
  let t = 0;
  let shown = level;
  let target = level;
  let isCharging = charging;
  const loop = (now) => {
    if (disposed) return;
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    t += dt;
    shown += (target - shown) * Math.min(1, dt * 4);
    if (canvas.offsetParent === null) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const { ctx, w, h } = fit(canvas);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.38;
    const col = levelColor(Math.round(shown));
    const breathe = isCharging ? 1 + Math.sin(t * 2.2) * 0.03 : 1;

    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = "#26262E";
    ctx.lineWidth = Math.max(5, R * 0.17);
    ctx.stroke();

    ctx.save();
    glow(ctx, col, 18);
    ctx.beginPath();
    ctx.arc(cx, cy, R * breathe, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, shown / 100));
    ctx.strokeStyle = col;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(5, R * 0.17);
    ctx.stroke();
    ctx.restore();

    // cutout hint
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = "#08080A";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.stroke();

    if (Math.round(shown) >= 100) {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.4 + (i * Math.PI) / 2;
        star(ctx, cx + Math.cos(a) * R * 1.28, cy + Math.sin(a) * R * 1.28, 2.6 + Math.abs(Math.sin(t * 3 + i)) * 2.4, C.lime);
      }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    setLevel: (p) => {
      target = p;
    },
    setCharging: (c) => {
      isCharging = c;
    },
    destroy: () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
    },
  };
}

/* ================= LITTLE TOGGLE LIQUID CANVAS ================= */
export function mountToggleLiquid(canvas, { color = "#C6FF3D", on = false } = {}) {
  let raf = null;
  let last = 0;
  let t = 0;
  let value = on ? 1 : 0;
  let target = on ? 1 : 0;
  const loop = (now) => {
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    t += dt;
    value += (target - value) * Math.min(1, dt * 7);
    if (canvas.offsetParent === null) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const { ctx, w, h } = fit(canvas);
    ctx.clearRect(0, 0, w, h);
    if (value > 0.01) {
      const surf = h * (1 - value);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        const y = surf + Math.sin(t * 3 + x * 0.16) * 2.2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, surf, 0, h);
      g.addColorStop(0, color);
      g.addColorStop(1, `${color}55`);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    set: (v) => {
      target = v ? 1 : 0;
    },
    destroy: () => raf && cancelAnimationFrame(raf),
  };
}
