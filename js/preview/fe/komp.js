// Komponen biaya dan pemetaannya ke mata anggaran, lengkap dengan saldo sebelum dan sesudah SPPD ini.
import { esc, rp } from "./fn.js";

/** Field pilihan roda untuk tiap baris komponen (kuncinya "ang:<indeks>"). */
export function kompFields(cfg, m) {
  const opsi = [["", "Ikut default"], ...cfg.anggaran.map((a) => [a.k, a.n])];
  return (m.komp || []).map((_, i) => ({ k: `ang:${i}`, l: "Mata anggaran", t: "pilih", opsi }));
}

const efek = (k, m) => k.ang || m.anggaran;

/** Rekap saldo per mata anggaran yang dipakai: [{a, estimasi, sisa}]. */
export function saldo(cfg, m, h) {
  const tot = {};
  for (const k of m.komp || []) {
    const jml = k.custom ? +k.jumlah || 0 : h ? h.kom[k.k] || 0 : 0;
    tot[efek(k, m)] = (tot[efek(k, m)] || 0) + jml;
  }
  tot[m.anggaran] ||= 0;
  return Object.entries(tot).map(([key, est]) => {
    const a = cfg.anggaran.find((x) => x.k === key);
    return { a, est, sisa: a.sisa - est };
  });
}

export function kompHtml(cfg, m, h) {
  const list = m.komp || [];
  const baris = list.map((k, i) => `<tr><td>${esc(k.l)}${k.custom ? `<button type="button" class="pv-x" data-act="komp-" data-a1="${i}" aria-label="Hapus ${esc(k.l)}">×</button>` : ""}</td>` +
    `<td><div data-wp="ang:${i}" data-t="komp-ang:${i}"></div></td>` +
    `<td class="num">${k.custom ? rp(k.jumlah) : h ? rp(h.kom[k.k] || 0) : '<span class="mut">dari peserta</span>'}</td></tr>`).join("");
  const kartu = saldo(cfg, m, h).map(({ a, est, sisa }) => {
    const pakai = Math.min(100, Math.round(((a.terpakai + est) / a.pagu) * 100));
    return `<div class="pv-saldo${sisa < 0 ? " neg" : ""}" data-t="saldo:${a.k}"><b>${esc(a.n)}</b><div class="pv-bar"><i style="width:${pakai}%"></i></div>` +
      `<dl class="pv-dl"><dt>Pagu</dt><dd>${rp(a.pagu)}</dd><dt>Terpakai</dt><dd>${rp(a.terpakai)}</dd><dt>SPPD ini</dt><dd>${est ? rp(est) : "-"}</dd><dt>Sisa saldo</dt><dd>${rp(sisa)}</dd></dl>` +
      `${sisa < 0 ? '<span class="mc bad">Saldo tidak cukup</span>' : ""}</div>`;
  }).join("");
  return `<div class="pv-komp" data-t="komp"><table class="pv-t"><thead><tr><th>Komponen biaya</th><th>Dibebankan ke</th><th>Estimasi</th></tr></thead><tbody>${baris}</tbody></table>` +
    `<div class="pv-komp-add"><input class="pv-in sm" data-fi="kn" data-t="kn" placeholder="Nama komponen lain" aria-label="Nama komponen"><input class="pv-in sm" data-fi="kj" data-num="1" data-t="kj" placeholder="Estimasi (Rp)" inputmode="numeric" aria-label="Estimasi komponen">` +
    `<button type="button" class="pv-add" data-act="komp+" data-t="komp+">+ Tambah komponen</button></div><div class="pv-saldo-g">${kartu}</div></div>`;
}
