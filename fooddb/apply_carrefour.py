"""Fill empty fields on EXISTING rows from the Carrefour Egypt catalogue.

Rules:
  * only barcode-confirmed matches (Carrefour PDP barcode == our barcode);
  * only empty fields: name only when our name has no Arabic letters, package_g only when NULL;
  * nothing is ever overwritten blindly - the current value is part of the WHERE clause;
  * every write is logged in food_fill_undo with the Carrefour page as source_url;
  * no nutrition values are touched: Carrefour publishes none.

Usage: python3 apply_carrefour.py [--dry]
"""
import json, os, sys
import psycopg2

HERE = os.path.dirname(os.path.abspath(__file__))
FILLS = os.path.join(HERE, 'data', 'carrefour_fills.json')


def main():
    dry = '--dry' in sys.argv
    fills = json.load(open(FILLS, encoding='utf-8'))
    conn = psycopg2.connect(os.environ['MOFIT_DSN'])
    stats = {'name': 0, 'package_g': 0, 'missed': 0}
    with conn.cursor() as cur:
        for f in fills:
            field, fid, bc = f['field'], f['food_id'], f['barcode']
            if field == 'name':
                cur.execute("""
                    with u as (
                      update foods x set name = %s
                      where x.id = %s and x.name = %s and x.barcode = %s
                      returning x.id
                    )
                    insert into food_fill_undo(food_id, field, old_value, new_value, source_url)
                    select id, 'name', %s, %s, %s from u
                """, (f['value'], fid, f['old'], bc, f['old'], f['value'], f['source_url']))
            elif field == 'package_g':
                cur.execute("""
                    with u as (
                      update foods x set package_g = %s
                      where x.id = %s and x.package_g is null and x.barcode = %s
                      returning x.id
                    )
                    insert into food_fill_undo(food_id, field, old_value, new_value, source_url)
                    select id, 'package_g', null, %s, %s from u
                """, (f['value'], fid, bc, str(f['value']), f['source_url']))
            else:
                raise SystemExit('unknown field ' + field)
            if cur.rowcount and cur.rowcount > 0:
                stats[field] += 1
            else:
                stats['missed'] += 1
    if dry:
        conn.rollback()
    else:
        conn.commit()
    print('dry' if dry else 'applied', stats)
    conn.close()


if __name__ == '__main__':
    main()
