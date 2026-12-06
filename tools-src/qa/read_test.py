# 통독: 다 읽음 표시 · 모두 읽음 · 초기화 동작 시험
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/read_test.py
from playwright.sync_api import sync_playwright
import sys
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))
def toasts(pg):
    return pg.evaluate("[...document.querySelectorAll('#toasts .toast span')].map(s=>s.textContent).join(' | ')")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block')
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8765/index.html#faith'); pg.wait_for_timeout(900)
    # 민수기(NUM)를 일부만 읽은 상태로
    pg.evaluate("() => { const f = A.S.state.faith; f.read.NUM = {1:'2026-12-01', 2:'2026-12-02', 3:'2026-12-03'}; f.current = 'NUM'; A.ui.faithTab = 'read'; A.render(); }"); pg.wait_for_timeout(200)
    cnt = lambda: pg.evaluate("document.querySelectorAll('.chs button[aria-pressed=true]').length")
    ok('일부 읽음: 다 읽음 배지 없음', pg.query_selector('.bk-done') is None)
    ok('일부 읽음: 모두 읽음 · 초기화 켜짐', not pg.is_disabled('[data-act=ch-all]') and not pg.is_disabled('[data-act=ch-reset]'))
    ok('진도 문구', pg.text_content('.bk-meta') == '3/36장 · 장을 눌러 읽음 표시', pg.text_content('.bk-meta'))
    # 1 모두 읽음
    pg.click('[data-act=ch-all]'); pg.wait_for_timeout(200)
    ok('모두 읽음 → 36장 모두 표시', cnt() == 36, str(cnt()))
    ok('이미 읽은 장 날짜는 그대로', pg.evaluate("A.S.state.faith.read.NUM[1]") == '2026-12-01')
    ok('다 읽음 배지 · 문구', pg.query_selector('.bk-done') is not None and pg.text_content('.bk-meta') == '36/36장 · 다 읽은 책이에요')
    ok('다 읽으면 모두 읽음 아이콘 꺼짐', pg.is_disabled('[data-act=ch-all]'))
    ok('알림 + 되돌리기', '민수기 33장을 읽음으로 표시했어요' in toasts(pg) and pg.query_selector('#toasts .toast button') is not None, toasts(pg))
    nxt = pg.text_content('.bk .row .btn') if pg.query_selector('.bk .row .btn') else ''
    ok('다음 장 읽음 → 다음 책 버튼', nxt.startswith('다음 책 · '), nxt)
    ok('아래 목록 민수기 카드에 체크', pg.query_selector('.book[data-id=NUM] .bk-ok') is not None)
    pg.click('#toasts .toast button'); pg.wait_for_timeout(200)
    ok('되돌리기 → 3장으로', cnt() == 3, str(cnt()))
    # 2 초기화: 취소 → 그대로
    pg.click('[data-act=ch-reset]'); pg.wait_for_timeout(500)
    ok('초기화 확인 시트', pg.query_selector('.app-sheet #cf-ok.btn--danger') is not None and '3장' in pg.text_content('.app-sheet'), pg.text_content('.app-sheet h4') if pg.query_selector('.app-sheet h4') else '')
    pg.click('.app-sheet [data-act=close-sheet] >> nth=-1'); pg.wait_for_timeout(500)
    ok('취소하면 그대로', cnt() == 3)
    # 확인 → 지움 → 되돌리기
    pg.click('[data-act=ch-reset]'); pg.wait_for_timeout(500); pg.click('#cf-ok'); pg.wait_for_timeout(400)
    ok('초기화 → 0장 · 초기화 아이콘 꺼짐', cnt() == 0 and pg.is_disabled('[data-act=ch-reset]') and pg.evaluate("!A.S.state.faith.read.NUM"))
    ok('초기화 알림 + 되돌리기', '민수기 읽음 기록을 지웠어요' in toasts(pg), toasts(pg))
    pg.click('#toasts .toast:last-child button'); pg.wait_for_timeout(200)
    ok('되돌리기 → 3장 복구', cnt() == 3, str(cnt()))
    # 3 다 읽은 책 → 다음 책(덜 읽은 책)으로
    pg.evaluate("() => { const f = A.S.state.faith; f.read.DEU = {}; for (let c = 1; c <= 34; c++) f.read.DEU[c] = '2026-11-01'; A.render(); }")
    pg.click('[data-act=ch-all]'); pg.wait_for_timeout(200)
    nb = pg.text_content('.bk .row .btn')
    ok('다 읽은 다음 책(신명기)은 건너뜀', '신명기' not in nb, nb)
    pg.click('.bk .row .btn'); pg.wait_for_timeout(300)
    ok('다음 책으로 이동', pg.text_content('#h-cur') == nb.replace('다음 책 · ', ''), pg.text_content('#h-cur'))
    ok('페이지 오류 없음', not errs, ' / '.join(errs))
    b.close()
print(f'\n{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
