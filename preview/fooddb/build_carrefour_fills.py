"""Turn Carrefour PDP captures into conservative fill proposals.

Input : /tmp/carrefour_pdp.json  [{u, bc, ti, br}]
Output: data/carrefour_fills.json [{food_id, barcode, field, old, value, source_url}]
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data', 'carrefour_fills.json')
AR = re.compile(r'[\u0600-\u06FF]')
NUM = r'(\d+(?:[.,]\d+)?)'
# a single printed weight, nothing else: "500 جرام", "1 كجم", "٢٥٠ جم"
ONE_W = re.compile(r'(?<![\d.,])' + NUM + r'\s*(كجم|كيلو\s*جرام|كيلوجرام|جرام|جم|غرام)\b')
MULTI = re.compile(r'عدد\s*\d|\d+\s*(علبة|علب|عبوة|قطعة|كيس|أكياس|زجاجة|برطمان|باكيت|حبة|شريط)|(×|\bx\b)\s*\d+|\d+\s*(×|\bx\b)\s*\d+')
SIZE_ANY = re.compile(r'(?<![\d.,])' + NUM + r'\s*(كجم|كيلو\s*جرام|كيلوجرام|جرام|جم|غرام|مل|مللي|لتر|لترات)\b', re.I)


def parse_grams(title):
    """Only a single unambiguous gram weight; a pack count disqualifies the title."""
    if not title or MULTI.search(title):
        return None
    hits = ONE_W.findall(title)
    if len(hits) != 1:
        return None
    n, unit = hits[0]
    n = float(n.replace(',', '.'))
    if unit in ('كجم', 'كيلوجرام') or unit.startswith('كيلو'):
        n *= 1000
    return int(round(n)) if n > 0 else None


def clean_name(title):
    """Drop size / pack segments from the Arabic title; keep the product words."""
    parts = [p.strip() for p in re.split(r'\s+[-–|]\s+|\s*[-–]\s*', title or '') if p.strip()]
    keep = []
    for p in parts:
        if SIZE_ANY.search(p) or MULTI.search(p):
            continue
        keep.append(p)
    name = ' - '.join(keep).strip()
    return name if len(name) >= 3 and AR.search(name) else None


def main():
    pdp = json.load(open('/tmp/carrefour_pdp.json', encoding='utf-8'))
    by_bc = {}
    for r in pdp:
        if not r.get('bc') or not r.get('ti'):
            continue
        by_bc.setdefault(r['bc'], []).append(r)
    # one capture per barcode only when all captures agree on the title
    clean = {}
    for bc, rs in by_bc.items():
        titles = {r['ti'] for r in rs}
        if len(titles) == 1:
            clean[bc] = rs[0]
    rows = []
    for line in open('/tmp/gap.tsv', encoding='utf-8'):
        p = line.rstrip('\n').split('\\t')
        if len(p) < 6:
            continue
        fid, bc, brand, name, pkg, unit = p
        r = clean.get(bc)
        if not r:
            continue
        title = r['ti']
        if not AR.search(name):
            nn = clean_name(title)
            if nn and nn != name:
                rows.append({'food_id': int(fid), 'barcode': bc, 'field': 'name',
                             'old': name, 'value': nn, 'source_url': r['u']})
        if pkg == '' and (unit in ('', 'جم', 'g', 'جرام')):
            g = parse_grams(title)
            if g and 5 <= g <= 20000:
                rows.append({'food_id': int(fid), 'barcode': bc, 'field': 'package_g',
                             'old': None, 'value': g, 'source_url': r['u']})
    json.dump(rows, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('pdp captures', len(pdp), 'barcodes', len(clean), 'fills', len(rows),
          'name', sum(1 for x in rows if x['field'] == 'name'),
          'package_g', sum(1 for x in rows if x['field'] == 'package_g'))


if __name__ == '__main__':
    main()
