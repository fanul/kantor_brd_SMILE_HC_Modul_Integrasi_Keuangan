// Halaman Preview per modul: tab Frontend (prototipe CRUD + tur) dan Backend (jalannya data dan fungsi).
import { state, esc, linkTo, jget } from "../state.js";
import { mountApp } from "./fe/app.js";
import { mountTour } from "./fe/tour.js";
import { renderMock } from "../mock/index.js";

const KEY = { remunerasi: "rem", sppd: "sppd", pelatihan: "pel" };
const pageOfReq = (id) => state.kebutuhan.find((r) => r.id === id)?.halaman;

const refs = (s) => s.replace(/\b[A-Z]{3}-\d+\b/g, (id) => (pageOfReq(id) ? `<a class="src" href="${linkTo(pageOfReq(id), id)}">${id}</a>` : id));

function rekomendasi(cfg) {
  return `<ul class="pv-rek">${cfg.rek.map(([t, d, r]) => `<li><b>${esc(t)}</b><p>${esc(d)}</p><span>${refs(esc(r))}</span></li>`).join("")}</ul>`;
}

export async function renderPreview(view, slug) {
  const k = KEY[slug];
  const [data, be] = await Promise.all([jget("data/preview.json"), jget("data/backend.json")]);
  const cfg = data[k], ref = `preview-${slug}`;
  view.innerHTML = `<div class="pv"><div class="ctrl pv-main" role="tablist"><button class="nb" role="tab" data-tab="fe" aria-pressed="true">Frontend: jalannya UI/UX</button>` +
    `<button class="nb" role="tab" data-tab="be" aria-pressed="false">Backend: jalannya data dan fungsi</button></div>` +
    `<section id="pvFe"><p class="sm pv-lead">Prototipe di bawah berisi tabel CRUD, wizard tambah, isian karyawan, dan aksi akhir. Tur memutar klik dan ketikan sungguhan; tombol Coba sendiri menghentikan tur supaya Anda bisa memakainya. Angka adalah contoh.</p>` +
    `<div class="pv-grid"><div class="pv-stage" id="pvApp" data-ref="${ref}-frontend" data-label="Prototipe frontend ${esc(cfg.judul)}"></div>` +
    `<aside class="pv-side" id="pvTour" data-ref="${ref}-tur" data-label="Tur otomatis ${esc(cfg.judul)}"></aside></div>` +
    `<section class="clay" data-ref="${ref}-rekomendasi" data-label="Rekomendasi desain ${esc(cfg.judul)}"><h2>Rekomendasi desain</h2><p class="sm">Pilihan yang dianggap terbaik untuk semua skenario, dengan dasar kebutuhan di BRD.</p>${rekomendasi(cfg)}</section>` +
    `<details class="clay pv-more" data-ref="${ref}-pendukung" data-label="Layar pendukung ${esc(cfg.judul)}"><summary>Skenario lain dan layar pendukung</summary><div id="pvMore"></div></details></section>` +
    `<section id="pvBe" hidden data-ref="${ref}-backend" data-label="Backend ${esc(cfg.judul)}"></section></div>`;
  const app = mountApp(view.querySelector("#pvApp"), cfg, data);
  mountTour(app, cfg.tur, view.querySelector("#pvTour"));
  let beDone = false, moreDone = false;
  view.querySelector(".pv-main").onclick = async (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    view.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    view.querySelector("#pvFe").hidden = b.dataset.tab !== "fe";
    view.querySelector("#pvBe").hidden = b.dataset.tab !== "be";
    if (b.dataset.tab === "be" && !beDone) {
      beDone = true;
      const { renderBackend } = await import("./be/player.js");
      renderBackend(view.querySelector("#pvBe"), be[k], cfg);
    }
  };
  view.querySelector(".pv-more").addEventListener("toggle", (e) => {
    if (e.target.open && !moreDone) { moreDone = true; renderMock(view.querySelector("#pvMore"), k); }
  });
}
