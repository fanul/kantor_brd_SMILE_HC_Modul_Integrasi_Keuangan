"""Menggambar diagram mermaid (flowchart dan stateDiagram) menjadi PNG dengan PIL. Bila PIL tidak ada, pemanggil memakai tabel keterangan."""
import html
import io
import math
import re

from .er import urai_er

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:  # pragma: no cover
    Image = None

FONT = ["/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf"]
HITAM, PUTIH = "#000000", "#FFFFFF"  # monokrom seperti diagram template: kotak putih bergaris hitam, panah hitam
PENUTUP = {"[[": "]]", "[(": ")]", "((": "))", "[": "]", "(": ")", "{": "}"}
NODE = re.compile(r'^([A-Za-z_]\w*)\s*(\[\[|\[\(|\(\(|\[|\(|\{)\s*(?:"(.*)"|(.*?))\s*(\]\]|\)\]|\)\)|\]|\)|\})\s*$', re.S)
EDGE = re.compile(r'^(.*?)\s*(<-->|-->|---|-\.->|==>)\s*(?:\|"?([^|]*?)"?\|\s*)?(.*)$')
EDGE_L = re.compile(r'^(.*?)\s*--\s*"?([^"]*?)"?\s*(-->|---)\s*(.*)$')


def _font(ukuran):
    for f in FONT:
        try: return ImageFont.truetype(f, ukuran)
        except OSError: continue
    return ImageFont.load_default()


def urai(src):
    """Kembalikan (arah, simpul {id: (label, bentuk)}, sisi [(a, b, label)]) atau None bila bukan jenis yang didukung."""
    baris = [html.unescape(b).strip() for b in src.strip().split("\n") if b.strip()]
    if not baris: return None
    jenis = baris[0]
    if jenis.startswith("erDiagram"): return urai_er(baris)
    arah = "LR" if "LR" in jenis else "TB"
    if not (jenis.startswith("flowchart") or jenis.startswith("graph") or jenis.startswith("stateDiagram")): return None
    simpul, sisi, grup, tumpuk = {}, [], {}, []

    def ref(s):
        s = s.strip().rstrip(";")
        m = NODE.match(s)
        if m and PENUTUP[m.group(2)] == m.group(5):
            simpul[m.group(1)] = (re.sub(r"<br\s*/?>", "\n", m.group(3) if m.group(3) is not None else m.group(4)).strip(), m.group(2)); _g(m.group(1)); return m.group(1)
        s = s.split(":::")[0].strip()
        if s == "[*]": return "[*]"
        simpul.setdefault(s, (s.replace("_", " "), "["))
        _g(s)
        return s

    def _g(k):
        if tumpuk and k not in grup[tumpuk[-1]][1]: grup[tumpuk[-1]][1].append(k)

    for b in baris[1:]:
        ms = re.match(r'^subgraph\s+(\w+)\s*(?:\[\s*"?(.*?)"?\s*\])?\s*$', b)
        if ms: grup[ms.group(1)] = [ms.group(2) or ms.group(1), []]; tumpuk.append(ms.group(1)); continue
        if b == "end" and tumpuk: tumpuk.pop(); continue
        if re.match(r"^(subgraph|end|direction|classDef|class |style |linkStyle|%%|note)", b): continue
        label = ""
        md = NODE.match(b.rstrip(";"))
        if md and PENUTUP[md.group(2)] == md.group(5) and "-->" not in b: ref(b); continue  # definisi simpul tanpa panah
        if b.startswith("state "):
            m = re.match(r'state\s+"?(.*?)"?\s+as\s+(\w+)', b)
            if m: simpul[m.group(2)] = (m.group(1), "(")
            continue
        m = EDGE_L.match(b) or EDGE.match(b)
        if not m: continue
        if m.re is EDGE_L: a, label, _, c = m.groups()
        else: a, panah, label, c = m.groups()
        if jenis.startswith("stateDiagram") and ":" in c: c, label = [x.strip() for x in c.split(":", 1)]
        ida, idc = ref(a), ref(c)
        sisi.append((ida, idc, re.sub(r"<br\s*/?>", " ", label or "").strip()))
        if m.re is not EDGE_L and panah == "<-->": sisi.append((idc, ida, ""))  # dua arah: panah kedua bertimpa pada garis yang sama
    if "[*]" in simpul or any("[*]" in (a, c) for a, c, _ in sisi): simpul["[*]"] = ("Mulai atau selesai", "(")
    return arah, simpul, sisi, grup


