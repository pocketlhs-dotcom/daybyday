# 회고 '말로 쓰기' 동작 시험 · 브라우저 받아쓰기를 가짜(FakeSR)로 바꿔 흐름만 봅니다
# 실행: 저장소 폴더에서 python3 -m http.server 8765 → python3 tools-src/qa/voice_test.py
from playwright.sync_api import sync_playwright
import sys
URL = 'http://localhost:8765/index.html#journal'
res = []
def ok(n, c, d=''):
    res.append(c); print(('PASS ' if c else 'FAIL ') + n + (f'  [{d}]' if d else ''))

FAKE = r"""
window.__rec = []; window.__srMode = ''; window.__spoken = [];
class FakeSR {
  constructor() { this.aborted = false; this.started = false; window.__rec.push(this); }
  start() {
    if (window.__srMode === 'throw') throw new Error('busy');
    this.started = true;
    setTimeout(() => {
      if (this.aborted) return;
      const m = window.__srMode;
      if (m === 'hang') return;
      this.onstart && this.onstart({});
      if (m === 'deny') { this.onerror && this.onerror({ error: 'not-allowed' }); this.onend && this.onend({}); }
      if (m === 'quick') { this.onend && this.onend({}); }
    }, 40);
  }
  stop() { this.onend && this.onend({}); }
  abort() { this.aborted = true; }
  emit(list) {
    const results = list.map(([t, f]) => { const a = [{ transcript: t, confidence: .9 }]; a.isFinal = !!f; return a; });
    this.onresult && this.onresult({ results, resultIndex: 0 });
  }
  end() { this.onend && this.onend({}); }
}
window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
const ss = { speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend({}), 120); }, cancel() { }, getVoices() { return [{ lang: 'ko-KR', name: 'Yuna' }]; } };
Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true });
window.SpeechSynthesisUtterance = function (t) { this.text = t; };
"""

def rec(pg):  # 지금 듣는 가짜 인식기 번호
    return pg.evaluate('window.__rec.length - 1')
def emit(pg, lst):
    pg.evaluate('l => window.__rec[window.__rec.length - 1].emit(l)', lst)
def st(pg):
    return pg.evaluate("(document.querySelector('.vo-dock:not(.out)')||{}).dataset?.st || ''")
def cur(pg):
    return pg.evaluate("(document.querySelector('.fld.vo-on textarea')||{}).dataset?.k || ''")
def val(pg, k):
    return pg.evaluate(f"document.querySelector('[data-journal] textarea[data-k={k}]').value")
def toasts(pg):
    return pg.evaluate("[...document.querySelectorAll('#toasts .toast span')].map(s=>s.textContent).join(' | ')")
