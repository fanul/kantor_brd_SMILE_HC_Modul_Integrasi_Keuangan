// Mockup ponsel (Remunerasi): slip pegawai dengan rincian komponen dan status pembayaran.
import { frame, pills, bindPills, chip, rp } from "./kit.js";

const KOMP = [["Gaji pokok", 9000000], ["Tunjangan grade", 3500000], ["Kemahalan setempat", 1200000], ["Tunjangan struktural", 2000000], ["Biaya langganan", 600000]];

export function mountSlip(el) {
  const s = { v: "rincian" };
  el.innerHTML = frame("phone", "Slip", `<div class="mk-col"><h4>Slip remunerasi Desember 2026</h4>
    <p class="sm">Angka contoh, bukan tabel Perdir 8/2025.</p>${pills("v", [["rincian", "Rincian"], ["bayar", "Status bayar"]], s.v)}<div id="o"></div></div>`);
  const draw = () => {
    const tot = KOMP.reduce((a, k) => a + k[1], 0);
    el.querySelector("#o").innerHTML = s.v === "rincian"
      ? `<ul class="mk-list">${KOMP.map((k) => `<li><div><b>${k[0]}</b></div><div>${rp(k[1])}</div></li>`).join("")}</ul><div class="mk-big">${rp(tot)}</div>
         ${chip("PPh 21 ditanggung BPJS TK (Perdir 8/2025 Pasal 18)", "info")}`
      : `<ol class="mk-steps"><li class="ok">Hasil dikunci HC</li><li class="ok">Diambil Keuangan lewat MPPA</li><li class="run">Dibayar Kamis, 24 Des 2026</li></ol>
         ${chip("25 Desember hari libur, dibayar hari kerja sebelumnya", "warn")}`;
  };
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  draw();
}
