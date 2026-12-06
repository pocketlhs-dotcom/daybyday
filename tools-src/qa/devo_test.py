# 오늘의 묵상 '질문 카드 · 칸마다 말로 쓰기' 동작 시험 (회고와 같은 카드 · 받아쓰기 코드) · 받아쓰기는 가짜(FakeSR)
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
    ok('질문 카드 5장 · 모두 접힘', pg.locator(f'{S} .jq').count() == 5 and pg.locator(f'{S} .jq.open').count() == 0)
    ok('진행 표시 5개 중 0개', '5개 중 0개' in pg.inner_text(f'{S} .jq-saved'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    ok('아무것도 안 적고 닫으면 기록 안 생김', count(pg) == n0)

    pg.click('[data-act=devo-new]'); pg.wait_for_timeout(400)
    pg.click(f'{S} .jq[data-k=q2] .jq-pen'); pg.wait_for_timeout(100)
    ok('연필 → 그 카드만 펼침 · 커서', 'open' in cls(pg, 'q2') and pg.evaluate('document.activeElement.id') == 'jq-devo-q2')
    pg.keyboard.type('신실하신 분'); pg.wait_for_timeout(650)
    ok('적으면 체크 · 바로 기록 생김', 'has' in cls(pg, 'q2') and count(pg) == n0 + 1 and last(pg)['q2'] == '신실하신 분')
    ok('진행 표시 1개 적음 · 자동 저장됨', '1개 적음' in pg.inner_text(f'{S} .jq-saved') and '자동 저장됨' in pg.inner_text(f'{S} .jq-saved'))

    pg.click(f'{S} .jq[data-k=q3] .jq-mic'); pg.wait_for_timeout(120)
    c = cls(pg, 'q3')
    ok('막대 → 그 칸 펼침 · 받아쓰기 · 앞 카드 접힘', 'open' in c and 'rec' in c and 'open' not in cls(pg, 'q2'))
    emit(pg, ['사랑하라는 말씀']); pg.wait_for_timeout(100)
    ok('말한 내용이 그 칸에만', val(pg, 'q3') == '사랑하라는 말씀' and val(pg, 'q2') == '신실하신 분')
    pg.wait_for_timeout(1000)
    emit(pg, ['사랑하라는 말씀 다음']); pg.wait_for_timeout(900)
    ok('"다음" → 묵상의 다음 칸으로', 'rec' in cls(pg, 'q4') and val(pg, 'q3') == '사랑하라는 말씀', cls(pg, 'q4'))
    ok('글로 쓴 칸은 연필 · 말로 쓴 칸은 막대만 활성', pg.evaluate(f"document.querySelector('{S} .jq[data-k=q2]').dataset.how") == 't' and pg.evaluate(f"document.querySelector('{S} .jq[data-k=q3]').dataset.how") == 'v')
    pg.fill('#dv-p', '요한복음 15장  '); pg.wait_for_timeout(100)
    pg.click('.app-sheet .sh-foot [data-act=close-sheet]'); pg.wait_for_timeout(500)
    d = last(pg)
    ok('닫으면 받아쓰기 끝', not pg.evaluate("document.body.classList.contains('jq-voicing')"))
    ok('저장 모양 그대로 · 앞뒤 빈칸 정리', d['passage'] == '요한복음 15장' and d['q3'] == '사랑하라는 말씀' and set(d) <= {'id', 'date', 'passage', 'q1', 'q2', 'q3', 'q4', 'q5', 'via'}, str(d))
    ok('목록에 바로 보임', '요한복음 15장' in pg.inner_text('main'))

    pg.click('details.more summary >> nth=0'); pg.click('[data-act=devo-edit] >> nth=0'); pg.wait_for_timeout(400)
    ok('고치기 → 적은 칸은 체크로', pg.locator(f'{S} .jq.has').count() >= 1 and pg.locator('#dv-del').count() == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    pg.goto('http://localhost:8765/index.html#journal'); pg.wait_for_timeout(500)
    pg.click('[data-qa=journal] .jq[data-k=grateful] .jq-pen'); pg.keyboard.type('회고'); pg.wait_for_timeout(650)
    ok('회고는 그대로', 'has' in pg.evaluate("document.querySelector('[data-qa=journal] .jq[data-k=grateful]').className") and '1' in pg.inner_text('#j-saved'))
    ok('페이지 오류 없음', not errs, '; '.join(errs))
    b.close()
print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
