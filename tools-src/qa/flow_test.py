# 붙여 넣은 흐름도 · 탭 표 (v307) 화면 점검. 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/flow_test.py [화면 저장 폴더]
from playwright.sync_api import sync_playwright
import json, sys, os
OUT = sys.argv[1]
T1 = "번아웃의 구조\n높은 실무 역량과 책임감\n↓\n많은 업무에 직접 개입\n↓\n사고하고 시장을 해석할 시간의 부족\n↓\n시장 변화에 대한 대응력 저하\n↓\n성과에 대한 압박 증가\n↓\n**더 많은 실무에 직접 개입**\n\n🔄 동일한 구조의 반복"
T2 = "역할 전환\n기존의 성과 창출 구조\n\n문제 발견\n\n↓\n\n전략 수립\n\n↓\n\n직접 실행\n\n↓\n\n결과물 완성\n\n↓\n\n**성과 창출**\n\n새로운 성과 창출 구조\n\n시장 변화 감지\n\n↓\n\n가설과 의사결정\n\n↓\n\n빠른 아웃풋\n\n↓\n\n시장 반응 및 해석\n\n↓\n\n**전략 수정 및 반복**\n\n실행의 완성도를 책임지는 사람에서 시장 적응의 속도와 방향을 책임지는 사람으로"
T3 = "표 두 가지\n탭으로 온 표\n구분\t기존\t새로운\n역할\t실행자\t방향 설정자\n시간\t실무 80%\t해석 50%\n\n바깥 | 없는 표\n구분 | 기존 | 새로운\n:--- | :---: | ---\n역할 | 실행자 | 방향\n\n칸 안 흐름\n| 기존 | 새로운 |\n|---|---|\n| 문제 발견<br>↓<br>전략 수립<br>↓<br>**성과** | 감지 ↓ 가설 ↓ 반복 |"
T4 = "코드 블록 흐름\n```\n높은 역량\n↓\n직접 개입\n↓\n시간 부족\n```\n한 줄: 계획 ↓ 실행 ↓ 회고"
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block', color_scheme=scheme, device_scale_factor=2)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:8765/index.html#journal'); pg.wait_for_timeout(900)
        pg.evaluate("""(([sc, ts]) => { const T = A.D.today(); A.commit(s => { s.settings.theme = sc; const d = A.D.getDay(T); d.journal = Object.assign({}, d.journal, { 'log-faith': ts.map((t, i) => ({ id: 'lg' + i, t, at: Date.now() - i * 1e5 })) }); }); })""", [scheme, [T1, T2, T3, T4]])
        pg.wait_for_timeout(500)
        for i in range(4):
            el = pg.locator(f'.jpane[data-pane=faith] .jl-tx[data-id="lg{i}"]')
            el.scroll_into_view_if_needed(); el.screenshot(path=f'{OUT}/{scheme}-{i}.png')
        print(scheme, 'fl', pg.locator('.jl-fl').count(), 'fl2', pg.locator('.jl-fl2').count(), 'tbl', pg.locator('.jl-tbl').count(), 'fence', pg.evaluate("document.body.innerText.includes('```')"), errs)
        ctx.close()
    # 좁은 화면
    ctx = b.new_context(viewport={'width': 320, 'height': 700}, service_workers='block', device_scale_factor=1)
    pg = ctx.new_page(); pg.goto('http://localhost:8765/index.html#journal'); pg.wait_for_timeout(900)
    pg.evaluate("""(ts => { const T = A.D.today(); A.commit(s => { const d = A.D.getDay(T); d.journal = Object.assign({}, d.journal, { 'log-faith': ts.map((t, i) => ({ id: 'lg' + i, t, at: Date.now() })) }); }); })""", [T2])
    pg.wait_for_timeout(400); el = pg.locator('.jl-tx[data-id="lg0"]'); el.scroll_into_view_if_needed(); el.screenshot(path=f'{OUT}/narrow.png')
