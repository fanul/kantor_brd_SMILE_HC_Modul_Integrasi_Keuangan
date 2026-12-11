// Router berbasis hash: #/halaman/jangkar. Memuat fragmen, memasang komponen interaktif.
import { state, $, esc, setAccent, flash, pageOf } from "./state.js";
import { getText } from "./secure.js";
import { SPECIAL } from "./pages.js";
import { iconSvg } from "./ui/icons.js";
import { markActive } from "./ui/sidebar.js";
import { makeSections, renderChips, openSection } from "./ui/toc.js";
import { renderReqSlots, mountReqFilters } from "./ui/req.js";
import { renderPertanyaan } from "./ui/pert.js";
import { renderHome } from "./ui/home.js";
import { renderFlows } from "./ui/flow.js";
import { renderUseCases } from "./ui/usecase.js";
import { renderGambar } from "./ui/gambar.js";
import { renderRujukan } from "./ui/rujuk.js";
import { mountMockSlots } from "./mock/index.js";
import { renderPreview } from "./preview/index.js";
import { renderAudit } from "./ui/audit.js";

const cache = {};
let seq = 0;
const REDIR = { alur: "preview-sppd", mockup: "preview-sppd" };

const maju = {}; // slug -> { n, fn }: kemajuan muat dan penerimanya, supaya bilah progres ikut meski halaman sudah dimuat lebih dulu di latar
function fragments(p, onStep) {
  const m = (maju[p.slug] ||= { n: 0, fn: null });
  m.fn = onStep || null; onStep?.(m.n / p.fragmen.length);
  if (!cache[p.slug]) {
    cache[p.slug] = Promise.all(p.fragmen.map((f) => getText(`halaman/${p.slug}/${f}`).then((h) => { m.fn?.(++m.n / p.fragmen.length); return h; })))
      .catch((e) => { delete cache[p.slug]; m.n = 0; throw e; });
  }
  return cache[p.slug];
}

/** Muat fragmen sebuah halaman di latar (saat kursor mendekati menu atau saat browser menganggur), supaya klik berikutnya langsung siap. */
function prefetch(slug) {
  const p = pageOf(slug);
  if (p?.fragmen && !cache[p.slug]) fragments(p).catch(() => {});
}
document.addEventListener("pointerover", (e) => { const a = e.target.closest?.('a[href^="#/"]'); if (a) prefetch(a.getAttribute("href").slice(2).split("/")[0]); }, { passive: true });
document.addEventListener("focusin", (e) => { const a = e.target.closest?.('a[href^="#/"]'); if (a) prefetch(a.getAttribute("href").slice(2).split("/")[0]); });
let hangat = false;
/** Setelah halaman pertama tampil, muat sisa halaman satu per satu ketika browser menganggur. */
function panaskan() {
  if (hangat) return; hangat = true;
  const antre = state.halaman.filter((p) => p.fragmen && !cache[p.slug]).map((p) => p.slug);
  const lanjut = () => { const s = antre.shift(); if (!s) return; prefetch(s); setTimeout(() => (window.requestIdleCallback || setTimeout)(lanjut), 400); };
  (window.requestIdleCallback || setTimeout)(lanjut);
}

let glass;
/** Lapisan kaca di atas konten: tampil seketika saat menu diklik, hilang sendiri saat halaman baru siap. */
function showGlass(title) {
  if (!glass) {
    glass = document.createElement("div");
    glass.id = "glass"; glass.className = "glass"; glass.setAttribute("role", "status"); glass.setAttribute("aria-live", "polite");
    glass.innerHTML = '<div class="glass-c"><i class="glass-sp"></i><b></b><div class="ld-bar"><i></i></div></div>';
    document.body.append(glass);
  }
  glass.querySelector("b").textContent = `Memuat ${title}`;
  const bar = glass.querySelector(".ld-bar i");
  bar.style.animation = "none"; bar.style.width = ""; void bar.offsetWidth; bar.style.animation = "";
  glass.classList.add("on");
  return (f) => { bar.style.animation = "none"; bar.style.width = `${Math.round(12 + 84 * f)}%`; };
}
const hideGlass = () => glass?.classList.remove("on");
/** Beri browser kesempatan menggambar sebelum pekerjaan berat berikutnya, supaya lapisan kaca dan klik berikutnya tidak tertahan. */
const tick = () => new Promise((r) => {
  let selesai = false;
  const f = () => { if (!selesai) { selesai = true; r(); } };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(f, 0));
  setTimeout(f, 60); // tab di latar belakang tidak menggambar, jangan menunggu selamanya
});

document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a) return;
  const s = a.getAttribute("href").slice(2).split("/")[0];
  if (s && s !== state.cur) showGlass((SPECIAL.find((x) => x.slug === s) || pageOf(s))?.judul || s);
}, true);

const wrap = (parts) => parts.map((h, i) => {
  if (!/^\s*<h2/.test(h)) return `<div class="intro">${h}</div>`;
  const id = (h.match(/<h2[^>]*id="([^"]+)"/) || [])[1] || `s${i}`;
  return `<section class="sec" id="${id}">${h}</section>`;
}).join("");

function goAnchor(a) {
  const el = document.getElementById(a);
  if (!el) return;
  openSection(el);
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  flash(el);
}

function header(p) {
  setAccent(p.aksen, p.latar);
  $("head").innerHTML = `<div class="ico">${iconSvg(p.ikon, 28)}</div><h1>${esc(p.judul)}</h1><p>${esc(p.ringkas || "")}</p>`;
  document.title = `${p.judul} · SMILE-HC Modul Payment`;
  markActive(p.slug);
}

export async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const slug = parts[0] || "beranda", anchor = parts.slice(1).join("/");
  if (REDIR[slug]) { location.replace(`#/${REDIR[slug]}`); return; }
  if (slug === state.cur) { if (anchor) goAnchor(anchor); else scrollTo({ top: 0 }); return; }
  const p = SPECIAL.find((x) => x.slug === slug) || pageOf(slug);
  const view = $("view");
  if (!p) { view.innerHTML = '<div class="callout q">Halaman tidak ditemukan. Pakai menu di samping.</div>'; return; }
  state.cur = slug;
  const mine = ++seq;
  $("bfil").innerHTML = "";
  $("chips").hidden = true;
  header(p);
  const step = showGlass(p.judul);
  const batal = () => mine !== seq;
  try {
    await tick(); if (batal()) return;
    if (slug === "beranda") renderHome(view);
    else if (slug.startsWith("preview-")) await renderPreview(view, slug.slice(8));
    else if (slug === "audit") await renderAudit(view);
    else {
      const parts = await fragments(p, step);
      if (batal()) return;
      view.innerHTML = wrap(parts);
      await tick(); if (batal()) return;
      makeSections(view);
      renderReqSlots(view);
      renderPertanyaan(view);
      mountReqFilters(view);
      await tick(); if (batal()) return;
      mountMockSlots(view);
      renderRujukan(view);
      renderUseCases(view);
      renderGambar(view); // tidak ditunggu: sketsa muncul sendiri setelah didekripsi
      renderChips(view);
      await renderFlows(view);
    }
  } catch (e) {
    if (batal()) return;
    view.innerHTML = `<div class="callout q">Halaman gagal dimuat: ${esc(e.message)}</div>`;
  }
  if (batal()) return;
  hideGlass();
  panaskan();
  if (anchor) goAnchor(anchor); else scrollTo({ top: 0 });
}
