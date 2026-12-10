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
import { mountMockSlots } from "./mock/index.js";
import { renderPreview } from "./preview/index.js";
import { renderAudit } from "./ui/audit.js";

const cache = {};
const REDIR = { alur: "preview-sppd", mockup: "preview-sppd" };

async function fragments(p) {
  if (cache[p.slug]) return cache[p.slug];
  const parts = await Promise.all(p.fragmen.map((f) => getText(`halaman/${p.slug}/${f}`)));
  return (cache[p.slug] = parts);
}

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
  document.title = `${p.judul} · BRD Modul Keuangan`;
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
  $("bfil").innerHTML = "";
  $("chips").hidden = true;
  header(p);
  try {
    if (slug === "beranda") renderHome(view);
    else if (slug.startsWith("preview-")) await renderPreview(view, slug.slice(8));
    else if (slug === "audit") await renderAudit(view);
    else {
      view.innerHTML = wrap(await fragments(p));
      makeSections(view);
      renderReqSlots(view);
      renderPertanyaan(view);
      mountReqFilters(view);
      mountMockSlots(view);
      renderChips(view);
      await renderFlows(view);
    }
  } catch (e) {
    view.innerHTML = `<div class="callout q">Halaman gagal dimuat: ${esc(e.message)}</div>`;
  }
  if (anchor) goAnchor(anchor); else scrollTo({ top: 0 });
}
