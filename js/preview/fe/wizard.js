// Wizard tambah data: pilih jenis (kartu), isian dengan aturan tanggal, pilih peserta dengan estimasi, lalu tinjau.
import { ev } from "../ekspresi.js";
// Catatan: sel berisi NPK terpilih; untuk jenis otomatis daftar diambil dari syarat layak jenis itu.
import { iconSvg } from "../../ui/icons.js";
import { fieldsHtml, visible } from "./fields.js";
import { esc, opsi, tgl, rp } from "./fn.js";
import { mkCtx, hitungRow, awalPeserta } from "./hitung.js";

const ctxOf = (S, cfg, data) => mkCtx(cfg, data, { meta: S.wiz.m });

/** Aturan sebuah langkah: galat memblokir Lanjut, info hanya memberi tahu. */
export function aturan(st, c) {
  const out = { err: [], info: [] };
  for (const a of st.aturan || []) if (ev(a.rumus, c)) (a.info ? out.info : out.err).push(a.pesan);
  return out;
}

export function wizValid(S, cfg, data) {
  const st = cfg.wizard[S.wiz.i], m = S.wiz.m;
  if (st.kind === "kartu") return !!m.jenis;
  if (st.kind === "ringkas") return true;
  const c = ctxOf(S, cfg, data);
  if (aturan(st, c).err.length) return false;
  return visible(st.f || [], c).every((f) => !f.req || (m[f.k] !== "" && m[f.k] != null));
}

/** Mengisi nilai awal field langkah ini yang belum terisi. */
export function wizEnter(S, cfg, data) {
  const st = cfg.wizard[S.wiz.i], m = S.wiz.m;
  if (!st.f) return;
  const c = ctxOf(S, cfg, data);
  for (const f of st.f) if (m[f.k] === undefined && f.def !== undefined) m[f.k] = ev(f.def, c);
  if (m.legs === undefined && st.f.some((f) => f.t === "rute")) m.legs = [{ moda: "udara", asal: "Jakarta", tujuan: m.jenis === "ln" ? m.negara : m.tujuan || "Medan" }];
  if (st.kind === "peserta" && !m.sel) m.sel = [];
}

function show(f, v, cfg) {
  if (f.t === "saklar") return v ? "Ya" : "Tidak";
  if (f.t === "tanggal") return tgl(v);
  if (f.t === "pilih") return (opsi(cfg, f.opsi).find((o) => o[0] === v) || [0, v])[1];
  if (f.t === "rute") return (v || []).map((g) => `${g.moda} ${g.asal} → ${g.tujuan}${g.sarana ? ` (${g.sarana}, ${g.jam})` : ""}`).join("; ");
  if (f.t === "komp") return `${(v || []).length} komponen`;
  if (f.t === "angka") return v ? rp(v) : "-";
  return v;
}

