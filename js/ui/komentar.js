// Klik kanan pada bagian mana pun untuk menambah komentar. Komentar dikirim sebagai GitHub Issue
// berjudul "[komentar] <bagian>: ...", supaya bisa dibaca ulang dengan scripts/komentar.py.
import { state, esc } from "../state.js";
import { showDialog, closeDialog } from "./dialog.js";

const REPO = "fanul/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan";
const GH = `https://github.com/${REPO}`;
let menu = null;

/** Cari bagian paling spesifik di bawah kursor: kebutuhan, pertanyaan, bagian, lalu halaman. */
export function targetOf(el) {
  const slug = state.cur || "beranda";
  const hit = el.closest(".rq, .pq, .sec");
  if (!hit) return { ref: slug, label: slug, slug };
  if (hit.matches(".rq, .pq")) {
    const t = hit.querySelector("h3, .ttl, strong, b");
    return { ref: `${slug}/${hit.id}`, label: `${hit.id}${t ? " " + t.textContent.trim().slice(0, 60) : ""}`, slug };
  }
  const h = hit.querySelector("h2");
  return { ref: `${slug}/${hit.id}`, label: h ? h.textContent.trim() : hit.id, slug };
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
  const view = document.getElementById("view");
  view.addEventListener("contextmenu", (e) => {
    if (e.shiftKey || e.target.closest("input, textarea, a[href^='http']")) return; // Shift + klik kanan: menu bawaan browser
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
