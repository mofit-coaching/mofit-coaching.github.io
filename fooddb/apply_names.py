#!/usr/bin/env python3
"""Arabise the names of the packaged rows added on Dec 20.

Reads data/name_ar_batch*.json  {"<english name>": "<arabic name>"} and renames
only rows this pipeline inserted, only where the stored name still equals the
mapping key. Every rename is logged in food_fill_undo (field = name).
"""
import glob, json, os, re
import psycopg2, psycopg2.extras
from apply import DSN, DATA

MINE = """(source like 'Open Food Facts – باركود مصري%' or (id >= 6442 and source in ('Wadi El Nile','IamDieter')))"""


def main():
    def key(s):
        s = (s or "").replace("\u2019", "'").replace("\u2018", "'").replace("\u00a0", " ")
        return re.sub(r"\s+", " ", s).strip().lower()

    m = {}
    for f in sorted(glob.glob(os.path.join(DATA, "name_ar_batch*.json"))):
        m.update({key(k): v.strip() for k, v in json.load(open(f, encoding="utf-8")).items()})
    print("mapping entries: %d" % len(m))
    conn = psycopg2.connect(DSN)
    cur = conn.cursor()
    cur.execute("select id, name from foods where " + MINE)
    rows = cur.fetchall()
    todo = [(i, n, m[key(n)]) for i, n in rows if n and key(n) in m and m[key(n)] != n.strip()]
    print("rows to rename: %d" % len(todo), flush=True)
    if todo:
        cur.execute("create temp table _rn(food_id bigint, old_name text, new_name text) on commit drop")
        psycopg2.extras.execute_values(cur, "insert into _rn values %s", todo, page_size=500)
        cur.execute("""
            with u as (
              update foods f set name = r.new_name
              from _rn r
              where f.id = r.food_id and f.name = r.old_name
              returning f.id, r.old_name, r.new_name
            )
            insert into food_fill_undo(food_id, field, old_value, new_value, source_url)
            select id, 'name', old_name, new_name, 'Arabised name (Instinct)' from u
        """)
        print("renamed:", cur.rowcount, flush=True)
    conn.commit()
    cur.execute("select count(*) from foods where " + MINE + " and name ~ '[\u0600-\u06FF]'")
    print("arabic-named rows now:", cur.fetchone()[0])
    cur.execute("select count(*) from foods where " + MINE)
    print("total my rows:", cur.fetchone()[0])


if __name__ == "__main__":
    main()
