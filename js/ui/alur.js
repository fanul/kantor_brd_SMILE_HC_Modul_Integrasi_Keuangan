// Halaman Alur proses: pilih alur, pilih langkah, lalu tonton adegan layar aplikasi dimainkan di panggung.
import { state, esc, linkTo, setAccent, jget } from "../state.js";
import { iconSvg } from "./icons.js";
import { mountScene } from "./adegan.js";

const pageOfReq = (id) => state.kebutuhan.find((r) => r.id === id)?.halaman || "sppd";
let layar = null;
// Urutan modul: Remunerasi, SPPD (dalam dan luar negeri), Pelatihan. f = indeks alur di alur.json.
const MOD = [{ l: "Remunerasi", f: [2], ik: "wallet" }, { l: "SPPD", f: [0, 1], s: ["Dalam negeri", "Luar negeri"], ik: "plane" }, { l: "Pelatihan", f: [3], ik: "cap" }];

// opts.modul: indeks MOD bila hanya satu modul yang ditampilkan (dipakai halaman Mockup).
export async function renderAlur(view, opts = {}) {
  layar ||= await jget("data/layar.json");
  const mods = opts.modul == null ? MOD : [MOD[opts.modul]];
  let cur = mods[0].f[0], step = 0, auto = false, speed = 1, ctl = null, nextT = null, token = 0;
  const flow = () => state.alur[cur];

  const stopAll = () => { token++; clearTimeout(nextT); ctl?.stop(); };

  async function play() {
    stopAll();
    const my = token;
    const box = view.querySelector("#sc");
    if (!box) return;
    ctl = mountScene(box, layar[`${cur}-${step}`]);
    const done = await ctl.play(speed);
    if (!done || my !== token || !view.isConnected) return;
    paintBtns(false);
    if (auto && step < flow().langkah.length - 1) nextT = setTimeout(() => { if (my === token && view.isConnected && view.querySelector(".al")) go(step + 1); }, 1700 / speed);
    else if (auto) { auto = false; paintBtns(false); }
  }

  function paintBtns(running) {
    const b = view.querySelector('[data-a="ulang"]');
    if (b) b.innerHTML = running ? `${iconSvg("play", 15)} Memutar…` : `${iconSvg("play", 15)} Putar ulang`;
    view.querySelector('[data-a="auto"]')?.setAttribute("aria-pressed", String(auto));
    view.querySelectorAll("[data-sp]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.sp === speed)));
  }

  function draw() {
    const f = flow(), s = f.langkah[step];
    setAccent(f.aksen, f.latar);
    const mi = MOD.findIndex((m) => m.f.includes(cur));
    const tabs = (opts.modul == null ? MOD.map((m, i) => `<button class="nb" data-mo="${i}" aria-pressed="${i === mi}">${iconSvg(m.ik, 15)} ${m.l}</button>`).join("") : "") +
      (MOD[mi].s ? `<span class="sp">${MOD[mi].f.map((x, i) => `<button class="nb" data-t="${x}" aria-pressed="${x === cur}">${MOD[mi].s[i]}</button>`).join("")}</span>` : "");
    const steps = f.langkah.map((l, i) => `<button class="step ${i === step ? "on" : i < step ? "done" : ""}" data-s="${i}" data-ref="proses${cur + 1}-langkah${i + 1}" data-label="${esc(f.judul)}, langkah ${i + 1}: ${esc(l.judul)}" aria-label="Langkah ${i + 1}: ${esc(l.judul)}">` +
      `<div class="ico">${iconSvg(l.ikon)}</div>${i + 1}. ${esc(l.judul)}<small>${esc(l.aktor)}</small></button>`).join("");
    const rules = (s.aturan || []).map((id) => `<a class="src" href="${linkTo(pageOfReq(id), id)}">${id}</a>`).join("");
    const docs = (s.dokumen || []).map((d) => `<span class="chip">${esc(d)}</span>`).join("");
    view.innerHTML = `<div class="al" style="--a:${f.aksen};--t:${f.latar}"><div class="ctrl">${tabs}</div><p>${esc(f.ringkas)}</p>` +
      `<div class="steps" role="list">${steps}</div><div class="track"><i style="width:${((step + 1) / f.langkah.length) * 100}%"></i></div>` +
      `<div class="al-grid"><div class="al-stage" data-ref="proses${cur + 1}-langkah${step + 1}" data-label="Adegan ${esc(f.judul)}, langkah ${step + 1}: ${esc(s.judul)}">` +
      `<div id="sc" aria-label="Peragaan layar aplikasi: ${esc(s.judul)}"></div>` +
      `<div class="al-bar"><button class="nb" data-a="ulang"></button><button class="nb" data-a="auto" aria-pressed="${auto}">Putar semua langkah</button>` +
      `<span class="sp"><button class="nb" data-sp="1" aria-pressed="${speed === 1}">1×</button><button class="nb" data-sp="2" aria-pressed="${speed === 2}">2×</button></span>` +
      `<span class="cnt">Langkah ${step + 1} dari ${f.langkah.length}</span></div></div>` +
      `<aside class="detail" data-ref="proses${cur + 1}-langkah${step + 1}-uraian" data-label="Uraian langkah ${step + 1}: ${esc(s.judul)}" aria-live="polite"><h3>${step + 1}. ${esc(s.judul)} <span class="src">${esc(s.aktor)}</span></h3><p>${s.apa}</p>` +
      `${s.catatan ? `<p class="sm">${s.catatan}</p>` : ""}${rules ? `<div>Aturan terkait: ${rules}</div>` : ""}${docs ? `<div>Dokumen: ${docs}</div>` : ""}` +
      `<div class="ctrl"><button class="nb" data-a="prev">Sebelumnya</button><button class="nb" data-a="next">Berikutnya</button></div></aside></div></div>`;
    view.querySelector(".step.on")?.scrollIntoView({ block: "nearest", inline: "center" });
    paintBtns(true);
    play();
  }

  const go = (n) => { step = Math.max(0, Math.min(flow().langkah.length - 1, n)); draw(); };

  view.onclick = (e) => {
    const mo = e.target.closest("[data-mo]"), t = e.target.closest("[data-t]"), s = e.target.closest("[data-s]"), a = e.target.closest("[data-a]")?.dataset.a, sp = e.target.closest("[data-sp]");
    if (mo) { auto = false; cur = MOD[+mo.dataset.mo].f[0]; step = 0; draw(); }
    else if (t) { auto = false; cur = +t.dataset.t; step = 0; draw(); }
    else if (s) { auto = false; go(+s.dataset.s); }
    else if (a === "prev") { auto = false; go(step - 1); }
    else if (a === "next") { auto = false; go(step + 1); }
    else if (a === "ulang") { paintBtns(true); play(); }
    else if (a === "auto") { auto = !auto; if (auto && step >= flow().langkah.length - 1) step = 0; auto ? draw() : (stopAll(), paintBtns(false)); }
    else if (sp) { speed = +sp.dataset.sp; paintBtns(false); }
  };
  draw();
}
