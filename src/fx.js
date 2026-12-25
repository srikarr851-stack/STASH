// fx.js — global particle canvas: touch sparks, ripples, confetti, crumple bursts.
import { motion } from "./spring.js";

const COLORS = { lime: "#C6FF3D", pink: "#FF3D9A", cyan: "#3DF5FF", amber: "#FFB03D", white: "#F4F4F6" };

let canvas = null;
let ctx = null;
let dpr = 1;
let particles = [];
let rings = [];
let running = false;
let raf = null;
let lastT = 0;

export function initFx() {
  canvas = document.getElementById("fx-canvas");
  if (!canvas) return;
  ctx = canvas.getContext("2d");
  resize();
  window.addEventListener("resize", resize);
}

function resize() {
  if (!canvas) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}

function ensure() {
  if (running) return;
  running = true;
  lastT = 0;
  raf = requestAnimationFrame(tick);
}

function tick(t) {
  if (!lastT) lastT = t;
  const dt = Math.min((t - lastT) / 1000, 1 / 24);
  lastT = t;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const drag = Math.pow(0.0025, dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.vx *= Math.pow(p.drag, dt);
    p.vy *= Math.pow(p.drag, dt);
    if (p.spin) p.rot += p.spin * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const a = Math.min(1, p.life / p.fade);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === "spark") {
      ctx.fillRect(-p.size * 0.5, -0.9, p.size, 1.8);
    } else if (p.shape === "rect") {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * p.tall);
    } else if (p.shape === "dot") {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.62, p.size * 0.7);
      ctx.lineTo(-p.size * 0.62, p.size * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      rings.splice(i, 1);
      continue;
    }
    const p = 1 - r.life / r.max;
    const radius = r.from + (r.to - r.from) * (1 - Math.pow(1 - p, 2.4));
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(0.6, 2.2 * (1 - p));
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (particles.length || rings.length) raf = requestAnimationFrame(tick);
  else {
    running = false;
    raf = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

const inten = () => (motion.reduced ? 0 : 0.35 + motion.intensity * 1.15);

export function burst(x, y, { color = "lime", count = 10, speed = 260, gravity = 620, shape = "spark", spread = Math.PI * 2, angle = 0 } = {}) {
  if (!ctx || motion.reduced) return;
  const n = Math.round(count * inten());
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.45 + Math.random() * 0.9);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      g: gravity,
      drag: 0.16,
      life: 0.36 + Math.random() * 0.5,
      fade: 0.42,
      size: 2.5 + Math.random() * 5,
      tall: 0.55 + Math.random() * 0.6,
      color: COLORS[color] || color,
      shape,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 12,
    });
  }
  ensure();
}

export function ripple(x, y, { color = "lime", from = 6, to = 64, life = 0.42 } = {}) {
  if (!ctx || motion.reduced) return;
  rings.push({ x, y, from, to: to * (0.7 + motion.intensity * 0.7), life, max: life, color: COLORS[color] || color });
  ensure();
}

export function confetti(originY = window.innerHeight * 0.32) {
  if (!ctx || motion.reduced) return;
  const palette = ["lime", "pink", "cyan", "white", "amber"];
  const w = window.innerWidth;
  for (let i = 0; i < Math.round(90 * inten()); i++) {
    particles.push({
      x: w * (0.12 + Math.random() * 0.76),
      y: originY + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 340,
      vy: -180 - Math.random() * 300,
      g: 780,
      drag: 0.5,
      life: 1.5 + Math.random() * 1.1,
      fade: 1.1,
      size: 4 + Math.random() * 7,
      tall: 0.4 + Math.random() * 0.7,
      color: COLORS[palette[i % palette.length]],
      shape: Math.random() > 0.55 ? "tri" : "rect",
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 16,
    });
  }
  ensure();
}

/** dissolve a DOM rect into particles (card delete) */
export function crumple(rect, color = "pink") {
  if (!ctx) return;
  const n = motion.reduced ? 0 : Math.round(22 * inten() + 6);
  for (let i = 0; i < n; i++) {
    particles.push({
      x: rect.left + Math.random() * rect.width,
      y: rect.top + Math.random() * rect.height,
      vx: (Math.random() - 0.5) * 190,
      vy: (Math.random() - 0.7) * 170,
      g: 900,
      drag: 0.4,
      life: 0.45 + Math.random() * 0.55,
      fade: 0.4,
      size: 2 + Math.random() * 4.5,
      tall: 0.6 + Math.random(),
      color: COLORS[color] || color,
      shape: "rect",
      rot: Math.random() * 3,
      spin: (Math.random() - 0.5) * 14,
    });
  }
  rings.push({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, from: 4, to: 90, life: 0.34, max: 0.34, color: COLORS[color] });
  ensure();
}

export function stopFx() {
  particles = [];
  rings = [];
}
