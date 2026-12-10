// Fungsi bantu yang boleh dipakai rumus, serta pemformat tampilan.
const BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BLP = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const rp = (n) => (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n || 0)).toLocaleString("id-ID");
export const tgl = (s) => { if (!s) return "-"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${+d} ${BL[+m - 1]} ${y}`; };
export const bln = (s) => { if (!s) return "-"; const [y, m] = String(s).split("-"); return `${BLP[+m - 1]} ${y}`; };
export const rentang = (a, b) => (!a ? "-" : !b || a === b ? tgl(a) : `${tgl(a)} sampai ${tgl(b)}`);
/** Rentang ringkas untuk tabel: "16–20 Nov 2026" bila satu bulan. */
export function rentangPendek(a, b) {
  if (!a || !b || a === b) return tgl(a);
  const [y1, m1, d1] = a.split("-"), [y2, m2, d2] = b.split("-");
  return y1 === y2 && m1 === m2 ? `${+d1}–${+d2} ${BL[+m1 - 1]} ${y1}` : `${tgl(a)} – ${tgl(b)}`;
}
export const esc =(s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

/** Opsi sebuah field: daftar [[nilai, label]] atau nama daftar di konfigurasi modul. */
export function opsi(cfg, o) {
  if (Array.isArray(o)) return o;
  const src = cfg[o];
  if (!src) return [];
  return src.map((x) => (Array.isArray(x) ? x : x && x.k ? [x.k, x.n || x.l] : [x, x]));
}

export function makeFn(cfg, data) {
  const par = data.par;
  const ang = (k) => cfg.anggaran.find((a) => a.k === k)?.n || "-";
  return {
    par, rp, tgl, bln, rentang,
    ter: (x) => (data.ter.find((r) => x <= r[0]) || data.ter.at(-1))[1],
    us: (kel, tipe) => { const g = data.tarif.uangSaku.find((x) => x[0] === kel); return g ? g[{ luar: 2, dalam: 3, konsi: 4 }[tipe] || 2] : 0; },
    pagu: (kel) => data.tarif.uangSaku.find((x) => x[0] === kel)?.[5] || 0,
    fare: (a, b, m) => data.fare[`${a}>${b}|${m}`] ?? data.fareDef[m] ?? 0,
    bant: (m) => data.tarif.bantuan[m] || 0,
    hari: (a, b) => Math.max(days(a, b) + 1, 0),
    lewat: (a) => Math.max(days(a, par.hariIni), 0),
    tambah: (a, n) => { const d = new Date(`${a}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    legTarif: (m) => (m.legs || []).reduce((s, g) => s + (+g.tarif || 0), 0),
    tanpaSarana: (m) => !(m.legs || []).some((g) => g.tarif),
    kompAwal: (m) => {
      const j = cfg.jenis.find((x) => x.k === m.jenis);
      return (j?.komponenBiaya || cfg.komponenBiaya || j?.komponen || []).map((k) => ({ k: k.k, l: k.l, ang: null }));
    },
    // Luar negeri: level dari grade (non struktural), tarif US$ per negara, dan negara empat musim
    lv: (g) => (g >= 17 ? "L1" : g >= 14 ? "L2" : g >= 9 ? "L3" : "L4"),
    lnT: (neg, k, lvl) => { const t = data.tarifLn?.[neg]; return t ? (lvl ? t[k][lvl] : t[k]) : 0; },
    lnMusim: (neg) => !!data.tarifLn?.[neg]?.musim,
    modaOf: (m) => ({ udara: "pesawat", darat: "bus", laut: "kapal" }[m] || "pesawat"),
    angg: ang, refl: (k) => (cfg.ref || []).find((r) => r[0] === k)?.[1] || "-",
    opl: (lst, v) => (cfg[lst] || []).find((o) => o[0] === v)?.[1] || v,
    min: Math.min, max: Math.max, round: Math.round,
  };
}
