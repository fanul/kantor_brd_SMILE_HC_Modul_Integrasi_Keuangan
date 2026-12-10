// Pemutar backend: diagram urutan pesan antar komponen, pseudo-kode yang disorot, dan data pada tiap langkah.
import { reduced } from "../../state.js";
import { iconSvg } from "../../ui/icons.js";
import { esc } from "../fe/fn.js";

const LW = 156, RH = 46, TOP = 74;

function seqSvg(sc, idx) {
  const lanes = sc.pelaku, n = sc.langkah.length, W = lanes.length * LW, H = TOP + n * RH + 16;
  const x = (id) => lanes.findIndex((l) => l.id === id) * LW + LW / 2;
  const cur = sc.langkah[idx];
  let s = `<svg class="be-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Urutan pesan antar komponen"><defs><marker id="beah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 1L10 5L0 9z" class="ah"/></marker></defs>`;
  lanes.forEach((l, i) => {
    const on = cur && (cur.dari === l.id || cur.ke === l.id);
    s += `<g class="be-lane${on ? " on" : ""}"><line x1="${x(l.id)}" y1="46" x2="${x(l.id)}" y2="${H - 6}"/><rect x="${x(l.id) - LW / 2 + 8}" y="6" width="${LW - 16}" height="38" rx="12"/>` +
      `<text x="${x(l.id)}" y="29" text-anchor="middle">${esc(l.l)}</text></g>`;
  });
  sc.langkah.forEach((t, k) => {
    const y = TOP + k * RH, a = x(t.dari), b = x(t.ke), cls = k < idx ? "done" : k === idx ? "cur" : "fut";
    const self = a === b, tw = Math.min(t.pesan.length * 6.4 + 16, W - 8);
    let lx = self ? a + 40 : (a + b) / 2 - tw / 2;
    lx = Math.max(4, Math.min(W - tw - 4, lx));
    const path = self ? `M${a} ${y - 8}h34v20h-34` : `M${a} ${y}H${b}`;
    s += `<g class="be-msg ${cls}" data-k="${k}" tabindex="0" role="button" aria-label="Langkah ${k + 1}: ${esc(t.pesan)}"><rect class="hit" x="0" y="${y - 24}" width="${W}" height="${RH - 2}"/>` +
      `<path class="ln" d="${path}" marker-end="url(#beah)"/><circle cx="${a}" cy="${self ? y - 8 : y}" r="4.5" class="dot"/>` +
      `<rect class="lbg" x="${lx}" y="${y - 22}" width="${tw}" height="19" rx="9"/><text x="${lx + tw / 2}" y="${y - 8.5}" text-anchor="middle">${esc(t.pesan)}</text>` +
      `<circle class="num" cx="14" cy="${y - 12}" r="10"/><text class="nt" x="14" y="${y - 8}" text-anchor="middle">${k + 1}</text></g>`;
  });
  return s + "</svg>";
}

function codeHtml(sc, cur) {
  const hl = new Set(cur?.baris || []);
  return sc.kode.map((l, i) => `<span class="be-ln${hl.has(i) ? " hl" : ""}" data-i="${i}"><i>${i + 1}</i>${esc(l) || " "}</span>`).join("");
}

