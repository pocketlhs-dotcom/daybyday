# 회고 글마다 AI 인사이트 시험 (v179): 질문 답 · 오늘의 기록 아래 작은 단추 → 누르면 그 글 하나로 부름(가짜 응답) → 카드 · 접힌 칸 별 · 시트
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/entry_ai_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json
URL = 'http://localhost:8765/index.html#journal'
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

FAKE = {'preview': '감사가 결과가 아니라 관계에서 나온다는 것을 이미 알고 계세요. 오늘 글은 그 앎이 몸에 붙는 순간을 보여 줘요.',
        'body': '오늘 적으신 감사는 **도움을 받은 일보다 도움을 준 사람을 먼저 떠올린 데**에서 출발해요.\n\n그건 일의 결과를 내 몫으로 셈하던 습관이 조금씩 풀리고 있다는 신호일 수 있어요. 고린도전서 4장 7절이 묻는 것처럼, 받지 않은 것이 무엇인지 묻는 자리로 옮겨 가고 있어요.',
        'question': '오늘 감사한 그 사람에게, 나는 어떤 사람으로 기억되고 싶나요?'}
seen = []
def route(r):
    seen.append(json.loads(r.request.post_data or '{}'))
    r.fulfill(status=200, content_type='application/json', body=json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': json.dumps(FAKE, ensure_ascii=False)}], 'usage': {'input_tokens': 3200, 'output_tokens': 900}}))

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2)
        ctx.add_init_script("localStorage.setItem('dbd-ai-key-claude','sk-ant-api03-' + 'a'.repeat(90))")
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://api.anthropic.com/**', route)
        pg.goto(URL); pg.wait_for_timeout(900)
        k = pg.evaluate("""(() => { const T = A.D.today(), q = [...document.querySelectorAll('.jpane[data-pane=faith] .jq[data-k]:not(.jl-new)')].map(x => ({ k: x.dataset.k })); A.commit(s => { s.settings.ai = Object.assign({}, s.settings.ai, { on: true, provider: 'claude', model: 'claude-opus-5-5' }); s.settings.theme = '%s'; const d = A.D.getDay(T); d.journal = Object.assign({}, d.journal, { [q[1].k]: '오늘 회의에서 김 과장이 자료를 대신 정리해 줘서 고마웠다. 내가 다 한 것처럼 말할 뻔했다.', 'log-faith': [{ id: 'lg1', t: '점심 산책\\n하나님이 주신 하루라는 생각이 들었다', at: Date.now() - 3600e3 }] }); }); return q[1].k; })()""" % scheme)
        pg.wait_for_timeout(400)
        S = f'.jpane[data-pane=faith] .jq[data-k="{k}"]'
        ok(f'[{scheme}] 접힌 칸에는 단추가 안 보임', not pg.locator(f'{S} .mai-go').is_visible())
        pg.click(f'{S} .jq-q'); pg.wait_for_timeout(300)
        ok(f'[{scheme}] 펼치면 아래 줄에 작은 AI 인사이트 단추', pg.locator(f'{S} .jq-ft .mai-go').is_visible())
        pg.locator(S).scroll_into_view_if_needed()
        if OUT: pg.locator(S).screenshot(path=f'{OUT}/v179-글AI-단추-{scheme}.png')
        pg.click(f'{S} .jq-ft .mai-go'); pg.wait_for_timeout(900)
        ok(f'[{scheme}] 누르면 한 번 부르고 그 글이 들어감', len(seen) >= 1 and '김 과장' in seen[-1]['messages'][0]['content'] and '이 글 하나에 집중' in seen[-1]['system'])
        ok(f'[{scheme}] 시트가 열림', pg.locator('.app-sheet .eai-quote').count() == 1)
        if OUT: pg.screenshot(path=f'{OUT}/v179-글AI-시트-{scheme}.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        d = pg.evaluate("A.st().days[A.D.today()]")
        ok(f'[{scheme}] 저장: day.jIns[칸] · 금액 기록 entry', k in (d.get('jIns') or {}) and any(x['kind'] == 'entry' for x in d.get('aiLog', [])))
        ok(f'[{scheme}] 칸 안에 미리보기 카드', pg.locator(f'{S} .eai-w .mai').is_visible())
        if OUT: pg.locator(S).screenshot(path=f'{OUT}/v179-글AI-카드-{scheme}.png')
        # 오늘의 기록
        L = '.jpane[data-pane=faith] .jl-it'
        ok(f'[{scheme}] 오늘의 기록 아래에도 단추', pg.locator(f'{L} .mai-go').is_visible())
        pg.click(f'{L} .mai-go'); pg.wait_for_timeout(900)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        lg = pg.evaluate("A.st().days[A.D.today()].journal['log-faith'][0]")
        ok(f'[{scheme}] 오늘의 기록은 그 기록(x.ai)에 저장', bool(lg.get('ai')) and '점심 산책' in seen[-1]['messages'][0]['content'])
        # 접기 → 별
        pg.click(f'{S} .jq-q'); pg.wait_for_timeout(300)
        ok(f'[{scheme}] 접힌 칸 질문 끝에 작은 별', pg.locator(f'{S} .jq-ins').is_visible())
        if OUT:
            pg.locator('.jpane[data-pane=faith]').scroll_into_view_if_needed()
            pg.evaluate("document.querySelector('.jpane[data-pane=faith] .jq-freelbl').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
            pg.screenshot(path=f'{OUT}/v179-글AI-탭-{scheme}.png')
        ok(f'[{scheme}] 페이지 오류 없음', not errs, '; '.join(errs))
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
