// Diagram use case: <figure class="usecase" data-kiri=".." data-kanan=".."> dengan ul.uc-kiri dan ul.uc-kanan
// digambar menjadi SVG di tempat: aktor stick figure, oval fungsi bertumpuk, dan garis aktor ke tiap oval.
// Lebar SVG mengikuti lebar figure supaya teks tetap 13 px; di layar sempit dua aktor ditumpuk atas-bawah.
import { esc } from "../state.js";

const CW = 7.1, LH = 17, PAD = 14, AKT = 92, GAP = 12, JARAK = 34, LEBAR_DUA = 680;

/** Bungkus teks menjadi baris dengan perkiraan lebar huruf, tanpa mengukur DOM (jalan juga di jsdom). */
export function bungkus(s, maks) {
  const n = Math.max(8, Math.floor(maks / CW)), out = [];
  let kini = "";
  for (const k of String(s).split(/\s+/).filter(Boolean)) {
    const uji = kini ? `${kini} ${k}` : k;
    if (uji.length > n && kini) { out.push(kini); kini = k; } else kini = uji;
  }
  if (kini) out.push(kini);
  return out;
}

/** Data use case dari markup fragmen. */
export function bacaUseCase(fig) {
  const li = (sel) => [...fig.querySelectorAll(`${sel} > li`)].map((x) => x.textContent.trim()).filter(Boolean);
  return { kiri: fig.dataset.kiri || "Pengguna", kanan: fig.dataset.kanan || "", fk: li("ul.uc-kiri"), fn: li("ul.uc-kanan"), sistem: fig.dataset.sistem || "SMILE-HC Modul Payment" };
}

function kolom(items, x, w, y0) {
  let y = y0;
  const ov = items.map((t) => {
    const lines = bungkus(t, w - 46), ry = (lines.length * LH + 20) / 2;
    const o = { cx: x + w / 2, cy: y + ry, rx: w / 2, ry, lines };
    y += ry * 2 + GAP;
    return o;
  });
  return { ov, h: Math.max(0, y - y0 - GAP) };
}

/** Susun blok (aktor + kolom oval) menurut lebar W. */
function susun(d, W) {
  const dua = d.kanan && d.fn.length;
  const isi = W - 2 * PAD - 28;
  if (dua && W >= LEBAR_DUA) {
    const colW = Math.min(340, (isi - 2 * AKT - 2 * JARAK - 16) / 2);
    const tengah = 2 * colW + 16, x0 = (W - tengah) / 2;
    return [{ akt: d.kiri, items: d.fk, sisi: "L", ax: x0 - JARAK - AKT / 2, cx: x0, cw: colW, y0: 0 },
      { akt: d.kanan, items: d.fn, sisi: "R", ax: x0 + tengah + JARAK + AKT / 2, cx: x0 + colW + 16, cw: colW, y0: 0, sejajar: true }];
  }
  const colW = Math.min(420, isi - AKT - JARAK), x0 = PAD + 14 + AKT + JARAK;
  const b = [{ akt: d.kiri, items: d.fk, sisi: "L", ax: PAD + 14 + AKT / 2, cx: x0, cw: colW }];
  if (dua) b.push({ akt: d.kanan, items: d.fn, sisi: "L", ax: PAD + 14 + AKT / 2, cx: x0, cw: colW });
  return b;
}

function aktor(x, cy, nama, kelas) {
  const lab = bungkus(nama, AKT + 8).map((l, i) => `<text class="uc-an" x="${x}" y="${cy + 50 + i * 16}">${esc(l)}</text>`).join("");
  return `<g class="uc-akt ${kelas}"><circle cx="${x}" cy="${cy - 36}" r="12"/>` +
    `<path d="M${x} ${cy - 24}V${cy + 6}M${x - 18} ${cy - 13}H${x + 18}M${x} ${cy + 6}L${x - 14} ${cy + 30}M${x} ${cy + 6}L${x + 14} ${cy + 30}"/>${lab}</g>`;
}

