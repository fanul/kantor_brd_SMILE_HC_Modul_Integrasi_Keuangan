// Klik kanan pada bagian mana pun untuk menambah komentar. Komentar dikirim sebagai GitHub Issue
// berjudul "[komentar] <bagian>: ...", supaya bisa dibaca ulang dengan scripts/komentar.py.
import { state, esc } from "../state.js";
import { showDialog, closeDialog } from "./dialog.js";

const REPO = "fanul/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan";
const GH = `https://github.com/${REPO}`;
let menu = null;

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "bagian";
const textOf = (el) => (el.querySelector("h1, h2, h3, h4, .lb, b, strong")?.textContent || el.textContent).trim().replace(/\s+/g, " ").slice(0, 60);

/** Cari bagian paling spesifik di bawah kursor di halaman mana pun (isi, menu, bilah atas, footer). */
export function targetOf(el) {
  const slug = state.cur || "beranda";
  const pick = (ref, label) => ({ ref: `${slug}/${ref}`, label, slug });
  const named = el.closest("[data-ref]");
  if (named) return pick(named.dataset.ref, named.dataset.label || named.dataset.ref);
  const hit = el.closest(".rq, .pq");
  if (hit) return pick(hit.id, `${hit.id} ${textOf(hit)}`.slice(0, 70));
  const sec = el.closest(".sec");
  if (sec) return pick(sec.id, sec.querySelector("h2")?.textContent.trim() || sec.id);
  const fig = el.closest("figure.diagram");
  if (fig) return pick("diagram-" + slugify(fig.querySelector("figcaption")?.textContent || "gambar"), fig.querySelector("figcaption")?.textContent.trim() || "Diagram");
  const card = el.closest(".tile, .step, .mk, .clay, .pg-card, section, article");
  if (card && el.closest("#view")) return pick(slugify(textOf(card)), textOf(card));
  if (el.closest("#nav")) { const a = el.closest("a, button"); return { ref: "menu/" + slugify(a?.textContent || "menu"), label: "Menu: " + (a?.textContent.trim() || ""), slug }; }
  if (el.closest("#head")) return pick("judul-halaman", "Judul halaman");
  if (el.closest(".foot")) return { ref: "footer", label: "Footer", slug };
  return { ref: slug, label: slug, slug };
}

export function issueUrl(t, teks, kutipan) {
  const link = `${location.origin}${location.pathname}#/${t.ref}`;
  const body = [`**Bagian:** \`${t.ref}\` (${t.label})`, `**Tautan:** ${link}`, "", "**Komentar:**", teks.trim(),
    ...(kutipan ? ["", "**Kutipan:**", "> " + kutipan.replace(/\n+/g, "\n> ")] : [])].join("\n");
  const title = `[komentar] ${t.ref}: ${teks.trim().replace(/\s+/g, " ").slice(0, 60)}`;
  return `${GH}/issues/new?labels=komentar&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export const listUrl = (t) => `${GH}/issues?q=${encodeURIComponent(`is:issue "${t.ref}"`)}`;

function closeMenu() { menu?.remove(); menu = null; }

function openForm(t, kutipan) {
  const box = document.createElement("form");
  box.className = "kom";
  box.innerHTML = `<p class="kom-ref">Bagian <code>${esc(t.ref)}</code>: ${esc(t.label)}</p>
    <label for="kom-t">Komentar atau usulan perbaikan</label>
    <textarea id="kom-t" rows="6" required placeholder="Tulis apa yang kurang jelas, salah, atau perlu diubah."></textarea>
    ${kutipan ? `<label class="ck"><input type="checkbox" id="kom-k"> Sertakan teks yang saya blok (akan tampil publik di GitHub)</label>` : ""}
    <p class="kom-note">Komentar dibuka sebagai GitHub Issue di tab baru dan perlu akun GitHub. Isinya publik, jadi jangan menulis nominal atau data pegawai.</p>
    <div class="kom-act"><button class="mk-btn" type="submit">Lanjut ke GitHub</button></div>`;
  box.onsubmit = (e) => {
    e.preventDefault();
    const k = box.querySelector("#kom-k")?.checked ? kutipan : "";
    window.open(issueUrl(t, box.querySelector("#kom-t").value, k), "_blank", "noopener");
    closeDialog();
  };
  showDialog({ icon: "doc", title: "Tambah komentar", subtitle: t.slug, body: box });
  box.querySelector("#kom-t").focus();
}

function openMenu(x, y, t, kutipan) {
  closeMenu();
  menu = document.createElement("div");
  menu.className = "ctx";
  menu.setAttribute("role", "menu");
  menu.innerHTML = `<div class="ctx-h">${esc(t.ref)}</div>
    <button role="menuitem" data-a="add">Tambah komentar di sini</button>
    <a role="menuitem" href="${listUrl(t)}" target="_blank" rel="noopener">Lihat komentar bagian ini</a>`;
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - r.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, window.innerHeight - r.height - 8)) + "px";
  menu.onclick = (e) => {
    if (e.target.closest("[data-a=add]")) { closeMenu(); openForm(t, kutipan); }
    else closeMenu();
  };
  menu.querySelector("button").focus();
}

export function initKomentar() {
  // Seluruh situs, dari beranda sampai halaman terakhir, termasuk menu dan bilah atas.
  document.addEventListener("contextmenu", (e) => {
    // Shift + klik kanan, kolom ketik, layar sandi, formulir komentar, dan tautan luar tetap memakai menu bawaan browser
    if (e.shiftKey || e.target.closest("#q, .gate, .kom, .ctx, textarea, input[type=password], a[href^='http']")) return;
    e.preventDefault();
    const r = e.target.getBoundingClientRect();
    const x = e.clientX || r.left, y = e.clientY || r.bottom;
    const kutipan = String(window.getSelection?.() || "").trim().slice(0, 400);
    openMenu(x, y, targetOf(e.target), kutipan);
  });
  document.addEventListener("click", (e) => { if (menu && !menu.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  window.addEventListener("scroll", closeMenu, { passive: true });
}
