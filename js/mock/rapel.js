// Mockup web (Remunerasi): peristiwa kepegawaian berlaku surut menghasilkan rapel pada periode berjalan.
import { frame, pills, bindPills, chip, rp } from "./kit.js";

const EV = { grade: "Kenaikan grade", mutasi: "Mutasi dengan perubahan zona", mpp: "Masuk masa persiapan pensiun (MPP)" };

export function mountRapel(el) {
  const s = { ev: "grade", tgl: "2026-10-01", sel: 800000 };
  el.innerHTML = frame("web", "Peristiwa kepegawaian dan rapel", `<div class="mk2"><div class="mk-col">
    <p class="sm">Angka di sini contoh untuk memperlihatkan cara hitung. Selisih sebenarnya berasal dari tabel remunerasi Perdir 8/2025.</p>
    <label>Peristiwa</label>${pills("ev", Object.entries(EV), s.ev)}
    <label>Tanggal efektif</label><input type="date" id="tg" value="${s.tgl}">
    <label>Selisih remunerasi per bulan (contoh): <b id="sv"></b></label><input type="range" id="sr" min="100000" max="2000000" step="100000" value="${s.sel}">
  </div><aside class="mk-out" id="o" aria-live="polite"></aside></div>`);
  const draw = () => {
    const d = new Date(s.tgl), bulan = (2026 - d.getFullYear()) * 12 + (11 - d.getMonth()); // periode berjalan: Desember 2026
    el.querySelector("#sv").textContent = rp(s.sel);
    const surut = bulan > 0;
    el.querySelector("#o").innerHTML = `<h4>Periode Desember 2026</h4><div class="mk-big">${surut ? rp(s.sel * bulan) : "Tanpa rapel"}</div>
      <small>${EV[s.ev]}, efektif ${d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</small>
      <div class="mk-msg">${surut ? chip(`Berlaku surut ${bulan} bulan: ${bulan} × ${rp(s.sel)}`, "warn") + chip("Rapel masuk perhitungan periode ini", "info")
        : chip("Berlaku pada bulan berjalan: dihitung otomatis dalam periode", "ok")}</div>
      <p class="sm">HC tidak menghitung rapel manual. Hasilnya muncul di selisih antar periode sebelum HC mengunci (REM-12).</p>`;
  };
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  el.querySelector("#tg").oninput = (e) => { if (e.target.value) { s.tgl = e.target.value; draw(); } };
  el.querySelector("#sr").oninput = (e) => { s.sel = +e.target.value; draw(); };
  draw();
}
