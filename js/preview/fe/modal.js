// Pop-up prototipe: rincian karyawan, pilih karyawan, unggah Excel, dan konfirmasi dengan memo.
import { ev } from "../ekspresi.js";
import { fieldsHtml } from "./fields.js";
import { esc, rp, tgl } from "./fn.js";
import { jenisOf, pegOf, mkCtx } from "./hitung.js";
import { rantai, ketTahap, namaPemohon } from "./rantai.js";

export const wrapM = (t, title, sub, body, foot, wide) => `<div class="pv-ov" data-act="tutup-bg"><div class="pv-modal${wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}" data-t="${t}">` +
  `<header><div><h3>${esc(title)}</h3>${sub ? `<small>${esc(sub)}</small>` : ""}</div><button type="button" class="pv-x" data-act="tutup" data-t="tutup" aria-label="Tutup">×</button></header>` +
  `<div class="pv-mb">${body}</div><footer>${foot}</footer></div></div>`;

export function calcHtml(cfg, doc, row) {
  const j = jenisOf(cfg, doc);
  const line = (l, f, d, v, cls = "") => `<tr class="${cls}"><td>${esc(l)}</td><td><code>${esc(f || "")}</code></td><td>${esc(d || "")}</td><td class="num">${rp(v)}</td></tr>`;
  let t = j.komponen.map((x) => line(x.l, x.rumus, x.dasar, row.k[x.k])).join("");
  t += line("Total gaji", "", "", row.r.bruto, "tot");
  t += (j.potong || []).map((x) => line("Potongan: " + x.l, x.rumus, x.dasar, -row.po[x.k])).join("");
  const tk = row.p.pphBy === "bpjstk";
  if (row.r.pj || (j.pajak && j.pajak !== "0")) t += line("PPh 21" + (tk ? " (ditanggung BPJS TK, tidak memotong)" : ""), j.pajak, tk ? `Dibebankan ke ${cfg.angPph || "mata anggaran Deputi Direktur Bidang Human Capital"} (Perdir 8 Ps.18, REM-26)` : "Dipotong dari karyawan (REM-26)", tk ? 0 : -row.r.pj);
  t += line(cfg.id === "rem" ? "Diterima setelah iuran" : "Total", "", "", row.r.neto, "tot");
  const fl = row.flags.map((f) => `<span class="mc ${f.tone}">${esc(f.l)}</span>`).join("");
  return `<table class="pv-t calc"><thead><tr><th>Komponen</th><th>Rumus</th><th>Dasar</th><th>Nilai</th></tr></thead><tbody>${t}</tbody></table><div class="pv-chips2">${fl || '<span class="mc ok">Semua pemeriksaan lolos</span>'}</div>`;
}

export function detailHtml(S, cfg, data, h) {
  const row = h.rows.find((r) => r.npk === S.pop.npk);
  if (!row) return "";
  const j = jenisOf(cfg, S.doc), edit = j.edit || cfg.edit || [], lock = (cfg.kunci || []).includes(S.doc.status);
  const body = `<div class="pv-fg">${lock ? "" : fieldsHtml(edit, (k) => row.p[k], row.ctx, cfg).replaceAll('data-t="f:', 'data-t="d:')}</div><div data-calc data-t="calc">${calcHtml(cfg, S.doc, row)}</div>`;
  const foot = (lock ? "" : '<button type="button" class="nb" data-act="hapusPeserta" data-t="d-hapus">Hapus dari daftar</button>') + '<button type="button" class="mk-btn" data-act="tutup" data-t="d-simpan">Simpan</button>';
  return wrapM("detail", row.p.nama, `${row.p.npk} · ${row.p.unit} · Gol ${row.p.gol}, Grade ${row.p.grade}`, body, foot, true);
}