function dataHtml(cur) {
  if (!cur) return "";
  let h = `<h4>${esc(cur.dari === cur.ke ? "Di dalam komponen" : "Pesan dikirim")}</h4>`;
  if (cur.kv) h += `<dl class="pv-dl">${cur.kv.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  if (cur.tabel) h += `<div class="pv-tw"><table class="pv-t"><thead><tr>${cur.tabel.kol.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${cur.tabel.baris.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  if (cur.tulis) h += `<p><span class="mc ok">Tulis: ${esc(cur.tulis)}</span></p>`;
  if (cur.cat) h += `<p class="pv-note">${esc(cur.cat)}</p>`;
  return h;
}

export function renderBackend(host, mod, cfg) {
  let si = 0, idx = 0, timer = 0, auto = false, speed = 1, fast = false, gerak = 1, done = null, rencana = [], qi = 0;
  const sc = () => mod.skenario[si];
  host.innerHTML = '<div class="be"></div>';
  const root = host.querySelector(".be");

  function paint(scroll = true) {
    const s = sc(), cur = s.langkah[idx];
    root.querySelector(".be-seq").innerHTML = seqSvg(s, idx);
    root.querySelector(".be-code").innerHTML = codeHtml(s, cur);
    root.querySelector(".be-data").innerHTML = dataHtml(cur);
    root.querySelector(".be-cnt").textContent = `Langkah ${idx + 1} dari ${s.langkah.length}`;
    const cap = root.querySelector(".be-cap");
    cap.hidden = !(fast && cur);
    root.classList.toggle("sinkron", fast); // saat disinkronkan dengan UI, kontrol dan ringkasan disembunyikan supaya data punya ruang
    if (cur) cap.innerHTML = `<small>${cur.penting ? "Event penting di backend" : "Backend berjalan"} · ${esc(s.judul)}</small><b>${esc(cur.pesan)}</b>${cur.cat ? `<p>${esc(cur.cat)}</p>` : ""}`;
    cap.classList.toggle("penting", !!cur?.penting);
    root.querySelector('[data-b="play"]').innerHTML = auto ? `${iconSvg("pause", 15)} Jeda` : `${iconSvg("play", 15)} Putar`;
    root.querySelectorAll("[data-sp]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.sp === speed)));
    root.querySelectorAll("[data-si]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.si === si)));
    root.querySelector(".be-prog i").style.width = `${((idx + 1) / s.langkah.length) * 100}%`;
    if (scroll) {
      const box = root.querySelector(".be-seq"), y = TOP + idx * RH;
      box.scrollTo?.({ top: Math.max(0, y - box.clientHeight / 2), behavior: reduced() ? "auto" : "smooth" });
      const hl = root.querySelector(".be-ln.hl"), code = root.querySelector(".be-code");
      if (hl && code.scrollTo) code.scrollTo({ top: Math.max(0, hl.offsetTop - 40), behavior: reduced() ? "auto" : "smooth" });
    }
  }

  function tick() {
    clearTimeout(timer);
    if (!auto) return;
    const cur = sc().langkah[idx];
    const baca = (cur.pesan.length + (cur.cat || "").length) * 22;
    // mode sinkron: hanya langkah penting yang ditampilkan, tiap langkah 2,4 sampai 4 detik supaya sempat dibaca
    const wait = fast ? (reduced() ? 1500 : Math.min(4000, Math.max(2400, 1600 + baca)))
      : (reduced() ? 1200 : 2300) + Math.min(1800, baca * 0.65);
    timer = setTimeout(() => {
      if (!root.isConnected) return;
      if (fast) { if (qi < rencana.length - 1) { idx = rencana[++qi]; paint(); tick(); } else selesai(); }
      else if (idx < sc().langkah.length - 1) { idx++; paint(); tick(); } else selesai();
    }, wait / (fast ? gerak : speed));
  }

  function selesai() {
    auto = false; fast = false; paint(false);
    root.querySelector(".be-cap").hidden = true;
    done?.(); done = null;
  }

  /** Dipanggil frontend: tampilkan skenario s dan putar langkah from sampai to. Mengembalikan janji yang selesai di akhir rentang. */
  function play(s, from, to, sp = 1) {
    clearTimeout(timer);
    done?.();
    if (s !== si) { si = s; build(); }
    const L = sc().langkah, hi = Math.min(to, L.length - 1);
    rencana = L.map((x, i) => i).filter((i) => i >= from && i <= hi && L[i].penting);
    if (!rencana.length) rencana = [hi]; // rentang tanpa langkah penting: tampilkan langkah terakhirnya saja
    qi = 0; idx = rencana[0]; auto = true; fast = true; gerak = sp;
    paint(); tick();
    return new Promise((r) => { done = r; });
  }

  function build() {
    const s = sc();
    root.innerHTML = `<div class="be-cap" hidden aria-live="polite"></div><div class="pv-pills" role="group" aria-label="Skenario backend">${mod.skenario.map((x, i) => `<button type="button" data-si="${i}">${esc(x.judul)}</button>`).join("")}</div>` +
      `<p class="sm">${esc(s.ringkas)}</p><div class="pv-tbar"><button type="button" class="mk-btn" data-b="play"></button><button type="button" class="nb" data-b="prev">Sebelumnya</button><button type="button" class="nb" data-b="next">Berikutnya</button>` +
      `<span class="pv-pills"><button type="button" data-sp="1">1×</button><button type="button" data-sp="2">2×</button></span><span class="be-cnt"></span></div><div class="pv-prog be-prog"><i></i></div>` +
      `<div class="be-seq" data-t="be-urutan"></div><div class="be-grid"><div><h4>Pseudo-kode</h4><pre class="be-code" data-t="be-kode"></pre></div><div class="be-data" data-t="be-data" aria-live="polite"></div></div>`;
    paint();
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"), m = e.target.closest(".be-msg");
    if (m) { auto = false; idx = +m.dataset.k; paint(); return; }
    if (!b) return;
    if (b.dataset.si !== undefined) { si = +b.dataset.si; idx = 0; auto = false; clearTimeout(timer); build(); }
    else if (b.dataset.sp) { speed = +b.dataset.sp; paint(false); tick(); }
    else if (b.dataset.b === "play") { fast = false; auto = !auto; if (auto && idx >= sc().langkah.length - 1) idx = 0; paint(); tick(); }
    else if (b.dataset.b === "prev") { auto = false; clearTimeout(timer); idx = Math.max(0, idx - 1); paint(); }
    else if (b.dataset.b === "next") { auto = false; clearTimeout(timer); idx = Math.min(sc().langkah.length - 1, idx + 1); paint(); }
  });
  root.addEventListener("keydown", (e) => {
    const m = e.target.closest?.(".be-msg");
    if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); m.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  });
  build();
  return { play };
}
