// Mockup web: pengajuan SPPD dengan perhitungan uang saku dan pagu dari Lampiran III Perdir 26/2024.
import { wheelPick } from "../ui/wheelpick.js";
import { jget } from "../state.js";
import { rp, frame, pills, bindPills, chip, todayIso } from "./kit.js";


export async function mountSppdForm(el) {
  const D = await jget("data/mockdata.json");
  const G = D.uangSaku, BANTUAN = D.bantuan, KELAS = D.kelas;
  const P = D.pegawai;
  const s = { tipe: "luar", moda: "pesawat", peg: 0, gol: P[0].k, dinas: false, tabrak: "off", b: todayIso(2), p: todayIso(4) };
  el.innerHTML = frame("web", "Ajukan SPPD", `<div class="mk2"><div class="mk-col" id="f">
    <label>Tipe SPPD</label>${pills("tipe", [["luar", "Luar kota"], ["dalam", "Dalam kota"], ["konsi", "Konsinyering"]], s.tipe)}
    <label>Peserta (dari database karyawan)</label><div id="pk"></div>
    <div class="two"><div><label>Berangkat</label><input type="date" id="b" value="${s.b}"></div><div><label>Pulang</label><input type="date" id="p" value="${s.p}"></div></div>
    <label>Moda utama</label>${pills("moda", [["pesawat", "Pesawat"], ["ka", "Kereta api"], ["bus", "Bus"], ["kapal", "Kapal"]], s.moda)}
    <label class="ck"><input type="checkbox" id="dn"> Memakai kendaraan dinas atau pribadi</label>
    <label>Bila ada SPPD lain di tanggal yang sama (demo)</label>${pills("tabrak", [["off", "Tidak ada"], ["ketat", "Mode ketat"], ["longgar", "Mode longgar"]], s.tabrak)}
  </div><aside class="mk-out" id="o" aria-live="polite"></aside></div>`);
  const out = el.querySelector("#o");
  const draw = () => {
    const g = G.find((x) => x[0] === s.gol);
    const rate = s.tipe === "luar" ? g[2] : s.tipe === "dalam" ? g[3] : g[4];
    const days = Math.round((new Date(s.p) - new Date(s.b)) / 864e5) + 1;
    const late = Math.round((new Date(todayIso(0)) - new Date(s.b)) / 864e5);
    const msg = [];
    if (!(days >= 1)) msg.push(chip("Tanggal pulang lebih awal dari berangkat", "bad"));
    if (late > 3) msg.push(chip(`Backdate ${late} hari: ditolak (batas 3 hari kalender)`, "bad"));
    else if (late > 0) msg.push(chip(`Backdate ${late} hari: diberi penanda untuk penyetuju (batas 3 hari kalender)`, "warn"));
    if (s.tabrak === "ketat") msg.push(chip("Tanggal bertabrakan: pengajuan ditolak (1 hari 1 SPPD)", "bad"));
    if (s.tabrak === "longgar") msg.push(chip("Tabrakan terdeteksi: uang saku dibayar sekali per hari, ditanggung SPPD dengan uang saku lebih besar", "warn"));
    const ok = days >= 1 && late <= 3 && s.tabrak !== "ketat";
    const help = s.dinas ? 0 : s.tipe === "luar" ? BANTUAN[s.moda] : 0;
    out.innerHTML = `<h4>Estimasi hak</h4><div class="mk-big">${ok ? rp(rate * days) : "Rp0"}</div>
      <small>Uang saku ${s.tipe === "luar" ? "luar kota" : s.tipe === "dalam" ? "dalam kota" : "konsinyering luar kota"} · ${days > 0 ? days : 0} hari kalender × ${rp(rate)}</small>
      <dl><dt>Grade dan golongan</dt><dd>${P[s.peg].g}, kelompok ${g[1]} (otomatis dari database karyawan)</dd><dt>Pagu hotel per malam</dt><dd>${rp(g[5])}</dd><dt>Kelas ${s.moda === "ka" ? "kereta api" : s.moda}</dt><dd>${KELAS[s.moda]}</dd>
      <dt>Bantuan transportasi</dt><dd>${rp(help)} ${s.dinas ? "(kendaraan dinas atau pribadi: tidak diberikan)" : s.tipe !== "luar" ? "(hanya luar kota)" : ""}</dd></dl>
      <div class="mk-msg">${msg.join("") || chip("Semua aturan terpenuhi", "ok")}</div>
      <small>Persetujuan: atasan langsung, lalu Kepala Unit Kerja. Satu tahap bila atasan langsung pemohon adalah Kepala Unit Kerja (asumsi).</small>
      <button class="mk-btn" ${ok ? "" : "disabled"}>${ok ? "Kirim ke atasan langsung" : "Perbaiki dulu"}</button>`;
  };
  const pick = wheelPick(el.querySelector("#pk"), { label: "Peserta", variant: "inline", options: () => P.map((x, i) => ({ value: i, label: `${x.n} · ${x.g}` })),
    get: () => s.peg, set: (v) => { s.peg = Number(v); s.gol = P[s.peg].k; draw(); } });
  pick.render();
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  el.querySelector("#b").oninput = (e) => { s.b = e.target.value; draw(); };
  el.querySelector("#p").oninput = (e) => { s.p = e.target.value; draw(); };
  el.querySelector("#dn").onchange = (e) => { s.dinas = e.target.checked; draw(); };
  draw();
}
