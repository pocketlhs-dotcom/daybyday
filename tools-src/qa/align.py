"""정렬 점검: 화면 · 시트를 돌며 DOM 위치로 어긋남을 찾습니다.
python3 align.py <port> <outdir> [width]
- row   : 같은 줄에 놓인 컨트롤(입력 · 버튼 · 세그먼트 · 스위치 · 칩)의 높이 / 세로 가운데 차이
- col   : 두 칸(.two · .three) 폼에서 칸마다 컨트롤 윗선 · 높이 차이
- text  : 테두리 · 면이 있는 작은 상자 안 글자의 세로 가운데 어긋남
- round : 글자 버튼이 동그랗게 보일 만큼 좁음
- head  : 가운데 정렬 줄(.sec>header · .sh-head · .row)에서 아이템 세로 가운데 차이
- icon  : 버튼 안 아이콘과 글자의 세로 가운데 차이
- check : 체크 원과 옆 첫 줄 글자의 세로 가운데 차이
- left  : 같은 카드 안 바로 아래 요소들의 왼쪽 시작선이 1–6px 어긋남
"""
import json, os, sys
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else '8765'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/align'
W = int(sys.argv[3]) if len(sys.argv) > 3 else 402
os.makedirs(OUT, exist_ok=True)

CHECK_JS = r"""
(rootSel) => {
  const root = rootSel ? document.querySelector(rootSel) : document;
  if (!root) return [];
  const out = [];
  const R = el => el.getBoundingClientRect();
  const cs = el => getComputedStyle(el);
  const vis = el => { const r = R(el), s = cs(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
  const inSheet = el => !!el.closest('.app-sheet');
  const ok = el => vis(el) && (rootSel ? true : !inSheet(el)) && !el.closest('.tabbar,.side,.toasts');
  const nm = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; if (el.classList.length) s += '.' + [...el.classList].slice(0, 3).join('.'); const t = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 14); return s + (t ? ' "' + t + '"' : ''); };
  const alpha = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const boxed = el => { const s = cs(el); return alpha(s.backgroundColor) > 0.02 || (parseFloat(s.borderTopWidth) > 0 && alpha(s.borderTopColor) > 0.02) || (s.boxShadow && s.boxShadow !== 'none'); };
  const mid = r => (r.top + r.bottom) / 2;
  const textRect = el => {   // 요소 안 글자(텍스트 노드)의 실제 줄 상자
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 });
    let n, rs = [];
    while ((n = w.nextNode())) { const p = n.parentElement; if (!vis(p) || p.closest('svg')) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 0) rs.push(r); }
    if (!rs.length) return null;
    const first = rs.reduce((a, b) => (b.top < a.top ? b : a));
    const line = rs.filter(r => Math.abs(mid(r) - mid(first)) < first.height / 2);
    return { top: Math.min(...line.map(r => r.top)), bottom: Math.max(...line.map(r => r.bottom)), left: Math.min(...line.map(r => r.left)), lines: new Set(rs.map(r => Math.round(r.top))).size };
  };
  const CTRL = 'input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not(.sr-only),select,.btn,.seg,.sw,.chip,.catpick>button,.ibtn,textarea';
  // ---- row: 같은 부모 안에서 같은 줄에 놓인 컨트롤 ----
  const ctrls = [...root.querySelectorAll(CTRL)].filter(ok);
  const parents = new Set(ctrls.map(e => e.parentElement));
  for (const p of parents) {
    const kids = [...p.children].filter(c => ok(c) && c.matches(CTRL) && !c.matches('textarea'));
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = R(kids[i]), b = R(kids[j]);
      if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) <= 0) continue;
      const bothBoxed = boxed(kids[i]) && boxed(kids[j]);
      const dh = Math.abs(a.height - b.height), dc = Math.abs(mid(a) - mid(b));
      if ((bothBoxed && dh > 1.5) || dc > 1.5) out.push(['row', nm(kids[i]) + ' | ' + nm(kids[j]), `h ${a.height.toFixed(0)}/${b.height.toFixed(0)} · 가운데차 ${dc.toFixed(1)}`]);
    }
  }
  // ---- col: 두 칸 폼 ----
  for (const g of root.querySelectorAll('.two,.three,.grid2')) {
    if (!ok(g)) continue;
    const cols = [...g.children].filter(ok);
    const firsts = cols.map(c => { const k = c.querySelector('input:not([type=hidden]),select,textarea,.seg,.sw,.chips,.catpick,.row'); return k && ok(k) ? k : null; });
    if (firsts.some(f => !f) || cols.length < 2) continue;
    const rs = firsts.map(R);
    if (Math.abs(mid(R(cols[0])) - mid(R(cols[1]))) > 400) continue;
    const dt = Math.max(...rs.map(r => r.top)) - Math.min(...rs.map(r => r.top));
    const hs = rs.map(r => r.height.toFixed(0));
    const bx = firsts.map(boxed);
    if (dt > 1.5 || (new Set(hs).size > 1 && bx.every(Boolean))) out.push(['col', firsts.map(nm).join(' | '), `윗선차 ${dt.toFixed(1)} · h ${hs.join('/')}`]);
  }
  // ---- text: 상자 안 글자 세로 가운데 ----
  for (const el of root.querySelectorAll('button,.btn,.chip,.badge,.ctag,.seg button,.tab,.sync,.pill,.tagbtn,label.btn,input,select,.kpi b,.week button')) {
    if (!ok(el) || !boxed(el) || el.matches('textarea')) continue;
    const r = R(el); if (r.height > 64 || r.height < 14) continue;
    if (el.matches('input,select')) continue;   // 입력 글자는 DOM 으로 못 잼 (CSS 로 따로 봄)
    const t = textRect(el); if (!t || t.lines > 1) continue;
    const s = cs(el), pt = parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth), pb = parseFloat(s.paddingBottom) + parseFloat(s.borderBottomWidth);
    const boxMid = (r.top + pt + r.bottom - pb) / 2, d = mid(t) - boxMid;
    if (Math.abs(d) > 1.5) out.push(['text', nm(el), `글자 가운데 ${d > 0 ? '아래' : '위'}로 ${Math.abs(d).toFixed(1)}px (h ${r.height.toFixed(0)})`]);
  }
  // ---- round: 너무 좁아 동그래 보이는 글자 버튼 ----
  for (const el of root.querySelectorAll('.btn,.chip')) {
    if (!ok(el)) continue;
    const r = R(el), s = cs(el); if (!(el.innerText || '').trim()) continue;
    if (parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 1 && r.width / r.height < 1.6 && boxed(el)) out.push(['round', nm(el), `${r.width.toFixed(0)}×${r.height.toFixed(0)}`]);
  }
  // ---- head: 가운데 정렬 줄 ----
  for (const c of root.querySelectorAll('.sec>header,.sh-head,.row,.phead,.acct,.lrow,.toolbar,.memo')) {
    if (!ok(c)) continue;
    const s = cs(c); if (!(s.display.includes('flex') || s.display.includes('grid')) || !/center/.test(s.alignItems)) continue;
    const kids = [...c.children].filter(k => ok(k) && cs(k).position !== 'absolute');
    if (kids.length < 2) continue;
    const lines = [];   // 같은 줄끼리만 비교
    for (const k of kids) { const r = R(k); let L = lines.find(l => Math.min(l.b, r.bottom) - Math.max(l.t, r.top) > 0); if (!L) { L = { t: r.top, b: r.bottom, ks: [] }; lines.push(L); } L.ks.push(k); L.t = Math.min(L.t, r.top); L.b = Math.max(L.b, r.bottom); }
    for (const L of lines) {
      if (L.ks.length < 2) continue;
      const vm = k => { if (k.matches('h1,h2,h3,h4,b,span,p,time,strong,em,a:not(.btn)') && !boxed(k)) { const t = textRect(k); if (t && t.lines === 1) return mid(t); } return mid(R(k)); };
      const ms = L.ks.map(vm), d = Math.max(...ms) - Math.min(...ms);
      if (d > 2) out.push(['head', L.ks.map(nm).join(' | '), `세로 가운데차 ${d.toFixed(1)}`]);
    }
  }
  // ---- icon: 버튼 안 아이콘과 글자 ----
  for (const el of root.querySelectorAll('button,.btn,a')) {
    if (!ok(el)) continue;
    const sv = el.querySelector(':scope > svg, :scope > .ico24'); const t = textRect(el);
    if (!sv || !t || !ok(sv) || t.lines > 1) continue;
    const d = mid(R(sv)) - mid(t);
    if (Math.abs(d) > 1.5) out.push(['icon', nm(el), `아이콘이 글자보다 ${d > 0 ? '아래' : '위'} ${Math.abs(d).toFixed(1)}px`]);
  }
  // ---- check: 체크 원 ↔ 옆 글자 첫 줄 ----
  for (const ch of root.querySelectorAll('.chk,.sw')) {
    if (!ok(ch)) continue;
    const row = ch.parentElement; const sib = [...row.children].find(k => k !== ch && ok(k) && k.innerText && k.innerText.trim() && !k.matches('.tm'));
    if (!sib) continue;
    const t = textRect(sib); if (!t) continue;
    const d = mid(R(ch)) - mid(t);
    if (Math.abs(d) > 2) out.push(['check', nm(ch) + ' ↔ ' + nm(sib), `원이 첫 줄보다 ${d > 0 ? '아래' : '위'} ${Math.abs(d).toFixed(1)}px`]);
  }
  // ---- left: 카드 안 시작선 ----
  for (const c of root.querySelectorAll('.kcard,.sec,.sh-body,form.form,.stack,.stack-sm,.flow')) {
    if (!ok(c)) continue;
    const kids = [...c.children].filter(k => ok(k) && cs(k).position !== 'absolute' && cs(k).float === 'none');
    if (kids.length < 2) continue;
    const ls = kids.map(k => { const r = R(k); return Math.round(r.left * 2) / 2; });
    const base = Math.min(...ls);
    kids.forEach((k, i) => { const d = ls[i] - base; if (d >= 1 && d <= 6) out.push(['left', nm(k), `시작선 ${d}px 안쪽 (${nm(c)})`]); });
  }
  // 중복 제거
  const seen = new Set();
  return out.filter(o => { const k = o.join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
}
"""

