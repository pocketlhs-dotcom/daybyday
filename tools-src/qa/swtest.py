"""DAY BY DAY 서비스 워커 갱신 시험.
GitHub Pages 처럼 Cache-Control: max-age=600 을 보내는 로컬 서버에서
'앱 완전히 닫았다 열기'(브라우저 프로필을 유지한 채 다시 띄우기)를 흉내 냅니다.

A. 문제 재현: v1 → v2 배포 → 두 번 열어도 옛 화면인지
B. 고친 뒤:  v1 → v3 배포 → 두 번 열면 새 화면인지
C. v3 이후 자동 갱신: 앞으로 가져오기(visibilitychange) → 스스로 새로고침 + 알림
D. 시트가 열려 있으면 기다렸다가 닫은 뒤 새로고침
E. 설정 → 최신 버전 받기
F. 오프라인에서 열기
"""
import functools, http.server, os, re, shutil, socketserver, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

REPO = '/home/user/dbd'
ROOT = '/tmp/swt'
SITE = ROOT + '/site'
PORT = 8780
URL = f'http://localhost:{PORT}/'
results = []


def check(name, ok, detail=''):
    results.append((name, bool(ok)))
    print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else ''), flush=True)


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600')   # GitHub Pages 와 같은 10분 보관
        super().end_headers()

    def log_message(self, *a):
        pass


def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), functools.partial(H, directory=SITE))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def put_commit(rev):
    shutil.rmtree(SITE, ignore_errors=True)
    os.makedirs(SITE)
    subprocess.run(f'git -C {REPO} archive {rev} | tar -x -C {SITE}', shell=True, check=True)


def put_worktree():
    files = subprocess.run(['git', '-C', REPO, 'ls-files'], capture_output=True, text=True, check=True).stdout.split()
    for f in files:
        os.makedirs(os.path.dirname(f'{SITE}/{f}'), exist_ok=True)
        shutil.copy(f'{REPO}/{f}', f'{SITE}/{f}')


def bump(n, marker):
    p = f'{SITE}/sw.js'
    s = open(p, encoding='utf-8').read()
    s = re.sub(r"const VERSION = '[^']+'", f"const VERSION = 'dbd-v{n}'", s)
    open(p, 'w', encoding='utf-8').write(s)
    p = f'{SITE}/index.html'
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<meta name="t-marker"[^>]*>\n', '', s)
    s = s.replace('<title>', f'<meta name="t-marker" content="{marker}">\n<title>', 1)
    open(p, 'w', encoding='utf-8').write(s)


STATE_JS = """async () => ({
  ctrl: !!navigator.serviceWorker.controller,
  keys: await caches.keys(),
  marker: (document.querySelector('meta[name=t-marker]') || {}).content || null,
  updater: document.documentElement.outerHTML.includes('dbd-updated'),
  logo: !!document.querySelector('.topbar .brand svg.logo'),
  toasts: [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent)
})"""


def launch(pw, profile):
    return pw.chromium.launch_persistent_context(profile, executable_path='/usr/bin/google-chrome', headless=True,
                                                 viewport={'width': 390, 'height': 844}, args=['--no-sandbox'])


def cold_open(pw, profile, wait_key=None, settle=1.5):
    """앱을 완전히 닫았다 여는 것과 같음: 브라우저를 새로 띄워 같은 프로필로 열기"""
    ctx = launch(pw, profile)
    page = ctx.pages[0] if ctx.pages else ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL + '#today')
    page.wait_for_selector('.topbar .brand', timeout=15000)
    time.sleep(settle)
    if wait_key:
        try:
            page.wait_for_function(f"caches.keys().then(k => k.includes('{wait_key}'))", timeout=20000, polling=300)
        except Exception:
            pass
    st = page.evaluate(STATE_JS)
    return ctx, page, st, errs