def clear_journal(pg):
    pg.evaluate("""() => { const d = DBD.getDay(A.ui.journalDate); if (d) { d.journal = {}; } A.render(); }""")

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.add_init_script(FAKE)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(900)
    clear_journal(pg); pg.wait_for_timeout(200)
    keys = pg.evaluate("[...document.querySelectorAll('[data-journal] textarea[data-bind=journal]')].filter(t=>!t.closest('details:not([open])')).map(t=>t.dataset.k)")
    ok('보이는 질문 5개', len(keys) == 5, ','.join(keys))
    ok('마이크 버튼 있음 · 꺼짐', pg.get_attribute('[data-act=voice]', 'aria-pressed') == 'false')

    # 1 켜기
    pg.click('[data-act=voice]'); pg.wait_for_timeout(150)
    ok('카드 뜸 · 듣는 중', st(pg) == 'listen', st(pg))
    ok('버튼 눌림 · body.voicing · 바쁨 표시', pg.get_attribute('[data-act=voice]', 'aria-pressed') == 'true' and pg.evaluate("document.body.classList.contains('voicing') && A.S.holdFn()"))
    ok('첫 질문 강조', cur(pg) == keys[0], cur(pg))
    ok('칸 잠금(키보드 안 뜸)', pg.evaluate("[...document.querySelectorAll('[data-journal] textarea')].every(t=>t.readOnly)"))
    ok('카드 질문 글자 = 칸 이름', pg.text_content('.vo-q') == pg.text_content(f'label[for=jq-{keys[0]}]'), pg.text_content('.vo-q'))
    ok('번호 01/05', pg.text_content('.vo-n') == '01/05', pg.text_content('.vo-n'))
    r0 = pg.evaluate("() => {const r=window.__rec.at(-1); return [r.lang, r.continuous, r.interimResults]}")
    ok('인식 설정 ko-KR · 이어 듣기 · 중간 결과', r0 == ['ko-KR', True, True], str(r0))

    # 2 중간 결과 → 칸에 바로
    emit(pg, [['오늘 가족과', False]]); pg.wait_for_timeout(60)
    ok('중간 결과 바로 적힘', val(pg, keys[0]) == '오늘 가족과', val(pg, keys[0]))
    ok('말하는 동안 막대 뜀', pg.evaluate("document.body.classList.contains('vo-talk')"))
    emit(pg, [['오늘 가족과 저녁을 먹어서 감사해요', True]]); pg.wait_for_timeout(60)
    ok('확정 결과로 바뀜', val(pg, keys[0]) == '오늘 가족과 저녁을 먹어서 감사해요')
    # 3 쉼 → 넘어가기 표시 → 다음 질문
    pg.wait_for_timeout(1350)
    ok('1.2초 쉬면 넘어가기 표시', st(pg) == 'wait' and pg.evaluate("document.querySelector('.vo-dock').classList.contains('counting')"), st(pg))
    emit(pg, [['오늘 가족과 저녁을 먹어서 감사해요', True], [' 정말로', False]]); pg.wait_for_timeout(60)
    ok('다시 말하면 넘어가기 취소', st(pg) == 'listen' and not pg.evaluate("document.querySelector('.vo-dock').classList.contains('counting')"), st(pg))
    pg.wait_for_timeout(1300 + 2500)
    ok('조용하면 다음 질문으로', cur(pg) == keys[1] and pg.text_content('.vo-n') == '02/05', cur(pg))
    ok('앞 인식기는 끊김 · 새 인식기', pg.evaluate("window.__rec.at(-2).aborted") and st(pg) == 'listen')
    saved = pg.evaluate(f"DBD.getDay(A.ui.journalDate).journal.{keys[0]}")
    ok('저장소에 들어감', saved == '오늘 가족과 저녁을 먹어서 감사해요 정말로', saved)

    # 4 말로 '다음'
    emit(pg, [['아침 운동한 시간', True]]); pg.wait_for_timeout(1000)
    emit(pg, [['아침 운동한 시간', True], [' 다음', True]]); pg.wait_for_timeout(900)
    ok('"다음" 이라고 말하면 넘어감', cur(pg) == keys[2], cur(pg))
    ok('"다음" 은 기록에서 빠짐', val(pg, keys[1]) == '아침 운동한 시간', val(pg, keys[1]))
    # 5 질문 칸 눌러 되돌아가기
    pg.click(f'label[for=jq-{keys[0]}]'); pg.wait_for_timeout(150)
    ok('다른 칸 누르면 그 질문으로', cur(pg) == keys[0] and pg.text_content('.vo-n') == '01/05', cur(pg))
    ok('누른 칸에 포커스 · 키보드 없음(잠김)', pg.evaluate("document.activeElement.tagName") != 'TEXTAREA' or pg.evaluate("document.activeElement.readOnly"))
    emit(pg, [['그리고 건강', True]]); pg.wait_for_timeout(60)
    ok('기존 글 뒤에 띄어 덧붙임', val(pg, keys[0]) == '오늘 가족과 저녁을 먹어서 감사해요 정말로 그리고 건강', val(pg, keys[0]))
    # 6 기기가 듣기를 스스로 끝냄 → 같은 질문 이어 듣기
    n = rec(pg); pg.evaluate("window.__rec.at(-1).end()"); pg.wait_for_timeout(150)
    ok('스스로 끝나면 다시 켬', rec(pg) == n + 1 and st(pg) in ('listen', 'wait'), st(pg))
    emit(pg, [['감사', True]]); pg.wait_for_timeout(60)
    ok('다시 켠 뒤에도 이어 적음', val(pg, keys[0]).endswith('그리고 건강 감사'), val(pg, keys[0]))
    # 7 '다음' 버튼 · 마지막은 '마치기'
    pg.click('.vo-go'); pg.wait_for_timeout(120)
    ok('다음 버튼', cur(pg) == keys[1])
    for _ in range(3): pg.click('.vo-go'); pg.wait_for_timeout(120)
    ok('마지막 질문 버튼 = 마치기', pg.text_content('.vo-go span') == '마치기' and cur(pg) == keys[4], pg.text_content('.vo-go span'))
    # 8 '그만' 이라고 말하면 끝
    emit(pg, [['그만', True]]); pg.wait_for_timeout(900)
    ok('"그만" 이라고 말하면 끝', not pg.evaluate("document.body.classList.contains('voicing')") and pg.get_attribute('[data-act=voice]', 'aria-pressed') == 'false')
    pg.wait_for_timeout(400)
    ok('카드 사라짐 · 칸 잠금 풀림', pg.query_selector('.vo-dock') is None and not pg.evaluate("[...document.querySelectorAll('[data-journal] textarea')].some(t=>t.readOnly)"))
    ok('끝 안내', '말한 내용을 회고에 적었어요' in toasts(pg), toasts(pg))
    ok('"그만" 은 기록에 없음', val(pg, keys[4]) == '', val(pg, keys[4]))

    # 9 안드로이드식 되풀이 결과 · 아이폰식 앞말 버림
    clear_journal(pg); pg.wait_for_timeout(150)
    pg.click('[data-act=voice]'); pg.wait_for_timeout(150)
    emit(pg, [['오늘은', True], ['오늘은 좋았다', True]]); pg.wait_for_timeout(60)
    ok('되풀이 결과는 한 번만', val(pg, keys[0]) == '오늘은 좋았다', val(pg, keys[0]))
    pg.click('.vo-go'); pg.wait_for_timeout(120)
    emit(pg, [['오늘 가장 가치 있었던 건 아이와 산책한 시간', False]]); pg.wait_for_timeout(60)
    emit(pg, [['그리고 독서', False]]); pg.wait_for_timeout(60)
    ok('앞말을 버리고 새로 시작해도 앞말 지킴', val(pg, keys[1]) == '오늘 가장 가치 있었던 건 아이와 산책한 시간 그리고 독서', val(pg, keys[1]))
    pg.click('[data-act=vo-stop]'); pg.wait_for_timeout(400)
    ok('■ 로 끝내기', pg.query_selector('.vo-dock') is None)

    # 10 연달아 바로 끝나면 멈춤 → 이어 말하기
    pg.evaluate("window.__srMode='quick'")
    pg.click('[data-act=voice]'); pg.wait_for_timeout(700)
    ok('세 번 연달아 바로 끝나면 멈춤', st(pg) == 'paused' and pg.text_content('.vo-go span') == '이어 말하기', st(pg))
    pg.evaluate("window.__srMode=''"); pg.click('.vo-go'); pg.wait_for_timeout(150)
    ok('이어 말하기 → 다시 듣기', st(pg) == 'listen', st(pg))
    pg.click('[data-act=voice]'); pg.wait_for_timeout(400)
    ok('제목 옆 버튼으로도 끝냄', pg.query_selector('.vo-dock') is None)

    # 11 아무 신호 없음(아이폰 홈 화면 앱 멈춤) → 5초 뒤 멈춤 + 안내
    pg.evaluate("window.__srMode='hang'")
    pg.click('[data-act=voice]'); pg.wait_for_timeout(5300)
    ok('신호 없으면 5초 뒤 멈춤', st(pg) == 'paused', st(pg))
    ok('키보드 받아쓰기 안내', '키보드의 🎤' in toasts(pg), toasts(pg))
    pg.evaluate("window.__srMode=''"); pg.click('[data-act=vo-stop]'); pg.wait_for_timeout(400)

    # 12 권한 거절
    pg.evaluate("window.__srMode='deny'")
    pg.click('[data-act=voice]'); pg.wait_for_timeout(300)
    ok('권한 거절 → 끝내고 안내', pg.query_selector('.vo-dock:not(.out)') is None and '마이크를 허용' in toasts(pg), toasts(pg))
    pg.evaluate("window.__srMode=''")

    # 13 질문 읽어 주기
    pg.wait_for_timeout(400)
    pg.click('[data-act=voice]'); pg.wait_for_timeout(150)
    pg.click('[data-act=vo-tts]'); pg.wait_for_timeout(60)
    ok('읽어 주기 켜면 지금 질문부터 읽음', st(pg) == 'speak' and len(pg.evaluate('window.__spoken')) == 1, st(pg))
    pg.wait_for_timeout(600)
    ok('읽은 뒤 듣기', st(pg) == 'listen', st(pg))
    pg.click('.vo-go'); pg.wait_for_timeout(60)
    ok('다음 질문도 읽음', st(pg) == 'speak' and pg.evaluate('window.__spoken.at(-1)') == pg.text_content('.vo-q'), pg.evaluate('window.__spoken.at(-1)'))
    pg.click('[data-act=vo-tts]'); pg.wait_for_timeout(100)
    ok('읽는 중 끄면 바로 듣기', st(pg) == 'listen' and pg.evaluate("localStorage.getItem('dbd-vo-tts')") == '0', st(pg))

    # 14 다른 화면으로 가면 끝 · 다른 날짜로 가면 끝
    emit(pg, [['좋았다', True]]); pg.wait_for_timeout(60)
    pg.evaluate("location.hash='today'"); pg.wait_for_timeout(500)
    ok('다른 화면 → 끝 · 저장', not pg.evaluate("document.body.classList.contains('voicing')") and pg.query_selector('.vo-dock:not(.out)') is None)
    pg.evaluate("location.hash='journal'"); pg.wait_for_timeout(500)
    pg.click('[data-act=voice]'); pg.wait_for_timeout(150)
    pg.click('.datebar .week button >> nth=0'); pg.wait_for_timeout(300)
    ok('다른 날짜 → 끝', not pg.evaluate("document.body.classList.contains('voicing')"))
    pg.click('[data-act=db-today]') if pg.query_selector('[data-act=db-today]') else None
    pg.wait_for_timeout(300)

    # 15 다시 그려도(동기화 등) 이어짐
    pg.click('[data-act=voice]'); pg.wait_for_timeout(150)
    k = cur(pg); pg.evaluate('A.render()'); pg.wait_for_timeout(100)
    ok('다시 그려도 카드 · 강조 · 잠금 유지', st(pg) == 'listen' and cur(pg) == k and pg.evaluate("document.querySelector('.fld.vo-on textarea').readOnly") and pg.get_attribute('[data-act=voice]', 'aria-pressed') == 'true')
    # 16 앱을 내리면 멈춤
    pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(60)
    ok('앱을 내리면 멈춤', st(pg) == 'paused', st(pg))
    pg.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(200)
    ok('돌아와도 카드 유지(멈춤)', st(pg) == 'paused', st(pg))
    pg.click('[data-act=vo-stop]'); pg.wait_for_timeout(400)
    ok('페이지 오류 없음', not errs, ' / '.join(errs))
    ctx.close()

    # 17 받아쓰기가 없는 브라우저 → 키보드 받아쓰기 안내 + 빈 칸 커서
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx2.add_init_script("delete window.SpeechRecognition; delete window.webkitSpeechRecognition;")
    p2 = ctx2.new_page(); e2 = []; p2.on('pageerror', lambda e: e2.append(str(e)))
    p2.goto(URL); p2.wait_for_timeout(900)
    has = p2.evaluate("!!(window.SpeechRecognition||window.webkitSpeechRecognition)")
    p2.click('[data-act=voice]'); p2.wait_for_timeout(200)
    ok('받아쓰기 없음 → 안내', (not has) and '키보드의 🎤' in toasts(p2), toasts(p2))
    ok('받아쓰기 없음 → 빈 칸에 커서', p2.evaluate("document.activeElement.matches('[data-journal] textarea')"))
    ok('받아쓰기 없음 → 카드 안 뜸', p2.query_selector('.vo-dock') is None)
    ok('페이지 오류 없음(받아쓰기 없음)', not e2, ' / '.join(e2))
    b.close()

print(f'\n{sum(res)}/{len(res)} 통과')
sys.exit(0 if all(res) else 1)
