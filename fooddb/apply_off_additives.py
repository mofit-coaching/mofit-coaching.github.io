"""Write OFF-derived additive rows into food_additives, with provenance.

Nothing is overwritten: existing (food_id, e_number) pairs are kept, and each
insert is logged in food_fill_undo (field='food_additives', old NULL, new
e_number, source_url = the OFF product page) so the whole pass can be undone.

Bulk path: one temp table, one INSERT ... ON CONFLICT, one undo INSERT.
"""
import json, os, sys
import psycopg2
from psycopg2.extras import execute_values

HERE = os.path.dirname(os.path.abspath(__file__))
ROWS = os.path.join(HERE, 'data', 'off_additives.json')


def main():
    dry = '--dry' in sys.argv
    rows = json.load(open(ROWS, encoding='utf-8'))
    vals = [(r['food_id'], r['e_number'], r['source_url']) for r in rows]
    conn = psycopg2.connect(os.environ['MOFIT_DSN'])
    with conn.cursor() as cur:
        cur.execute("create temp table _new (food_id bigint, e_number text, source_url text) on commit drop;")
        execute_values(cur, "insert into _new (food_id, e_number, source_url) values %s", vals, page_size=500)
        cur.execute("""
            with ins as (
              insert into food_additives(food_id, e_number)
              select food_id, e_number from _new
              on conflict do nothing
              returning food_id, e_number
            )
            insert into food_fill_undo(food_id, field, old_value, new_value, source_url)
            select ins.food_id, 'food_additives', null, ins.e_number, n.source_url
            from ins join _new n using (food_id, e_number)
        """)
        added = cur.rowcount or 0
    if dry:
        conn.rollback()
    else:
        conn.commit()
    print('dry' if dry else 'applied', 'additive rows inserted', added)
    conn.close()


if __name__ == '__main__':
    main()
