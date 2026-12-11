// Menu samping: halaman dikelompokkan per bab. Di layar lebar menu selalu terbuka.
import { state, $, esc } from "../state.js";
import { iconSvg } from "./icons.js";
import { orderedPages, GROUP_NOTE } from "../pages.js";

function setMenu(open) {
  $("side").classList.toggle("open", open);
  $("scrim").classList.toggle("open", open);
  $("side").setAttribute("aria-hidden", String(!open));
  $("ham").setAttribute("aria-expanded", String(open));
}

export function renderSidebar() {
  let last = "", html = "";
  for (const p of orderedPages(state.halaman)) {
    if (p.grup !== last) {
      const note = GROUP_NOTE[p.grup] ? `<small class="gn">${esc(GROUP_NOTE[p.grup])}</small>` : "";
      html += `<li class="gl" role="presentation">${esc(p.grup)}${note}</li>`; last = p.grup;
    }
    const st = p.slug === "pertanyaan" ? `<span class="st">${state.pertanyaan.filter((q) => q.status !== "terjawab").length}</span>`
      : p.slug === "kebutuhan" ? `<span class="st">${state.kebutuhan.length}</span>` : "";
    html += `<li><a href="#/${p.slug}" data-slug="${p.slug}">${iconSvg(p.ikon, 20)}<span>${esc(p.judul)}</span>${st}</a></li>`;
  }
  $("nav").innerHTML = html;
  const open = state.pertanyaan.filter((q) => q.status === "terbuka").length;
  const done = state.pertanyaan.filter((q) => q.status === "terjawab").length;
  $("pb").textContent = `${state.kebutuhan.length} kebutuhan`;
  $("pp").textContent = `${done} dari ${state.pertanyaan.length} pertanyaan terjawab, ${open} belum dijawab.`;
}

export function markActive(slug) {
  for (const a of $("nav").querySelectorAll("a")) {
    if (a.dataset.slug === slug) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

const wide = () => matchMedia("(min-width: 1100px)").matches;

/** Di layar lebar menu bisa diminimalkan; pilihannya diingat per perangkat. */
function setMini(v) {
  document.querySelector(".app").classList.toggle("mini", v);
  $("ham").setAttribute("aria-expanded", String(!v));
  try { localStorage.setItem("brd.menu.mini", v ? "1" : "0"); } catch { /* mode privat */ }
}

export function initSidebar() {
  try { if (wide() && localStorage.getItem("brd.menu.mini") === "1") setMini(true); } catch { /* abaikan */ }
  $("ham").addEventListener("click", () => (wide() ? setMini(false) : setMenu(true)));
  $("scrim").addEventListener("click", () => setMenu(false));
  $("xs").addEventListener("click", () => (wide() ? setMini(true) : setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  $("nav").addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
}
