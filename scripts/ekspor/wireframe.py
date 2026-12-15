"""Wireframe sederhana (kotak abu dan tanda bernomor) yang digambar dari konfigurasi Preview, supaya BRD di Word punya sketsa layar yang selalu sinkron."""
import io

from PIL import Image, ImageDraw, ImageFont

from .bersih import perdir

FONT = ["/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf"]
FONT_B = ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"] + FONT
ABU, GARIS, TEKS, TANDA = "#F1F1F5", "#9A9AAE", "#3A3A4C", "#D6336C"


def font(u, tebal=False):
    for f in (FONT_B if tebal else FONT):
        try: return ImageFont.truetype(f, u)
        except OSError: continue
    return ImageFont.load_default()


class Kanvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGB", (w, h), "white"); self.d = ImageDraw.Draw(self.im)

    def kotak(self, x, y, w, h, isi=ABU, garis=GARIS, r=8, tebal=1):
        self.d.rounded_rectangle([x, y, x + w, y + h], radius=r, fill=isi, outline=garis, width=tebal)

    def teks(self, x, y, s, u=14, warna=TEKS, tebal=False, anchor="lm"):
        self.d.text((x, y), perdir(s), fill=warna, font=font(u, tebal), anchor=anchor)

    def lebar(self, s, u=14, tebal=False): return self.d.textlength(s, font=font(u, tebal))

    def potong(self, s, maks, u=13):
        while s and self.lebar(s, u) > maks: s = s[:-1]
        return s

    def tombol(self, x, y, s, primer=False, u=14, tinggi=32):
        w = int(self.lebar(s, u, True) + 28)
        self.kotak(x, y, w, tinggi, isi="#5B45C9" if primer else "white", garis="#5B45C9" if primer else GARIS, r=16)
        self.teks(x + w / 2, y + tinggi / 2, s, u, "white" if primer else TEKS, True, "mm")
        return w

    def chip(self, x, y, s, aktif=False, u=12):
        w = int(self.lebar(s, u, True) + 20)
        self.kotak(x, y, w, 24, isi="#E4DDFB" if aktif else "white", garis="#8B74E8" if aktif else GARIS, r=12)
        self.teks(x + w / 2, y + 12, s, u, TEKS, aktif, "mm")
        return w

    def tanda(self, x, y, n):
        self.d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=TANDA)
        self.teks(x, y, str(n), 14, "white", True, "mm")

    def jendela(self, judul):
        self.kotak(0, 0, self.w - 1, self.h - 1, isi="white", garis="#6B6B80", r=10, tebal=2)
        self.d.rounded_rectangle([0, 0, self.w - 1, 36], radius=10, fill="#3A3A4C")
        for i, c in enumerate(("#FF6159", "#FFBD2E", "#28C940")): self.d.ellipse([14 + i * 20, 12, 26 + i * 20, 24], fill=c)
        self.teks(self.w / 2, 18, judul, 14, "white", True, "mm")

    def baris_tabel(self, x, y, kolom, tinggi=30, isi=None, tebal=False, bg="white"):
        """kolom: daftar (lebar, teks). Mengembalikan y berikutnya."""
        cx = x
        for w, t in kolom:
            self.d.rectangle([cx, y, cx + w, y + tinggi], fill=bg, outline="#C9C9D6")
            if t: self.teks(cx + 8, y + tinggi / 2, self.potong(t, w - 14), 12, TEKS, tebal)
            else: self.d.rounded_rectangle([cx + 8, y + tinggi / 2 - 4, cx + w * .7, y + tinggi / 2 + 4], radius=4, fill="#D9D9E4")
            cx += w
        return y + tinggi

    def png(self):
        b = io.BytesIO(); self.im.save(b, "PNG", dpi=(150, 150)); return b.getvalue(), self.w, self.h


def _bungkus(c, s, maks, u):
    out, kini = [], ""
    for k in s.split():
        uji = (kini + " " + k).strip()
        if c.lebar(uji, u) > maks and kini: out.append(kini); kini = k
        else: kini = uji
    return out + [kini]


