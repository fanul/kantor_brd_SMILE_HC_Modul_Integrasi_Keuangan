// Tampilan wizard keputusan audit: pengantar, satu temuan per langkah, dan ringkasan.
import { esc } from "../state.js";

export const KEL = { A: "Preview perlu diperbaiki", B: "BRD tidak selaras", C: "Belum diperagakan", D: "Cek dokumen asli", E: "Konfirmasi narasi" };
const TING = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" };
export const TUNGGU = ["tunda", "owner", "anda"];
export const BIARKAN = ["biarkan", "luar", "contoh", "label", "public", "blok", "info", "asumsi", "q36", "tanpa-kanwil", "benar"];

export const opsiOf = (it, k) => it.opsi.find((o) => o.k === k);
export function golongan(it, d) {
  const x = d[it.id];
  if (!x?.o) return "belum";
  return TUNGGU.includes(x.o) ? "tunggu" : BIARKAN.includes(x.o) ? "biarkan" : "kerja";
}

const chips = (name, opts, cur) => `<div class="au-chips" role="group" aria-label="${name}">${opts.map(([v, l]) => `<button type="button" data-f="${name}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join("")}</div>`;

export function introHtml(S) {
  const n = S.items.length, done = S.items.filter((i) => S.dec[i.id]?.o).length;
  return `<section class="clay au-intro" data-ref="audit-pengantar" data-label="Pengantar keputusan audit"><h2>Putuskan temuan audit</h2>` +
    `<p>${n} butir dari audit BRD terhadap Perdir, catatan pemilik, dan Preview, ditambah konfirmasi hasil penyelarasan narasi dengan template. <b>Tidak ada yang diubah sebelum Anda memutuskan.</b> Pilih satu tindakan untuk tiap temuan, tulis catatan bila perlu, lalu salin ringkasannya.</p>` +
    `<p class="au-prog"><b>${done}</b> dari ${n} sudah diputuskan. Pilihan tersimpan di perangkat ini.</p>` +
    `<div class="au-fil"><div><small>Kelompok</small>${chips("kel", [["semua", "Semua"], ...Object.entries(KEL)], S.filter.kel)}</div>` +
    `<div><small>Tingkat</small>${chips("ting", [["semua", "Semua"], ...Object.entries(TING)], S.filter.ting)}</div>` +
    `<div><small>Tampilkan</small>${chips("belum", [["tidak", "Semua"], ["ya", "Hanya yang belum diputuskan"]], S.filter.belum)}</div></div>` +
    `<p class="au-cnt">${S.list.length} temuan sesuai filter.</p><div class="au-act"><button type="button" class="mk-btn" data-a="mulai" ${S.list.length ? "" : "disabled"}>${done ? "Lanjutkan" : "Mulai memutuskan"}</button>` +
    `<button type="button" class="nb" data-a="ringkas">Lihat ringkasan</button></div></section>`;
}

