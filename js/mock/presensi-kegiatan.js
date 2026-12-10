// Mockup ponsel (Pelatihan): presensi kegiatan, satu kali QR per kegiatan atau absen harian, dan efeknya ke uang harian.
import { frame, pills, bindPills, chip, rp } from "./kit.js";

const HARI = ["Senin, 10 Des", "Selasa, 11 Des", "Rabu, 12 Des"];

export function mountPresensiKegiatan(el) {
  const s = { mode: "harian", hadir: new Set() };
  el.innerHTML = frame("phone", "Presensi kegiatan", `<div class="mk-col"><h4>Pelatihan Kepemimpinan Madya</h4>
    <label>Mode kegiatan (diatur admin)</label>${pills("mode", [["sekali", "1 kali QR"], ["harian", "Harian"]], s.mode)}<div id="o"></div></div>`);
  const draw = () => {
    const n = s.mode === "sekali" ? (s.hadir.size ? HARI.length : 0) : s.hadir.size;
    el.querySelector("#o").innerHTML = (s.mode === "sekali"
      ? `<p class="sm">Satu kali pindai QR untuk seluruh kegiatan.</p><button class="mk-btn" data-h="0">Pindai QR kegiatan</button>`
      : `<ul class="mk-list">${HARI.map((h, i) => `<li><div><b>${h}</b></div>${s.hadir.has(i) ? chip("Hadir", "ok") : `<button class="mk-btn ghost sm" data-h="${i}">Pindai QR</button>`}</li>`).join("")}</ul>`) +
      `<div class="mk-big">${rp(n * 100000)}</div><small>Uang harian: ${n} hari hadir × ${rp(100000)} (PEL-03). Pada mode 1 kali QR, hari hadir diasumsikan mengikuti jadwal kegiatan.</small>`;
  };
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-h]"); if (b) { s.hadir.add(+b.dataset.h); draw(); } });
  bindPills(el, (n, v) => { s[n] = v; s.hadir = new Set(); draw(); });
  draw();
}
