// Pemutar adegan: membangun layar dari JSON, lalu menjalankan aksi (ketik, klik, tampil, angka)
// seperti operator sungguhan. Kursor selalu tetap di dalam layar (8% batas aman).
import { reduced, esc } from "../state.js";
import { buildScreen } from "./layar.js";

const ABORT = Symbol("abort");
const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CUR = '<div class="ly-cur"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 2l15 9-6.5 1.6L9 19z" fill="#2b2350" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>';

export function mountScene(host, scene) {
  const phone = scene.dev === "phone";
  host.innerHTML = `<div class="ly-dev ${phone ? "phone" : "web"}">` + (phone ? '<i class="notch"></i>' :
    `<div class="wb"><i></i><i></i><i></i><span>${esc(scene.url || "")}</span></div>`) + '<div class="ly-screen"></div></div>';
  const scr = host.querySelector(".ly-screen");
  let run = 0, fast = false, speed = 1, pt = { x: 0, y: 0 }, cur, tag = null;
  const $ = (i) => scr.querySelector(`[data-id="${i}"]`);
  const check = (my) => { if (my !== run) throw ABORT; };

  function reset() {
    scr.innerHTML = buildScreen(scene.ui) + CUR;
    cur = scr.querySelector(".ly-cur");
    const w = scr.clientWidth || 600, h = scr.clientHeight || 360;
    pt = { x: w * .86, y: h * .9 };
    cur.style.transform = `translate(${pt.x}px,${pt.y}px)`;
    tag = null;
  }

  const sleep = (ms, my) => (fast ? Promise.resolve().then(() => check(my)) : new Promise((ok) => setTimeout(ok, ms / speed)).then(() => check(my)));

  async function moveTo(el, my, fx = .5) {
    const s = scr.getBoundingClientRect(), r = el.getBoundingClientRect();
    const w = s.width || 600, h = s.height || 360;
    const x = clamp(r.left - s.left + r.width * fx, w * .08, w * .92), y = clamp(r.top - s.top + r.height * .55, h * .08, h * .92);
    const dx = x - pt.x, dy = y - pt.y, ms = 320 + Math.hypot(dx, dy) * 1.1;
    const mid = { x: pt.x + dx / 2 - dy * .14, y: pt.y + dy / 2 + dx * .14 };
    if (!fast && !reduced() && cur.animate) {
      const a = cur.animate([{ transform: `translate(${pt.x}px,${pt.y}px)` }, { transform: `translate(${mid.x}px,${mid.y}px)`, offset: .5 },
        { transform: `translate(${x}px,${y}px)` }], { duration: ms / speed, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      await a.finished.catch(() => {});
      cur.style.transform = `translate(${x}px,${y}px)`;
      a.cancel();
    } else cur.style.transform = `translate(${x}px,${y}px)`;
    pt = { x, y };
    check(my);
  }

  async function click(el, my) {
    await moveTo(el, my);
    if (!fast) {
      const r = document.createElement("i");
      r.className = "ly-rip";
      r.style.cssText = `left:${pt.x}px;top:${pt.y}px`;
      scr.append(r);
      setTimeout(() => r.remove(), 700);
    }
    el.classList.add("press");
    await sleep(150, my);
    el.classList.remove("press");
  }

  const show = (el) => { el.classList.remove("h"); el.classList.add("in"); };

  function placeTag(el, text) {
    tag?.remove();
    const s = scr.getBoundingClientRect(), r = el.getBoundingClientRect();
    tag = document.createElement("div");
    tag.className = "ly-tag";
    tag.textContent = text;
    scr.append(tag);
    const w = s.width || 600;
    tag.style.left = clamp(r.left - s.left + 8, 6, Math.max(6, w - 230)) + "px";
    tag.style.top = Math.max(4, r.top - s.top - 6) + "px";
  }

  async function act(a, my) {
    const [v, i, p, q] = a, el = typeof i === "string" ? $(i) : null;
    if (["tampil", "sembunyi"].indexOf(v) < 0 && typeof i === "string" && !el && !["toast", "tunggu"].includes(v)) throw new Error(`adegan: ${i} tidak ada (${v})`);
    switch (v) {
      case "tunggu": return sleep(i, my);
      case "tampil":
        for (const k of i.split(",")) { const t = $(k); if (!t) throw new Error("adegan: " + k + " tidak ada"); show(t); await sleep(p ?? 150, my); }
        return;
      case "sembunyi": i.split(",").forEach((k) => { $(k)?.classList.add("h"); $(k)?.classList.remove("in"); }); return sleep(120, my);
      case "gerak": return moveTo(el, my);
      case "klik": return click(el, my);
      case "pilih": {
        await click(el, my);
        el.parentElement.querySelectorAll("b").forEach((b) => b.classList.toggle("on", b === el));
        return sleep(260, my);
      }
      case "ketik": {
        await moveTo(el, my, .3);
        const v2 = el.querySelector(".v");
        el.classList.add("typing");
        for (const ch of p) { v2.textContent += ch; await sleep(ch === " " ? 95 : 55, my); }
        el.classList.remove("typing");
        el.classList.add("done");
        return sleep(380, my);
      }
      case "isi": (el.querySelector(".v") || el.querySelector("b") || el).textContent = p; el.classList.add("flash"); return sleep(300, my);
      case "angka": { // ["angka", id, dari, ke, format]: format "n" untuk bilangan biasa, kosong untuk rupiah
        const v2 = el.querySelector(".v"), n = fast ? 1 : 22, f = a[4] === "n" ? (x) => Math.round(x).toLocaleString("id-ID") : rp;
        for (let k = 1; k <= n; k++) { v2.textContent = f(p + (q - p) * (k / n)); await sleep(32, my); }
        return;
      }
      case "status": el.querySelectorAll("li").forEach((l, k) => { l.classList.toggle("on", k <= p); l.classList.toggle("now", k === p); }); return sleep(520, my);
      case "centang": el.classList.add("ok"); return sleep(260, my);
      case "tolak": el.classList.add("no"); return sleep(260, my);
      case "bar": el.querySelector("i").style.width = p + "%"; return sleep(q ?? 700, my);
      case "kelas": el.classList.toggle(p, q !== 0); return sleep(650, my);
      case "tag": placeTag(el, p); return sleep(1300, my);
      case "toast": {
        const t = document.createElement("div");
        t.className = "ly-toast";
        t.textContent = i;
        scr.append(t);
        return sleep(1500, my);
      }
      default: throw new Error("aksi tidak dikenal: " + v);
    }
  }

  async function exec(f, spd) {
    const my = ++run;
    fast = f;
    speed = spd || 1;
    reset();
    try {
      for (const a of scene.aksi) await act(a, my);
      return true;
    } catch (e) {
      if (e === ABORT) return false;
      throw e;
    }
  }

  return { play: (spd) => (reduced() ? exec(true) : exec(false, spd)), end: () => exec(true), stop: () => { run++; } };
}
