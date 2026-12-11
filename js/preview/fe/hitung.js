// Perhitungan per karyawan dan per dokumen dari rumus di konfigurasi modul.
import { ev, num } from "../ekspresi.js";
import { makeFn } from "./fn.js";

export const jenisOf = (cfg, doc) => cfg.jenis.find((j) => j.k === doc.meta.jenis) || cfg.jenis[0];
/** Karyawan, atau anggota keluarga (pendamping) yang diperlakukan seperti peserta. Jabatannya mengikuti karyawan terakhir (Perdir 36 Ps.10(1)). */
export function pegOf(data, npk) {
  const p = data.peg.find((x) => x.npk === npk);
  if (p) return p;
  const k = (data.keluarga || []).find((x) => x.id === npk);
  if (!k) return undefined;
  const u = data.peg.find((x) => x.npk === k.utama);
  return { npk: k.id, nama: k.nama, gol: "-", grade: 0, unit: `Pendamping ${u?.nama || ""} (${k.hub})`, kota: k.kota, kel: u?.kel || "g15", status: "keluarga", gp: 0, tg: 0, tks: 0, ts: 0, lain: 0, rj: 0, lg: 0, apres: 0, pphBy: "bpjstk", lengkap: true, manual: 0, rapelBln: 0, rapelSel: 0, pensiun: 0 };
}
const sum = (o) => Object.values(o).reduce((s, x) => s + num(x), 0);

export function mkCtx(cfg, data, doc) {
  return { ...makeFn(cfg, data), m: doc.meta, d: doc.meta, doc, jenisL: jenisOf(cfg, doc)?.l || "" };
}

/** Isian awal seorang peserta yang baru ditambahkan (cfg.awal berisi rumus). Seed boleh berupa { npk, ov } untuk peran atau isian contoh. */
export function awalPeserta(cfg, data, doc, npk) {
  const isi = typeof npk === "object" ? npk.ov : null;
  if (isi) npk = npk.npk;
  const ctx = { ...mkCtx(cfg, data, doc), p: pegOf(data, npk) };
  const ov = {};
  for (const [k, r] of Object.entries(cfg.awal || {})) ov[k] = ev(r, ctx);
  return { npk, ov: { ...ov, ...isi } };
}

export function hitungRow(cfg, data, doc, row, base) {
  const c = base || mkCtx(cfg, data, doc), j = jenisOf(cfg, doc);
  const p = { ...pegOf(data, row.npk), ...row.ov };
  const x = { ...c, p, v: {}, k: {}, r: {}, po: {} };
  for (const t of j.vars || []) x.v[t.k] = num(ev(t.rumus, x));
  for (const t of j.komponen) x.k[t.k] = num(ev(t.rumus, x));
  x.b = sum(x.k);
  for (const t of j.potong || []) x.po[t.k] = num(ev(t.rumus, x));
  const pj = num(ev(j.pajak || "0", x)), po = sum(x.po);
  x.r = { bruto: x.b, po, pj, neto: x.b - po - (p.pphBy === "bpjstk" ? 0 : pj) };
  const flags = [];
  if (!ev(j.layak || "true", x)) flags.push({ l: "Tidak berhak untuk jenis ini", tone: "bad", tahan: true });
  for (const f of cfg.cek || []) if (ev(f.rumus, x)) flags.push({ l: f.l, tone: f.tone, tahan: !!f.tahan });
  return { npk: row.npk, p, v: x.v, k: x.k, po: x.po, r: x.r, flags, tahan: flags.some((f) => f.tahan), ctx: x };
}

export function hitungDoc(cfg, data, doc) {
  const base = mkCtx(cfg, data, doc);
  const rows = doc.peserta.map((r) => hitungRow(cfg, data, doc, r, base));
  const aktif = rows.filter((r) => !r.tahan);
  const kom = {}, pot = {};
  for (const r of aktif) {
    for (const [k, v] of Object.entries(r.k)) kom[k] = (kom[k] || 0) + v;
    for (const [k, v] of Object.entries(r.po)) pot[k] = (pot[k] || 0) + v;
  }
  const t = (f) => aktif.reduce((s, r) => s + r.r[f], 0);
  return { rows, aktif: aktif.length, tahan: rows.length - aktif.length, kom, pot, bruto: t("bruto"), po: t("po"), pj: t("pj"), neto: t("neto") };
}
