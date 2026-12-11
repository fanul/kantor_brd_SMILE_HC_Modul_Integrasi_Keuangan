// Layar isian: kepala dokumen, tabel peserta yang lebar, ringkasan, dan tombol aksi utama.
import { ev } from "../ekspresi.js";
import { esc, rp, tgl } from "./fn.js";
import { chipOf } from "./daftar.js";
import { jenisOf, mkCtx } from "./hitung.js";
import { kompHtml } from "./komp.js";
import { lanjutHtml, lanjutTools } from "./lanjut.js";
import { tahapHtml, namaPemohon } from "./rantai.js";

const MODA = { pesawat: "Pesawat", ka: "Kereta api", bus: "Bus", kapal: "Kapal" };

export const dikunci = (cfg, doc) => (cfg.kunci || []).includes(doc.status);

function fmt(cfg, c, v, row) {
  switch (c.fmt) {
    case "rp": return v ? rp(v) : '<span class="mut">-</span>';
    case "n": return Number(v || 0).toLocaleString("id-ID");
    case "tgl": return tgl(v);
    case "moda": return MODA[v] || v;
    case "peran": return esc((cfg.peran.find((x) => x[0] === v) || [0, v])[1]);
    case "pph": return v === "bpjstk" ? '<span class="mc info">BPJS TK</span>' : '<span class="mc">Karyawan</span>';
    case "cek": return row.flags.map((f) => `<span class="mc ${f.tone}">${esc(f.l)}</span>`).join("") || '<span class="mc ok">Lengkap</span>';
    default: return esc(v ?? "-");
  }
}

export function editorHtml(S, cfg, data, h) {
  const doc = S.doc, j = jenisOf(cfg, doc), lock = dikunci(cfg, doc), c = mkCtx(cfg, data, doc);
  const cols = cfg.kolom.filter((x) => !x.untuk || x.untuk.includes(j.k));
  const head = cfg.header.map(([l, e]) => `<div><small>${esc(l)}</small><b>${esc(ev(e, c) ?? "-")}</b></div>`).join("");
  const thead = cols.map((x) => `<th class="${x.sticky ? "stk" : ""}" ${x.w ? `style="min-width:${x.w}px"` : ""}>${esc(x.l)}</th>`).join("");
  const body = h.rows.map((r) => `<tr tabindex="0" class="${r.tahan ? "held" : ""}" data-act="baris" data-a1="${r.npk}" data-t="row:${r.npk}">` +
    cols.map((x) => `<td class="${x.sticky ? "stk" : ""}${x.tebal ? " strong" : ""}">${fmt(cfg, x, x.src ? ev(x.src, { ...r.ctx, p: r.p }) : null, r)}</td>`).join("") + "</tr>").join("");
  const ta = cfg.ta ? `<button type="button" class="nb" data-act="ta" data-t="ta" ${["terbit", "jalan"].includes(doc.status) ? "" : "disabled"} title="Tersedia setelah SPPD terbit">${doc.meta.taTerkirim ? "Permintaan TA terkirim" : "Kirim ke Travel Agent"}</button>` : "";
  const rute = (doc.meta.legs || []).map((g) => `<span class="mc info">${esc(g.moda)}: ${esc(g.asal)} → ${esc(g.tujuan)}${g.sarana ? ` · ${esc(g.sarana)} ${esc(g.jam)} · ${rp(g.tarif)}` : ""}</span>`).join("");
  const lna = doc.meta.lnaOk === false ? '<span class="mc warn">Menunggu persetujuan kajian LNA di ponsel Deputi Learning</span>' : "";
  const tools = lna + (lock ?`<span class="mc ok">Terkunci: tidak bisa diubah. Koreksi lewat peristiwa baru.</span>${ta}` :
    `<button type="button" class="nb" data-act="pegawai" data-t="pegawai">+ Tambah karyawan</button><button type="button" class="nb" data-act="unggah" data-t="unggah">Upload Excel</button>` +
    `${j.k === "pensiun" ? '<button type="button" class="nb" data-act="pdp" data-t="pdp">+ Tambah pendamping</button>' : ""}` +
    `<button type="button" class="nb" data-act="hitung" data-t="hitung">Hitung ulang</button>`) + lanjutTools(S, cfg);
  const sum = j.potong?.length || j.pajak && j.pajak !== "0"
    ? `<div><small>Total gaji</small><b>${rp(h.bruto)}</b></div><div><small>Potongan iuran</small><b>${rp(h.po)}</b></div><div><small>PPh 21 (ditanggung BPJS TK)</small><b>${rp(h.pj)}</b></div><div><small>Diterima setelah iuran</small><b>${rp(h.neto)}</b></div>`
    : `<div><small>${cfg.id === "sppd" ? "Total estimasi" : "Total"}</small><b>${rp(h.bruto)}</b></div>`;
  const r = doc.meta.rantai, tahap = cfg.id === "sppd" && r?.length
    ? `<div class="pv-tahap" data-t="tahap"><small>Persetujuan · pemohon ${esc(namaPemohon(cfg, data, doc))} · ${doc.meta.langkah >= r.length ? "lengkap" : `tahap ${(doc.meta.langkah || 0) + 1} dari ${r.length}`}</small>${tahapHtml(cfg, r, doc.meta.langkah || 0)}</div>` : "";
  const kosong = !h.rows.length ? `<tr><td colspan="${cols.length}" class="pv-empty">Belum ada karyawan. Pakai Tambah karyawan atau Upload Excel.</td></tr>` : "";
  return `<div class="pv-ed"><div class="pv-crumb"><button type="button" class="nb" data-act="daftar" data-t="daftar">← Daftar</button><b>${esc(doc.nama)}</b>${chipOf(cfg, doc.status)}</div>` +
    `<div class="pv-head" data-t="kepala">${head}</div>${tahap}<p class="pv-note">${esc(cfg.bantu[j.cara] || cfg.bantu.manual || "")}</p>` +
    `${rute ? `<div class="pv-chips2" data-t="rute">${rute}</div>` : ""}<div class="pv-tools">${tools}</div><div class="pv-tw"><table class="pv-t wide" data-t="peserta"><thead><tr>${thead}</tr></thead><tbody>${body || kosong}</tbody></table></div>` +
    `${doc.meta.komp ? `<h4>Komponen biaya dan saldo anggaran</h4>${kompHtml(cfg, doc.meta, h)}` : ""}${lanjutHtml(S, cfg, data, h)}` +
    `<div class="pv-sum" data-t="ringkasan"><div class="pv-chips2"><span class="mc info">${h.aktif} dihitung</span>${h.tahan ? `<span class="mc warn">${h.tahan} ditahan, tidak ikut</span>` : ""}</div><div class="pv-tot">${sum}</div>` +
    `<button type="button" class="mk-btn" data-act="aksi" data-t="aksi" ${lock || !h.aktif || doc.meta.lnaOk === false ? "disabled" : ""}>${esc(cfg.mppa.tombol)}</button></div></div>`;
}
