// Ponsel kedua pada Preview: notifikasi untuk atasan, Keuangan, atau partisipan, lengkap dengan aksi setuju, tolak, bayar, dan absen QR.
import { frame } from "../../mock/kit.js";
import { esc, rp, tgl, rentang } from "./fn.js";
import { hitungDoc } from "./hitung.js";

const docOf = (S, n) => S.rows.find((r) => r.id === n.ref);

function lock(S, cfg) {
  const hp = S.hp, items = hp.notifs.map((n, i) => ({ n, i })).reverse();
  const cards = items.map(({ n, i }) => `<button type="button" class="pvh-n${n.done ? " done" : ""}" data-act="hp-buka" data-a1="${i}" data-t="hp-notif:${i}"><small>${esc(n.who)} · ${esc(n.waktu)}</small><b>${esc(n.judul)}</b><span>${esc(n.isi)}</span>${n.done ? `<em>${esc(n.hasil)}</em>` : ""}</button>`).join("");
  const absen = cfg.hp?.absen && S.doc && S.screen === "editor"
    ? `<div class="pvh-qr" data-t="hp-qr"><div class="qr"><i></i><i></i><i></i></div><b>Presensi kegiatan</b><span>${esc(S.doc.nama)}</span><button type="button" class="mk-btn" data-act="hp-absen" data-t="hp-absen">Scan QR presensi</button></div>` : "";
  return `<div class="pvh-top"><span>09.41</span><b>${esc(cfg.hp?.judul || "Ponsel")}</b></div>${absen}${cards || '<p class="pvh-kosong">Belum ada notifikasi. Notifikasi muncul saat proses di web berjalan.</p>'}`;
}

function setuju(S, cfg, data, n) {
  const doc = docOf(S, n), h = hitungDoc(cfg, data, doc), r = doc.meta.rantai || [], pos = doc.meta.langkah || 0;
  const flags = [...new Set(h.rows.flatMap((x) => x.flags.filter((f) => f.tone !== "info").map((f) => `${f.tone}|${f.l}`)))];
  if (S.hp.tolak) {
    return `<h4>Alasan penolakan</h4><div class="pvh-al">${cfg.hp.alasan.map((a, i) => `<button type="button" data-act="hp-alasan" data-a1="${i}" data-t="hp-alasan:${i}" aria-pressed="${S.hp.alasan === i}">${esc(a)}</button>`).join("")}</div>` +
      `<button type="button" class="mk-btn" data-act="hp-tolak-ok" data-t="hp-tolak-ok" ${S.hp.alasan == null ? "disabled" : ""}>Kirim penolakan</button><button type="button" class="nb" data-act="hp-kembali">Batal</button>`;
  }
  const aksi = n.done ? `<p class="mc ok">${esc(n.hasil)}</p>` :
    `<div class="pvh-btn"><button type="button" class="mk-btn" data-act="hp-setuju" data-t="hp-setuju">Setujui</button><button type="button" class="nb" data-act="hp-tolak" data-t="hp-tolak">Tolak</button></div>`;
  return `<h4>${esc(doc.nama)}</h4><dl class="pv-dl" data-t="hp-detail"><dt>Nomor</dt><dd>${esc(doc.kode)}</dd><dt>Tujuan</dt><dd>${esc(doc.meta.tujuan)}</dd><dt>Tanggal</dt><dd>${esc(rentang(doc.meta.b, doc.meta.p))}</dd>` +
    `<dt>Peserta</dt><dd>${h.rows.map((x) => esc(x.p.nama)).join(", ")}</dd><dt>Estimasi</dt><dd>${rp(h.bruto)}</dd></dl>` +
    `${flags.length ? `<div class="pv-chips2">${flags.map((f) => `<span class="mc ${f.split("|")[0]}">${esc(f.split("|")[1])}</span>`).join("")}</div>` : ""}` +
    `<div class="pvh-rantai">${r.map((x, i) => `<span class="${i < pos ? "ok" : i === pos ? "on" : ""}">${esc(x)}</span>`).join("")}</div>${aksi}`;
}

function bayar(S, cfg, data, n) {
  const doc = docOf(S, n), h = hitungDoc(cfg, data, doc);
  return `<h4>${esc(cfg.mppa.judul)}</h4><dl class="pv-dl" data-t="hp-detail"><dt>Nomor</dt><dd>${esc(cfg.mppa.nomor)}</dd><dt>Sumber</dt><dd>${esc(doc.nama)}</dd><dt>Dibayarkan</dt><dd>${rp(h.neto)}</dd><dt>Orang</dt><dd>${h.aktif}</dd></dl>` +
    (n.done ? `<p class="mc ok">${esc(n.hasil)}</p>` : `<p class="pv-note">Hasil sudah dikunci HC. Keuangan tidak menghitung ulang.</p><button type="button" class="mk-btn" data-act="hp-bayar" data-t="hp-bayar">Ambil MPPA dan bayar</button>`);
}

export function hpHtml(S, cfg, data) {
  const hp = S.hp, n = hp.notifs[hp.cur];
  let body = lock(S, cfg);
  if (hp.view === "detail" && n) body = `<button type="button" class="pvh-back" data-act="hp-kembali" data-t="hp-kembali">‹ Notifikasi</button>${n.jenis === "setuju" ? setuju(S, cfg, data, n) : bayar(S, cfg, data, n)}`;
  return frame("phone", "", `<div class="pvh" data-t="hp">${body}</div>`);
}