def _bungkus(d, teks, f, maks):
    out = []
    for para in teks.split("\n"):
        kini = ""
        for kata in para.split():
            uji = (kini + " " + kata).strip()
            if d.textlength(uji, font=f) > maks and kini: out.append(kini); kini = kata
            else: kini = uji
        out.append(kini)
    return out


def gambar(src):
    """PNG (bytes, lebar, tinggi) atau None."""
    hasil = urai(src)
    if Image is None or not hasil or not hasil[2]: return None
    arah, simpul, sisi, grup = hasil
    f, fk = _font(15), _font(13)
    d0 = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    ukuran = {}
    for k, (lab, _) in simpul.items():
        t = _bungkus(d0, lab, f, 210)
        ukuran[k] = (t, int(max(d0.textlength(x, font=f) for x in t) + 28), 24 * len(t) + 18)
    # lapisan: jalur terpanjang dari simpul tanpa masuk, sisi balik diabaikan
    maju = {}; tmp = {};
    def dfs(u, stack):
        tmp[u] = 1
        for a, b, _ in sisi:
            if a == u:
                if tmp.get(b) == 1: continue
                maju.setdefault(a, []).append(b)
                if b not in tmp: dfs(b, stack)
        tmp[u] = 2
    masuk = {b for a, b, _ in sisi}
    for k in simpul:
        if k not in masuk and k not in tmp: dfs(k, [])
    for k in simpul:
        if k not in tmp: dfs(k, [])
    lap = {k: 0 for k in simpul}
    for _ in range(len(simpul)):
        for a, bs in maju.items():
            for b in bs: lap[b] = max(lap[b], lap[a] + 1)
    if len(grup) > 1 and all(any(k in m for _, m in grup.values()) for k in simpul):
        lap = {k: next(i for i, (_, m) in enumerate(grup.values()) if k in m) for k in simpul}  # satu kolom atau baris per kelompok
    kolom = {}
    for k in simpul: kolom.setdefault(lap[k], []).append(k)
    pos = {}
    gabung = {}  # sisi sejajar digabung menjadi satu panah dengan keterangan berbutir, supaya tidak bertumpuk
    for a, b, lab in sisi: gabung.setdefault((a, b), []).append(lab)
    sisi = [(a, b, labs[0] if len(labs) == 1 else "\n".join("• " + x for x in labs if x)) for (a, b), labs in gabung.items()]
    jarak_l, jarak_s = (70 if arah == "TB" else 160), 50
    sumbu_utama = 0
    tinggi_lap = {l: max((ukuran[k][2] if arah == "TB" else ukuran[k][1]) for k in ks) for l, ks in kolom.items()}
    lebar_lap = {l: sum((ukuran[k][1] if arah == "TB" else ukuran[k][2]) + jarak_s for k in ks) - jarak_s for l, ks in kolom.items()}
    maks = max(lebar_lap.values())
    for l in sorted(kolom):
        ks = kolom[l]; mulai = (maks - lebar_lap[l]) / 2
        for k in ks:
            w, h = ukuran[k][1], ukuran[k][2]
            if arah == "TB": pos[k] = (40 + mulai, 40 + sumbu_utama); mulai += w + jarak_s
            else: pos[k] = (40 + sumbu_utama, 40 + mulai); mulai += h + jarak_s
        gap = max([16 * len(_bungkus(d0, lab, fk, 190)) for a, _, lab in sisi if lab and lap[a] == l] or [0])
        sumbu_utama += tinggi_lap[l] + max(jarak_l, gap + 40)
    kotak = []  # subgraph digambar sebagai bingkai bertajuk di belakang simpul anggotanya
    for judul, anggota in grup.values():
        a = [k for k in anggota if k in pos]
        if a: kotak.append((judul, min(pos[k][0] for k in a) - 26, min(pos[k][1] for k in a) - 44, max(pos[k][0] + ukuran[k][1] for k in a) + 26, max(pos[k][1] + ukuran[k][2] for k in a) + 26))
    kanan = max(pos[k][0] + ukuran[k][1] for k in pos)
    samping = {}  # panah yang melompati lapisan (mis. cabang "tidak") lewat sisi kanan supaya tidak tertutup rantai utama
    if arah == "TB":
        for i, e in enumerate(x for x in sisi if lap[x[1]] - lap[x[0]] > 1): samping[e] = kanan + 34 + 30 * i
    W = int(max([kanan] + [b[3] for b in kotak] + [v + 230 for v in samping.values()]) + 40); H = int(max([pos[k][1] + ukuran[k][2] for k in pos] + [b[4] for b in kotak]) + 40)
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    for judul, x0, y0, x1, y1 in kotak:
        d.rectangle([x0, y0, x1, y1], fill=PUTIH, outline=HITAM, width=1)
        d.text((x0 + 14, y0 + 12), judul, fill=HITAM, font=_font(15))
    def tengah(k): return pos[k][0] + ukuran[k][1] / 2, pos[k][1] + ukuran[k][2] / 2
    def tepi(k, tx, ty):
        cx, cy = tengah(k); w, h = ukuran[k][1] / 2, ukuran[k][2] / 2
        dx, dy = tx - cx, ty - cy
        if dx == 0 and dy == 0: return cx, cy
        s = min(w / abs(dx) if dx else 1e9, h / abs(dy) if dy else 1e9)
        return cx + dx * s, cy + dy * s
    def label(mx, my, lab, ratakiri=False):
        tl = _bungkus(d, lab, fk, 190); lw = max(d.textlength(x, font=fk) for x in tl) + 8
        if ratakiri: mx += lw / 2 + 8
        d.rectangle([mx - lw / 2, my - 9 * len(tl) - 2, mx + lw / 2, my + 9 * len(tl) + 2], fill="white")
        for i, x in enumerate(tl): d.text((mx, my + (i - (len(tl) - 1) / 2) * 16), x, fill=HITAM, font=fk, anchor="mm")
    for a, b, lab in sisi:
        if a == b: continue
        (ax, ay), (bx, by) = tengah(a), tengah(b)
        if (a, b, lab) in samping:
            xr = samping[(a, b, lab)]; sx, ex = pos[a][0] + ukuran[a][1], pos[b][0] + ukuran[b][1]
            d.line([(sx, ay), (xr, ay), (xr, by), (ex, by)], fill=HITAM, width=2)
            d.polygon([(ex, by), (ex + 11, by - 5), (ex + 11, by + 5)], fill=HITAM)
            if lab: label(xr, ay + (by - ay) * .22, lab, True)
            continue
        mid = ((ax + bx) / 2, (ay + by) / 2)
        p1, p2 = tepi(a, bx, by), tepi(b, ax, ay)
        d.line([p1, p2], fill=HITAM, width=2)
        ang = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
        d.polygon([p2, (p2[0] - 11 * math.cos(ang - .4), p2[1] - 11 * math.sin(ang - .4)), (p2[0] - 11 * math.cos(ang + .4), p2[1] - 11 * math.sin(ang + .4))], fill=HITAM)
        if lab: label(mid[0], mid[1], lab)
    for k in simpul:
        x, y = pos[k]; w, h = ukuran[k][1], ukuran[k][2]; bentuk = simpul[k][1]
        if bentuk == "{": d.polygon([(x + w / 2, y), (x + w, y + h / 2), (x + w / 2, y + h), (x, y + h / 2)], fill=PUTIH, outline=HITAM, width=2)
        elif bentuk in ("(", "(("): d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2 if h < 50 else 18, fill=PUTIH, outline=HITAM, width=2)
        else: d.rectangle([x, y, x + w, y + h], fill=PUTIH, outline=HITAM, width=2)
        t = ukuran[k][0]
        for i, x2 in enumerate(t): d.text((x + w / 2, y + h / 2 + (i - (len(t) - 1) / 2) * 24), x2, fill=HITAM, font=f, anchor="mm")
    buf = io.BytesIO(); im.save(buf, "PNG", dpi=(150, 150))
    return buf.getvalue(), W, H


def tabel_sisi(src):
    """Cadangan tanpa PIL: daftar (dari, ke, keterangan)."""
    hasil = urai(src)
    if not hasil: return []
    _, simpul, sisi, _ = hasil
    nama = lambda k: simpul.get(k, (k, ""))[0].replace("\n", " ")
    return [(nama(a), nama(b), lab) for a, b, lab in sisi]
