// Menggambar graf yang sudah ditata menjadi SVG.
import { LH_T, LH_S } from "./ukur.js";

const NS = "http://www.w3.org/2000/svg";
let uid = 0;

function el(tag, attrs = {}, kids = []) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  kids.forEach((c) => e.append(c));
  return e;
}
const txt = (s, attrs) => { const t = el("text", attrs); t.textContent = s; return t; };

function shape(n) {
  const x = n.cx - n.w / 2, y = n.cy - n.h / 2;
  if (n.shape === "dot") {
    const r = n.id === "_selesai" ? [el("circle", { cx: n.cx, cy: n.cy, r: 10, class: "ring" }), el("circle", { cx: n.cx, cy: n.cy, r: 5.5, class: "core" })] : [el("circle", { cx: n.cx, cy: n.cy, r: 9, class: "core" })];
    return r;
  }
  if (n.shape === "diamond") {
    const i = 16, xr = x + n.w, yb = y + n.h;
    const p = [[x, n.cy], [x + i, y], [xr - i, y], [xr, n.cy], [xr - i, yb], [x + i, yb]].map((q) => q.join(",")).join(" ");
    return [el("polygon", { points: p, class: "sh" })];
  }
  const rx = n.shape === "pill" ? n.h / 2 : n.shape === "entity" ? 10 : 12;
  const out = [el("rect", { x, y, width: n.w, height: n.h, rx, class: "sh" })];
  if (n.shape === "entity") out.push(el("path", { d: `M${x} ${y + 34}H${x + n.w}`, class: "sep" }));
  return out;
}

function words(n) {
  if (n.shape === "entity") {
    const x = n.cx - n.w / 2;
    const out = [txt(n.lines[0].t, { x: n.cx, y: n.cy - n.h / 2 + 22, class: "t1", "text-anchor": "middle" })];
    n.lines.slice(1).forEach((l, i) => out.push(txt(l.t, { x: x + 14, y: n.cy - n.h / 2 + 34 + 18 * (i + 1), class: "t2" })));
    return out;
  }
  const H = n.lines.reduce((s, l) => s + (l.b ? LH_T : LH_S), 0);
  let y = n.cy - H / 2;
  return n.lines.map((l) => {
    const lh = l.b ? LH_T : LH_S;
    const t = txt(l.t, { x: n.cx, y: y + lh * 0.74, class: l.b ? "t1" : "t2", "text-anchor": "middle" });
    y += lh;
    return t;
  });
}

export function gambar(g) {
  const id = "ar" + ++uid;
  const b = g.box;
  const svg = el("svg", { viewBox: `${b.x} ${b.y} ${b.w} ${b.h}`, class: "bagan-svg", role: "img", preserveAspectRatio: "xMidYMid meet" });
  const mk = el("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: "auto-start-reverse", markerUnits: "userSpaceOnUse" }, [el("path", { d: "M0 1L10 5L0 9z", class: "ah" })]);
  svg.append(el("defs", {}, [mk]));
  g.rects.forEach((r) => svg.append(el("g", { class: "grp" }, [el("rect", { x: r.x, y: r.y, width: r.w, height: r.h, rx: 18 }), txt(r.title, { x: r.x + 16, y: r.y + 23, class: "gt" })])));
  const edges = g.edges.map((e) => {
    const gr = el("g", { class: "eg" });
    const p = el("path", { d: e.d, class: "ed" + (e.dash ? " dash" : "") });
    if (g.type !== "er") { p.setAttribute("marker-end", `url(#${id})`); if (e.both) p.setAttribute("marker-start", `url(#${id})`); }
    gr.append(p);
    if (e.lab) gr.append(el("rect", { x: e.lab.x - e.lab.w / 2, y: e.lab.y - e.lab.h / 2, width: e.lab.w, height: e.lab.h, rx: 10, class: "lb" }), txt(e.label, { x: e.lab.x, y: e.lab.y + 4.5, class: "lt", "text-anchor": "middle" }));
    if (e.cl) gr.append(txt(e.cl, { x: e.clp.x, y: e.clp.y + 4, class: "cd", "text-anchor": "middle" }));
    if (e.cr) gr.append(txt(e.cr, { x: e.crp.x, y: e.crp.y + 4, class: "cd", "text-anchor": "middle" }));
    svg.append(gr);
    return gr;
  });
  const nodes = new Map();
  g.nodes.forEach((n) => {
    const ge = el("g", { class: `bn bn-${n.shape}`, "data-id": n.id, tabindex: 0 }, [...shape(n), ...words(n)]);
    svg.append(ge);
    nodes.set(n.id, ge);
  });
  return { svg, edges, nodes };
}
