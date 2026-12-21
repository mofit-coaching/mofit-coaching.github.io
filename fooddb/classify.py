#!/usr/bin/env python3
"""Fill the generic category bucket from the product's own name (and brand).

Only a name that clearly says what the product is gets a category; anything
ambiguous stays in the generic bucket. Prints a dry-run table unless --apply.
"""
import re, sys
import psycopg2
from apply import DSN

GEN = "منتجات سوبر ماركت متنوعة"

RULES = [
    ("أجبان", [r"جبن", r"فيتا", r"شيدر", r"موزاريلا", r"قريش", r"رومي", r"براميلي", r"مثلثات", r"cheese", r"feta"]),
    ("مخبوزات وحبوب", [r"خبز", r"عيش", r"توست", r"مكرونة", r"أرز", r"نودلز", r"شوفان", r"كورن فليكس", r"حبوب", r"دقيق", r"جرانولا", r"bread", r"pasta", r"rice", r"noodles", r"oats", r"cereal"]),
    ("صوصات وإضافات", [r"صوص", r"كاتشب", r"مايونيز", r"مستردة", r"خل", r"مرقة", r"مكعب", r"معجون", r"مخلل", r"زيتون", r"هريسة", r"صلصة", r"sauce", r"ketchup", r"mayo", r"vinegar", r"paste", r"pickle", r"olive"]),
    ("سناكس", [r"شيبسي", r"رقائق", r"سناكس", r"بافس", r"فشار", r"مقرمشات", r"بريتزل", r"تورتيلا", r"ناتشو", r"chips", r"puffs", r"popcorn", r"crackers"]),
    ("حلويات", [r"شوكولاتة", r"بسكويت", r"كيك", r"كرواسون", r"ويفر", r"حلاوة", r"مربى", r"معمول", r"جيلي", r"كراميل", r"براوني", r"دونات", r"حلويات", r"كوكيز", r"chocolate", r"biscuit", r"cake", r"wafer", r"cookies", r"jam"]),
    ("بقوليات", [r"فول", r"عدس", r"حمص", r"فاصوليا", r"بسلة", r"beans", r"lentil", r"chickpea", r"peas"]),
    ("أسماك ومأكولات بحرية", [r"تونة", r"سلمون", r"جمبري", r"سمك", r"tuna", r"salmon", r"shrimp", r"fish"]),
    ("لحوم ودواجن", [r"دجاج", r"لحم", r"سجق", r"لانشون", r"برجر", r"كفتة", r"بسطرمة", r"ديك رومي", r"هوت دوج", r"chicken", r"beef", r"turkey", r"sausage", r"burger", r"kofta"]),
    ("مشروبات", [r"عصير", r"نكتار", r"مشروب", r"كولا", r"بيبسي", r"سفن أب", r"ميرندا", r"فيروز", r"شاي", r"قهوة", r"نسكافيه", r"كابتشينو", r"كركديه", r"مالت", r"صودا", r"juice", r"nectar", r"drink", r"cola", r"coffee", r"tea"]),
    ("مكسرات وبذور", [r"لوز", r"كاجو", r"فستق", r"بندق", r"مكسرات", r"سمسم", r"بذور", r"nuts", r"almond", r"cashew", r"pistachio", r"hazelnut", r"seeds"]),
    ("دهون وزيوت", [r"زيت", r"سمن نباتي", r"oil", r"ghee"]),
    ("بروتين", [r"واي", r"بروتين", r"كرياتين", r"protein", r"whey", r"creatine"]),
    ("بيض وألبان", [r"حليب", r"زبادي", r"لبن", r"رايب", r"قشطة", r"كريمة", r"سمن", r"زبدة", r"عيران", r"yogurt", r"milk", r"cream"]),
    ("خضروات", [r"بامية", r"ملوخية", r"سبانخ", r"خرشوف", r"خضار", r"باذنجان", r"بطاطس", r"بصل", r"ثوم", r"ذرة", r"okra", r"spinach", r"vegetable", r"potato", r"corn"]),
]

AR = "\u0621-\u064A"
PREFIX = r"(?:ال|بال|وال|كال|لل|و|ف)?"


def cat_of(name, brand):
    t = (" %s " % (name or "")).lower()
    b = (brand or "").lower()
    for cat, pats in RULES:
        for p in pats:
            pat = r"(?<![" + AR + r"])" + PREFIX + p + r"(?:ة|ه|ات|ين|ون)?(?![" + AR + r"])"
            if re.search(pat, name or "", re.I):
                return cat
    # brand-only hints, only when the brand is unambiguous
    if b in ("juhayna", "جهينة", "lamar", "lamar "):
        return "بيض وألبان"
    return GEN


def main():
    apply_ = "--apply" in sys.argv
    conn = psycopg2.connect(DSN)
    cur = conn.cursor()
    cur.execute("""select id, name, brand from foods
                   where category = %s and (source like 'Open Food Facts – باركود مصري%%'
                     or (id >= 6442 and source in ('Wadi El Nile','IamDieter')))""", (GEN,))
    rows = cur.fetchall()
    from collections import Counter, defaultdict
    plan = defaultdict(list)
    for fid, name, brand in rows:
        c = cat_of(name, brand)
        if c != GEN:
            plan[c].append((fid, name))
    print("generic rows:", len(rows), "-> classified:", sum(len(v) for v in plan.values()))
    for c, items in sorted(plan.items(), key=lambda kv: -len(kv[1])):
        print("  %-24s %4d  e.g. %s" % (c, len(items), ", ".join(n[:22] for _, n in items[:3])))
    if not apply_:
        print("dry run")
        return
    n = 0
    for c, items in plan.items():
        ids = [i for i, _ in items]
        cur.execute("update foods set category=%s where id = any(%s)", (c, ids))
        n += cur.rowcount
    conn.commit()
    print("updated", n, "rows")


if __name__ == "__main__":
    main()
