#!/usr/bin/env python3
"""Text-format nutrition panel extraction (no <table> needed).

Handles the two shapes Egyptian brand sites use:
  Arabic:  "القيم الغذائية لكل 100 جم ... الطاقة 103 سعرات حرارية الدهون الكلية 5.4 جم ..."
  English: "Nutrition Facts Serving size 100 g Calories 23 Total fat 0.4 g ..."

Only returns a panel when the basis is known: a per-100 statement near the panel,
or a serving size in grams on the same page (then converted). Never guesses.
"""
import re

AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")

HEAD = re.compile(r"(nutrition facts|nutritional (?:values|information|facts)|القيم الغذائية|حقائق التغذية|المعلومات الغذائية|القيمة الغذائية)", re.I)

# label -> field. Order matters: more specific first.
LBL = [
    ("sat_fat_g", [r"الدهون\s*المشبعة", r"دهون\s*مشبعة", r"saturat"]),
    ("trans_fat_g", [r"الدهون\s*المتحولة", r"trans\s*fat"]),
    ("sugar_g", [r"السكريات(?:\s*الكلية)?", r"سكريات(?:\s*كلية)?", r"total\s*sugars?", r"\bsugars?\b"]),
    ("fiber_g", [r"الألياف(?:\s*الغذائية)?", r"الياف", r"dietary\s*fib(?:re|er)", r"\bfib(?:re|er)\b"]),
    ("protein", [r"البروتين", r"بروتين", r"\bprotein\b"]),
    ("carbs", [r"الكربوهيدرات(?:\s*الكلية)?", r"كربوهيدرات", r"total\s*carbohydrate", r"carbohydrate", r"\bcarbs?\b"]),
    ("fat", [r"الدهون\s*الكلية", r"إجمالي\s*الدهون", r"total\s*fat", r"الدهون", r"دهون", r"\bfat\b"]),
    ("salt_g", [r"\bsalt\b", r"\bملح\b", r"الملح"]),
    ("sodium_mg", [r"sodium", r"صوديوم"]),
    ("kcal", [r"الطاقة", r"طاقة", r"سعرات\s*حرارية", r"السعرات\s*الحرارية", r"calories", r"\benergy\b", r"\bkcal\b"]),
]

NUM = r"(\d+(?:[.,]\d+)?)"


def _norm(t):
    return re.sub(r"\s+", " ", t.translate(AR))


def _unit_after(rest):
    m = re.match(r"\s*(kcal|kj|كيلو\s*كالوري|كيلوجول|mg|ملجم|مجم|mg|g|جم|غرام|grams?|ml|مل)\b", rest, re.I)
    if not m:
        return None
    u = m.group(1).lower()
    if u in ("kcal", "كيلو كالوري"):
        return "kcal"
    if u in ("kj", "كيلوجول"):
        return "kj"
    if u in ("mg", "ملجم", "مجم"):
        return "mg"
    if u in ("g", "جم", "غرام", "gram", "grams"):
        return "g"
    if u in ("ml", "مل"):
        return "ml"
    return None


def extract(text):
    """(values dict, basis str) or (None, None)."""
    t = _norm(text)
    m = HEAD.search(t)
    if not m:
        return None, None
    seg = t[m.start(): m.start() + 1600]
    basis = None
    if re.search(r"(per|/)\s*100\s*(g|ml|gram)", seg, re.I) or re.search(r"(لكل|في|/)\s*100\s*(جم|جرام|مل|غرام)", seg):
        basis = "per100"
    else:
        sm = re.search(r"(serv(?:ing)?\s*size|حجم\s*الحصة|وزن\s*الحصة)[^0-9]{0,20}" + NUM + r"\s*(g|ml|جم|مل)", seg, re.I)
        if sm and sm.group(2) in ("g", "جم") and float(sm.group(1).replace(",", ".")) > 0:
            basis = "serving:%s" % sm.group(1)
        else:
            return None, None
    vals = {}
    for field, pats in LBL:
        for p in pats:
            for mm in re.finditer(p, seg, re.I):
                rest = seg[mm.end(): mm.end() + 45]
                nm = re.match(r"[\s:：]*" + NUM, rest)
                if not nm:
                    continue
                v = float(nm.group(1).replace(",", "."))
                u = _unit_after(rest[nm.end():])
                # energy must be energy
                if field == "kcal":
                    if u == "kj":
                        v = round(v / 4.184, 1)
                    elif u not in ("kcal", None):
                        continue
                    if v > 950:          # a per-100 g food cannot exceed 900 kcal
                        continue
                if field == "sodium_mg":
                    if u == "g":
                        v = round(v * 1000, 1)
                    elif u is None and v < 25:
                        v = round(v * 1000, 1)
                if field in ("salt_g", "sat_fat_g", "sugar_g", "fiber_g", "fat", "carbs", "protein"):
                    if u == "mg":
                        v = round(v / 1000, 3)
                    elif u == "kj" or u == "kcal":
                        continue
                    if v > 100:
                        continue
                if field == "salt_g" and u is None and v > 40:
                    v = round(v / 1000, 3)
                if field not in vals:
                    vals[field] = v
                break
            if field in vals:
                break
    if len(vals) < 3 or "kcal" not in vals:
        return None, None
    if basis.startswith("serving:"):
        sw = float(basis.split(":")[1].replace(",", "."))
        vals = {k: round(v * 100.0 / sw, 2) for k, v in vals.items()}
        basis = "serving→100g (%s g)" % sw
    return vals, basis


if __name__ == "__main__":
    import sys, urllib.request
    UA = {"User-Agent": "Mozilla/5.0 Chrome/122", "Accept-Language": "ar,en"}
    for u in sys.argv[1:]:
        h = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25).read().decode("utf-8", "replace")
        h = re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S)
        txt = re.sub(r"<[^>]+>", " ", h)
        v, b = extract(txt)
        print(u, b, v)
