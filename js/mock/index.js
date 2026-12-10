// Daftar mockup, halaman Mockup, dan penempatan mockup di dalam halaman lain.
import { $, esc } from "../state.js";
import { iconSvg } from "../ui/icons.js";
import { mountSppdForm } from "./sppd-form.js";
import { mountAbsen } from "./absen.js";
import { mountSetuju } from "./setuju.js";
import { mountKlaim } from "./klaim.js";
import { mountRemun } from "./remun.js";
import { mountPelatihan } from "./pelatihan.js";

export const MOCKS = [
  { k: "sppd-form", t: "Ajukan SPPD", ik: "doc", d: "Uang saku, pagu, backdate, dan 1 hari 1 SPPD dihitung langsung.", fn: mountSppdForm },
  { k: "setuju", t: "Persetujuan atasan", ik: "check", d: "Penanda backdate, lewat pagu, dan SPPD anak. Pilih peran untuk melihat bedanya.", fn: mountSetuju },
  { k: "absen", t: "Absen SPPD di ponsel", ik: "pin", d: "Geo-tagging, radius, dan dua mode absen.", fn: mountAbsen },
  { k: "klaim", t: "Klaim dan dokumen", ik: "coin", d: "Persekot Kerja, daftar dokumen, batas 10 hari kerja, darat tanpa bukti.", fn: mountKlaim },
  { k: "remun", t: "Proses remunerasi", ik: "wallet", d: "HC menghitung dan mengunci, Keuangan tinggal membayar.", fn: mountRemun },
  { k: "pelatihan", t: "Hak pelatihan", ik: "cap", d: "Santunan peserta, narasumber, dan panitia.", fn: mountPelatihan },
];

export function renderMock(view) {
  view.innerHTML = `<div class="tiles mocktabs">${MOCKS.map((m, i) => `<button class="tile" data-m="${m.k}" style="--n:${i}" aria-pressed="${i === 0}"><div class="ico">${iconSvg(m.ik)}</div><div class="lb">${esc(m.t)}</div></button>`).join("")}</div>` +
    '<section class="clay"><h2 id="mt"></h2><p id="md"></p><div id="mx"></div></section>';
  const show = (k) => {
    const m = MOCKS.find((x) => x.k === k);
    view.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === k)));
    $("mx").dataset.ref = "layar-" + k;
    $("mx").dataset.label = "Mockup " + m.t;
    $("mt").textContent = m.t;
    $("md").textContent = m.d;
    const box = document.createElement("div");
    $("mx").replaceChildren(box);
    m.fn(box); // mockup yang telat selesai menulis ke kotak lama yang sudah dilepas
  };
  view.onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) show(b.dataset.m); };
  show(MOCKS[0].k);
}

export function mountMockSlots(view) {
  view.querySelectorAll(".mock-slot").forEach((slot) => MOCKS.find((m) => m.k === slot.dataset.mock)?.fn(slot));
}