export function saranaHtml(S, cfg, data) {
  const m = S.wiz ? S.wiz.m : S.doc.meta, leg = m.legs[S.pop.leg], list = (m.jenis === "ln" ? cfg.saranaLn : cfg.sarana)[leg.moda] || [];
  const body = `<table class="pv-t" data-t="sarana-daftar"><thead><tr><th>Sarana</th><th>Berangkat</th><th>Tiba</th><th>Kelas</th><th>Tarif</th><th></th></tr></thead><tbody>` +
    list.map((o, i) => `<tr class="${o.n === leg.sarana ? "tot" : ""}"><td>${esc(o.n)}</td><td>${esc(o.jam)}</td><td>${esc(o.tiba)}</td><td>${esc(o.kelas)}</td><td class="num">${rp(o.tarif)}</td>` +
      `<td><button type="button" class="nb" data-act="sarana-pilih" data-a1="${i}" data-t="so:${i}">Pilih</button></td></tr>`).join("") + "</tbody></table>" +
    `<p class="pv-note">Pagu moda mengikuti jabatan (Lampiran III). Pilihan di atas pagu butuh surat lewat pagu. Jam dan tarif adalah contoh dari Travel Agent atau OTA, tarif final dari penyedia.</p>`;
  return wrapM("sarana", `Pilih sarana: ${leg.asal} → ${leg.tujuan}`, `Moda ${leg.moda}`, body, '<button type="button" class="nb" data-act="tutup">Batal</button>', true);
}

export function taHtml(S, cfg, data, h) {
  const legs = S.doc.meta.legs || [];
  if (S.pop.stage === 1) {
    return wrapM("ta", "Permintaan terkirim", S.doc.nama, `<div class="pv-memo" data-t="ta-hasil"><p>Permintaan dikirim ke Travel Agent. Konfirmasi ketersediaan dan alternatif kembali ke Traveler untuk disetujui, lalu e-ticket dan Voucher Hotel di-upload ke SPPD.</p></div>`,
      '<button type="button" class="mk-btn" data-act="tutup" data-t="ta-tutup">Selesai</button>');
  }
  const body = `<table class="pv-t"><thead><tr><th>Rute</th><th>Sarana</th><th>Berangkat</th><th>Tarif</th></tr></thead><tbody>` +
    legs.map((g) => `<tr><td>${esc(g.asal)} → ${esc(g.tujuan)}</td><td>${esc(g.sarana || "belum dipilih")}</td><td>${esc(g.jam || "-")}</td><td class="num">${g.tarif ? rp(g.tarif) : "-"}</td></tr>`).join("") + "</tbody></table>" +
    `<table class="pv-t"><thead><tr><th>Traveler</th><th>NPK</th><th>Identitas</th></tr></thead><tbody>${h.rows.map((r) => `<tr><td>${esc(r.p.nama)}</td><td>${r.p.npk}</td><td>KTP ****${r.p.npk.slice(-4)}</td></tr>`).join("")}</tbody></table>` +
    `<p class="pv-note">Lampiran: SPPD (PDF) sebagai pengganti Travel Order. Tujuan, jadwal, kelas, nama, dan identitas sesuai kebutuhan SPD-27.</p>`;
  return wrapM("ta", "Permintaan ke Travel Agent", S.doc.kode, body, '<button type="button" class="nb" data-act="tutup">Batal</button><button type="button" class="mk-btn" data-act="ta-ok" data-t="ta-ok">Kirim permintaan</button>', true);
}

const URUT = ["Pasangan", "Anak", "Orang tua", "Saudara"];

/** Alasan sebuah anggota keluarga belum bisa menjadi pendamping (PEL-09), atau "" bila boleh. */
export function pdpAlasan(S, data, k) {
  const ps = S.doc.peserta;
  if (ps.some((r) => r.npk === k.id)) return "Sudah menjadi pendamping.";
  if (!ps.some((r) => r.npk === k.utama)) return "Karyawan pensiunnya belum ada di daftar peserta.";
  if (ps.some((r) => r.ov.utama === k.utama && r.ov.peran === "pendamping")) return "Karyawan ini sudah punya pendamping.";
  if (k.karyawan) { // Perdir 36 Ps.4(3): yang lebih dulu pensiun diikutkan, pasangannya menjadi pendamping
    const e = data.peg.find((p) => p.npk === k.karyawan), u = data.peg.find((p) => p.npk === k.utama);
    if (e.pensiun && u.pensiun && e.pensiun < u.pensiun) return `${e.nama} pensiun lebih dulu (${e.pensiun}). Ia yang diikutkan sebagai peserta, ${u.nama} menjadi pendampingnya.`;
    return "";
  }
  const dulu = data.keluarga.find((x) => x.utama === k.utama && !x.karyawan && URUT.indexOf(x.hub) < URUT.indexOf(k.hub));
  return dulu ? `Urutan keluarga inti: ${dulu.hub.toLowerCase()} didahulukan, lalu anak, orang tua, saudara kandung (Q36).` : "";
}

