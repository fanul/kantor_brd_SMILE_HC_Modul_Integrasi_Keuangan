// Wizard tambah data: pilih jenis (kartu), isi data, tinjau.
import { ev } from "../ekspresi.js";
import { iconSvg } from "../../ui/icons.js";
import { fieldsHtml, visible } from "./fields.js";
import { esc, opsi, tgl, bln } from "./fn.js";
import { mkCtx } from "./hitung.js";

const ctxOf = (S, cfg, data) => mkCtx(cfg, data, { meta: S.wiz.m });

export function wizValid(S, cfg, data) {
  const st = cfg.wizard[S.wiz.i], m = S.wiz.m;
  if (st.kind === "kartu") return !!m.jenis;
  if (st.kind !== "isian") return true;
  const c = ctxOf(S, cfg, data);
  return visible(st.f, c).every((f) => !f.req || (m[f.k] !== "" && m[f.k] != null));
}

/** Mengisi nilai awal field langkah ini yang belum terisi. */
export function wizEnter(S, cfg, data) {
  const st = cfg.wizard[S.wiz.i], m = S.wiz.m;
  if (st.kind !== "isian") return;
  const c = ctxOf(S, cfg, data);
  for (const f of st.f) if (m[f.k] === undefined && f.def !== undefined) m[f.k] = ev(f.def, c);
  if (m.legs === undefined && st.f.some((f) => f.t === "rute")) m.legs = [{ moda: "udara", asal: "Jakarta", tujuan: m.tujuan || "Medan" }];
}

function show(f, v, cfg) {
  if (f.t === "saklar") return v ? "Ya" : "Tidak";
  if (f.t === "tanggal") return tgl(v);
  if (f.t === "pilih") return (opsi(cfg, f.opsi).find((o) => o[0] === v) || [0, v])[1];
  if (f.t === "rute") return (v || []).map((g) => `${g.moda} ${g.asal} → ${g.tujuan}`).join("; ");
  return v;
}

function ringkas(S, cfg, data) {
  const c = ctxOf(S, cfg, data), m = S.wiz.m, j = cfg.jenis.find((x) => x.k === m.jenis);
  const rows = [["Jenis", j?.l]];
  for (const st of cfg.wizard.filter((x) => x.kind === "isian")) for (const f of visible(st.f, c)) rows.push([f.l, show(f, m[f.k], cfg)]);
  return `<dl class="pv-dl" data-t="ringkas">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b ?? "-")}</dd>`).join("")}</dl>` +
    `<p class="pv-note">${esc(cfg.bantu[j?.cara] || cfg.bantu.manual || "")}</p>`;
}

export function wizardHtml(S, cfg, data) {
  const w = S.wiz, st = cfg.wizard[w.i], last = w.i === cfg.wizard.length - 1;
  const steps = cfg.wizard.map((s, i) => `<li class="${i === w.i ? "on" : i < w.i ? "done" : ""}"><i>${i < w.i ? "✓" : i + 1}</i>${esc(s.t)}</li>`).join("");
  let body = "";
  if (st.kind === "kartu") {
    body = `<div class="pv-kartu-g">${cfg.jenis.map((j) => `<button type="button" class="pv-kartu" data-act="kartu" data-a1="${j.k}" data-t="kartu:${j.k}" aria-pressed="${w.m.jenis === j.k}">` +
      `<span class="pv-ic">${iconSvg(j.ik, 26)}</span><b>${esc(j.l)}</b><span>${esc(j.d)}</span><span class="pv-chips">${j.chip.map((c) => `<em>${esc(c)}</em>`).join("")}</span><small>${esc(j.dasar)}</small></button>`).join("")}</div>`;
  } else if (st.kind === "isian") {
    body = `<div class="pv-fg">${fieldsHtml(st.f, (k) => w.m[k], ctxOf(S, cfg, data), cfg)}</div>`;
  } else body = ringkas(S, cfg, data);
  return `<div class="pv-wiz"><ol class="pv-stp">${steps}</ol><h3>${esc(st.tanya)}</h3>${body}` +
    `<div class="pv-foot"><button type="button" class="nb" data-act="daftar" data-t="batal">Batal</button>` +
    `${w.i > 0 ? '<button type="button" class="nb" data-act="kembali" data-t="kembali">Kembali</button>' : ""}` +
    `<button type="button" class="mk-btn" data-act="${last ? "buat" : "lanjut"}" data-t="${last ? "buat" : "lanjut"}" ${wizValid(S, cfg, data) ? "" : "disabled"}>${last ? "Buat draf" : "Lanjut"}</button></div></div>`;
}
