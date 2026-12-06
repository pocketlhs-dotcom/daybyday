# 회고 '칸마다 말로 쓰기' 동작 시험 · 브라우저 받아쓰기를 가짜(FakeSR)로 바꿔 흐름만 봅니다
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/voice_test.py
from playwright.sync_api import sync_playwright
import sys
URL = 'http://localhost:8765/index.html#journal'
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

FAKE = r"""
window.__rec = []; window.__srMode = '';
class FakeSR {
  constructor() { this.aborted = false; window.__rec.push(this); }
  start() {
    if (window.__srMode === 'throw') throw new Error('busy');
    setTimeout(() => {
      if (this.aborted) return;
      const m = window.__srMode;
      if (m === 'hang') return;
      this.onstart && this.onstart({});
      if (m === 'deny') { this.onerror && this.onerror({ error: 'not-allowed' }); this.onend && this.onend({}); }
    }, 40);
  }
  stop() { this.onend && this.onend({}); }
  abort() { this.aborted = true; }
  emit(list) {
    const results = list.map(t => { const a = [{ transcript: t, confidence: .9 }]; a.isFinal = true; return a; });
    this.onresult && this.onresult({ results, resultIndex: 0 });
  }
  end() { this.onend && this.onend({}); }
  addEventListener() { } removeEventListener() { }   // 받아쓰기 기록(audiostart 등)용 · 시험에서는 무시
}
window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
"""

def emit(pg, lst): pg.evaluate('l => window.__rec[window.__rec.length - 1].emit(l)', lst)
def cls(pg, k): return pg.evaluate(f"document.querySelector('.jq[data-k={k}]').className")
def val(pg, k): return pg.evaluate(f"document.querySelector('#jq-{k}').value")
def saved(pg, k): return pg.evaluate(f"(A.st().days[A.ui.journalDate].journal||{{}})['{k}']||''")

