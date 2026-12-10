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

/** Kajian LNA wajib menurut sifat program, bukan jenis kartu atau metode (Perdir 36 Ps.11(5), PEL-05). */
export const perluLna = (m) => (m.jenis === "klasikal" || m.jenis === "public") && ["fungsional", "penyegaran"].includes(m.program);

const tingkatHon = (p) => (/Deputi Direktur|Staf Senior/.test(p.jab || "") ? "t1" : /Kepala Kantor Cabang|Asisten Deputi|Analis/.test(p.jab || "") ? "t2" : /Kepala Bidang/.test(p.jab || "") ? "t3" : "t4");

export function makeFn(cfg, data) {
  const par = data.par;
  const ang = (k) => cfg.anggaran.find((a) => a.k === k)?.n || "-";
  return {
    par, rp, tgl, bln, rentang, perluLna,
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
    /** Musim dingin menurut negara dan bulan keberangkatan (Perdir 16 Ps.11(2)). */
    lnDingin: (neg, tgl) => !!data.tarifLn?.[neg]?.musim?.includes(+String(tgl).slice(5, 7)),
    /** Jumlah hari yang tumpang tindih dengan SPPD lain: pada mode longgar uang saku hari itu dibayar sekali (SPD-03, SPD-14). */
    tabrak: (p) => (p.bentrok && !par.aturan?.ketat ? Math.max(0, Math.round((Math.min(new Date(p.p), new Date(p.bentrok.p)) - Math.max(new Date(p.b), new Date(p.bentrok.b))) / 864e5) + 1) : 0),
    tahun: (tgl) => +String(tgl).slice(0, 4),
    /** Jenis d memakai Lampiran III (enam negara berbatasan), selebihnya Lampiran II. Tingkat struktural menurut jabatan, lainnya menurut grade. */
    lnBatas: (neg) => !!data.tarifLnB?.[neg],
    lnTarif: (d, p, k) => {
      if (d.kegLn === "d") { const t = data.tarifLnB?.[d.negara]; return t ? t[k][p.kel === "asdep" ? "t2" : p.kel === "kabag" ? "t3" : p.grade >= 14 ? "n1418" : p.grade >= 9 ? "n913" : "n18"] : 0; }
      const t = data.tarifLn?.[d.negara]; return t ? t[k][p.grade >= 17 ? "L1" : p.grade >= 14 ? "L2" : p.grade >= 9 ? "L3" : "L4"] : 0;
    },
    lnTiket: (d) => (d.kegLn === "d" ? data.tarifLnB?.[d.negara]?.tiket : data.tarifLn?.[d.negara]?.tiket) || 0,
    /** Pakaian jas dan musim dingin menurut tingkat jabatan (Lampiran IV): asdep dan setingkat t2, kabid dan setingkat t3, selebihnya non struktural. */
    tingkatJas: (p) => (p.kel === "asdep" ? "t2" : p.kel === "kabag" ? "t3" : "ns"),
    modaOf: (m) => ({ udara: "pesawat", kereta: "ka", bus: "bus", darat: "bus", laut: "kapal" }[m] || "pesawat"),
    /** Bantuan transportasi sekali per perjalanan, dari rute yang berhak (Perdir 26 Ps.19(3)b dan (4)b). */
    bantMax: (m) => Math.max(0, ...(m.legs || []).map((g) => data.tarif.bantuan[{ udara: "pesawat", kereta: "ka", bus: "bus", laut: "kapal" }[g.moda] || "bus"] || 0)),
    angg: ang, refl: (k) => (cfg.ref || []).find((r) => r[0] === k)?.[1] || "-",
    opl: (lst, v) => (cfg[lst] || []).find((o) => o[0] === v)?.[1] || v,
    // Honorarium instruktur dan penguji internal menurut jabatan (Perdir 36 Ps.14(1)): t1 Deputi Direktur, t2 Kakacab/Asdep/Analis, t3 Kabid, t4 staf
    honJl: (p) => par.hon.jl[tingkatHon(p)],
    honMateri: (p) => par.hon.materi[tingkatHon(p)],
    /** Jumlah hari Sabtu, Minggu, dan libur resmi dalam rentang (tarif panitia hari libur, Perdir 36 Ps.17(1)b). */
    libur: (a, b) => { let n = 0; for (let d = new Date(`${a}T00:00:00Z`), e = new Date(`${b}T00:00:00Z`); d <= e; d.setUTCDate(d.getUTCDate() + 1)) if ([0, 6].includes(d.getUTCDay()) || (par.libur || []).includes(d.toISOString().slice(0, 10))) n++; return n; },
    min: Math.min, max: Math.max, round: Math.round,
  };
}
