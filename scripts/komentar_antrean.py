"""Pilih komentar terbuka yang boleh digarap otomatis dan tulis antreannya.

Dipakai workflow "Garap komentar" (.github/workflows/komentar.yml). Komentar adalah Issue publik dari
siapa saja yang punya akun GitHub, jadi semuanya diproses tetapi dengan dua tingkat:
  - dipercaya: penulisnya ada di .github/komentar-dipercaya.txt, atau berlabel "garap" (hanya yang punya hak tulis
    yang bisa memberi label). Boleh mengubah isi, tampilan, dan kode, dan ringkasannya tampil di komentar.
  - tidak dipercaya: hanya teks di sumber/ yang berubah (hanya terkunci/ yang dikirim), dan balasannya baku tanpa
    teks bebas dari model.
Satu putaran hanya berisi satu tingkat: yang dipercaya didahulukan, yang lain menunggu giliran jam berikutnya.
Yang berlabel "perlu-konfirmasi" dilewati sampai labelnya dicabut.

Pemakaian: GH_TOKEN=... python3 scripts/komentar_antrean.py .komentar/antrean.json
Keluaran: berkas JSON antrean dan, di GitHub Actions, "ada=true|false" ke $GITHUB_OUTPUT.
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

from komentar import parse

REPO = os.environ.get("GITHUB_REPOSITORY", "fanul/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan")
DAFTAR = Path(__file__).resolve().parent.parent / ".github" / "komentar-dipercaya.txt"
MAKS, PANJANG = 10, 4000


def ambil():
    out, page = [], 1
    while True:
        url = f"https://api.github.com/repos/{REPO}/issues?state=open&labels=komentar&per_page=100&page={page}"
        req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "brd-komentar",
                                                   "Authorization": "Bearer " + os.environ["GH_TOKEN"]})
        with urllib.request.urlopen(req) as r:
            batch = json.load(r)
        out += [i for i in batch if "pull_request" not in i]
        if len(batch) < 100:
            return out
        page += 1


def dipercaya(path=DAFTAR):
    if not Path(path).exists():
        return set()
    baris = (b.split("#")[0].strip().lower() for b in Path(path).read_text(encoding="utf-8").splitlines())
    return {b for b in baris if b}


def saring(items, daftar):
    """Kembalikan (antrean, dilewati). Murni, supaya mudah diuji tanpa jaringan."""
    pilih, lewati = [], []
    dikenal = lambda r, label: r["oleh"].lower() in daftar or "garap" in label
    for i in items:
        r = parse(i)
        if not r:
            continue
        label = {x["name"] for x in i.get("labels", [])}
        if "perlu-konfirmasi" in label:
            lewati.append((i["number"], "menunggu konfirmasi"))
        else:
            r.update(nomor=i["number"], teks=r["teks"][:PANJANG], kutipan=r["kutipan"][:PANJANG], dipercaya=dikenal(r, label))
            pilih.append(r)
    pilih.sort(key=lambda r: r["nomor"])
    if any(r["dipercaya"] for r in pilih):
        lewati += [(r["nomor"], "menunggu giliran, yang dipercaya digarap lebih dulu") for r in pilih if not r["dipercaya"]]
        pilih = [r for r in pilih if r["dipercaya"]]
    return pilih[:MAKS], lewati


def main(argv):
    if len(argv) != 1:
        print(__doc__)
        return 1
    antrean, lewati = saring(ambil(), dipercaya())
    Path(argv[0]).parent.mkdir(parents=True, exist_ok=True)
    Path(argv[0]).write_text(json.dumps(antrean, ensure_ascii=False, indent=1), encoding="utf-8")
    for n, alasan in lewati:
        print(f"lewati #{n}: {alasan}")
    print(f"{len(antrean)} komentar akan digarap: {', '.join('#%d' % r['nomor'] for r in antrean) or '-'}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"ada={'true' if antrean else 'false'}\n")
            f.write(f"dipercaya={'true' if antrean and antrean[0]['dipercaya'] else 'false'}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
