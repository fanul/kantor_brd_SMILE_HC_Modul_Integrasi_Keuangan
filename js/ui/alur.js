// Stepper proses bisnis: pilih alur, putar otomatis atau klik langkahnya.
import { state, esc, linkTo, setAccent } from "../state.js";
import { iconSvg } from "./icons.js";

const pageOfReq = (id) => state.kebutuhan.find((r) => r.id === id)?.halaman || "sppd";

export function renderAlur(view) {
  let cur = 0, step = 0, timer = null;
  const flow = () => state.alur[cur];

  const draw = () => {
    const f = flow(), s = f.langkah[step];
    setAccent(f.aksen, f.latar);
    const tabs = state.alur.map((x, i) => `<button class="nb" data-t="${i}" aria-pressed="${i === cur}">${esc(x.judul)}</button>`).join("");
    const steps = f.langkah.map((l, i) => `<button class="step ${i === step ? "on" : i < step ? "done" : ""}" data-s="${i}" aria-label="Langkah ${i + 1}: ${esc(l.judul)}">` +
      `<div class="ico">${iconSvg(l.ikon)}</div>${i + 1}. ${esc(l.judul)}<small>${esc(l.aktor)}</small></button>`).join("");
    const rules = (s.aturan || []).map((id) => `<a class="src" href="${linkTo(pageOfReq(id), id)}">${id}</a>`).join("");
    const docs = (s.dokumen || []).map((d) => `<span class="chip">${esc(d)}</span>`).join("");
    view.innerHTML = `<div class="alur" style="--a:${f.aksen};--t:${f.latar}"><div class="ctrl">${tabs}</div><p>${esc(f.ringkas)}</p>` +
      `<div class="steps" role="list">${steps}</div><div class="track"><i style="width:${((step + 1) / f.langkah.length) * 100}%"></i></div>` +
      `<div class="detail" aria-live="polite"><h3>${step + 1}. ${esc(s.judul)} <span class="src">${esc(s.aktor)}</span></h3><p>${s.apa}</p>` +
      `${s.catatan ? `<p class="sm">${s.catatan}</p>` : ""}${rules ? `<div>Aturan terkait: ${rules}</div>` : ""}${docs ? `<div>Dokumen: ${docs}</div>` : ""}</div>` +
      `<div class="ctrl"><button class="nb" data-a="prev">Sebelumnya</button><button class="nb" data-a="play">${timer ? "Jeda" : "Putar otomatis"}</button>` +
      `<button class="nb" data-a="next">Berikutnya</button><span class="cnt">Langkah ${step + 1} dari ${f.langkah.length}</span></div></div>`;
    view.querySelector(".step.on")?.scrollIntoView({ block: "nearest", inline: "center" });
  };

  const stop = () => { clearInterval(timer); timer = null; };
  const go = (n) => { step = Math.max(0, Math.min(flow().langkah.length - 1, n)); draw(); };
  const tick = () => { if (step >= flow().langkah.length - 1) { stop(); draw(); } else go(step + 1); };

  view.onclick = (e) => {
    const t = e.target.closest("[data-t]"), s = e.target.closest("[data-s]"), a = e.target.closest("[data-a]")?.dataset.a;
    if (t) { stop(); cur = +t.dataset.t; step = 0; draw(); }
    else if (s) { stop(); go(+s.dataset.s); }
    else if (a === "prev") { stop(); go(step - 1); }
    else if (a === "next") { stop(); go(step + 1); }
    else if (a === "play") { if (timer) { stop(); draw(); } else { if (step >= flow().langkah.length - 1) step = 0; timer = setInterval(tick, 2800); draw(); } }
  };
  draw();
}
