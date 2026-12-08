# 스케줄에 넣기 (v115): '기존 일정에' 탭 없이, 시간표의 일정을 눌러 그 일정에 목표 넣기
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/goalsched_test.py [스크린샷폴더]
from playwright.sync_api import sync_playwright
import sys
out = sys.argv[1] if len(sys.argv) > 1 else None
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))
SETUP = """() => { const T = A.D.today(), d = A.D.getDay(T);
  d.goals = [{ id: 'g1', text: 'Pouch Develop', min: 30 }, { id: 'g2', text: '보고서 정리', min: 30 }, { id: 'g3', text: '', min: 30 }];
  d.events = [['출근 이동','08:00','09:00','life'],['[Pre] 더데이홀딩스','10:00','11:00','work'],['퇴근 이동','17:30','18:30','life'],['독서 · 학습','19:30','21:00','growth']]
    .map(([title,start,end,cat]) => A.D.eventFrom({ title, start, end, cat }));
  A.D.sortEv(d.events); location.hash = '#home'; A.render(); }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    for mode in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', device_scale_factor=2, color_scheme=mode)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:8765/index.html#home'); pg.wait_for_timeout(900)
        pg.evaluate("m => { A.S.state.settings.theme = m; }", mode) if False else None
        pg.evaluate(SETUP); pg.wait_for_timeout(300)
        pg.click('[data-act=goal-sched]'); pg.wait_for_timeout(500)
        sh = '.app-sheet.gs-sheet'
        ok(f'{mode}: 넣는 방법 탭 없음', pg.query_selector(f'{sh} .gs-mode') is None and pg.query_selector(f'{sh} .gs-evs') is None)
        ok(f'{mode}: 시작 · 빈 시간 · 시간표 보임', pg.is_visible(f'{sh} [name=start]') and pg.is_visible(f'{sh} .plm'))
        can = pg.eval_on_selector_all(f'{sh} .plm-ev.can', 'els => els.map(e => e.textContent)')
        ok(f'{mode}: 누를 수 있는 일정 블록', len(can) >= 1, str(can))
        ok(f'{mode}: 안내 문구', '일정을 누르면' in pg.text_content(f'{sh} .gs-at'))
        if out and mode == 'light': pg.screenshot(path=f'{out}/v115-스케줄에넣기-기본-{mode}.png')
        blk = pg.query_selector(f'{sh} .plm-ev.can:has-text("퇴근 이동")')
        blk.scroll_into_view_if_needed(); blk.click(); pg.wait_for_timeout(200)
        ok(f'{mode}: 일정 누르면 선택 · 점선 블록 숨김', blk.get_attribute('aria-pressed') == 'true' and not pg.is_visible(f'{sh} .plm-new'))
        ok(f'{mode}: 선택 문구', "'퇴근 이동'에 넣어요" in pg.text_content(f'{sh} .gs-at'), pg.text_content(f'{sh} .gs-at'))
        if out: pg.screenshot(path=f'{out}/v115-스케줄에넣기-일정고름-{mode}.png')
        blk.click(); pg.wait_for_timeout(150)
        ok(f'{mode}: 다시 누르면 풀림', blk.get_attribute('aria-pressed') == 'false' and pg.is_visible(f'{sh} .plm-new'))
        blk.click(); pg.wait_for_timeout(150)
        pg.click(f'{sh} [data-act=goal-sched-put]'); pg.wait_for_timeout(300)
        r = pg.evaluate("() => { const d = A.D.getDay(A.D.today()), g = d.goals.find(x => x.id === 'g1'), e = d.events.find(x => x.id === g.ev); return [e && e.title, d.events.length]; }")
        ok(f'{mode}: 그 일정에 넣음 (새 일정 안 생김)', r == ['퇴근 이동', 4], str(r))
        # 두 번째 목표: 일정 고른 뒤 빈 시간 칩 → 새 일정으로 돌아감
        blk = pg.query_selector(f'{sh} .plm-ev.can:has-text("독서")'); blk.scroll_into_view_if_needed(); blk.click(); pg.wait_for_timeout(150)
        chip = pg.query_selector(f'{sh} .dtd-slot')
        if chip:
            chip.click(); pg.wait_for_timeout(150)
            ok(f'{mode}: 빈 시간 고르면 새 일정으로', pg.get_attribute(f'{sh} .gs-pick', 'data-mode') == 'new' and pg.is_visible(f'{sh} .plm-new'))
        pg.click(f'{sh} [data-act=goal-sched-put]'); pg.wait_for_timeout(500)
        r = pg.evaluate("() => A.D.getDay(A.D.today()).events.filter(e => e.src && e.src.t === 'goal').length")
        ok(f'{mode}: 두 번째는 새 일정', r == 1, str(r))
        ok(f'{mode}: 오류 없음', not errs, ' / '.join(errs))
        ctx.close()
    b.close()
print(f'\n{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
