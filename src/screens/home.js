// Home — battery ring hero, one switch per superpower, quick actions.
import { h, ICONS, pressable, makeToggle, toast, levelBucket } from "../ui.js";
import { bridge } from "../native.js";
import { springOn, motion } from "../spring.js";
import { mountAuraRing, levelColor } from "../previews.js";
import { burst, confetti } from "../fx.js";

function odometer(host, digits = 3) {
  host.innerHTML = Array.from({ length: digits }, () => `<span class="digit-roll"><span class="strip">${Array.from({ length: 10 }, (_, i) => `<i>${i}</i>`).join("")}</span></span>`).join("");
  const strips = [...host.querySelectorAll(".strip")];
  const shown = new Array(digits).fill(0);
  return {
    set(value) {
      const str = String(Math.max(0, Math.min(999, Math.round(value)))).padStart(digits, "0");
      [...str].forEach((ch, i) => {
        const d = Number(ch);
        const from = shown[i];
        shown[i] = d;
        const strip = strips[i];
        // shortest roll path
        let delta = d - from;
        if (delta > 5) delta -= 10;
        if (delta < -5) delta += 10;
        const startOffset = (from % 10) * 1;
        springOn({
          from: 0,
          to: delta,
          stiffness: 220,
          damping: 22,
          onUpdate: (v) => {
            strip.style.transform = `translateY(${-(startOffset + v) * 1}em)`;
          },
          onComplete: () => {
            strip.style.transform = `translateY(${-d}em)`;
          },
        });
      });
    },
  };
}

