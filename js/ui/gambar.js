// Sketsa layar terenkripsi: <figure class="wf"><img data-gb="gambar/sppd-editor.png"></figure>.
// Berkas diambil dari terkunci/gambar/*.png.enc lewat getBytes, dijadikan blob URL, lalu dipasang sebagai src.
// Selama memuat, figure memakai kelas wf-muat (kotak abu). Klik atau Enter membuka perbesaran di dialog.
import { getBytes } from "../secure.js";
import { showDialog } from "./dialog.js";

const cache = new Map(); // path -> Promise<url>, dipakai ulang selama sesi

function keUrl(buf) {
  if (typeof URL.createObjectURL === "function") return URL.createObjectURL(new Blob([buf], { type: "image/png" }));
  const u = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return "data:image/png;base64," + btoa(s);
}

/** URL gambar yang sudah didekripsi. Gagal tidak disimpan, jadi bisa dicoba lagi. */
export function urlGambar(path) {
  if (!cache.has(path)) {
    cache.set(path, getBytes(path).then(keUrl).catch((e) => { cache.delete(path); throw e; }));
  }
  return cache.get(path);
}

function perbesar(img) {
  const fig = img.closest("figure");
  const big = img.ownerDocument.createElement("img");
  big.className = "wf-big";
  big.src = img.src;
  big.alt = img.alt || "";
  showDialog({ icon: "expand", title: img.alt || "Sketsa layar", subtitle: fig?.querySelector("figcaption")?.textContent || "", body: big });
}

async function pasang(img) {
  if (img.dataset.gbOk) return true;
  const fig = img.closest("figure"), path = img.dataset.gb;
  img.dataset.gbOk = "1";
  fig?.classList.add("wf-muat");
  if (/-hp\.png$/.test(path)) fig?.classList.add("wf-hp");
  img.setAttribute("aria-busy", "true");
  try {
    img.src = await urlGambar(path);
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.title = "Klik untuk memperbesar";
    img.addEventListener("click", () => perbesar(img));
    img.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); perbesar(img); } });
    return true;
  } catch (e) {
    console.warn("Sketsa gagal dimuat", path, e);
    fig?.classList.add("wf-gagal");
    fig?.insertAdjacentHTML("afterbegin", '<p class="sm wf-err">Sketsa tidak dapat dimuat.</p>');
    return false;
  } finally {
    img.removeAttribute("aria-busy");
    fig?.classList.remove("wf-muat");
  }
}

/** Pasang semua img[data-gb] di view. Mengembalikan janji jumlah gambar yang berhasil; router tidak menunggunya. */
export function renderGambar(view) {
  const imgs = [...view.querySelectorAll("img[data-gb]")];
  return Promise.all(imgs.map(pasang)).then((r) => r.filter(Boolean).length);
}
