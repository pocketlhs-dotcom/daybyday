# 묵상 동작 시험: 질문 카드 · 칸마다 말로 쓰기(회고와 같은 코드) · 내 항목 · 카톡 글 붙여 넣기 · 복사 · 날짜별 보기 · 예전 다섯 질문 기록 · 받아쓰기는 가짜(FakeSR)
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/devo_test.py
from playwright.sync_api import sync_playwright
import os, sys, importlib.util
spec = importlib.util.spec_from_file_location('vt_fake', os.path.join(os.path.dirname(__file__), 'voice_test.py'))
FAKE = open(spec.origin, encoding='utf-8').read().split('FAKE = r"""', 1)[1].split('"""', 1)[0]
URL = 'http://localhost:8765/index.html#faith'
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

S = '[data-qa=devo]'
def emit(pg, lst): pg.evaluate('l => window.__rec[window.__rec.length - 1].emit(l)', lst)
def cls(pg, k): return pg.evaluate(f"document.querySelector('{S} .jq[data-k={k}]').className")
def val(pg, k): return pg.evaluate(f"document.querySelector('#jq-devo-{k}').value")
def last(pg): return pg.evaluate("(() => { const l = A.st().faith.devotions; return l[l.length - 1]; })()")
def count(pg): return pg.evaluate('A.st().faith.devotions.length')

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block')
    ctx.add_init_script(FAKE)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(800)
    pg.click('[data-act=faith-tab][data-v=devo]'); pg.wait_for_timeout(200)
    n0 = count(pg)

    pg.click('[data-act=devo-new]'); pg.wait_for_timeout(400)
    ok('기본 항목 4장 · 모두 접힘', pg.locator(f'{S} .jq').count() == 4 and pg.locator(f'{S} .jq.open').count() == 0)
    ok('진행 표시는 선택 항목 빼고 3개 중 0개', '3개 중 0개' in pg.inner_text(f'{S} .jq-saved'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    ok('아무것도 안 적고 닫으면 기록 안 생김', count(pg) == n0)

    pg.click('[data-act=devo-new]'); pg.wait_for_timeout(400)
    pg.click(f'{S} .jq[data-k=d2] .jq-pen'); pg.wait_for_timeout(100)
    ok('연필 → 그 카드만 펼침 · 커서', 'open' in cls(pg, 'd2') and pg.evaluate('document.activeElement.id') == 'jq-devo-d2')
    pg.keyboard.type('신실하신 분'); pg.wait_for_timeout(650)
    ok('적으면 체크 · 바로 기록 생김', 'has' in cls(pg, 'd2') and count(pg) == n0 + 1 and last(pg)['d2'] == '신실하신 분')
    ok('진행 표시 1개 적음 · 자동 저장됨', '1개 적음' in pg.inner_text(f'{S} .jq-saved') and '자동 저장됨' in pg.inner_text(f'{S} .jq-saved'))

    pg.click(f'{S} .jq[data-k=d3] .jq-mic'); pg.wait_for_timeout(120)
    c = cls(pg, 'd3')
    ok('막대 → 그 칸 펼침 · 받아쓰기 · 앞 카드 접힘', 'open' in c and 'rec' in c and 'open' not in cls(pg, 'd2'))
    emit(pg, ['사랑하라는 말씀']); pg.wait_for_timeout(100)
    ok('말한 내용이 그 칸에만', val(pg, 'd3') == '사랑하라는 말씀' and val(pg, 'd2') == '신실하신 분')
    pg.wait_for_timeout(1000)
    emit(pg, ['사랑하라는 말씀 다음']); pg.wait_for_timeout(900)
    ok('"다음" → 묵상의 다음 칸으로', 'rec' in cls(pg, 'd4') and val(pg, 'd3') == '사랑하라는 말씀', cls(pg, 'd4'))
    ok('글로 쓴 칸은 연필 · 말로 쓴 칸은 막대만 활성', pg.evaluate(f"document.querySelector('{S} .jq[data-k=d2]').dataset.how") == 't' and pg.evaluate(f"document.querySelector('{S} .jq[data-k=d3]').dataset.how") == 'v')
    pg.fill('#dv-p', '요한복음 15장  '); pg.wait_for_timeout(100)
    pg.click('.app-sheet .sh-foot [data-act=close-sheet]'); pg.wait_for_timeout(500)
    d = last(pg)
    ok('닫으면 받아쓰기 끝', not pg.evaluate("document.body.classList.contains('jq-voicing')"))
    ok('저장 모양 그대로 · 앞뒤 빈칸 정리', d['passage'] == '요한복음 15장' and d['d3'] == '사랑하라는 말씀' and [x['l'] for x in d['items']] == ['오늘의 마음에 닿은 구절', '느낀점', '삶에 적용할 점', '실천의 변화 (비전의 기도)'], str(d))
    ok('그 날짜 보기에 바로 보임', '요한복음 15장' in pg.inner_text('main') and '사랑하라는 말씀' in pg.inner_text('main'))

    pg.click('[data-act=devo-edit] >> nth=0'); pg.wait_for_timeout(400)
    ok('고치기 → 적은 칸은 체크로', pg.locator(f'{S} .jq.has').count() >= 1 and pg.locator('#dv-del').count() == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    # 예전 다섯 질문 기록은 그 질문 그대로
    leg = pg.evaluate("(() => { const d = A.st().faith.devotions.find(x => !x.items && x.q1 !== undefined); return d && [d.id, d.date]; })()")
    if leg:
        pg.evaluate("k => { A.ui.devoDate = k; A.render(); }", leg[1]); pg.wait_for_timeout(200)
        ok('예전 기록 읽기: 예전 질문 이름 그대로', '무엇인가?' in pg.inner_text('main'))
        pg.click(f'[data-act=devo-edit][data-id="{leg[0]}"]'); pg.wait_for_timeout(400)
        ok('예전 기록 고치기: 다섯 질문 카드 · 항목 버튼 없음', pg.locator(f'{S} .jq').count() == 5 and pg.locator('[data-act=dv-tpl]').count() == 0)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    # 카톡 글 붙여 넣기
    EX = "호세아 9장 완독\n\n4절\n이방 땅에서는, 주님께 포도주를 제물로\n부어드릴 수 없고\n\n[2] 느낀점\n\n주님을 의지하지 못하고\n진노하신다.\n\n[3] 적용점\n내 삶에 우상이 있는가?"
    day = pg.evaluate("A.D.addDays(A.D.today(), -9)")
    pg.evaluate("k => { A.ui.devoDate = k; A.render(); }", day); pg.wait_for_timeout(200)
    n1 = count(pg)
    pg.click('.sec [data-act=dv-paste]'); pg.wait_for_timeout(300)
    ok('붙여 넣기 날짜 = 고른 날', pg.input_value('#dp-d') == day)
    pg.evaluate("t => { navigator.clipboard.readText = () => Promise.reject(new Error('no')); }", EX)
    pg.click('#dp-clip'); pg.wait_for_timeout(200)
    ok('붙여 넣기 아이콘: 막히면 안내하고 칸에 커서', pg.evaluate("document.activeElement.id") == 'dp-t' and '길게 눌러' in pg.inner_text('.toasts'))
    pg.evaluate("t => { navigator.clipboard.readText = () => Promise.resolve(t); }", EX)
    pg.click('#dp-clip'); pg.wait_for_timeout(200)
    ok('붙여 넣기 아이콘: 복사해 둔 글이 칸에 · 바로 미리 보기', pg.input_value('#dp-t') == EX and '호세아 9장 완독' in pg.inner_text('#dp-prev'))
    pv = pg.inner_text('#dp-prev')
    ok('미리 보기: 본문 · 첫 머리말 앞 구절은 [1]로', '호세아 9장 완독' in pv and '4절' in pv)
    pg.click('#dp-ok'); pg.wait_for_timeout(600)
    d = last(pg)
    ok('나눠 담기 · 줄바꿈 그대로 · 이름 달라도 번호로', count(pg) == n1 + 1 and d['date'] == day and d['passage'] == '호세아 9장 완독' and d['d1'] == '4절\n이방 땅에서는, 주님께 포도주를 제물로\n부어드릴 수 없고' and d['d2'] == '주님을 의지하지 못하고\n진노하신다.' and d['d3'] == '내 삶에 우상이 있는가?', str(d))
    ok('가져온 뒤 바로 고치기 시트', pg.locator(f'{S} .jq.has').count() == 3)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    pg.click('.sec [data-act=dv-paste]'); pg.wait_for_timeout(300)
    pg.fill('#dp-t', '그냥 한 줄 메모'); pg.click('#dp-ok'); pg.wait_for_timeout(400)
    ok('같은 날에 붙이면 덮어쓰기 전에 물어봄', pg.locator('#cf-ok').count() == 1)
    pg.click('#cf-ok'); pg.wait_for_timeout(600)
    d = last(pg)
    ok('형식을 못 알아보면 첫 항목에 통째로 · 기록은 하나로', d['d1'] == '그냥 한 줄 메모' and count(pg) == n1 + 1, str(d))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    # 카톡 글로 복사 (같은 모양)
    out = pg.evaluate("(() => { const d = A.st().faith.devotions.find(x => x.passage === '요한복음 15장'); window.__copied = ''; navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; A.ui.devoDate = d.date; A.render(); return d.id; })()")
    pg.wait_for_timeout(200)
    pg.click(f'[data-act=dv-copy][data-id="{out}"]'); pg.wait_for_timeout(200)
    cp = pg.evaluate('window.__copied')
    ok('복사: 본문 줄 · [n] 항목 이름 · 내용 (빈 항목은 뺌)', cp.startswith('요한복음 15장\n\n[2] 느낀점\n신실하신 분\n\n[3] 삶에 적용할 점\n사랑하라는 말씀'), repr(cp[:90]))

    # 항목 고치기
    pg.click('.sec [data-act=devo-new]'); pg.wait_for_timeout(300)
    pg.click('[data-act=dv-tpl]'); pg.wait_for_timeout(300)
    pg.fill('.dt-row[data-i="2"] input[data-dt=l]', '적용점')
    pg.click('.dt-row[data-i="3"] button[data-dt=del]')
    pg.click('#dt-ok'); pg.wait_for_timeout(500)
    ok('항목 이름 바꾸기 · 빼기 → 새 묵상에 반영', pg.locator(f'{S} .jq').count() == 3 and '적용점' in pg.inner_text(S))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    d = pg.evaluate("A.st().faith.devotions.find(x => x.passage === '요한복음 15장')")
    ok('지난 묵상은 그때 항목 그대로', [x['l'] for x in d['items']][2] == '삶에 적용할 점')

    pg.goto('http://localhost:8765/index.html#journal'); pg.wait_for_timeout(500)
    pg.click('[data-qa=journal] .jq[data-k=grateful] .jq-pen'); pg.keyboard.type('회고'); pg.wait_for_timeout(650)
    ok('회고는 그대로', 'has' in pg.evaluate("document.querySelector('[data-qa=journal] .jq[data-k=grateful]').className") and '1' in pg.inner_text('#j-saved'))
    ok('페이지 오류 없음', not errs, '; '.join(errs))
    b.close()
print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