/** SVG use case untuk lebar W piksel. Mengembalikan { svg, w, h }. */
export function gambarUseCase(d, W = 880) {
  W = Math.max(300, Math.min(980, Math.round(W)));
  const blok = susun(d, W), TOP = PAD + 30;
  let y = TOP, tinggi = 0;
  for (const b of blok) {
    if (!b.sejajar) b.y0 = y;
    else b.y0 = blok[0].y0;
    b.k = kolom(b.items, b.cx, b.cw, b.y0);
    b.h = Math.max(b.k.h, 90 + 24 * bungkus(b.akt, AKT + 8).length); // ruang untuk aktor dan namanya
    if (!b.sejajar) y = b.y0 + b.h + 26;
    tinggi = Math.max(tinggi, b.y0 + b.h);
  }
  const bx0 = Math.min(...blok.map((b) => b.cx)) - 14, bx1 = Math.max(...blok.map((b) => b.cx + b.cw)) + 14;
  let garis = "", oval = "", akt = "";
  for (const b of blok) {
    const acy = b.y0 + b.h / 2 - 10, kls = b.sisi === "R" || blok.indexOf(b) === 1 ? "kanan" : "kiri";
    const hx = b.ax + (b.sisi === "L" ? 20 : -20);
    akt += aktor(b.ax, acy, b.akt, kls);
    for (const o of b.k.ov) {
      const ex = b.sisi === "L" ? o.cx - o.rx : o.cx + o.rx;
      garis += `<path class="uc-ln ${kls}" d="M${hx} ${acy - 8}L${ex} ${o.cy}"/>`;
      const ty = o.cy - ((o.lines.length - 1) * LH) / 2;
      oval += `<g class="uc-ov ${kls}"><ellipse cx="${o.cx}" cy="${o.cy}" rx="${o.rx}" ry="${o.ry}"/>` +
        o.lines.map((l, i) => `<text x="${o.cx}" y="${ty + i * LH}">${esc(l)}</text>`).join("") + "</g>";
    }
  }
  const H = Math.ceil(tinggi + PAD + 14);
  const batas = `<rect class="uc-sys" x="${bx0}" y="${PAD}" width="${bx1 - bx0}" height="${H - 2 * PAD}" rx="18"/>` +
    `<text class="uc-st" x="${bx0 + 14}" y="${PAD + 20}">${esc(d.sistem)}</text>`;
  const svg = `<svg class="uc-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${batas}${garis}${oval}${akt}</svg>`;
  return { svg, w: W, h: H };
}

const lebarFig = (fig) => fig.clientWidth || fig.parentElement?.clientWidth || 880;

function gambar(fig) {
  const W = lebarFig(fig);
  if (fig._ucW && Math.abs(fig._ucW - W) < 24) return;
  fig._ucW = W;
  const r = gambarUseCase(fig._uc, W - 8);
  let box = fig.querySelector(":scope > .uc-box");
  if (!box) {
    box = fig.ownerDocument.createElement("div");
    box.className = "uc-box";
    fig.insertBefore(box, fig.querySelector(":scope > figcaption"));
  }
  box.innerHTML = r.svg;
}

let ro = null;

/** Gambar semua figure.usecase di view. Daftar asli tetap ada (tersembunyi secara visual) untuk pembaca layar, pencarian, dan komentar. */
export function renderUseCases(view) {
  const figs = [...view.querySelectorAll("figure.usecase")];
  ro?.disconnect();
  if (!figs.length) return 0;
  if (typeof ResizeObserver === "function") ro = new ResizeObserver((es) => es.forEach((e) => gambar(e.target)));
  for (const fig of figs) {
    try {
      fig._uc = bacaUseCase(fig);
      if (!fig._uc.fk.length) continue;
      fig.querySelectorAll(":scope > ul").forEach((u) => u.classList.add("uc-sr"));
      fig._ucW = 0;
      gambar(fig);
      ro?.observe(fig);
    } catch (e) {
      console.warn("Use case gagal digambar", e);
      fig.querySelectorAll(":scope > ul").forEach((u) => u.classList.remove("uc-sr"));
    }
  }
  return figs.length;
}
