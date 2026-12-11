#!/usr/bin/env python3
"""Tulis semua sketsa layar (PNG) ke sumber/gambar/ untuk figure.wf di situs.

Pakai:  python3 scripts/ekspor_gambar.py [--sumber sumber] [--hanya sppd-editor,rem-hp]
Gambar dibuat dari sumber/data/preview.json oleh scripts/ekspor/wireframe*.py. Nama berkas:
{rem|sppd|pel}-{daftar|wizard|editor|hp|detail|picker|upload|konfirmasi}.png, ditambah sppd-sarana,
sppd-ta, sppd-batal, dan pel-pendamping. Setelah itu kunci ulang (node scripts/kunci.mjs kunci) supaya
terkunci/gambar/*.png.enc ikut diperbarui. sumber/ tidak ikut git.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
AKAR = Path(__file__).resolve().parent.parent
MODUL = ("rem", "sppd", "pel")
LAYAR = ("daftar", "wizard", "editor", "hp", "detail", "picker", "upload", "konfirmasi")
EKSTRA = {"sppd": ("sarana", "ta", "batal"), "pel": ("pendamping",)}


def nama_semua():
    return [f"{m}-{t}" for m in MODUL for t in LAYAR + EKSTRA.get(m, ())]


def _cadangan(preview):
    """Dipakai bila scripts/ekspor/gambar_nama.py belum ada: panggil wireframe*.py langsung."""
    from ekspor import wireframe, wireframe_pop as pop
    from ekspor.legenda import SKETSA

    def spek(kunci, tipe):
        for _, t, _, *sisa in SKETSA[kunci]["layar"]:
            if t == tipe: return sisa
        return []

    def isian(cfg):
        for e in [cfg.get("edit")] + [j.get("edit") for j in cfg["jenis"]]:
            if e: return [f["l"] for f in e]
        return []

    def satu(kunci, tipe):
        cfg, peg = preview[kunci], preview.get("peg", [])
        if tipe == "daftar": return wireframe.daftar(cfg)
        if tipe == "wizard": return wireframe.wizard(cfg)
        if tipe == "editor": return wireframe.editor(cfg, (spek(kunci, "editor") or [()])[0])
        if tipe == "hp":
            s = spek(kunci, "hp")
            return wireframe.ponsel(cfg["hp"]["judul"], s[0], s[1], s[2])
        if tipe == "detail":
            j = cfg["jenis"][0]
            return pop.detail(cfg, peg, isian(cfg), [(c["l"].split(" (")[0], c["rumus"], c.get("dasar", "")) for c in j["komponen"]])
        return getattr(pop, tipe)(cfg, peg)

    hasil = {}
    for n in nama_semua():
        kunci, tipe = n.split("-", 1)
        try: hasil[n] = satu(kunci, tipe)[0]
        except (KeyError, IndexError, TypeError, AttributeError) as e: print(f"  lewati {n}: {type(e).__name__} {e}")
    return hasil


def buat(preview):
    try:
        from ekspor.gambar_nama import semua
    except ImportError:
        print("scripts/ekspor/gambar_nama.py belum ada, memakai wireframe*.py langsung")
        return _cadangan(preview)
    return semua(preview)


def main():
    ap = argparse.ArgumentParser(description="Tulis sketsa layar PNG ke sumber/gambar/")
    ap.add_argument("--sumber", default=str(AKAR / "sumber"))
    ap.add_argument("--hanya", default="", help="daftar nama dipisah koma, mis. sppd-editor,rem-hp")
    a = ap.parse_args()
    sumber = Path(a.sumber)
    pv = sumber / "data" / "preview.json"
    if not pv.exists():
        sys.exit("sumber/data/preview.json tidak ada. Jalankan dulu: BRD_SANDI=... node scripts/kunci.mjs buka")
    gambar = buat(json.loads(pv.read_text(encoding="utf-8")))
    hanya = {x.strip() for x in a.hanya.split(",") if x.strip()}
    keluar = sumber / "gambar"
    keluar.mkdir(parents=True, exist_ok=True)
    n = 0
    for nama, png in sorted(gambar.items()):
        if hanya and nama not in hanya: continue
        (keluar / f"{nama}.png").write_bytes(png)
        n += 1
    hilang = [x for x in nama_semua() if x not in gambar and (not hanya or x in hanya)]
    print(f"{n} sketsa ditulis ke {keluar}")
    if hilang:
        print("tidak bisa dibuat (data preview kurang):", ", ".join(hilang))
    return 1 if hilang else 0


if __name__ == "__main__":
    sys.exit(main())
