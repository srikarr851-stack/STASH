// spring.js — tiny spring physics engine for the whole UI.
// Semi-implicit Euler, dt clamped, rests when velocity & displacement are tiny.

export const motion = {
  intensity: 0.85, // 0..1 — effect intensity from settings
  reduced: false, // reduced motion preference
  haptics: true,
};

const active = new Set();
let raf = null;
let last = 0;

function loop(t) {
  if (!last) last = t;
  let dt = (t - last) / 1000;
  last = t;
  if (dt > 1 / 24) dt = 1 / 24; // tab-switch guard
  for (const s of active) {
    if (!s.step(dt)) active.delete(s);
  }
  if (active.size) raf = requestAnimationFrame(loop);
  else {
    raf = null;
    last = 0;
  }
}

function kick() {
  if (raf == null) {
    last = 0;
    raf = requestAnimationFrame(loop);
  }
}

/**
 * springOn({from,to,stiffness,damping,mass,onUpdate,onComplete}) -> handle
 * handle.to(v) retargets while running (velocity is preserved: that's the point)
 */
export function springOn({
  from = 0,
  to = 1,
  stiffness = 240,
  damping = 20,
  mass = 1,
  velocity = 0,
  onUpdate,
  onComplete,
} = {}) {
  const s = {
    target: to,
    value: from,
    v: velocity,
    k: stiffness,
    c: damping,
    m: mass,
    onUpdate,
    onComplete,
    cancelled: false,
    step(dt) {
      if (this.cancelled) return false;
      if (motion.reduced) {
        this.value = this.target;
        this.v = 0;
        this.onUpdate?.(this.value, this);
        this.onComplete?.(this.value);
        return false;
      }
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const f = -this.k * (this.value - this.target) - this.c * this.v;
        this.v += (f / this.m) * h;
        this.value += this.v * h;
      }
      this.onUpdate?.(this.value, this);
      const resting = Math.abs(this.v) < 0.02 && Math.abs(this.value - this.target) < 0.0015;
      if (resting) {
        this.value = this.target;
        this.v = 0;
        this.onUpdate?.(this.value, this);
        this.onComplete?.(this.value);
        return false;
      }
      return true;
    },
    to(v) {
      this.target = v;
      kick();
      return this;
    },
    cancel() {
      this.cancelled = true;
      return this;
    },
  };
  active.add(s);
  kick();
  return s;
}

/** Spring a CSS transform on an element: scale, x, y, rotate, opacity combined. */
export function springStyle(el, initial, opts = {}) {
  const state = { scale: 1, x: 0, y: 0, rotate: 0, opacity: 1, ...initial };
  const write = () => {
    el.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.scale}) rotate(${state.rotate}deg)`;
    el.style.opacity = String(state.opacity);
  };
  const handles = {};
  const api = {
    state,
    write,
    set(key, value, over = {}) {
      handles[key]?.cancel();
      handles[key] = springOn({
        from: state[key],
        to: value,
        stiffness: opts.stiffness ?? 300,
        damping: opts.damping ?? 24,
        mass: opts.mass ?? 1,
        onUpdate: (v) => {
          state[key] = v;
          write();
        },
        ...over,
      });
      return api;
    },
    snap(key, value) {
      handles[key]?.cancel();
      state[key] = value;
      write();
    },
    done() {
      Object.values(handles).forEach((h) => h.cancel());
    },
  };
  write();
  return api;
}

/** Stagger helper: returns delay ms for index i. */
export function stagger(i, base = 42) {
  return motion.reduced ? 0 : i * base;
}

export function prefersReduced() {
  return motion.reduced || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** cubic-bezier sampler for CSS-ish easing when needed */
export function bezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 14; i++) {
      const sx = sampleX(t);
      if (Math.abs(sx - x) < 1e-4) break;
      if (sx < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

export const ease = {
  outBack: bezier(0.34, 1.56, 0.64, 1),
  outExpo: bezier(0.16, 1, 0.3, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
};
