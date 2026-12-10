// Layar daftar (CRUD): pencarian, filter, tabel, tombol tambah.
import { esc, rp, tgl, bln, rentangPendek } from "./fn.js";

export const chipOf = (cfg, key) => { const s = cfg.status[key] || [key, ""]; return `<span class="mc ${s[1]}">${esc(s[0])}</span>`; };

function cell(cfg, r, c) {
  const raw = r[c.k] ?? r.meta?.[c.k];
  switch (c.fmt) {
    case "rp": return raw ? rp(raw) : "-";
    case "n": return Number(raw || 0).toLocaleString("id-ID");
    case "tgl": return tgl(raw);
    case "bln": return bln(raw);
    case "jenis": return esc(cfg.jenis.find((j) => j.k === raw)?.l || raw);
    case "status": return chipOf(cfg, raw);
    case "meta": return esc(r.meta?.[c.k] || "-");
    case "rentang": return esc(rentangPendek(r.meta?.b, r.meta?.p));
    case "rentang2": return esc(rentangPendek(r.meta?.mulai, r.meta?.selesai));
    default: return esc(raw ?? "-");
  }
}

export const filterRows = (S) => S.rows.filter((r) =>
  (!S.filter.jenis || r.jenis === S.filter.jenis) && (!S.filter.status || r.status === S.filter.status) &&
  (!S.filter.q || `${r.kode} ${r.nama}`.toLowerCase().includes(S.filter.q.toLowerCase())));

function pills(S, cfg, key) {
  const opts = key === "jenis" ? cfg.jenis.map((j) => [j.k, j.l]) : Object.entries(cfg.status).map(([k, v]) => [k, v[0]]);
  const all = `<button type="button" data-act="fl" data-a1="${key}" data-a2="" data-t="fl:${key}:" aria-pressed="${!S.filter[key]}">Semua</button>`;
  return `<div class="pv-pills" role="group" aria-label="Filter ${key}">${all}${opts.map(([v, l]) =>
    `<button type="button" data-act="fl" data-a1="${key}" data-a2="${v}" data-t="fl:${key}:${v}" aria-pressed="${S.filter[key] === v}">${esc(l)}</button>`).join("")}</div>`;
}

export function daftarHtml(S, cfg) {
  const rows = filterRows(S);
  const head = cfg.daftarKolom.map((c) => `<th>${esc(c.l)}</th>`).join("") + "<th></th>";
  const body = rows.map((r) => `<tr tabindex="0" data-act="lihat" data-a1="${r.id}" data-t="baris:${r.id}">${cfg.daftarKolom.map((c) => `<td>${cell(cfg, r, c)}</td>`).join("")}` +
    `<td class="act">${r.status === "draf" ? `<button type="button" class="pv-x" data-act="hapus" data-a1="${r.id}" aria-label="Hapus ${esc(r.nama)}" title="Hapus draf">×</button>` : ""}</td></tr>`).join("");
  return `<div class="pv-list"><div class="pv-bar2"><input class="pv-in" type="search" data-t="cari" data-fi="q" placeholder="Cari kode atau nama" value="${esc(S.filter.q || "")}" aria-label="Cari">` +
    `<button type="button" class="mk-btn" data-act="tambah" data-t="tambah">+ ${esc(cfg.tambah)}</button></div>` +
    `<div class="pv-filters">${cfg.filter.map((k) => `<div><small>${k === "jenis" ? "Jenis" : "Status"}</small>${pills(S, cfg, k)}</div>`).join("")}</div>` +
    `<div class="pv-tw"><table class="pv-t" data-t="tabel"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cfg.daftarKolom.length + 1}" class="pv-empty">Tidak ada data yang cocok dengan filter.</td></tr>`}</tbody></table></div>` +
    `<p class="pv-cnt">${rows.length} dari ${S.rows.length} data</p></div>`;
}
