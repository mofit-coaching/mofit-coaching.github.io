#!/usr/bin/env python3
"""Give the 622-barcode rows their real category from OFF's `categories` field.

Only touches rows this pipeline inserted (source = the 622 label) that still sit
in the generic bucket. No nutrition value is read or written.
"""
import json, os, sys
import psycopg2
from apply import OFF_CAT, DSN, DATA

GEN = "منتجات سوبر ماركت متنوعة"


def cat_of(p):
    for tag in (p.get("categories_tags") or p.get("categories") or []):
        t = tag.lower()
        for key, val in OFF_CAT:
            if key in t:
                return val
    return GEN


def main():
    prods = json.load(open(os.path.join(DATA, "off_622.json"), encoding="utf-8"))["products"]
    groups = {}
    for p in prods:
        c = str(p.get("code") or "")
        if c:
            groups.setdefault(cat_of(p), []).append(c)
    conn = psycopg2.connect(DSN)
    cur = conn.cursor()
    total = 0
    for cat, codes in groups.items():
        if cat == GEN:
            continue
        cur.execute("""update foods set category=%s
                       where barcode = any(%s) and category=%s
                         and source like 'Open Food Facts – باركود مصري%%'""",
                    (cat, codes, GEN))
        total += cur.rowcount
        print("%-32s %d rows" % (cat, cur.rowcount))
    conn.commit()
    print("recategorised %d rows" % total)
    cur.execute("select category, count(*) from foods where source like 'Open Food Facts – باركود مصري%%' group by 1 order by 2 desc")
    for r in cur.fetchall():
        print("  %-34s %d" % r)


if __name__ == "__main__":
    main()
