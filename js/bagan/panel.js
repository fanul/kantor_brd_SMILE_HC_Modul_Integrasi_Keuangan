// Panel bagan: kamera, tombol, dan pemutar langkah yang menyorot serta memperbesar tiap simpul.
import { parse } from "./parse.js";
import { tata } from "./tata.js";
import { gambar } from "./gambar.js";
import { Kamera } from "./kamera.js";
import { iconSvg } from "../ui/icons.js";
import { reduced } from "../state.js";

const btn = (a, icon, label, cls = "") => `<button class="nb ${cls}" data-a="${a}" title="${label}">${icon ? iconSvg(icon, 15) : ""}<span>${label}</span></button>`;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// Teks sumber dari <pre>: pengurai HTML mengubah <br/> menjadi elemen, jadi dikembalikan ke teks.
export function sumberTeks(pre) {
  const c = pre.cloneNode(true);
  c.querySelectorAll("br").forEach((b) => b.replaceWith("<br/>"));
  return c.textContent;
}

export function buatBagan(src, { besar = false, onBesar } = {}) {
  const g = tata(parse(src));
  if (!g.nodes.length) return null;
  const wrap = document.createElement("div");
  wrap.className = "bagan" + (besar ? " besar" : "");
  wrap.innerHTML = `<div class="bg-bar"><span class="bg-hint">Seret untuk menggeser. Ctrl + gulir atau tombol +/− untuk zoom.</span><span class="bg-btns">`
    + btn("play", "play", "Putar alur", "bg-play") + (besar ? "" : btn("big", "expand", "Perbesar"))
    + `<button class="nb bg-sq" data-a="out" title="Perkecil" aria-label="Perkecil">−</button><button class="nb bg-sq" data-a="in" title="Perbesar zoom" aria-label="Perbesar zoom">+</button>`
    + btn("all", "", "Lihat semua") + `</span></div><div class="bg-view"><div class="bg-cap" hidden aria-live="polite"></div></div>`;
  const view = wrap.querySelector(".bg-view"), cap = wrap.querySelector(".bg-cap");
  const dr = gambar(g);
  const kam = new Kamera(view, dr.svg, g.box, { wheel: besar, reduced });
  kam.fit();
  const order = g.order;
  let cur = -1, timer = 0, auto = false;

  const clear = () => {
    dr.svg.classList.remove("play");
    dr.nodes.forEach((e) => e.classList.remove("lit", "seen"));
    dr.edges.forEach((e) => e.classList.remove("on", "now"));
  };

  function stop() {
    clearTimeout(timer); cur = -1; auto = false;
    clear(); cap.hidden = true; kam.playing = false; kam.inset = 0;
    kam.touched = false; kam.fit(true);
  }

  function show(i) {
    clearTimeout(timer);
    cur = Math.max(0, Math.min(order.length - 1, i));
    kam.playing = true;
    const n = order[cur], seen = new Set(order.slice(0, cur).map((o) => o.id));
    clear();
    dr.svg.classList.add("play");
    seen.forEach((id) => dr.nodes.get(id).classList.add("seen"));
    dr.nodes.get(n.id).classList.add("lit");
    let via = null;
    g.edges.forEach((e, k) => {
      if ((seen.has(e.from) || e.from === n.id) && (seen.has(e.to) || e.to === n.id)) dr.edges[k].classList.add("on");
      if (e.to === n.id && seen.has(e.from)) { dr.edges[k].classList.add("now"); via = e; }
    });
    const parts = n.text.split("\n"), run = auto && cur < order.length - 1;
    cap.hidden = false;
    cap.innerHTML = `<div class="cap-h"><b>Langkah ${cur + 1} dari ${order.length}</b>${via && via.label ? `<span class="chip">Jalur: ${esc(via.label)}</span>` : ""}</div>`
      + `<p class="cap-t">${esc(parts[0])}</p>${parts.length > 1 ? `<p class="cap-x">${esc(parts.slice(1).join(" "))}</p>` : ""}`
      + `<div class="cap-b">${btn("prev", "", "Sebelumnya")}${btn("pp", run ? "pause" : "play", run ? "Jeda" : "Lanjut")}${btn("next", "", cur === order.length - 1 ? "Selesai" : "Berikutnya")}${btn("stop", "", "Tutup")}</div>`;
    kam.inset = Math.max(110, cap.offsetHeight + 28);
    const r = (o) => ({ x: o.cx - o.w / 2, y: o.cy - o.h / 2, w: o.w, h: o.h });
    const prev = via && g.map[via.from];
    let rect = r(n);
    if (prev) {
      const a = r(prev), x0 = Math.min(a.x, rect.x), y0 = Math.min(a.y, rect.y);
      const u = { x: x0, y: y0, w: Math.max(a.x + a.w, rect.x + rect.w) - x0, h: Math.max(a.y + a.h, rect.y + rect.h) - y0 };
      const s = kam.size();
      if (Math.min(s.w / (u.w + 120), (s.h - kam.inset) / (u.h + 120)) >= 0.85) rect = u;
    }
    kam.focus(rect, { pad: 60, max: 1.3, min: 0.85 });
    if (auto && cur < order.length - 1) timer = setTimeout(() => wrap.isConnected && show(cur + 1), (reduced() ? 1200 : 1700) + Math.min(2600, n.text.length * 24));
    else if (auto) { auto = false; }
  }

  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-a]");
    const nd = e.target.closest(".bn");
    if (nd) { auto = false; show(order.findIndex((o) => o.id === nd.dataset.id)); return; }
    if (!b) return;
    const a = b.dataset.a;
    if (a === "play") { auto = true; show(0); }
    else if (a === "pp") { auto = !auto; show(cur); }
    else if (a === "next") { if (cur >= order.length - 1) stop(); else show(cur + 1); }
    else if (a === "prev") { auto = false; show(cur - 1); }
    else if (a === "stop") stop();
    else if (a === "in") kam.zoomBy(1.25);
    else if (a === "out") kam.zoomBy(1 / 1.25);
    else if (a === "all") { if (cur >= 0) stop(); kam.all(true); }
    else if (a === "big") onBesar?.();
  });
  wrap.addEventListener("keydown", (e) => {
    const nd = e.target.closest?.(".bn");
    if (nd && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); nd.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
    else if (cur >= 0 && e.key === "ArrowRight") show(cur + 1);
    else if (cur >= 0 && e.key === "ArrowLeft") show(cur - 1);
    else if (cur >= 0 && e.key === "Escape") { e.stopPropagation(); stop(); }
  });

  if (!besar && typeof ResizeObserver !== "undefined") {
    new ResizeObserver((es) => {
      const w = es[0].contentRect.width;
      if (w) view.style.height = `${Math.round(Math.min(560, Math.max(250, g.box.h * Math.min(1, w / g.box.w) + 16)))}px`;
    }).observe(view);
  }
  return { el: wrap, stop };
}
