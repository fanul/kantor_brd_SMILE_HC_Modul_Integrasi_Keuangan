// Rujukan kebutuhan di teks halaman modul, mis. "(SPD-14)", dijadikan tombol kecil yang membuka detail kebutuhan.
// Sebutan pertama tiap ID diberi id elemen, jadi alamat lama seperti #/sppd/SPD-14 tetap mendarat di tempatnya.
import { state } from "../state.js";
import { detailKebutuhan } from "./req.js";

const POLA = /\b(?:REM|SPD|PEL|NFR|ARS|INT)-\d{2,3}\b/g;
const LEWATI = "a,button,pre,code,script,style,textarea,svg,.rq,.pq,.wp,.bagan,.uc-box,.mock-slot,.mk";

function teksDenganId(root) {
  const out = [], stack = [root];
  while (stack.length) {
    const n = stack.pop();
    if (n.nodeType === 3) { POLA.lastIndex = 0; if (POLA.test(n.data)) out.push(n); continue; }
    if (n.nodeType !== 1 || (n !== root && n.matches(LEWATI))) continue;
    for (let c = n.lastChild; c; c = c.previousSibling) stack.push(c);
  }
  return out;
}

/** Ubah sebutan ID kebutuhan yang dikenal menjadi button.rid. Mengembalikan jumlah rujukan. */
export function renderRujukan(view) {
  const ada = new Set(state.kebutuhan.map((r) => r.id));
  const doc = view.ownerDocument;
  let n = 0;
  for (const t of teksDenganId(view)) {
    const frag = doc.createDocumentFragment();
    let last = 0;
    POLA.lastIndex = 0;
    for (const m of t.data.matchAll(POLA)) {
      if (!ada.has(m[0])) continue;
      frag.append(t.data.slice(last, m.index));
      const b = doc.createElement("button");
      b.type = "button"; b.className = "rid"; b.dataset.rid = m[0]; b.textContent = m[0];
      b.title = "Lihat detail kebutuhan " + m[0];
      if (!doc.getElementById(m[0])) b.id = m[0];
      frag.append(b);
      last = m.index + m[0].length;
      n++;
    }
    if (!last) continue;
    frag.append(t.data.slice(last));
    t.replaceWith(frag);
  }
  return n;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button.rid");
  if (b) detailKebutuhan(b.dataset.rid);
});
