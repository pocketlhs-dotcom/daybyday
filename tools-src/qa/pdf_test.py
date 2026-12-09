# 묵상 자료(PDF) 시험: 올리기(글 뽑기 · 한글) · 예상 금액 · 분석(한 번에 / 나눠서 · 끊긴 뒤 이어서) · 물어보기(캐시) · 스캔본 · 지우기
# AI 는 가짜(api.anthropic.com 을 가로채 답 모양만 돌려줌). 시험 PDF 는 Chromium 으로 만들어요(Pretendard 글꼴).
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/pdf_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import os, sys, json, tempfile
URL = 'http://localhost:8765/index.html#faith'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SHOT = sys.argv[1] if len(sys.argv) > 1 else ''
TMP = tempfile.mkdtemp()
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

PARA = '하나님은 우리가 아직 죄인 되었을 때에 그리스도께서 우리를 위하여 죽으심으로 하나님께서 우리에 대한 자기의 사랑을 확증하셨습니다. 은혜는 우리의 행위에 앞서 주어지는 선물입니다. '
def make_pdf(pg, path, pages, per, title, scan=False):
    font = 'file://' + os.path.join(ROOT, 'fonts', 'Pretendard-Medium-sub.woff2')
    body = ''.join(f'<section><h1>{i + 1}장 은혜의 수단</h1><p>{PARA * per}</p></section>' for i in range(pages))
    css = f"@font-face{{font-family:P;src:url('{font}')}} body{{font-family:P;font-size:11px}} section{{page-break-after:always}}"
    if scan:   # 글자 대신 그림만 있는 PDF
        open(path + '.html', 'w').write(f'<meta charset="utf-8"><style>{css}</style><div style="width:500px;padding:20px">{PARA * 3}</div>'); pg.goto('file://' + path + '.html'); pg.wait_for_timeout(300)
        png = pg.screenshot(clip={'x': 0, 'y': 0, 'width': 540, 'height': 300})
        import base64
        src = 'data:image/png;base64,' + base64.b64encode(png).decode()
        body = ''.join(f'<section><img src="{src}" width="500"></section>' for _ in range(pages))
    open(path + '.html', 'w').write(f'<html><head><meta charset="utf-8"><title>{title}</title><style>{css}</style></head><body>{body}</body></html>'); pg.goto('file://' + path + '.html'); pg.wait_for_timeout(400)
    pg.pdf(path=path, format='A4')

ANA = {'title': '은혜의 수단 설교', 'kind': '주일 설교문', 'headline': '은혜는 우리의 행위보다 먼저 주어지는 하나님의 선물입니다.', 'overview': '이 설교는 로마서 5장을 따라 은혜가 무엇인지 설명합니다.\n은혜를 받는 통로로 말씀과 성례와 기도를 다룹니다.',
       'sections': [{'h': '은혜는 선물입니다', 'body': '설교자는 **은혜가 행위보다 앞선다**고 말합니다.', 'pages': '1–3쪽'}, {'h': '말씀과 성례', 'body': '말씀과 성례는 은혜를 전하는 통로입니다.', 'pages': '4–6쪽'}],
       'verses': [{'ref': '로마서 5:8', 'note': '사랑의 확증을 말하는 본문입니다.'}], 'quotes': [{'text': '은혜는 우리의 행위에 앞서 주어지는 선물입니다.', 'page': '1쪽'}],
       'points': ['성례를 은혜의 수단으로 말하는 부분은 웨스트민스터 신앙고백 27장과 같은 결입니다.'], 'ask': ['오늘 내가 은혜를 행위로 갚으려 한 순간은 언제였나요?', '말씀 앞에 서는 시간을 어떻게 지키고 있나요?'],
       'apply': ['내일 아침 말씀을 읽기 전에 3분 동안 조용히 기도하기'], 'sum': '은혜의 수단 설교(로마서 5:8): 은혜는 행위보다 먼저 주어지는 선물. 묵상 질문: 은혜를 행위로 갚으려 한 순간.', 'basis': '1–6쪽 전체를 읽었습니다.'}
