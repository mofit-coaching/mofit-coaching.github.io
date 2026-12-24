"""Fetch OFF ingredients + additive tags for every barcode we hold.

Resumable: skips codes already present in the output file. Batches 100 codes per
request against the OFF search endpoint (fields only, no full product payload).

Usage: python3 fetch_off_ingredients.py [seconds]
"""
import json, os, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data', 'off_ingredients.jsonl')
UA = 'MOFIT-fooddb/1.0 (research; contact: mohammed)'
FIELDS = 'code,additives_tags,ingredients_text,ingredients_analysis_tags'


def load_done():
    done = set()
    if os.path.exists(OUT):
        for line in open(OUT, encoding='utf-8'):
            try:
                done.add(json.loads(line)['code'])
            except Exception:
                pass
    return done


def main():
    budget = float(sys.argv[1]) if len(sys.argv) > 1 else 100.0
    codes = [c.strip() for c in open('/tmp/codes_all.txt') if c.strip()]
    done = load_done()
    todo = [c for c in codes if c not in done]
    print('codes', len(codes), 'done', len(done), 'todo', len(todo))
    t0 = time.time()
    got = 0
    with open(OUT, 'a', encoding='utf-8') as fh:
        for i in range(0, len(todo), 100):
            if time.time() - t0 > budget:
                print('budget reached')
                break
            batch = todo[i:i + 100]
            q = urllib.parse.urlencode({'code': ','.join(batch), 'fields': FIELDS, 'page_size': 100})
            url = 'https://world.openfoodfacts.org/api/v2/search?' + q
            data = None
            for attempt in range(3):
                try:
                    req = urllib.request.Request(url, headers={'User-Agent': UA})
                    with urllib.request.urlopen(req, timeout=40) as r:
                        data = json.loads(r.read().decode('utf-8'))
                    break
                except Exception as e:
                    print('batch retry', i, attempt, str(e)[:80])
                    time.sleep(3 + 3 * attempt)
            if data is None:
                continue
            seen = set()
            for p in data.get('products', []):
                c = p.get('code')
                if not c or c in seen:
                    continue
                seen.add(c)
                fh.write(json.dumps({'code': c,
                                     'additives_tags': p.get('additives_tags') or [],
                                     'ingredients_text': p.get('ingredients_text') or '',
                                     'ingredients_analysis_tags': p.get('ingredients_analysis_tags') or []},
                                    ensure_ascii=False) + '\n')
                got += 1
            for c in batch:            # mark misses so they are not retried forever
                if c not in seen:
                    fh.write(json.dumps({'code': c, 'additives_tags': [], 'ingredients_text': '',
                                         'ingredients_analysis_tags': [], 'absent': True},
                                        ensure_ascii=False) + '\n')
            fh.flush()
            time.sleep(1.2)
    print('wrote', got, 'rows; elapsed', round(time.time() - t0, 1))


if __name__ == '__main__':
    main()
