// Rantai persetujuan SPPD. Baris di preview.json sppd.mppa.rantai: [penyetuju, syarat, kunci status, keterangan].
// Keputusan 11 Des 2026: SPPD dalam negeri lewat atasan langsung lalu Kepala Unit Kerja; luar negeri belum diubah.
import { ev } from "../ekspresi.js";
import { esc } from "./fn.js";
import { mkCtx, pegOf } from "./hitung.js";

const baris = (cfg, l) => cfg.mppa.rantai.find((x) => x[0] === l) || [l];
/** Status dokumen saat menunggu penyetuju l (bawaan: atasan). */
export const statusTahap = (cfg, l) => baris(cfg, l)[2] || "atasan";
export const ketTahap = (cfg, l) => baris(cfg, l)[3] || "";
export const pemohonOf = (cfg, doc) => doc.meta.pemohon || cfg.organisasi?.pemohon;
export const namaPemohon = (cfg, data, doc) => pegOf(data, pemohonOf(cfg, doc))?.nama || "-";

/** Pemohon yang atasan langsungnya juga Kepala Unit Kerja cukup satu langkah (asumsi, masih pertanyaan terbuka). */
export function rantai(S, cfg, h, doc = S.doc) {
  const bd = h.rows.some((r) => r.flags.some((f) => /Backdate/.test(f.l)));
  const ak = (cfg.organisasi?.atasanKepala || []).includes(pemohonOf(cfg, doc));
  const c = { ...mkCtx(cfg, S.data, doc), backdate: bd, atasanKepala: ak };
  return cfg.mppa.rantai.filter(([, e]) => ev(e, c)).map((x) => x[0]);
}

/** Pita tahap: hijau sudah menyetujui, ungu giliran, abu belum. Keterangan tahap ikut di bawahnya. */
export function tahapHtml(cfg, r, pos, t = "") {
  const ket = [...new Set(r.map((l) => ketTahap(cfg, l)).filter(Boolean))];
  return `<div class="pvh-rantai"${t ? ` data-t="${t}"` : ""}>${r.map((x, i) => `<span class="${i < pos ? "ok" : i === pos ? "on" : ""}">${esc(x)}</span>`).join("")}</div>` +
    ket.map((k) => `<p class="pv-note">${esc(k)}</p>`).join("");
}
