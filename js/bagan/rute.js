// Menarik garis antarsimpul: titik sambung tersebar per sisi, kurva bezier, posisi label.
import { textW } from "./ukur.js";

const V = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] };
const f = (v) => Math.round(v * 10) / 10;

function anchor(n, side, frac) {
  const [vx] = V[side];
  const span = (vx ? n.h : n.w) * (n.shape === "diamond" ? 0.5 : 0.8);
  const off = frac * span;
  return vx ? { x: n.cx + vx * n.w / 2, y: n.cy + off } : { x: n.cx + off, y: n.cy + V[side][1] * n.h / 2 };
}

function at(s, t) {
  const [p0, c1, c2, p1] = s, u = 1 - t;
  const k = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return { x: k(p0.x, c1.x, c2.x, p1.x), y: k(p0.y, c1.y, c2.y, p1.y) };
}

function spread(specs, LR) {
  const ports = new Map();
  for (const s of specs) {
    const P = s.pts;
    [[P[0], s.sides[0], P[1], "a"], [P[P.length - 1], s.sides[1], P[P.length - 2], "z"]].forEach(([pt, side, nb, end]) => {
      const key = pt.node.id + side;
      if (!ports.has(key)) ports.set(key, []);
      ports.get(key).push({ s, end, other: LR ? nb.y : nb.x });
    });
  }
  for (const list of ports.values()) {
    list.sort((p, q) => p.other - q.other);
    list.forEach((p, i) => { p.s["f" + p.end] = list.length < 2 ? 0 : (i + 1) / (list.length + 1) - 0.5; });
  }
}

function stops(s, LR) {
  const P = s.pts, last = P.length - 1;
  return P.map((p, i) => {
    if (i === 0) { const a = anchor(p.node, s.sides[0], s.fa || 0); return { p: a, out: V[s.sides[0]], inn: V[s.sides[0]] }; }
    if (i === last) { const a = anchor(p.node, s.sides[1], s.fz || 0); const v = V[s.sides[1]]; return { p: a, out: [-v[0], -v[1]], inn: [-v[0], -v[1]] }; }
    const dir = LR ? [Math.sign(P[i + 1].x - P[i - 1].x), 0] : [0, Math.sign(P[i + 1].y - P[i - 1].y)];
    return { p: { x: p.x, y: p.y }, out: dir, inn: dir };
  });
}

// Mengisi e.d, e.lab, e.cl/e.cr (posisi) dan mengembalikan titik-titik pembatas.
export function route(specs, LR, er) {
  spread(specs, LR);
  const bounds = [], seen = {};
  for (const s of specs) {
    const st = stops(s, LR), segs = [];
    let d = "";
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], b = st[i + 1];
      const dist = Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y);
      const k = s.arc ? 42 + Math.abs(b.p.y - a.p.y) * 0.1 : Math.max(24, Math.min(dist * 0.45, 120));
      const c1 = { x: a.p.x + a.out[0] * k, y: a.p.y + a.out[1] * k };
      const c2 = { x: b.p.x - b.inn[0] * k, y: b.p.y - b.inn[1] * k };
      d += (i ? "" : `M${f(a.p.x)} ${f(a.p.y)}`) + `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.p.x)} ${f(b.p.y)}`;
      segs.push([a.p, c1, c2, b.p]);
      bounds.push(a.p, b.p, c1, c2);
    }
    const e = s.e;
    e.d = d;
    e.lab = null;
    if (e.label) {
      const nth = (seen[s.pts[0].node.id] = (seen[s.pts[0].node.id] || 0) + 1);
      const m = at(segs[er ? Math.floor((segs.length - 1) / 2) : 0], er || nth % 2 ? 0.5 : 0.7);
      e.lab = { x: m.x, y: m.y, w: textW(e.label, 12.5, true) + 14, h: 21 };
      bounds.push({ x: m.x - e.lab.w / 2, y: m.y - 11 }, { x: m.x + e.lab.w / 2, y: m.y + 11 });
    }
    if (er) {
      const a = st[0], z = st[st.length - 1];
      const near = (q, v, sign) => ({ x: q.p.x + sign * v[0] * 16 - v[1] * 12, y: q.p.y + sign * v[1] * 16 + v[0] * 12 });
      e.clp = near(a, a.out, 1);
      e.crp = near(z, z.inn, -1);
    }
  }
  return bounds;
}
