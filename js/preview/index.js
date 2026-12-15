// Halaman Preview per modul. UI/UX tampil besar di panggung; backend dan ponsel mengecil di dok bawah.
// Saat ada event penting (aksi yang memicu backend, notifikasi), fokus pindah ke backend lalu ke ponsel, kemudian kembali ke UI.
import { state, esc, linkTo, jget } from "../state.js";
import { reduced } from "../state.js";
import { mountApp } from "./fe/app.js";
import { mountTour } from "./fe/tour.js";
import { renderBackend } from "./be/player.js";
import { mountPanggung } from "./panggung.js";

const KEY = { remunerasi: "rem", sppd: "sppd", pelatihan: "pel" };
const pageOfReq = (id) => state.kebutuhan.find((r) => r.id === id)?.halaman;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const refs = (s) => s.replace(/\b[A-Z]{3}-\d+\b/g, (id) => (pageOfReq(id) ? `<a class="src" href="${linkTo(pageOfReq(id), id)}">${id}</a>` : id));

function rekomendasi(cfg) {
  return `<ul class="pv-rek">${cfg.rek.map(([t, d, r]) => `<li><b>${esc(t)}</b><p>${esc(d)}</p><span>${refs(esc(r))}</span></li>`).join("")}</ul>`;
}

const pane = (p, lbl, inner) => `<div class="pv-pane" data-p="${p}">${inner}<button type="button" class="pv-pane-lbl" hidden aria-label="Fokus ke ${lbl}"><span>${lbl}</span></button></div>`;

export async function renderPreview(view, slug) {
  const k = KEY[slug];
  const [data, be] = await Promise.all([jget("data/preview.json"), jget("data/backend.json")]);
  const cfg = data[k], ref = `preview-${slug}`;
  view.innerHTML = `<div class="pv"><p class="sm pv-lead">UI/UX tampil besar. Saat ada notifikasi atau event penting, panggung pindah fokus ke backend (UI dijeda dan event diterangkan), lalu ke ponsel, lalu kembali ke UI. Putar tur, atau klik sendiri. Angka adalah contoh.</p>` +
    `<section class="pv-split" id="pvSplit"><div class="pv-bar3"><b>Proses pengguna dan jalannya data</b><div class="pv-zm" role="group" aria-label="Zoom panel yang sedang fokus">` +
    `<span class="pv-zmh">Ctrl + roda untuk zoom, Spasi + seret untuk geser</span>` +
    `<button type="button" class="nb" id="pvZmK" aria-label="Perkecil">&minus;</button><button type="button" class="nb" id="pvZmR" aria-label="Kembali ke ukuran pas" title="Kembali ke ukuran pas">100%</button><button type="button" class="nb" id="pvZmB" aria-label="Perbesar">+</button>` +
    `<button type="button" class="nb" id="pvFull" aria-pressed="false">Layar penuh</button></div></div>` +
    `` +
    `<div class="pv-stage2" id="pvStage" data-fokus="web"><div class="pv-sub" aria-live="polite"></div>` +
    pane("web", "Web", `<div class="pv-stage" id="pvApp" data-ref="${ref}-frontend" data-label="Prototipe frontend ${esc(cfg.judul)}"></div>`) +
    pane("be", "Backend", `<div class="pv-be" id="pvBe" data-ref="${ref}-backend" data-label="Backend ${esc(cfg.judul)}"></div>`) +
    pane("hp", "Ponsel", `<div class="pv-hp" id="pvHp" data-ref="${ref}-ponsel" data-label="Ponsel ${esc(cfg.judul)}"></div>`) +
    `</div><div class="pv-tourbar" id="pvTour" data-ref="${ref}-tur" data-label="Tur otomatis ${esc(cfg.judul)}"></div></section>` +
    `<section class="clay" data-ref="${ref}-rekomendasi" data-label="Rekomendasi desain ${esc(cfg.judul)}"><h2>Rekomendasi desain</h2><p class="sm">Pilihan yang dianggap terbaik untuk semua skenario, dengan dasar kebutuhan di BRD.</p>${rekomendasi(cfg)}</section>` +
    `</div>`;
  const split = view.querySelector("#pvSplit"), stage = view.querySelector("#pvStage");
  const zr = view.querySelector("#pvZmR");
  const pg = mountPanggung(stage, reduced, (z) => { zr.textContent = `${Math.round(z * 100)}%`; });
  view.querySelector("#pvZmK").onclick = () => pg.zoom(1 / 1.4);
  view.querySelector("#pvZmB").onclick = () => pg.zoom(1.4);
  zr.onclick = () => pg.zoom(0);
  const player = renderBackend(view.querySelector("#pvBe"), be[k], cfg);

  let seen = 0, rantai = Promise.resolve(), sibuk = 0;
  async function koreografi(m, S) {
    const sp = app.speed || 1;
    sibuk++; split.classList.add("pv-sibuk");
    try {
      await pg.fokus("be");
      await wait(300 / sp);
      await player.play(m[0], m[1], m[2], sp);
      const baru = S.hp.notifs.length > seen;
      seen = S.hp.notifs.length;
      if (baru) { await pg.fokus("hp"); await wait(2400 / sp); }
      if (!app.tur) await pg.fokus("web");
    } finally { if (!--sibuk) split.classList.remove("pv-sibuk"); }
  }

  const app = mountApp(view.querySelector("#pvApp"), cfg, data, {
    hp: view.querySelector("#pvHp"),
    onEvent: (ev, S) => { const m = cfg.sinkron?.[ev]; if (m) rantai = rantai.then(() => koreografi(m, S)); },
  });
  app.fokus = pg.fokus;
  app.jangkau = pg.jangkau;
  app.tunggu = () => rantai;
  const resetAsli = app.reset;
  seen = app.state().hp.notifs.length; // tugas persetujuan bawaan tidak dihitung sebagai notifikasi baru
  app.reset = () => { resetAsli(); seen = app.state().hp.notifs.length; rantai = Promise.resolve(); pg.fokus("web", true); };
  mountTour(app, cfg.tur, view.querySelector("#pvTour"), stage);

  const full = (on) => {
    split.classList.toggle("pv-full", on);
    document.documentElement.classList.toggle("pv-lock", on);
    view.querySelector("#pvFull").setAttribute("aria-pressed", String(on));
    view.querySelector("#pvFull").textContent = on ? "Keluar layar penuh" : "Layar penuh";
    requestAnimationFrame(() => pg.tata(true));
  };
  view.querySelector("#pvFull").onclick = () => full(!split.classList.contains("pv-full"));
  const esk = (e) => { if (e.key === "Escape" && split.classList.contains("pv-full")) full(false); };
  document.addEventListener("keydown", esk);
  if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (!split.isConnected) { pg.lepasPapan(); document.removeEventListener("keydown", esk); document.documentElement.classList.remove("pv-lock"); } }).observe(view, { childList: true });
}
