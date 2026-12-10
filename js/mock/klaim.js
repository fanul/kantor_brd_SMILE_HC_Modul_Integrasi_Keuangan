// Mockup web: klaim atau pertanggungjawaban, daftar dokumen, batas 10 hari kerja (terlambat lewat persetujuan HC), dan transportasi darat tanpa bukti.
import { jget } from "../state.js";
import { frame, pills, bindPills, chip, rp } from "./kit.js";

const DOC = [["bp", "Boarding Pass atau bukti penggunaan sarana"], ["hotel", "Invoice hotel dan bukti bayar non-tunai"], ["lap", "Laporan perjalanan dinas"]];

export async function mountKlaim(el) {
  const PAIR = (await jget("data/mockdata.json")).darat;
  const s = { jalur: "pk", bukti: "tidak", pair: "b", hari: 6, docs: { bp: true, hotel: false, lap: true } };
  el.innerHTML = frame("web", "Klaim SPPD/0482", `<div class="mk2"><div class="mk-col">
    <label>Mekanisme pembayaran</label>${pills("jalur", [["pk", "Persekot Kerja"], ["langsung", "Klaim langsung"]], s.jalur)}
    <label>Dokumen wajib</label><div id="dk"></div>
    <label>Transportasi darat ke lokasi</label>${pills("bukti", [["ada", "Ada bukti sah"], ["tidak", "Tanpa bukti"]], s.bukti)}
    ${pills("pair", [["a", "29 km"], ["b", "214 km"], ["c", "282 km"]], s.pair)}
    <label>Hari kerja sejak dinas selesai: <b id="hv"></b></label><input type="range" id="hr" min="0" max="14" value="${s.hari}">
  </div><aside class="mk-out" id="o" aria-live="polite"></aside></div>`);
  const draw = () => {
    el.querySelector("#hv").textContent = s.hari;
    el.querySelector("#dk").innerHTML = DOC.map(([k, l]) => `<label class="ck"><input type="checkbox" data-d="${k}" ${s.docs[k] ? "checked" : ""}> ${l}</label>`).join("");
    const done = Object.values(s.docs).filter(Boolean).length, p = PAIR[s.pair];
    const late = s.hari > 10, flags = [];
    if (s.bukti === "tidak") flags.push(chip("Tanpa bukti", "warn"));
    if (late) flags.push(chip("Lewat 10 hari kerja: ditandai terlambat, perlu persetujuan HC", "warn"));
    if (done < DOC.length) flags.push(chip(`${DOC.length - done} dokumen belum lengkap`, "bad"));
    el.querySelector("#o").innerHTML = `<h4>Hasil klaim</h4><div class="mk-big">${s.bukti === "tidak" ? rp(p[2]) : "Sesuai bukti"}</div>
      <small>${s.bukti === "tidak" ? `Tarif tabel Lampiran IV: ${p[0]}, ${p[1]} km` : "Diganti sesuai bukti yang sah, dibatasi ketentuan Perdir"}</small>
      <div class="mk-bar"><i style="width:${(done / DOC.length) * 100}%"></i></div><small>${done} dari ${DOC.length} dokumen lengkap</small>
      <div class="mk-msg">${flags.join("") || chip("Siap diverifikasi", "ok")}</div>
      <p class="sm">${s.jalur === "pk" ? "Persekot dipertanggungjawabkan: sisa dikembalikan, kekurangan dibayar." : "Penggantian dibayar setelah verifikasi."}</p>
      <button class="mk-btn" ${done === DOC.length ? "" : "disabled"}>${late ? "Kirim lewat persetujuan HC" : "Kirim ke verifikasi Keuangan"}</button>`;
  };
  el.addEventListener("change", (e) => { const d = e.target.dataset.d; if (d) { s.docs[d] = e.target.checked; draw(); } });
  el.addEventListener("input", (e) => { if (e.target.id === "hr") { s.hari = +e.target.value; draw(); } });
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  draw();
}
