"""Turn OFF ingredient/additive data into food_additives rows.

Two kinds of evidence, both from the label text OFF holds:
  1. OFF's own additive tags (en:e330 ...), normalised to our E-number space;
  2. additive names (English or Arabic) matched inside the ingredient list,
     using our own additives dictionary.
Only E-numbers that exist in `additives` can be written (FK), and foods that
already carry additive rows are left alone.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data', 'off_additives.json')
SRC = os.path.join(HERE, 'data', 'off_ingredients.jsonl')

TAG = re.compile(r'^(?:[a-z]{2}:)?e\s?(\d{3})(?:[a-z]{0,3})$', re.I)
ENUM = re.compile(r'\bE\s?-?\s?(\d{3})(?!\d)', re.I)


def norm_tag(t):
    t = t.strip().lower()
    if t.startswith('en:'):
        t = t[3:]
    if not t.startswith('e'):
        return None
    m = re.match(r'e\s?(\d{3})', t)
    return 'E' + m.group(1) if m else None


def main():
    import subprocess
    # dictionary straight from the database
    dsn = os.environ['MOFIT_DSN']
    q = "select e_number, coalesce(name_en,''), coalesce(name_ar,''), coalesce(class_ar,'') from additives;"
    out = subprocess.run(['psql', dsn, '-At', '-F', '\\t', '-c', q], capture_output=True, text=True, check=True).stdout
    dict_en, dict_ar, cls = {}, {}, {}
    for line in out.splitlines():
        p = line.split('\\t')
        if len(p) < 4:
            continue
        e, en, ar, c = p[0], p[1], p[2], p[3]
        cls[e] = c
        if len(en) >= 6:
            dict_en[en.lower()] = e
        if len(ar) >= 6:
            dict_ar[ar] = e
    known = set(cls)

    foods = {}
    for line in open('/tmp/gap_foods.tsv', encoding='utf-8'):
        fid, bc = line.rstrip('\n').split('\\t')[:2]
        foods[bc] = int(fid)

    rows, missing = [], {}
    stats = {'tag': 0, 'name': 0, 'both': 0}
    for line in open(SRC, encoding='utf-8'):
        r = json.loads(line)
        bc = r['code']
        fid = foods.get(bc)
        if not fid:
            continue
        found, how = set(), None
        for t in r['additives_tags']:
            e = norm_tag(t)
            if not e:
                continue
            if e in known:
                found.add(e)
            else:
                missing[e] = missing.get(e, 0) + 1
        tag_hits = set(found)
        text = (r.get('ingredients_text') or '')
        low = text.lower()
        if text:
            for e in ENUM.findall(text):
                e = 'E' + e
                if e in known:
                    found.add(e)
            for en, e in dict_en.items():
                if en in low:
                    found.add(e)
            for ar, e in dict_ar.items():
                if ar in text:
                    found.add(e)
        if not found:
            continue
        if tag_hits and found - tag_hits:
            stats['both'] += 1
        elif tag_hits:
            stats['tag'] += 1
        else:
            stats['name'] += 1
        for e in sorted(found):
            rows.append({'food_id': fid, 'barcode': bc, 'e_number': e, 'class_ar': cls[e],
                         'source_url': 'https://world.openfoodfacts.org/product/%s' % bc})
    json.dump(rows, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    foods_n = len({r['food_id'] for r in rows})
    print('foods with evidence', foods_n, 'rows', len(rows), stats)
    print('top E-numbers missing from our dictionary:',
          sorted(missing.items(), key=lambda x: -x[1])[:12])


if __name__ == '__main__':
    main()