seen = []
def fake(route):
    body = json.loads(route.request.post_data or '{}')
    seen.append(body)
    sch = body.get('output_config', {}).get('format', {}).get('schema', {})
    props = sch.get('properties', {})
    if 'notes' in props: out = {'notes': f'[부분 정리] {len(seen)}번째 부분: 은혜와 믿음의 관계를 다룹니다.'}
    elif 'answer' in props: out = {'answer': '설교는 **은혜의 수단**을 말씀 · 성례 · 기도로 설명합니다.\n이 셋은 우리를 그리스도께 묶어 줍니다.', 'pages': '4–6쪽'}
    else: out = ANA
    n = len(json.dumps(body, ensure_ascii=False))
    route.fulfill(status=200, content_type='application/json', body=json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': json.dumps(out, ensure_ascii=False)}], 'usage': {'input_tokens': int(n * 0.8), 'output_tokens': 3000}}))

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    mk = b.new_page()
    small, big, scan = os.path.join(TMP, '은혜의수단.pdf'), os.path.join(TMP, '긴책.pdf'), os.path.join(TMP, '스캔.pdf')
    make_pdf(mk, small, 6, 6, '은혜의 수단')
    make_pdf(mk, big, 200, 34, '긴 책')     # 약 60만 자 · 200쪽 넘게 → 나눠서
    make_pdf(mk, scan, 3, 0, '스캔', scan=True)
    mk.close()
    ok('시험 PDF 크기', os.path.getsize(small) < 2_000_000, f'{os.path.getsize(small)//1024}KB · 긴 책 {os.path.getsize(big)//1024}KB')

    def run(mode):
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=mode, device_scale_factor=2)
        ctx.route('https://api.anthropic.com/**', fake)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.evaluate("""() => { localStorage.setItem('dbd-ai-key-claude', 'sk-ant-test-0000000000'); A.commit(s => { s.meta.sample = false; s.settings.theme = '%s'; s.settings.ai = Object.assign({}, s.settings.ai || {}, { on: true, provider: 'claude', auto: false }); }); }""" % mode)
        pg.click('[data-act=faith-tab][data-v=devo]'); pg.wait_for_timeout(300)
        return ctx, pg, errs

    ctx, pg, errs = run('light')
    ok('묵상 탭에 묵상 자료 칸 · 빈 상태 한 줄', pg.locator('.pf-sec .pf-drop').count() == 1)
    if SHOT: pg.evaluate("document.querySelector('.pf-sec').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-빈상태.png')); pg.evaluate('scrollTo(0,0)')
    with pg.expect_file_chooser() as fc: pg.click('.pf-sec [data-act=pdf-add]')
    fc.value.set_files(small)
    pg.wait_for_selector('.pf-sheet', timeout=30000); pg.wait_for_timeout(3600 if SHOT else 300)
    m = pg.evaluate('A.st().faith.pdfs[0]')
    ok('올리면 목록에 · 쪽 수 · 글자 수', m and m['pages'] == 6 and m['chars'] > 3000 and m['kind'] == 'text', json.dumps(m, ensure_ascii=False)[:160])
    ok('시트에 예상 금액 · 전송 안내 · 분석 단추', '예상 금액' in pg.inner_text('.pf-sheet') and 'Anthropic' in pg.inner_text('.pf-sheet') and pg.locator('#pf-go').count() == 1)
    if SHOT: pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-분석전-라이트.png'))
    pg.click('#pf-go'); pg.wait_for_selector('.pf-sheet .ai-full', timeout=20000); pg.wait_for_timeout(300)
    q0 = seen[-1]; txt = q0['messages'][0]['content']
    ok('보낸 글에 PDF 한글 본문 · 쪽 표시', isinstance(txt, str) and '은혜는 우리의 행위에 앞서' in txt and '[3쪽]' in txt, txt[:80] if isinstance(txt, str) else str(type(txt)))
    ok('한 번에 분석 · effort high', q0['output_config']['effort'] == 'high' and len(seen) == 1)
    ok('정리가 시트에 · 목록엔 핵심 한 줄', '은혜는 우리의 행위보다' in pg.inner_text('.pf-sheet') and pg.evaluate('A.st().faith.pdfs[0].head').startswith('은혜는'))
    ok('결과는 ai-pdf 문서로 동기화 · 요약은 목록에', pg.evaluate("(() => { const id = A.st().faith.pdfs[0].id; return !!DBD.Store.ai['ai-pdf-' + id].ana && A.st().faith.pdfs[0].sum.length > 10; })()"))
    ok('비용 기록 kind pdf', pg.evaluate("(A.st().days[DBD.today()].aiLog || []).some(x => x.kind === 'pdf')"))
    pg.fill('#pf-q', '은혜의 수단이 뭐예요?'); pg.click('#pf-ask'); pg.wait_for_selector('.pf-qa:not(.is-busy)', timeout=20000); pg.wait_for_timeout(300)
    qb = seen[-1]['messages'][0]['content']
    ok('물어보기: 문서 글 + 캐시 표시 + 질문', isinstance(qb, list) and qb[0].get('cache_control') == {'type': 'ephemeral'} and '은혜의 수단이 뭐예요?' in qb[-1]['text'])
    ok('답이 시트에 · 근거 쪽', '말씀 · 성례 · 기도' in pg.inner_text('#pf-qa') and '4–6쪽' in pg.inner_text('#pf-qa'))
    if SHOT:
        pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-정리-라이트.png'))
        pg.locator('.pf-ask').scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-물어보기-라이트.png'))
    pg.click('.app-sheet [data-act=close-sheet] >> nth=-1'); pg.wait_for_timeout(450)
    ok('목록 카드: 제목 · 쪽 · 핵심 한 줄', '은혜의 수단 설교' in pg.inner_text('.pf-sec') and '6쪽' in pg.inner_text('.pf-sec') and '질문 1' in pg.inner_text('.pf-sec'))
    pg.evaluate("location.hash = '#today'"); pg.wait_for_timeout(700)
    lab = pg.evaluate("(document.querySelector('.fl-t[data-k=devo]') || {}).ariaLabel || ''")
    ok('오늘 AI 인사이트 채우기: PDF 올린 것도 묵상 1건', lab.startswith('묵상 1/1'), lab)
    pg.evaluate("location.hash = '#faith'"); pg.wait_for_timeout(700)
    if pg.locator('.pf-sec').count() == 0: pg.click('[data-act=faith-tab][data-v=devo]'); pg.wait_for_timeout(300)
    # 원본 보기: 제목을 누르면 앱 안 전체 화면에 쪽마다 그림
    pg.click('.pf-tb >> nth=0'); pg.wait_for_selector('.pf-viewer .pf-page.is-on canvas', timeout=20000); pg.wait_for_timeout(400)
    ok('제목 → 원본 PDF 보기 · 6쪽 · 첫 쪽 그림', pg.locator('.pf-viewer .pf-page').count() == 6 and '6쪽' in pg.inner_text('.pf-vh'))
    fit = pg.evaluate('''() => { const b = document.querySelector('.pf-vb'), x = document.querySelector('.pf-page.is-on'), c = x.querySelector('canvas'), r = x.getBoundingClientRect(), br = b.getBoundingClientRect();
      return { inW: r.left >= br.left && r.right <= br.right + .5, ratio: r.height / r.width, cw: Math.abs(c.getBoundingClientRect().width - r.width) < 1, ch: Math.abs(c.getBoundingClientRect().height - r.height) < 1 }; }''')
    ok('쪽이 화면 너비 안 · A4 비율 그대로 · 그림이 쪽 크기와 같음 (v130)', fit['inW'] and abs(fit['ratio'] - 1.414) < 0.02 and fit['cw'] and fit['ch'])
    if SHOT: pg.screenshot(path=os.path.join(SHOT, 'v130-묵상자료-원본보기-라이트.png'))
    pg.mouse.dblclick(200, 400); pg.wait_for_selector('.pf-vb.is-zoom .pf-page.is-on canvas', timeout=10000); pg.wait_for_timeout(300)
    ok('두 번 누르면 2배 확대 · 다시 그림', pg.evaluate("document.querySelector('.pf-vb').scrollWidth > document.querySelector('.pf-vb').clientWidth * 1.5") and '2배' in pg.inner_text('.pf-vh'))
    if SHOT: pg.screenshot(path=os.path.join(SHOT, 'v130-묵상자료-원본확대.png'))
    pg.click('.pf-vana'); pg.wait_for_selector('.pf-sheet', timeout=5000); pg.wait_for_timeout(300)
    ok('원본 보기의 분석보기 → 분석 시트 · 맨 위 원본 줄', pg.locator('.pf-viewer').count() == 0 and pg.locator('.pf-orig').count() == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    pg.click('.pf-ana >> nth=0'); pg.wait_for_selector('.pf-sheet'); pg.wait_for_timeout(200)
    ok('[분석보기] → 분석 시트', '은혜는 우리의 행위보다' in pg.inner_text('.pf-sheet'))
    if SHOT: pg.evaluate("document.querySelector('.app-sheet').scrollTop = 0"); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-분석시트-원본줄-라이트.png'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    inp = pg.evaluate("DAYAI.buildInput(A.st(), DBD.today(), 'close', { ai: {}, mem: null })") if pg.evaluate("!!(window.DAYAI && DAYAI.buildInput)") else ''
    ok('DAY CLOSE 보낼 글에 묵상 자료 요약', '최근 읽은 묵상 자료' in (inp or ''), 'buildInput 없음' if not inp else '')

    # 긴 책: 나눠서 · 중간에 끊긴 뒤 이어서
    n0 = len(seen)
    with pg.expect_file_chooser() as fc: pg.click('.pf-sec [data-act=pdf-add]')
    fc.value.set_files(big)
    pg.wait_for_selector('.pf-sheet', timeout=120000); pg.wait_for_timeout(300)
    mb = pg.evaluate('A.st().faith.pdfs[0]')
    ok('긴 책 올리기 · 200쪽 넘게', mb['pages'] >= 200 and mb['chars'] > 500000, f"{mb['pages']}쪽 · {mb['chars']}자")
    ok('나눠 읽는다는 안내', '부분으로 나눠' in pg.inner_text('.pf-sheet'))
    fails = {'n': 0}
    def flaky(route):
        body = json.loads(route.request.post_data or '{}')
        if 'notes' in body['output_config']['format']['schema']['properties'] and len([x for x in seen[n0:] if 'notes' in x['output_config']['format']['schema']['properties']]) == 1 and fails['n'] == 0:
            fails['n'] = 1; return route.fulfill(status=529, content_type='application/json', body='{"error":{"type":"overloaded_error","message":"Overloaded"}}')
        fake(route)
    ctx.unroute('https://api.anthropic.com/**'); ctx.route('https://api.anthropic.com/**', flaky)
    pg.click('#pf-go'); pg.wait_for_selector('.pf-sheet .rp-ai-err[role=alert]', timeout=60000)
    done1 = len(seen) - n0
    ok('두 번째 부분에서 끊김 → 오류 표시', done1 == 1 and fails['n'] == 1, f'{done1}')
    pg.click('#pf-go'); pg.wait_for_selector('.pf-sheet .ai-full', timeout=30000); pg.wait_for_timeout(200)
    parts = [x for x in seen[n0:] if 'notes' in x['output_config']['format']['schema']['properties']]
    ok('다시 누르면 첫 부분은 건너뛰고 이어서 · 마지막에 모아 분석', len(parts) >= 2 and len(seen[n0:]) == len(parts) + 1 and '부분 정리' in seen[-1]['messages'][0]['content'], f'부분 {len(parts)} · 전체 {len(seen[n0:])}')
    ok('부분 크기는 1M 안 (글자 수로 45만 자 아래)', all(len(x['messages'][0]['content']) < 450000 for x in parts), str([len(x['messages'][0]['content']) for x in parts]))
    ctx.unroute('https://api.anthropic.com/**'); ctx.route('https://api.anthropic.com/**', fake)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    # 스캔본: PDF 를 그대로 보냄
    with pg.expect_file_chooser() as fc: pg.click('.pf-sec [data-act=pdf-add]')
    fc.value.set_files(scan)
    pg.wait_for_selector('.pf-sheet', timeout=30000); pg.wait_for_timeout(300)
    ok('스캔본으로 알아봄', pg.evaluate('A.st().faith.pdfs[0].kind') == 'scan' and '스캔본' in pg.inner_text('.pf-sheet'))
    pg.click('#pf-go'); pg.wait_for_selector('.pf-sheet .ai-full', timeout=20000)
    c = seen[-1]['messages'][0]['content']
    ok('스캔본은 document 블록(application/pdf)으로', isinstance(c, list) and c[0]['type'] == 'document' and c[0]['source']['media_type'] == 'application/pdf' and len(c[0]['source']['data']) > 1000)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)

    # 다른 기기: 목록 · 정리는 보이고 글은 없음
    ok('목록 3개', pg.locator('.pf-card').count() == 3)
    pg.evaluate("indexedDB.deleteDatabase('dbd-pdf')"); pg.reload(); pg.wait_for_timeout(900)
    pg.click('[data-act=faith-tab][data-v=devo]'); pg.wait_for_timeout(600)
    pg.click('.pf-ana >> nth=2'); pg.wait_for_selector('.pf-sheet'); pg.wait_for_timeout(300)
    ok('글이 없는 기기: 정리는 보이고 물어보기는 올린 기기에서', '은혜는 우리의 행위보다' in pg.inner_text('.pf-sheet') and '올린 기기에서' in pg.inner_text('.pf-sheet') and pg.locator('#pf-q').count() == 0)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    pg.click('.pf-tb >> nth=2'); pg.wait_for_timeout(500)
    ok('글 없는 기기: 원본 보기 대신 안내', pg.locator('.pf-viewer').count() == 0 and '올린 기기에만' in pg.inner_text('.toasts'))
    pg.click('.pf-ana >> nth=2'); pg.wait_for_selector('.pf-sheet'); pg.wait_for_timeout(300)
    pg.click('.app-sheet [data-act=pdf-del]'); pg.wait_for_timeout(300)
    pg.locator('.app-sheet .btn--primary, .app-sheet .btn--danger').last.click(); pg.wait_for_timeout(500)
    ok('지우기 → 목록에서 빠짐', pg.locator('.pf-card').count() == 2)
    ok('콘솔 오류 없음', not errs, '; '.join(errs)[:200])
    if SHOT: pg.wait_for_timeout(3600); pg.mouse.move(0, 0); pg.evaluate("document.querySelector('.pf-sec').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-목록-라이트.png'))
    ctx.close()

    if SHOT:   # 다크
        ctx, pg, errs = run('dark')
        with pg.expect_file_chooser() as fc: pg.click('.pf-sec [data-act=pdf-add]')
        fc.value.set_files(small); pg.wait_for_selector('.pf-sheet', timeout=30000); pg.wait_for_timeout(3600)
        pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-분석전-다크.png'))
        pg.click('#pf-go'); pg.wait_for_selector('.pf-sheet .ai-full', timeout=20000); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-정리-다크.png'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
        pg.wait_for_timeout(3600); pg.mouse.move(0, 0); pg.evaluate("document.querySelector('.pf-sec').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(SHOT, 'v129-묵상자료-목록-다크.png'))
        ok('다크 콘솔 오류 없음', not errs, '; '.join(errs)[:200])
        ctx.close()
    b.close()
print(f'{sum(res)}/{len(res)}')
