"""Pastikan setiap file kode di repo tidak lebih dari 200 baris.

Pemakaian: python3 scripts/check_loc.py [batas]
Yang diperiksa: .html, .css, .js, .py, .yml, dan .yaml yang dilacak git. Folder data/ dan terkunci/ tidak diperiksa.
Di luar repo git, semua file di folder kerja diperiksa kecuali yang diabaikan.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = (".html", ".css", ".js", ".py", ".yml", ".yaml")
SKIP = ("data/", "sumber/data/", "terkunci/", "vendor/", "node_modules/", "informasi/", "brd/", "graft/")


def files():
    try:
        out = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard"],
                             cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    except (OSError, subprocess.CalledProcessError):
        out = [os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(ROOT) for f in fs]
    # sumber/ tidak dilacak git (terenkripsi di terkunci/), tetap diperiksa bila ada di komputer ini
    out += [os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(os.path.join(ROOT, "sumber")) for f in fs]
    return sorted({f for f in out if f.endswith(EXT) and not f.startswith(SKIP)})


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    over = []
    for rel in files():
        with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
            n = sum(1 for _ in f)
        if n > limit:
            over.append((n, rel))
    for n, rel in sorted(over, reverse=True):
        print(f"x {rel}: {n} baris (batas {limit})")
    print(f"{len(over)} file melewati {limit} baris")
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
