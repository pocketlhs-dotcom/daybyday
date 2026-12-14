# 더 질문하기 시험 (v184 · v238: 남기기와 AI 답 받기 분리): 회고 글 · 메모 · 회고 전체 인사이트 시트에서 묻고 답 쌓기 (가짜 응답)
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/ask_more_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json
URL = 'http://localhost:8765/index.html#journal'
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

ANS = ['기준점을 아내도 고개를 끄덕일 말로 바꾸는 순간, **그것은 아내를 바꾸는 목표가 아니라 함께 서는 자리**가 돼요.\n\n그래서 먼저 볼 것은 내가 바라는 모습 가운데 어디까지가 말씀이 요구하는 것이고 어디부터가 내 속도인지예요.',
       '네, 그 구분이 핵심이에요. 속도는 맡기고, 방향은 함께 말로 나누는 쪽이 에베소서 5장의 내어줌과도 맞아요.']
seen = []
def route(r):
    body = json.loads(r.request.post_data or '{}'); seen.append(body)
    name = body.get('output_config', {}).get('format', {}).get('schema', {}).get('required', [])
    if name == ['answer']: out = {'answer': ANS[min(len([x for x in seen if x['output_config']['format']['schema']['required'] == ['answer']]) - 1, 1)]}
    else: out = {'preview': '걱정은 정당하지만 예배하는 마음은 성령께서 하시는 일이에요.', 'body': '아내의 신앙을 걱정하는 마음 자체는 정당합니다. 다만 **예배하는 마음은 남편이 만들어 낼 수 없어요.**', 'question': '부부가 함께 맞추어 갈 기준점을 아내도 고개를 끄덕일 수 있는 말로 적는다면, 그 내용은 지금 내가 바라는 아내의 모습과 얼마나 같을까요?'}
    r.fulfill(status=200, content_type='application/json', body=json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': json.dumps(out, ensure_ascii=False)}], 'usage': {'input_tokens': 4200, 'output_tokens': 400}}))

def asks(): return [x for x in seen if x['output_config']['format']['schema']['required'] == ['answer']]

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        seen.clear()
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2)
        ctx.add_init_script("localStorage.setItem('dbd-ai-key-claude','sk-ant-api03-' + 'a'.repeat(90))")
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://api.anthropic.com/**', route)
        pg.goto(URL); pg.wait_for_timeout(900)
        k = pg.evaluate("""(() => { const T = A.D.today(), q = [...document.querySelectorAll('.jpane[data-pane=spouse] .jq[data-k]:not(.jl-new)')].map(x => x.dataset.k); A.commit(s => { s.settings.ai = Object.assign({}, s.settings.ai, { on: true, provider: 'claude', model: 'claude-opus-5-5' }); s.settings.theme = '%s'; const d = A.D.getDay(T); d.journal = Object.assign({}, d.journal, { [q[0]]: '아내가 예배에 마음이 없어 보여 걱정이다. 내가 어떻게 해야 할까.' }); }); return q[0]; })()""" % scheme)
        pg.wait_for_timeout(300)
        pg.click('.jtab[data-tab=spouse], [data-act=jtab][data-v=spouse], #jt-spouse'); pg.wait_for_timeout(200)
        S = f'.jpane[data-pane=spouse] .jq[data-k="{k}"]'
        pg.click(f'{S} .jq-q'); pg.wait_for_timeout(200)
        pg.click(f'{S} .jq-ft .mai-go'); pg.wait_for_timeout(900)
        ok(f'[{scheme}] 글 인사이트 시트에 더 질문하기 칸', pg.locator('.app-sheet .ai-ask2 .ask2-ta').count() == 1)
        ok(f'[{scheme}] 위치: 생각해 볼 질문 아래 · 금액 위', pg.evaluate("(() => { const a = document.querySelector('.app-sheet .ai-askq'), b = document.querySelector('.app-sheet .ai-ask2'), c = document.querySelector('.app-sheet .ai-foot'); return !!(a && b && c && a.compareDocumentPosition(b) & 4 && b.compareDocumentPosition(c) & 4); })()"))
        pg.click('.app-sheet .ask2-go'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 빈 칸이면 보내지 않음', len(asks()) == 0)
        pg.fill('.app-sheet .ask2-ta', '같은 기준점을 어떻게 찾을 수 있을까요?')
        pg.click('.app-sheet .ask2-go'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] v238 남기기: AI 를 부르지 않고 글만 저장 · 칸 비움', len(asks()) == 0 and pg.locator('.app-sheet .ask2-it').count() == 1 and pg.locator('.app-sheet .ask2-ai').count() == 1 and pg.input_value('.app-sheet .ask2-ta') == '')
        st = pg.evaluate(f"A.st().days[A.D.today()].jIns['{k}'].ask2")
        ok(f'[{scheme}] 저장: 인사이트.ask2 에 답 없이', len(st) == 1 and not st[0].get('a'))
        pg.click('.app-sheet .ask2-ai'); pg.wait_for_timeout(900)
        a1 = asks()
        ok(f'[{scheme}] AI 답 받기: 한 번 부르고 원래 글 · 인사이트 · 질문이 들어감', len(a1) == 1 and '예배에 마음이 없어' in a1[0]['messages'][0]['content'] and '남편이 만들어 낼 수 없어요' in a1[0]['messages'][0]['content'] and '기준점을 어떻게' in a1[0]['messages'][0]['content'])
        ok(f'[{scheme}] 답이 그 글 아래 붙고 단추는 사라짐', pg.locator('.app-sheet .ask2-it').count() == 1 and '함께 서는 자리' in pg.inner_text('.app-sheet .ai-ask2') and pg.locator('.app-sheet .ask2-ai').count() == 0)
        ok(f'[{scheme}] 금액 기록 ask', any(x['kind'] == 'ask' for x in pg.evaluate("A.st().days[A.D.today()].aiLog")))
        pg.fill('.app-sheet .ask2-ta', '속도는 맡기고 방향만 나누면 될까요?')
        pg.click('.app-sheet .ask2-go'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 두 번째 남김도 AI 없이', len(asks()) == 1 and pg.locator('.app-sheet .ask2-it').count() == 2)
        if OUT:
            pg.evaluate("document.querySelector('.app-sheet .ai-ask2').scrollIntoView({block:'start'})"); pg.wait_for_timeout(150)
            pg.screenshot(path=f'{OUT}/v238-남기기-AI답받기-{scheme}.png')
        pg.click('.app-sheet .ask2-ai'); pg.wait_for_timeout(900)
        ok(f'[{scheme}] 두 번째 답은 앞선 대화를 이어받음', len(asks()) == 2 and '# 앞선 대화' in asks()[-1]['messages'][0]['content'])
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        # 다시 열어도 남아 있음
        pg.click(f'{S} .eai-w .mai-b--on'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 다시 열어도 대화가 남아 있음', pg.locator('.app-sheet .ask2-it').count() == 2)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        # 회고 전체 인사이트 · 메모 시트에도
        pg.evaluate("""(() => { const T = A.D.today(); A.commit(() => { const d = A.D.getDay(T); d.tabIns = { spouse: { at: Date.now(), model: 'claude-opus-5-5', provider: 'claude', usage: { in: 1, out: 1 }, enough: true, core: '핵심', sections: [], ref: '', refNote: '', ask: ['질문?'], basis: '' } }; d.notes = (d.notes || []).concat([{ id: 'nx1', at: '09:00', type: 'memo', text: '메모 글', ai: { v: 3, at: Date.now(), model: 'claude-opus-5-5', provider: 'claude', usage: { in: 1, out: 1 }, preview: '미리', body: '본문', question: '질문?' } }]); }); })()""")
        pg.wait_for_timeout(300)
        pg.click('.jpane[data-pane=spouse] .jq-tabai-card'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 회고 전체 인사이트 시트에도 더 질문하기', pg.locator('.app-sheet .ai-ask2').count() == 1)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        pg.evaluate("A.acts['ai-memo-open']({ dataset: { date: A.D.today(), id: 'nx1' } })"); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 메모 인사이트 시트에도 더 질문하기', pg.locator('.app-sheet .ai-ask2').count() == 1)
        ok(f'[{scheme}] 페이지 오류 없음', not errs, '; '.join(errs))
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
