# 주간 운동 목표 시험 (v258): 식단 탭 '이번 주 운동' 카드 · 운동 적기(목표 칩 · 여러 개 · 종류) · 목표 고치기 · 권장값 · 예전 한 줄 기록
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/exgoal_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json
URL = 'http://localhost:8765/index.html#planner'
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))
SEED = """(() => { A.commit(s => { s.settings.theme = '%s'; s.diet = Object.assign({}, s.diet, { profile: { sex: 'm', age: 40, h: 175, w: 78, act: 1.375 }, goal: 'cut' }); delete s.diet.exGoal;
  const T = A.D.today(), ws = A.D.weekStart(T);
  for (let i = -7; i < 7; i++) delete s.life.health[A.D.addDays(ws, i)];
  if (ws < T) s.life.health[ws] = { ex: true, exMin: 35, exType: '걷기' };   // 예전 한 줄 기록
}); })()"""
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.evaluate("localStorage.removeItem('dbd-exg-open')")
        pg.evaluate(SEED % scheme)
        pg.click('[data-act=pl-tab][data-v=diet]'); pg.wait_for_timeout(300)
        T, WS = pg.evaluate("A.D.today()"), pg.evaluate("A.D.weekStart(A.D.today())")
        legacy = 35 if WS < T else 0
        ok(f'[{scheme}] 카드: 이번 주 운동 · 기본 목표 150분 · 2–3회', pg.locator('.eg').count() == 1 and '150분' in pg.inner_text('.eg') and '2–3회' in pg.inner_text('.eg'))
        ok(f'[{scheme}] 예전 한 줄 기록(걷기 35분)도 유산소로', pg.inner_text('.eg-n > div:first-child p').startswith(str(legacy)), pg.inner_text('.eg-n > div:first-child p'))
        ok(f'[{scheme}] 운동별은 처음엔 접힘', pg.locator('.eg-rows[hidden]').count() == 1)
        pg.click('[data-act=eg-fold]'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 펼치면 운동 4개', pg.locator('.eg-rows:not([hidden]) li').count() == 4)
        # v259: 운동별 줄을 누르면 그 운동으로 바로 적기
        ok(f'[{scheme}] 줄마다 화살표', pg.locator('.eg-row .eg-chev').count() == 4)
        pg.click('.eg-row[data-g=bike]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 줄 누르면 자전거 · 30분 · 유산소로 시트', pg.input_value('#ex-t') == '실내 자전거' and pg.input_value('#ex-m') == '30' and pg.locator('.app-sheet [data-ex-g=bike][aria-pressed=true]').count() == 1)
        pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 바로 저장 → 자전거 1회', pg.evaluate(f"A.diet.exList('{T}').some(e => e.g === 'bike' && e.m === 30)") and '1회' in pg.inner_text('.eg-row[data-g=bike]'))
        if OUT:
            pg.locator('.datebar').scroll_into_view_if_needed(); ce = pg.locator('.eg').bounding_box()
            pg.screenshot(path=f'{OUT}/v259-운동별줄-{scheme}.png', clip={'x': 0, 'y': ce['y'] - 12, 'width': 402, 'height': ce['height'] + 24})
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        pg.click('.app-sheet [data-ex-del="0"]'); pg.wait_for_timeout(400)
        # 오늘 운동: 목표 칩 → 이름 · 종류 · 시간 채움
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        pg.click('.app-sheet [data-ex-g=walk]'); pg.wait_for_timeout(100)
        ok(f'[{scheme}] 걷기 칩: 이름 · 30분 · 유산소', pg.input_value('#ex-t') == '빠르게 걷기' and pg.input_value('#ex-m') == '30' and pg.locator('.app-sheet [data-ex-k=c][aria-pressed=true]').count() == 1)
        pg.click('.app-sheet [data-ex-m="40"]')
        pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(400)
        # 한 번 더: 웨이트
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 다시 열면 적은 운동 목록 + 더하기', pg.locator('.app-sheet .ex-ls li').count() == 1 and '더하기' in pg.inner_text('.app-sheet .sh-foot .btn--primary'))
        pg.click('.app-sheet [data-ex-g=wt]'); pg.wait_for_timeout(100)
        ok(f'[{scheme}] 웨이트 칩: 근력', pg.locator('.app-sheet [data-ex-k=s][aria-pressed=true]').count() == 1)
        if OUT: pg.screenshot(path=f'{OUT}/v258-운동적기-{scheme}.png')
        pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(400)
        h = pg.evaluate(f"A.st().life.health['{T}']")
        ok(f'[{scheme}] 저장: exs 2개 + 합계 exMin 70 · exType', len(h['exs']) == 2 and h['exMin'] == 70 and h['ex'] and '웨이트' in h['exType'], json.dumps(h, ensure_ascii=False))
        ok(f'[{scheme}] 카드: 유산소 +40 · 근력 1회', pg.inner_text('.eg-n > div:first-child p').startswith(str(legacy + 40)) and pg.inner_text('.eg-n > div:last-child p').startswith('1'))
        ok(f'[{scheme}] 줄: 빠르게 걷기 40분 • 웨이트 트레이닝 30분', '빠르게 걷기 40분' in pg.inner_text('.dtw-ex') and '웨이트 트레이닝 30분' in pg.inner_text('.dtw-ex'))
        ok(f'[{scheme}] 내 건강 체크 운동 그대로', pg.evaluate(f"A.diet.exList('{T}').length") == 2)
        if OUT:
            pg.locator('.datebar').scroll_into_view_if_needed(); bx = pg.locator('.dtw').bounding_box(); ce = pg.locator('.eg').bounding_box()
            pg.screenshot(path=f'{OUT}/v258-이번주운동-{scheme}.png', clip={'x': 0, 'y': bx['y'] - 8, 'width': 402, 'height': ce['y'] + ce['height'] - bx['y'] + 24})
        # 목록에서 고치기 · 지우기
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        pg.click('.app-sheet [data-ex-at="1"]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 목록 누르면 그 운동 고치기', pg.input_value('#ex-t') == '웨이트 트레이닝' and '고치기' in pg.inner_text('.app-sheet .sh-foot .btn--primary'))
        pg.fill('#ex-m', '45'); pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 고치기 저장 45분', pg.evaluate(f"A.st().life.health['{T}'].exs[1].m") == 45 and pg.evaluate(f"A.st().life.health['{T}'].exMin") == 85)
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        pg.click('.app-sheet [data-ex-del="1"]'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 지우기 → 1개', pg.evaluate(f"A.st().life.health['{T}'].exs.length") == 1)
        pg.click('#toast button, .toast button'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 되돌리기 → 2개', pg.evaluate(f"A.st().life.health['{T}'].exs.length") == 2)
        # 직접 적기: 이름으로 종류 짐작
        pg.click(f'.dtw-x[data-d="{T}"]'); pg.wait_for_timeout(400)
        pg.fill('#ex-t', '하체 스쿼트'); pg.wait_for_timeout(100)
        ok(f'[{scheme}] 직접 적기 → 근력 짐작', pg.locator('.app-sheet [data-ex-k=s][aria-pressed=true]').count() == 1)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        # 목표 고치기
        pg.click('[data-act=eg-goal]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 목표 시트: 150 · 2 · 3 · 운동 4개', pg.input_value('.app-sheet [name=cardio]') == '150' and pg.input_value('.app-sheet [name=s0]') == '2' and pg.input_value('.app-sheet [name=s1]') == '3' and pg.locator('.app-sheet .eg-it').count() == 4)
        if OUT: pg.screenshot(path=f'{OUT}/v258-목표고치기-{scheme}.png')
        pg.fill('.app-sheet [name=cardio]', '180')
        pg.click('.app-sheet [data-add]'); pg.wait_for_timeout(100)
        pg.fill('.app-sheet .eg-it:last-child [name=n]', '수영'); pg.fill('.app-sheet .eg-it:last-child [name=p0]', '1'); pg.fill('.app-sheet .eg-it:last-child [name=m0]', '40')
        pg.click('.app-sheet .eg-it:nth-child(2) [data-del]')
        pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(400)
        g = pg.evaluate("A.st().diet.exGoal")
        ok(f'[{scheme}] 목표 저장: 180분 · 러닝 빠짐 · 수영 주 1회 40분', g['cardio'] == 180 and len(g['items']) == 4 and not any(y['n'] == '가벼운 러닝' for y in g['items']) and g['items'][-1]['n'] == '수영' and g['items'][-1]['per'] == [1, 1] and g['items'][-1]['m'] == [40, 40], json.dumps(g, ensure_ascii=False)[:300])
        ok(f'[{scheme}] 카드에 180분 · 수영', '180분' in pg.inner_text('.eg') and '수영' in pg.inner_text('.eg'))
        ok(f'[{scheme}] 지금까지 기록 id 그대로 이어짐', 'walk' in [y['id'] for y in g['items']])
        pg.click('[data-act=eg-goal]'); pg.wait_for_timeout(500)
        pg.click('.app-sheet [data-reset]'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 권장값으로', pg.evaluate("A.st().diet.exGoal === undefined") and '150분' in pg.inner_text('.eg'))
        ok(f'[{scheme}] AI 요약 한 줄', '유산소' in pg.evaluate("A.diet.exLine(A.D.today())"), pg.evaluate("A.diet.exLine(A.D.today())"))
        ok(f'[{scheme}] 오류 없음', not errs, '; '.join(errs)[:200])
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)}')
