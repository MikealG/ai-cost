import {
  compact,
  money,
  planFor,
  rate,
  readPoints,
  tone,
  type Catalog,
} from "./model.ts";
import { read, subscribe } from "./store.ts";

const selector =
  'button[data-slot="generator-submit"][data-appearance="credit"]';
const badges = new Map<HTMLButtonElement, HTMLSpanElement>();
const colors = { green: "#00694b", amber: "#995100", red: "#bd2540" };
const backgrounds = { green: "#dbf9e9", amber: "#fff1cc", red: "#ffe4e9" };

function makeBadge(button: HTMLButtonElement) {
  const host = document.createElement("span");
  host.className = "nodrag nopan";
  host.dataset.aiCost = "";
  host.style.cssText =
    "display:inline-flex;flex-shrink:0;margin-right:6px;cursor:help";
  const root = host.attachShadow({ mode: "open" });
  const amount = document.createElement("span");
  amount.style.cssText =
    "font:600 12px/24px system-ui;white-space:nowrap;border-radius:8px;padding:0 7px";
  const tip = document.createElement("div");
  tip.popover = "manual";
  tip.style.cssText =
    "position:fixed;inset:auto;margin:0;background:#152338;color:white;padding:12px 16px;white-space:pre;font:13px/1.9 system-ui;border-radius:12px;border:0;box-shadow:0 8px 28px #0003;pointer-events:none";
  root.append(amount, tip);
  host.onmouseenter = () => {
    tip.showPopover();
    const r = host.getBoundingClientRect();
    tip.style.left =
      Math.max(
        4,
        Math.min(innerWidth - tip.offsetWidth - 4, r.right - tip.offsetWidth),
      ) + "px";
    tip.style.top =
      (r.top >= tip.offsetHeight + 8
        ? r.top - tip.offsetHeight - 6
        : r.bottom + 6) + "px";
  };
  host.onmouseleave = () => tip.hidePopover();
  button.before(host);
  badges.set(button, host);
  return host;
}
function render(catalog: Catalog) {
  const plan = planFor(catalog, "LibTV");
  const visible = new Set<HTMLButtonElement>();
  if (plan && catalog.enabled) {
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      selector,
    )) {
      if (button.getAttribute("aria-busy") === "true") continue;
      const points = readPoints(button.innerText);
      if (points === null) continue;
      visible.add(button);
      const old = badges.get(button);
      if (old && old.nextElementSibling !== button) old.remove();
      const host = old?.isConnected ? old : makeBadge(button);
      const value = points * rate(plan);
      const level = tone(value, catalog);
      const amount = host.shadowRoot!.firstElementChild as HTMLElement;
      amount.style.background = backgrounds[level];
      amount.style.color = colors[level];
      amount.textContent = "≈ " + money(value);
      host.shadowRoot!.lastElementChild!.textContent = [
        plan.name + " · " + compact(points) + " 积分",
        ...[1, 3, 5, 10].map(
          (n) => "生成 " + n + " 次     " + money(n * value),
        ),
      ].join("\n");
    }
  }
  for (const [button, badge] of badges) {
    if (!visible.has(button)) {
      badge.remove();
      badges.delete(button);
    }
  }
}
async function start() {
  let catalog = await read("catalog");
  let pending = false;
  const refresh = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      render(catalog);
    });
  };
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-busy", "data-appearance", "data-slot"],
  });
  subscribe("catalog", (value) => {
    catalog = value;
    refresh();
  });
  refresh();
}
void start();
