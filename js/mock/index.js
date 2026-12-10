// Daftar mockup menurut modul (Remunerasi, SPPD, Pelatihan), halaman Mockup, dan penempatan mockup di halaman lain.
import { $, esc } from "../state.js";
import { iconSvg } from "../ui/icons.js";
import { renderAlur } from "../ui/alur.js";
import { mountSppdForm } from "./sppd-form.js";
import { mountAbsen } from "./absen.js";
import { mountSetuju } from "./setuju.js";
import { mountKlaim } from "./klaim.js";
import { mountRemun } from "./remun.js";
import { mountRapel } from "./rapel.js";
import { mountSlip } from "./slip.js";
import { mountPelatihan } from "./pelatihan.js";
import { mountPresensiKegiatan } from "./presensi-kegiatan.js";
import { mountIndukAnak } from "./induk-anak.js";

export const MODUL = [
  { k: "rem", l: "Remunerasi", ik: "wallet", a: "#3fb27a", t: "#dcf5e6", d: "Proses bulanan, rapel, dan slip pegawai." },
  { k: "sppd", l: "SPPD", ik: "plane", a: "#f0874a", t: "#ffe6d6", d: "Pengajuan, persetujuan, absen, dan klaim perjalanan dinas." },
  { k: "pel", l: "Pelatihan", ik: "cap", a: "#eaa92a", t: "#fff1cf", d: "Hak keuangan, presensi kegiatan, dan SPPD induk dan anak." },
];

export const MOCKS = [
  { k: "remun", m: "rem", t: "Proses remunerasi", ik: "wallet", d: "HC menghitung dan mengunci, Keuangan tinggal membayar.", fn: mountRemun },
  { k: "rapel", m: "rem", t: "Rapel dan peristiwa", ik: "clock", d: "Peristiwa berlaku surut menghasilkan rapel pada periode berjalan.", fn: mountRapel },
  { k: "slip", m: "rem", t: "Slip pegawai", ik: "doc", d: "Rincian komponen dan status pembayaran di ponsel pegawai.", fn: mountSlip },
  { k: "sppd-form", m: "sppd", t: "Ajukan SPPD", ik: "doc", d: "Uang saku, pagu, backdate, dan 1 hari 1 SPPD dihitung langsung.", fn: mountSppdForm },
  { k: "setuju", m: "sppd", t: "Persetujuan atasan", ik: "check", d: "Penanda backdate, lewat pagu, dan SPPD anak. Tekan Detail untuk rincian biaya.", fn: mountSetuju },
  { k: "absen", m: "sppd", t: "Absen SPPD di ponsel", ik: "pin", d: "Geo-tagging, radius, dan dua mode absen.", fn: mountAbsen },
  { k: "klaim", m: "sppd", t: "Klaim dan dokumen", ik: "coin", d: "Persekot Kerja, daftar dokumen, batas 10 hari kerja, darat tanpa bukti.", fn: mountKlaim },
  { k: "pelatihan", m: "pel", t: "Hak pelatihan", ik: "cap", d: "Santunan peserta, narasumber, dan panitia.", fn: mountPelatihan },
  { k: "presensi-kegiatan", m: "pel", t: "Presensi kegiatan", ik: "pin", d: "Satu kali QR atau absen harian, dan pengaruhnya ke uang harian.", fn: mountPresensiKegiatan },
  { k: "induk-anak", m: "pel", t: "SPPD induk dan anak", ik: "link", d: "LND menerbitkan induk, kantor cabang menerbitkan anak bila memakai anggarannya.", fn: mountIndukAnak },
];

export function renderMock(view, fixed) {
  let mod = fixed || "rem", cur = fixed ? MOCKS.find((x) => x.m === fixed).k : "remun", mode = "anim"; // anim: skenario beranimasi, coba: layar yang bisa dicoba
  const draw = () => {
    const m = MODUL.find((x) => x.k === mod), items = MOCKS.filter((x) => x.m === mod), it = MOCKS.find((x) => x.k === cur);
    const tiles = fixed ? "" : `<div class="tiles mocktabs">${MODUL.map((x, i) => `<button class="tile" data-mod="${x.k}" style="--n:${i};--a:${x.a};--t:${x.t}" aria-pressed="${x.k === mod}"><div class="ico">${iconSvg(x.ik)}</div><div class="lb">${esc(x.l)}</div><span class="ch">${esc(x.d)}</span></button>`).join("")}</div>`;
    const seg = `<div class="ctrl" style="--a:${m.a};--t:${m.t}"><button class="nb" data-mode="anim" aria-pressed="${mode === "anim"}">Skenario beranimasi</button><button class="nb" data-mode="coba" aria-pressed="${mode === "coba"}">Coba sendiri (${items.length} layar)</button></div>`;
    if (mode === "anim") {
      view.innerHTML = tiles + seg + `<div id="ah" data-ref="skenario-${mod}" data-label="Skenario beranimasi ${esc(m.l)}"></div>`;
      renderAlur($("ah"), { modul: MODUL.indexOf(m) });
      return;
    }
    view.innerHTML = tiles + seg + `<div class="ctrl" style="--a:${m.a};--t:${m.t}">${items.map((x) => `<button class="nb" data-m="${x.k}" aria-pressed="${x.k === cur}">${esc(x.t)}</button>`).join("")}</div>` +
      `<section class="clay" style="--a:${m.a};--t:${m.t}"><h2>${esc(it.t)}</h2><p>${esc(it.d)}</p><div id="mx" data-ref="layar-${it.k}" data-label="Mockup ${esc(m.l)}: ${esc(it.t)}"></div></section>`;
    const box = document.createElement("div");
    $("mx").replaceChildren(box);
    it.fn(box); // mockup yang telat selesai menulis ke kotak lama yang sudah dilepas
  };
  view.onclick = (e) => {
    const a = e.target.closest("[data-mod]"), b = e.target.closest("[data-m]"), g = e.target.closest("[data-mode]");
    if (a) { mod = a.dataset.mod; cur = MOCKS.find((x) => x.m === mod).k; draw(); }
    else if (g) { mode = g.dataset.mode; draw(); }
    else if (b) { cur = b.dataset.m; draw(); }
  };
  draw();
}

export function mountMockSlots(view) {
  view.querySelectorAll(".mock-slot").forEach((slot) => MOCKS.find((m) => m.k === slot.dataset.mock)?.fn(slot));
}