with sync_playwright() as p:
    import os
    b = p.chromium.launch(**({'executable_path': os.environ['PW_CHROMIUM']} if os.environ.get('PW_CHROMIUM') else {}))
    ctx = b.new_context(viewport={'width': 402, 'height': 874}, service_workers='block')
    ctx.add_init_script(FAKE)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(800)
    pg.evaluate("Object.keys(A.st().days[A.ui.journalDate]?.journal||{}).length && (A.st().days[A.ui.journalDate].journal = null, A.render())")

    ok('제목 옆 일괄 마이크 없음', pg.locator('[data-act=voice]').count() == 0)
    ok('질문 카드 5장 · 모두 접힘', pg.locator('form[data-journal] > .jq').count() == 5 and pg.locator('.jq.open').count() == 0)

    pg.click('.jq[data-k=grateful] .jq-pen'); pg.wait_for_timeout(100)
    ok('연필 → 그 카드만 펼침 · 커서', 'open' in cls(pg, 'grateful') and pg.evaluate('document.activeElement.id') == 'jq-grateful')
    pg.keyboard.type('감사합니다'); pg.wait_for_timeout(650)
    ok('적으면 체크 · 저장', 'has' in cls(pg, 'grateful') and saved(pg, 'grateful') == '감사합니다')
    ok('글로 쓰면 연필만 파랑', pg.get_attribute('.jq[data-k=grateful]', 'data-how') == 't' and pg.evaluate("A.st().days[A.ui.journalDate].journal.via.grateful") == 't')
    ok('진행 표시 1개 적음', '1' in pg.inner_text('#j-saved'))

    pg.click('.jq[data-k=valuable] .jq-q'); pg.wait_for_timeout(100)
    ok('다른 질문 누르면 앞 카드 접힘', 'open' not in cls(pg, 'grateful') and 'open' in cls(pg, 'valuable'))
    pg.click('.jq[data-k=valuable] .jq-q'); pg.wait_for_timeout(100)
    ok('같은 질문 다시 누르면 접힘', 'open' not in cls(pg, 'valuable'))

    pg.click('.jq[data-k=valuable] .jq-mic'); pg.wait_for_timeout(120)
    c = cls(pg, 'valuable')
    ok('막대 → 그 칸 펼침 · 받아쓰기', 'open' in c and 'rec' in c and pg.get_attribute('.jq[data-k=valuable] .jq-mic', 'aria-pressed') == 'true')
    ok('받아쓰는 칸은 잠김(키보드 안 올라옴)', pg.evaluate("document.querySelector('#jq-valuable').readOnly"))
    emit(pg, ['기획서를 끝냈다']); pg.wait_for_timeout(100)
    ok('말로 쓰면 막대 표시(v)', pg.get_attribute('.jq[data-k=valuable]', 'data-how') == 'v')
    ok('말한 내용이 그 칸에만', val(pg, 'valuable') == '기획서를 끝냈다' and val(pg, 'grateful') == '감사합니다')
    pg.wait_for_timeout(1000)
    emit(pg, ['기획서를 끝냈다 다음']); pg.wait_for_timeout(900)
    ok('"다음" → 다음 칸으로 옮겨 듣기 · 명령은 안 적음', 'rec' in cls(pg, 'learned') and val(pg, 'valuable') == '기획서를 끝냈다', cls(pg, 'learned'))

    pg.click('.jq[data-k=attitude] .jq-mic'); pg.wait_for_timeout(120)
    ok('다른 칸 막대 → 그 칸으로 옮김(한 번에 한 칸)', pg.locator('.jq.rec').count() == 1 and 'rec' in cls(pg, 'attitude'))
    pg.wait_for_timeout(1000)
    emit(pg, ['그만']); pg.wait_for_timeout(900)
    ok('"그만" → 멈춤', pg.locator('.jq.rec').count() == 0 and val(pg, 'attitude') == '')

    pg.click('.jq[data-k=improve] .jq-mic'); pg.wait_for_timeout(120)
    pg.click('.jq[data-k=improve] .jq-mic'); pg.wait_for_timeout(80)
    ok('막대 다시 누르면 멈춤', pg.locator('.jq.rec').count() == 0)

    pg.click('.jq[data-k=improve] .jq-mic'); pg.wait_for_timeout(120)
    emit(pg, ['일찍 자기']); pg.wait_for_timeout(80)
    pg.click('#jq-improve'); pg.wait_for_timeout(80)
    ok('받아쓰는 칸을 누르면 멈추고 바로 고치기', pg.locator('.jq.rec').count() == 0 and pg.evaluate("document.activeElement.id") == 'jq-improve' and not pg.evaluate("document.activeElement.readOnly"))
    pg.wait_for_timeout(600)
    pg.keyboard.type('!'); pg.wait_for_timeout(50)
    ok('말로 쓰고 손으로 고치면 둘 다(tv)', pg.get_attribute('.jq[data-k=improve]', 'data-how') == 'tv')
    ok('받아쓴 내용 저장', saved(pg, 'improve') == '일찍 자기!')

    pg.click('.jq[data-k=grateful] .jq-mic'); pg.wait_for_timeout(120)
    pg.evaluate('window.__rec[window.__rec.length - 1].end()'); pg.wait_for_timeout(150)
    ok('기기가 듣기를 끝내면 같은 칸 이어 듣기', 'rec' in cls(pg, 'grateful'))
    emit(pg, ['또 감사']); pg.wait_for_timeout(80)
    ok('이어 적기(앞 글 뒤에)', val(pg, 'grateful') == '감사합니다 또 감사', val(pg, 'grateful'))
    pg.evaluate('A.render()'); pg.wait_for_timeout(80)
    ok('다시 그려도 받아쓰기 유지', 'rec' in cls(pg, 'grateful') and pg.evaluate("document.querySelector('#jq-grateful').readOnly"))
    pg.evaluate("A.acts['j-go']({ dataset: { d: A.D.addDays(A.ui.journalDate, -1) } })")
    pg.wait_for_timeout(120)
    ok('다른 날짜로 가면 끝남', pg.evaluate('document.querySelectorAll(".jq.rec").length') == 0)

    pg.goto(URL); pg.evaluate("window.__srMode = 'deny'"); pg.wait_for_timeout(500)
    pg.click('.jq[data-k=learned] .jq-mic'); pg.wait_for_timeout(200)
    ok('마이크 거절 → 멈추고 안내', pg.locator('.jq.rec').count() == 0 and '마이크' in pg.inner_text('#toasts'))
    n0 = pg.evaluate('window.__rec.length')
    pg.click('.jq[data-k=attitude] .jq-mic'); pg.wait_for_timeout(200)
    ok('막힌 걸 기억 → 다시 눌러도 받아쓰기를 또 켜지 않음', pg.evaluate('window.__rec.length') == n0)
    ok('대신 그 칸을 열고 커서 · 키보드 🎤 안내', pg.evaluate('document.activeElement.id') == 'jq-attitude' and '🎤' in pg.inner_text('.jq[data-k=attitude] .jq-st') and pg.is_visible('.jq[data-k=attitude] .jq-retry'))
    pg.keyboard.type('키보드 받아쓰기'); pg.wait_for_timeout(50)
    ok('막대로 열어 키보드 🎤로 적으면 말로 침', pg.get_attribute('.jq[data-k=attitude]', 'data-how') == 'v')
    pg.click('.jq[data-k=attitude] .jq-mic'); pg.click('.jq[data-k=attitude] .jq-mic'); pg.wait_for_timeout(200)
    ok('같은 안내가 겹쳐 쌓이지 않음', pg.evaluate("[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).filter((t,i,a)=>a.indexOf(t)!==i).length") == 0)
    pg.evaluate("window.__srMode = ''")
    pg.click('.jq[data-k=attitude] .jq-retry'); pg.wait_for_timeout(200)
    ok('다시 시도 → 받아쓰기 다시 켬', 'rec' in cls(pg, 'attitude'))
    pg.click('.jq[data-k=attitude] .jq-mic'); pg.wait_for_timeout(80)

    ok('페이지 오류 없음', not errs, '; '.join(errs[:3]))
    b.close()

print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
