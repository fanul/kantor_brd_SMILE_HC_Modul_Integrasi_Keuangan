"""Mengurai erDiagram mermaid menjadi simpul (entitas beserta atributnya) dan sisi (relasi beserta kardinalitas)."""
import re

REL = re.compile(r"^(\w+)\s+([|}o]{1,2})--([|{o]{1,2})\s+(\w+)\s*:\s*(.+)$")
KARD = {"||": "1", "o|": "0..1", "|o": "0..1", "}o": "0..N", "o{": "0..N", "}|": "1..N", "|{": "1..N"}


SINGKATAN = {"sppd": "SPPD", "mppa": "MPPA"}


def _nama(s): return " ".join(SINGKATAN.get(w.lower(), w.capitalize()) for w in s.split("_"))


def urai_er(baris):
    """Kembalikan (arah, simpul, sisi, grup) seperti diagram.urai."""
    simpul, sisi, kini, atribut = {}, [], None, {}
    for b in baris[1:]:
        if kini:
            if b == "}": kini = None
            else:
                p = b.split()
                if len(p) >= 2: atribut[kini].append(f"{p[1]} : {p[0]}")
            continue
        m = re.match(r"^(\w+)\s*\{$", b)
        if m: kini = m.group(1); atribut.setdefault(kini, []); simpul.setdefault(kini, None); continue
        m = REL.match(b)
        if not m: continue
        a, kiri, kanan, c, lab = m.groups()
        simpul.setdefault(a, None); simpul.setdefault(c, None)
        sisi.append((a, c, f"{lab.strip().strip(chr(34)).replace('_', ' ')} ({KARD.get(kiri, kiri)} : {KARD.get(kanan, kanan)})"))
    for k in simpul:
        simpul[k] = (_nama(k) + ("\n" + "\n".join(atribut[k]) if atribut.get(k) else ""), "[")
    return "TB", simpul, sisi, {}


def tabel(d, simpul, sisi):
    """Diagram ER sebagai dua tabel: entitas beserta atributnya, dan hubungan antar entitas dengan kardinalitasnya."""
    kep = lambda *h: [[d.para_xml([(x, {"b": True})])] for x in h]
    ent = [kep("Entitas", "Atribut")]
    for lab, _ in simpul.values():
        nama, *attr = lab.split("\n")
        ent.append([[d.para_xml([(nama, {"b": True})])], [d.para_xml([(x, {"kode": True})]) for x in attr] or [d.para_xml([("(atribut tidak dirinci)", {"i": True, "warna": "7A7399"})])]])
    rel = [kep("Entitas", "Hubungan", "Entitas terkait", "Kardinalitas")]
    nm = lambda k: simpul[k][0].split("\n")[0]
    for a, c, lab in sisi:
        m = re.match(r"^(.*) \((.*) : (.*)\)$", lab)
        teks, kiri, kanan = m.groups() if m else (lab, "", "")
        rel.append([[d.para_xml([(nm(a), {})])], [d.para_xml([(teks, {"i": True})])], [d.para_xml([(nm(c), {})])], [d.para_xml([(f"{kiri} : {kanan}", {})])]])
    legenda = "Kardinalitas dibaca dari entitas pertama ke entitas kedua: 1 = tepat satu, 0..1 = nol atau satu, 0..N = nol sampai banyak, 1..N = satu sampai banyak."
    return [d.tabel_xml(ent, [3, 7]), d.para_xml([], jarak=(0, 80)), d.tabel_xml(rel, [3, 3, 3, 2]), d.para_xml([(legenda, {"kecil": True, "warna": "7A7399"})])]
