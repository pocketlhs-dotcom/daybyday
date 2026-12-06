# 오늘의 말씀 목록(js/bible.js rotation) 확인: 365개 · 장절이 실제로 있는지 · 중복 · 같은 책이 이틀 안에 다시 나오는지
# 절 수는 공개 KJV JSON(개역개정과 장절 번호가 같음)으로 봅니다. 본문은 앱에 넣지 않습니다.
# 실행: python3 tools-src/qa/verse_check.py [kjv.json 경로]   (경로가 없으면 내려받음)
import json, os, re, sys, urllib.request
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
IDS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
URL = 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json'
raw = open(sys.argv[1], encoding='utf-8-sig').read() if len(sys.argv) > 1 else urllib.request.urlopen(URL, timeout=30).read().decode('utf-8-sig')
kjv = {i: b['chapters'] for i, b in zip(IDS, json.loads(raw))}
src = open(os.path.join(ROOT, 'js', 'bible.js'), encoding='utf-8').read()
body = src[src.index('const rotation = ['):]
body = body[:body.index('];')]
refs = re.findall(r"\['(\w+)',(\d+),'(\d+)(?:-(\d+))?'\]", body)
bad, seen = [], set()
for b, c, v1, v2 in refs:
    c, v1, v2 = int(c), int(v1), int(v2 or v1)
    if b not in kjv or c > len(kjv[b]) or v1 > v2 or v2 > len(kjv[b][c - 1]): bad.append(f'없는 장절 {b} {c}:{v1}-{v2}')
    if (b, c, v1) in seen: bad.append(f'중복 {b} {c}:{v1}')
    seen.add((b, c, v1))
near = [i for i in range(2, len(refs)) if refs[i][0] in (refs[i - 1][0], refs[i - 2][0])]
print(f'구절 {len(refs)}개 · 문제 {len(bad)} · 같은 책 이틀 안 {len(near)}')
for x in bad: print(' ', x)
ok = len(refs) == 365 and not bad and not near
print('통과' if ok else '실패')
sys.exit(0 if ok else 1)
