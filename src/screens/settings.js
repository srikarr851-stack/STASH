// Tune — calibration, shelf geometry, feel/physics, honest permission status.
import { h, ICONS, makeToggle, pressable, slider, toast, sheet } from "../ui.js";
import { bridge } from "../native.js";
import { motion } from "../spring.js";
import { burst } from "../fx.js";

export function createSettings(ctx) {
  const { state } = ctx;
  let calib = {
    auraX: state.config.auraX ?? -1,
    auraY: state.config.auraY ?? -1,
    auraSize: state.config.auraSize ?? 38,
    auraThickness: state.config.auraThickness ?? 5,
  };

  const el = h(`<section class="screen">
    <div class="scroll">
      <div class="section-head" style="margin-top:6px">
        <div class="h2">Tune it</div>
        <span class="count">no cloud</span>
      </div>

      <div class="panel" style="border-radius:22px;padding:14px">
        <div class="row" style="border:none;padding:0 0 12px">
          <div class="row-main">
            <div class="row-title">Aura Ring calibration</div>
            <div class="row-sub" data-cutout-info>reading cutout…</div>
          </div>
          <button class="badge lime" data-detect style="cursor:pointer">detect</button>
        </div>
        <div class="cutout-map" data-map>
          <div class="phone-outline"></div>
          <div class="crosshair" style="left:50%;top:0;bottom:0;width:1px"></div>
          <div class="crosshair" style="top:30%;left:0;right:0;height:1px"></div>
          <div class="ring-dot" data-dot></div>
        </div>
        <p class="tiny mt-8">drag the dot over your camera hole. leaves a pill in the corner if you'd rather not bother.</p>
        <div data-calib-sliders></div>
        <div class="row" style="border:none">
          <div class="row-main">
            <div class="row-title">Fallback pill</div>
            <div class="row-sub">shows top-right when no cutout is found</div>
          </div>
          <span data-pill-state class="badge">auto</span>
        </div>
      </div>

      <div class="section-head"><div class="h2">Edge shelf</div></div>
      <div class="panel flat" style="border-radius:22px;padding:6px 14px">
        <div class="slider-row">
          <div class="lab"><span>Handle side</span><b data-side-label>right</b></div>
          <div class="theme-tabs" style="margin-top:0" data-side>
            <button data-side-val="left">left edge</button>
            <button data-side-val="right">right edge</button>
          </div>
        </div>
        <div data-shelf-slider></div>
        <div class="row" style="border:none">
          <div class="row-main">
            <div class="row-title">Hide during media</div>
            <div class="row-sub">best-effort: ring hides when video/music plays</div>
          </div>
          <span data-media-toggle></span>
        </div>
      </div>

      <div class="section-head"><div class="h2">Feel</div></div>
      <div class="panel flat" style="border-radius:22px;padding:6px 14px">
        <div data-effects-sliders></div>
        <div class="row">
          <div class="row-main">
            <div class="row-title">Haptics</div>
            <div class="row-sub">distinct taps: snap · delete · full</div>
          </div>
          <span data-haptics-toggle></span>
        </div>
        <div class="row" style="border:none">
          <div class="row-main">
            <div class="row-title">Reduced motion</div>
            <div class="row-sub">kills springs, keeps the function</div>
          </div>
          <span data-reduced-toggle></span>
        </div>
      </div>

      <div class="section-head"><div class="h2">Permissions</div><span class="count">live</span></div>
      <div class="panel flat" style="border-radius:22px;padding:6px 14px" data-perms></div>

      <div class="section-head"><div class="h2">Service</div></div>
      <div class="panel flat" style="border-radius:22px;padding:6px 14px">
        <div class="row">
          <div class="row-main">
            <div class="row-title" data-svc-title>Service</div>
            <div class="row-sub" data-svc-sub>—</div>
          </div>
          <button class="btn sm" data-svc-restart>Restart</button>
        </div>
        <div class="row" style="border:none">
          <div class="row-main">
            <div class="row-title">What Android won't allow</div>
            <div class="row-sub">
              no lock-screen overlays, no shelf over the notification shade, no reading the clipboard
              from the background. media "hide" is a heuristic, not a guarantee.
            </div>
          </div>
        </div>
      </div>

      <p class="tiny mt-16 center" data-about>Stash 1.0 · com.stash.app · no INTERNET permission</p>
      <div style="height:14px"></div>
    </div>
  </section>`);

  /* -------- aura calibration -------- */
  const map = el.querySelector("[data-map]");
  const dot = el.querySelector("[data-dot]");

  function screenSize() {
    return {
      w: state.status.screenW || window.innerWidth,
      h: state.status.screenH || window.innerHeight,
    };
  }

  function paintDot() {
    const { w, h } = screenSize();
    const x = calib.auraX < 0 ? w / 2 : calib.auraX;
    const y = calib.auraY < 0 ? h * 0.085 : calib.auraY;
    const r = map.getBoundingClientRect();
    dot.style.left = `${(x / w) * r.width}px`;
    dot.style.top = `${(y / h) * r.height}px`;
    dot.style.width = `${Math.max(12, (calib.auraSize / w) * r.width * 2)}px`;
    dot.style.height = `${Math.max(12, (calib.auraSize / w) * r.width * 2)}px`;
    dot.style.margin = `${-Math.max(12, (calib.auraSize / w) * r.width * 2) / 2}px 0 0 ${-Math.max(12, (calib.auraSize / w) * r.width * 2) / 2}px`;
  }

  let dragging = false;
  const setFromEvent = (e) => {
    const r = map.getBoundingClientRect();
    const { w, h } = screenSize();
    const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    calib.auraX = Math.round(px * w);
    calib.auraY = Math.round(py * h);
    paintDot();
  };
  map.addEventListener("pointerdown", (e) => {
    dragging = true;
    map.setPointerCapture?.(e.pointerId);
    setFromEvent(e);
    if (motion.haptics) bridge.haptic("tap");
  });
  map.addEventListener("pointermove", (e) => dragging && setFromEvent(e));
  const endDrag = async () => {
    if (!dragging) return;
    dragging = false;
    await persistCalib();
  };
  map.addEventListener("pointerup", endDrag);
  map.addEventListener("pointercancel", endDrag);

  async function persistCalib() {
    ctx.applyConfig(calib, { silent: true });
    await bridge.saveCalibration(calib).catch(() => {});
    el.querySelector("[data-cutout-info]").textContent = `manual · ${calib.auraX},${calib.auraY} · r${calib.auraSize} · ${calib.auraThickness}px`;
  }

  const calibSliders = el.querySelector("[data-calib-sliders]");
  calibSliders.appendChild(
    slider({
      label: "Ring radius",
      min: 16,
      max: 90,
      value: calib.auraSize,
      format: (v) => `${v} px`,
      onInput: (v) => {
        calib.auraSize = v;
        paintDot();
        persistCalib();
      },
    })
  );
  calibSliders.appendChild(
    slider({
      label: "Stroke weight",
      min: 2,
      max: 14,
      value: calib.auraThickness,
      format: (v) => `${v} px`,
      onInput: (v) => {
        calib.auraThickness = v;
        persistCalib();
      },
    })
  );

  el.querySelector("[data-detect]").addEventListener("click", async () => {
    const res = await bridge.refreshCutout().catch(() => null);
    if (res?.hasCutout && res.cutout) {
      calib.auraX = Math.round(res.cutout.x);
      calib.auraY = Math.round(res.cutout.y);
      calib.auraSize = Math.max(22, Math.round(Math.max(res.cutout.w, res.cutout.h) / 2 + 10));
      paintDot();
      persistCalib();
      toast(`Cutout found at ${calib.auraX}, ${calib.auraY}`, { icon: "FOUND" });
    } else {
      toast("No cutout reported — drag the dot manually", { tone: "pink", duration: 3600 });
    }
  });

  /* -------- shelf -------- */
  const sideBtns = el.querySelectorAll("[data-side-val]");
  function paintSide() {
    sideBtns.forEach((b) => b.classList.toggle("active", b.dataset.sideVal === (state.config.shelfSide || "right")));
    el.querySelector("[data-side-label]").textContent = state.config.shelfSide || "right";
  }
  sideBtns.forEach((b) =>
    b.addEventListener("click", () => {
      ctx.applyConfig({ shelfSide: b.dataset.sideVal });
      state.config.shelfSide = b.dataset.sideVal;
      paintSide();
      if (motion.haptics) bridge.haptic("snap");
      bridge.restartService?.().catch(() => {});
      bridge.notifyServiceUpdate?.().catch(() => {});
      toast(`Handle moved to the ${b.dataset.sideVal} edge`, { icon: "MOVE", duration: 1800 });
    })
  );

  el.querySelector("[data-shelf-slider]").appendChild(
    slider({
      label: "Handle height",
      min: 18,
      max: 72,
      value: state.config.shelfHeight ?? 44,
      format: (v) => `${v}% of screen`,
      onInput: (v) => {
        state.config.shelfHeight = v;
        ctx.applyConfig({ shelfHeight: v }, { silent: true });
        bridge.notifyServiceUpdate?.().catch(() => {});
      },
    })
  );

  const mediaToggle = makeToggle({
    on: state.config.auraHideMedia !== false,
    color: "cyan",
    onChange: (v) => {
      ctx.applyConfig({ auraHideMedia: v });
      bridge.notifyServiceUpdate?.().catch(() => {});
    },
  });
  el.querySelector("[data-media-toggle]").appendChild(mediaToggle.el);

  /* -------- feel -------- */
  const fxSliders = el.querySelector("[data-effects-sliders]");
  fxSliders.appendChild(
    slider({
      label: "Effect intensity",
      min: 0,
      max: 100,
      value: Math.round((state.config.intensity ?? 0.85) * 100),
      format: (v) => `${v}%`,
      onInput: (v) => {
        state.config.intensity = v / 100;
        motion.intensity = v / 100;
        ctx.applyConfig({ intensity: v / 100 }, { silent: true });
      },
    })
  );

  const hapticsToggle = makeToggle({
    on: state.config.haptics !== false,
    onChange: (v) => {
      state.config.haptics = v;
      motion.haptics = v;
      ctx.applyConfig({ haptics: v });
      if (v) bridge.haptic("snap");
    },
  });
  el.querySelector("[data-haptics-toggle]").appendChild(hapticsToggle.el);

  const reducedToggle = makeToggle({
    on: !!state.config.reduced,
    color: "pink",
    onChange: (v) => {
      state.config.reduced = v;
      motion.reduced = v;
      ctx.applyConfig({ reduced: v });
      toast(v ? "Motion calmed down" : "Springs are back", { duration: 1600 });
    },
  });
  el.querySelector("[data-reduced-toggle]").appendChild(reducedToggle.el);

  /* -------- permissions -------- */
  const PERMS = [
    ["overlay", "Display over other apps"],
    ["notifications", "Notifications"],
    ["batteryOpt", "Battery optimisation ignored"],
  ];
  function paintPerms() {
    const host = el.querySelector("[data-perms]");
    const st = state.status;
    host.innerHTML = PERMS.map(([key, label]) => {
      const ok = !!st[key];
      return `<div class="row">
        <span class="pill" style="width:9px;height:9px;border-radius:50%;background:${ok ? "var(--lime)" : "var(--muted-2)"};box-shadow:0 0 0 3px ${ok ? "rgba(198,255,61,.18)" : "rgba(139,139,150,.14)"}"></span>
        <div class="row-main">
          <div class="row-title" style="font-size:14px">${label}</div>
          <div class="row-sub">${ok ? "granted" : "not granted"}</div>
        </div>
        ${ok ? '<span class="badge lime">OK</span>' : `<button class="badge" data-ask="${key}" style="cursor:pointer">open</button>`}
      </div>`;
    }).join("");
    host.querySelectorAll("[data-ask]").forEach((b) =>
      b.addEventListener("click", async () => {
        const key = b.dataset.ask;
        if (key === "overlay") await bridge.requestOverlay();
        if (key === "notifications") await bridge.requestNotifications();
        if (key === "batteryOpt") await bridge.requestBatteryOpt();
        setTimeout(() => ctx.refreshStatus(), 900);
      })
    );
    const svc = state.status.serviceRunning;
    el.querySelector("[data-svc-title]").innerHTML = `Foreground service <span class="badge ${svc ? "lime" : "pink"}">${svc ? "running" : "stopped"}</span>`;
    el.querySelector("[data-svc-sub]").textContent = svc
      ? "all three features share one service · sticky · restarts after reboot"
      : "started when you switch a feature on";
    const info = el.querySelector("[data-cutout-info]");
    if (state.status.hasCutout) {
      const c = state.status.cutout || {};
      info.textContent = `cutout detected · ${Math.round(c.w || 0)}×${Math.round(c.h || 0)} at ${Math.round(c.x || 0)},${Math.round(c.y || 0)}`;
    } else {
      info.textContent = "no cutout on this display · pill fallback active";
    }
    el.querySelector("[data-pill-state]").textContent = state.status.hasCutout ? (calib.auraX < 0 ? "auto cutout" : "manual") : "pill";
  }

  el.querySelector("[data-svc-restart]").addEventListener("click", async () => {
    await bridge.stopService().catch(() => {});
    await new Promise((r) => setTimeout(r, 350));
    await bridge.startService().catch(() => {});
    await ctx.refreshStatus();
    toast("Service restarted", { icon: "OK" });
  });

  paintSide();
  paintDot();
  paintPerms();

  return {
    el,
    onShow() {
      paintPerms();
      paintSide();
      paintDot();
    },
    onHide() {},
    onRefresh() {
      paintPerms();
      paintSide();
      paintDot();
      hapticsToggle.set(state.config.haptics !== false);
      reducedToggle.set(!!state.config.reduced);
      mediaToggle.set(state.config.auraHideMedia !== false);
    },
    onExternalChange() {
      paintPerms();
    },
    destroy() {},
  };
}
