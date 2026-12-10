"""Ambil komentar pembaca BRD dari GitHub Issues.

Pemakaian:
  python3 scripts/komentar.py                  semua komentar terbuka
  python3 scripts/komentar.py sppd/SPD-14      hanya komentar untuk bagian itu (cocok dengan awalan juga: sppd)
  python3 scripts/komentar.py --semua          termasuk yang sudah ditutup
  python3 scripts/komentar.py --json           keluaran JSON

Komentar dibuat dari klik kanan di situs, judulnya "[komentar] <halaman>/<bagian>: ...".
Tutup issue di GitHub setelah komentarnya ditindaklanjuti.
"""
import json
import re
import sys
import urllib.request

REPO = "fanul/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan"


def ambil(state):
    out, page = [], 1
    while True:
        url = f"https://api.github.com/repos/{REPO}/issues?state={state}&per_page=100&page={page}"
        req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "brd-komentar"})
        with urllib.request.urlopen(req) as r:
            batch = json.load(r)
        out += [i for i in batch if "pull_request" not in i]
        if len(batch) < 100:
            return out
        page += 1


def parse(i):
    m = re.match(r"\[komentar\]\s*([^:\s]+)", i["title"])
    if not m:
        return None
    body = i.get("body") or ""
    teks = re.search(r"\*\*Komentar:\*\*\s*(.*?)(?:\n\*\*Kutipan:\*\*|\Z)", body, re.S)
    kut = re.search(r"\*\*Kutipan:\*\*\s*(.*)\Z", body, re.S)
    return {"bagian": m.group(1), "teks": (teks.group(1) if teks else body).strip(),
            "kutipan": kut.group(1).replace("> ", "").strip() if kut else "",
            "oleh": i["user"]["login"], "status": i["state"], "tanggal": i["created_at"][:10], "tautan": i["html_url"]}


def main(argv):
    semua, as_json = "--semua" in argv, "--json" in argv
    filt = next((a for a in argv if not a.startswith("--")), "")
    items = ambil("all" if semua else "open")
    rows = [r for r in map(parse, items) if r and (not filt or r["bagian"] == filt or r["bagian"].startswith(filt + "/"))]
    rows.sort(key=lambda r: r["bagian"])
    if as_json:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return 0
    for r in rows:
        print(f"[{r['bagian']}] {r['tanggal']} oleh {r['oleh']} ({r['status']})\n  {r['teks']}")
        if r["kutipan"]:
            print(f"  kutipan: {r['kutipan']}")
        print(f"  {r['tautan']}\n")
    print(f"{len(rows)} komentar")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
