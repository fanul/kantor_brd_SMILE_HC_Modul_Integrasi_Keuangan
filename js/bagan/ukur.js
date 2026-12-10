// Mengukur teks dan menentukan ukuran tiap simpul bagan.

const FONT = "Nunito, system-ui, sans-serif";
let ctx;

function width(t, size, bold) {
  try {
    ctx ||= document.createElement("canvas").getContext("2d");
    if (!ctx) throw 0;
    ctx.font = `${bold ? 800 : 600} ${size}px ${FONT}`;
    const w = ctx.measureText(t).width;
    if (w > 0) return w * 1.04;
  } catch { /* jsdom */ }
  return t.length * size * (bold ? 0.56 : 0.52);
}

export const textW = (t, size = 13, bold = false) => width(t, size, bold);

function wrap(text, max, size, bold) {
  const out = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    const next = cur ? cur + " " + w : w;
    if (cur && width(next, size, bold) > max) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

export const TITLE = 14.5, SUB = 12.5, LH_T = 19, LH_S = 16.5;

// Baris pertama = judul tebal, baris berikutnya = keterangan.
function boxLines(n, max) {
  const parts = n.text.split("\n");
  const lines = wrap(parts[0], max, TITLE, true).map((t) => ({ t, b: true }));
  for (const p of parts.slice(1)) wrap(p, max, SUB, false).forEach((t) => lines.push({ t, b: false }));
  return lines;
}

export function sizeNode(n) {
  if (n.shape === "dot") { n.w = n.h = 22; n.lines = []; return; }
  if (n.shape === "entity") {
    const rows = n.attrs || [];
    const wd = Math.max(width(n.text.replace(/_/g, " "), TITLE, true), ...rows.map((r) => width(r, SUB, false)));
    n.lines = [{ t: n.text.replace(/_/g, " "), b: true }, ...rows.map((t) => ({ t, b: false, attr: true }))];
    n.w = Math.max(120, wd + 32);
    n.h = 34 + rows.length * 18 + (rows.length ? 10 : 0);
    return;
  }
  const hex = n.shape === "diamond";
  const max = hex ? 210 : 250;
  n.lines = boxLines(n, max);
  const wd = Math.max(...n.lines.map((l) => width(l.t, l.b ? TITLE : SUB, l.b)));
  const hh = n.lines.reduce((s, l) => s + (l.b ? LH_T : LH_S), 0);
  n.w = Math.max(hex ? 120 : 92, wd + (hex ? 52 : 34));
  n.h = Math.max(n.shape === "pill" ? 40 : 46, hh + (hex ? 26 : 22));
}

export function sizeAll(g) { g.nodes.forEach(sizeNode); }