def _judul(c, cfg): return f"SMILE-HC · Keuangan · {cfg['judul']}"


def daftar(cfg):
    c = Kanvas(1000, 470); c.jendela(_judul(c, cfg))
    c.kotak(24, 56, 300, 34, isi="white"); c.teks(38, 73, "Cari kode atau nama", 13, "#8A8AA0"); c.tanda(336, 73, 1)
    w = c.tombol(700, 56, "+ " + cfg["tambah"], True); c.tanda(700 + w + 18, 73, 2)
    x = 80; c.teks(24, 118, "Jenis", 12, "#6B6B80", True)
    for i, j in enumerate([("Semua")] + [j["l"].split(" dan ")[0][:18] for j in cfg["jenis"]][:4]): x += c.chip(x, 106, j, i == 0) + 6
    c.tanda(x + 14, 118, 3); x = 80; c.teks(24, 152, "Status", 12, "#6B6B80", True)
    for i, s in enumerate(["Semua"] + [v[0] for v in list(cfg["status"].values())[:4]]): x += c.chip(x, 140, s, i == 0) + 6
    c.tanda(x + 14, 152, 4)
    kol = cfg["daftarKolom"][:8]; lb = 952 // len(kol)
    y = c.baris_tabel(24, 180, [(lb, k["l"]) for k in kol], 34, tebal=True, bg="#E9E4FB"); c.tanda(14, 197, 5)
    for s in cfg["seed"][:3]: y = c.baris_tabel(24, y, [(lb, s.get("kode", "")), (lb, s.get("nama", ""))] + [(lb, "")] * (len(kol) - 2), 34)
    c.tanda(14, y - 17, 6); c.teks(24, y + 28, "3 dari %d data" % len(cfg["seed"]), 12, "#6B6B80")
    return c.png()


