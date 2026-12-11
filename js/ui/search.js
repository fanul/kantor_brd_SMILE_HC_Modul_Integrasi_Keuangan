// Pencarian global: kebutuhan, pertanyaan, dan judul bagian. Panah atas/bawah, Enter, Escape.
import { state, $, esc, plain, linkTo } from "../state.js";
import { iconSvg } from "./icons.js";
import { tempatKebutuhan } from "./req.js";
import { isArtefak } from "../pages.js";

let idx = [], hits = [], hi = 0;

function build() {
  // Kebutuhan menuju tabel ID di artefak "kebutuhan"; halaman artefak diberi label Artefak supaya terbedakan dari dokumen utama.
  idx = [
    ...state.kebutuhan.map((r) => ({ k: "Kebutuhan", id: r.id, t: r.id, s: plain(r.teks), to: linkTo(tempatKebutuhan(r), r.id), ik: "check" })),
    ...state.pertanyaan.map((q) => ({ k: "Pertanyaan", id: q.id, t: q.judul, s: plain(q.tanya), to: linkTo("pertanyaan", q.id), ik: "help" })),
    ...state.halaman.flatMap((p) => [{ k: isArtefak(p) ? "Artefak" : "Halaman", id: p.slug, t: p.judul, s: p.ringkas || "", to: linkTo(p.slug), ik: p.ikon },
      ...(p.bagian || []).map((b) => ({ k: "Bagian", id: b.id, t: b.judul, s: p.judul, to: linkTo(p.slug, b.id), ik: "list" }))]),
  ];
  for (const x of idx) x.h = (x.t + " " + x.s).toLowerCase();
}

function rank(q) {
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  for (const x of idx) {
    if (!toks.every((t) => x.h.includes(t))) continue;
    let sc = 0;
    for (const t of toks) { if (x.id.toLowerCase() === t) sc += 20; if (x.t.toLowerCase().includes(t)) sc += 4; sc += 1; }
    out.push({ x, sc });
  }
  return out.sort((a, b) => b.sc - a.sc).slice(0, 9).map((o) => o.x);
}

const mark = (s, q) => {
  const t = q.split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const e = esc(s);
  return t.length ? e.replace(new RegExp(`(${t.join("|")})`, "gi"), "<mark>$1</mark>") : e;
};

function setOpen(open) {
  $("res").hidden = !open;
  $("q").setAttribute("aria-expanded", String(open));
}

function draw() {
  const q = $("q").value.trim();
  if (!q) { setOpen(false); return; }
  hits = rank(q);
  hi = 0;
  const snippet = (x) => { const i = x.s.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0]); return x.s.slice(Math.max(0, i - 30), Math.max(0, i - 30) + 110); };
  $("res").innerHTML = hits.length
    ? `<li class="gh" role="presentation">${hits.length} hasil</li>` + hits.map((x, n) =>
      `<li role="option" id="o${n}" data-n="${n}" aria-selected="${n === 0}"><div class="ico">${iconSvg(x.ik, 20)}</div>` +
      `<div><b>${mark(x.t.length > 70 ? x.t.slice(0, 70) + "…" : x.t, q)}</b><small>${x.k} · ${mark(snippet(x), q)}</small></div></li>`).join("")
    : '<li class="none" role="presentation">Tidak ada yang cocok. Coba kode kebutuhan (SPD-14), nomor pertanyaan (Q09), atau kata seperti uang saku.</li>';
  setOpen(true);
}

function go(n) {
  const x = hits[n];
  if (!x) return;
  location.hash = x.to;
  setOpen(false);
  $("q").blur();
}

export function initSearch() {
  build();
  const q = $("q");
  q.addEventListener("input", draw);
  q.addEventListener("focus", draw);
  q.addEventListener("blur", () => setTimeout(() => setOpen(false), 150));
  q.addEventListener("keydown", (e) => {
    const opts = [...$("res").querySelectorAll("li[role=option]")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!opts.length) return;
      hi = (hi + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
      opts.forEach((o, n) => o.setAttribute("aria-selected", n === hi));
      opts[hi].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); go(hi); }
    else if (e.key === "Escape") setOpen(false);
  });
  $("res").addEventListener("mousedown", (e) => {
    const li = e.target.closest("li[role=option]");
    if (li) { e.preventDefault(); go(Number(li.dataset.n)); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });
}
