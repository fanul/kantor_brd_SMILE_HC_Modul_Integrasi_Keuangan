// Ponsel kedua pada Preview: notifikasi untuk penyetuju, Traveler, Keuangan, Deputi Learning, kantor cabang, dan pegawai,
// lengkap dengan aksi setuju, tolak, absen, klaim, verifikasi, bayar, dan absen QR.
import { frame } from "../../mock/kit.js";
import { esc, rp, rentang } from "./fn.js";
import { hitungDoc } from "./hitung.js";
import { tahapHtml, namaPemohon } from "./rantai.js";

const docOf = (S, n) => S.rows.find((r) => r.id === n.ref);
const btn = (act, label, cls = "mk-btn") => `<button type="button" class="${cls}" data-act="${act}" data-t="${act}">${esc(label)}</button>`;
const kv = (rows) => `<dl class="pv-dl" data-t="hp-detail">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>`;
const hasil = (n) => (n.done ? `<p class="mc ok">${esc(n.hasil)}</p>` : "");

function lock(S, cfg) {
  const hp = S.hp, items = hp.notifs.map((n, i) => ({ n, i })).reverse();
  const cards = items.map(({ n, i }) => `<button type="button" class="pvh-n${n.done ? " done" : ""}" data-act="hp-buka" data-a1="${i}" data-t="hp-notif:${i}"><small>${esc(n.who)} · ${esc(n.waktu)}</small><b>${esc(n.judul)}</b><span>${esc(n.isi)}</span>${n.done ? `<em>${esc(n.hasil)}</em>` : ""}</button>`).join("");
  const absen = cfg.hp?.absen && S.doc && S.screen === "editor"
    ? `<div class="pvh-qr" data-t="hp-qr"><div class="qr"><i></i></div><b>Presensi kegiatan</b><span>${esc(S.doc.nama)}</span>${btn("hp-absen", "Scan QR presensi")}</div>` : "";
  return `<div class="pvh-top"><span>09.41</span><b>${esc(cfg.hp?.judul || "Ponsel")}</b></div>${absen}${cards || '<p class="pvh-kosong">Belum ada notifikasi. Notifikasi muncul saat proses di web berjalan.</p>'}`;
}

function setuju(S, cfg, data, n) {
  const doc = docOf(S, n), h = hitungDoc(cfg, data, doc), r = doc.meta.rantai || [], pos = doc.meta.langkah || 0;
  const flags = [...new Set(h.rows.flatMap((x) => x.flags.filter((f) => f.tone !== "info").map((f) => `${f.tone}|${f.l}`)))];
  if (S.hp.tolak) {
    return `<h4>Alasan penolakan</h4><div class="pvh-al">${cfg.hp.alasan.map((a, i) => `<button type="button" data-act="hp-alasan" data-a1="${i}" data-t="hp-alasan:${i}" aria-pressed="${S.hp.alasan === i}">${esc(a)}</button>`).join("")}</div>` +
      `<button type="button" class="mk-btn" data-act="hp-tolak-ok" data-t="hp-tolak-ok" ${S.hp.alasan == null ? "disabled" : ""}>Kirim penolakan</button><button type="button" class="nb" data-act="hp-kembali">Batal</button>`;
  }
  const aksi = n.done ? hasil(n) : `<div class="pvh-btn">${btn("hp-setuju", "Setujui")}${btn("hp-tolak", "Tolak", "nb")}</div>`;
  return `<h4>${esc(doc.nama)}</h4>${kv([["Nomor", doc.kode], ["Pemohon", namaPemohon(cfg, data, doc)], ["Tujuan", doc.meta.tujuan], ["Tanggal", rentang(doc.meta.b, doc.meta.p)], ["Peserta", h.rows.map((x) => x.p.nama).join(", ")], ["Estimasi", rp(h.bruto)], ["Tahap", `${Math.min(pos + 1, r.length)} dari ${r.length}: ${r[pos] || "selesai"}`]])}` +
    `${flags.length ? `<div class="pv-chips2">${flags.map((f) => `<span class="mc ${f.split("|")[0]}">${esc(f.split("|")[1])}</span>`).join("")}</div>` : ""}` +
    `${tahapHtml(cfg, r, pos)}${aksi}`;
}

