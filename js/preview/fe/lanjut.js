// Alat HC dan aksi lanjutan: antrean koreksi (REM-11), selisih antar periode (REM-12), simulasi tabel (REM-15), aturan on/off (ARS-01, NFR-02),
// jejak audit, serta pembatalan dan perubahan rute SPPD (SPD-32 sampai SPD-36).
import { esc, rp } from "./fn.js";
import { wrapM } from "./modal.js";
import { notify } from "./hpaksi.js";

const WAKTU = () => `10 Des 2026 09.${String(40 + Math.floor(Math.random() * 15)).padStart(2, "0")}`;
const LOG = { hitung: "Hitung ulang", "mppa-ok": "Buat MPPA", perbaiki: "Koreksi data karyawan", aturan: "Ubah aturan", "batal-ok": "Batalkan SPPD", reroute: "Ubah rute" };

/** Catat aksi penting ke jejak audit sesi ini (siapa, kapan, apa). */
export function jejak(S, n, a) {
  if (!LOG[n]) return;
  const d = n === "aturan" ? `${a}: ${S.data.par.aturan[a] ? "dinyalakan" : "dimatikan"}` : S.doc ? S.doc.nama : "";
  (S.audit ||= []).unshift({ t: WAKTU(), siapa: "HC Admin", aksi: LOG[n], d });
}

export function lanjutActs(get, cfg, data, touch) {
  return {
    perbaiki: (a) => {
      const S = get(), r = S.doc.peserta.find((x) => x.npk === a);
      Object.assign(r.ov, { lengkap: true, rek: "BRI ****0932 (terverifikasi)" }); touch(); S.toast = "Data dilengkapi. Karyawan keluar dari antrean koreksi.";
    },
    "alat": () => { const S = get(); S.lanjut = !S.lanjut; },
    sim: (a) => { get().sim = +a; },
    aturan: (a) => { const ar = data.par.aturan; ar[a] = !ar[a]; },
    batal: () => { get().pop = { type: "batal", alasan: null, sebagian: false }; },
    "batal-alasan": (a) => { get().pop.alasan = +a; },
    "batal-sebagian": () => { const p = get().pop; p.sebagian = !p.sebagian; },
    "batal-ok": () => {
      const S = get(), p = S.pop;
      if (p.alasan == null) return;
      const hari = p.sebagian ? 1 : Math.max(1, Math.round((new Date(S.doc.meta.p) - new Date(S.doc.meta.b)) / 864e5) + 1);
      S.doc.status = p.sebagian ? S.doc.status : "batal"; S.doc.meta.batal = { alasan: cfg.alasanBatal[p.alasan], hari };
      notify(S, { jenis: "kompensasi", ref: S.doc.id, who: "Kehadiran dan Payroll", judul: "Kompensasi uang makan", isi: `${S.doc.kode} · ${hari} hari dibatalkan` });
      S.toast = p.sebagian ? `Pembatalan sebagian: ${hari} hari. Kehadiran diberi tahu.` : "SPPD dibatalkan. Kehadiran diberi tahu untuk kompensasi uang makan."; S.pop = null; touch();
    },
    reroute: () => { const S = get(); S.doc.meta.reroute = true; S.toast = "Surat permohonan perubahan rute dihasilkan (Lampiran I). Tiket pengganti paling banyak satu kali dan tidak lebih mahal dari tiket berangkat."; touch(); },
  };
}

export function batalHtml(S, cfg) {
  const p = S.pop, d = S.doc;
  const body = `<p class="pv-note">Alasan dipilih dari daftar kondisi dan bukti pendukung dilampirkan (SPD-32). Pembatalan bisa sebagian hari (SPD-34).</p><div class="pvh-al">` +
    cfg.alasanBatal.map((a, i) => `<button type="button" data-act="batal-alasan" data-a1="${i}" data-t="batal-alasan:${i}" aria-pressed="${p.alasan === i}">${esc(a)}</button>`).join("") + "</div>" +
    `<button type="button" class="pv-sw" data-act="batal-sebagian" data-t="batal-sebagian" aria-pressed="${p.sebagian}" role="switch" aria-checked="${p.sebagian}"><i></i><span>${p.sebagian ? "Sebagian hari" : "Seluruh perjalanan"}</span></button>`;
  return wrapM("batal", "Batalkan perjalanan", d.kode, body, `<button type="button" class="nb" data-act="tutup">Kembali</button><button type="button" class="mk-btn" data-act="batal-ok" data-t="batal-ok" ${p.alasan == null ? "disabled" : ""}>Batalkan</button>`);
}

