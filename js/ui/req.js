// Daftar kebutuhan interaktif: filter prioritas dan sumber, klik untuk detail, salin tautan.
import { state, $, esc, linkTo, pageOf } from "../state.js";
import { wheelPick } from "./wheelpick.js";
import { showDialog } from "./dialog.js";

const byId = () => (state._rid ||= Object.fromEntries(state.kebutuhan.map((r) => [r.id, r])));
const PRIO = { must: "Wajib (MUST)", should: "Sebaiknya (SHOULD)", could: "Opsional (COULD)" };

function item(r) {
  const src = r.sumber.map((s) => `<span class="src">${esc(s)}</span>`).join("");
  const qs = r.q.map((q) => `<a class="q" href="${linkTo("pertanyaan", q)}" data-q="${q}">${q}</a>`).join("");
  return `<li class="rq" id="${r.id}" data-prio="${r.prio}" data-src="${esc(r.sumber.join("|"))}" tabindex="0">` +
    `<div class="id">${r.id}<span class="pr ${r.prio}">${r.prio}</span></div><div class="tx">${r.teks}</div>` +
    `<div class="meta">${src}${qs}</div></li>`;
}

export function renderReqSlots(view) {
  for (const slot of view.querySelectorAll(".req-slot")) {
    const rows = slot.dataset.ids.split(",").map((i) => byId()[i]).filter(Boolean);
    slot.innerHTML = `<ul class="rl">${rows.map(item).join("")}</ul>`;
  }
  view.querySelectorAll(".rq").forEach((li) => {
    const open = (e) => { if (!e.target.closest("a")) detailKebutuhan(li.id); };
    li.addEventListener("click", open);
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") open(e); });
  });
}

/** Halaman tempat tabel ID kebutuhan berada: artefak "kebutuhan" bila ada, bila tidak halaman modulnya. */
export const tempatKebutuhan = (r) => (pageOf("kebutuhan") ? "kebutuhan" : r.halaman);

/** Dialog detail satu kebutuhan. Dipanggil dari daftar kebutuhan dan dari rujukan ID di teks (ui/rujuk.js). */
export function detailKebutuhan(id) {
  const r = byId()[id];
  if (!r) return;
  const p = pageOf(r.halaman), daftar = tempatKebutuhan(r);
  const qs = r.q.map((q) => `<a class="q" href="${linkTo("pertanyaan", q)}">${q}</a>`).join(" ") || "Tidak ada";
  const ke = (slug, l) => (slug && slug !== state.cur ? ` <a class="nb" href="${linkTo(slug, r.id)}">${l}</a>` : "");
  const body = `<div class="tx">${r.teks}</div><p><b>Prioritas:</b> ${PRIO[r.prio]}</p>` +
    `<p><b>Sumber:</b> ${r.sumber.map((s) => `<span class="src">${esc(s)}</span>`).join("") || "Tidak dicatat"}</p>` +
    `<p><b>Pertanyaan terkait:</b> ${qs}</p>` +
    `<p><button class="nb" id="cp">Salin link</button>${ke(p && r.halaman, `Buka di ${p?.judul || "halaman modul"}`)}` +
    `${daftar !== r.halaman ? ke(daftar, "Lihat di daftar kebutuhan") : ""}</p>`;
  showDialog({ icon: p?.ikon, title: r.id, subtitle: p?.judul, body, accent: p && { a: p.aksen, t: p.latar } });
  $("cp").onclick = () => {
    navigator.clipboard?.writeText(location.href.split("#")[0] + linkTo(daftar, r.id));
    $("cp").textContent = "Link tersalin";
  };
}

function apply(view) {
  const { prio, sumber } = state.filter;
  const all = [...view.querySelectorAll(".rq")];
  let shown = 0;
  for (const li of all) {
    const ok = (prio === "semua" || li.dataset.prio === prio) && (sumber === "semua" || li.dataset.src.split("|").includes(sumber));
    li.hidden = !ok;
    shown += ok;
  }
  $("fcnt").textContent = `Menampilkan ${shown} dari ${all.length} kebutuhan`;
}

export function mountReqFilters(view) {
  const box = $("bfil");
  const srcs = [...new Set([...view.querySelectorAll(".rq")].flatMap((li) => li.dataset.src.split("|")).filter(Boolean))].sort();
  if (!srcs.length) return;
  state.filter = { prio: "semua", sumber: "semua" };
  const mk = (cfg) => { const d = document.createElement("div"); box.append(d); const p = wheelPick(d, { variant: "pill", ...cfg }); p.render(); return p; };
  const opt = (l, m) => () => [{ value: "semua", label: "Semua" }, ...l.map((v) => ({ value: v, label: m?.[v] || v }))];
  const pp = mk({ label: "Prioritas", options: opt(["must", "should", "could"], PRIO), get: () => state.filter.prio, set: (v) => { state.filter.prio = v; apply(view); } });
  const ps = mk({ label: "Sumber", options: opt(srcs), get: () => state.filter.sumber, set: (v) => { state.filter.sumber = v; apply(view); } });
  const reset = document.createElement("button");
  reset.className = "nb"; reset.textContent = "Atur ulang";
  reset.onclick = () => { state.filter = { prio: "semua", sumber: "semua" }; pp.render(); ps.render(); apply(view); };
  const cnt = document.createElement("span");
  cnt.className = "cnt"; cnt.id = "fcnt";
  box.append(reset, cnt);
  apply(view);
}