const DETAIL = {
  setuju,
  bayar: (S, cfg, data, n) => {
    const doc = docOf(S, n), h = hitungDoc(cfg, data, doc);
    return `<h4>${esc(cfg.mppa.judul)}</h4>${kv([["Nomor", cfg.mppa.nomor], ["Sumber", doc.nama], ["Dibayarkan", rp(h.neto)], ["Orang", String(h.aktif)]])}` +
      (n.done ? hasil(n) : `<p class="pv-note">Hasil sudah dikunci HC. Keuangan tidak menghitung ulang.</p>${btn("hp-bayar", "Ambil MPPA dan bayar")}`);
  },
  absen: (S, cfg, data, n) => {
    const doc = docOf(S, n);
    return `<h4>Absen di lokasi tujuan</h4>${kv([["SPPD", doc.kode], ["Lokasi", doc.meta.tujuan], ["Mode", "Geo-tagging"], ["Radius sah", "150 meter"]])}<div class="pvh-peta" data-t="hp-peta"><i class="zone"></i><i class="pin"></i></div>` +
      (n.done ? hasil(n) : `<p class="pv-note">Tombol aktif bila ponsel berada di dalam radius.</p>${btn("hp-absen-sppd", "Absen sekarang")}`);
  },
  klaim: (S, cfg, data, n) => {
    const doc = docOf(S, n);
    return `<h4>Klaim perjalanan</h4>${kv([["SPPD", doc.kode], ["Batas", "10 hari kerja setelah pulang"], ["Pembayaran", doc.meta.jalur === "langsung" ? "Klaim langsung" : "Persekot Kerja, selisih dengan realisasi dihitung saat klaim"]])}<ul class="pvh-cek" data-t="hp-dok"><li>Boarding pass</li><li>Invoice hotel</li><li>Laporan perjalanan</li><li>Pernyataan tanpa kendaraan dinas</li></ul>` +
      (n.done ? hasil(n) : btn("hp-klaim", "Kirim klaim"));
  },
  verif: (S, cfg, data, n) => {
    const doc = docOf(S, n), h = hitungDoc(cfg, data, doc), real = Math.round((h.bruto * 0.93) / 1000) * 1000;
    return `<h4>Verifikasi klaim</h4>${kv([["SPPD", doc.kode], ["Estimasi", rp(h.bruto)], ["Realisasi", rp(real)], ["Selisih", rp(h.bruto - real)], ["Dokumen", "Lengkap, tanpa penanda"]])}` +
      (n.done ? hasil(n) : btn("hp-verif", "Setujui verifikasi"));
  },
  kompensasi: (S, cfg, data, n) => {
    const doc = docOf(S, n), b = doc.meta.batal || {};
    return `<h4>Kompensasi uang makan</h4>${kv([["SPPD", doc.kode], ["Hari dibatalkan", String(b.hari || "-")], ["Alasan", b.alasan || "-"]])}<p class="pv-note">Hari yang batal diberi flag pada Kehadiran. Keputusan pembayaran kompensasi ada di Kehadiran dan Payroll, bukan di modul Payment (SPD-35, Q15).</p>`;
  },
  lna: (S, cfg, data, n) => {
    const doc = docOf(S, n);
    return `<h4>Kajian LNA</h4>${kv([["Kegiatan", doc.nama], ["Program", { fungsional: "Fungsional atau profesi", penyegaran: "Penyegaran" }[doc.meta.program] || "Fungsional atau profesi"], ["Tanggal", rentang(doc.meta.mulai, doc.meta.selesai)], ["Lokasi", doc.meta.kota]])}<p class="pv-note">Tanpa persetujuan kajian, kegiatan tidak bisa lanjut ke perhitungan (PEL-05).</p>` +
      (n.done ? hasil(n) : btn("hp-lna", "Setujui kajian"));
  },
  anak: (S, cfg, data, n) => {
    const doc = docOf(S, n);
    return `<h4>SPPD induk tersedia</h4>${kv([["Kegiatan", doc.nama], ["Induk", "SPPD/0511/2026"], ["Peserta cabang", "Bima Saputra"], ["Anggaran", "Penyelenggara, atau cabang bila dipilih"]])}` +
      (n.done ? hasil(n) : btn("hp-anak", "Terbitkan SPPD anak"));
  },
  slip: (S, cfg, data, n) => {
    const doc = docOf(S, n), r = hitungDoc(cfg, data, doc).rows.find((x) => !x.tahan);
    return `<h4>Slip ${esc(doc.nama)}</h4>${kv([["Nama", r.p.nama], ["Total gaji", rp(r.r.bruto)], ["Potongan iuran", rp(r.r.po)], ["PPh 21 (ditanggung BPJS TK)", rp(r.r.pj)], ["Diterima", rp(r.r.neto)]])}<p class="pv-note">Rincian komponen dan status pembayaran tersedia di slip pegawai.</p>`;
  },
};

export function hpHtml(S, cfg, data) {
  const hp = S.hp, n = hp.notifs[hp.cur];
  let body = lock(S, cfg);
  if (hp.view === "detail" && n) body = `<button type="button" class="pvh-back" data-act="hp-kembali" data-t="hp-kembali">‹ Notifikasi</button>${DETAIL[n.jenis](S, cfg, data, n)}`;
  return frame("phone", "", `<div class="pvh" data-t="hp">${body}</div>`);
}