def wizard(cfg):
    c = Kanvas(1000, 520); c.jendela(_judul(c, cfg))
    langkah = [s["t"] for s in cfg["wizard"]]; x = 40
    for i, t in enumerate(langkah):
        c.d.ellipse([x, 56, x + 28, 84], fill="#5B45C9" if i < 2 else "#D9D9E4"); c.teks(x + 14, 70, str(i + 1), 13, "white" if i < 2 else TEKS, True, "mm")
        c.teks(x + 36, 70, t, 12, TEKS, i < 2); x += 40 + int(c.lebar(t, 12, True)) + 30
    c.tanda(x - 10, 70, 1)
    c.teks(40, 116, "Langkah 1: " + langkah[0], 14, TEKS, True)
    for i, j in enumerate(cfg["jenis"][:3]):
        bx = 40 + i * 300; c.kotak(bx, 134, 280, 110, isi="#F6F3FF" if i == 0 else "white", garis="#5B45C9" if i == 0 else GARIS, tebal=2 if i == 0 else 1)
        c.teks(bx + 14, 158, j["l"][:30], 14, TEKS, True)
        for n, baris in enumerate(_bungkus(c, j["d"], 250, 11)[:3]): c.teks(bx + 14, 184 + n * 18, baris, 11, "#6B6B80")
    c.tanda(1000 - 40, 150, 2)
    isian = next(s for s in cfg["wizard"] if s["kind"] == "isian")
    c.teks(40, 276, "Langkah 2: " + isian["t"], 14, TEKS, True)
    for i, f in enumerate(isian["f"][:4]):
        bx, by = 40 + (i % 2) * 470, 296 + (i // 2) * 62
        c.teks(bx, by + 8, f["l"][:46] + ("  wajib" if f.get("req") else ""), 12, "#6B6B80", True); c.kotak(bx, by + 22, 430, 28, isi="white")
    c.tanda(1000 - 30, 312, 3)
    c.d.line([30, 440, 970, 440], fill="#C9C9D6", width=1)
    c.tombol(40, 456, "← Kembali"); w = c.tombol(160, 456, "Lanjut →", True); c.tanda(160 + w + 18, 472, 4)
    c.teks(400, 472, "Lanjut aktif bila isian wajib terpenuhi; aturan yang dilanggar tampil sebagai pesan merah atau info biru.", 11, "#6B6B80")
    return c.png()


def editor(cfg, tombol_ekstra=()):
    c = Kanvas(1000, 600); c.jendela(_judul(c, cfg))
    c.tombol(24, 52, "← Daftar"); c.teks(130, 68, cfg["seed"][1]["nama"][:40], 15, TEKS, True); c.chip(520, 56, "Draf", True); c.tanda(570, 68, 1)
    for i, h in enumerate(cfg["header"][:6]):
        bx = 24 + i * 160; c.kotak(bx, 100, 150, 48, isi="#F6F3FF"); c.teks(bx + 10, 116, h[0], 11, "#6B6B80"); c.teks(bx + 10, 134, "…", 13, TEKS, True)
    c.tanda(980, 124, 2)
    x = 24
    for i, t in enumerate(["+ Tambah karyawan", "Upload Excel", "Hitung ulang", *tombol_ekstra][:5]): x += c.tombol(x, 164, t, False, 13, 30) + 8
    c.tanda(x + 6, 179, 3)
    kol = [k for k in cfg["kolom"] if "untuk" not in k or cfg["jenis"][0]["k"] in k["untuk"]][:8]; lb = 952 // len(kol)
    y = c.baris_tabel(24, 212, [(lb, k["l"][:14]) for k in kol], 34, tebal=True, bg="#E9E4FB"); c.tanda(14, 229, 4)
    for _ in range(3): y = c.baris_tabel(24, y, [(lb, "")] * len(kol), 32)
    c.tanda(14, y - 16, 5); c.teks(24, y + 18, "Klik baris untuk membuka rincian dan rumus per karyawan", 11, "#6B6B80")
    if cfg.get("anggaran"):
        c.teks(24, y + 48, "Komponen biaya dan saldo anggaran", 12, TEKS, True)
        for i in range(3): c.kotak(24 + i * 316, y + 62, 300, 34, isi="white"); c.teks(36 + i * 316, y + 79, ["Komponen", "Mata anggaran", "Saldo"][i], 12, "#6B6B80")
        c.tanda(980, y + 79, 6)
    c.d.rectangle([24, 520, 976, 580], fill="#F6F3FF", outline="#B9AEE6")
    c.chip(40, 538, "n dihitung", True); c.chip(140, 538, "n ditahan"); c.teks(300, 550, "Total", 13, "#6B6B80", True); c.teks(350, 550, "Rp …", 15, TEKS, True)
    c.tombol(800, 534, cfg["mppa"]["tombol"], True, 15, 36); c.tanda(790, 552, 7)
    return c.png()


def ponsel(judul, kartu, tombol, detail):
    c = Kanvas(360, 640); c.kotak(0, 0, 359, 639, isi="white", garis="#3A3A4C", r=34, tebal=4); c.kotak(120, 10, 120, 22, isi="#3A3A4C", garis="#3A3A4C", r=11)
    c.teks(24, 52, "09.41", 12, TEKS, True); c.teks(336, 52, judul[:30], 12, TEKS, True, "rm"); c.tanda(30, 80, 1)
    for i, (kep, isi) in enumerate(kartu[:2]):
        y = 92 + i * 84; c.kotak(20, y, 320, 74, isi="#F6F3FF"); c.teks(34, y + 18, kep, 12, "#6B6B80", True); c.teks(34, y + 40, c.potong(isi, 292, 13), 13, TEKS, True)
    c.tanda(334, 100, 2)
    c.teks(24, 276, "Detail", 13, TEKS, True); c.kotak(20, 292, 320, 150, isi="white")
    for i, (k, v) in enumerate(detail[:4]): c.teks(34, 314 + i * 28, k, 11, "#6B6B80", True); c.teks(130, 314 + i * 28, c.potong(v, 200, 12), 12, TEKS)
    c.tanda(330, 304, 3)
    x = 20
    for i, t in enumerate(tombol[:2]): x += c.tombol(x, 470, t, i == 0, 13, 36) + 8
    c.tanda(x + 10, 488, 4)
    return c.png()
