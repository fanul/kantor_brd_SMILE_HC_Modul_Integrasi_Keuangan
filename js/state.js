import { getJson } from "./secure.js";

// Keadaan bersama dan bantuan kecil yang dipakai semua komponen.

export const state = { halaman: [], kebutuhan: [], pertanyaan: [], alur: [], cur: null, filter: { prio: "semua", sumber: "semua" } };

export const $ = (id) => document.getElementById(id);
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
export const plain = (html) => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export function setAccent(a, t) {
  document.documentElement.style.setProperty("--a", a || "#8b74e8");
  document.documentElement.style.setProperty("--t", t || "#ece6ff");
}

export function flash(el) {
  if (!el) return;
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

// Semua isi dibaca dari terkunci/ dan didekripsi di browser (lihat secure.js).
export const jget = (path) => getJson(path);

export const pageOf = (slug) => state.halaman.find((p) => p.slug === slug);
export const linkTo = (slug, anchor) => `#/${slug}${anchor ? "/" + anchor : ""}`;
