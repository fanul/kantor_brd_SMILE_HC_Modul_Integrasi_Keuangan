// Aksi formulir di luar wizard dan daftar: pilih peserta wizard, sarana, komponen biaya, pendamping, dan permintaan Travel Agent.
import { awalPeserta } from "./hitung.js";
import { pdpAlasan } from "./modal.js";

export function aksiForm(get, cfg, data, touch) {
  const meta = () => { const S = get(); return S.wiz ? S.wiz.m : S.doc.meta; };
  return {
    wpk: (a) => { const m = get().wiz.m; m.sel = m.sel.includes(a) ? m.sel.filter((x) => x !== a) : [...m.sel, a]; },
    sarana: (a) => { get().pop = { type: "sarana", leg: +a }; },
    "sarana-pilih": (a) => {
      const S = get(), m = meta(), leg = m.legs[S.pop.leg], o = ((m.jenis === "ln" ? cfg.saranaLn : cfg.sarana)[leg.moda] || [])[+a];
      Object.assign(leg, { sarana: o.n, jam: o.jam, tiba: o.tiba, tarif: o.tarif, kelas: o.kelas });
      S.pop = null;
    },
    "komp+": () => {
      const S = get(), m = meta(), k = S.kmp || {};
      if (!k.n) return;
      m.komp.push({ k: "x" + m.komp.length, l: k.n, ang: null, custom: true, jumlah: +k.j || 0 });
      S.kmp = {};
    },
    "komp-": (a) => { meta().komp.splice(+a, 1); },
    pdp: () => { get().pop = { type: "pdp" }; },
    "pdp-pilih": (a) => {
      const S = get(), k = data.keluarga.find((x) => x.id === a);
      if (pdpAlasan(S, data, k)) { S.ev = ""; return; }
      const r = awalPeserta(cfg, data, S.doc, a);
      Object.assign(r.ov, { peran: "pendamping", utama: k.utama });
      S.doc.peserta.push(r); S.toast = `${k.nama} ditambahkan sebagai pendamping.`; S.pop = null; touch();
    },
    ta: () => { get().pop = { type: "ta", stage: 0 }; },
    "ta-ok": () => { const S = get(); S.pop.stage = 1; S.doc.meta.taTerkirim = true; },
  };
}