export const lanjutTools = (S, cfg) => (cfg.id === "sppd" && ["terbit", "jalan"].includes(S.doc.status)
  ? `<button type="button" class="nb" data-act="reroute" data-t="reroute">Ubah rute</button><button type="button" class="nb" data-act="batal" data-t="batal">Batalkan perjalanan</button>` : "");

export function lanjutHtml(S, cfg, data, h) {
  const ar = (cfg.aturan || []).map((a) => `<tr><td>${esc(a.l)}</td><td>${esc(a.dasar)}</td><td><button type="button" class="pv-sw" data-act="aturan" data-a1="${a.k}" data-t="aturan:${a.k}" aria-pressed="${!!data.par.aturan[a.k]}" role="switch"><i></i><span>${data.par.aturan[a.k] ? "Nyala" : "Mati"}</span></button></td></tr>`).join("");
  const audit = (S.audit || []).slice(0, 6).map((x) => `<li><small>${esc(x.t)} · ${esc(x.siapa)}</small><b>${esc(x.aksi)}</b> ${esc(x.d)}</li>`).join("") || "<li>Belum ada aksi pada sesi ini.</li>";
  let rem = "";
  if (cfg.id === "rem") {
    const tahan = h.rows.filter((r) => r.tahan);
    const sim = S.sim || 0, tg = h.kom.tg || 0;
    const sel = h.rows.filter((r) => r.p.selisih).map((r) => `<tr><td>${esc(r.p.nama)}</td><td class="num">${rp(r.p.selisih)}</td><td>${esc(r.p.sebab)}</td></tr>`).join("");
    rem = `<section data-t="antrean"><h4>Antrean koreksi (REM-11)</h4>` + (tahan.length ? `<ul class="pv-an">${tahan.map((r) => `<li><span><b>${esc(r.p.nama)}</b> ${r.flags.filter((f) => f.tahan).map((f) => esc(f.l)).join(", ")}</span><button type="button" class="nb" data-act="perbaiki" data-a1="${r.npk}" data-t="perbaiki:${r.npk}">Lengkapi data</button></li>`).join("")}</ul>` : '<p class="mc ok">Tidak ada karyawan ditahan.</p>') + `</section>` +
      `<section data-t="selisih"><h4>Selisih terhadap periode lalu (REM-12)</h4>${sel ? `<table class="pv-t"><thead><tr><th>Karyawan</th><th>Selisih</th><th>Penyebab</th></tr></thead><tbody>${sel}</tbody></table>` : "<p>Tidak ada selisih pada karyawan di daftar ini.</p>"}</section>` +
      `<section data-t="sim"><h4>Simulasi tunjangan grade (REM-15)</h4><div class="pv-pills">${[0, 5, 10].map((v) => `<button type="button" data-act="sim" data-a1="${v}" data-t="sim:${v}" aria-pressed="${sim === v}">${v === 0 ? "Tanpa kenaikan" : `Naik ${v}%`}</button>`).join("")}</div>` +
      `<p>Total biaya bulan ini ${rp(h.bruto)}. Dengan simulasi: <b>${rp(h.bruto + Math.round(tg * sim / 100))}</b> (selisih ${rp(Math.round(tg * sim / 100))}). Simulasi tidak mengubah data.</p></section>`;
  }
  const tombol = `<button type="button" class="nb pv-ljb" data-act="alat" data-t="alat" aria-expanded="${!!S.lanjut}">${S.lanjut ? "Sembunyikan" : "Tampilkan"} pemeriksaan dan alat HC</button>`;
  if (!S.lanjut) return tombol;
  return `${tombol}<div class="pv-lj" data-t="lanjut">${rem}` +
    (ar ? `<section data-t="aturan"><h4>Aturan yang dapat dinyalakan atau dimatikan</h4><table class="pv-t"><tbody>${ar}</tbody></table></section>` : "") +
    `<section data-t="audit"><h4>Jejak audit</h4><ul class="pv-au">${audit}</ul></section></div>`;
}
