// Membangun isi layar (web atau ponsel) dari daftar elemen JSON. Elemen berflag h mulai tersembunyi.
import { esc } from "../state.js";

const hid = (e) => (e.h ? " h" : "");
const id = (e, s = "") => (e.id ? ` data-id="${esc(e.id)}${s}"` : "");
const chip = (t, tone = "") => `<span class="mc ${tone}">${esc(t)}</span>`;

const kv = (id, rows) => rows.map((r, i) => `<div class="kv${r[2] ? " h" : ""}" data-id="${esc(id)}.${i}"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join("");

const B = {
  h: (e) => `<h4 class="ly-h${hid(e)}"${id(e)}>${esc(e.t)}</h4>`,
  f: (e) => `<div class="ly-f${hid(e)}"${id(e)}><label>${esc(e.l)}</label><div class="in"><span class="v">${esc(e.v || "")}</span><i class="caret"></i></div></div>`,
  pil: (e) => `<div class="ly-pil${hid(e)}"${id(e)}><label>${esc(e.l)}</label><div class="opts">` +
    e.o.map((o, i) => `<b data-id="${esc(e.id)}.${i}" class="${i === (e.s ?? -1) ? "on" : ""}">${esc(o)}</b>`).join("") + "</div></div>",
  row: (e) => `<div class="ly-row">${e.c.map(build).join("")}</div>`,
  list: (e) => `<ul class="ly-list${hid(e)}"${id(e)}>` + e.i.map((x, i) => `<li data-id="${esc(e.id)}.${i}" class="${x.h ? "h" : ""}">` +
    `<span class="t">${esc(x.t)}<small>${esc(x.s || "")}</small></span>${x.tag ? chip(x.tag, x.tone) : ""}</li>`).join("") + "</ul>",
  kartu: (e) => `<div class="ly-card ${e.tone || ""}${hid(e)}"${id(e)}>${e.t ? `<b>${esc(e.t)}</b>` : ""}${e.b ? `<p>${esc(e.b)}</p>` : ""}` +
    (e.rows ? `<div class="ly-tab">${kv(e.id, e.rows)}</div>` : "") + "</div>",
  tab: (e) => `<div class="ly-tab${hid(e)}"${id(e)}>${kv(e.id, e.rows)}</div>`,
  num: (e) => `<div class="ly-num${hid(e)}"${id(e)}><small>${esc(e.l)}</small><strong class="v">${esc(e.v)}</strong></div>`,
  chip: (e) => `<span class="ly-chip${hid(e)}"${id(e)}>${chip(e.t, e.tone)}</span>`,
  btn: (e) => `<button type="button" class="mk-btn ly-btn${e.g ? " ghost" : ""}${hid(e)}"${id(e)}>${esc(e.t)}</button>`,
  steps: (e) => `<ol class="ly-steps${hid(e)}"${id(e)}>` + e.i.map((x, k) => `<li data-id="${esc(e.id)}.${k}" class="${k <= (e.s ?? -1) ? "on" : ""}"><i></i>${esc(x)}</li>`).join("") + "</ol>",
  bar: (e) => `<div class="ly-bar${hid(e)}"${id(e)}><small>${esc(e.l || "")}</small><div class="trk"><i style="width:${e.v || 0}%"></i></div></div>`,
  peta: (e) => `<div class="ly-map${hid(e)}"${id(e)}><i class="zone"></i><i class="pin"></i><span class="lb">${esc(e.t || "")}</span></div>`,
  cek: (e) => `<div class="ly-cek${hid(e)}"${id(e)}><i></i><span>${esc(e.l)}<small>${esc(e.s || "")}</small></span>${e.tag ? chip(e.tag, e.tone) : ""}</div>`,
  note: (e) => `<p class="ly-note${hid(e)}"${id(e)}>${esc(e.t)}</p>`,
  stamp: (e) => `<div class="ly-stamp${hid(e)}"${id(e)}>${esc(e.t)}</div>`,
  qr: (e) => `<div class="ly-qr${hid(e)}"${id(e)}><i></i><span>${esc(e.t || "")}</span></div>`,
};

function build(e) {
  const f = B[e.k];
  if (!f) throw new Error("elemen layar tidak dikenal: " + e.k);
  return f(e);
}

export const buildScreen = (ui) => ui.map(build).join("");
