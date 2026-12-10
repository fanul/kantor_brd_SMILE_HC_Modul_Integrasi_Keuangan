"""Menggambar diagram mermaid (flowchart dan stateDiagram) menjadi PNG dengan PIL. Bila PIL tidak ada, pemanggil memakai tabel keterangan."""
import html
import io
import re

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:  # pragma: no cover
    Image = None

FONT = ["/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf"]
PENUTUP = {"[[": "]]", "[(": ")]", "((": "))", "[": "]", "(": ")", "{": "}"}
NODE = re.compile(r'^([A-Za-z_]\w*)\s*(\[\[|\[\(|\(\(|\[|\(|\{)\s*(?:"(.*)"|(.*?))\s*(\]\]|\)\]|\)\)|\]|\)|\})\s*$', re.S)
EDGE = re.compile(r'^(.*?)\s*(-->|---|-\.->|==>)\s*(?:\|"?([^|]*?)"?\|\s*)?(.*)$')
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
    arah = "LR" if "LR" in jenis else "TB"
    if not (jenis.startswith("flowchart") or jenis.startswith("graph") or jenis.startswith("stateDiagram")): return None
    simpul, sisi = {}, []

    def ref(s):
        s = s.strip().rstrip(";")
        m = NODE.match(s)
        if m and PENUTUP[m.group(2)] == m.group(5):
            simpul[m.group(1)] = (re.sub(r"<br\s*/?>", "\n", m.group(3) if m.group(3) is not None else m.group(4)).strip(), m.group(2)); return m.group(1)
        s = s.split(":::")[0].strip()
        if s == "[*]": return "[*]"
        simpul.setdefault(s, (s.replace("_", " "), "["))
        return s

    for b in baris[1:]:
        if re.match(r"^(subgraph|end|direction|classDef|class |style |linkStyle|%%|note)", b): continue
        label = ""
        if b.startswith("state "):
            m = re.match(r'state\s+"?(.*?)"?\s+as\s+(\w+)', b)
            if m: simpul[m.group(2)] = (m.group(1), "(")
            continue
        m = EDGE_L.match(b) or EDGE.match(b)
        if not m: continue
        if m.re is EDGE_L: a, label, _, c = m.groups()
        else: a, _, label, c = m.groups()
        if jenis.startswith("stateDiagram") and ":" in c: c, label = [x.strip() for x in c.split(":", 1)]
        ida, idc = ref(a), ref(c)
        sisi.append((ida, idc, re.sub(r"<br\s*/?>", " ", label or "").strip()))
    if "[*]" in simpul or any("[*]" in (a, c) for a, c, _ in sisi): simpul["[*]"] = ("Mulai atau selesai", "(")
    return arah, simpul, sisi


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
    arah, simpul, sisi = hasil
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
    kolom = {}
    for k in simpul: kolom.setdefault(lap[k], []).append(k)
    pos = {}
    gabung = {}  # sisi sejajar digabung menjadi satu panah dengan keterangan berbutir, supaya tidak bertumpuk
    for a, b, lab in sisi: gabung.setdefault((a, b), []).append(lab)
    sisi = [(a, b, labs[0] if len(labs) == 1 else "\n".join("• " + x for x in labs if x)) for (a, b), labs in gabung.items()]
    jarak_l, jarak_s = 70, 50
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
    W = int(max(pos[k][0] + ukuran[k][1] for k in pos) + 40); H = int(max(pos[k][1] + ukuran[k][2] for k in pos) + 40)
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    def tengah(k): return pos[k][0] + ukuran[k][1] / 2, pos[k][1] + ukuran[k][2] / 2
    def tepi(k, tx, ty):
        cx, cy = tengah(k); w, h = ukuran[k][1] / 2, ukuran[k][2] / 2
        dx, dy = tx - cx, ty - cy
        if dx == 0 and dy == 0: return cx, cy
        s = min(w / abs(dx) if dx else 1e9, h / abs(dy) if dy else 1e9)
        return cx + dx * s, cy + dy * s
    import math
    kembar = {}
    for a, b, lab in sisi: kembar.setdefault((a, b), []).append(lab)
    pakai = {}
    for a, b, lab in sisi:
        if a == b: continue
        i = pakai.get((a, b), 0); pakai[(a, b)] = i + 1; n = len(kembar[(a, b)])
        (ax, ay), (bx, by) = tengah(a), tengah(b)
        mx0, my0 = (ax + bx) / 2, (ay + by) / 2
        dx, dy = bx - ax, by - ay; pj = math.hypot(dx, dy) or 1
        off = 0
        mid = (mx0 - dy / pj * off, my0 + dx / pj * off)
        p1, p2 = tepi(a, mid[0], mid[1]), tepi(b, mid[0], mid[1])
        d.line([p1, mid, p2], fill="#6F59D4", width=2)
        ang = math.atan2(p2[1] - mid[1], p2[0] - mid[0])
        d.polygon([p2, (p2[0] - 11 * math.cos(ang - .4), p2[1] - 11 * math.sin(ang - .4)), (p2[0] - 11 * math.cos(ang + .4), p2[1] - 11 * math.sin(ang + .4))], fill="#6F59D4")
        if lab:
            mx, my = mid; tl = _bungkus(d, lab, fk, 190)
            lw = max(d.textlength(x, font=fk) for x in tl) + 8
            d.rectangle([mx - lw / 2, my - 9 * len(tl) - 2, mx + lw / 2, my + 9 * len(tl) + 2], fill="white")
            for i, x in enumerate(tl): d.text((mx, my + (i - (len(tl) - 1) / 2) * 16), x, fill="#3F3A63", font=fk, anchor="mm")
    for k in simpul:
        x, y = pos[k]; w, h = ukuran[k][1], ukuran[k][2]; bentuk = simpul[k][1]
        if bentuk == "{": d.polygon([(x + w / 2, y), (x + w, y + h / 2), (x + w / 2, y + h), (x, y + h / 2)], fill="#FFF1CF", outline="#C99A1E")
        elif bentuk in ("(", "(("): d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2 if h < 50 else 18, fill="#DCF5E6", outline="#3FB27A", width=2)
        else: d.rounded_rectangle([x, y, x + w, y + h], radius=10, fill="#ECE6FF", outline="#8B74E8", width=2)
        t = ukuran[k][0]
        for i, x2 in enumerate(t): d.text((x + w / 2, y + h / 2 + (i - (len(t) - 1) / 2) * 24), x2, fill="#2A2547", font=f, anchor="mm")
    buf = io.BytesIO(); im.save(buf, "PNG", dpi=(150, 150))
    return buf.getvalue(), W, H


def tabel_sisi(src):
    """Cadangan tanpa PIL: daftar (dari, ke, keterangan)."""
    hasil = urai(src)
    if not hasil: return []
    _, simpul, sisi = hasil
    nama = lambda k: simpul.get(k, (k, ""))[0].replace("\n", " ")
    return [(nama(a), nama(b), lab) for a, b, lab in sisi]