STATES = [
    ('today', None), ('planner', None), ('planner-list', '[data-act=pl-mode][data-m=list]'),
    ('faith', None), ('faith-devo', '[data-act=faith-tab][data-v=devo]'), ('faith-prayer', '[data-act=faith-tab][data-v=prayer]'),
    ('faith-verse', '[data-act=faith-tab][data-v=verse]'), ('faith-thanks', '[data-act=faith-tab][data-v=thanks]'), ('faith-sermon', '[data-act=faith-tab][data-v=sermon]'),
    ('journal', None), ('projects', None), ('projects-detail', '.pcard'),
    ('growth', None), ('growth-insights', '[data-act=growth-tab][data-v=insights]'),
    ('life', None), ('life-health', '[data-act=life-tab][data-v=health]'), ('life-family', '[data-act=life-tab][data-v=family]'),
    ('report', None), ('report-month', '[data-act=rep-mode][data-v=month]'), ('report-year', '[data-act=rep-mode][data-v=year]'),
    ('prefs', None),
]
# (화면, 여는 버튼) — 시트 안만 점검
SHEETS = [
    ('today', '.ev .bd', 'event-edit'), ('today', '[data-act=ev-new]', 'event-new'), ('today', '[data-act=close-open]', 'close-day'),
    ('today', '[data-act=reset-open]', 'reset'), ('today', '[data-act=verse-edit]', 'verse'), ('today', '[data-act=timer-open]', 'timer'),
    ('planner', '[data-act=preset-from-day]', 'preset-save'), ('prefs', '[data-act=preset-edit]', 'preset-edit'), ('prefs', '[data-act=data-clear]', 'confirm'),
    ('projects', '[data-act=proj-new]', 'proj-new'), ('growth', '[data-act=book-new]', 'book-new'), ('life', '[data-act=habit-new]', 'habit-new'),
    ('faith', '[data-act=faith-tab][data-v=devo]', None), ('faith', '[data-act=devo-new]', 'devo-new'),
]


