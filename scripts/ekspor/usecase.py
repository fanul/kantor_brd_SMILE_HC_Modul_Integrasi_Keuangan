"""Diagram use case untuk figure.usecase: aktor stick figure di kiri (dan opsional di kanan), oval fungsi di dalam batas sistem, garis aktor ke tiap oval.

Digambar dua kali lebih besar lalu diperkecil supaya tepi oval dan garis halus.
"""
import io

from PIL import Image, ImageDraw

from .wireframe import font

S = 2  # faktor supersampling
GARIS, TEKS, OVAL, BATAS = "#000000", "#000000", "#FFFFFF", "#000000"  # hitam putih seperti gambar UML template
OV_H, JEDA, ATAS = 46, 12, 70


def _bungkus(d, s, maks, f):
    kata, baris, kini = s.split(), [], ""
    for k in kata:
        uji = (kini + " " + k).strip()
        if d.textlength(uji, font=f) <= maks or not kini: kini = uji
        else: baris.append(kini); kini = k
    if kini: baris.append(kini)
    return baris[:3]


def _aktor(d, x, y, nama, f):
    """Stick figure berpusat di x, kepala di y."""
    w = S + 1
    d.ellipse([x - 13 * S, y, x + 13 * S, y + 26 * S], outline=GARIS, width=w)
    d.line([x, y + 26 * S, x, y + 70 * S], fill=GARIS, width=w)
    d.line([x - 26 * S, y + 40 * S, x + 26 * S, y + 40 * S], fill=GARIS, width=w)
    d.line([x, y + 70 * S, x - 20 * S, y + 100 * S], fill=GARIS, width=w)
    d.line([x, y + 70 * S, x + 20 * S, y + 100 * S], fill=GARIS, width=w)
    for i, b in enumerate(_bungkus(d, nama, 120 * S, f)):
        d.text((x, y + (112 + i * 16) * S), b, fill=TEKS, font=f, anchor="mm")
    return y + 40 * S  # titik bahu, asal garis ke oval


def _oval(d, cx, cy, lebar, teks, f):
    d.ellipse([cx - lebar / 2, cy - OV_H * S / 2, cx + lebar / 2, cy + OV_H * S / 2], fill=OVAL, outline=GARIS, width=S + 1)
    baris = _bungkus(d, teks, lebar - 50 * S, f)[:2]
    for i, b in enumerate(baris):
        d.text((cx, cy + (i - (len(baris) - 1) / 2) * 15 * S), b, fill=TEKS, font=f, anchor="mm")


def gambar(kiri, fungsi_kiri, kanan=None, fungsi_kanan=(), judul="SMILE-HC Modul Payment"):
    """Mengembalikan (png_bytes, lebar, tinggi) dalam piksel akhir."""
    dua = bool(kanan and fungsi_kanan)
    n = max(len(fungsi_kiri), len(fungsi_kanan) if dua else 0, 1)
    W, H = 1000, max(ATAS + n * (OV_H + JEDA) + 30, 300)
    im = Image.new("RGB", (W * S, H * S), "white"); d = ImageDraw.Draw(im)
    f, fb = font(13 * S), font(14 * S, True)
    bx0, bx1 = (180 if dua else 200), (820 if dua else 960)
    d.rectangle([bx0 * S, 20 * S, bx1 * S, (H - 12) * S], outline=BATAS, width=S)
    d.text(((bx0 + bx1) / 2 * S, 42 * S), judul, fill=TEKS, font=fb, anchor="mm")

    def kolom(fungsi, cx, lebar, ax, ay, sisi):
        tinggi = len(fungsi) * (OV_H + JEDA) - JEDA
        y0 = ATAS + (H - ATAS - 30 - tinggi) / 2 + OV_H / 2
        for i, t in enumerate(fungsi):
            cy = (y0 + i * (OV_H + JEDA)) * S
            tepi = cx * S - sisi * lebar * S / 2
            d.line([ax, ay, tepi, cy], fill=GARIS, width=S + 1)
            _oval(d, cx * S, cy, lebar * S, t, f)

    ay = (H / 2 - 70) * S
    bahu = _aktor(d, 90 * S, ay, kiri, fb)
    if dua:
        kolom(fungsi_kiri, 345, 290, 116 * S, bahu, 1)
        bahu2 = _aktor(d, 910 * S, ay, kanan, fb)
        kolom(fungsi_kanan, 655, 290, 884 * S, bahu2, -1)
    else:
        kolom(fungsi_kiri, 600, 420, 116 * S, bahu, 1)
    im = im.resize((W, H), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "PNG", dpi=(150, 150))
    return b.getvalue(), W, H


def dari_simpul(fig):
    """Baca figure.usecase dari pohon HTML: (kiri, fungsi_kiri, kanan, fungsi_kanan)."""
    def isi(kelas):
        ul = next(fig.cari("ul", kelas), None)
        return [li.teks().strip() for li in (ul.cari("li") if ul is not None else []) if li.teks().strip()]
    return fig.attrs.get("data-kiri") or "Pengguna", isi("uc-kiri"), fig.attrs.get("data-kanan"), isi("uc-kanan")
