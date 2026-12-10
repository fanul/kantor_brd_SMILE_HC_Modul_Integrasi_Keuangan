// Halaman Preview per modul: proses pengguna (web dan ponsel) di kiri, jalannya data dan fungsi di kanan, tersinkron.
import { state, esc, linkTo, jget } from "../state.js";
import { mountApp } from "./fe/app.js";
import { mountTour } from "./fe/tour.js";
import { renderBackend } from "./be/player.js";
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
  view.innerHTML = `<div class="pv"><p class="sm pv-lead">Kiri: proses pengguna di web dan ponsel, dari pengajuan sampai persetujuan. Kanan: pesan antar komponen, fungsi, dan data yang berjalan di balik tiap aksi, sinkron dengan yang terjadi di kiri. Putar tur, atau klik sendiri. Angka adalah contoh.</p>` +
    `<section class="pv-split" id="pvSplit"><div class="pv-bar3"><b>Proses pengguna dan jalannya data</b><button type="button" class="nb" id="pvFull" aria-pressed="false">Layar penuh</button></div>` +
    `<div class="pv-cols"><div class="pv-left"><div class="pv-devs"><div class="pv-stage" id="pvApp" data-ref="${ref}-frontend" data-label="Prototipe frontend ${esc(cfg.judul)}"></div>` +
    `<div class="pv-hp" id="pvHp" data-ref="${ref}-ponsel" data-label="Ponsel ${esc(cfg.judul)}"></div></div></div>` +
    `<div class="pv-right" id="pvBe" data-ref="${ref}-backend" data-label="Backend ${esc(cfg.judul)}"></div></div>` +
    `<div class="pv-tourbar" id="pvTour" data-ref="${ref}-tur" data-label="Tur otomatis ${esc(cfg.judul)}"></div></section>` +
    `<section class="clay" data-ref="${ref}-rekomendasi" data-label="Rekomendasi desain ${esc(cfg.judul)}"><h2>Rekomendasi desain</h2><p class="sm">Pilihan yang dianggap terbaik untuk semua skenario, dengan dasar kebutuhan di BRD.</p>${rekomendasi(cfg)}</section>` +
    `<details class="clay pv-more" data-ref="${ref}-pendukung" data-label="Layar pendukung ${esc(cfg.judul)}"><summary>Skenario lain dan layar pendukung</summary><div id="pvMore"></div></details></div>`;
  const split = view.querySelector("#pvSplit");
  const player = renderBackend(view.querySelector("#pvBe"), be[k], cfg);
  const app = mountApp(view.querySelector("#pvApp"), cfg, data, {
    hp: view.querySelector("#pvHp"),
    onEvent: (ev) => { const m = cfg.sinkron?.[ev]; if (m) player.play(m[0], m[1], m[2]); },
  });
  mountTour(app, cfg.tur, view.querySelector("#pvTour"), split);

  const full = (on) => {
    split.classList.toggle("pv-full", on);
    document.documentElement.classList.toggle("pv-lock", on);
    view.querySelector("#pvFull").setAttribute("aria-pressed", String(on));
    view.querySelector("#pvFull").textContent = on ? "Keluar layar penuh" : "Layar penuh";
  };
  view.querySelector("#pvFull").onclick = () => full(!split.classList.contains("pv-full"));
  const esk = (e) => { if (e.key === "Escape" && split.classList.contains("pv-full")) full(false); };
  document.addEventListener("keydown", esk);
  if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (!split.isConnected) { document.removeEventListener("keydown", esk); document.documentElement.classList.remove("pv-lock"); } }).observe(view, { childList: true });

  let moreDone = false;
  view.querySelector(".pv-more").addEventListener("toggle", (e) => {
    if (e.target.open && !moreDone) { moreDone = true; renderMock(view.querySelector("#pvMore"), k); }
  });
}
