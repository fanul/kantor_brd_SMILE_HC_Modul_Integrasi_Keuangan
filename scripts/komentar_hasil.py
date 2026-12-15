"""Terapkan hasil garap komentar ke GitHub Issues (dipakai workflow "Garap komentar").

  python3 scripts/komentar_hasil.py pesan        cetak pesan commit dari .komentar/hasil.json
  python3 scripts/komentar_hasil.py tutup <sha>  komentari dan tutup yang selesai, beri label yang perlu konfirmasi
                                                 (<sha> = "-" bila tidak ada commit)
  python3 scripts/komentar_hasil.py gagal        beri label perlu-konfirmasi pada seluruh antrean

hasil.json ditulis Claude: [{"nomor": 12, "status": "selesai"|"perlu-konfirmasi", "ringkasan": "...", "tanya": "..."}].
Teks dari hasil.json disaring: semua yang memuat angka nominal diganti, karena komentar dan commit bersifat publik.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

REPO = os.environ.get("GITHUB_REPOSITORY", "fanul/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan")
DIR = Path(".komentar")
LABEL = "perlu-konfirmasi"
ANGKA = re.compile(r"Rp|\d{1,3}(?:[.,]\d{3})+|\d{5,}", re.I)
GAGAL = ("Belum bisa digarap otomatis: perubahannya tidak lolos pemeriksaan atau prosesnya terhenti, jadi tidak ada yang "
         "dikirim. Lihat log workflow \"Garap komentar\". Cabut label `perlu-konfirmasi` untuk mencoba lagi, atau garap "
         "manual dengan `python3 scripts/komentar.py`.")


def bersih(teks, maks=300):
    t = " ".join(str(teks or "").split())[:maks]
    return "(disaring karena memuat angka)" if ANGKA.search(t) else t


def muat():
    antrean = json.loads((DIR / "antrean.json").read_text(encoding="utf-8"))
    try:
        mentah = json.loads((DIR / "hasil.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        mentah = []
    hasil = {}
    for h in mentah if isinstance(mentah, list) else []:
        try:
            if h.get("status") in ("selesai", LABEL):
                hasil[int(h["nomor"])] = h
        except (AttributeError, KeyError, TypeError, ValueError):
            continue
    return antrean, hasil


def gh(metode, jalur, **isi):
    cmd = ["gh", "api", "-X", metode, f"repos/{REPO}/{jalur}"]
    for k, v in isi.items():
        cmd += ["-f", f"{k}={v}"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(f"gh gagal ({jalur}): {r.stderr.strip()[:200]}")
    return r.returncode == 0


def tandai(n, teks):
    gh("POST", "labels", name=LABEL, color="d93f0b", description="Komentar menunggu keputusan pemilik")
    gh("POST", f"issues/{n}/comments", body=teks)
    gh("POST", f"issues/{n}/labels", **{"labels[]": LABEL})


def pesan():
    antrean, hasil = muat()
    bagian = {r["nomor"]: bersih(r["bagian"], 60) for r in antrean}
    selesai = [(n, bagian.get(n, "?"), bersih(h.get("ringkasan"), 120)) for n, h in sorted(hasil.items()) if h["status"] == "selesai"]
    judul = ", ".join(f"#{n}" for n, _, _ in selesai) or "tanpa isu selesai"
    print(f"Garap komentar pembaca {judul} (otomatis)\n")
    for n, b, s in selesai:
        print(f"- #{n} {b}: {s}")


def tutup(sha):
    antrean, hasil = muat()
    for r in antrean:
        n, h = r["nomor"], hasil.get(r["nomor"])
        if h and h["status"] == "selesai":
            tautan = f"Commit: https://github.com/{REPO}/commit/{sha}\n\n" if sha != "-" else ""
            gh("POST", f"issues/{n}/comments", body=f"Sudah digarap otomatis. {bersih(h.get('ringkasan'))}\n\n{tautan}"
               "Situs diterbitkan ulang lewat workflow \"Terbitkan situs\" dalam beberapa menit.")
            gh("PATCH", f"issues/{n}", state="closed", state_reason="completed")
        elif h:
            tandai(n, f"Belum digarap, perlu keputusan pemilik:\n\n{bersih(h.get('tanya'), 500)}\n\n"
                   "Balas di sini lalu cabut label `perlu-konfirmasi` supaya dicoba lagi.")
        else:
            tandai(n, GAGAL)


def gagal():
    for r in json.loads((DIR / "antrean.json").read_text(encoding="utf-8")):
        tandai(r["nomor"], GAGAL)


if __name__ == "__main__":
    aksi = sys.argv[1] if len(sys.argv) > 1 else ""
    if aksi == "pesan":
        pesan()
    elif aksi == "tutup" and len(sys.argv) == 3:
        tutup(sys.argv[2])
    elif aksi == "gagal":
        gagal()
    else:
        print(__doc__)
        sys.exit(1)