export function pendampingHtml(S, cfg, data) {
  const rows = data.keluarga.map((k) => {
    const u = data.peg.find((p) => p.npk === k.utama), why = pdpAlasan(S, data, k);
    return `<tr><td><b>${esc(k.nama)}</b><br><small>${esc(k.hub)} dari ${esc(u?.nama || "")}</small></td><td>${why ? `<span class="mc warn">${esc(why)}</span>` : '<span class="mc ok">Boleh</span>'}</td>` +
      `<td><button type="button" class="nb" data-act="pdp-pilih" data-a1="${k.id}" data-t="pdp-pilih:${k.id}" ${why ? "disabled" : ""}>Tambahkan</button></td></tr>`;
  }).join("");
  const body = `<table class="pv-t" data-t="pdp-daftar"><thead><tr><th>Anggota keluarga (data keluarga)</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>` +
    `<p class="pv-note">Pendamping dipilih dari data keluarga di Database Pegawai. Hak pendamping dihitung terpisah dari hak pesertanya.</p>`;
  return wrapM("pdp", "Tambah pendamping", "Pelatihan pensiun", body, '<button type="button" class="nb" data-act="tutup">Tutup</button>', true);
}

export function pickerHtml(S, cfg, data) {
  const j = jenisOf(cfg, S.doc), have = new Set(S.doc.peserta.map((r) => r.npk)), q = (S.pop.q || "").toLowerCase();
  const c = mkCtx(cfg, data, S.doc);
  const items = data.peg.filter((p) => !have.has(p.npk) && `${p.nama} ${p.npk} ${p.unit}`.toLowerCase().includes(q)).map((p) => {
    const ok = !!ev(j.layak || "true", { ...c, p }), on = S.pop.sel.includes(p.npk);
    return `<button type="button" class="pv-pk" data-act="pk" data-a1="${p.npk}" data-t="pk:${p.npk}" aria-pressed="${on}" ${ok ? "" : "disabled"}><i>${on ? "✓" : ""}</i><span><b>${esc(p.nama)}</b><small>${p.npk} · ${esc(p.unit)} · Grade ${p.grade}</small></span>${ok ? "" : '<span class="mc warn">Tidak berhak</span>'}</button>`;
  }).join("");
  const body = `<input class="pv-in" type="search" data-fi="pq" data-t="pq" placeholder="Cari nama, NPK, atau unit" value="${esc(S.pop.q || "")}" aria-label="Cari karyawan"><div class="pv-pkl" data-t="pk-list">${items || '<p class="pv-empty">Tidak ada karyawan yang cocok.</p>'}</div>`;
  const foot = `<button type="button" class="nb" data-act="tutup">Batal</button><button type="button" class="mk-btn" data-act="pk-ok" data-t="pk-ok" ${S.pop.sel.length ? "" : "disabled"}>Tambahkan ${S.pop.sel.length || ""} karyawan</button>`;
  return wrapM("picker", "Tambah karyawan", "Data diambil dari Database Pegawai, tidak diketik ulang.", body, foot);
}

export function uploadHtml(S, cfg, data) {
  const u = cfg.unggah, have = new Set(S.doc.peserta.map((r) => r.npk)), ok = u.baris.filter((b) => b.ok);
  const body = S.pop.stage === 0
    ? `<div class="pv-drop" data-t="up-zona"><b>Tarik file Excel ke sini</b><span>kolom: ${esc(u.kolom)}</span><button type="button" class="nb" data-act="up-berkas" data-t="up-berkas">Pilih file contoh</button></div><p class="pv-note">Template bisa di-download dari tombol di kanan atas. Setiap baris diperiksa terhadap Database Pegawai sebelum masuk.</p>`
    : `<p class="pv-file"><span class="mc info">${esc(u.berkas)}</span> ${ok.length} baris valid, ${u.baris.length - ok.length} error</p><table class="pv-t" data-t="up-hasil"><thead><tr><th>NPK</th><th>Nama</th><th>Hasil</th></tr></thead><tbody>` +
      u.baris.map((b) => `<tr><td>${b.npk}</td><td>${esc(pegOf(data, b.npk)?.nama || "-")}</td><td>${b.ok ? `<span class="mc ok">${have.has(b.npk) ? "Diperbarui" : "Baru"}</span>` : `<span class="mc bad">${esc(b.pesan)}</span>`}</td></tr>`).join("") + "</tbody></table>";
  const foot = `<button type="button" class="nb" data-act="tutup">Batal</button>` + (S.pop.stage ? `<button type="button" class="mk-btn" data-act="up-ok" data-t="up-ok">Impor ${ok.length} baris valid</button>` : "");
  return wrapM("upload", "Upload Excel", "Baris error tidak diimpor dan bisa diperbaiki lalu di-upload ulang.", body, foot);
}

