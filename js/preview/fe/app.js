// Prototipe CRUD: daftar, wizard, isian, dan pop-up. Semua aksi lewat act() supaya tur otomatis memakai jalur yang sama dengan klik pengguna.
import { frame } from "../../mock/kit.js";
import { ev } from "../ekspresi.js";
import { daftarHtml } from "./daftar.js";
import { wizardHtml, wizEnter, wizValid, aturanHtml } from "./wizard.js";
import { editorHtml } from "./editor.js";
import { detailHtml, pickerHtml, uploadHtml, mppaHtml, calcHtml, saranaHtml, taHtml } from "./modal.js";
import { mountPicks } from "./fields.js";
import { kompFields } from "./komp.js";
import { hitungDoc, jenisOf, awalPeserta, mkCtx } from "./hitung.js";
import { makeFn } from "./fn.js";
import { hpHtml } from "./hp.js";
import { hpBaru, hpMulai, hpBuat, hpActs } from "./hpaksi.js";

export function mountApp(host, cfg, data, opts = {}) {
  const HARI = data.par.hariIni;
  let S, senyap = false; // senyap: saat tur melompat, peristiwa tidak diteruskan ke backend
  const fresh = () => {
    S = { cfg, data, screen: "daftar", rows: structuredClone(cfg.seed), filter: {}, wiz: null, doc: null, pop: null, seq: 0, toast: "", ev: "", hp: hpBaru() };
    for (const r of S.rows) r.peserta = r.peserta.map((n) => awalPeserta(cfg, data, r, n));
  };
  fresh();
  host.innerHTML = frame("web", `SMILE-HC · Keuangan · ${cfg.judul}`, '<div class="pva"><div class="pv-body"></div><div class="pv-pop"></div><div class="pv-toast" role="status"></div></div>');
  const $ = (s) => host.querySelector(s);
  const rowOf = () => S.doc.peserta.find((r) => r.npk === S.pop.npk);
  const touch = () => { S.doc.diubah = HARI; };
  const nextKode = () => (cfg.id === "sppd" ? "Draf, nomor terbit setelah disetujui" : `${cfg.kodeAwal}-202612-${String(S.rows.length + 1).padStart(3, "0")}`);

  function popHtml(h) {
    const t = S.pop.type;
    if (t === "sarana") return saranaHtml(S, cfg, data);
    if (t === "ta") return taHtml(S, cfg, data, h);
    return t === "detail" ? detailHtml(S, cfg, data, h) : t === "picker" ? pickerHtml(S, cfg, data) : t === "upload" ? uploadHtml(S, cfg, data) : mppaHtml(S, cfg, data, h);
  }

  /** Pilihan roda untuk komponen biaya: indeks baris dipetakan ke m.komp[i].ang. */
  function mountKomp(root, m) {
    const f = kompFields(cfg, m);
    mountPicks(root, f, cfg, (k) => m.komp[+k.slice(4)].ang || "", (k, v) => { m.komp[+k.slice(4)].ang = v || null; draw(); });
  }

  function draw() {
    const h = S.doc && (S.screen === "editor") ? hitungDoc(cfg, data, S.doc) : null;
    $(".pv-body").innerHTML = S.screen === "daftar" ? daftarHtml(S, cfg) : S.screen === "wizard" ? wizardHtml(S, cfg, data) : editorHtml(S, cfg, data, h);
    if (S.screen === "wizard" && cfg.wizard[S.wiz.i].f) {
      const f = cfg.wizard[S.wiz.i].f;
      mountPicks($(".pv-body"), f, cfg, (k) => S.wiz.m[k], (k, v) => { S.wiz.m[k] = v; draw(); });
      if (S.wiz.m.komp && f.some((x) => x.t === "komp")) mountKomp($(".pv-body"), S.wiz.m);
    }
    if (S.screen === "editor" && S.doc.meta.komp) mountKomp($(".pv-body"), S.doc.meta);
    const pop = $(".pv-pop");
    pop.innerHTML = S.pop ? popHtml(h) : "";
    if (S.pop?.type === "detail") {
      const row = h.rows.find((r) => r.npk === S.pop.npk), edit = jenisOf(cfg, S.doc).edit || cfg.edit || [];
      mountPicks(pop, edit, cfg, (k) => row.p[k], (k, v) => { setOv(k, v); draw(); });
    }
    $(".pv-toast").textContent = S.toast;
    $(".pv-toast").classList.toggle("on", !!S.toast);
    if (opts.hp) opts.hp.innerHTML = hpHtml(S, cfg, data);
  }

  function setOv(k, v) { rowOf().ov[k] = v; touch(); }

  function create() {
    const m = { ...S.wiz.m }, j = cfg.jenis.find((x) => x.k === m.jenis);
    const doc = { id: "N" + ++S.seq, kode: m.kode, nama: m.nama || `${j.l} baru`, jenis: m.jenis, status: "draf", n: 0, total: 0, dibuat: HARI, diubah: HARI, anggaran: m.anggaran, meta: m, peserta: [] };
    if (j.cara === "otomatis") {
      const c = mkCtx(cfg, data, doc);
      doc.peserta = data.peg.filter((p) => ev(j.layak, { ...c, p })).map((p) => awalPeserta(cfg, data, doc, p.npk));
    } else if (m.sel) doc.peserta = m.sel.map((n) => awalPeserta(cfg, data, doc, n));
    doc.meta.komp ||= makeFn(cfg, data).kompAwal(doc.meta);
    const h = hitungDoc(cfg, data, doc);
    doc.n = h.aktif; doc.total = h.bruto;
    S.rows.unshift(doc); S.doc = doc; S.screen = "editor"; S.wiz = null;
    S.ev = m.jenis === "rapel" ? "buat-rapel" : j.cara === "otomatis" ? "buat-otomatis" : "buat";
    hpBuat(S, cfg);
  }

  function importRows() {
    for (const b of cfg.unggah.baris.filter((x) => x.ok)) {
      const ada = S.doc.peserta.find((r) => r.npk === b.npk);
      if (ada) Object.assign(ada.ov, b.ov);
      else { const r = awalPeserta(cfg, data, S.doc, b.npk); Object.assign(r.ov, b.ov); S.doc.peserta.push(r); }
    }
    S.toast = "Unggahan diimpor. Baris galat tidak ikut."; touch();
  }

  function finalize() {
    const h = hitungDoc(cfg, data, S.doc);
    S.doc.n = h.aktif; S.doc.total = h.bruto;
    if (cfg.id === "sppd") { S.doc.kode = cfg.mppa.nomor; S.doc.status = "atasan"; } else S.doc.status = "mppa";
    hpMulai(S, cfg, data);
    S.pop.stage = 1; touch();
  }

  const A = {
    fl: (a, b) => { S.filter[a] = b; },
    tambah: () => { S.wiz = { i: 0, m: { kode: nextKode() } }; S.screen = "wizard"; },
    kartu: (a) => { S.wiz.m.jenis = a; },
    toggle: (a) => {
      if (S.pop?.type === "detail") setOv(a, !hitungDoc(cfg, data, S.doc).rows.find((r) => r.npk === S.pop.npk).p[a]);
      else S.wiz.m[a] = !S.wiz.m[a];
    },
    lanjut: () => { if (wizValid(S, cfg, data)) { S.wiz.i++; wizEnter(S, cfg, data); } },
    kembali: () => { S.wiz.i--; },
    buat: () => { if (wizValid(S, cfg, data)) create(); },
    daftar: () => { S.screen = "daftar"; S.pop = null; S.wiz = null; },
    lihat: (a) => {
      S.doc = S.rows.find((r) => r.id === a); S.screen = "editor";
      S.doc.meta.komp ||= makeFn(cfg, data).kompAwal(S.doc.meta);
    },
    wpk: (a) => { const s = S.wiz.m.sel; S.wiz.m.sel = s.includes(a) ? s.filter((x) => x !== a) : [...s, a]; },
    sarana: (a) => { S.pop = { type: "sarana", leg: +a }; },
    "sarana-pilih": (a) => {
      const leg = (S.wiz ? S.wiz.m : S.doc.meta).legs[S.pop.leg], o = (cfg.sarana[leg.moda] || [])[+a];
      Object.assign(leg, { sarana: o.n, jam: o.jam, tiba: o.tiba, tarif: o.tarif, kelas: o.kelas });
      S.pop = null;
    },
    "komp+": () => {
      const m = S.wiz ? S.wiz.m : S.doc.meta, k = S.kmp || {};
      if (!k.n) return;
      m.komp.push({ k: "x" + m.komp.length, l: k.n, ang: null, custom: true, jumlah: +k.j || 0 });
      S.kmp = {};
    },
    "komp-": (a) => { (S.wiz ? S.wiz.m : S.doc.meta).komp.splice(+a, 1); },
    ta: () => { S.pop = { type: "ta", stage: 0 }; },
    "ta-ok": () => { S.pop.stage = 1; S.doc.meta.taTerkirim = true; },
    hapus: (a) => { S.rows = S.rows.filter((r) => r.id !== a); },
    leg: (a, b) => { S.wiz.m.legs[a].moda = b; },
    "leg+": () => { const l = S.wiz.m.legs; l.push({ moda: "darat", asal: l.at(-1)?.tujuan || "", tujuan: "Lokasi kegiatan" }); },
    "leg-": (a) => { S.wiz.m.legs.splice(+a, 1); },
    pegawai: () => { S.pop = { type: "picker", sel: [], q: "" }; },
    pk: (a) => { const s = S.pop.sel; S.pop.sel = s.includes(a) ? s.filter((x) => x !== a) : [...s, a]; },
    "pk-ok": () => { for (const n of S.pop.sel) S.doc.peserta.push(awalPeserta(cfg, data, S.doc, n)); S.toast = `${S.pop.sel.length} karyawan ditambahkan.`; S.pop = null; touch(); },
    unggah: () => { S.pop = { type: "upload", stage: 0 }; },
    "up-berkas": () => { S.pop.stage = 1; },
    "up-ok": () => { importRows(); S.pop = null; },
    baris: (a) => { S.pop = { type: "detail", npk: a }; },
    hapusPeserta: () => { S.doc.peserta = S.doc.peserta.filter((r) => r.npk !== S.pop.npk); S.pop = null; touch(); },
    hitung: () => {
      if (S.doc.meta.lnaOk === false) { S.toast = "Kajian LNA belum disetujui. Perhitungan belum bisa dilanjutkan."; S.ev = ""; return; }
      const h = hitungDoc(cfg, data, S.doc); S.doc.n = h.aktif; S.doc.total = h.bruto; if (S.doc.status === "draf" && cfg.id === "rem") S.doc.status = "dihitung"; S.toast = `Dihitung ulang: ${h.aktif} orang, ${h.tahan} ditahan.`; touch(); },
    aksi: () => {
      if (S.doc.meta.lnaOk === false) { S.toast = "Kajian LNA belum disetujui."; S.ev = ""; return; }
      S.pop = { type: "mppa", stage: 0 };
    },
    "mppa-ok": () => finalize(),
    tutup: () => { S.pop = null; },
    ...hpActs(() => S, cfg, data),
  };

  function act(n, a, b) {
    S.toast = ""; S.ev = n;
    if (!A[n]) return;
    A[n](a, b);
    draw();
    if (!senyap) opts.onEvent?.(S.ev, S);
  }

  const onClick = (e) => {
    const t = e.target.closest("[data-act]");
    if (!t || t.disabled) return;
    if (t.dataset.act === "tutup-bg") { if (e.target === t) act("tutup"); return; }
    act(t.dataset.act, t.dataset.a1, t.dataset.a2);
  };
  host.addEventListener("click", onClick);
  opts.hp?.addEventListener("click", onClick);
  host.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("tr[data-act]")) e.target.click(); });

  function refocus(sel, pos) { const el = host.querySelector(sel); if (el) { el.focus(); el.setSelectionRange?.(pos, pos); } }
  host.addEventListener("input", (e) => {
    const el = e.target, k = el.dataset.fi, v = el.value;
    if (el.dataset.li !== undefined) { S.wiz.m.legs[+el.dataset.li][el.dataset.lk] = v; return; }
    if (!k) return;
    if (k === "kn" || k === "kj") { S.kmp = { ...S.kmp, [k === "kn" ? "n" : "j"]: el.dataset.num ? Number(v.replace(/\D/g, "")) || 0 : v }; return; }
    if (k === "q") { S.filter.q = v; draw(); refocus('[data-fi="q"]', v.length); }
    else if (k === "pq") { S.pop.q = v; draw(); refocus('[data-fi="pq"]', v.length); }
    else if (S.pop?.type === "detail") {
      setOv(k, el.dataset.num ? Number(v.replace(/\D/g, "")) || 0 : v);
      const row = hitungDoc(cfg, data, S.doc).rows.find((r) => r.npk === S.pop.npk);
      host.querySelector("[data-calc]").innerHTML = calcHtml(cfg, S.doc, row);
    } else if (S.wiz) {
      S.wiz.m[k] = el.dataset.num ? Number(v.replace(/\D/g, "")) || 0 : v;
      const b = host.querySelector('[data-t="lanjut"],[data-t="buat"]'), er = host.querySelector("[data-err]");
      if (er) er.innerHTML = aturanHtml(cfg.wizard[S.wiz.i], mkCtx(cfg, data, { meta: S.wiz.m }));
      if (b) b.disabled = !wizValid(S, cfg, data);
    }
  });
  host.addEventListener("change", (e) => { if (e.target.type === "date") draw(); });

  draw();
  return { act, el: host, roots: [host, opts.hp].filter(Boolean), senyap: (v) => { senyap = v; }, state: () => S, reset: () => { fresh(); draw(); } };
}
