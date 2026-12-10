// Daftar pertanyaan dengan filter status dan prioritas.
import { state, $, esc } from "../state.js";
import { wheelPick } from "./wheelpick.js";

const ST = { terjawab: "Terjawab", sebagian: "Sebagian", terbuka: "Belum dijawab" };
const PR = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" };
let f = { status: "semua", prio: "semua" };

function card(q) {
  const dl = Object.entries(q.dl).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("");
  return `<article class="pq ${q.status}" id="${q.id}" data-status="${q.status}" data-prio="${q.prio || ""}">` +
    `<h3><b>${q.id}</b> ${esc(q.judul.replace(/^Q\d+\s*/, ""))} <span class="sb">${ST[q.status]}</span>` +
    `${q.prio ? `<span class="src">Prioritas ${PR[q.prio]}</span>` : ""}</h3><p>${q.tanya}</p><dl>${dl}</dl></article>`;
}

function apply(view) {
  const all = [...view.querySelectorAll(".pq")];
  let n = 0;
  for (const el of all) {
    const ok = (f.status === "semua" || el.dataset.status === f.status) && (f.prio === "semua" || el.dataset.prio === f.prio);
    el.hidden = !ok;
    n += ok;
  }
  $("fcnt").textContent = `Menampilkan ${n} dari ${all.length} pertanyaan`;
}

export function renderPertanyaan(view) {
  const slot = view.querySelector(".pert-slot");
  if (!slot) return;
  const n = state.pertanyaan.length;
  const cnt = (s) => state.pertanyaan.filter((q) => q.status === s).length;
  const p = Math.round((cnt("terjawab") / n) * 100), q = p + Math.round((cnt("sebagian") / n) * 100);
  slot.innerHTML = `<div class="clay rl2"><div class="ring" style="--p:${p};--q:${q}"><div><span><b>${cnt("terjawab")}</b>dari ${n}</span></div></div>` +
    `<div class="legend2"><span><i style="background:#3fb27a"></i>${cnt("terjawab")} terjawab</span>` +
    `<span><i style="background:#eaa92a"></i>${cnt("sebagian")} terjawab sebagian</span>` +
    `<span><i style="background:#ee6f92"></i>${cnt("terbuka")} belum dijawab</span></div></div>` +
    `<div class="rl">${state.pertanyaan.map(card).join("")}</div>`;
  const box = $("bfil");
  f = { status: "semua", prio: "semua" };
  const mk = (label, vals, labels, key) => {
    const d = document.createElement("div"); box.append(d);
    const wp = wheelPick(d, { label, variant: "pill",
      options: () => [{ value: "semua", label: "Semua" }, ...vals.map((v) => ({ value: v, label: labels[v] }))],
      get: () => f[key], set: (v) => { f[key] = v; apply(view); } });
    wp.render();
    return wp;
  };
  const a = mk("Status", ["terjawab", "sebagian", "terbuka"], ST, "status");
  const b = mk("Prioritas", ["tinggi", "sedang", "rendah"], PR, "prio");
  const r = document.createElement("button");
  r.className = "nb"; r.textContent = "Atur ulang";
  r.onclick = () => { f = { status: "semua", prio: "semua" }; a.render(); b.render(); apply(view); };
  const c = document.createElement("span");
  c.className = "cnt"; c.id = "fcnt";
  box.append(r, c);
  apply(view);
}
