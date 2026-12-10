// Mockup web: proses remunerasi bulanan dari sisi HC, lalu tampilan Keuangan yang tinggal membayar.
import { wheelPick } from "../ui/wheelpick.js";
import { frame, chip } from "./kit.js";

const TABEL = [["v2025", "Tabel Perdir 8/2025 (berlaku 1 Juli 2025)"], ["lama", "Tabel sebelum Perdir 8/2025"]];
const STEP = ["Ambil karyawan aktif", "Periksa data", "Hitung komponen", "Siap dikunci"];

export function mountRemun(el) {
  const s = { tabel: "v2025", step: -1, kunci: false };
  el.innerHTML = frame("web", "Proses remunerasi Desember 2026", `<div class="mk2"><div class="mk-col">
    <p class="sm">Angka di sini contoh untuk memperlihatkan alur.</p><label>Periode</label><div class="mc info">Desember 2026</div>
    <label>Tabel remunerasi</label><div id="tp"></div><ol class="mk-steps" id="ss"></ol>
    <button class="mk-btn" id="go">Mulai hitung</button> <button class="mk-btn" id="lk" disabled>Kunci hasil</button></div>
    <aside class="mk-out" id="o"></aside></div>`);
  const $ = (q) => el.querySelector(q);
  const draw = () => {
    $("#ss").innerHTML = STEP.map((t, i) => `<li class="${i < s.step ? "ok" : i === s.step ? "run" : ""}">${t}${i === 0 && s.step > 0 ? " · 6.482 orang" : ""}${i === 1 && s.step > 1 ? " · 37 ditahan untuk koreksi" : ""}</li>`).join("");
    $("#lk").disabled = !(s.step >= 3) || s.kunci;
    $("#o").innerHTML = s.kunci
      ? `<h4>Tampilan Keuangan</h4><div class="mk-big">MPPA siap diambil</div><p>Hasil terkunci. Tanggal 25 Desember 2026 adalah hari libur nasional, jadi pembayaran dijadwalkan <b>Kamis, 24 Desember 2026</b>.</p>${chip("Tidak perlu hitung ulang", "ok")}<br><button class="mk-btn">Ambil MPPA dan bayar</button>`
      : `<h4>Tampilan HC</h4><p>${s.step < 0 ? "Pilih tabel lalu mulai hitung." : "Komponen yang dihitung: gaji pokok, tunjangan grade, kemahalan setempat, struktural, rumah jabatan, langganan."}</p>` + (s.step >= 2 ? chip("Rapel dan mutasi dalam bulan sudah dihitung", "info") : "");
  };
  wheelPick($("#tp"), { label: "Tabel", variant: "inline", options: () => TABEL.map((x) => ({ value: x[0], label: x[1] })), get: () => s.tabel, set: (v) => { s.tabel = v; } }).render();
  $("#go").onclick = () => {
    s.step = 0; s.kunci = false; draw();
    const t = setInterval(() => { s.step++; draw(); if (s.step >= 3) clearInterval(t); }, 800);
  };
  $("#lk").onclick = () => { s.kunci = true; draw(); };
  draw();
}
