"""개역한글(1961) 본문 → data/krv/<권 ID>.json (v268)

원본: github.com/bluesaurel/Korean-Bible-1961-KRV (커밋 2fdb91e7, bible_1961_krv.json)
  · 개역한글판은 저작권 보호 기간이 끝난 번역본이에요 (저작자 표시: 대한성서공회)
  · 글자는 한 자도 고치지 않고 그대로 옮겨요. 개역개정과 다른 표현도 고치지 않아요
쓰는 법: python3 tools-src/krv.py <원본 폴더>
검사: 66권 · 1,189장 · 31,102절, 권 순서와 장 수가 js/bible.js 와 같은지, 절 번호가 1부터 빠짐없는지, 빈 절이 없는지"""
import json, os, re, sys

src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
meta = re.findall(r"\['(\w+)','([^']+)','[^']*',(\d+)\]", open(os.path.join(root, 'js', 'bible.js'), encoding='utf-8').read())
EN = ('Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1Samuel 2Samuel 1Kings 2Kings 1Chronicles 2Chronicles Ezra Nehemiah Esther Job '
      'Psalms Proverbs Ecclesiastes SongofSolomon Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah '
      'Haggai Zechariah Malachi Matthew Mark Luke John Acts Romans 1Corinthians 2Corinthians Galatians Ephesians Philippians Colossians 1Thessalonians '
      '2Thessalonians 1Timothy 2Timothy Titus Philemon Hebrews James 1Peter 2Peter 1John 2John 3John Jude Revelation').split()
by = {b['book']: b for b in json.load(open(os.path.join(src, 'bible_1961_krv.json'), encoding='utf-8'))}
assert len(by) == len(meta) == len(EN) == 66, (len(by), len(meta))
books = [by[e] for e in EN]
out = os.path.join(root, 'data', 'krv'); os.makedirs(out, exist_ok=True)
total = 0
for (bid, name, nch), b in zip(meta, books):
    chs = b['chapters']
    assert [c['chapter'] for c in chs] == list(range(1, int(nch) + 1)), (bid, b['book'])
    rows = []
    for c in chs:
        vs = c['verses']
        assert [v['verse'] for v in vs] == list(range(1, len(vs) + 1)), (bid, c['chapter'])
        assert all(v['text'].strip() for v in vs), (bid, c['chapter'])
        rows.append([v['text'] for v in vs]); total += len(vs)
    with open(os.path.join(out, bid + '.json'), 'w', encoding='utf-8') as f:
        json.dump({'b': bid, 'v': '개역한글', 'c': rows}, f, ensure_ascii=False, separators=(',', ':'))
assert total == 31102, total
print('ok', total, '절')
