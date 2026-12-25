// Stash library — search, pin, copy, share, swipe-to-delete with undo.
import { h, ICONS, pressable, toast, fmtAgo, sheet } from "../ui.js";
import { bridge } from "../native.js";
import { springOn, motion } from "../spring.js";
import { burst, crumple } from "../fx.js";

const TYPE_MARK = { text: "T", link: "↗", image: "▣" };
const FILTERS = [
  ["all", "everything"],
  ["text", "text"],
  ["link", "links"],
  ["image", "images"],
  ["pinned", "pinned"],
];

export function createLibrary(ctx) {
  const { state } = ctx;
  let filter = "all";
  let query = "";

  const el = h(`<section class="screen">
    <div class="scroll">
      <div class="section-head" style="margin-top:6px">
        <div class="h2">Your stash</div>
        <span class="count" data-count>0 things</span>
      </div>

      <div class="search-wrap">
        ${ICONS.search}
        <input type="text" placeholder="search your stash…" data-search autocomplete="off" spellcheck="false" />
        <button class="badge" data-add style="cursor:pointer">${ICONS.plus.replace("<svg", '<svg style="width:12px;height:12px"')} add</button>
      </div>

      <div class="filters" data-filters>
        ${FILTERS.map(([id, label]) => `<button class="chip ${id === filter ? "active" : ""}" data-filter="${id}">${label}</button>`).join("")}
      </div>

      <div class="stash-list mt-12" data-list></div>
      <p class="tiny mt-16 center">tap = copy · swipe left = delete · press &amp; hold = share out</p>
      <div style="height:12px"></div>
    </div>
  </section>`);

  const list = el.querySelector("[data-list]");
  const countEl = el.querySelector("[data-count]");

  function visibleItems() {
    const q = query.trim().toLowerCase();
    return state.items
      .filter((it) => {
        if (filter === "pinned" && !it.pinned) return false;
        if (filter !== "all" && filter !== "pinned" && it.type !== filter) return false;
        if (!q) return true;
        return `${it.text || ""} ${it.url || ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt);
  }

  function card(item, index) {
    const isUrl = item.type === "link";
    const label = isUrl ? item.url || item.text : item.text;
    const thumb = item.thumb ? `<img class="thumb" src="${item.thumb}" alt="" />` : "";
    const node = h(`<div class="stash-card ${item.pinned ? "pinned" : ""}" data-type="${item.type}" data-id="${item.id}">
        <div class="swipe-hint"></div>
        <div class="del-label">release to delete</div>
        <div class="type-mark">${TYPE_MARK[item.type] || "T"}</div>
        <div class="body">
          <div class="text ${isUrl ? "url" : ""}">${escapeHtml(label || "")}</div>
          <div class="meta">
            <span>${item.type}</span>
            <span>·</span>
            <span>${fmtAgo(item.createdAt)}</span>
            ${item.pinned ? '<span class="badge lime" style="padding:2px 5px">pinned</span>' : ""}
          </div>
        </div>
        ${thumb}
        <button class="pin ${item.pinned ? "on" : ""}" aria-label="pin">${ICONS.pin}</button>
      </div>`);

    // cascade in with spring
    const enter = springOn({
      from: 0,
      to: 1,
      stiffness: 260,
      damping: 24,
      onUpdate: (v) => {
        node.style.opacity = String(v);
        node.style.transform = `translateY(${(1 - v) * 18}px) scale(${0.96 + v * 0.04})`;
      },
    });

    // pin
    node.querySelector(".pin").addEventListener("click", async (e) => {
      e.stopPropagation();
      item.pinned = !item.pinned;
      node.classList.toggle("pinned", item.pinned);
      const pinBtn = node.querySelector(".pin");
      pinBtn.classList.toggle("on", item.pinned);
      if (motion.haptics) bridge.haptic("snap");
      const r = pinBtn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { color: "lime", count: 8, speed: 130 });
      await bridge.setPinned(item.id, item.pinned).catch(() => {});
      toast(item.pinned ? "Pinned to the top" : "Unpinned", { duration: 1600 });
      setTimeout(() => render(), 220);
    });

    // copy on tap
    node.addEventListener("click", async (e) => {
      if (e.target.closest(".pin")) return;
      if (node.dataset.swiped === "1") {
        delete node.dataset.swiped;
        return;
      }
      const r = node.getBoundingClientRect();
      burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, { color: item.type === "link" ? "cyan" : "lime", count: 9, speed: 160 });
      if (item.type === "image") {
        await bridge.shareItem(item.id).catch(() => {});
        toast("Image sent to the share sheet", { icon: "IMG" });
        return;
      }
      await bridge.copyText(label || "").catch(() => {});
      if (motion.haptics) bridge.haptic("snap");
      toast(isUrl ? "Link copied" : "Copied to clipboard", { icon: "COPY", duration: 1800 });
    });

    // share on long press
    let holdTimer = null;
    node.addEventListener("pointerdown", () => {
      holdTimer = setTimeout(async () => {
        holdTimer = null;
        if (motion.haptics) bridge.haptic("delete");
        const res = await bridge.shareItem(item.id).catch(() => ({ ok: false }));
        toast(res?.ok === false ? "Nothing to share out" : "Share sheet opened", { icon: "OUT", duration: 1800 });
      }, 520);
    });
    ["pointerup", "pointercancel", "pointerleave", "pointermove"].forEach((ev) => node.addEventListener(ev, () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }));

    // horizontal swipe to delete
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dragging = false;
    let decided = null;
    node.addEventListener("pointerdown", (e) => {
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dragging = true;
      decided = null;
      node.style.transition = "none";
    });
    node.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const mx = e.clientX - startX;
      const my = e.clientY - startY;
      if (decided === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) decided = Math.abs(mx) > Math.abs(my) * 1.2 ? "x" : "y";
      if (decided !== "x") return;
      dx = Math.min(0, mx);
      node.style.transform = `translateX(${dx}px) rotate(${dx * 0.008}deg)`;
      const hint = node.querySelector(".swipe-hint");
      const del = node.querySelector(".del-label");
      const p = Math.min(1, -dx / 110);
      hint.style.opacity = String(p);
      del.style.opacity = String(Math.max(0, p - 0.35) / 0.65);
    });
    const finish = async (e) => {
      if (!dragging) return;
      dragging = false;
      node.style.transition = "";
      if (decided === "x" && Math.abs(dx) > 12) node.dataset.swiped = "1";
      if (decided === "x" && dx < -96) {
        removeItem(item, node);
        return;
      }
      springOn({
        from: dx,
        to: 0,
        stiffness: 380,
        damping: 22,
        onUpdate: (v) => (node.style.transform = `translateX(${v}px)`),
      });
      node.querySelector(".swipe-hint").style.opacity = "0";
      node.querySelector(".del-label").style.opacity = "0";
    };
    node.addEventListener("pointerup", finish);
    node.addEventListener("pointercancel", finish);

    return node;
  }

  async function removeItem(item, node) {
    const rect = node.getBoundingClientRect();
    crumple(rect, "pink");
    if (motion.haptics) bridge.haptic("delete");
    node.style.pointerEvents = "none";
    springOn({
      from: 0,
      to: 1,
      stiffness: 300,
      damping: 26,
      onUpdate: (v) => {
        node.style.opacity = String(1 - v);
        node.style.transform = `translateX(${-40 - v * 60}px) scale(${1 - v * 0.18}) rotate(${v * -4}deg)`;
      },
      onComplete: () => {
        node.remove();
        updateCount();
        if (!list.children.length) render();
      },
    });
    state.items = state.items.filter((i) => i.id !== item.id);
    updateCount();
    await bridge.deleteItem(item.id).catch(() => {});
    toast("Deleted", {
      tone: "pink",
      icon: "BYE",
      action: "UNDO",
      duration: 5000,
      onAction: async () => {
        const restored = await bridge
          .addItem({ type: item.type, text: item.text, url: item.url })
          .catch(() => null);
        await ctx.refreshStatus();
        render();
        toast("Back where it belongs", { icon: "OK", duration: 1600 });
      },
    });
  }

  function updateCount() {
    const n = state.items.length;
    countEl.textContent = `${n} thing${n === 1 ? "" : "s"}`;
  }

  function render() {
    const items = visibleItems();
    list.innerHTML = "";
    if (!items.length) {
      const empty = h(`<div class="empty">
          <div class="big">${state.items.length ? "🔍" : "🗂"}</div>
          <p>${state.items.length ? "Nothing matches that. Try a shorter word." : "Empty shelf. Share something into Stash, paste a link, or add one below."}</p>
        </div>`);
      list.appendChild(empty);
    } else {
      items.forEach((it, i) => list.appendChild(card(it, i)));
    }
    updateCount();
  }

  // search
  const search = el.querySelector("[data-search]");
  search.addEventListener("input", () => {
    query = search.value;
    render();
  });

  el.querySelector("[data-filters]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    filter = b.dataset.filter;
    el.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("active", x === b));
    render();
    if (motion.haptics) bridge.haptic("tap");
  });

  el.querySelector("[data-add]").addEventListener("click", () => {
    let text = "";
    const s = sheet({
      title: "New stash",
      body: `<div class="search-wrap" style="margin-bottom:10px;align-items:flex-start">
          <textarea data-composer placeholder="paste a link, a thought, a recipe…" rows="4"
            style="flex:1;background:none;border:none;outline:none;resize:none;font-size:14.5px;line-height:1.5"></textarea>
        </div>
        <div class="tiny">stored in a private file on this phone</div>`,
      confirm: "Stash it",
      cancel: "Cancel",
      onConfirm: async () => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const isUrl = /^https?:\/\//i.test(trimmed);
        await bridge.addItem({ type: isUrl ? "link" : "text", text: trimmed, url: isUrl ? trimmed : "" });
        await ctx.refreshStatus();
        render();
        toast("Stashed", { icon: "NEW" });
      },
    });
    const ta = document.querySelector("[data-composer]");
    ta?.addEventListener("input", () => (text = ta.value));
    setTimeout(() => ta?.focus(), 320);
  });

  return {
    el,
    onShow() {
      render();
    },
    onHide() {},
    onRefresh() {
      const active = document.activeElement;
      if (active === search) {
        updateCount();
        return;
      }
      render();
    },
    destroy() {},
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
