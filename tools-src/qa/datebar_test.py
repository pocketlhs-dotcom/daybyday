# 날짜 바 · 달력 · 정렬 수정 동작 시험
from playwright.sync_api import sync_playwright
res=[]
def ok(n,c,d=''): res.append(c); print(('PASS ' if c else 'FAIL ')+n+(f'  [{d}]' if d else ''))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':402,'height':874}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8765/index.html#planner'); pg.wait_for_timeout(1000)
    T=pg.evaluate('DBD.today()')
    # 1 주간 칸 누르기
    k=pg.evaluate("document.querySelectorAll('.datebar .week button')[0].dataset.d"); pg.click('.datebar .week button >> nth=0'); pg.wait_for_timeout(250)
    ok('플래너 주간 칸 → 그날', pg.evaluate('A.ui.date')==k, k)
    ok('오늘이 아니면 오늘 버튼', pg.query_selector('[data-act=db-today]') is not None)
    # 2 지난주
    pg.click('[data-act=db-week][data-n="-7"]'); pg.wait_for_timeout(250)
    ok('지난주 이동', pg.evaluate("A.ui.date")==pg.evaluate(f"DBD.addDays('{k}',-7)"))
    # 3 달력 열고 이전 달 15일 고르기
    pg.click('.db-month'); pg.wait_for_timeout(600)
    ym=pg.evaluate("A.ui.calMonth"); pg.click('.cal-head [data-act=cal-month][data-n="-1"]'); pg.wait_for_timeout(200)
    ym2=pg.evaluate("A.ui.calMonth"); ok('달력 이전 달', ym2 < ym, f'{ym}→{ym2}')
    pg.click(f'.cal-d[data-d="{ym2}-15"]'); pg.wait_for_timeout(500)
    ok('달력에서 고른 날로 이동 · 시트 닫힘', pg.evaluate('A.ui.date')==f'{ym2}-15' and not pg.query_selector('.app-sheet.on'), pg.evaluate('A.ui.date'))
    ok('큰 월 표시 갱신', pg.text_content('.db-month b')==f"{int(ym2[5:7])}월", pg.text_content('.db-month b'))
    pg.click('[data-act=db-today]'); pg.wait_for_timeout(250)
    ok('오늘로 돌아오기', pg.evaluate('A.ui.date')==T and pg.query_selector('[data-act=db-today]') is None)
    # 4 회고: 미래 막기
    pg.evaluate("location.hash='journal'"); pg.wait_for_timeout(500)
    nxt=pg.query_selector('[data-act=db-week][data-n="7"]')
    ok('회고 이번 주에서는 다음 주 막힘', nxt.is_disabled())
    fut=pg.evaluate(f"[...document.querySelectorAll('.datebar .week button')].filter(b=>b.dataset.d>'{T}').every(b=>b.disabled)")
    ok('회고 주간 칸 미래 날짜 막힘', fut)
    pg.click('.db-tools [data-act=cal-open]'); pg.wait_for_timeout(600)
    ok('회고 달력 이번 달에서 다음 달 막힘', pg.query_selector('.cal-head [data-act=cal-month][data-n="1"]').is_disabled())
    futc=pg.evaluate(f"[...document.querySelectorAll('.cal-d')].filter(b=>b.dataset.d>'{T}').every(b=>b.disabled)")
    ok('회고 달력 미래 날짜 막힘', futc)
    n=pg.evaluate("document.querySelectorAll('.cal-d[data-has=true]').length"); txt=pg.text_content('.cal-foot p')
    ok('기록 있는 날 점 · 개수 문구 일치', str(n) in txt, f'{n} / {txt}')
    # 지난달 기록 있는 날 고르기 → 그날 회고 내용
    pg.click('.cal-head [data-act=cal-month][data-n="-1"]'); pg.wait_for_timeout(200)
    d=pg.evaluate("(document.querySelector('.cal-d[data-has=true]')||{}).dataset?.d")
    if d:
        pg.click(f'.cal-d[data-d="{d}"]'); pg.wait_for_timeout(500)
        val=pg.evaluate("document.querySelector('[data-journal] textarea').value")
        want=pg.evaluate(f"(DBD.Store.state.days['{d}'].journal||{{}}).grateful||''")
        ok('지난달 회고 열기', pg.evaluate('A.ui.journalDate')==d and val==want, d)
    # 5 일정 시트: 우선순위 · 고정 · 저장
    pg.evaluate("location.hash='today'"); pg.wait_for_timeout(500)
    pg.click('.sched .ev .bd'); pg.wait_for_timeout(600)
    pg.click('#ev-pri button[data-p="3"]'); pg.click('#ev-fx'); pg.click('.sh-foot .btn--primary'); pg.wait_for_timeout(500)
    e=pg.evaluate(f"DBD.getDay('{T}').events[0]")
    ok('일정 시트 우선순위 · 고정 저장', e['pri']==3 and e['fixed'] is True, f"pri={e['pri']} fixed={e['fixed']}")
    # 6 체크 원 누르기
    before=pg.evaluate(f"DBD.getDay('{T}').events[1].done"); pg.click('.sched .ev >> nth=1 >> .chk'); pg.wait_for_timeout(500)
    ok('일정 체크 원 누르기', pg.evaluate(f"DBD.getDay('{T}').events[1].done")!=before)
    ok('화면 오류 없음', not errs, errs[:2])
    b.close()
print(f'{sum(res)}/{len(res)} passed')
