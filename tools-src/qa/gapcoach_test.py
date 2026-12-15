# 빈 시간 코치 시험 (v239): 플래너 스케줄 오른쪽 아래 3D 캐릭터 → 시트(현황 · 바라는 것) → 추천받기(가짜 응답) → 고른 것 일정에 넣기
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/gapcoach_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json
URL = 'http://localhost:8765/index.html#planner'
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

FAKE = {'brief': '오전 준비와 미팅까지 흐름이 좋아요. 점심 뒤 긴 빈 시간에 핵심 목표인 투자 자료를 먼저 끝내 두면 저녁이 가벼워져요.',
        'items': [{'start': '11:00', 'end': '12:00', 'title': '미팅 내용 정리하기', 'cat': 'work', 'why': '정대표 미팅 직후라 기억이 생생할 때'},
                  {'start': '12:00', 'end': '13:00', 'title': '점심 먹기', 'cat': 'life', 'why': '식사 자리를 먼저 비워 둬요'},
                  {'start': '13:30', 'end': '15:30', 'title': '투자 자료 다듬기', 'cat': 'biz', 'why': '안 끝난 핵심 목표 · 오후 집중 시간'},
                  {'start': '10:00', 'end': '10:30', 'title': '겹치는 추천', 'cat': 'work', 'why': '버려져야 함'},
                  {'start': '19:00', 'end': '19:30', 'title': '운동 30분 하기', 'cat': 'health', 'why': '바라신 운동 30분'}]}
seen = []
def route(r):
    seen.append(json.loads(r.request.post_data or '{}'))
    r.fulfill(status=200, content_type='application/json', body=json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': json.dumps(FAKE, ensure_ascii=False)}], 'usage': {'input_tokens': 2100, 'output_tokens': 600}}))

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2, timezone_id='Asia/Seoul')
        ctx.add_init_script("localStorage.setItem('dbd-ai-key-claude','sk-ant-api03-' + 'a'.repeat(90))")
        # v244: 업무 버전 기록 (같은 주소의 daybyday.work.v1)
        ctx.add_init_script("""{ const T = '2026-12-15'; localStorage.setItem('daybyday.work.v1', JSON.stringify({ projects: [{ id: 'p1', title: '가비온 제휴', goal: '1월 계약', ms: [{ id: 'm1', title: '제안' }], order: [],
          tasks: [{ id: 'a', ms: 'm1', title: '제안서 수정', s: 'doing', start: T, due: '2026-12-16', today: T, check: [['가격표 반영', 0], ['표지', 1]] },
                  { id: 'b', ms: 'm1', title: 'AISK 데모 계정', s: 'block', start: T, due: '2026-12-15', block: { since: '2026-12-13', why: '담당자 답 없음' }, check: [] },
                  { id: 'c', ms: 'm1', title: '끝난 일', s: 'done', start: T, due: T, check: [] }] }] })); }""")
        ctx.add_init_script("{ const R = Date; const fix = new R(R.UTC(2026, 11, 15, 1, 25)).getTime(); const off = fix - R.now(); class FD extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = FD; }")
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://api.anthropic.com/**', route)
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.evaluate("""(() => { const T = A.D.today(); A.commit(s => { s.settings.ai = Object.assign({}, s.settings.ai, { on: true, provider: 'claude', model: 'claude-opus-5-5' }); s.settings.theme = '%s'; s.settings.dayEnd = '23:00';
          const d = A.D.getDay(T); d.aiGap = null; d.events = [['09:00','10:00','기상 및 준비시간','life'],['10:00','10:30','출근 이동시간','life'],['10:30','11:00','정대표와 미팅','meet'],['13:00','13:30','팀 점심 회의','work'],['18:00','19:00','저녁','family']].map(([a,b,t,c]) => A.D.eventFrom({ start: a, end: b, title: t, cat: c }));
          d.goals[0].text = '투자 자료 다듬기'; d.goals[0].done = false; }); A.ui.date = T; A.render(); })()""" % scheme)
        pg.wait_for_timeout(400)
        ok(f'[{scheme}] 스케줄에 캐릭터 버튼', pg.locator('.gc-fab').is_visible())
        pg.evaluate("document.querySelector('.tl') && document.querySelector('.tl').scrollIntoView({block:'start'}); window.scrollBy(0, 560)"); pg.wait_for_timeout(300)
        if OUT: pg.screenshot(path=f'{OUT}/v244-빈시간코치-버튼-{scheme}.png')
        pg.click('[data-act=pl-tab][data-v=diet]'); pg.wait_for_timeout(300)
        ok(f'[{scheme}] 식단 탭엔 안 보임', pg.locator('.gc-fab').count() == 0)
        pg.click('[data-act=pl-tab][data-v=sched]'); pg.wait_for_timeout(300)
        pg.click('.gc-fab'); pg.wait_for_timeout(500)
        st = pg.inner_text('.gc-stat')
        ok(f'[{scheme}] 시트: 현황(남은 일정 · 빈 시간 · 남은 목표)', '남은 일정' in st and '빈 시간 3곳' in st and '1개' in st, st.replace('\n', ' '))
        pg.fill('#gc-ask', '오후엔 피곤해서 가볍게 · 운동 30분은 꼭 넣고 싶어')
        if OUT: pg.screenshot(path=f'{OUT}/v244-빈시간코치-입력-{scheme}.png')
        pg.click('[data-gc=run]'); pg.wait_for_timeout(900)
        body = seen[-1]['messages'][0]['content'] if seen else ''
        ok(f'[{scheme}] 업무 기록(Today · 막힘 · 남은 체크)을 보냄', '오늘 몫(Today)' in body and '제안서 수정' in body and '가격표 반영' in body and '표지' not in body and '담당자 답 없음' in body and '끝난 일' not in body)
        ok(f'[{scheme}] 바람 · 빈 시간 · 목표를 보냄', '운동 30분' in body and '## 빈 시간' in body and '11:00–13:00' in body and '투자 자료' in body, body[:0])
        its = pg.locator('.gc-list .tp-it').count()
        ok(f'[{scheme}] 겹치는 추천은 버리고 4개', its == 4, str(its))
        ok(f'[{scheme}] 브리프 보임', pg.locator('.gc-brief').is_visible())
        if OUT: pg.screenshot(path=f'{OUT}/v244-빈시간코치-추천-{scheme}.png')
        pg.click('.gc-list .tp-it:nth-child(2) [data-gc=pick]'); pg.wait_for_timeout(200)
        ok(f'[{scheme}] 하나 빼면 3개 넣기', '3개 일정에 넣기' in pg.inner_text('[data-gc=add]'))
        pg.click('[data-gc=add]'); pg.wait_for_timeout(600)
        d = pg.evaluate("A.st().days[A.D.today()]")
        added = [e['title'] for e in d['events'] if (e.get('src') or {}).get('t') == 'ai-gap']
        ok(f'[{scheme}] 일정에 3개 들어감', sorted(added) == sorted(['미팅 내용 정리하기', '투자 자료 다듬기', '운동 30분 하기']), str(added))
        ok(f'[{scheme}] 금액 기록 gap', any(x['kind'] == 'gap' for x in d.get('aiLog', [])))
        pg.click('.gc-fab'); pg.wait_for_timeout(500)
        ok(f'[{scheme}] 다시 열면 지난 결과 · 넣은 표시', pg.locator('.tp-when[data-w=added]').count() == 3)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        ok(f'[{scheme}] 페이지 오류 없음', not errs, '; '.join(errs))
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
