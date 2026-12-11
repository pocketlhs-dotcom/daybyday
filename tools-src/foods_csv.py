"""DAY BY DAY · 식단 검색용 식품 DB 만들기 (공공데이터포털 CSV → data/foods.json)
쓰는 법: python3 tools-src/foods_csv.py <전국통합식품영양성분정보_음식_표준데이터.csv> [data/foods.json]
- CSV 는 CP949(공공데이터포털 기본) 또는 UTF-8 둘 다 읽어요
- 한 줄 = [이름, 분류, 1회 제공량(g·ml, 모르면 0), kcal, 탄수화물, 단백질, 지방, 업체(없으면 생략)] · 영양값은 100g(ml) 기준
- '종류_이름' 꼴은 '종류 · 이름'으로 보여요 (예: '닭튀김 · 닭가슴살')"""
import csv, io, json, re, sys, datetime

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else 'data/foods.json'
raw = open(src, 'rb').read()
for enc in ('utf-8-sig', 'cp949'):
    try:
        text = raw.decode(enc); break
    except UnicodeDecodeError:
        continue
rows = list(csv.DictReader(io.StringIO(text)))

def num(v):
    m = re.search(r'-?\d+(?:\.\d+)?', (v or '').replace(',', ''))
    return float(m.group()) if m else None

def grams(v):
    m = re.search(r'(\d+(?:\.\d+)?)\s*(g|ml|mL)', (v or '').replace(',', ''))
    return float(m.group(1)) if m else 0

def r1(v):
    return 0 if v is None else (int(round(v)) if abs(v - round(v)) < 0.05 else round(v, 1))

NONE = {'', '해당없음'}
f, seen = [], set()
for r in rows:
    name = (r.get('식품명') or '').strip()
    kcal = num(r.get('에너지(kcal)'))
    if not name or kcal is None:
        continue
    basis = grams(r.get('영양성분함량기준량')) or 100
    k = 100 / basis
    cat = (r.get('대표식품명') or r.get('식품대분류명') or '').strip()
    name = ' · '.join(x.strip() for x in name.split('_') if x.strip())
    serve = grams(r.get('식품중량')) or grams(r.get('1인(회)분량 참고량'))
    maker = (r.get('업체명') or '').strip()
    row = [name, cat, r1(serve), r1(kcal * k), r1((num(r.get('탄수화물(g)')) or 0) * k), r1((num(r.get('단백질(g)')) or 0) * k), r1((num(r.get('지방(g)')) or 0) * k)]
    if maker not in NONE:
        row.append(maker)
    sig = (name, maker, row[3], row[2])
    if sig in seen:
        continue
    seen.add(sig)
    f.append(row)
f.sort(key=lambda x: x[0])
date = max((r.get('데이터기준일자') or '' for r in rows), default='') or datetime.date.today().isoformat()
doc = {'v': 1, 'at': date, 'src': '식품의약품안전처 전국통합식품영양성분정보(음식) 표준데이터 · 공공데이터포털', 'n': len(f), 'f': f}
s = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
open(out, 'w', encoding='utf-8').write(s)
print(f'{len(f)}개 · {len(s.encode()) // 1024}KB → {out}')
