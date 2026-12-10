// Aksi pada ponsel kedua: notifikasi masuk, setuju atau tolak berjenjang, pembayaran Keuangan, dan absen QR.
import { hitungDoc } from "./hitung.js";
import { rantai } from "./modal.js";
import { makeFn, rp } from "./fn.js";

export const hpBaru = () => ({ notifs: [], view: "lock", cur: null, alasan: null, tolak: false });

export function notify(S, o) {
  S.hp.notifs.push({ ...o, waktu: `09.${String(42 + S.hp.notifs.length).padStart(2, "0")}`, done: false, hasil: "" });
}

/** Dipanggil saat aksi akhir di web: SPPD diajukan, atau MPPA dibuat. */
export function hpMulai(S, cfg, data) {
  const h = hitungDoc(cfg, data, S.doc);
  if (cfg.id === "sppd") {
    const r = rantai(S, cfg, h);
    S.doc.meta.rantai = r; S.doc.meta.langkah = 0;
    notify(S, { jenis: "setuju", ref: S.doc.id, who: r[0], judul: "SPPD menunggu persetujuan", isi: `${S.doc.nama} · ${h.aktif} peserta · ${rp(h.bruto)}` });
  } else notify(S, { jenis: "bayar", ref: S.doc.id, who: "Keuangan", judul: "MPPA siap dibayar", isi: `${cfg.mppa.nomor} · ${S.doc.nama} · ${rp(h.neto)}` });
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
        d.status = /Kepala Unit/.test(next) ? "kepala" : "atasan";
        notify(S, { jenis: "setuju", ref: d.id, who: next, judul: "SPPD menunggu persetujuan", isi: n.isi });
        S.toast = `${r[d.meta.langkah - 1]} menyetujui. Menunggu ${next}.`;
      } else {
        d.status = "terbit"; n.hasil = "Disetujui. Nomor SPPD terbit."; S.ev = "hp-setuju-akhir";
        S.toast = `${d.kode} terbit. SPPD menjadi Travel Order.`;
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
      doc().status = "bayar"; n.done = true; n.hasil = "Dibayar tanggal 25 Des 2026. Status kembali ke modul.";
      S.toast = "Keuangan menandai dibayar. Status kembali ke modul."; S.hp.view = "lock";
    },
    "hp-absen": () => {
      const S = get(), m = S.doc.meta, hari = makeFn(cfg, data).hari(m.mulai, m.selesai);
      for (const r of S.doc.peserta) if ((r.ov.peran || "peserta") === "peserta") r.ov.hadir = hari;
      S.toast = "Presensi QR tercatat untuk seluruh peserta.";
    },
  };
}
