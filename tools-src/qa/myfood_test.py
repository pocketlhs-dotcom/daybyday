# 내 음식 · 먹은 양 시험 (v185): DB에 없는 음식 AI로 찾기 → 내 음식 저장 → 다음 검색에서 바로 · 1/4…2 로 나누면 영양값 비례 (가짜 응답)
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/myfood_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json
URL = 'http://localhost:8765/index.html#planner'
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))
calls = []
def route(r):
    calls.append(1)
    out = {'items': [{'name': '우리집 들기름 막국수', 'amount': '1인분 450g', 'kcal': 560, 'carb': 92, 'protein': 15, 'fat': 14}]}
    r.fulfill(status=200, content_type='application/json', body=json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': json.dumps(out, ensure_ascii=False)}], 'usage': {'input_tokens': 600, 'output_tokens': 120}}))
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        calls.clear()
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2)
        ctx.add_init_script("localStorage.setItem('dbd-ai-key-claude','sk-ant-api03-' + 'a'.repeat(90))")
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://api.anthropic.com/**', route)
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.evaluate("""(() => { A.commit(s => { s.settings.ai = Object.assign({}, s.settings.ai, { on: true, provider: 'claude', model: 'claude-opus-5-5' }); s.settings.theme = '%s';
          const d = A.D.getDay(A.D.addDays(A.D.today(), -1)); d.meals = [{ id: 'm1', slot: 'l', name: '현미밥', kcal: 300, c: 65, p: 6, f: 2, parts: [{ name: '현미밥', amount: '1공기 210g', kcal: 300, c: 65, p: 6, f: 2 }] }]; }); })()""" % scheme)
        pg.click('[data-act=pl-tab][data-v=diet]'); pg.wait_for_timeout(300)
        pg.click('[data-act=dt-add][data-slot=l]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 빈 검색창: 자주 먹은 음식(먹었던 현미밥) 바로', pg.locator('.app-sheet .dt-rh').count() == 1 and '현미밥' in pg.inner_text('.app-sheet #dt-res'))
        if OUT: pg.screenshot(path=f'{OUT}/v185-자주먹은-{scheme}.png')
        pg.fill('.app-sheet input[name=q]', '우리집 들기름 막국수'); pg.wait_for_timeout(1500)
        ok(f'[{scheme}] DB에 없으면 AI로 찾기 + 안내', pg.locator('.app-sheet [data-rx-ai]').count() == 1 and pg.locator('.app-sheet .dt-rxh').count() == 1, pg.inner_text('.app-sheet #dt-res')[:120])
        if OUT: pg.screenshot(path=f'{OUT}/v185-AI로찾기-{scheme}.png')
        pg.click('.app-sheet [data-rx-ai]'); pg.wait_for_timeout(900)
        ok(f'[{scheme}] AI 한 번 · 항목 추가', len(calls) == 1 and pg.locator('.app-sheet .dt-parts .dt-pr').count() == 1)
        ok(f'[{scheme}] 내 음식에 바로 저장', pg.evaluate("(A.st().diet.foods||[]).some(x => x.name === '우리집 들기름 막국수' && x.kcal === 560 && x.by === 'ai')"))
        pg.click('.app-sheet .dt-q [data-v="0.5"]'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 1/2 고르면 280 kcal', '280' in pg.inner_text('.app-sheet .dt-pr-k') and '280' in pg.inner_text('.app-sheet .dt-tot b'))
        pg.click('.app-sheet .dt-q [data-v="0.75"]'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 3/4 고르면 420 kcal', '420' in pg.inner_text('.app-sheet .dt-pr-k'))
        if OUT: pg.screenshot(path=f'{OUT}/v185-먹은양-{scheme}.png')
        pg.click('.app-sheet .sh-foot .btn--primary'); pg.wait_for_timeout(500)
        m = pg.evaluate("A.st().days[A.D.today()].meals[0]")
        ok(f'[{scheme}] 저장: 먹은 만큼 + q · base', m['kcal'] == 420 and m['parts'][0]['q'] == 0.75 and m['parts'][0]['base']['kcal'] == 560 and m['c'] == 69, json.dumps(m, ensure_ascii=False)[:200])
        # 다음 검색: AI 없이 내 음식에서
        pg.click('[data-act=dt-add][data-slot=d]'); pg.wait_for_timeout(500)
        pg.fill('.app-sheet input[name=q]', '들기름'); pg.wait_for_timeout(900)
        first = pg.locator('.app-sheet .dt-ri').first.inner_text()
        ok(f'[{scheme}] 다음 검색은 내 음식으로 맨 위 (1회 기준 560)', '내 음식' in first and '560' in first, first.replace('\n', ' '))
        if OUT: pg.screenshot(path=f'{OUT}/v185-다음검색-{scheme}.png')
        pg.locator('.app-sheet .dt-ri').first.click(); pg.wait_for_timeout(200)
        ok(f'[{scheme}] AI 다시 안 부름', len(calls) == 1)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        # 다시 열어 고치면 1회 기준값 + 3/4 그대로
        pg.click('[data-act=dt-edit]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 다시 열면 3/4 선택 · 420', pg.locator('.app-sheet .dt-q [data-v="0.75"][aria-pressed=true]').count() == 1 and '420' in pg.inner_text('.app-sheet .dt-pr-k'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        # 내 음식 관리
        pg.click('[data-act=dt-foods]'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 내 음식 시트 목록', '우리집 들기름 막국수' in pg.inner_text('.app-sheet'))
        if OUT: pg.screenshot(path=f'{OUT}/v185-내음식-{scheme}.png')
        pg.click('.app-sheet [data-f-open]'); pg.wait_for_timeout(200)
        pg.fill('.app-sheet .dt-pe [data-k=kcal]', '600'); pg.click('.app-sheet [data-f-save]'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 고치기 저장', pg.evaluate("A.st().diet.foods[0].kcal") == 600)
        pg.click('.app-sheet [data-f-open]'); pg.wait_for_timeout(200)
        pg.click('.app-sheet [data-f-del]'); pg.wait_for_timeout(300)
        ok(f'[{scheme}] 지우기', pg.evaluate("(A.st().diet.foods||[]).length") == 0)
        ok(f'[{scheme}] 오류 없음', not errs, '; '.join(errs)[:200])
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)}')