export function mppaHtml(S, cfg, data, h) {
  const j = jenisOf(cfg, S.doc), sppd = cfg.id === "sppd", m = cfg.mppa, doc = S.doc;
  if (S.pop.stage === 0) {
    const r = sppd ? rantai(S, cfg, h) : [], ket = [...new Set(r.map((x) => ketTahap(cfg, x)).filter(Boolean))];
    const body = `<dl class="pv-dl">${sppd ? `<dt>Pemohon</dt><dd>${esc(namaPemohon(cfg, data, doc))}</dd>` : ""}<dt>Dihitung</dt><dd>${h.aktif} orang</dd><dt>Ditahan</dt><dd>${h.tahan} orang${h.tahan ? " (tidak ikut, masuk antrean koreksi)" : ""}</dd><dt>Total</dt><dd>${rp(sppd ? h.bruto : h.neto)}</dd></dl>` +
      (sppd ? `<div class="pv-rantai" data-t="mppa-konfirm">${r.map((x, i) => `<span>${i + 1}. ${esc(x)}</span>`).join("<i>→</i>")}</div>${ket.map((k) => `<p class="pv-note">${esc(k)}</p>`).join("")}` : `<div data-t="mppa-konfirm"></div>`) +
      `<ol class="pv-ol">${m.langkah.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
    return wrapM("mppa", m.tombol, doc.nama, body, `<button type="button" class="nb" data-act="tutup">Batal</button><button type="button" class="mk-btn" data-act="mppa-ok" data-t="mppa-ok">${esc(m.tombol)}</button>`);
  }
  if (sppd) {
    const r = doc.meta.rantai || rantai(S, cfg, h);
    return wrapM("mppa", "SPPD diajukan", doc.nama, `<div class="pv-memo" data-t="mppa-memo"><p>Nomor <b>${esc(doc.kode)}</b> terbit setelah disetujui. SPPD ini sekaligus menjadi Travel Order.</p><ol class="pv-tl">${r.map((x, i) => `<li class="${i ? "" : "on"}"><i></i>${esc(x)}<small>${i ? "menunggu" : "notifikasi terkirim"}</small></li>`).join("")}</ol>${[...new Set(r.map((x) => ketTahap(cfg, x)).filter(Boolean))].map((k) => `<p class="pv-note">${esc(k)}</p>`).join("")}</div>`,
      '<button type="button" class="mk-btn" data-act="tutup" data-t="mppa-tutup">Selesai</button>');
  }
  const lines = j.komponen.filter((x) => h.kom[x.k]).map((x) => `<tr><td>${esc(x.l)}</td><td class="num">${rp(h.kom[x.k])}</td></tr>`).join("") +
    (j.potong || []).filter((x) => h.pot[x.k]).map((x) => `<tr class="neg"><td>Potongan: ${esc(x.l)}</td><td class="num">${rp(-h.pot[x.k])}</td></tr>`).join("");
  const body = `<div class="pv-memo" data-t="mppa-memo"><div class="pv-memo-h"><b>${esc(m.judul).toUpperCase()}</b><span>${esc(m.nomor)}</span></div><dl class="pv-dl"><dt>Tanggal</dt><dd>${tgl("2026-12-10")}</dd><dt>Perihal</dt><dd>Pembayaran ${esc(doc.nama)}</dd><dt>Dasar</dt><dd>${esc(m.dasar)}</dd></dl>` +
    `<table class="pv-t"><thead><tr><th>Item</th><th>Jumlah</th></tr></thead><tbody>${lines}<tr class="tot"><td>Dibayarkan (${h.aktif} orang)</td><td class="num">${rp(h.neto)}</td></tr></tbody></table><p class="pv-note">Pratinjau. Bentuk akhir memo ditentukan tim MPPA.</p></div>`;
  return wrapM("mppa", "MPPA dibuat", doc.nama, body, '<button type="button" class="mk-btn" data-act="tutup" data-t="mppa-tutup">Selesai</button>', true);
}
