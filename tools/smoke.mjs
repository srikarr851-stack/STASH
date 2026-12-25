import { JSDOM } from "jsdom";
import fs from "node:fs";
import path from "node:path";

const html = fs.readFileSync("dist/index.html", "utf8");
const dom = new JSDOM(html, { url: "https://localhost/", pretendToBeVisual: true, runScripts: "outside-only" });
const { window } = dom;

// --- globals the bundle expects ---
global.window = window;
global.document = window.document;
Object.defineProperty(global, "navigator", { value: window.navigator, configurable: true });
global.HTMLElement = window.HTMLElement;
global.Element = window.Element;
global.Node = window.Node;
global.Event = window.Event;
global.PointerEvent = window.Event;
global.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.matchMedia = window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
global.getComputedStyle = window.getComputedStyle.bind(window);
global.localStorage = window.localStorage;
global.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
global.MutationObserver = window.MutationObserver;
global.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
global.CustomEvent = window.CustomEvent;
global.KeyboardEvent = window.KeyboardEvent;
Object.defineProperty(global, "screen", { value: window.screen, configurable: true });
Object.defineProperty(global, "location", { value: window.location, configurable: true });
global.getSelection = () => window.getSelection();

// --- canvas stub ---
const noop = () => {};
const grad = { addColorStop: noop };
function ctx2d() {
  return new Proxy({}, {
    get(t, k) {
      if (k === "canvas") return null;
      if (k === "createLinearGradient" || k === "createRadialGradient") return () => grad;
      if (k === "measureText") return () => ({ width: 42 });
      if (k === "getImageData") return () => ({ data: [] });
      if (k in t) return t[k];
      return noop;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
window.HTMLCanvasElement.prototype.getContext = function () { return ctx2d(); };
window.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,A";
window.scrollTo = () => {};

const errors = [];
window.addEventListener("error", (e) => errors.push(String(e.error || e.message)));
process.on("uncaughtException", (e) => errors.push(String(e.stack || e)));
process.on("unhandledRejection", (e) => errors.push("rejection: " + String(e)));

const assets = fs.readdirSync("dist/assets").filter((f) => f.endsWith(".js") && f.startsWith("index-"));
const file = path.resolve("dist/assets", assets[0]);
const code = fs.readFileSync(file, "utf8");
fs.writeFileSync("/tmp/bundle.mjs", code.replace(/^import[^;]+;$/gm, (m) => m).replace(/[\w./-]+\.css/g, (m) => m));

await import("file://" + file).catch((e) => errors.push("import: " + e.message));

await new Promise((r) => setTimeout(r, 900));

// exercise the UI a bit
const doc = window.document;
const click = (el) => el && el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const q = (s) => doc.querySelector(s);

console.log("screens:", doc.querySelectorAll(".screen").length);
console.log("dock buttons:", doc.querySelectorAll("[data-nav]").length);
console.log("features:", doc.querySelectorAll(".feature").length);
console.log("onboarding present:", !!q(".onboard"));
// onboarding: grant + enter
["overlay","notifications"].forEach((k) => click(doc.querySelector(`[data-act="${k}"]`)));
await new Promise((r) => setTimeout(r, 500));
click(q("[data-cta]"));
await new Promise((r) => setTimeout(r, 600));
console.log("onboarding dismissed:", !q(".onboard"));
click(doc.querySelector('[data-skip]'));
await new Promise((r) => setTimeout(r, 400));
for (const nav of ["studio", "library", "settings", "home"]) {
  click(doc.querySelector(`[data-nav="${nav}"]`));
  await new Promise((r) => setTimeout(r, 250));
}
// studio: switch themes and bump the slider
for (const t of ["orbit", "pet", "liquid"]) {
  click(doc.querySelector(`[data-theme="${t}"]`));
  await new Promise((r) => setTimeout(r, 220));
}
console.log("active theme tab:", q(".theme-tabs button.active")?.dataset.theme);
click(q("[data-theme='pet']"));
click(q("[data-theme='liquid']"));
// settings interactions
click(q("[data-side-val='left']"));
click(q("[data-detect]"));
const range = q('input[type="range"]');
if (range) { range.value = "42"; range.dispatchEvent(new window.Event("input", { bubbles: true })); }
click(q("[data-add]"));
await new Promise((r) => setTimeout(r, 300));
const ta = q("[data-composer]");
if (ta) { ta.value = "hello stash https://example.com"; ta.dispatchEvent(new window.Event("input", { bubbles: true })); }
click(q('.sheet [data-a="ok"]'));
await new Promise((r) => setTimeout(r, 500));
click(doc.querySelector('[data-nav="library"]'));
await new Promise((r) => setTimeout(r, 300));
console.log("stash cards:", doc.querySelectorAll(".stash-card").length);
console.log("toasts:", doc.querySelectorAll(".toast").length);
console.log("ERRORS:", errors.length ? errors.slice(0, 8) : "none");
process.exit(errors.length ? 1 : 0);
