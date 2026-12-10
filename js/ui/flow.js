// Diagram mermaid dengan tema clay, pemutar animasi urutan langkah, dan tampilan besar.
import { reduced } from "../state.js";
import { showDialog } from "./dialog.js";
import { iconSvg } from "./icons.js";

let loading = null;

function loadMermaid() {
  if (window.mermaid) return Promise.resolve();
  return (loading ||= new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "vendor/mermaid.min.js";
    s.onload = ok;
    s.onerror = fail;
    document.head.append(s);
  }));
}

const THEME = { primaryColor: "#ece6ff", primaryBorderColor: "#8b74e8", primaryTextColor: "#2b2350", lineColor: "#6f59d4",
  secondaryColor: "#dcf5e6", tertiaryColor: "#fff1cf", fontFamily: "Nunito, system-ui, sans-serif", noteBkgColor: "#fff1cf" };

function order(svg) {
  const els = [...svg.querySelectorAll("g.node, g.statediagram-state, g.stateGroup, g[id^='entity-']")];
  const r = svg.getBoundingClientRect();
  const wide = r.width > r.height * 1.25;
  return els.map((e) => ({ e, b: e.getBoundingClientRect() }))
    .sort((a, b) => (wide ? a.b.left - b.b.left || a.b.top - b.b.top : a.b.top - b.b.top || a.b.left - b.b.left)).map((o) => o.e);
}

function play(fig) {
  const svg = fig.querySelector("pre.mermaid svg");
  const els = svg ? order(svg) : [];
  clearInterval(fig._t);
  els.forEach((e) => e.classList.remove("lit"));
  if (!els.length) return;
  fig.classList.add("play");
  let i = 0;
  fig._t = setInterval(() => {
    if (i < els.length) { els[i++].classList.add("lit"); return; }
    clearInterval(fig._t);
    setTimeout(() => { fig.classList.remove("play"); els.forEach((e) => e.classList.remove("lit")); }, 1500);
  }, reduced() ? 200 : 650);
}

function zoom(fig) {
  const svg = fig.querySelector("pre.mermaid svg")?.cloneNode(true);
  if (!svg) return;
  svg.removeAttribute("height");
  svg.style.width = "1400px";
  svg.style.maxWidth = "none";
  const box = document.createElement("div");
  box.className = "zoom";
  box.append(svg);
  showDialog({ icon: "expand", title: "Diagram", subtitle: fig.querySelector("figcaption")?.textContent || "", body: box });
}

function tools(fig) {
  const bar = document.createElement("div");
  bar.className = "ftool";
  bar.innerHTML = `<button class="nb" data-a="play">${iconSvg("play", 15)} Putar alur</button><button class="nb" data-a="zoom">${iconSvg("expand", 15)} Perbesar</button>`;
  bar.onclick = (e) => { const a = e.target.closest("button")?.dataset.a; if (a === "play") play(fig); if (a === "zoom") zoom(fig); };
  fig.prepend(bar);
}

export async function renderFlows(view) {
  const figs = [...view.querySelectorAll("figure.diagram")];
  if (!figs.length) return;
  try {
    await loadMermaid();
    window.mermaid.initialize({ startOnLoad: false, securityLevel: "loose", theme: "base", themeVariables: THEME,
      flowchart: { htmlLabels: true, curve: "basis", useMaxWidth: true }, sequence: { useMaxWidth: true, mirrorActors: false } });
    await window.mermaid.run({ nodes: [...view.querySelectorAll("pre.mermaid")] });
    figs.forEach(tools);
  } catch (e) {
    figs.forEach((f) => f.insertAdjacentHTML("afterbegin", '<p class="sm">Diagram tidak dapat dimuat. Teks sumbernya tetap tertera di bawah.</p>'));
  }
}
