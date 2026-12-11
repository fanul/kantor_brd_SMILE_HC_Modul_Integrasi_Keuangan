// Aksi pada ponsel kedua: notifikasi masuk, setuju atau tolak berjenjang, pembayaran Keuangan, dan absen QR.
import { hitungDoc } from "./hitung.js";
import { rantai, statusTahap } from "./rantai.js";
import { makeFn, rp, perluLna } from "./fn.js";

/** cfg.hp.awal: tugas persetujuan yang sudah ada di ponsel sebelum sesi dimulai (SPPD contoh yang menunggu persetujuan). */
export const hpBaru = (cfg) => ({ notifs: (cfg?.hp?.awal || []).map((n, i) => ({ ...n, waktu: `08.${String(15 + i * 7).padStart(2, "0")}`, done: false, hasil: "" })), view: "lock", cur: null, alasan: null, tolak: false });

/** Gaji dibayar tanggal 25. Bila bukan hari kerja, dibayar pada hari kerja sebelumnya (Perdir 8 Ps.5(2), REM-21). */
export function tglBayar(par) {
  const d = new Date(Date.UTC(2026, 11, 25)), libur = (x) => [0, 6].includes(x.getUTCDay()) || (par.libur || []).includes(x.toISOString().slice(0, 10));
  const asli = new Date(d);
  while (libur(d)) d.setUTCDate(d.getUTCDate() - 1);
  const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getUTCDay()];
  return `${hari} ${d.getUTCDate()} Des 2026` + (+d === +asli ? "" : " (25 Des bukan hari kerja, dibayar hari kerja sebelumnya)");
}

export function notify(S, o) {
  S.hp.notifs.push({ ...o, waktu: `09.${String(42 + S.hp.notifs.length).padStart(2, "0")}`, done: false, hasil: "" });
}

/** Dipanggil saat aksi akhir di web: SPPD diajukan, atau MPPA dibuat. */
export function hpMulai(S, cfg, data) {
  const h = hitungDoc(cfg, data, S.doc);
  if (cfg.id === "sppd") {
    const r = rantai(S, cfg, h);
    S.doc.meta.rantai = r; S.doc.meta.langkah = 0; S.doc.status = statusTahap(cfg, r[0]);
    notify(S, { jenis: "setuju", ref: S.doc.id, who: r[0], judul: "SPPD menunggu persetujuan", isi: `${S.doc.nama} · ${h.aktif} peserta · ${rp(h.bruto)}` });
  } else notify(S, { jenis: "bayar", ref: S.doc.id, who: "Keuangan", judul: "MPPA siap dibayar", isi: `${cfg.mppa.nomor} · ${S.doc.nama} · ${rp(h.neto)}` });
}

/** Dipanggil saat draf dibuat: kegiatan klasikal menunggu kajian LNA, selebihnya langsung memberi tahu kantor cabang. */
export function hpBuat(S, cfg) {
  const d = S.doc;
  if (cfg.id !== "pel") return;
  if (perluLna(d.meta) && d.meta.kajian) {
    d.meta.lnaOk = false; d.status = "lna";
    notify(S, { jenis: "lna", ref: d.id, who: "Deputi Learning", judul: "Kajian LNA menunggu persetujuan", isi: d.nama });
  } else if (d.meta.induk) notify(S, { jenis: "anak", ref: d.id, who: "Kantor Cabang", judul: "SPPD induk tersedia", isi: d.nama });
}

