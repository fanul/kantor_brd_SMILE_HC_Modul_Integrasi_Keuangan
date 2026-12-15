// Tur otomatis: kursor palsu menggerakkan prototipe lewat klik dan ketikan sungguhan, dengan narasi dan daftar langkah.
import { reduced } from "../../state.js";
import { iconSvg } from "../../ui/icons.js";
import { esc } from "./fn.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const inputEv = (el) => new (el.ownerDocument.defaultView.Event)("input", { bubbles: true });
const find = (roots, t) => { for (const r of roots) { const e = r.querySelector(`[data-t="${String(t).replace(/"/g, '\\"')}"]`); if (e) return e; } return null; };

function reveal(el, stop) {
  for (let p = el.parentElement; p && p !== stop; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2) {
      const a = p.getBoundingClientRect(), b = el.getBoundingClientRect();
      if (b.bottom > a.bottom - 8 || b.top < a.top + 8) p.scrollTop += b.top - a.top - a.height / 2 + b.height / 2;
      if (b.right > a.right - 8 || b.left < a.left + 8) p.scrollLeft += b.left - a.left - a.width / 2 + b.width / 2;
    }
  }
}

/** stage: elemen pembungkus web dan ponsel tempat kursor bergerak (bawaan: area web). */
export function mountTour(app, tours, panel, stage) {
  const host = app.el, area = stage || host.querySelector(".pva");
  const cur = document.createElement("div");
  cur.className = "pv-cursor"; cur.hidden = true; cur.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 3l14 8-6 2 4 7-3 1.5-4-7-5 4z" fill="#2b2350" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><i></i>';
  area.append(cur);
  let ti = 0, doneIdx = -1, idx = 0, playing = false, token = 0, speed = 1, say = "";
  const steps = () => tours[ti].langkah;
  const ms = (n) => (reduced() ? Math.min(n, 120) : n / speed);

  async function moveTo(el) {
    reveal(el, area);
    await app.jangkau?.(el);
    const a = area.getBoundingClientRect(), b = el.getBoundingClientRect();
    cur.hidden = false;
    cur.style.transitionDuration = reduced() ? "0s" : `${0.7 / speed}s`;
    cur.style.transform = `translate(${b.left - a.left + Math.min(b.width * 0.55, 90)}px, ${b.top - a.top + b.height * 0.6}px)`;
    await wait(ms(780));
  }

  async function exec(s, instant, my) {
    const el = s.t ? find(app.roots || [host], s.t) : null;
    if (s.a === "tunggu") { if (!instant) await wait(ms(s.ms || 800)); return; }
    if (!el) { if (s.t) console.warn("Tur: elemen tidak ditemukan", s.t); return; }
    if (!instant) {
      if (app.fokus) await app.fokus(app.roots?.[1]?.contains(el) ? "hp" : "web");
      if (my !== token) return;
      await moveTo(el); if (my !== token) return;
    }
    if (s.a === "klik") {
      if (!instant) { cur.classList.add("tap"); await wait(ms(180)); cur.classList.remove("tap"); }
      if (!el.disabled) el.click();
      if (!instant) await app.tunggu?.();
    } else if (s.a === "isi") {
      el.focus?.();
      const v = String(s.v);
      if (instant) { el.value = v; el.dispatchEvent(inputEv(el)); return; }
      el.value = "";
      for (let i = 1; i <= v.length; i++) {
        if (my !== token) return;
        el.value = v.slice(0, i); el.dispatchEvent(inputEv(el));
        await wait(ms(Math.min(60, 900 / v.length)));
      }
    } else if (s.a === "lihat" && !instant) {
      el.classList.add("pv-hl"); await wait(ms(900)); el.classList.remove("pv-hl");
    }
  }

  const miles = () => steps().map((s, i) => [i, s]).filter(([, s]) => s.say);
  function paint() {
    const ms2 = miles(), n = ms2.filter(([i]) => i <= idx).length;
    const s = steps()[idx];
    if (s?.say) say = s.say;
    panel.querySelector(".pv-say").innerHTML = `<b>${n ? `Langkah ${n} dari ${ms2.length}` : "Siap diputar"}</b><p>${esc(say || tours[ti].ringkas)}</p>`;
    const sub = area.querySelector(".pv-sub");
    if (sub) { sub.textContent = say || tours[ti].ringkas; sub.classList.toggle("on", playing || n > 0); }
    app.speed = speed;
    panel.querySelector(".pv-prog i").style.width = `${((doneIdx + 1) / steps().length) * 100}%`;
    panel.querySelectorAll(".pv-tl2 li").forEach((li) => li.classList.toggle("on", +li.dataset.i === (ms2.filter(([i]) => i <= idx).at(-1) || [-1])[0]));
    const b = panel.querySelector('[data-tr="play"]');
    b.innerHTML = playing ? `${iconSvg("pause", 15)} Jeda` : `${iconSvg("play", 15)} ${doneIdx >= steps().length - 1 ? "Putar ulang" : doneIdx >= 0 ? "Lanjutkan" : "Putar tur"}`;
    panel.querySelectorAll("[data-sp]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.sp === speed)));
    panel.querySelectorAll("[data-ti]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.ti === ti)));
  }

  async function run(from) {
    const my = ++token;
    playing = true; cur.hidden = false; app.tur = true;
    for (let i = from; i < steps().length; i++) {
      if (my !== token) return;
      idx = i; paint();
      await exec(steps()[i], false, my);
      if (my !== token) return;
      doneIdx = i;
      await wait(ms(steps()[i].ms ?? (steps()[i].say ? 1300 : 350)));
    }
    if (my === token) { playing = false; cur.hidden = true; app.tur = false; paint(); }
  }

  function stop() { token++; playing = false; app.tur = false; cur.hidden = true; paint(); }
  function seek(i) {
    token++; playing = false; app.tur = false; app.reset(); cur.hidden = true; app.fokus?.("web", true);
    app.senyap?.(true);
    for (let j = 0; j < i; j++) exec(steps()[j], true, token);
    app.senyap?.(false);
    doneIdx = i - 1; idx = i; paint();
  }
  const start = (i) => { seek(i); run(i); };

  function build() {
    panel.innerHTML = `<div class="pv-tp"><div class="pv-pills" role="group" aria-label="Skenario">${tours.map((t, i) => `<button type="button" data-ti="${i}" aria-pressed="${i === ti}">${esc(t.judul)}</button>`).join("")}</div>` +
      `<div class="pv-say" aria-live="polite"></div><div class="pv-tbar"><button type="button" class="mk-btn" data-tr="play"></button><button type="button" class="nb" data-tr="ulang">${iconSvg("reset", 15)} Dari awal</button>` +
      `<span class="pv-pills"><button type="button" data-sp="1">1×</button><button type="button" data-sp="2">2×</button></span><button type="button" class="nb" data-tr="coba">Coba sendiri</button></div><div class="pv-prog"><i></i></div>` +
      `<ol class="pv-tl2">${miles().map(([i, s], n) => `<li data-i="${i}"><button type="button" data-tr="go" data-i="${i}"><i>${n + 1}</i>${esc(s.say.split(/(?<=[.!?])\s/)[0])}</button></li>`).join("")}</ol></div>`;
    paint();
  }

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.ti !== undefined) { ti = +b.dataset.ti; stop(); seek(0); build(); }
    else if (b.dataset.sp) { speed = +b.dataset.sp; paint(); }
    else if (b.dataset.tr === "play") { if (playing) stop(); else if (doneIdx >= steps().length - 1) start(0); else run(doneIdx + 1); }
    else if (b.dataset.tr === "ulang") start(0);
    else if (b.dataset.tr === "coba") { stop(); seek(0); say = "Silakan coba sendiri: klik Tambah, pilih jenis, dan ikuti wizard."; paint(); }
    else if (b.dataset.tr === "go") start(+b.dataset.i);
  });
  build();
  return { start, stop, seek, destroy: () => { token++; cur.remove(); } };
}
