"""DAY BY DAY · 식단 검색용 가공식품 DB (공공데이터포털 '통합식품영양성분정보(가공식품)' CSV → data/foods-p-<해시>.txt + data/foods-p.json)
쓰는 법: python3 tools-src/foods_p.py <가공식품.csv>
- 원본(약 137MB · 33만 줄)은 저장소에 올리지 않아요. 이름 · 업체 · 1회 섭취참고량 · kcal · 탄단지(100g 기준, 정수)만 남기고 같은 이름은 하나로
- 한 줄 = 이름 \t 업체 \t 한 번 먹는 양 g(한 봉 · 한 병, 큰 포장은 1회 섭취참고량 · 모르면 0) \t kcal \t 탄 \t 단 \t 지
- 파일 이름에 내용 해시를 붙여서, 바뀔 때만 기기가 새로 받아요(앱 버전을 올려도 다시 받지 않음 · sw.js 의 dbd-data 저장본)"""
import csv, hashlib, json, os, re, sys

src = sys.argv[1]
os.makedirs('data', exist_ok=True)
def num(v):
    m = re.search(r'-?\d+(?:\.\d+)?', (v or '').replace(',', ''))
    return float(m.group()) if m else None
def grams(v):
    m = re.search(r'(\d+(?:\.\d+)?)\s*(g|ml|mL|㎖)', (v or '').replace(',', ''))
    return float(m.group(1)) if m else 0
NONE = {'', '해당없음'}
CORP = re.compile(r'^\(?주식회사\)?\s*|\s*주식회사$|^\(주\)\s*|\s*\(주\)$|^㈜\s*|\s*㈜$|^\(유\)\s*|\s*\(유\)$|^유한회사\s*|\s*유한회사$|^농업회사법인\s*|^영농조합법인\s*')
rows, date = [], ''
with open(src, encoding='utf-8-sig', newline='') as fh:
    for r in csv.DictReader(fh):
        name = re.sub(r'\s+', ' ', (r.get('식품명') or '').replace('﻿', '').replace('\t', ' ')).strip().lstrip('？?').strip()
        kcal = num(r.get('에너지(kcal)'))
        if not name or kcal is None:
            continue
        k = 100 / (grams(r.get('영양성분함량기준량')) or 100)
        maker = next((x.strip() for x in (r.get('제조사명'), r.get('유통업체명'), r.get('수입업체명')) if x and x.strip() not in NONE), '')
        maker = CORP.sub('', maker).replace('\t', ' ').strip()
        # 한 봉 · 한 병(식품중량)이 있으면 그것을, 큰 포장(참고량의 3배 넘음)이면 1회 섭취참고량을
        ref, pack = grams(r.get('1회 섭취참고량')), grams(r.get('식품중량'))
        serve = pack if pack and (not ref or pack <= ref * 3) else ref or pack
        rows.append((name, maker, round(serve), round(kcal * k), round((num(r.get('탄수화물(g)')) or 0) * k), round((num(r.get('단백질(g)')) or 0) * k), round((num(r.get('지방(g)')) or 0) * k)))
        date = max(date, r.get('데이터기준일자') or '')
rows.sort(key=lambda x: x[0])
seen, out = set(), []
for x in rows:
    key = re.sub(r'\s', '', x[0])
    if key in seen:
        continue
    seen.add(key)
    out.append('\t'.join(str(v) for v in x))
text = '\n'.join(out)
h = hashlib.sha1(text.encode()).hexdigest()[:8]
for old in os.listdir('data'):
    if old.startswith('foods-p-') and old.endswith('.txt'):
        os.remove(os.path.join('data', old))
fn = f'foods-p-{h}.txt'
open(os.path.join('data', fn), 'w', encoding='utf-8').write(text)
meta = {'v': 1, 'at': date, 'n': len(out), 'file': fn, 'kb': len(text.encode()) // 1024, 'src': '식품의약품안전처 통합식품영양성분정보(가공식품) · 공공데이터포털'}
json.dump(meta, open('data/foods-p.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(rows), '줄 →', len(out), '개 ·', meta['kb'], 'KB →', fn)