export function hpActs(get, cfg, data) {
  const cur = () => get().hp.notifs[get().hp.cur];
  const doc = () => get().rows.find((r) => r.id === cur().ref);
  return {
    "hp-buka": (a) => { const hp = get().hp; Object.assign(hp, { view: "detail", cur: +a, tolak: false, alasan: null }); },
    "hp-kembali": () => { Object.assign(get().hp, { view: "lock", tolak: false }); },
    "hp-tolak": () => { get().hp.tolak = true; },
    "hp-alasan": (a) => { get().hp.alasan = +a; },
    "hp-setuju": () => {
      const S = get(), n = cur(), d = doc(), r = d.meta.rantai;
      d.meta.langkah++; n.done = true;
      if (d.meta.langkah < r.length) {
        const next = r[d.meta.langkah];
        n.hasil = `Disetujui. Diteruskan ke ${next}.`;
        d.status = statusTahap(cfg, next);
        notify(S, { jenis: "setuju", ref: d.id, who: next, judul: "SPPD menunggu persetujuan", isi: n.isi });
        S.toast = `${r[d.meta.langkah - 1]} menyetujui. Menunggu ${next}.`;
      } else {
        d.status = "terbit"; n.hasil = "Disetujui. Nomor SPPD terbit."; S.ev = "hp-setuju-akhir";
        S.toast = `${d.kode} terbit. SPPD menjadi Travel Order.`;
        notify(S, { jenis: "absen", ref: d.id, who: "Traveler", judul: "Berangkat? Absen di lokasi tujuan", isi: `${d.kode} · ${d.meta.tujuan}` });
      }
      S.hp.view = "lock";
    },
    "hp-tolak-ok": () => {
      const S = get(), n = cur(), why = cfg.hp.alasan[S.hp.alasan];
      doc().status = "tolak"; n.done = true; n.hasil = `Ditolak: ${why}`;
      S.toast = `SPPD ditolak oleh ${n.who}: ${why}.`; Object.assign(S.hp, { view: "lock", tolak: false });
    },
    "hp-bayar": () => {
      const S = get(), n = cur();
      const d = doc();
      const tb = cfg.id === "rem" ? tglBayar(data.par) : "25 Des 2026";
      d.status = "bayar"; n.done = true; n.hasil = `Dibayar ${tb}. Status kembali ke modul.`;
      S.toast = "Keuangan menandai dibayar. Status kembali ke modul."; S.hp.view = "lock";
      if (cfg.id === "rem") notify(S, { jenis: "slip", ref: d.id, who: "Pegawai", judul: "Slip tersedia", isi: `${d.nama} sudah dibayar` });
    },
    "hp-absen-sppd": () => {
      const S = get(), n = cur(), d = doc();
      d.status = "jalan"; n.done = true; n.hasil = "Absen tercatat, 120 meter dari lokasi (dalam radius).";
      S.toast = "Absen tercatat. SPPD berstatus Berjalan."; S.hp.view = "lock";
      notify(S, { jenis: "klaim", ref: d.id, who: "Traveler", judul: "Perjalanan selesai, ajukan klaim", isi: `${d.kode} · batas 10 hari kerja` });
    },
    "hp-klaim": () => {
      const S = get(), n = cur(), d = doc();
      d.status = "klaim"; n.done = true; n.hasil = "Klaim dan dokumen terkirim ke verifikator.";
      S.toast = "Klaim terkirim. Menunggu verifikasi Keuangan."; S.hp.view = "lock";
      notify(S, { jenis: "verif", ref: d.id, who: "Keuangan", judul: "Klaim menunggu verifikasi", isi: `${d.kode} · dokumen lengkap` });
    },
    "hp-verif": () => {
      const S = get(), n = cur();
      doc().status = "selesai"; n.done = true; n.hasil = "Terverifikasi dan masuk MPPA.";
      S.toast = "Klaim terverifikasi. Hasil masuk MPPA dan dibayar."; S.hp.view = "lock";
    },
    "hp-lna": () => {
      const S = get(), n = cur(), d = doc();
      d.meta.lnaOk = true; d.status = "jalan"; n.done = true; n.hasil = "Kajian LNA disetujui.";
      S.toast = "Kajian disetujui. Kegiatan bisa lanjut ke perhitungan."; S.hp.view = "lock";
      if (d.meta.induk) notify(S, { jenis: "anak", ref: d.id, who: "Kantor Cabang", judul: "SPPD induk tersedia", isi: d.nama });
    },
    "hp-anak": () => {
      const S = get(), n = cur(), d = doc();
      d.meta.anakTerbit = true; n.done = true; n.hasil = "SPPD anak terbit dan merujuk ke induk.";
      S.toast = "SPPD anak terbit untuk peserta cabang."; S.hp.view = "lock";
    },
    "hp-absen": () => {
      const S = get(), m = S.doc.meta, f = makeFn(cfg, data), total = f.hari(m.mulai, m.selesai);
      // Satu kali QR: seluruh hari kegiatan sekaligus. Absen harian: bertambah satu hari tiap QR, menurut kalender sampai hari ini.
      const ke = m.presensi === "harian" ? Math.min(total, (m.hariAbsen || 0) + 1) : total;
      m.hariAbsen = ke;
      for (const r of S.doc.peserta) if (["peserta", "pendamping", "panitia"].includes(r.ov.peran || "peserta")) r.ov.hadir = ke;
      S.toast = m.presensi === "harian" ? `Presensi hari ke-${ke} dari ${total} tercatat.` : "Presensi QR tercatat untuk seluruh peserta.";
    },
  };
}