export function createHome(ctx) {
  const { state } = ctx;

  const el = h(`<section class="screen">
    <div class="scroll">
      <div class="aura-hero">
        <div class="ghost-ring"></div>
        <div class="ring-wrap"><canvas></canvas></div>
        <div class="aura-meta">
          <div class="eyebrow" data-state>BATTERY</div>
          <div class="h1" style="display:flex;align-items:flex-end;gap:2px">
            <span data-digits style="font-family:var(--mono);font-size:32px;font-weight:600;letter-spacing:-0.05em;display:flex"></span>
            <span style="font-family:var(--mono);font-size:13px;color:var(--muted);margin-bottom:6px">%</span>
          </div>
          <div class="state" data-mood>ring is drawing around the cutout</div>
        </div>
      </div>

      <div class="section-head"><div class="h2">Superpowers</div><span class="count" data-active-count>0/3 on</span></div>
      <div data-features></div>

      <div class="section-head"><div class="h2">Quick hits</div><span class="count">no menus</span></div>
      <div class="panel flat" style="border-radius:22px;padding:12px">
        <div class="row" style="padding:10px 2px">
          <div class="icon-chip" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center;border:1px solid var(--line);background:#121217;color:var(--lime)">${ICONS.bolt}</div>
          <div class="row-main"><div class="row-title">Juice Drop preview</div><div class="row-sub">runs the real overlay · 2.5s</div></div>
          <button class="btn sm" data-act="preview">Play</button>
        </div>
        <div class="row" style="padding:10px 2px">
          <div class="icon-chip" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center;border:1px solid var(--line);background:#121217;color:var(--cyan)">${ICONS.shelf}</div>
          <div class="row-main"><div class="row-title">Open the shelf</div><div class="row-sub">or swipe the edge handle</div></div>
          <button class="btn sm" data-act="shelf">Open</button>
        </div>
        <div class="row" style="padding:10px 2px">
          <div class="icon-chip" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center;border:1px solid var(--line);background:#121217;color:var(--pink)">${ICONS.paste}</div>
          <div class="row-main"><div class="row-title">Paste clipboard</div><div class="row-sub">grabs it while the app is open</div></div>
          <button class="btn sm" data-act="paste">Grab</button>
        </div>
      </div>

      <div class="panel flat mt-12" data-perm-nudge style="border-radius:20px;display:none">
        <div class="row" style="border:none;padding:4px 0">
          <div class="row-main">
            <div class="row-title"><span class="badge pink">overlay off</span> Nothing can draw yet</div>
            <div class="row-sub">Android needs "Display over other apps". One switch, two taps.</div>
          </div>
          <button class="btn sm pink" data-act="fix-perm">Fix</button>
        </div>
      </div>

      <p class="tiny mt-16" style="text-align:center">stashed on this phone only · no network · no tracking</p>
      <div style="height:10px"></div>
    </div>
  </section>`);

  const digitsHost = el.querySelector("[data-digits]");
  const odo = odometer(digitsHost, 3);
  const mood = el.querySelector("[data-mood]");
  const stateLabel = el.querySelector("[data-state]");
  const ringCanvas = el.querySelector(".ring-wrap canvas");
  const ring = mountAuraRing(ringCanvas, { level: state.battery.level, charging: state.battery.charging });

  const FEATURES = [
    {
      key: "juice",
      title: "Juice Drop",
      sub: "full-screen charge animation → shrinks into the ring",
      accent: "var(--lime)",
      color: "lime",
      icon: ICONS.bolt,
    },
    {
      key: "aura",
      title: "Aura Ring",
      sub: "battery ring hugging the camera cutout",
      accent: "var(--cyan)",
      color: "cyan",
      icon: ICONS.ring,
    },
    {
      key: "shelf",
      title: "Edge Shelf",
      sub: "swipe the handle · text, links, images",
      accent: "var(--pink)",
      color: "pink",
      icon: ICONS.shelf,
    },
  ];

  const featHost = el.querySelector("[data-features]");
  const toggles = {};
  for (const f of FEATURES) {
    const card = h(`<div class="feature" data-on="${!!state.config[f.key]}" style="--accent:${f.accent}">
        <div class="icon-chip">${f.icon}</div>
        <div class="ft-main">
          <div class="ft-title">${f.title}</div>
          <div class="ft-sub">${f.sub}</div>
        </div>
      </div>`);
    const t = makeToggle({
      on: !!state.config[f.key],
      color: f.color,
      onChange: async (v) => {
        card.dataset.on = String(v);
        await ctx.applyConfig({ [f.key]: v });
        try {
          await bridge.setFeature(f.key, v);
          await ctx.refreshStatus();
        } catch (e) {
          toast("Switch didn't stick", { tone: "pink" });
        }
        paintActive();
        if (v) {
          const r = card.getBoundingClientRect();
          burst(r.right - 40, r.top + r.height / 2, { color: f.color, count: 12, speed: 190 });
        }
      },
    });
    toggles[f.key] = t;
    card.appendChild(t.el);
    card.addEventListener("click", (e) => {
      if (e.target.closest(".toggle")) return;
      t.el.click();
    });
    featHost.appendChild(card);
  }

  function paintActive() {
    const on = FEATURES.filter((f) => state.config[f.key]).length;
    el.querySelector("[data-active-count]").textContent = `${on}/3 on`;
  }

  function paintBattery() {
    const { level, charging } = state.battery;
    odo.set(level);
    ring.setLevel(level);
    ring.setCharging(charging);
    const col = levelColor(level);
    stateLabel.textContent = charging ? "CHARGING NOW" : "ON BATTERY";
    stateLabel.style.color = col;
    const words = {
      high: level >= 100 ? "full tank, let's celebrate" : "comfy zone · lime",
      mid: "cruising · amber ring",
      low: "low juice · ring goes pink",
    };
    mood.textContent = charging ? `pulling ${level}% and climbing` : words[levelBucket(level)];
    mood.style.color = "var(--muted)";
  }

  const nudge = el.querySelector("[data-perm-nudge]");
  function paintPerms() {
    const missing = !state.status.overlay;
    nudge.style.display = missing ? "block" : "none";
  }

  el.querySelector('[data-act="preview"]').addEventListener("click", async (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { color: "lime", count: 12 });
    const res = await bridge.preview(state.config.theme).catch(() => ({ ok: false }));
    if (!res?.ok) toast(state.status.overlay ? "Service is off — flip a switch first" : "Overlay permission needed", { tone: "pink" });
  });
  el.querySelector('[data-act="shelf"]').addEventListener("click", async (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { color: "pink", count: 12 });
    const res = await bridge.openShelf?.().catch(() => ({ ok: false }));
    if (res && res.ok === false) toast("Turn on the Edge Shelf first", { tone: "pink" });
  });
  el.querySelector('[data-act="paste"]').addEventListener("click", async () => {
    const r = await bridge.readClipboard().catch(() => ({ text: "" }));
    const text = (r?.text || "").trim();
    if (!text) {
      toast("Clipboard is empty (Android blocks reads in the background)", { tone: "pink", duration: 4000 });
      return;
    }
    const isUrl = /^https?:\/\//i.test(text);
    await bridge.addItem({ type: isUrl ? "link" : "text", text, url: isUrl ? text : "" });
    await ctx.refreshStatus();
    toast("Stashed from clipboard", { icon: "NEW" });
    if (motion.haptics) bridge.haptic("snap");
  });
  el.querySelector('[data-act="fix-perm"]').addEventListener("click", async () => {
    await bridge.requestOverlay().catch(() => {});
    toast("Flip the switch for Stash, then come back", { duration: 4200 });
  });
  el.querySelector('[data-act="preview"]').addEventListener("dblclick", () => confetti());

  return {
    el,
    onShow() {
      paintBattery();
      paintActive();
      paintPerms();
    },
    onHide() {},
    onRefresh() {
      paintBattery();
      paintActive();
      paintPerms();
      for (const f of FEATURES) toggles[f.key].set(!!state.config[f.key]);
      for (const f of FEATURES) el.querySelectorAll(".feature").forEach((c, i) => (c.dataset.on = String(!!state.config[FEATURES[i].key])));
    },
    destroy() {
      ring.destroy();
    },
  };
}
