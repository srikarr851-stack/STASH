// Onboarding — live permission status, then straight into the app.
import { h, ICONS, LOGO_SVG, pressable, toast } from "../ui.js";
import { springOn, springStyle } from "../spring.js";
import { burst } from "../fx.js";
import { motion } from "../spring.js";

export function createOnboarding(ctx, { onDone }) {
  const { bridge, state } = ctx;

  const el = h(`<div class="onboard">
    <div class="scroll">
      <div class="hero-logo">${LOGO_SVG.replace('class="brand-mark"', 'class="brand-mark" style="width:112px;height:112px"')}</div>
      <div class="center">
        <span class="badge lime sticker">v1.0 · on-device</span>
        <h1 class="h1" style="margin-top:14px">Charge like it's<br/>a whole event.</h1>
        <p class="sub" style="margin-top:10px;max-width:330px;margin-inline:auto">
          A charging animation that lands, a battery ring around your camera, and a shelf on the edge
          of your screen. Three superpowers, one thin app.
        </p>
      </div>

      <div class="section-head"><div class="h2">Unlock the good stuff</div><span class="count" data-count>0/2</span></div>
      <div class="perm-list" data-perms>
        <div class="perm" data-perm="overlay" data-ok="false">
          <span class="pill"></span>
          <div class="pm-main">
            <div class="pm-title">Draw over other apps</div>
            <div class="pm-sub" data-sub>Needed for the ring, the drop and the shelf</div>
          </div>
          <button class="pm-act" data-act="overlay">Grant</button>
        </div>
        <div class="perm" data-perm="notifications" data-ok="false">
          <span class="pill"></span>
          <div class="pm-main">
            <div class="pm-title">Notifications</div>
            <div class="pm-sub" data-sub>One quiet row so the service stays alive</div>
          </div>
          <button class="pm-act" data-act="notifications">Allow</button>
        </div>
        <div class="perm" data-perm="batteryOpt" data-ok="false">
          <span class="pill"></span>
          <div class="pm-main">
            <div class="pm-title">Ignore battery optimisation <span class="badge">optional</span></div>
            <div class="pm-sub" data-sub>Keeps overlays alive on aggressive phones</div>
          </div>
          <button class="pm-act" data-act="batteryOpt">Open</button>
        </div>
      </div>

      <div class="panel flat mt-16" style="border-radius:20px">
        <div class="row" style="border:none;padding:4px 0">
          <div class="pm-main">
            <div class="row-title"><span style="display:inline-flex;width:16px;height:16px;color:#C6FF3D;vertical-align:-3px;margin-right:6px">${ICONS.shield}</span> Nothing leaves this phone</div>
            <div class="row-sub">No INTERNET permission. No accessibility service. No analytics. Your stash lives in a private folder.</div>
          </div>
        </div>
        <div class="row" style="border:none;padding:4px 0">
          <div class="pm-main">
            <div class="row-title">Overlays, honestly</div>
            <div class="row-sub">Android blocks overlays on the lock screen and the notification shade. Everything else is fair game.</div>
          </div>
        </div>
      </div>
      <div style="height:16px"></div>
    </div>

    <div class="stack gap-8" style="flex:none;padding-top:12px">
      <button class="btn primary wide" data-cta>LIGHT IT UP</button>
      <button class="btn ghost wide sm" data-skip>skip · look around first</button>
    </div>
  </div>`);

  const permEls = {};
  el.querySelectorAll(".perm").forEach((p) => (permEls[p.dataset.perm] = p));

  function paint() {
    const st = state.status;
    const items = [
      ["overlay", st.overlay],
      ["notifications", st.notifications],
      ["batteryOpt", st.batteryOpt],
    ];
    let count = 0;
    for (const [key, ok] of items) {
      const node = permEls[key];
      if (!node) continue;
      const isOptional = key === "batteryOpt";
      node.dataset.ok = ok ? "true" : isOptional ? "optional" : "false";
      const btn = node.querySelector(".pm-act");
      if (ok) {
        btn.textContent = "Done";
        btn.style.opacity = "0.55";
        if (key !== "batteryOpt") count++;
      } else {
        btn.textContent = key === "overlay" ? "Grant" : key === "notifications" ? "Allow" : "Open";
        btn.style.opacity = "1";
      }
      const sub = node.querySelector("[data-sub]");
      if (key === "overlay" && st.platform !== "web") {
        sub.textContent = ok ? "Granted — overlays are go" : "Needed for the ring, the drop and the shelf";
      }
      if (key === "notifications" && st.platform !== "web") {
        sub.textContent = ok ? "Granted — the service can breathe" : "One quiet row so the service stays alive";
      }
    }
    el.querySelector("[data-count]").textContent = `${count}/2`;
    const cta = el.querySelector("[data-cta]");
    if (st.overlay && st.notifications) cta.textContent = "ENTER STASH";
    else if (st.overlay) cta.textContent = "ALLOW NOTIFICATIONS";
    else cta.textContent = "LIGHT IT UP";

    if (st.platform === "web") {
      permEls.notifications.querySelector("[data-sub]").textContent = "Preview mode — permissions are simulated in the browser";
    }
  }

  async function refresh() {
    await ctx.refreshStatus();
    paint();
  }

  el.querySelectorAll("[data-act]").forEach((btn) => {
    pressable(btn, {
      onPress: async () => {
        const kind = btn.dataset.act;
        if (motion.haptics) bridge.haptic("tap");
        try {
          if (kind === "overlay") await bridge.requestOverlay();
          if (kind === "notifications") await bridge.requestNotifications();
          if (kind === "batteryOpt") await bridge.requestBatteryOpt();
        } catch (e) {
          toast("Couldn't open that setting", { tone: "pink" });
        }
        setTimeout(refresh, 700);
      },
    });
  });

  const cta = el.querySelector("[data-cta]");
  pressable(cta, {
    color: "lime",
    onPress: async () => {
      try {
        await ctx.refreshStatus();
        const st = state.status;
        if (!st.overlay) {
          await bridge.requestOverlay();
          toast("Flip the Stash switch, then come back", { duration: 4200 });
          setTimeout(refresh, 900);
          return;
        }
        if (!st.notifications) {
          await bridge.requestNotifications();
          setTimeout(refresh, 700);
          return;
        }
        await bridge.startService();
        await ctx.refreshStatus();
        if (motion.haptics) bridge.haptic("full");
        burst(window.innerWidth / 2, window.innerHeight * 0.68, { color: "lime", count: 26, speed: 340, shape: "tri" });
        onDone();
      } catch (e) {
        toast(String(e?.message || e), { tone: "pink" });
      }
    },
  });

  pressable(el.querySelector("[data-skip]"), { color: "cyan", onPress: () => onDone() });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") setTimeout(refresh, 350);
  });

  // entrance
  const heroLogo = el.querySelector(".hero-logo svg");
  const s = springStyle(heroLogo, { scale: 0.6, opacity: 0, rotate: -8 });
  s.set("scale", 1, { stiffness: 260, damping: 13 });
  s.set("opacity", 1, { stiffness: 320, damping: 26 });
  s.set("rotate", 0, { stiffness: 200, damping: 14 });
  const cards = el.querySelectorAll(".perm");
  cards.forEach((c, i) => {
    const cs = springStyle(c, { x: -22, opacity: 0 });
    setTimeout(() => {
      cs.set("x", 0, { stiffness: 300, damping: 20 });
      cs.set("opacity", 1, { stiffness: 320, damping: 28 });
    }, 90 + i * 70);
  });

  refresh();
  paint();

  return { el, destroy: () => s.done() };
}
