// Tata letak bagan: simpul diletakkan per lapisan (atau per kelompok), lalu garis ditarik.
import { layered } from "./susun.js";
import { route } from "./rute.js";
import { sizeAll } from "./ukur.js";

const PAD = 18, TITLE = 34, GAP = 14;

function flat(g, LR, dd, bb, gap, xy) {
  const units = g.nodes.map((n) => ({ id: n.id, dd: dd(n), bb: bb(n), n }));
  const res = layered(units, g.edges.map((e) => ({ a: e.from, b: e.to, e })), gap);
  units.forEach((u) => Object.assign(u.n, xy(u.d, u.b), { layer: u.layer }));
  const pt = (u) => { const q = xy(u.d, u.b); return { x: q.cx, y: q.cy, node: u.n }; };
  const loops = g.edges.filter((e) => e.from === e.to).map((e) => {
    const n = g.map[e.from], p = { x: n.cx, y: n.cy, node: n };
    return { e, pts: [p, p], sides: ["r", "r"], arc: true };
  });
  return loops.concat(res.links.map((l) => {
    const P = l.path.map(pt), Z = P.length - 1;
    const sa = LR ? (P[1].x >= P[0].x ? "r" : "l") : (P[1].y >= P[0].y ? "b" : "t");
    const sz = LR ? (P[Z - 1].x <= P[Z].x ? "l" : "r") : (P[Z - 1].y <= P[Z].y ? "t" : "b");
    return { e: l.e, pts: P, sides: [sa, sz] };
  }));
}

function grouped(g, LR, dd, bb, gap, xy) {
  const owner = {}, units = [];
  g.groups.forEach((gr) => {
    const ns = gr.nodes;
    const sum = ns.reduce((s, n) => s + bb(n), 0) + GAP * (ns.length - 1);
    const u = { id: "g:" + gr.id, gr, dd: Math.max(...ns.map(dd)) + 2 * PAD + (LR ? 0 : TITLE), bb: sum + 2 * PAD + (LR ? TITLE : 0) };
    units.push(u);
    ns.forEach((n) => { owner[n.id] = u; });
  });
  g.nodes.filter((n) => !n.group).forEach((n) => { const u = { id: "n:" + n.id, dd: dd(n), bb: bb(n), n }; units.push(u); owner[n.id] = u; });
  const seen = new Set(), links = [];
  g.edges.forEach((e) => {
    const a = owner[e.from].id, b = owner[e.to].id;
    if (a !== b && !seen.has(a + ">" + b)) { seen.add(a + ">" + b); links.push({ a, b }); }
  });
  layered(units, links, { gapD: gap.gapD + 24, gapB: 36 });
  g.rects = [];
  units.forEach((u) => {
    if (u.n) { Object.assign(u.n, xy(u.d, u.b), { layer: u.layer }); return; }
    let c = u.b - u.bb / 2 + PAD + (LR ? TITLE : 0);
    for (const n of u.gr.nodes) {
      Object.assign(n, xy(u.d + (LR ? 0 : TITLE / 2), c + bb(n) / 2), { layer: u.layer });
      c += bb(n) + GAP;
    }
    const q = xy(u.d, u.b), w = LR ? u.dd : u.bb, h = LR ? u.bb : u.dd;
    g.rects.push({ id: u.gr.id, title: u.gr.title, x: q.cx - w / 2, y: q.cy - h / 2, w, h });
  });
  return g.edges.map((e) => {
    const A = g.map[e.from], B = g.map[e.to];
    const fw = LR ? ["r", "l"] : ["b", "t"], bw = LR ? ["l", "r"] : ["t", "b"];
    const sides = A.layer < B.layer ? fw : A.layer > B.layer ? bw : ["r", "r"];
    return { e, pts: [{ x: A.cx, y: A.cy, node: A }, { x: B.cx, y: B.cy, node: B }], sides, arc: A.layer === B.layer };
  });
}

export function tata(g) {
  sizeAll(g);
  const er = g.type === "er", LR = g.dir === "LR";
  const dd = (n) => (LR ? n.w : n.h), bb = (n) => (LR ? n.h : n.w);
  const xy = (d, b) => (LR ? { cx: d, cy: b } : { cx: b, cy: d });
  const gap = { gapD: er ? 96 : LR ? 88 : 60, gapB: er ? 40 : LR ? 28 : 36 };
  g.rects = [];
  const specs = g.groups.length ? grouped(g, LR, dd, bb, gap, xy) : flat(g, LR, dd, bb, gap, xy);
  const pts = route(specs, LR, er);
  const all = [...pts];
  g.nodes.forEach((n) => all.push({ x: n.cx - n.w / 2, y: n.cy - n.h / 2 }, { x: n.cx + n.w / 2, y: n.cy + n.h / 2 }));
  g.rects.forEach((r) => all.push({ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y + r.h }));
  const x0 = Math.min(...all.map((p) => p.x)) - 24, y0 = Math.min(...all.map((p) => p.y)) - 24;
  g.box = { x: x0, y: y0, w: Math.max(...all.map((p) => p.x)) + 24 - x0, h: Math.max(...all.map((p) => p.y)) + 24 - y0 };
  g.order = [...g.nodes].sort((a, b) => a.layer - b.layer || (LR ? a.cy - b.cy : a.cx - b.cx));
  return g;
}