def main():
    shutil.rmtree(ROOT, ignore_errors=True)
    os.makedirs(ROOT)
    put_commit('d61b78a')            # 디자인 고도화 전 (dbd-v1)
    httpd = serve()
    with sync_playwright() as pw:
        # ---------------- A. 문제 재현 (v1 → v2) ----------------
        if not os.environ.get('SKIP_A'):
            prof = ROOT + '/profA'
            ctx, page, st, _ = cold_open(pw, prof, wait_key='dbd-v1')
            check('A0 v1 설치', 'dbd-v1' in st['keys'] and not st['logo'], st['keys'])
            ctx.close()
            put_commit('9a65aba')        # 고도화 배포 (dbd-v2) — 지난번 배포 그대로
            ctx, page, st, _ = cold_open(pw, prof, wait_key='dbd-v2', settle=3)
            ctx.close()
            ctx, page, st, _ = cold_open(pw, prof)
            check('A2 [문제 재현] v2 배포 뒤 두 번 열어도 옛 화면', not st['logo'], f"keys={st['keys']} logo={st['logo']}")
            ctx.close()

        # ---------------- B. 고친 뒤 (v1 → v3) ----------------
        put_commit('d61b78a')
        prof = ROOT + '/profB'
        ctx, page, st, _ = cold_open(pw, prof, wait_key='dbd-v1')
        check('B0 v1 설치', 'dbd-v1' in st['keys'] and not st['logo'], st['keys'])
        ctx.close()
        put_worktree()               # 지금 작업본 (sw.js 의 VERSION 그대로 · dbd-v3 이후 어느 버전이든)
        CUR = re.search(r"const VERSION = '([^']+)'", open(f'{REPO}/sw.js', encoding='utf-8').read()).group(1)
        ctx, page, st, _ = cold_open(pw, prof, wait_key=CUR, settle=3)
        check(f'B1 첫 번째 열기: 뒤에서 {CUR} 받기', CUR in st['keys'], f"keys={st['keys']} logo={st['logo']}")
        ctx.close()
        ctx, page, st, errs = cold_open(pw, prof)
        check('B2 두 번째 열기: 새 화면', st['logo'] and st['updater'] and st['keys'] == [CUR], f"keys={st['keys']} logo={st['logo']}")
        check('B2 화면 오류 없음', not errs, errs[:2])

        # ---------------- C. 자동 갱신 ----------------
        bump(4, 'v4')
        with page.expect_navigation(timeout=30000):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        page.wait_for_selector('.topbar .brand', timeout=15000)
        time.sleep(0.8)
        st = page.evaluate(STATE_JS)
        check('C 앞으로 가져오면 v4 로 스스로 새로고침', st['marker'] == 'v4' and st['keys'] == ['dbd-v4'], f"marker={st['marker']} keys={st['keys']}")
        check('C 알림 "새 버전으로 바꿨어요"', any('새 버전으로 바꿨어요' in t for t in st['toasts']), st['toasts'])

        # ---------------- D. 시트가 열려 있으면 기다림 ----------------
        page.click('[data-act=ev-new]')
        page.wait_for_selector('.app-sheet', timeout=5000)
        page.evaluate('window.__stay = 1')
        bump(5, 'v5')
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        try:
            page.wait_for_function("caches.keys().then(k => k.includes('dbd-v5'))", timeout=20000, polling=300)
        except Exception:
            pass
        time.sleep(4)
        stay = page.evaluate('window.__stay === 1 && !!document.querySelector(".app-sheet")')
        check('D 시트가 열린 동안은 새로고침하지 않음', stay)
        with page.expect_navigation(timeout=15000):
            page.click('.app-sheet [data-act=close-sheet]')
        page.wait_for_selector('.topbar .brand', timeout=15000)
        st = page.evaluate(STATE_JS)
        check('D 시트를 닫으면 v5 로 새로고침', st['marker'] == 'v5', st['marker'])

        # ---------------- E. 설정 → 최신 버전 받기 ----------------
        page.goto(URL + '#prefs')
        page.wait_for_selector('#app-ver', timeout=10000)
        page.wait_for_function("document.querySelector('#app-ver').textContent.includes('v5')", timeout=10000)
        check('E 설정에 앱 버전 표시', 'v5' in page.text_content('#app-ver'), page.text_content('#app-ver'))
        bump(6, 'v6')
        with page.expect_navigation(timeout=30000):
            page.click('[data-act=app-refresh]')
        page.wait_for_selector('.topbar .brand', timeout=15000)
        page.wait_for_selector('#toasts .toast', timeout=5000)
        first_toasts = page.evaluate("[...document.querySelectorAll('#toasts .toast')].map(t => t.textContent)")
        page.wait_for_function('!!navigator.serviceWorker.controller', timeout=20000)
        page.wait_for_function("document.querySelector('#app-ver') && document.querySelector('#app-ver').textContent.includes('v6')", timeout=20000)
        st = page.evaluate(STATE_JS)
        check('E 최신 버전 받기 → v6 화면 · 저장본', st['marker'] == 'v6' and st['keys'] == ['dbd-v6'], f"marker={st['marker']} keys={st['keys']}")
        check('E 알림 "최신 버전으로 다시 받았어요"', any('최신 버전으로 다시 받았어요' in t for t in first_toasts), first_toasts)
        check('E 버전 글자 갱신', 'v6' in page.text_content('#app-ver'), page.text_content('#app-ver'))

        # ---------------- F. 오프라인 ----------------
        ctx.set_offline(True)
        page.goto(URL + '#today')
        ok = True
        try:
            page.wait_for_selector('.topbar .brand svg.logo', timeout=10000)
        except Exception:
            ok = False
        check('F 오프라인에서도 열림', ok)
        ctx.set_offline(False)
        ctx.close()
    httpd.shutdown()
    bad = [n for n, ok in results if not ok]
    print(f'\n{len(results) - len(bad)}/{len(results)} passed' + (f'  FAILED: {bad}' if bad else ''))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
