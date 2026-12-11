// Mockup web: hak keuangan peserta, narasumber, dan panitia pada satu kegiatan (Perdir 36/2018).
import { jget } from "../state.js";
import { frame, rp, chip } from "./kit.js";


export async function mountPelatihan(el) {
  const ROWS = (await jget("data/mockdata.json")).pelatihan;
  const s = { hari: 3, jl: 4 };
  el.innerHTML = frame("web", "Pelatihan Kepemimpinan Madya, luar kota", `<div class="mk-col"><div class="two">
    <div><label>Hari kegiatan: <b id="hv"></b></label><input type="range" id="hr" min="1" max="6" value="${s.hari}"></div>
    <div><label>Jam Latihan narasumber: <b id="jv"></b></label><input type="range" id="jr" min="1" max="12" value="${s.jl}"></div></div>
    <table class="mk-tbl"><thead><tr><th>Nama</th><th>Peran</th><th>Dasar hitung</th><th>Total</th></tr></thead><tbody id="tb"></tbody><tfoot id="tf"></tfoot></table>
    <p class="sm">Contoh dengan angka dari Perdir 36/2018. Komponen perjalanan (tiket, hotel, uang saku dinas) dihitung lewat SPPD induk dan SPPD anak. Panitia adalah karyawan yang ditunjuk dengan Surat Perintah Direksi dan hanya mendapat uang saku per hari kehadiran; tiket dan akomodasinya mengikuti aturan perjalanan dan boleh tidak dipakai.</p></div>`);
  const draw = () => {
    el.querySelector("#hv").textContent = s.hari;
    el.querySelector("#jv").textContent = s.jl;
    let sum = 0;
    el.querySelector("#tb").innerHTML = ROWS.map((r) => {
      // Peserta: selain hari berangkat dan pulang. Panitia: setiap hari kehadiran, satu tarif.
      const days = Math.max(0, s.hari - (r.r === "Panitia" ? 0 : 2));
      const v = r.k === "jl" ? r.u * s.jl : r.u * days;
      sum += v;
      return `<tr><td>${r.n}${r.sp ? `<br><small>Dasar penunjukan: ${r.sp}</small>` : ""}</td><td>${chip(r.r, "info")}</td><td>${r.t} <small>(${r.pasal})</small></td><td><b>${rp(v)}</b></td></tr>`;
    }).join("");
    el.querySelector("#tf").innerHTML = `<tr><td colspan="3"><b>Masuk perhitungan akhir</b></td><td><b>${rp(sum)}</b></td></tr>`;
  };
  el.addEventListener("input", (e) => {
    if (e.target.id === "hr") s.hari = +e.target.value;
    if (e.target.id === "jr") s.jl = +e.target.value;
    draw();
  });
  draw();
}
