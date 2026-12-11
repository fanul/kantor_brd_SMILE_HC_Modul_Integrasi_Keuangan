// Enkripsi dan dekripsi isi BRD.
//   BRD_SANDI=... node scripts/kunci.mjs kunci   sumber/ -> terkunci/ (dipublikasikan)
//   BRD_SANDI=... node scripts/kunci.mjs buka    terkunci/ -> sumber/ (untuk menyunting)
// Format sama dengan js/secure.js: AES-256-GCM, kunci dari PBKDF2-SHA256 (600.000 putaran).
// Tiap file: 12 byte IV + cipherteks + 16 byte tag. Kata sandi tidak pernah ditulis ke repo.
// sumber/gambar/*.png menjadi terkunci/gambar/*.png.enc dan dibaca js/ui/gambar.js lewat getBytes.
import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SUMBER = join(ROOT, "sumber"), KUNCI = join(ROOT, "terkunci");
const ITER = 600000, TANDA = "brd-modul-keuangan-ok";

const sandi = process.env.BRD_SANDI;
if (!sandi) { console.error("Isi BRD_SANDI dulu."); process.exit(1); }

// Berkas tersembunyi (.DS_Store dan sejenisnya) tidak ikut. Semua isi sumber/ lainnya ikut, termasuk
// sumber/gambar/*.png (sketsa layar dari scripts/ekspor_gambar.py) yang menjadi terkunci/gambar/*.png.enc.
const walk = (d) => (existsSync(d) ? readdirSync(d) : []).filter((n) => !n.startsWith(".")).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const GAMBAR = /^gambar[\\/][^\\/]+\.png$/;

const seal = (key, data) => {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([iv, c.update(data), c.final(), c.getAuthTag()]);
};
const open = (key, buf) => {
  const d = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(12, buf.length - 16)), d.final()]);
};
const write = (p, data) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };

function kunci() {
  // Salt lama dipakai ulang agar kunci yang sudah tersimpan di perangkat pembaca tetap cocok.
  // Ganti kata sandi atau paksa salt baru dengan BRD_SALT_BARU=1.
  const lama = existsSync(join(KUNCI, "kunci.json")) && !process.env.BRD_SALT_BARU ? JSON.parse(readFileSync(join(KUNCI, "kunci.json"), "utf8")) : null;
  const salt = lama ? Buffer.from(lama.salt, "base64") : randomBytes(16), key = pbkdf2Sync(sandi, salt, ITER, 32, "sha256");
  rmSync(KUNCI, { recursive: true, force: true });
  let n = 0, g = 0;
  for (const f of walk(SUMBER)) {
    const rel = relative(SUMBER, f);
    if (rel.startsWith("gambar") && !GAMBAR.test(rel)) { console.warn(`lewati ${rel}: sumber/gambar/ hanya untuk PNG`); continue; }
    write(join(KUNCI, rel) + ".enc", seal(key, readFileSync(f)));
    n++; g += GAMBAR.test(rel);
  }
  const meta = { v: 1, iter: ITER, salt: salt.toString("base64"), cek: seal(key, Buffer.from(TANDA)).toString("base64"), tanda: TANDA };
  write(join(KUNCI, "kunci.json"), JSON.stringify(meta));
  console.log(`${n} file dienkripsi ke terkunci/ (${g} gambar sketsa)`);
}

function buka() {
  const meta = JSON.parse(readFileSync(join(KUNCI, "kunci.json"), "utf8"));
  const key = pbkdf2Sync(sandi, Buffer.from(meta.salt, "base64"), meta.iter, 32, "sha256");
  try { open(key, Buffer.from(meta.cek, "base64")); } catch { console.error("Kata sandi salah."); process.exit(1); }
  let n = 0, g = 0;
  for (const f of walk(KUNCI).filter((p) => p.endsWith(".enc"))) {
    const rel = relative(KUNCI, f).slice(0, -4);
    write(join(SUMBER, rel), open(key, readFileSync(f)));
    n++; g += GAMBAR.test(rel);
  }
  console.log(`${n} file dibuka ke sumber/ (${g} gambar sketsa)`);
}

const mode = process.argv[2];
if (mode === "kunci") kunci();
else if (mode === "buka") buka();
else { console.error("Pakai: node scripts/kunci.mjs kunci|buka"); process.exit(1); }
