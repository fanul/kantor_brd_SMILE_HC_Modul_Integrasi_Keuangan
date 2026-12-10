// Membaca sintaks diagram (subset mermaid) menjadi graf: simpul, garis, kelompok.
// Mendukung flowchart TD/LR, stateDiagram-v2 dan erDiagram.

const BR = /<br\s*\/?>/gi;
const clean = (s) => s.replace(/^"|"$/g, "").replace(BR, "\n").trim();
const NODE = /^([A-Za-z_][\w]*)(?:\[\s*("[^"]*"|[^\]]*)\s*\]|\{\s*("[^"]*"|[^}]*)\s*\})?/;

function node(g, id, text, shape) {
  let n = g.map[id];
  if (!n) { n = { id, text: id, shape: "box", group: g.cur }; g.map[id] = n; g.nodes.push(n); if (g.cur) g.cur.nodes.push(n); }
  if (text != null) { n.text = clean(text); n.shape = shape; }
  return n;
}

function endpoint(g, s) {
  const m = NODE.exec(s.trim());
  if (!m) return null;
  if (m[2] != null) return node(g, m[1], m[2], "box");
  if (m[3] != null) return node(g, m[1], m[3], "diamond");
  return node(g, m[1]);
}

const EDGE = /^(.*?)\s*(<-->|-\.->|-->|---)\s*(?:\|\s*"?([^"|]*)"?\s*\|)?\s*(.*)$/;
const EDGE_LAB = /^(.*?)\s+--\s+"([^"]*)"\s+(-->|---)\s*(.*)$/;

function flow(lines, g) {
  for (const l of lines) {
    let m;
    if ((m = /^subgraph\s+(\w+)\s*(?:\[\s*"?([^"\]]*)"?\s*\])?/.exec(l))) {
      g.cur = { id: m[1], title: clean(m[2] || m[1]), nodes: [] };
      g.groups.push(g.cur);
    } else if (l === "end") g.cur = null;
    else if ((m = EDGE_LAB.exec(l))) edge(g, m[1], m[4], m[2], m[3]);
    else if ((m = EDGE.exec(l))) edge(g, m[1], m[4], m[3], m[2]);
    else endpoint(g, l);
  }
}

function edge(g, a, b, label, kind) {
  const from = endpoint(g, a), to = endpoint(g, b);
  if (from && to) g.edges.push({ from: from.id, to: to.id, label: label ? clean(label) : "", dash: kind === "-.->", both: kind === "<-->" });
}

function state(lines, g) {
  const nm = (s) => (s === "[*]" ? null : s);
  let startUsed = false, endUsed = false;
  for (const l of lines) {
    const m = /^(\S+)\s*-->\s*(\S+?)\s*(?::\s*(.*))?$/.exec(l);
    if (!m) continue;
    const put = (s, isFrom) => {
      if (nm(s)) return node(g, s, s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]{2,})([A-Z][a-z])/g, "$1 $2"), "pill");
      if (isFrom) { startUsed = true; return node(g, "_mulai", "Mulai", "dot"); }
      endUsed = true; return node(g, "_selesai", "Selesai", "dot");
    };
    const a = put(m[1], true), b = put(m[2], false);
    g.edges.push({ from: a.id, to: b.id, label: m[3] ? m[3].trim() : "", dash: false });
  }
  return { startUsed, endUsed };
}

const CARD = { "||": "1", "o|": "0..1", "|o": "0..1", "}o": "0..N", "o{": "0..N", "}|": "1..N", "|{": "1..N" };

function er(lines, g) {
  let ent = null;
  for (const l of lines) {
    let m;
    if (ent) {
      if (l === "}") ent = null; else ent.attrs.push(l.replace(/^(\S+)\s+(\S+)/, "$2 : $1"));
    } else if ((m = /^(\w+)\s*\{$/.exec(l))) {
      ent = node(g, m[1], m[1], "entity"); ent.attrs = ent.attrs || [];
    } else if ((m = /^(\w+)\s+([|}o]{2})--([|{o]{2})\s+(\w+)\s*:\s*(\w+)/.exec(l))) {
      for (const id of [m[1], m[4]]) { const n = node(g, id, id, "entity"); n.attrs = n.attrs || []; }
      g.edges.push({ from: m[1], to: m[4], label: m[5].replace(/_/g, " "), cl: CARD[m[2]] || "", cr: CARD[m[3]] || "" });
    }
  }
}

export function parse(src) {
  const lines = src.split("\n").map((s) => s.trim()).filter(Boolean);
  const head = lines.shift() || "";
  const g = { type: "flow", dir: /\bLR\b/.test(head) ? "LR" : "TD", nodes: [], edges: [], groups: [], map: {}, cur: null };
  if (/^erDiagram/.test(head)) { g.type = "er"; g.dir = "LR"; er(lines, g); }
  else if (/^stateDiagram/.test(head)) { g.type = "state"; state(lines, g); }
  else flow(lines, g);
  return g;
}