export function stepHtml(S) {
  const it = S.list[S.i], x = S.dec[it.id] || {}, n = S.list.length;
  const dots = S.list.map((t, k) => `<button type="button" class="au-dot ${golongan(t, S.dec)}${k === S.i ? " on" : ""}" data-a="ke" data-k="${k}" aria-label="Temuan ${t.id}" title="${t.id} ${esc(t.judul)}"></button>`).join("");
  const opts = it.opsi.map((o, k) => `<button type="button" class="au-o" data-o="${o.k}" aria-pressed="${x.o === o.k}"><kbd>${k + 1}</kbd><span><b>${esc(o.l)}</b>${o.rek ? '<em>Disarankan</em>' : ""}<small>${esc(o.d)}</small></span></button>`).join("");
  return `<div class="au-top"><div class="au-bar"><i style="width:${((S.i + 1) / n) * 100}%"></i></div><span>Temuan ${S.i + 1} dari ${n}</span><div class="au-dots">${dots}</div></div>` +
    `<article class="clay au-card" data-ref="audit-${it.id}" data-label="Temuan ${it.id}: ${esc(it.judul)}"><div class="au-badges"><span class="au-b k${it.kel}">${it.id} · ${esc(KEL[it.kel])}</span><span class="au-b">${esc(it.modul)}</span>` +
    `<span class="au-b t-${it.ting}">${TING[it.ting]}</span>${it.ver ? '<span class="au-b ok">Sudah dicek ke sumber</span>' : '<span class="au-b">Dari laporan auditor</span>'}</div>` +
    `<h2>${esc(it.judul)}</h2><p class="au-t">${esc(it.temuan)}</p><details><summary>Bukti (${it.bukti.length})</summary><ul>${it.bukti.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></details>` +
    `<p class="au-s"><b>Saran:</b> ${esc(it.saran)}</p><h3>Keputusan Anda</h3><div class="au-opts" role="radiogroup" aria-label="Keputusan">${opts}</div>` +
    `<label class="au-c">Catatan Anda (opsional)<textarea rows="2" data-c placeholder="Alasan, syarat, atau pilihan lain">${esc(x.c || "")}</textarea></label>` +
    `<div class="au-nav"><button type="button" class="nb" data-a="prev" ${S.i ? "" : "disabled"}>Sebelumnya</button><button type="button" class="nb" data-a="skip">Lewati</button>` +
    `<button type="button" class="mk-btn" data-a="next">${S.i === n - 1 ? "Lihat ringkasan" : "Berikutnya"}</button><button type="button" class="nb" data-a="intro">Pengantar</button></div></article>`;
}

export function ringkasanTeks(S) {
  const g = { kerja: [], tunggu: [], biarkan: [], belum: [] };
  for (const it of S.items) g[golongan(it, S.dec)].push(it);
  const baris = (it) => { const x = S.dec[it.id], o = x?.o && opsiOf(it, x.o); return `- ${it.id} ${it.judul}${o ? ` → ${o.l}` : ""}${x?.c ? `. Catatan: ${x.c}` : ""}`; };
  const sek = (j, l) => (g[j].length ? `\n## ${l} (${g[j].length})\n${g[j].map(baris).join("\n")}\n` : "");
  return `Keputusan audit SMILE-HC Modul Payment, ${new Date().toLocaleDateString("id-ID")}\n` + sek("kerja", "Dikerjakan") + sek("tunggu", "Menunggu pemilik atau Anda") + sek("biarkan", "Dibiarkan atau di luar cakupan") + sek("belum", "Belum diputuskan");
}

export function ringkasHtml(S) {
  const g = { kerja: 0, tunggu: 0, biarkan: 0, belum: 0 };
  S.items.forEach((it) => { g[golongan(it, S.dec)]++; });
  const rows = S.items.map((it) => { const x = S.dec[it.id], o = x?.o && opsiOf(it, x.o); return `<tr class="${golongan(it, S.dec)}"><td>${it.id}</td><td>${esc(it.judul)}</td><td>${o ? esc(o.l) : '<span class="mut">Belum</span>'}${x?.c ? `<br><small>${esc(x.c)}</small>` : ""}</td></tr>`; }).join("");
  return `<section class="clay au-sum" data-ref="audit-ringkasan" data-label="Ringkasan keputusan audit"><h2>Ringkasan keputusan</h2><div class="au-stat"><span class="au-b ok">${g.kerja} dikerjakan</span><span class="au-b">${g.tunggu} menunggu</span><span class="au-b">${g.biarkan} dibiarkan</span><span class="au-b t-tinggi">${g.belum} belum diputuskan</span></div>` +
    `<p>Salin teks di bawah ke chat, lalu saya kerjakan sesuai keputusan. Atau download sebagai JSON.</p><textarea class="au-out" readonly rows="10" aria-label="Ringkasan keputusan">${esc(ringkasanTeks(S))}</textarea>` +
    `<div class="au-act"><button type="button" class="mk-btn" data-a="salin">Salin ringkasan</button><button type="button" class="nb" data-a="unduh">Download JSON</button><button type="button" class="nb" data-a="intro">Kembali ke temuan</button><button type="button" class="nb" data-a="reset">Mulai ulang</button></div>` +
    `<div class="pv-tw"><table class="pv-t au-t2"><thead><tr><th>ID</th><th>Temuan</th><th>Keputusan</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
