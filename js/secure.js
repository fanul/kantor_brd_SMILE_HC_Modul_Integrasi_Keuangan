// Isi BRD disimpan terenkripsi di terkunci/ (AES-GCM, kunci dari PBKDF2-SHA256).
// Kunci turunan diingat di localStorage supaya kata sandi hanya diminta sekali per perangkat.

const LS = "brd.kunci.v1";
let key = null, meta = null;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function loadMeta() {
  const r = await fetch("terkunci/kunci.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("kunci.json: " + r.status);
  meta = await r.json();
}

const decrypt = (buf) => {
  const u = new Uint8Array(buf);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, key, u.slice(12));
};

async function verify(k) {
  key = k;
  try {
    if (dec.decode(await decrypt(unb64(meta.cek))) === meta.tanda) return true;
  } catch { /* kata sandi salah */ }
  key = null;
  return false;
}

/** Coba kunci yang tersimpan di perangkat ini. */
export async function tryCached() {
  const raw = localStorage.getItem(LS);
  if (!raw) return false;
  try {
    const k = await crypto.subtle.importKey("raw", unb64(raw), "AES-GCM", false, ["decrypt"]);
    if (await verify(k)) return true;
  } catch { /* simpanan rusak */ }
  localStorage.removeItem(LS);
  return false;
}

export async function unlock(password, remember) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const k = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(meta.salt), iterations: meta.iter, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
  if (!(await verify(k))) return false;
  if (remember) localStorage.setItem(LS, b64(await crypto.subtle.exportKey("raw", k)));
  return true;
}

export function forget() {
  localStorage.removeItem(LS);
  key = null;
}

export async function getBytes(path) {
  const r = await fetch(`terkunci/${path}.enc`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return decrypt(await r.arrayBuffer());
}

export const getText = async (path) => dec.decode(await getBytes(path));
export const getJson = async (path) => JSON.parse(await getText(path));
