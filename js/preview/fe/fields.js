// Isian formulir (teks, tanggal, angka, pilihan roda, saklar, rute) yang dipakai wizard dan pop-up rincian.
import { ev } from "../ekspresi.js";
import { wheelPick } from "../../ui/wheelpick.js";
import { esc, opsi, rp } from "./fn.js";
import { kompHtml } from "./komp.js";

const MODA = [["udara", "Udara"], ["kereta", "Kereta api"], ["bus", "Bus"], ["laut", "Laut"]];

function legs(f, val, cfg) {
  const list = Array.isArray(val) ? val : [];
  return `<div class="pv-legs" data-t="f:${f.k}">` + list.map((g, i) => `<div class="pv-leg"><span class="pv-n">${i + 1}</span>` +
    `<div class="pv-pills">${MODA.map(([v, l]) => `<button type="button" data-act="leg" data-a1="${i}" data-a2="${v}" aria-pressed="${g.moda === v}" data-t="leg:${i}:${v}">${l}</button>`).join("")}</div>` +
    `<input class="pv-in sm" data-li="${i}" data-lk="asal" value="${esc(g.asal)}" aria-label="Asal rute ${i + 1}"><span class="pv-arr">→</span>` +
    `<input class="pv-in sm" data-li="${i}" data-lk="tujuan" value="${esc(g.tujuan)}" aria-label="Tujuan rute ${i + 1}">` +
    `${list.length > 1 ? `<button type="button" class="pv-x" data-act="leg-" data-a1="${i}" aria-label="Hapus rute ${i + 1}">×</button>` : ""}` +
    `<button type="button" class="pv-add sm" data-act="sarana" data-a1="${i}" data-t="sarana:${i}">${g.sarana ? "Ganti sarana" : "Pilih sarana"}</button>` +
    `${g.sarana ? `<span class="mc info" data-t="sarana-info:${i}">${esc(g.sarana)} · berangkat ${esc(g.jam)} · ${rp(g.tarif)}</span>` : ""}</div>`).join("") +
    `<button type="button" class="pv-add" data-act="leg+" data-t="leg+">+ Tambah rute</button></div>`;
}

function one(f, val, cfg, ctx) {
  const id = `fi-${f.k}`;
  let body;
  const lim = (n) => (f[n] ? ` ${n}="${esc(ev(f[n], ctx))}"` : "");
  if (f.t === "teks") body = `<input class="pv-in" id="${id}" data-t="f:${f.k}" data-fi="${f.k}" value="${esc(val)}" autocomplete="off">`;
  else if (f.t === "komp") body = kompHtml(cfg, ctx.m, ctx.h);
  else if (f.t === "tanggal") body = `<input class="pv-in" type="date" id="${id}" data-t="f:${f.k}" data-fi="${f.k}" value="${esc(val)}"${lim("min")}${lim("max")}>`;
  else if (f.t === "angka") body = `<input class="pv-in" id="${id}" inputmode="numeric" data-t="f:${f.k}" data-fi="${f.k}" data-num="1" value="${esc(val ?? 0)}">`;
  else if (f.t === "auto") body = `<div class="pv-auto" data-t="f:${f.k}">${esc(val)}</div>`;
  else if (f.t === "saklar") body = `<button type="button" class="pv-sw" data-act="toggle" data-a1="${f.k}" data-t="f:${f.k}" aria-pressed="${!!val}" role="switch" aria-checked="${!!val}"><i></i><span>${!!val ? "Ya" : "Tidak"}</span></button>`;
  else if (f.t === "pilih") body = `<div data-t="f:${f.k}" data-wp="${f.k}"></div>`;
  else if (f.t === "rute") body = legs(f, val, cfg);
  else body = "";
  return `<div class="pv-f${f.t === "rute" || f.t === "komp" ? " wide" : ""}"><label for="${id}">${esc(f.l)}${f.req ? ' <b class="pv-req">wajib</b>' : ""}</label>${body}${f.bantu ? `<small>${esc(f.bantu)}</small>` : ""}</div>`;
}

/** Field yang tampil (jika benar) beserta nilainya. */
export const visible = (fields, ctx) => fields.filter((f) => !f.jika || ev(f.jika, ctx));
export const fieldsHtml = (fields, get, ctx, cfg) => visible(fields, ctx).map((f) => one(f, get(f.k), cfg, ctx)).join("");

export function mountPicks(root, fields, cfg, get, set) {
  root.querySelectorAll("[data-wp]").forEach((el) => {
    const f = fields.find((x) => x.k === el.dataset.wp);
    if (!f) return;
    wheelPick(el, { label: f.l, variant: "inline", options: () => opsi(cfg, f.opsi).map(([value, label]) => ({ value, label })),
      get: () => get(f.k), set: (v) => set(f.k, v) }).render();
  });
}