function ringkas(S, cfg, data) {
  const c = ctxOf(S, cfg, data), m = S.wiz.m, j = cfg.jenis.find((x) => x.k === m.jenis);
  const rows = [["Jenis", j?.l]];
  for (const st of cfg.wizard.filter((x) => x.f)) for (const f of visible(st.f, c)) rows.push([f.l, show(f, m[f.k], cfg)]);
  if (m.sel) rows.push(["Peserta", `${m.sel.length} orang`]);
  return `<dl class="pv-dl" data-t="ringkas">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b ?? "-")}</dd>`).join("")}</dl>` +
    `<p class="pv-note">${esc(cfg.bantu[j?.cara] || cfg.bantu.manual || "")}</p>`;
}

function pesertaStep(S, cfg, data, st) {
  const m = S.wiz.m, c = ctxOf(S, cfg, data), j = cfg.jenis.find((x) => x.k === m.jenis) || cfg.jenis[0];
  const auto = j.cara === "otomatis", tmp = { meta: { ...m, presensiPenuh: true } }; // estimasi memakai presensi penuh
  const short = (l) => (l.length > 16 ? l.slice(0, 15) + "…" : l);
  let total = 0, n = 0;
  const items = data.peg.map((p) => {
    const ok = !!ev(j.layak || "true", { ...c, p }), on = auto ? ok : m.sel.includes(p.npk);
    const r = hitungRow(cfg, data, tmp, awalPeserta(cfg, data, tmp, p.npk));
    if (on && ok) { total += r.r.bruto; n++; }
    const est = j.komponen.slice(0, 3).filter((x) => r.k[x.k]).map((x) => `<small>${esc(short(x.l))} ${rp(r.k[x.k])}</small>`).join("");
    return `<button type="button" class="pv-pk" data-act="wpk" data-a1="${p.npk}" data-t="wpk:${p.npk}" aria-pressed="${on && ok}" ${ok && !auto ? "" : "disabled"}><i>${on && ok ? "✓" : ""}</i><span><b>${esc(p.nama)}</b>` +
      `<small>${p.npk} · Grade ${p.grade} · ${esc(p.kota)}</small></span>${ok ? `<span class="pv-est">${est}<b>${rp(r.r.bruto)}</b></span>` : '<span class="mc warn">Tidak berhak</span>'}</button>`;
  }).join("");
  const note = auto ? cfg.bantu.otomatis : cfg.bantu[j.cara] || cfg.bantu.manual;
  return `<div class="pv-fg">${fieldsHtml(st.f || [], (k) => m[k], c, cfg)}</div><h4>${auto ? "Karyawan yang masuk otomatis" : "Pilih karyawan"}</h4><p class="pv-note">${esc(note || "")} Estimasi memakai tarif dari Database Pegawai dan parameter bertanggal efektif.</p>` +
    `<div class="pv-pkl wide" data-t="wpk-list">${items}</div><div class="pv-sum flat" data-t="wpk-total"><span class="mc info">${n} orang</span><b>Estimasi total ${rp(total)}</b></div>`;
}

export function aturanHtml(st, c) {
  const a = aturan(st, c);
  return a.err.map((x) => `<p class="pv-err" role="alert">${esc(x)}</p>`).join("") + a.info.map((x) => `<p class="pv-info">${esc(x)}</p>`).join("");
}

export function wizardHtml(S, cfg, data) {
  const w = S.wiz, st = cfg.wizard[w.i], last = w.i === cfg.wizard.length - 1;
  const steps = cfg.wizard.map((s, i) => `<li class="${i === w.i ? "on" : i < w.i ? "done" : ""}"><i>${i < w.i ? "✓" : i + 1}</i>${esc(s.t)}</li>`).join("");
  const c = ctxOf(S, cfg, data);
  let body = "";
  if (st.kind === "kartu") {
    body = `<div class="pv-kartu-g">${cfg.jenis.map((j) => `<button type="button" class="pv-kartu" data-act="kartu" data-a1="${j.k}" data-t="kartu:${j.k}" aria-pressed="${w.m.jenis === j.k}">` +
      `<span class="pv-ic">${iconSvg(j.ik, 26)}</span><b>${esc(j.l)}</b><span>${esc(j.d)}</span><span class="pv-chips">${j.chip.map((x) => `<em>${esc(x)}</em>`).join("")}</span><small>${esc(j.dasar)}</small></button>`).join("")}</div>`;
  } else if (st.kind === "isian") {
    body = `<div class="pv-fg">${fieldsHtml(st.f, (k) => w.m[k], c, cfg)}</div><div data-err data-t="aturan">${aturanHtml(st, c)}</div>`;
  } else if (st.kind === "peserta") body = pesertaStep(S, cfg, data, st);
  else body = ringkas(S, cfg, data);
  return `<div class="pv-wiz"><ol class="pv-stp">${steps}</ol><h3>${esc(st.tanya)}</h3>${body}` +
    `<div class="pv-foot"><button type="button" class="nb" data-act="daftar" data-t="batal">Batal</button>` +
    `${w.i > 0 ? '<button type="button" class="nb" data-act="kembali" data-t="kembali">Kembali</button>' : ""}` +
    `<button type="button" class="mk-btn" data-act="${last ? "buat" : "lanjut"}" data-t="${last ? "buat" : "lanjut"}" ${wizValid(S, cfg, data) ? "" : "disabled"}>${last ? "Buat draf" : "Lanjut"}</button></div></div>`;
}