def main():
    allres = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': W, 'height': 874}, device_scale_factor=1, timezone_id='Asia/Seoul', locale='ko-KR', service_workers='block')
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://localhost:{PORT}/index.html#today')
        pg.wait_for_timeout(1200)
        for name, click in STATES:
            pg.evaluate(f"A.closeSheet(true); location.hash='{name.split('-')[0]}'")
            pg.wait_for_timeout(400)
            if click:
                el = pg.query_selector(click)
                if el:
                    el.click(); pg.wait_for_timeout(400)
                else:
                    print('  (없음)', name, click)
            pg.evaluate('window.scrollTo(0,0)')
            res = pg.evaluate(CHECK_JS, None)
            allres[name] = res
            pg.screenshot(path=f'{OUT}/{name}.png', full_page=True)
        for view, click, name in SHEETS:
            pg.evaluate(f"A.closeSheet(true); location.hash='{view}'")
            pg.wait_for_timeout(400)
            el = pg.query_selector(click)
            if not el:
                if name: print('  (시트 버튼 없음)', name, click)
                continue
            el.click(); pg.wait_for_timeout(600)
            if not name:
                continue
            if not pg.query_selector('.app-sheet'):
                print('  (시트 안 열림)', name); continue
            res = pg.evaluate(CHECK_JS, '.app-sheet')
            allres['sheet:' + name] = res
            pg.screenshot(path=f'{OUT}/sheet-{name}.png')
        b.close()
    json.dump(allres, open(f'{OUT}/align.json', 'w'), ensure_ascii=False, indent=1)
    tot = 0
    for k, v in allres.items():
        if not v: continue
        print(f'\n## {k} ({len(v)})')
        for kind, who, what in v:
            print(f'  {kind:5} {who}  →  {what}')
        tot += len(v)
    print(f'\n합계 {tot} · 오류 {errs[:3]}')


if __name__ == '__main__':
    main()
