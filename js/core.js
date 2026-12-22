/* DAY BY DAY · 화면 공통 + Today + Planner + 시간표(드래그) + Day Reset + 집중 타이머 */
window.A = (function () {
  const D = DBD, S = D.Store;
  const st = () => S.state;
  const ui = { view: 'today', date: D.today(), plannerMode: 'timeline', faithTab: 'read', reportMode: 'week', reportAnchor: D.today(),
    projFilter: 'all', projectId: null, journalDate: D.today(), devoDate: D.today(), journalTab: 'faith', growthTab: 'books', lifeTab: 'habits', prayerTab: 'praying', bookFold: { OT: false, NT: false }, bookShut: false, bookAnchor: null };
  const views = {}, acts = {};

  /* ---------- 작은 도구 ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const fmtDur = m => { m = Math.round(m || 0); if (m < 60) return m + '분'; const h = Math.floor(m / 60), r = m % 60; return h + '시간' + (r ? ' ' + r + '분' : ''); };
  const fmtH = m => (Math.round((m || 0) / 6) / 10).toLocaleString('ko-KR');
  const shortDateLabel = k => { const d = D.parseD(k); return String(d.getFullYear()).slice(2) + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + D.WEEKDAYS[d.getDay()] + ')'; };
  const dateLabel = (k, opt = {}) => { const d = D.parseD(k); return (opt.year ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' + (opt.noWd ? '' : ' ' + D.WEEKDAYS[d.getDay()] + '요일'); };
  const shortDate = k => { const d = D.parseD(k); return (d.getMonth() + 1) + '.' + d.getDate(); };
  const catTag = c => `<span class="ctag cat" data-cat="${esc(c)}"><i class="dot"></i>${esc((D.CAT[c] || D.CAT.life).label)}</span>`;
  const verseRef = v => v ? BIBLE.refLabel(v.book, v.ch, v.vs) : '';
  const ICON = {
    today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>',
    planner: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6"/></svg>',
    faith: '<svg viewBox="0 0 24 24"><path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v13H7.5A2.5 2.5 0 0 1 5 17.5z"/><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H17M11 7.5v5M8.8 9.5h4.4"/></svg>',
    projects: '<svg viewBox="0 0 24 24"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H10l2 2h5.5A2.5 2.5 0 0 1 20 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z"/></svg>',
    growth: '<svg viewBox="0 0 24 24"><path d="M12 20V10M12 10c0-3 2-5 6-5 0 3.5-2 5-6 5zM12 13c0-2.5-1.8-4.5-5.5-4.5 0 3 1.8 4.5 5.5 4.5zM8 20h8"/></svg>',
    life: '<svg viewBox="0 0 24 24"><path d="M12 19s-7-4.3-7-9.5A3.8 3.8 0 0 1 12 7.3a3.8 3.8 0 0 1 7 2.2C19 14.7 12 19 12 19z"/></svg>',
    journal: '<svg viewBox="0 0 24 24"><path d="M12 4.2l2.2 5.6 6 .3-4.7 3.8 1.6 5.9-5.1-3.3-5.1 3.3 1.6-5.9-4.7-3.8 6-.3z"/></svg>',
    reports: '<svg viewBox="0 0 24 24"><path d="M6.5 5.5A2.5 2.5 0 0 1 9 3h5l4 4v11.5a2.5 2.5 0 0 1-2.5 2.5H9a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M14 3v4h4M9.5 12h5.5M9.5 15.5h3.5"/></svg>',
    report: '<svg viewBox="0 0 24 24"><path d="M5 20V10M10 20V5M15 20v-7M20 20v-4"/></svg>',
    prefs: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></svg>',
    cost: '<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="M3.5 10h17M7 14.5h3.5"/></svg>',
    insight: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 9.5h8M8 13h3.5M8 16.5h3.5"/><rect x="13.5" y="13" width="2.5" height="3.5" rx=".5"/></svg>',
    work: '<svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="12.5" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3.5 12.5h17"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/></svg>',
    plus: '<svg class="ico24" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg class="ico24" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg class="ico24" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg class="ico24" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    up: '<svg class="ico24" viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
    down: '<svg class="ico24" viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
    timer: '<svg class="ico24" viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2 2M10 3h4"/></svg>',
    tpl: '<svg class="ico24" viewBox="0 0 24 24"><rect x="4" y="4" width="10" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><path d="M13 20v-2.6l5.4-5.4 2.6 2.6-5.4 5.4z"/></svg>',   // 프리셋 편집 (블록 + 연필)
    cal: '<svg class="ico24" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M8.5 13.8h.01M12 13.8h.01M15.5 13.8h.01M8.5 17h.01M12 17h.01" stroke-width="2.4" stroke-linecap="round"/></svg>',
    mic: '<svg class="ico24" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
    stop: '<svg class="ico24" viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/></svg>',
    speaker: '<svg class="ico24" viewBox="0 0 24 24"><path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z"/><path class="on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6"/><path class="off" d="M16 10l4 4M20 10l-4 4"/></svg>',
    check: '<svg class="ico24" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    checks: '<svg class="ico24" viewBox="0 0 24 24"><path d="M2.5 12.5l5 5L18 7"/><path d="M21.5 10.5l-7 7-1.5-1.5"/></svg>',
    edit: '<svg class="ico24" viewBox="0 0 24 24"><path d="M14.5 5.5l4 4L9 19H5v-4z"/></svg>',
    trash: '<svg class="ico24" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/></svg>',
    layers: '<svg class="ico24" viewBox="0 0 24 24"><rect x="4" y="4" width="11" height="8" rx="1.5"/><rect x="9" y="12" width="11" height="8" rx="1.5"/></svg>',
    reset: '<svg class="ico24" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/></svg>'
  };
  const NAV = [
    ['today', 'Today', '오늘'], ['planner', 'Planner', '플래너'], ['faith', 'Daily Bread', '신앙'], ['projects', 'Projects', '프로젝트'],
    ['growth', 'Growth', '성장'], ['life', 'Life', '생활'], ['journal', 'Insight', '인사이트'], ['report', 'Report', '리포트'], ['prefs', 'Settings', '설정'], ['reports', 'Reports', '리포트 모음'], ['cost', 'Cost', '비용'], ['insight', 'News', '뉴스']
  ];

  /* ---------- 저장 · 다시 그리기 ---------- */
  function commit(fn, opt = {}) { if (fn) fn(st()); S.save(); if (opt.render !== false) render(); }
  function quiet(fn) { fn(st()); S.save(); }

  /* ---------- 테마 (뷰어가 html 에 data-theme=dark|light 를 걸 수 있어 body 에 키트 테마를 겁니다) ---------- */
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function applyMode() {
    const pref = st().settings.theme;
    const host = document.documentElement.getAttribute('data-theme');
    const dark = pref === 'dark' || (pref === 'system' && (host === 'dark' || (host !== 'light' && mq && mq.matches)));
    document.body.setAttribute('data-mode', dark ? 'dark' : 'light');
    const meta = $('meta[name=theme-color]'); if (meta) meta.content = dark ? '#121214' : '#ffffff';
  }

  /* ---------- 시트 · 확인창 · 토스트 ---------- */
  let sheetEl = null, scrimEl = null, lastFocus = null;
  function openSheet(html, mount) {
    closeSheet(true);
    lastFocus = document.activeElement;
    scrimEl = document.createElement('div'); scrimEl.className = 'scrim';
    sheetEl = document.createElement('div'); sheetEl.className = 'sheet app-sheet'; sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-modal', 'true');
    sheetEl.innerHTML = html;
    document.body.append(scrimEl, sheetEl);
    const opened = Date.now(), sc = scrimEl, sh = sheetEl;
    scrimEl.addEventListener('click', () => { if (Date.now() - opened > 450) closeSheet(); });
    requestAnimationFrame(() => { sc.classList.add('on'); sh.classList.add('on'); });
    const h = $('h4', sheetEl); if (h) { h.id = 'sheet-title'; sheetEl.setAttribute('aria-labelledby', 'sheet-title'); }
    if (mount) mount(sheetEl);
    const f = $('[data-af]', sheetEl); if (f && window.innerWidth >= 768) setTimeout(() => f.focus(), 60);
    return sheetEl;
  }
  function closeSheet(instant) {
    if (!sheetEl) return;
    const s = sheetEl, c = scrimEl; sheetEl = scrimEl = null;
    if (s._onClose) { const f = s._onClose; s._onClose = null; f(); }   // 시트마다 닫을 때 할 일 (묵상: 바로 저장 · 목록 다시 그리기)
    if (instant) { s.remove(); c.remove(); return; }
    s.classList.remove('on'); c.classList.remove('on');
    setTimeout(() => { s.remove(); c.remove(); }, 320);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { }
  }
  /* 키보드가 떠도 시트 전체를 볼 수 있게 (v174): 아이폰은 키보드가 올라오면 화면을 위로 밀어 시트 위쪽이 화면 밖으로 잘리고,
     시트 안을 끝까지 올려도 그 부분이 안 보여요. 시트 바닥을 키보드 바로 위에, 최대 높이를 보이는 화면만큼으로 맞춰요. 해제 함수를 돌려줘요 */
  function kbFit(el) {
    const vv = window.visualViewport; if (!vv) return () => { };
    const fit = () => {
      if (!el.isConnected) return;
      const kb = window.innerHeight - vv.height > 120;
      const bottom = Math.max(0, window.innerHeight - (vv.offsetTop + vv.height));
      el.style.bottom = kb ? bottom + 'px' : '';
      el.style.maxHeight = kb ? Math.round(vv.height - 8) + 'px' : '';
      el.classList.toggle('kb', kb);
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }
  const sheetHead = (title, sub) => `<div class="sh-head"><div><h4>${esc(title)}</h4>${sub ? `<p class="muted" style="margin-top:2px">${esc(sub)}</p>` : ''}</div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>`;
  function confirmBox(title, msg, okLabel, onOk, danger) {
    openSheet(`${sheetHead(title)}<p style="font-size:15px;color:var(--color-text-3);line-height:1.6">${esc(msg)}</p>
      <div class="sh-foot"><button class="btn btn--line" data-act="close-sheet">취소</button><button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" id="cf-ok" style="flex:1">${esc(okLabel)}</button></div>`,
    el => $('#cf-ok', el).addEventListener('click', () => { closeSheet(); onOk(); }));
  }
  /* ---------- 기기 받아쓰기 막힘 기억 (회고 · 대화 녹음 공통) ----------
     아이폰 홈 화면 앱은 WebKit 이 받아쓰기(SpeechRecognition)를 열어 주지 않아, Safari 에서 마이크를 허용해 둬도
     누를 때마다 not-allowed · service-not-allowed 로 끝납니다 (WebKit 225298). 한 번 막히면 이 실행 방식(홈 화면 앱 / 브라우저)에서는
     기억해 두고(14일), 다음부터는 바로 글 칸을 열어 키보드의 🎤 받아쓰기로 갑니다. 같은 안내를 되풀이해 띄우지 않습니다. */
  // 막힘 기억은 이번 실행 동안만 (다시 열면 새로 시도). 아이폰 홈 화면 앱도 iOS 버전에 따라 될 때가 있어 처음부터 막지는 않습니다
  let srBlocked = null;
  const srMode = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone ? 'app' : 'web';
  const srIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /* 아이폰 · 아이패드(Safari · 홈 화면 앱)는 웹 받아쓰기를 쓰지 않습니다: 앱을 연 뒤 첫 1회만 되고 그 뒤로는 '듣는 중'인데 말이 안 들어오는
     WebKit 버그(321436, iOS 26.6~)가 있어서. 대신 막대를 누르면 바로 그 칸을 열고 키보드의 🎤 받아쓰기로 안내 — 이건 매번 됩니다 */
  const srKbOnly = () => srIOS();
  const srOff = () => !!srBlocked || srKbOnly();
  const srRetry = () => { srBlocked = null; };
  /* 받아쓰기 기록: 누름 · 시작 · 오류 · 끝을 이 기기에 최근 80줄만 남깁니다(설정 › 받아쓰기 기록에서 보고 복사).
     아이폰에서만 생기는 문제를 여기서 재현할 수 없을 때 단서가 됩니다. 글 내용은 남기지 않음 */
  const SR_LOG = 'dbd-srlog';
  function srLog(ev, info) {
    try {
      const a = JSON.parse(localStorage.getItem(SR_LOG) || '[]'), d = new Date();
      a.push(`${D.pad(d.getMonth() + 1)}-${D.pad(d.getDate())} ${D.pad(d.getHours())}:${D.pad(d.getMinutes())}:${D.pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')} ${ev}${info ? ' ' + info : ''}`);
      localStorage.setItem(SR_LOG, JSON.stringify(a.slice(-80)));
    } catch (e) { }
  }
  const srLogGet = () => { try { return JSON.parse(localStorage.getItem(SR_LOG) || '[]'); } catch (e) { return []; } };
  const srLogClear = () => { try { localStorage.removeItem(SR_LOG); } catch (e) { } };
  const srEnv = () => `${srMode()} · ${(navigator.userAgent.match(/OS (\d+[_\d]*)/) || [])[1] || ''} ${(navigator.userAgent.match(/(Version|Chrome|CriOS)\/[\d.]+/) || [''])[0]} · 받아쓰기 ${window.SpeechRecognition ? 'SR' : window.webkitSpeechRecognition ? 'webkitSR' : '없음'} · 막힘 ${srBlocked || '-'}`.trim();
  // 받아쓰기 오류 → 알맞은 안내 한 줄. 권한 · 서비스 막힘이면 기억해 둡니다
  function srFail(err) {
    const app = srMode() === 'app', ios = srIOS();
    srLog('오류', err);
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      srBlocked = err;
      if (ios && app) return '이 홈 화면 앱에서는 아이폰이 바로 받아쓰기를 막았어요. 칸을 누르고 키보드의 🎤로 말해 주세요';
      if (err === 'service-not-allowed') return ios ? '받아쓰기가 꺼져 있어요. 설정 › 일반 › 키보드 › 받아쓰기 활성화를 켜 주세요. 그 전엔 키보드의 🎤를 써 주세요' : '이 브라우저에서 받아쓰기를 쓸 수 없어요. 키보드의 🎤 받아쓰기를 써 주세요';
      return ios ? '마이크가 막혀 있어요. 설정 › Safari › 마이크를 확인하고, 그 전엔 키보드의 🎤를 써 주세요' : '마이크가 막혀 있어요. 주소창의 사이트 설정에서 마이크를 허용해 주세요';
    }
    return {
      'audio-capture': '마이크를 찾지 못했어요. 통화 중이거나 다른 앱이 마이크를 쓰고 있는지 확인해 주세요',
      network: '받아쓰기에 인터넷 연결이 필요해요',
      'language-not-supported': '이 기기는 한국어 받아쓰기를 지원하지 않아요. 키보드의 🎤를 써 주세요'
    }[err] || '';
  }
  function toast(msg, undo, ms = 4200) {
    const box = $('#toasts');
    if (!undo && [...box.children].some(c => c.textContent === msg)) return;   // 같은 안내가 떠 있으면 겹쳐 쌓지 않음
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`;
    if (undo) $('button', t).addEventListener('click', () => { undo(); t.remove(); });
    box.append(t);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => t.remove(), ms);
  }
  const CHEERS = ['한 칸 채웠어요', '좋아요, 하나 더 쌓였어요', '오늘의 한 걸음', '차곡차곡', '잘 마쳤어요'];
  const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];
  function pop(btn) { if (!btn) return; btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); if (!$('.burst', btn)) btn.insertAdjacentHTML('beforeend', '<i class="burst"></i>'); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } }

  /* 되돌리기용: 바꾸기 전 상태 한 조각을 저장해 둠 */
  function snapshot() { return JSON.stringify(st()); }
  function restore(json) { S.state = D.migrate(JSON.parse(json)); S.save(); render(); }

  /* ---------- 틀 ---------- */
  function shell() {
    const s = st();
    $('#side').innerHTML = `<a class="brand" href="#today" data-act="home" aria-label="DAY by DAY, 오늘 화면으로">${$('.topbar .brand').innerHTML}</a>
      ${NAV.slice(0, 1).map(navLink).join('')}
      <div class="grp">계획 · 실행</div>${NAV.slice(1, 2).map(navLink).join('')}${NAV.slice(3, 4).map(navLink).join('')}
      <div class="grp">삶</div>${[NAV[2], NAV[4], NAV[5]].map(navLink).join('')}
      <div class="grp">돌아보기</div>${[NAV[6], NAV[9], NAV[7], NAV[10]].map(navLink).join('')}
      <div class="grp">살펴보기</div>${navLink(NAV[11])}
      <div style="height:12px"></div>${navLink(NAV[8])}
      <p class="foot">${s.meta.sample ? '예시 데이터로 보고 있어요. 설정에서 비우고 시작할 수 있어요.' : '하루를 주도적으로 설계하고, 다시 시작할 수 있게.'}</p>`;
    const tabs = [['today', '오늘'], ['planner', '플래너'], ['faith', '신앙'], ['journal', '인사이트'], ['insight', '뉴스'], ['more', '더보기']];
    const moreViews = ['cost', 'reports', 'projects', 'growth', 'life', 'report', 'prefs'];
    $('#tabbar').innerHTML = tabs.map(([id, l]) => {
      const cur = id === 'more' ? moreViews.includes(ui.view) : ui.view === id;
      return id === 'more'
        ? `<a href="#more" data-act="more" ${cur ? 'aria-current="page"' : ''}>${ICON.more}<span>${l}</span></a>`
        : `<a href="#${id}" ${cur ? 'aria-current="page"' : ''}>${ICON[id]}<span>${l}</span></a>`;
    }).join('');
  }
  function navLink([id, en, ko]) {
    const extra = id === 'faith' ? `<small>${Math.round(totalRead() / BIBLE.total * 100)}%</small>` : '';
    return `<a href="#${id}" ${ui.view === id ? 'aria-current="page"' : ''}>${ICON[id]}<span>${ko}</span>${extra}</a>`;
  }
  function totalRead() { let n = 0; const r = st().faith.read; for (const b in r) n += Object.keys(r[b]).length; return n; }

  function render() {
    applyMode();
    shell();
    const v = views[ui.view] || views.today;
    const main = $('#view');
    const y = window.scrollY;
    main.innerHTML = v();
    if (render.keepScroll) window.scrollTo(0, y);
    render.keepScroll = true;
    $$('.tl', main).forEach(bindTimeline);
    const pk = $('.pe-pick [aria-pressed=true]', main);   // 프리셋 편집: 고른 프리셋 칩이 보이게
    if (pk) pk.parentNode.scrollLeft = pk.offsetLeft - pk.parentNode.offsetLeft - 16;
    tickClock(); tickTimer(); S.setStatus(S.status);
    document.title = (NAV.find(n => n[0] === ui.view) || NAV[0])[2] + ' · DAY BY DAY';
    if (render.after) render.after();   // 다시 그린 뒤 이어 붙일 일 (회고 말로 쓰기의 현재 질문 표시 등)
  }
  // 홈(오늘 화면)에서 보고 있는 날. 앱을 다시 열면 늘 오늘(저장하지 않아요)
  const homeDate = () => ui.homeDate || D.today();
  function go(view) {
    if (!views[view]) view = 'today';
    if (ui.jaBack && view !== ui.jaBack.to) ui.jaBack = null;   // 모아보기 '돌아가기'(v250)는 이동한 그 화면에서만
    if (location.hash !== '#' + view) { try { location.hash = view; return; } catch (e) { } }
    if (ui.view !== view) { ui.view = view; ui.memoAll = false; render.keepScroll = false; }
    render();
  }

  /* ---------- Today ---------- */
  // 주 1회 백업 알림: 클라우드와 별개로 JSON 파일 한 부를 받아 두도록
  function backupNudge(s) {
    if (s.meta.sample) return '';
    const now = Date.now(), last = s.meta.lastBackupAt || s.meta.createdAt || now;
    if (now - last < 7 * 864e5 || (s.meta.backupSnooze || 0) > now) return '';
    const d = Math.floor((now - last) / 864e5);
    return `<div class="nudge kcard" role="status"><div><b>이번 주 백업을 받아 둘까요?</b><p class="muted">${s.meta.lastBackupAt ? `마지막 백업 ${d}일 전` : '아직 받아 둔 백업 파일이 없어요'} · 클라우드와 별개로 파일 한 부</p></div>
      <div class="row"><button class="btn btn--ghost btn--sm" data-act="backup-later">다음 주에</button><button class="btn btn--tint btn--sm" data-act="export">백업 받기</button></div></div>`;
  }
  views.today = function () {
    if (ui.memoAll && window.A && A.memoAll) return A.memoAll();   // 빠른 메모 모아보기 (v275 · js/pages.js)
    const s = st(), T = homeDate(), isT = T === D.today(), day = D.getDay(T), nm = D.nowMin();
    const stt = D.dayStats(day);
    const evs = day.events;
    // '지금 · 다음' 과 집중 타이머처럼 지금 시각에 묶인 것은 오늘에서만
    const cur = isT ? evs.find(e => !e.cx && D.toMin(e.start) <= nm && nm < D.toMin(e.end)) : null;
    const next = isT ? evs.find(e => !e.cx && D.toMin(e.start) > nm && !e.done) : null;
    const away = isT ? '' : T < D.today() ? `지난 날 · ${awayLabel(T)}` : `앞날 · ${awayLabel(T)}`;
    const ofDay = isT ? '오늘의 ' : '';
    const goalsDone = day.goals.filter(g => g.text && g.done).length;
    const preset = s.presets.find(p => p.id === day.presetId);
    return `<div class="page">
      ${s.meta.sample ? '<p class="sample-note">지금 보이는 일정과 기록은 예시 데이터예요. 설정 → 데이터에서 비우고 시작할 수 있어요.</p>' : ''}
      ${backupNudge(s)}
      ${dateBar('home')}
      <div class="cols">
        <div class="flow">
          ${isT ? `<div class="dayrow"><p class="dayleft num" id="clock"></p>${window.A && A.nightBtn ? A.nightBtn(T) : ''}</div>` : `<p class="away" data-past="${T < D.today()}"><span class="badge ${T < D.today() ? '' : 'info'}">${away}</span>${preset ? `<span class="muted">${esc(preset.name)}</span>` : ''}</p>`}
          ${T <= D.today() ? fillCard(T, day) : ''}
          ${(() => { const c = window.A && A.aiCard ? A.aiCard(T) : '', r = window.A && A.aiPasteRow ? A.aiPasteRow(T) : ''; return r ? `<div class="ai-wrap">${c}${r}</div>` : c; })()}
          ${isT && st().timer ? timerCard(day) : ''}
          ${verseCard(day)}
          ${window.A && A.prayCard ? A.prayCard(T, day) : ''}
          ${moodCard(day, ofDay)}
          ${memoCard(day)}
          ${goalsCard(T, day, ofDay)}
          ${todaySched(evs, T, nm, cur, next)}
          <section class="sec" aria-labelledby="h-rate"><header><h2 id="h-rate">하루 계획 실행률</h2><span class="meta">완료한 일정 시간 기준</span></header>
            <div class="rate kcard"><div class="ring" style="--v:${stt.rate || 0}"><b class="num">${stt.rate == null ? '–' : stt.rate}<small>${stt.rate == null ? '' : '%'}</small></b></div>
              <dl><div><dt>완료</dt><dd class="num">${stt.doneCount}<small>/${stt.count}</small></dd></div><div><dt>실행 시간</dt><dd class="num">${fmtH(stt.done)}<small>시간</small></dd></div><div><dt>집중</dt><dd class="num">${stt.focus}<small>분</small></dd></div></dl></div>
          </section>
          ${habitCard(day, ofDay)}
          ${isT ? `<section class="actions" aria-label="하루 다시 짜기와 마무리">
            <button class="btn btn--line btn--lg" data-act="reset-open">남은 일정 다시 짜기</button>
            <button class="btn btn--secondary btn--lg" data-act="close-open">${day.closedAt ? '마무리 다시 보기' : '하루 마무리'}</button>
          </section>` : T < D.today() ? `<section class="actions one" aria-label="마무리">
            <button class="btn btn--secondary btn--lg" data-act="close-open">${day.closedAt ? '마무리 다시 보기' : '이날 마무리하기'}</button>
          </section>` : ''}
        </div>
        <div class="aside flow">
          ${isT && !st().timer ? timerCard(day) : ''}
        </div>
      </div></div>`;
  };
  /* 핵심 목표 → 스케줄에 넣기 (v99)
     목표 3칸에 할 일 · 걸릴 시간(분)을 빠르게 적고(엔터 → 다음 칸) [스케줄에 넣기]를 누르면,
     아직 넣지 않은 목표를 하나씩 차례대로 보여 주며 빈 시간 추천(최대 4개) · 직접 고르기 · 겹침 경고로 일정에 넣어요.
     넣은 일정은 src { t: 'goal', ref: 목표 id } 로 이어져 목표 칸에 시작 시각이 보여요. 다 끝나면 한 번에 되돌리기 */
  const GOAL_PH = ['가장 중요한 한 가지', '두 번째로 중요한 일', '마음을 담을 일'];
  const GOAL_CHECK = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';
  const GOAL_DOT = '<svg class="ico24 s12" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/></svg>';
  const GOAL_LENS = [10, 15, 20, 30, 45, 60, 90, 120];
  const CLOCK = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.2l2.6 1.6"/></svg>';
  // 목표가 들어간 일정: 목표로 새로 만든 일정(src goal) 또는 기존 일정에 넣은 경우(g.ev = 그 일정 id, v110)
  const goalEv = (date, g) => { const d = st().days[date]; return d && g && g.id ? (d.events || []).find(e => !e.cx && ((e.src && e.src.t === 'goal' && e.src.ref === g.id) || (g.ev && e.id === g.ev))) : null; };
  const goalIn = (g, e) => !!(g.ev && e && e.id === g.ev && !(e.src && e.src.t === 'goal'));   // 기존 일정 안에 넣은 목표
  // 그날 일정의 빈 시간 시작 시각(분) 최대 n개: 하루 시작(오늘이면 지금 이후) ~ 하루 끝 사이, 캔슬 · 조정된 일정 자리는 빈 시간
  function freeSlots(date, len, n = 4) {
    const s0 = st().settings, T = D.today();
    const from = Math.max(D.toMin(s0.dayStart || '06:00'), date === T ? Math.ceil(D.nowMin() / 5) * 5 : 0), endM = D.toMin(s0.dayEnd || '23:30');
    const evs = D.getDay(date).events.filter(e => !e.cx).map(e => [D.toMin(e.start), D.toMin(e.end)]).sort((a, b) => a[0] - b[0]);
    const out = []; let m = from;
    const gap = to => { if (to - m >= len && m + len <= endM) out.push(m); };
    for (const [a, b] of evs) { if (b <= m) continue; if (a > m) gap(Math.min(a, endM)); m = Math.max(m, b); if (out.length >= n) break; }
    if (out.length < n) gap(endM);
    return out.slice(0, n);
  }
  // 오늘 이미 지난 빈 시간 시작 시각(분) 최대 n개 (v113): 하루 시작 ~ 지금 사이, 지금에 가까운 것부터 고른 뒤 시간순으로.
  // 아침에 이미 한 목표(예: 묵상과 통독)를 지난 자리에 넣을 수 있게
  function pastSlots(date, len, n = 3) {
    if (date !== D.today()) return [];
    const s0 = st().settings, from = D.toMin(s0.dayStart || '06:00'), endM = Math.floor(D.nowMin() / 5) * 5;
    if (endM - from < len) return [];
    const evs = D.getDay(date).events.filter(e => !e.cx).map(e => [D.toMin(e.start), D.toMin(e.end)]).sort((a, b) => a[0] - b[0]);
    const out = []; let m = from;
    const gap = to => { if (to - m >= len) out.push(m); };
    for (const [a, b] of evs) { if (b <= m) continue; if (a >= endM) break; if (a > m) gap(a); m = Math.max(m, b); if (m >= endM) break; }
    if (m < endM) gap(endM);
    return out.slice(-n);
  }
  const clashAt = (date, a, b) => D.getDay(date).events.find(e => !e.cx && D.toMin(e.start) < b && a < D.toMin(e.end));
  /* 시간 고르기 미니 시간표 (v102): 그날 일정 블록 위에 넣을 일정(점선 블록)을 보여 줘요.
     빈 곳을 누르면 그 시각에서 시작, 점선 블록을 위아래로 끌면 5분 단위로 옮겨요. 겹치면 블록이 주황으로 바뀌어요.
     pick 안의 [name=start] · [name=len] 과 서로 맞춰요 (핵심 목표 스케줄에 넣기 · DAY OPEN 할일로 만들기 공용) */
  const PLM_PX = 1.2;
  function plmRange(date, a, len) {
    const s0 = st().settings, T = D.today();
    // 오늘도 하루 시작부터 보여 줘요 (v113 · 위로 올리면 지난 시간). 처음 열 때는 넣을 자리 근처로 스크롤돼요
    const ds = Math.floor(D.toMin(s0.dayStart || '06:00') / 60) * 60;
    let from = date === T ? Math.max(0, Math.min(ds, Math.floor((D.nowMin() - 30) / 60) * 60)) : ds;
    let to = Math.ceil(D.toMin(s0.dayEnd || '23:30') / 60) * 60;
    from = Math.min(from, Math.floor(a / 60) * 60); to = Math.min(1440, Math.max(to, Math.ceil((a + len) / 60) * 60, from + 120));
    return [from, to];
  }
  function pickLine(date, a, len, title, can) {
    const [from, to] = plmRange(date, a, len), y = m => ((m - from) * PLM_PX).toFixed(1), T = D.today();
    const hrs = []; for (let h = from; h <= to; h += 60) hrs.push(`<i class="plm-hr" style="top:${y(h)}px"><span class="num">${D.fromMin(h % 1440)}</span></i>`);
    const evs = D.getDay(date).events.filter(e => !e.cx && D.toMin(e.end) > from && D.toMin(e.start) < to).map(e => {
      const s = Math.max(from, D.toMin(e.start)), en = Math.min(to, D.toMin(e.end)), h = Math.max(14, (en - s) * PLM_PX - 2);
      const c = can && can.includes(e.id);   // 스케줄에 넣기: 눌러서 이 일정에 목표 넣기 (v115)
      return `<div class="plm-ev cat${h < 30 ? ' short' : ''}${c ? ' can' : ''}" data-cat="${e.cat}"${c ? ` data-id="${e.id}" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(e.title)} ${e.start}–${e.end} · 이 일정에 넣기"` : ''} style="top:${y(s)}px;height:${h.toFixed(1)}px"><b>${esc(e.title)}</b><small class="num">${e.start}–${e.end}</small>${c ? `<i class="plm-at">${GOAL_DOT}</i>` : ''}</div>`;
    }).join('');
    const now = date === T && D.nowMin() >= from && D.nowMin() <= to ? `<i class="plm-now" style="top:${y(D.nowMin())}px"></i>` : '';
    return `<div class="plm" data-from="${from}" data-to="${to}" aria-label="그날 시간표 · 빈 곳을 눌러 시작 시각 고르기"><div class="plm-in" style="height:${((to - from) * PLM_PX).toFixed(0)}px">${hrs.join('')}${evs}${now}
      <div class="plm-new" role="slider" aria-label="넣을 일정 · 끌어서 옮기기" tabindex="0"><b>${esc(title || '새 일정')}</b><small class="num"></small></div></div></div>`;
  }
  function syncPickLine(pick) {
    const line = $('.plm', pick), g = line && $('.plm-new', line); if (!g) return;
    const from = +line.dataset.from, a = D.toMin($('[name=start]', pick).value || '00:00'), len = +$('[name=len]', pick).value || 30;
    const t = $('[name=title]', pick); $('b', g).textContent = (t && t.value.trim()) || '새 일정';
    g.style.top = ((a - from) * PLM_PX).toFixed(1) + 'px'; g.style.height = Math.max(22, len * PLM_PX - 2).toFixed(1) + 'px';
    $('small', g).textContent = `${D.fromMin(a)}–${D.fromMin(Math.min(1440, a + len))}`;
    g.dataset.clash = String(!!clashAt(pick.dataset.date, a, a + len));
    g.classList.toggle('short', len * PLM_PX < 34);
  }
  function bindPickLine(pick, changed, onEv) {
    const line = $('.plm', pick); if (!line) return;
    const g = $('.plm-new', line), inner = $('.plm-in', line), from = +line.dataset.from, to = +line.dataset.to;
    const lenOf = () => +$('[name=len]', pick).value || 30;
    const setStart = m => { m = Math.max(from, Math.min(Math.min(to, 1440) - Math.min(lenOf(), to - from), Math.round(m / 5) * 5)); $('[name=start]', pick).value = D.fromMin(m); syncPickLine(pick); changed(); };
    let drag = null;
    g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (onEv) onEv(null); drag = { y: e.clientY, a: D.toMin($('[name=start]', pick).value || '00:00') }; g.setPointerCapture(e.pointerId); g.classList.add('on'); });
    g.addEventListener('pointermove', e => { if (drag) setStart(drag.a + (e.clientY - drag.y) / PLM_PX); });
    const end = () => { if (drag) { drag = null; g.classList.remove('on'); } };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setStart(D.toMin($('[name=start]', pick).value || '00:00') + (e.key === 'ArrowUp' ? -5 : 5)); } });
    inner.addEventListener('click', e => { if (e.target.closest('.plm-new')) return; const ev = onEv && e.target.closest('.plm-ev.can'); if (ev) { onEv(ev.dataset.id); return; } if (onEv) onEv(null); const r = inner.getBoundingClientRect(); setStart(from + (e.clientY - r.top) / PLM_PX); });
    if (onEv) inner.addEventListener('keydown', e => { const ev = e.target.closest('.plm-ev.can'); if (ev && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onEv(ev.dataset.id); } });
    syncPickLine(pick);
    // 처음엔 넣을 자리 근처로 (위로 올리면 하루 시작부터 지난 시간까지 · v113)
    requestAnimationFrame(() => { line.scrollTop = Math.max(0, g.offsetTop - 64); });
  }
  // 핵심 목표 칩: 시작 시각 옆에 걸리는 분 (따로 만든 일정은 일정 길이, 기존 일정에 넣은 목표는 적어 둔 분 · v117)
  const goalAtMin = (g, ev) => { const m = s => { const [h, mm] = String(s || '').split(':').map(Number); return h * 60 + mm; };
    let n = goalIn(g, ev) ? +g.min || 0 : m(ev.end) - m(ev.start); if (n < 0) n += 1440;
    return n > 0 ? `<span class="goal-at-min">${n}분</span>` : ''; };
  const goalTodo = (date, day) => day.goals.filter(g => (g.text || '').trim() && !g.done && !goalEv(date, g));
  function goalsCard(T, day, ofDay) {
    // 일정에 넣은 목표는 그 일정의 완료를 따라가요 (다른 기기 · 예전 기록에서 어긋났으면 여기서 맞춤)
    // 기존 일정에 넣은 목표는 일정을 마치면 완료만 따라가요 (목표 하나만 먼저 끝낼 수 있게)
    let fix = false; day.goals.forEach(g => { const ev = goalEv(T, g); if (ev && !!g.done !== !!ev.done && (!goalIn(g, ev) || ev.done)) { g.done = !!ev.done; fix = true; } }); if (fix) S.save();
    const done = day.goals.filter(g => g.text && g.done).length, canPut = T >= D.today() && goalTodo(T, day).length;
    return `<section class="sec" aria-labelledby="h-goals"><header><h2 id="h-goals">${ofDay}핵심 목표 3가지</h2><span class="meta num">${done}/3</span></header>
      <div class="goals">${day.goals.map((g, i) => { const ev = goalEv(T, g); return `<div class="goal" data-done="${!!g.done}">
        <button type="button" class="goal-no num" aria-pressed="${!!g.done}" aria-label="목표 ${i + 1}${g.done ? ' · 완료 · 눌러서 되돌리기' : ev ? ' · 일정을 마치면 완료돼요 · 눌러서 바로 완료' : ' · 눌러서 완료'}" data-act="goal-toggle" data-i="${i}">${g.done ? GOAL_CHECK : i + 1}</button>
        <input data-bind="goal" data-i="${i}" value="${esc(g.text)}" placeholder="${GOAL_PH[i] || '할 일'}" aria-label="목표 ${i + 1}" enterkeyhint="next">
        ${ev ? `<button type="button" class="goal-at num" data-act="ev-edit" data-date="${T}" data-id="${ev.id}" aria-label="${goalIn(g, ev) ? `'${esc(ev.title)}' 일정에 넣음 · ` : '일정 '}${esc(ev.start)}–${esc(ev.end)} 보기">${CLOCK}${esc(ev.start)}${goalAtMin(g, ev)}</button>`
          : `<label class="goal-min"><input class="num" data-bind="goalmin" data-i="${i}" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${g.min || ''}" placeholder="30" aria-label="목표 ${i + 1} 걸릴 시간(분)" enterkeyhint="${i < day.goals.length - 1 ? 'next' : 'done'}"><span>분</span></label>`}</div>`; }).join('')}</div>
      ${canPut ? `<button type="button" class="btn btn--tint goal-go" data-act="goal-sched">${CLOCK}스케줄에 넣기<span class="num">${canPut}</span></button>` : ''}
    </section>`;
  }
  function goalSched() {
    const T = homeDate(), day = D.getDay(T); let q = goalTodo(T, day).map(g => g.id);
    if (!q.length) { toast('넣을 목표가 없어요. 먼저 목표를 적어 주세요'); return; }
    // 마지막으로 손댄 목표 칸부터 열어요 (3번을 적고 누르면 3번부터 · v110). 나머지는 그 뒤로 차례대로
    const pg = day.goals[ui.goalPick], k = pg ? q.indexOf(pg.id) : -1;
    if (k > 0) q = q.slice(k).concat(q.slice(0, k));
    ui.goalPick = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const f = { T, q, i: 0, put: 0, before: snapshot(), mode: null };
    openSheet(`<div class="gs"></div>`, sh => { sh.classList.add('gs-sheet'); sh.setAttribute('aria-labelledby', 'sheet-title'); sh._gs = f;
      // 중간에 닫아도 넣은 것까지는 화면에 보이고 되돌릴 수 있게 (v110)
      sh._onClose = () => { if (f.end) return; render(); if (f.put) toast(`핵심 목표 ${f.put}개를 일정에 넣었어요`, () => restore(f.before), 7000); };
      gsStep(sh); });
  }
  // 빈 시간 추천: 지난 빈 시간(흐리게 · v113) 다음에 앞으로의 빈 시간
  function gsSlots(date, len, a) {
    const sl = freeSlots(date, len), ps = pastSlots(date, len);
    const chip = (m, past) => `<button type="button" class="dtd-slot num${past ? ' past' : ''}" data-act="goal-sched-slot" data-m="${m}" aria-pressed="${m === a}"${past ? ` aria-label="${D.fromMin(m)} · 지난 시간"` : ''}>${D.fromMin(m)}</button>`;
    return '<span class="lbl">빈 시간 추천</span>' + ps.map(m => chip(m, true)).join('') + (sl.length ? sl.map(m => chip(m)).join('')
      : `<span class="dtd-none">${ps.length ? '지금부터는 빈 시간이 없어요' : '하루 끝까지 빈 시간이 없어요 · 시작을 직접 골라 주세요'}</span>`);
  }
  function gsStep(sh) {
    const f = sh._gs, box = $('.gs', sh); if (!box) return;
    if (f.i >= f.q.length) {
      f.end = true; closeSheet(); render();
      if (f.put) toast(`핵심 목표 ${f.put}개를 일정에 넣었어요`, () => restore(f.before), 7000); else toast('넣은 일정이 없어요');
      return;
    }
    const g = D.getDay(f.T).goals.find(x => x.id === f.q[f.i]);
    if (!g || goalEv(f.T, g)) { f.i++; return gsStep(sh); }
    const len = Math.max(5, Math.min(600, +g.min || 30)), sl = freeSlots(f.T, len), a = sl.length ? sl[0] : Math.min(Math.ceil(D.nowMin() / 5) * 5, 1440 - len);
    const last = f.i === f.q.length - 1, goals = D.getDay(f.T).goals, evs = gsBlocks(f.T);
    // 기존 일정에 넣기 (v110 → v115): 따로 탭 없이, 시간표에서 일정을 누르면 그 일정에 넣어요
    f.inSel = '';
    // 목표 번호 단추: 지금 목표는 채움, 넣은 목표는 체크 · 눌러서 그 목표로 바로 가기
    const tabs = f.q.length > 1 ? `<div class="gs-tabs" role="group" aria-label="넣을 목표 고르기">${f.q.map((id, k) => [goals.findIndex(x => x.id === id), k]).filter(([n]) => n >= 0).sort((a, b) => a[0] - b[0]).map(([n, k]) => { const gx = goals[n], on = goalEv(f.T, gx); return `<button type="button" class="gs-tab num" data-act="goal-sched-go" data-k="${k}" aria-pressed="${k === f.i}" data-put="${!!on}"${on ? ' disabled' : ''} aria-label="목표 ${n + 1} · ${esc(gx.text)}${on ? ' · 넣음' : ''}">${on ? GOAL_CHECK.replace('ico24', 'ico24 s16') : n + 1}</button>`; }).join('')}</div>` : '';
    box.innerHTML = `<div class="sh-head gs-head"><div><h4 id="sheet-title">${esc(g.text)}</h4>${tabs}</div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
      <div class="dtd-pick gs-pick" data-date="${f.T}" data-mode="new">
        <label class="dtd-f"><span class="lbl">할 일</span><input class="inp" name="title" value="${esc(g.text)}" maxlength="40" enterkeyhint="done"></label>
        <label class="dtd-f"><span class="lbl">메모</span><textarea class="inp gs-memo" name="memo" rows="2" maxlength="500" placeholder="준비할 것 · 참고할 점">${esc(g.memo || '')}</textarea></label>
        <div class="dtd-two gs-new">
          <label class="dtd-f"><span class="lbl">시작</span><input class="inp num" type="time" name="start" step="300" value="${D.fromMin(a)}"></label>
          <label class="dtd-f"><span class="lbl">걸릴 시간</span><select class="inp num" name="len">${[...new Set([...GOAL_LENS, len])].sort((x, y) => x - y).map(n => `<option value="${n}"${n === len ? ' selected' : ''}>${n}분</option>`).join('')}</select></label>
        </div>
        <div class="dtd-slots gs-new">${gsSlots(f.T, len, a)}</div>
        <div class="gs-new">${pickLine(f.T, a, len, g.text, evs.map(e => e.id))}</div>
        ${evs.length ? `<p class="gs-hint gs-at">${GS_AT}</p>` : ''}
        <p class="dtd-warn" hidden></p>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="goal-sched-skip">건너뛰기</button><button type="button" class="btn btn--primary" data-act="goal-sched-put">${last ? '넣고 마치기' : '넣고 다음'}</button></div>`;
    const pick = $('.gs-pick', box);
    pick._sl = sl;
    pick.addEventListener('input', e => { if (e.target.name === 'title') $('#sheet-title', box).textContent = e.target.value.trim() || g.text; if (e.target.name === 'start') gsSel(pick, null); gsCheck(pick); });
    pick.addEventListener('change', e => { if (e.target.name === 'start' || e.target.name === 'len') gsSel(pick, null); if (e.target.name === 'len') $('.dtd-slots', pick).innerHTML = gsSlots(f.T, +e.target.value, D.toMin($('[name=start]', pick).value || '00:00')); gsCheck(pick); });
    bindPickLine(pick, () => gsCheck(pick), id => gsSel(pick, id));
    gsCheck(pick);
  }
  // 시간표에서 고른 기존 일정 (같은 일정을 다시 누르면 풀려요 · 빈 곳 · 빈 시간 · 시작을 고르면 새 일정으로)
  const GS_AT = '빈 곳을 누르면 새 일정, 일정을 누르면 그 일정에 넣어요';
  function gsSel(pick, id) {
    const sh = pick.closest('.app-sheet'), f = sh && sh._gs; if (!f) return;
    if (id && id === f.inSel) id = null;
    if (!id && !f.inSel) return;
    const ev = id && D.getDay(f.T).events.find(e => e.id === id);
    f.inSel = ev ? id : ''; pick.dataset.mode = ev ? 'in' : 'new';
    pick.querySelectorAll('.plm-ev.can').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === f.inSel)));
    const at = $('.gs-at', pick);
    if (at) { at.textContent = ev ? `'${ev.title}'에 넣어요 · 일정을 마치면 목표도 완료되고, 집중 시간이 함께 쌓여요` : GS_AT; at.dataset.on = String(!!ev); }
    gsCheck(pick);
  }
  // 기존 일정에 넣을 후보: 그날 캔슬 · 완료 안 된 일정 (오늘이면 아직 안 끝난 것 먼저, 없으면 전부)
  function gsBlocks(date) {
    const all = D.getDay(date).events.filter(e => !e.cx && !e.done && !(e.src && e.src.t === 'goal'));
    if (date !== D.today()) return all;
    const left = all.filter(e => D.toMin(e.end) > D.nowMin());
    return left.length ? left : all;
  }
  function gsCheck(pick) {
    if (pick.dataset.mode === 'in') { $('.dtd-warn', pick).hidden = true; pick.querySelectorAll('.dtd-slot').forEach(b => b.setAttribute('aria-pressed', 'false')); return; }
    const date = pick.dataset.date, a = D.toMin($('[name=start]', pick).value || '00:00'), len = +$('[name=len]', pick).value, c = clashAt(date, a, a + len), w = $('.dtd-warn', pick);
    w.hidden = !c; if (c) w.textContent = `'${c.title}'(${c.start}–${c.end})과 겹쳐요. 그래도 넣을 수 있어요`;
    pick.querySelectorAll('.dtd-slot').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === a)));
    syncPickLine(pick);
  }
  function gsPut(sh) {
    const f = sh._gs, pick = $('.gs-pick', sh); if (!pick) return;
    if (pick.dataset.mode === 'in') {
      const ev = D.getDay(f.T).events.find(e => e.id === f.inSel && !e.cx);
      if (!ev) { gsSel(pick, null); toast('넣을 일정을 다시 골라 주세요'); return; }
      const id = f.q[f.i];
      quiet(() => {
        const d = D.getDay(f.T), g = d.goals.find(x => x.id === id); if (!g) return;
        g.text = String($('[name=title]', pick).value || '').trim() || g.text;
        const memo = String($('[name=memo]', pick).value || '').trim(); if (memo) g.memo = memo; else delete g.memo;
        g.ev = ev.id;
      });
      f.put++; f.i++; gsStep(sh); return;
    }
    const v = $('[name=start]', pick).value, len = +$('[name=len]', pick).value || 30;
    if (!/^\d{2}:\d{2}$/.test(v)) { toast('시작 시각을 골라 주세요'); return; }
    const m = Math.min(D.toMin(v), 1440 - len), id = f.q[f.i];
    quiet(() => {
      const d = D.getDay(f.T), g = d.goals.find(x => x.id === id); if (!g) return;
      const title = String($('[name=title]', pick).value || '').trim() || g.text;
      const memo = String($('[name=memo]', pick).value || '').trim();
      g.text = title; g.min = len; if (memo) g.memo = memo; else delete g.memo; delete g.ev;
      d.events.push(D.eventFrom({ title, start: D.fromMin(m), end: D.fromMin(m + len), cat: 'work', pri: 1, memo }, { t: 'goal', ref: g.id })); D.sortEv(d.events);
    });
    f.put++; f.i++; gsStep(sh);
  }
  /* AI 인사이트 채우기 (v60): 인사이트가 읽는 정성 기록이 그날 얼마나 쌓였는지 한눈에.
     기준 = 말씀 본문 적기 1 · 묵상 1(묵상 자료 PDF 를 올린 것도 1건, v129) · 회고 2칸(어느 탭이든 · 오늘의 기록 포함). 비중 20 · 30 · 50.
     칸을 누르면 그 기록을 채우는 곳으로 바로 가요. */
  const FILL_GOAL = { verse: 1, devo: 1, journal: 2 };
  const filled = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().length >= 5;
  function fillStat(T, day) {
    const s = st(), v = day.verse && filled(day.verse.text) ? 1 : 0;
    const skip = { id: 1, date: 1, via: 1, passage: 1, items: 1, savedAt: 1 };
    const devo = s.faith.devotions.filter(d => d.date === T && Object.keys(d).some(k => !skip[k] && typeof d[k] === 'string' && filled(d[k]))).length
      + (s.faith.pdfs || []).filter(m => m && m.at && D.dkey(new Date(m.at)) === T).length;   // 묵상 자료(PDF)를 올린 날도 묵상 1건 (v129)
    const j = day.journal || {};
    // 회고 탭 숫자와 같은 기준(v78): 질문에 적은 칸 1개씩 + 오늘의 기록은 건마다 1개 (전엔 오늘의 기록이 몇 건이든 1로 셌어요)
    const jn = Object.keys(j).filter(k => k !== 'savedAt' && k !== 'via').reduce((n, k) => n + (Array.isArray(j[k]) ? j[k].filter(x => x && String(x.t || '').trim()).length : String(j[k] || '').trim() ? 1 : 0), 0);
    const pct = Math.round(20 * Math.min(v, 1) + 30 * Math.min(devo, 1) + 50 * Math.min(jn, FILL_GOAL.journal) / FILL_GOAL.journal);
    return { v, devo, jn, pct };
  }
  // 시안(iPhone 17 - 7.svg) 톱니 배지 그대로: 22px 안에 그린 모양 · 체크는 선 1px 둥근 끝
  const SEAL = '<svg class="fl-seal" viewBox="0 0 22 22" aria-hidden="true"><path class="fl-bg" d="M20.534 8.726H20.221C19.925 8.726 19.658 8.541 19.568 8.261C19.429 7.826 19.256 7.404 19.056 7.001C18.927 6.741 18.986 6.425 19.192 6.219L19.447 5.965C20.02 5.391 20.02 4.463 19.447 3.89L18.21 2.653C17.637 2.08 16.708 2.08 16.135 2.653L15.901 2.887C15.693 3.095 15.374 3.155 15.112 3.021C14.713 2.818 14.299 2.643 13.87 2.502C13.592 2.409 13.412 2.144 13.412 1.851V1.468C13.412 0.658 12.754 0 11.944 0H10.195C9.385 0 8.727 0.658 8.727 1.468V1.851C8.727 2.144 8.544 2.409 8.269 2.502C7.853 2.64 7.449 2.808 7.063 3.003C6.801 3.134 6.485 3.075 6.277 2.869L5.965 2.558C5.392 1.985 4.464 1.985 3.89 2.558L2.654 3.795C2.08 4.368 2.08 5.296 2.654 5.87L2.97 6.186C3.178 6.394 3.235 6.71 3.104 6.973C2.916 7.345 2.754 7.734 2.62 8.135C2.528 8.412 2.263 8.592 1.97 8.592H1.468C0.658 8.592 0 9.25 0 10.06V11.809C0 12.618 0.658 13.277 1.468 13.277H1.949C2.242 13.277 2.51 13.462 2.6 13.739C2.728 14.133 2.885 14.516 3.065 14.883C3.194 15.143 3.134 15.459 2.929 15.662L2.553 16.038C1.98 16.611 1.98 17.539 2.553 18.113L3.79 19.349C4.363 19.923 5.292 19.923 5.865 19.349L6.199 19.015C6.408 18.807 6.729 18.748 6.991 18.884C7.359 19.074 7.742 19.239 8.138 19.375C8.411 19.47 8.588 19.732 8.588 20.023V20.532C8.588 21.342 9.246 22 10.056 22H11.805C12.615 22 13.273 21.342 13.273 20.532V20.115C13.273 19.82 13.461 19.55 13.744 19.462C14.158 19.331 14.559 19.172 14.942 18.987C15.201 18.861 15.513 18.923 15.716 19.126L16.035 19.444C16.608 20.018 17.536 20.018 18.11 19.444L19.346 18.208C19.92 17.634 19.92 16.706 19.346 16.133L19.097 15.884C18.886 15.673 18.83 15.351 18.966 15.089C19.172 14.696 19.349 14.287 19.493 13.863C19.588 13.59 19.853 13.413 20.141 13.413H20.532C21.342 13.413 22 12.755 22 11.945V10.197C22 9.387 21.342 8.729 20.532 8.729L20.534 8.726Z"/><path class="fl-ck" d="M6.875 11.156L9.766 13.75L15.125 8.25"/></svg>';
  function fillCard(T, day) {
    const f = fillStat(T, day), p2 = n => String(n).padStart(2, '0');
    const tile = (k, lbl, n, goal) => `<button type="button" class="fl-t" data-act="fill-go" data-k="${k}" data-date="${T}" data-ok="${n >= goal}" data-over="${n > goal}" aria-label="${lbl} ${n}/${goal}${n >= goal ? ' · 채움' : ' · 눌러서 채우기'}">
        <span class="fl-ic">${SEAL}</span><b>${lbl}</b><span class="fl-n num"><em>${p2(Math.min(n, 99))}</em>/${p2(goal)}</span></button>`;
    return `<section class="aifill" aria-label="AI 인사이트 채우기 · ${f.pct}%">
      <div class="fl-g"><h2 class="fl-h"><b>AI</b> INSIGHT</h2>
        <div class="fl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${f.pct}"><i style="--v:${f.pct}%"></i></div>
        <p class="fl-pct num"><b>${f.pct}%</b><span>100%</span></p></div>
      <div class="fl-ts">${tile('verse', '말씀', f.v, 1)}${tile('devo', '묵상', f.devo, 1)}${tile('journal', '회고', f.jn, FILL_GOAL.journal)}</div>
    </section>`;
  }
  function fillGo(el) {
    const T = el.dataset.date, k = el.dataset.k;
    if (k === 'verse') return openVerse();
    if (k === 'devo') {
      ui.faithTab = 'devo'; ui.devoDate = T; go('faith');
      if (!st().faith.devotions.some(d => d.date === T) && acts['devo-new']) setTimeout(() => acts['devo-new'](), 60);
      return;
    }
    ui.journalDate = T; go('journal');
  }
  function verseCard(day) {
    const v = day.verse;
    return `<section class="verse" aria-label="오늘의 말씀">
      <div class="row between"><span class="lbl">${homeDate() === D.today() ? '오늘의 말씀' : '그날의 말씀'}</span><span class="v-btns">${v && v.text ? '<button class="v-btn" data-act="verse-save" aria-label="말씀 카드를 이미지로 저장">저장</button>' : ''}<button class="v-btn" data-act="verse-edit" aria-label="말씀 바꾸기 · 본문 적기">본문 적기</button></span></div>
      <p class="ref">${esc(verseRef(v)) || '말씀을 정해 주세요'}</p>
      ${v && v.text ? `<blockquote>${esc(v.text)}</blockquote><p class="src">${esc(v.source || st().settings.bibleVersion)}</p>`
        : `<p class="muted">본문은 성경에서 직접 옮겨 적어 두세요. 앱이 성경 문구를 만들어 넣지 않아요.</p>`}
    </section>`;
  }
  /* 말씀 카드 → 이미지 (v95): 오늘 화면 말씀 카드 · DAY OPEN '오늘 붙들고 갈 말씀'이 같이 써요.
     카드와 같은 모양(별빛 사진 · 흰 글자)을 캔버스에 다시 그려 PNG 로 만들고,
     아이폰 홈 화면 앱은 공유 시트(→ '이미지 저장')로, 공유가 안 되는 곳은 이미지를 크게 띄워 길게 눌러 저장하게 해요 */
  let verseBg = null;
  const loadVerseBg = () => verseBg || (verseBg = new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'icons/verse-bg.webp'; }));
  function wrapLines(ctx, text, max) {
    const out = [];
    String(text).split('\n').forEach(par => {
      let line = '';
      par.split(/(\s+)/).filter(Boolean).forEach(w => {
        const t = line + w;
        if (ctx.measureText(t.trimEnd()).width <= max || !line.trim()) {
          if (ctx.measureText(t.trimEnd()).width <= max) { line = t; return; }
          for (const ch of w) { if (ctx.measureText(line + ch).width > max && line) { out.push(line.trimEnd()); line = ''; } line += ch; }
          return;
        }
        out.push(line.trimEnd()); line = /^\s+$/.test(w) ? '' : w;
      });
      out.push(line.trimEnd());
    });
    return out;
  }
  async function verseImage(o) {
    const F = "Pretendard, 'Apple SD Gothic Neo', sans-serif";
    try { await Promise.all(['500 13px', '500 17px', '700 17px'].map(f => document.fonts.load(`${f} Pretendard`, '말씀'))); } catch (e) { }
    const bg = await loadVerseBg();
    const W = 360, PAD = 24, K = 3, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    ctx.font = `500 17px ${F}`;
    const lines = wrapLines(ctx, o.text, W - PAD * 2), LH = 28;
    const H = Math.max(240, PAD + 18 + 30 + 26 + 10 + lines.length * LH + 14 + 18 + 26 + PAD);
    cv.width = W * K; cv.height = H * K; ctx.scale(K, K);
    ctx.fillStyle = '#050403'; ctx.fillRect(0, 0, W, H);
    if (bg) { const r = Math.max(W / bg.width, H / bg.height), w = bg.width * r, h = bg.height * r; ctx.drawImage(bg, W - w, 0, w, h); }
    ctx.textBaseline = 'alphabetic';
    let y = PAD + 13;
    ctx.fillStyle = '#9E9E9E'; ctx.font = `500 13px ${F}`; ctx.fillText(o.label, PAD, y);
    y += 30 + 24;
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 17px ${F}`; ctx.fillText(o.ref, PAD, y);
    y += 12;
    ctx.font = `500 17px ${F}`; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 1;
    lines.forEach(l => { y += LH; ctx.fillText(l, PAD, y - 6); });
    ctx.shadowColor = 'transparent';
    y += 14 + 13;
    ctx.fillStyle = '#9E9E9E'; ctx.font = `500 13px ${F}`;
    if (o.src) ctx.fillText(o.src, PAD, y);
    ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.font = `600 11px ${F}`; ctx.textAlign = 'right'; ctx.fillText('DAY by DAY', W - PAD, H - PAD + 2);
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  }
  function showVerseImage(url) {
    const ov = document.createElement('div'); ov.className = 'vimg-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '말씀 이미지');
    ov.innerHTML = `<img src="${url}" alt="말씀 카드 이미지"><p>이미지를 길게 눌러 '사진에 저장'을 고르세요</p><button type="button" class="btn btn--line">닫기</button>`;
    const close = () => { ov.remove(); URL.revokeObjectURL(url); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.tagName === 'BUTTON') close(); });
    document.body.append(ov);
  }
  async function saveVerse(o) {
    let blob;
    try { blob = await verseImage(o); } catch (e) { blob = null; }
    if (!blob) { toast('이미지를 만들지 못했어요'); return; }
    const name = `말씀-${o.date || D.today()}.png`, file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    if (!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000); toast('이미지를 저장했어요'); return;
    }
    showVerseImage(url);
  }
  // 마음 얼굴 (v226): 한 캐릭터의 표정 세트. 기기마다 모양이 다른 시스템 이모지 대신 직접 그린 SVG.
  // 얼굴 · 눈 · 입은 --mf-ink / --mf-bg 를 따라요(고르지 않은 칸은 회색, 고른 칸과 요약 줄은 마음 색). 저장값은 이름 그대로.
  const MF_EYE = { dot: '<circle class="d" cx="12" cy="15" r="1.6"/><circle class="d" cx="20" cy="15" r="1.6"/>',
    up: '<circle class="d" cx="12.6" cy="13.6" r="1.6"/><circle class="d" cx="20.6" cy="13.6" r="1.6"/>',
    happy: '<path d="M10.4 15.6q1.6-2.2 3.2 0M18.4 15.6q1.6-2.2 3.2 0"/>',
    calm: '<path d="M10.4 14.6q1.6 1.6 3.2 0M18.4 14.6q1.6 1.6 3.2 0"/>',
    flat: '<path d="M10.4 15.2h3.4M18.2 15.2h3.4"/>',
    half: '<path d="M10.2 14.6h3.6M18.2 14.6h3.6"/><path class="d" d="M10.7 15.2h2.6a1.3 1.5 0 0 1-2.6 0zM18.7 15.2h2.6a1.3 1.5 0 0 1-2.6 0z"/>' };
  const MF_MOUTH = { smile: '<path d="M12.6 20q3.4 2.8 6.8 0"/>', soft: '<path d="M13.6 20.2q2.4 1.8 4.8 0"/>',
    open: '<path class="d" d="M11.8 19.2h8.4q-.4 4.6-4.2 4.6t-4.2-4.6z"/>', flat: '<path d="M13.2 20.8h5.6"/>',
    o: '<ellipse class="d" cx="16" cy="21" rx="1.7" ry="2"/>', yawn: '<ellipse class="d" cx="16" cy="21.2" rx="2.5" ry="1.8"/>', frown: '<path d="M12.8 22.2q3.2-2.6 6.4 0"/>',
    wave: '<path d="M11.8 21.2q1.05-1.2 2.1 0t2.1 0 2.1 0 2.1 0"/>', sigh: '<path d="M13.6 21.4q2.4-1.4 4.8 0"/>' };
  const MF_CHEEK = '<ellipse class="c" cx="9" cy="19" rx="1.9" ry="1.1"/><ellipse class="c" cx="23" cy="19" rx="1.9" ry="1.1"/>';
  const MOOD_FACE = {
    평안: { t: 'calm', e: 'calm', m: 'soft' },
    감사: { t: 'thanks', e: 'happy', m: 'smile', x: MF_CHEEK },
    기쁨: { t: 'joy', e: 'happy', m: 'open' },
    설렘: { t: 'flutter', e: 'dot', m: 'smile', x: MF_CHEEK + '<path class="k d" d="M26.6 9.2q-2.9-1.9-2.9-3.7a1.5 1.5 0 0 1 2.9-.6 1.5 1.5 0 0 1 2.9.6q0 1.8-2.9 3.7z"/>' },
    소망: { t: 'hope', e: 'up', m: 'soft', x: '<path class="k d" d="M26.5 2.6q.5 2.4 2.9 2.9-2.4.5-2.9 2.9-.5-2.4-2.9-2.9 2.4-.5 2.9-2.9z"/>' },
    보통: { t: 'plain', e: 'dot', m: 'flat' },
    분주: { t: 'busy', e: 'dot', m: 'o', x: '<path class="k" d="M26.4 4.6q-2.2 3-2.2 4.3a2.2 2.2 0 0 0 4.4 0q0-1.3-2.2-4.3z"/>' },
    피곤: { t: 'sleepy', e: 'half', m: 'yawn', x: '<path class="k" d="M24.6 3.2h4l-4 4.6h4"/>' },
    지침: { t: 'tired', e: 'flat', m: 'sigh', x: '<path d="M10.9 17.6q1.2.9 2.4 0M18.7 17.6q1.2.9 2.4 0" class="t"/>' },
    불안: { t: 'uneasy', e: 'dot', m: 'wave', x: '<path d="M9.8 11.6l3.4-1.5M22.2 11.6l-3.4-1.5"/>' },
    슬픔: { t: 'sad', e: 'dot', m: 'frown', x: '<path d="M10 12.4l2.8-1.4M22 12.4l-2.8-1.4"/><path class="k w" d="M10.4 18q-1.4 2.1-1.4 3a1.4 1.4 0 0 0 2.8 0q0-.9-1.4-3z"/>' },
    무거움: { t: 'heavy', e: 'flat', m: 'frown', x: '<path class="t" d="M12 6.6v2.6M16 6v2.6M20 6.6v2.6"/>' },
  };
  function moodFace(m, cls = '') {
    const f = MOOD_FACE[m] || MOOD_FACE['보통'];
    return `<svg class="mf ${cls}" data-t="${f.t}" viewBox="0 0 32 32" aria-hidden="true"><circle class="mf-f" cx="16" cy="16.5" r="12.5"/>${MF_EYE[f.e]}${MF_MOUTH[f.m]}${f.x || ''}</svg>`;
  }
  // 마음과 컨디션: 둘 다 고르면 한 줄 요약으로 접혀요(요약 줄이나 '수정'을 누르면 다시 펼침, 펼친 동안은 '완료'로 접기).
  // 하나라도 비어 있으면 칩이 그대로 보여요. (전엔 제목 오른쪽에 컨디션 이름만 떠서, 3의 이름 '보통'이 마음 칩 '보통'으로 읽혔어요)
  function moodCard(day, ofDay = '오늘의 ') {
    const cond = ['', '많이 지침', '조금 피곤', '보통', '좋음', '아주 좋음'];
    const T = homeDate(), full = !!(day.mood && day.condition), editing = ui.moodEdit === T;
    const head = `<header><h2 id="h-mood">${ofDay}마음과 컨디션</h2>${full && editing ? '<button class="link" data-act="mood-done">완료</button>' : ''}</header>`;
    if (full && !editing) return `<section class="sec" aria-labelledby="h-mood">${head}
      <button class="mood-sum" data-act="mood-edit" aria-label="마음 ${esc(day.mood)}, 컨디션 ${day.condition} ${cond[day.condition]}. 수정">${moodFace(day.mood, 'on')}<b>${esc(day.mood)}</b><i aria-hidden="true"></i><span>컨디션 <em>${day.condition}</em><small>${cond[day.condition]}</small></span><span class="mood-ed" aria-hidden="true">수정</span></button>
    </section>`;
    return `<section class="sec" aria-labelledby="h-mood">${head}
      <div class="moodf" role="group" aria-label="마음 상태">${D.MOODS.map(m => `<button class="moodf-it" aria-pressed="${day.mood === m}" data-act="mood" data-m="${m}">${moodFace(m)}<span>${m}</span></button>`).join('')}</div>
      <div class="row"><span class="lbl" style="min-width:56px">컨디션</span><div class="seg" role="group" aria-label="컨디션">${[1, 2, 3, 4, 5].map(n => `<button aria-pressed="${day.condition === n}" data-act="cond" data-n="${n}" aria-label="${n} ${cond[n]}">${n}</button>`).join('')}</div></div>
    </section>`;
  }
  // 오늘 일정: 시간순 목록 하나로. 지금 일정은 줄 안에서 펼쳐(남은 시간 · 진행 · 완료 · 집중 타이머), 다음 일정엔 표시.
  // 끝나고 체크까지 한 일정은 접어 두어 목록이 '지금' 근처에서 시작해요. 시간표를 끌어 옮기는 일은 플래너 탭에서.
  // (전에는 '지금 카드' · '오늘 일정 체크' · '하루 타임라인' 세 곳에 같은 일정이 나왔어요)
  function todaySched(evs0, T, nm, cur, next) {
    const evs = shownEvents(evs0);
    const head = `<header><h2 id="h-sched">${T === D.today() ? '오늘 일정' : '일정'}</h2><div class="row"><button class="btn btn--ghost btn--sm" data-act="go" data-v="planner">시간표 편집</button><button class="btn btn--tint btn--sm" data-act="ev-new" data-date="${T}">${ICON.plus.replace('ico24', 'ico24 s20')}추가</button></div></header>`;
    if (!evs.length) return `<section class="sec" aria-labelledby="h-sched">${head}${emptyBox('아직 일정이 없어요', '프리셋을 적용하거나 일정을 추가해 하루를 설계해 보세요.', 'go', '플래너 열기', 'data-v="planner"')}</section>`;
    const past = T === D.today() ? evs.filter(e => (e.done || e.cx) && D.toMin(e.end) <= nm && e !== cur) : [];   // 다른 날은 접지 않고 다 보여요
    const fold = past.length && !ui.showPast;
    const rows = evs.filter(e => !(fold && past.includes(e))).map(e => {
      if (e === cur) {
        const s0 = D.toMin(e.start), e0 = D.toMin(e.end), pct = Math.round((nm - s0) / (e0 - s0) * 100);
        const tm = st().timer;
        // 권하는 타이머 길이 = 남은 시간을 넘지 않는 가장 긴 단위(90 · 50 · 25분). 25분보다 적게 남으면 남은 만큼.
        // 10분도 안 남았으면 타이머 대신 마무리(완료 체크)를 권해요. (전엔 남은 시간과 상관없이 늘 50분이었어요)
        const left = e0 - nm, fm = [90, 50, 25].find(m => m <= left) || left;
        const timerBtn = tm ? `<button class="btn btn--ghost btn--sm" data-act="timer-show">${tm.eventId === e.id ? '집중 중 · ' : ''}타이머 보기</button>`
          : left < 10 ? `<button class="btn btn--primary btn--sm" data-act="ev-toggle" data-id="${e.id}" data-date="${T}">마치고 완료</button><span class="muted ev-hint">곧 끝나요</span>`
          : `<button class="btn btn--line btn--sm" data-act="timer-start" data-id="${e.id}" data-m="${fm}">${fm < 25 ? `남은 ${fm}분 집중` : `집중 타이머 ${fm}분`}</button>`;
        return evRow(e, T, nm, '', { tag: `<span class="ev-tag" data-k="now">지금 · ${fmtDur(e0 - nm)} 남음</span>`, below: `<div class="ev-now"><div class="prog"><i style="--v:${pct}%"></i></div>${e.done ? '' : `<div class="row">${timerBtn}</div>`}</div>` });
      }
      if (e === next) return evRow(e, T, nm, '', { tag: `<span class="ev-tag" data-k="next">다음 · ${fmtDur(D.toMin(e.start) - nm)} 뒤</span>` });
      return evRow(e, T, nm);
    }).join('');
    const toggle = past.length ? `<button class="sched-fold" data-act="past-toggle" aria-expanded="${!fold}">${fold ? `끝난 일정 ${past.length}개 보기` : '끝난 일정 접기'}${(fold ? ICON.down : ICON.up).replace('ico24', 'ico24 s16')}</button>` : '';
    const doneAll = T === D.today() && !cur && !next ? `<p class="sched-end muted">남은 일정이 없어요. 오늘 하루도 수고했어요.</p>` : '';
    return `<section class="sec" aria-labelledby="h-sched">${head}<div class="sched">${toggle}${rows}</div>${doneAll}</section>`;
  }
  function evRow(e, date, nm, extra = '', o = {}) {
    if (o.was === undefined) o.was = swapOrig(D.getDay(date).events, e);
    const isNow = !e.cx && date === D.today() && D.toMin(e.start) <= nm && nm < D.toMin(e.end);
    return `<div class="ev cat" data-cat="${e.cat}" data-done="${e.done}"${e.cx ? ' data-cx="true"' : ''} data-now="${isNow}"${o.below ? ' data-open="true"' : ''}>
      <span class="tm">${e.start}<small>${e.end}</small></span>
      ${e.cx ? `<button class="cx-undo" data-act="ev-uncx" data-id="${e.id}" data-date="${date}" aria-label="${esc(e.title)} ${cxWord(e)} 되돌리기">${ICON.reset.replace('ico24', 'ico24 s16')}</button>` : `<button class="chk" role="checkbox" aria-checked="${e.done}" aria-label="${esc(e.title)} 완료" data-act="ev-toggle" data-id="${e.id}" data-date="${date}"></button>`}
      <button class="bd" data-act="ev-edit" data-id="${e.id}" data-date="${date}">${o.was ? `<s class="was">${esc(o.was.title)}</s>` : ''}<b>${esc(e.title)}${e.pri === 1 ? '<span class="badge">중요</span>' : ''}${e.fixed ? '<span class="badge">고정</span>' : ''}</b>
        <span>${catTag(e.cat)}${e.cx ? `<span class="cx-tag">${cxWord(e)}됨</span>` : o.was ? `<span class="cx-tag" data-k="new">${cxWord(o.was)}</span>` : ''}<span class="num">${fmtDur(D.dur(e))}${e.done && e.act != null && e.act !== D.dur(e) ? ' · 실제 ' + fmtDur(e.act) : ''}</span>${e.src && e.src.t === 'carry' ? '<span>어제에서 이어옴</span>' : ''}${e.memo ? '<span>메모</span>' : ''}</span>${(D.getDay(date).goals || []).filter(g => g.ev === e.id && (g.text || '').trim()).map(g => `<span class="ev-goal" data-done="${!!g.done}">${GOAL_DOT}${esc(g.text)}</span>`).join('')}${o.tag || ''}</button>${extra}${o.below || ''}
    </div>`;
  }
  function habitCard(day, ofDay = '오늘의 ') {
    const hs = st().habits.filter(h => h.active);
    if (!hs.length) return `<section class="sec"><header><h2>${ofDay}습관</h2></header>${emptyBox('습관이 아직 없어요', '매일 지키고 싶은 작은 습관을 더해 보세요.', 'go', '습관 더하기', 'data-v="life"')}</section>`;
    const n = hs.filter(h => day.habits[h.id]).length;
    return `<section class="sec" aria-labelledby="h-hb"><header><h2 id="h-hb">${ofDay}습관</h2><span class="meta num">${n}/${hs.length}</span></header>
      <div class="habits">${hs.map(h => `<button class="hb cat" data-cat="${h.cat}" aria-pressed="${!!day.habits[h.id]}" data-act="habit" data-id="${h.id}"><span class="chk" role="presentation" aria-checked="${!!day.habits[h.id]}"></span>${esc(h.name)}</button>`).join('')}</div></section>`;
  }
  /* 빠른 메모 (v106): 적는 칸은 글만큼 늘어나고, 오른쪽 아래 손잡이로 끌어 더 키울 수 있어요. 저장한 메모는 글을 눌러 바로 고쳐요
     v107: 메모 아래 작은 'AI 인사이트' 단추 (js/ai.js A.aiMemo · 누를 때만 만들어요) */
  // 모아보기 아이콘 (v275): 묵상 · 기도 날짜 줄의 모아보기와 같은 그림 (쌓인 카드)
  const MEMO_ALL = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8.5" width="16" height="11.5" rx="3"/><path d="M7 5h10M8 13h8M8 16.5h5"/></svg>';
  const MEMO_GRIP = '<span class="memo-grip" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M11 4 4 11M11 8 8 11"/></svg></span>';
  const memoH = () => { try { return +localStorage.getItem('dbd-memo-h') || 0; } catch (e) { return 0; } };
  function memoGrow(t) { if (!t || !t.offsetParent) return; const min = t.classList.contains('memo-ta') ? memoH() : 0; t.style.height = 'auto'; t.style.height = Math.max(min, t.scrollHeight + 2) + 'px'; }
  const memoBadge = n => n.type === 'idea' ? '<span class="badge info">아이디어</span>' : n.type === 'insight' ? '<span class="badge" data-pt="3">인사이트</span>' : '';
  /* 메모 저장 (v283): 오늘 화면 빠른 메모 · 빠른 바 연필 둘 다 여기로
     · 아이디어 → 메모 모아보기의 '아이디어' 폴더로 (없으면 만들어요)
     · 인사이트(예전 '통찰') → 인사이트 탭 › 인사이트 › 오늘의 기록에도 한 건(memo: 메모 id 로 이어 둬요 · 메모를 고치거나 지우면 같이)
       AI 가 최근 인사이트를 참고하는 기록(growth.insights)에도 예전처럼 넣어요 */
  const memoLog = (day, id) => { const j = day && day.journal, L = j && Array.isArray(j['log-insight']) ? j['log-insight'] : []; return L.find(x => x && x.memo === id); };
  function memoPush(s, T, type, text, h) {
    const day = D.getDay(T), n = Object.assign({ id: D.uid('n'), at: D.fromMin(D.nowMin()), type, text }, h ? { h } : {});
    if (type === 'idea') n.folder = D.ideaFolder(s);
    day.notes.push(n);
    if (type === 'insight') {
      s.growth.insights.unshift({ id: D.uid('i'), date: T, text, tag: '' });
      const j = day.journal = day.journal || {};
      j['log-insight'] = (Array.isArray(j['log-insight']) ? j['log-insight'] : []).concat({ id: D.uid('jl'), t: text, at: Date.now(), via: 't', memo: n.id }); j.savedAt = Date.now();
    }
  }
  const MEMO_TYPES = [['memo', '메모'], ['todo', '할 일'], ['idea', '아이디어'], ['insight', '인사이트']];
  const memoChips = () => `<div class="chips" role="group" aria-label="메모 종류">${MEMO_TYPES.map(([k, l]) => `<button type="button" class="chip" data-act="memo-type" data-t="${k}" aria-pressed="${(ui.memoType || 'memo') === k}">${l}</button>`).join('')}</div>`;
  // 제목 + 본문 (v277): 제목을 쓰고 '다음' → 아래 메모 칸이 열려요. 둘 다 쓰면 text = 제목 + 줄바꿈 + 본문, h:1 (첫 줄이 제목)
  const memoSplit = n => { if (!n.h) return ['', n.text]; const i = n.text.indexOf('\n'); return i < 0 ? [n.text, ''] : [n.text.slice(0, i), n.text.slice(i + 1)]; };
  const memoJoin = (t, b) => t && b ? { text: t + '\n' + b, h: 1 } : { text: t || b, h: 0 };
  function memoRow(n, date) {
    const [hd, bd] = memoSplit(n);
    if (ui.memoEdit === n.id) return `<div class="memo" data-edit="true"><time>${esc(n.at)}</time><form class="memo-ed" data-form="memo-edit" data-id="${n.id}"><input class="inp memo-hd" name="h" value="${esc(hd)}" placeholder="제목 (없어도 돼요)" aria-label="메모 제목" enterkeyhint="next" autocomplete="off"><div class="memo-box"><textarea class="inp memo-ta2" name="t" rows="1" data-bind="memogrow" aria-label="메모 고치기">${esc(bd)}</textarea>${MEMO_GRIP}</div>
      <div class="memo-ed-b"><button class="btn btn--ghost btn--sm" type="button" data-act="memo-edit-x">취소</button><button class="btn btn--tint btn--sm" type="submit">저장</button></div></form></div>`;
    return `<div class="memo${hd ? ' memo--h' : ''}"><time>${esc(n.at)}</time><div class="memo-c"><button type="button" class="memo-t" data-act="memo-edit" data-id="${n.id}" aria-label="메모 고치기: ${esc(n.text)}">${hd ? `<b class="memo-tt">${memoBadge(n)}${esc(hd)}</b>` : memoBadge(n)}${esc(bd)}</button></div><span class="memo-acts"><button class="x" data-act="memo-edit" data-id="${n.id}" aria-label="메모 고치기" title="고치기">${ICON.edit.replace('ico24', 'ico24 s16')}</button><button class="x" data-act="memo-del" data-id="${n.id}" aria-label="메모 지우기" title="지우기">${ICON.close.replace('ico24', 'ico24 s16')}</button></span>${window.A && A.aiMemo ? A.aiMemo(date, n) : ''}</div>`;
  }
  // 손잡이 끌기 (마우스 · 손가락 모두). 적는 칸에서 정한 높이는 기억해 두고 다음에도 그 높이로 열어요
  document.addEventListener('pointerdown', e => {
    const g = e.target.closest('.memo-grip'); if (!g) return;
    const t = $('textarea', g.parentNode); if (!t) return;
    e.preventDefault();
    const y0 = e.clientY, h0 = t.getBoundingClientRect().height, max = Math.round(window.innerHeight * 0.7);
    try { g.setPointerCapture(e.pointerId); } catch (x) { }
    g.classList.add('on');
    const mv = ev => { t.style.height = Math.min(max, Math.max(48, h0 + ev.clientY - y0)) + 'px'; };
    const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); g.classList.remove('on');
      if (t.classList.contains('memo-ta')) { const h = Math.round(t.getBoundingClientRect().height); try { if (h > 52) localStorage.setItem('dbd-memo-h', h); else localStorage.removeItem('dbd-memo-h'); } catch (x) { } } };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  });
  // 여러 줄로 적으니 Enter 는 줄바꿈. 키보드가 있으면 Ctrl/⌘+Enter 로 저장, 고치는 중 Esc 는 취소
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target.matches && e.target.matches('.memo-hd')) {   // 제목에서 엔터 = 다음 (본문 칸으로)
      e.preventDefault(); const f = e.target.form; if (f.dataset.form === 'memo') f.requestSubmit(); else { const b = f.t; b.focus(); b.setSelectionRange(0, 0); } return;
    }
    if (!e.target.matches || !e.target.matches('.memo-ta,.memo-ta2')) return;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); }
    else if (e.key === 'Escape' && e.target.matches('.memo-ta2')) { e.preventDefault(); ui.memoEdit = null; render(); }
  });
  function memoCard(day) {
    return `<section class="sec" aria-labelledby="h-memo"><header><h2 id="h-memo">빠른 메모 · 아이디어</h2><button type="button" class="ibtn memo-allb" data-act="fa-all" data-k="memo" aria-label="메모 모아보기 · 폴더" title="메모 모아보기">${MEMO_ALL}</button></header>
      <form class="memo-in" data-form="memo"${ui.memoType === 'todo' ? ' data-todo' : ''}><div class="memo-box"><input class="inp memo-hd" name="t" placeholder="제목 · 떠오른 생각" aria-label="메모 제목" enterkeyhint="next" autocomplete="off"><textarea class="inp memo-ta" name="b" rows="1" data-bind="memogrow" placeholder="이어서 적어요 (없으면 비워 두기)" aria-label="메모 내용" autocomplete="off"${memoH() ? ` style="height:${memoH()}px"` : ''}></textarea>${MEMO_GRIP}${A.todoFields ? A.todoFields() : ''}</div>
        <button class="btn btn--tint memo-go" type="submit"><span class="l-next">다음</span><span class="l-save">저장</span></button></form>
      ${memoChips()}
      ${day.notes.length ? `<div class="memos">${day.notes.slice().reverse().map(n => memoRow(n, homeDate())).join('')}</div>` : ''}
    </section>`;
  }
  const emptyBox = (t, p, act, label, attr = '') => `<div class="kcard soft empty"><b>${esc(t)}</b><p>${esc(p)}</p>${act ? `<button class="btn btn--line btn--sm" data-act="${act}" ${attr}>${esc(label)}</button>` : ''}</div>`;

  function tickClock() {
    const el = $('#clock'); if (!el) return;
    const d = new Date(); const h = d.getHours(), m = d.getMinutes();
    const left = D.toMin(st().settings.dayEnd) - (h * 60 + m);
    el.innerHTML = left > 0 ? `하루 마감(${st().settings.dayEnd})까지 <b>${fmtDur(left)}</b>` : `하루 마감(${st().settings.dayEnd})이 지났어요`;
  }

  /* ---------- 시간표 타임라인 · 드래그앤드롭 ---------- */
  const PX = 1.6; // 1분 = 1.6px (30분 = 48px)
  function tlRange(day) {
    const s = st().settings;
    let a = D.toMin(s.dayStart), b = D.toMin(s.dayEnd);
    day.events.forEach(e => { a = Math.min(a, D.toMin(e.start)); b = Math.max(b, D.toMin(e.end)); });
    return [Math.floor(a / 60) * 60, Math.min(1440, Math.ceil(b / 60) * 60)];
  }
  function lanes(evs) {
    const list = evs.map(e => ({ e, s: D.toMin(e.start), t: D.toMin(e.end), col: 0, cols: 1 })).sort((a, b) => a.s - b.s || b.t - a.t);
    let cluster = [], end = -1;
    const flush = () => { const n = Math.max(1, ...cluster.map(x => x.col + 1)); cluster.forEach(x => x.cols = n); cluster = []; };
    list.forEach(x => {
      if (x.s >= end) { flush(); end = -1; }
      const used = cluster.filter(y => y.t > x.s).map(y => y.col);
      let c = 0; while (used.includes(c)) c++;
      x.col = c; cluster.push(x); end = Math.max(end, x.t);
    });
    flush();
    return list;
  }
  function timelineHTML(day, date) {
    const [a, b] = tlRange(day);
    const H = (b - a) * PX;
    let hours = '', grid = '';
    for (let m = a; m <= b; m += 30) {
      const y = (m - a) * PX;
      grid += `<i class="gl ${m % 60 ? 'half' : ''}" style="top:${y}px"></i>`;
      if (m % 60 === 0) hours += `<span style="top:${y}px">${D.pad(m / 60)}:00</span>`;
    }
    const nm = D.nowMin();
    const nowl = date === D.today() && nm >= a && nm <= b ? `<i class="nowl" style="top:${(nm - a) * PX}px"></i>` : '';
    const blocks = lanes(shownEvents(day.events)).map(x => {
      const was = swapOrig(day.events, x.e);
      const e = x.e, top = (x.s - a) * PX, h = Math.max(22, (x.t - x.s) * PX - 2);
      const w = 100 / x.cols, short = h < 40;
      // 짧은 블록(30분 미만)은 제목과 시간을 한 줄에. 나란히 겹쳐 좁을 땐 시작 시각만
      const tm = short ? (x.cols > 1 ? e.start : `${e.start}–${e.end}`) : `${e.start} – ${e.end}`;
      // 소요 시간 (v276): 블록 오른쪽 여백에 작게. 나란히 겹쳐 좁은 칸엔 시간 줄이 잘리지 않게 생략 (v280)
      const dur = x.cols > 1 ? '' : `<i class="dur" aria-hidden="true">${fmtDur(x.t - x.s)}</i>`;
      return `<div class="blk cat${short ? ' short' : ''}" data-cat="${e.cat}" data-id="${e.id}" data-done="${e.done}"${e.cx ? ' data-cx="true"' : ''}${was && !short ? ' data-swap="true"' : ''} data-ov="${x.cols > 1}" tabindex="0" role="button" aria-label="${esc(e.title)} ${e.start}부터 ${e.end}까지${e.cx ? ' · ' + cxWord(e) + '됨' : ''}${was ? ` · '${esc(was.title)}' ${cxWord(was)} 후 바뀐 일정` : ''}${x.cols > 1 ? ' · 다른 일정과 겹침' : ''}"
        style="top:${top}px;height:${h}px;left:calc(${w * x.col}% + ${x.col ? 2 : 4}px);width:calc(${w}% - ${x.cols > 1 ? 6 : 8}px)">
        ${short ? '' : '<span class="bx"><span class="bt">'}${was && !short ? `<s class="was">${esc(was.title)}</s>` : ''}<b>${esc(e.title)}</b><small>${e.cx ? `<em class="cx-tag">${cxWord(e)}</em>` : was ? `<em class="cx-tag" data-k="new">${cxWord(was)}</em>` : ''}${tm}</small>${short ? '' : '</span>'}${dur}${short ? '' : '</span>'}<span class="rz" aria-hidden="true"></span></div>`;
    }).join('');
    return `<div class="tl" data-date="${date}" data-a="${a}" style="height:${H + 8}px"><div class="hours">${hours}</div><div class="lane" style="height:${H}px">${grid}${nowl}<i class="ghost"></i>${blocks}</div></div>`;
  }
  let drag = null;
  document.addEventListener('touchmove', e => { if (drag && drag.active) e.preventDefault(); }, { passive: false });
  function bindTimeline(tl) {
    const date = tl.dataset.date, a = +tl.dataset.a, lane = $('.lane', tl);
    // 같은 타임라인이 '그날 일정'과 '프리셋 블록'(data-date="ps:<id>") 둘 다 다뤄요
    const pid = date.startsWith('ps:') ? date.slice(3) : null;
    const list = () => pid ? ((st().presets.find(x => x.id === pid) || {}).blocks || []) : D.getDay(date).events;
    const open = (id, pre) => pid ? openBlock(pid, id, pre) : openEvent(date, id, pre);
    const snap = () => st().settings.snap || 30;
    lane.addEventListener('click', e => {
      if (e.target !== lane && !e.target.classList.contains('gl')) return;
      const r = lane.getBoundingClientRect();
      const m = a + Math.floor((e.clientY - r.top) / PX / 30) * 30;
      open(null, { start: D.fromMin(m), end: D.fromMin(Math.min(1440, m + 60)) });
    });
    $$('.blk', tl).forEach(blk => {
      blk.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(blk.dataset.id); } });
      blk.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        const ev = list().find(x => x.id === blk.dataset.id);
        if (!ev) return;
        const mode = e.target.classList.contains('rz') ? 'resize' : 'move';
        drag = { blk, ev, date, ps: pid, list, open, mode, y0: e.clientY, x0: e.clientX, s0: D.toMin(ev.start), e0: D.toMin(ev.end), active: false, moved: false, pid: e.pointerId, ns: null, ne: null, type: e.pointerType };
        if (e.pointerType === 'mouse' || mode === 'resize') { if (mode === 'resize') startDrag(); }
        else drag.lp = setTimeout(() => { if (drag && !drag.moved) startDrag(); }, 320);
      });
    });
    function startDrag() {
      if (!drag) return;
      drag.active = true; drag.blk.dataset.drag = 'true';
      try { drag.blk.setPointerCapture(drag.pid); } catch (e) { }
      try { navigator.vibrate && navigator.vibrate(10); } catch (e) { }
      drag.tip = document.createElement('div'); drag.tip.className = 'dragtip'; document.body.append(drag.tip);
    }
    tl.addEventListener('pointermove', e => {
      if (!drag || drag.pid !== e.pointerId) return;
      const dy = e.clientY - drag.y0, dx = e.clientX - drag.x0;
      if (!drag.active) {
        if (Math.abs(dy) > 6 || Math.abs(dx) > 6) {
          drag.moved = true;
          if (drag.type === 'mouse') { drag.moved = false; startDrag(); } else { clearTimeout(drag.lp); }
        }
        if (!drag.active) return;
      }
      e.preventDefault();
      // 끌기 단위로 맞추기: 옮길 때는 시작 시각을 단위 눈금(예: :00 · :30)에, 길이를 바꿀 때는 '길이'를 단위의 배수로.
      // 이전엔 원래 끝 시각에 단위를 더해서, 한 번 15분으로 틀어지면 45 · 75분처럼 어긋난 채로만 늘어났어요.
      const sn = snap(), minDur = Math.max(sn, 15), dmin = dy / PX, dur0 = drag.e0 - drag.s0;
      // 자석: 단위 눈금보다 '옆 블록의 시작 · 끝'을 먼저 봐요. 손가락이 그 가장자리 12분(약 19px) 안에 오면 딱 붙여서
      // 07:40처럼 눈금에 안 맞는 블록 옆에도 빈틈 없이 이어져요. (전에는 30분 단위로만 움직여 20분 같은 틈이 남았어요)
      const MAG = 12, edges = [];
      drag.list().forEach(x => { if (x.id !== drag.ev.id) edges.push(D.toMin(x.start), D.toMin(x.end)); });
      const near = (v, lo = 0, hi = 1440) => { let best = null; edges.forEach(m => { if (m >= lo && m <= hi && Math.abs(m - v) <= MAG && (best == null || Math.abs(m - v) < Math.abs(best - v))) best = m; }); return best; };
      let ns = drag.s0, ne = drag.e0, mag = false;
      if (drag.mode === 'move') {
        const rs = drag.s0 + dmin, ms = near(rs, 0, 1440 - dur0), me = near(rs + dur0, dur0, 1440);
        if (ms != null && (me == null || Math.abs(ms - rs) <= Math.abs(me - dur0 - rs))) { ns = ms; mag = true; }
        else if (me != null) { ns = me - dur0; mag = true; }
        else ns = Math.round(rs / sn) * sn;
        ne = ns + dur0;
        if (ns < 0) { ne -= ns; ns = 0; } if (ne > 1440) { ns -= ne - 1440; ne = 1440; }
      } else {
        const re = drag.s0 + dur0 + dmin, me = near(re, drag.s0 + minDur, 1440);
        if (me != null) { ne = me; mag = true; }
        else ne = Math.min(1440, drag.s0 + Math.max(minDur, Math.round((re - drag.s0) / sn) * sn));
        if (drag.ps) {   // 프리셋에서는 다음 블록을 덮지 않게 그 시작에서 멈춰요
          const nx = Math.min(1440, ...drag.list().filter(x => x.id !== drag.ev.id && D.toMin(x.start) >= drag.s0 + 15).map(x => D.toMin(x.start)));
          if (ne > nx) { ne = nx; mag = true; }
        }
      }
      if (mag && (drag.ns !== ns || drag.ne !== ne)) { try { navigator.vibrate && navigator.vibrate(6); } catch (e) { } }
      drag.tip.dataset.mag = mag;
      drag.ns = ns; drag.ne = ne;
      drag.blk.style.top = (ns - a) * PX + 'px';
      drag.blk.style.height = Math.max(22, (ne - ns) * PX - 2) + 'px';
      const du = drag.blk.querySelector('.dur'); if (du) du.textContent = fmtDur(ne - ns);
      drag.tip.textContent = D.fromMin(ns) + ' – ' + D.fromMin(ne) + (mag ? ' · 딱 붙음' : '');
      drag.tip.style.left = e.clientX + 'px'; drag.tip.style.top = e.clientY + 'px';
      // 가장자리 가까이에서 자동 스크롤
      const sc = drag.blk.closest('#today-tl');
      if (sc) { const r = sc.getBoundingClientRect(); if (e.clientY < r.top + 30) sc.scrollTop -= 8; if (e.clientY > r.bottom - 30) sc.scrollTop += 8; }
      else { if (e.clientY < 90) window.scrollBy(0, -8); if (e.clientY > innerHeight - 90) window.scrollBy(0, 8); }
    });
    const end = e => {
      if (!drag || drag.pid !== e.pointerId) return;
      clearTimeout(drag.lp);
      const d = drag; drag = null;
      if (d.tip) d.tip.remove();
      // 길이 바꾸기 손잡이를 누르기만 하고 떼면 = 탭 → 열기. 짧은 블록(10분 등)은 손잡이가 블록 대부분을 덮어서 전엔 눌러도 아무 일도 없었어요
      if (d.active && d.mode === 'resize' && d.ns == null) { d.blk.dataset.drag = 'false'; if (e.type === 'pointerup') d.open(d.ev.id); return; }
      if (d.active) {
        d.blk.dataset.drag = 'false';
        if (d.ns != null && (d.ns !== d.s0 || d.ne !== d.e0) && d.ps) {
          const room = makeRoom(d.list(), { id: d.ev.id, start: D.fromMin(d.ns), end: D.fromMin(d.ne) });
          if (!room.ok) { render(); toast(`'${room.blocker.title}'을 덮게 돼서 여기에 놓을 수 없어요`); return; }
          const before = snapshot();
          commit(() => { d.ev.start = D.fromMin(d.ns); d.ev.end = D.fromMin(d.ne); room.plan.forEach(([x, a, b]) => { x.start = a; x.end = b; }); D.sortEv(d.list()); });
          toast(`${d.ev.title} · ${d.ev.start} – ${d.ev.end}${room.plan.length ? ` · ${room.plan.map(([x]) => `'${x.title}'`).join(', ')} 줄임` : ''}`, () => restore(before));
        } else if (d.ns != null && (d.ns !== d.s0 || d.ne !== d.e0)) {
          const before = snapshot();
          commit(() => { d.ev.start = D.fromMin(d.ns); d.ev.end = D.fromMin(d.ne); if (!d.ps && (d.mode === 'resize' || d.ev.est === d.e0 - d.s0)) d.ev.est = d.ne - d.ns; D.sortEv(d.list()); });
          const c = clashWith(d.list(), d.ev);
          toast(`${d.ev.title} · ${d.ev.start} – ${d.ev.end}${c ? ` · '${c.title}'과 겹쳐요` : ''}`, () => restore(before), c ? 6000 : 4200);
        } else render();
      } else if (!d.moved && e.type === 'pointerup') d.open(d.ev.id);
    };
    tl.addEventListener('pointerup', end);
    tl.addEventListener('pointercancel', e => { if (drag && drag.active) end(e); else if (drag) { clearTimeout(drag.lp); drag = null; } });
  }

  /* ---------- 프리셋 블록 시트: 이름 · 시간 · 색만 빠르게 ---------- */
  function openBlock(pid, id, prefill = {}) {
    const p = st().presets.find(x => x.id === pid); if (!p) return;
    const b0 = id ? p.blocks.find(x => x.id === id) : null;
    const b = Object.assign({ title: '', start: '09:00', end: '10:00', cat: 'life', pri: 2, fixed: false }, b0 ? D.clone(b0) : prefill);
    openSheet(`${sheetHead(b0 ? '블록 고치기' : '블록 추가', `'${esc(p.name)}' 프리셋`)}
      <form class="form" id="pbf" autocomplete="off">
        <div class="fld"><label for="pb-t">이름</label><input class="inp" id="pb-t" name="title" value="${esc(b.title)}" required placeholder="예: 말씀 읽기" enterkeyhint="done" data-af></div>
        <div class="two"><div class="fld"><label for="pb-s">시작</label><input class="inp num" type="time" id="pb-s" name="start" value="${b.start}" step="300" required></div>
          <div class="fld"><label for="pb-e">종료</label><input class="inp num" type="time" id="pb-e" name="end" value="${b.end === '24:00' ? '23:59' : b.end}" step="300" required></div></div>
        <div class="chips" id="pb-dur">${[30, 60, 90, 120].map(m => `<button type="button" class="chip" data-dur="${m}">${fmtDur(m)}</button>`).join('')}</div>
        <div class="fld"><span class="lbl">색 · 카테고리</span><div class="catpick" role="group" aria-label="카테고리">${D.CATS.map(c => `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${b.cat === c.id}"><i class="dot"></i>${c.label}</button>`).join('')}</div></div>
        <div class="row"><button type="button" class="sw" role="switch" aria-checked="${b.pri === 1}" id="pb-pri" aria-label="중요"></button><span style="font-size:14px">중요</span>
          <button type="button" class="sw" role="switch" aria-checked="${!!b.fixed}" id="pb-fx" aria-label="고정" style="margin-left:var(--space-3)"></button><span style="font-size:14px">고정</span></div>
        <div class="sh-foot">${b0 ? '<button type="button" class="btn btn--danger" id="pb-del">삭제</button>' : ''}<button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary" type="submit">${b0 ? '저장' : '추가'}</button></div>
      </form>`, el => {
      const f = $('#pbf', el);
      let cat = b.cat;
      $$('.catpick button', el).forEach(x => x.addEventListener('click', () => { cat = x.dataset.cat; $$('.catpick button', el).forEach(y => y.setAttribute('aria-pressed', y === x)); }));
      $$('.sw', el).forEach(x => x.addEventListener('click', () => x.setAttribute('aria-checked', x.getAttribute('aria-checked') !== 'true')));
      $$('#pb-dur button', el).forEach(x => x.addEventListener('click', () => { f.end.value = D.fromMin(Math.min(1439, D.toMin(f.start.value) + +x.dataset.dur)); }));
      f.addEventListener('submit', x => {
        x.preventDefault();
        const s0 = D.toMin(f.start.value); let e0 = D.toMin(f.end.value); if (f.end.value === '23:59') e0 = 1440;
        if (e0 <= s0) { f.end.classList.add('is-err'); toast('종료 시간이 시작보다 늦어야 해요'); return; }
        const data = { title: f.title.value.trim() || '제목 없음', start: D.fromMin(s0), end: D.fromMin(e0), cat, pri: $('#pb-pri', el).getAttribute('aria-checked') === 'true' ? 1 : 2, fixed: $('#pb-fx', el).getAttribute('aria-checked') === 'true' };
        const room = makeRoom(p.blocks, Object.assign({ id: id || '_new' }, data));
        if (!room.ok) { f.start.classList.add('is-err'); f.end.classList.add('is-err'); toast(`'${room.blocker.title}'(${room.blocker.start}–${room.blocker.end})을 덮게 돼요. 시간을 바꿔 주세요`); return; }
        closeSheet();
        const before = snapshot();
        commit(s => { const q = s.presets.find(z => z.id === pid); if (!q) return; room.plan.forEach(([x, a, b]) => { const t = q.blocks.find(z => z === x || (x.id && z.id === x.id)); if (t) { t.start = a; t.end = b; } }); const t = b0 && q.blocks.find(z => z.id === id); if (t) Object.assign(t, data); else q.blocks.push(Object.assign({ id: D.uid('b') }, data)); D.sortEv(q.blocks); });
        if (room.plan.length) toast(`겹치지 않게 ${room.plan.map(([x]) => `'${x.title}'`).join(', ')}을 줄였어요`, () => restore(before));
      });
      if (b0) $('#pb-del', el).addEventListener('click', () => { const before = snapshot(); closeSheet(); commit(s => { const q = s.presets.find(z => z.id === pid); q.blocks = q.blocks.filter(z => z.id !== id); }); toast(`'${b0.title}' 블록을 지웠어요`, () => restore(before)); });
    });
  }
  // 프리셋 편집 모드로 들어가기 (설정 · 플래너 어디서든)
  function editPreset(id) {
    const p = st().presets.find(x => x.id === id); if (!p) return;
    if (p.blocks.some(b => !b.id)) quiet(() => p.blocks.forEach(b => { if (!b.id) b.id = D.uid('b'); }));
    ui.presetEdit = id; render.keepScroll = false;
    if (ui.view === 'planner') { render(); scrollTo(0, 0); } else go('planner');
  }
  /* 프리셋 이름 바로 고치기 (v148): 고른 탭을 한 번 더 누르면 탭이 입력칸이 돼요 · 고치는 대로 저장 · Enter/바깥 누르면 끝 · Esc 는 되돌림 */
  function peRename(id) {
    const chip = $(`.pe-pick [data-act="pe-pick"][data-id="${id}"]`), p = st().presets.find(x => x.id === id);
    if (!chip || !p) return;
    const was = p.name, inp = document.createElement('input'), m = document.createElement('span');
    inp.className = 'chip pe-name'; inp.id = 'pe-name'; inp.value = was; inp.maxLength = 30; inp.enterKeyHint = 'done';
    inp.dataset.bind = 'pe-name'; inp.dataset.id = id; inp.setAttribute('aria-label', '프리셋 이름');
    m.className = 'chip pe-name pe-measure'; m.setAttribute('aria-hidden', 'true');
    const fit = () => { m.textContent = inp.value || ' '; inp.style.width = Math.ceil(m.getBoundingClientRect().width) + 2 + 'px'; };
    chip.replaceWith(inp); inp.after(m); fit();
    inp.focus(); inp.select();
    let done = false;
    const end = () => { if (done) return; done = true; m.remove(); render(); };
    inp.addEventListener('input', fit);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); inp.blur(); }
      else if (e.key === 'Escape') { e.stopPropagation(); inp.value = was; quiet(s => { const q = s.presets.find(x => x.id === id); if (q) q.name = was; }); inp.blur(); }
    });
    inp.addEventListener('blur', end);
  }
  /* ---------- 프리셋 일정 비우기 (v126) ----------
     프리셋으로 들어온 뒤 손대지 않은 일정(완료 · 캔슬 · 실적 · 메모 없음)만 지워요. 직접 넣은 일정 · 반복 · 프로젝트 · 내일로 보낸 일정은 그대로. 토스트로 되돌리기. */
  const presetOnly = e => e.src && e.src.t === 'preset' && !e.done && !e.cx && e.act == null && !e.memo && !e.ext;
  function resetPreset(date) {
    const n = D.getDay(date).events.filter(presetOnly).length; if (!n) return;
    const before = snapshot();
    commit(s => { const d = s.days[date]; if (!d) return; d.events = d.events.filter(e => !presetOnly(e)); if (!d.events.some(e => e.src && e.src.t === 'preset')) d.presetId = null; });
    toast(`프리셋 일정 ${n}개를 비웠어요`, () => restore(before));
  }

  /* ---------- 프리셋 적용 · 중복 · 겹침 ----------
     전에는 '바꾸기'가 완료한 일정을 남겨 둔 채 프리셋 블록을 전부 다시 넣어서, 같은 '말씀 읽기'가 두 개씩 생겼어요.
     '기존에 더하기'는 겹침을 따지지 않고 그대로 얹었고요. 이제는 적용 전에 무엇이 들어오고 빠지는지 먼저 보여 줘요. */
  const evKey = e => (e.title || '').trim() + '|' + e.start + '|' + e.end;
  const overlap = (x, y) => D.toMin(x.start) < D.toMin(y.end) && D.toMin(y.start) < D.toMin(x.end);
  // 캔슬 · 조정하고 바꾼 일정: 바뀐 일정(swapOf)이 원래 시간과 겹치면 둘을 한 칸에 '원래 줄긋기 + 아래 바뀐 일정'으로 보여요.
  // 바뀐 일정이 다른 시간이면 원래 칸(줄긋기)과 새 칸이 따로 보여요.
  function swapOrig(evs, e) { return (e && e.swapOf && !e.cx) ? evs.find(o => o.id === e.swapOf && o.cx && overlap(o, e)) || null : null; }
  function shownEvents(evs) { const hide = new Set(evs.map(e => swapOrig(evs, e)).filter(Boolean)); return evs.filter(e => !hide.has(e)); }
  function cxWord(e) { return e.cxk === 'adj' ? '조정' : '캔슬'; }
  const sameThing = (x, y) => (x.title || '').trim() === (y.title || '').trim() && overlap(x, y);
  const KEEP_SRC = ['project', 'recurring', 'carry'];
  // 프리셋 블록끼리 겹치면 맞춰요: 앞 블록을 다음 블록 시작에서 끝내고(15분 이상 남을 때), 아니면 뒤 블록을 앞 블록 끝으로 밀어요.
  // 이름이 같고 겹치는 블록은 하나로. 원본은 건드리지 않고 고친 사본과 고친 곳 수를 돌려줘요.
  function tidyBlocks(blocks) {
    const src = blocks.map(b => Object.assign({}, b)).sort((x, y) => D.toMin(x.start) - D.toMin(y.start) || D.toMin(x.end) - D.toMin(y.end));
    const res = []; let n = 0;
    src.forEach(b => {
      const prev = res[res.length - 1];
      if (prev && sameThing(prev, b)) { n++; if (D.toMin(b.end) > D.toMin(prev.end)) prev.end = b.end; return; }
      if (prev && D.toMin(b.start) < D.toMin(prev.end)) {
        n++;
        if (D.toMin(b.start) - D.toMin(prev.start) >= 15) prev.end = b.start;
        else { const len = D.toMin(b.end) - D.toMin(b.start), s0 = D.toMin(prev.end); if (s0 + 15 > 1440) return; b.start = D.fromMin(s0); b.end = D.fromMin(Math.min(1440, s0 + len)); }
      }
      res.push(b);
    });
    return { blocks: res, n };
  }
  // 이미 찬 시간(occ)을 피해 블록이 들어갈 가장 긴 빈 구간. 15분보다 짧으면 null
  function fitBlock(b, occ) {
    let free = [[D.toMin(b.start), D.toMin(b.end)]];
    occ.forEach(o => {
      const os = D.toMin(o.start), oe = D.toMin(o.end);
      free = free.flatMap(([s, e]) => oe <= s || os >= e ? [[s, e]] : [[s, Math.min(e, os)], [Math.max(s, oe), e]].filter(([x, y]) => y > x));
    });
    const best = free.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0];
    return best && best[1] - best[0] >= 15 ? Object.assign({}, b, { start: D.fromMin(best[0]), end: D.fromMin(best[1]) }) : null;
  }
  // 적용 방법 두 가지
  //  · fill(빈 시간만 채우기): 지금 일정은 하나도 건드리지 않고, 비어 있는 시간에만 프리셋 일정을 넣어요.
  //  · replace(프리셋으로 바꾸기): 그날을 프리셋 모양으로. 이름 · 시간이 같은 일정은 손대지 않고 그대로(완료 · 메모 유지),
  //    완료 · 캔슬 · 반복 · 프로젝트 · 내일로 보낸 일정도 남기고 나머지는 지워요.
  // 어느 쪽이든 남는 일정과 겹치는 프리셋 일정은 빈 시간에 맞추거나 건너뛰어서, 결과에는 겹침이 없어요.
  function planApply(p, day, mode) {
    const tb = tidyBlocks(p.blocks), fill = mode === 'fill';
    const fixed = fill ? day.events.slice() : day.events.filter(e => e.done || e.cx || (e.src && KEEP_SRC.includes(e.src.t)));
    const occ = fixed.filter(e => !e.cx);   // 캔슬 · 조정된 일정 자리는 빈 시간
    const pool = fill ? [] : day.events.filter(e => !fixed.includes(e));
    const reuse = [], add = [], rows = [];
    tb.blocks.forEach(b => {
      if (occ.some(e => sameThing(e, b))) return;   // 이미 있음
      const f = fitBlock(b, occ.concat(reuse, add));
      const ex = pool.find(e => !reuse.includes(e) && evKey(e) === evKey(b));
      const moved = f && (f.start !== b.start || f.end !== b.end);
      if (f && ex && !moved) reuse.push(ex);   // 똑같은 일정은 손대지 않음 (메모 등 유지)
      else if (f) { add.push(f); rows.push({ k: 'add', e: f, note: moved ? `빈 시간에 맞춤 (원래 ${b.start}–${b.end})` : '' }); }
      else { const hit = occ.concat(reuse, add).find(o => overlap(o, b)); rows.push({ k: 'skip', e: b, note: hit ? `겹침: ${hit.title}` : '' }); }
    });
    const keep = fixed.concat(reuse), del = pool.filter(e => !reuse.includes(e));
    del.forEach(e => rows.push({ k: 'del', e, note: '' }));
    rows.sort((x, y) => D.toMin(x.e.start) - D.toMin(y.e.start));
    return { add, del, keep, rows, tidied: tb.n, held: fixed.length };
  }
  // 처음 고를 방법: 지울 일정이 전부 프리셋으로 깔린 것뿐이면(직접 넣은 일정이 없으면) 바꾸기, 아니면 빈 시간만 채우기
  function defaultMode(p, day) {
    const pl = planApply(p, day, 'replace');
    return pl.del.length && pl.del.every(e => e.src && e.src.t === 'preset') ? 'replace' : 'fill';
  }
  function applyPreset(p, date, mode) {
    const d = D.getDay(date), before = snapshot(), pl = planApply(p, d, mode);
    commit(() => {
      d.events = pl.keep.concat(pl.add.map(b => D.eventFrom(b, { t: 'preset', ref: p.id })));
      if (mode !== 'fill' || !d.presetId) d.presetId = p.id;
      D.sortEv(d.events);
    });
    const msg = [pl.add.length ? `${pl.add.length}개 추가` : '', pl.del.length ? `${pl.del.length}개 삭제` : ''].filter(Boolean).join(' · ');
    toast(`'${p.name}' ${msg}했어요`, () => restore(before), 6000);
  }
  const PA_GROUPS = [['add', '추가'], ['del', '삭제'], ['skip', '겹쳐서 건너뜀']];
  function applyRows(pl) {
    return PA_GROUPS.map(([k, label]) => {
      const rs = pl.rows.filter(r => r.k === k);
      return rs.length ? `<h5 class="pa-gh" data-k="${k}">${label} <b class="num">${rs.length}</b></h5><ul class="pa-list">${rs.map(r => `<li data-k="${k}" class="cat" data-cat="${r.e.cat || 'life'}"><span class="num">${r.e.start}–${r.e.end}</span><b>${esc(r.e.title)}</b><em>${r.note ? esc(r.note) : ''}</em></li>`).join('')}</ul>` : '';
    }).join('');
  }
  // 프리셋 적용 시트: 프리셋 고르기 → 방법 고르기(빈 시간만 채우기 / 프리셋으로 바꾸기) → 숫자 요약 → (자세히 보기) → 적용
  function askApply(p0, date) {
    const s = st(), d = D.getDay(date);
    let p = p0 || s.presets.find(x => x.id === d.presetId) || s.presets.find(x => x.id === s.settings.weekdayPreset[D.parseD(date).getDay()]) || s.presets[0];
    if (!p) return;
    let mode = null, open = false;   // mode: 직접 고르기 전엔 프리셋마다 기본값
    openSheet(`${sheetHead('프리셋 적용', dateLabel(date))}
      <div class="chips pe-pick" role="group" aria-label="적용할 프리셋" id="pa-pick">${s.presets.map(x => `<button type="button" class="chip" data-id="${x.id}" aria-pressed="${x.id === p.id}">${esc(x.name)}${x.id === d.presetId ? '<small>지금</small>' : ''}</button>`).join('')}</div>
      <div id="pa-body"></div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button type="button" class="btn btn--primary" id="pa-go">적용</button></div>`, sh => {
      const paint = () => {
        const has = d.events.some(e => !e.cx), m = has ? (mode || defaultMode(p, d)) : 'replace';
        const pl = planApply(p, d, m), n = k => pl.rows.filter(r => r.k === k).length;
        const na = n('add'), nd = n('del'), ns = n('skip'), name = `<b>'${esc(p.name)}'</b>`;
        const lead = !has ? `빈 날에 ${name} 일정을 넣어요.`
          : m === 'fill' ? '지금 일정은 그대로 두고, 비어 있는 시간에만 넣어요.'
          : `완료 · 반복 · 프로젝트 일정${pl.held ? ` ${pl.held}개는` : '은'} 남기고, 나머지를 프리셋 일정으로 바꿔요.`;
        const none = !na && !nd ? (m === 'fill' && ns ? `<p class="pa-none">비어 있는 시간이 없어 넣을 일정이 없어요. 지금 일정을 바꾸려면 <b>프리셋으로 바꾸기</b>를 골라요.</p>` : `<p class="pa-none">이미 ${name} 일정이 다 들어 있어요.</p>`) : '';
        const stat = (k, label, v) => `<div class="pa-stat" data-k="${k}"${v ? '' : ' data-zero'}><span>${label}</span><b class="num">${v}</b></div>`;
        $('#pa-body', sh).innerHTML = `${has ? `<div class="seg fill pa-mode" role="group" aria-label="적용 방법"><button type="button" data-m="fill" aria-pressed="${m === 'fill'}">빈 시간만 채우기</button><button type="button" data-m="replace" aria-pressed="${m === 'replace'}">프리셋으로 바꾸기</button></div>` : ''}
          <p class="muted pa-hint">${lead}</p>
          ${none || `<div class="pa-sum">${stat('add', '추가', na)}${m === 'replace' && has ? stat('del', '삭제', nd) : ''}${ns ? stat('skip', '겹쳐서 건너뜀', ns) : ''}</div>`}
          ${pl.rows.length ? `<details class="more pa-more"${open ? ' open' : ''}><summary>자세히 보기</summary>${applyRows(pl)}</details>` : ''}`;
        const go = $('#pa-go', sh); go.disabled = !na && !nd;
        go.textContent = go.disabled ? '바뀌는 게 없어요' : m === 'replace' && has ? '바꾸기' : `${na}개 추가`;
        go.dataset.m = m;
      };
      paint();
      $('#pa-pick', sh).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; p = s.presets.find(x => x.id === b.dataset.id) || p; $$('#pa-pick .chip', sh).forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
      $('#pa-body', sh).addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; paint(); });
      $('#pa-body', sh).addEventListener('toggle', e => { if (e.target.matches('.pa-more')) open = e.target.open; }, true);
      $('#pa-go', sh).addEventListener('click', e => { const m = e.currentTarget.dataset.m; closeSheet(); applyPreset(p, date, m); });
    });
  }
  // 그날 일정에서 '똑같은 일정'(이름 · 시작 · 끝이 같음) 묶음과, 시간이 겹치는 서로 다른 일정 묶음을 찾아요
  function dayIssues(day) {
    const evs = (day.events || []).filter(e => !e.cx), byKey = {};   // 캔슬 · 조정된 일정은 빈 시간으로 봐요
    evs.forEach(e => (byKey[evKey(e)] = byKey[evKey(e)] || []).push(e));
    const dups = Object.values(byKey).filter(g => g.length > 1);
    const seen = new Set(), uniq = evs.filter(e => { const k = evKey(e); if (seen.has(k)) return false; seen.add(k); return true; });
    const groups = []; let cur = null, end = -1;
    uniq.slice().sort((x, y) => D.toMin(x.start) - D.toMin(y.start)).forEach(e => {
      if (cur && D.toMin(e.start) < end) { cur.push(e); end = Math.max(end, D.toMin(e.end)); }
      else { if (cur && cur.length > 1) groups.push(cur); cur = [e]; end = D.toMin(e.end); }
    });
    if (cur && cur.length > 1) groups.push(cur);
    const ok = day.ovOk || [], sig = g => g.map(evKey).sort().join('~');
    return { dups, overlaps: groups.filter(g => !ok.includes(sig(g))), sig };
  }
  function mergeDups(date) {
    const before = snapshot(); let n = 0;
    commit(() => {
      const d = D.getDay(date);
      dayIssues(d).dups.forEach(g => {
        const keep = g.find(e => e.done) || g[0];
        g.forEach(e => {
          if (e === keep) return;
          if (e.done && !keep.done) { keep.done = true; keep.doneAt = e.doneAt; }
          if (keep.act == null && e.act != null) keep.act = e.act;
          if (e.memo && !(keep.memo || '').includes(e.memo)) keep.memo = [keep.memo, e.memo].filter(Boolean).join('\n');
          if (e.pri < keep.pri) keep.pri = e.pri;
          if (e.fixed) keep.fixed = true;
          n++;
        });
        d.events = d.events.filter(e => e === keep || !g.includes(e));
      });
    });
    toast(`똑같은 일정 ${n}개를 합쳤어요`, () => restore(before), 6000);
  }
  function issueBanner(day, date) {
    const is = dayIssues(day), nd = is.dups.reduce((t, g) => t + g.length - 1, 0), no = is.overlaps.length;
    if (!nd && !no) return '';
    const msg = [nd ? `똑같은 일정 ${nd}개` : '', no ? `시간이 겹친 곳 ${no}곳` : ''].filter(Boolean).join(' · ');
    return `<div class="pl-issue" role="status"><span class="pl-issue-ico" aria-hidden="true">${ICON.layers}</span><p><b>${msg}</b><small>${nd ? '합쳐도 완료 표시와 메모는 남아요' : '겹친 일정을 한눈에 보고 정리해요'}</small></p><button class="btn btn--line btn--sm" data-act="pl-tidy" data-date="${date}">정리하기</button></div>`;
  }
  function openTidy(date) {
    const d = D.getDay(date), is = dayIssues(d);
    if (!is.dups.length && !is.overlaps.length) { closeSheet(); return; }
    const row = e => `<li class="cat" data-cat="${e.cat}" data-done="${e.done}"><span class="num">${e.start}–${e.end}</span><b>${esc(e.title)}</b><em>${e.done ? '완료' : ''}</em>
      <span class="td-acts"><button type="button" class="ibtn" data-td="edit" data-id="${e.id}" aria-label="${esc(e.title)} 고치기">${ICON.edit}</button><button type="button" class="ibtn" data-td="del" data-id="${e.id}" aria-label="${esc(e.title)} 지우기">${ICON.trash}</button></span></li>`;
    openSheet(`${sheetHead('일정 정리', dateLabel(date))}
      ${is.dups.length ? `<section class="td-sec"><h5>똑같은 일정 <b class="num">${is.dups.reduce((t, g) => t + g.length - 1, 0)}</b>개</h5>
        <p class="muted">이름과 시간이 같은 일정이에요. 하나로 합치면 완료 표시 · 실제 소요 · 메모는 남은 하나에 모아 둬요.</p>
        <ul class="pa-list">${is.dups.map(g => `<li class="cat" data-cat="${g[0].cat}"><span class="num">${g[0].start}–${g[0].end}</span><b>${esc(g[0].title)}</b><em>${g.length}개${g.some(e => e.done) ? ' · 완료 있음' : ''}</em></li>`).join('')}</ul>
        <button type="button" class="btn btn--tint btn--sm" data-td="merge">하나로 합치기</button></section>` : ''}
      ${is.overlaps.map((g, i) => `<section class="td-sec" data-g="${i}"><h5>${g[0].start}부터 겹쳐요</h5>
        <ul class="pa-list td-list">${g.map(row).join('')}</ul>
        <div class="row"><button type="button" class="btn btn--line btn--sm" data-td="seq" data-g="${i}">차례로 놓기</button><button type="button" class="btn btn--line btn--sm" data-td="ok" data-g="${i}">이대로 둘게요</button></div></section>`).join('')}
      <div class="sh-foot"><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`, sh => {
      sh.addEventListener('click', e => {
        const b = e.target.closest('[data-td]'); if (!b) return;
        const t = b.dataset.td, g = b.dataset.g != null ? is.overlaps[+b.dataset.g] : null;
        if (t === 'merge') { mergeDups(date); return openTidy(date); }
        if (t === 'edit') return openEvent(date, b.dataset.id);
        if (t === 'del') {
          const before = snapshot(), ev = d.events.find(x => x.id === b.dataset.id); if (!ev) return;
          commit(() => { D.getDay(date).events = D.getDay(date).events.filter(x => x.id !== ev.id); });
          toast(`'${ev.title}'을 지웠어요`, () => restore(before)); return openTidy(date);
        }
        if (t === 'seq') {
          // 겹친 일정을 시작 순서대로 이어 붙여요 (길이는 그대로)
          const before = snapshot();
          commit(() => { let at = D.toMin(g[0].start); g.slice().sort((x, y) => D.toMin(x.start) - D.toMin(y.start) || x.done - y.done).forEach(e => { const len = D.dur(e); e.start = D.fromMin(Math.min(at, 1440 - len)); e.end = D.fromMin(Math.min(1440, at + len)); at += len; }); D.sortEv(D.getDay(date).events); });
          toast('겹친 일정을 차례로 놓았어요', () => restore(before)); return openTidy(date);
        }
        if (t === 'ok') { commit(() => { const dd = D.getDay(date); dd.ovOk = (dd.ovOk || []).concat(is.sig(g)); }); return openTidy(date); }
      });
    });
  }
  // 프리셋 블록 하나(me)가 들어갈 자리를 만들어요: 겹치는 옆 블록은 15분 이상 남는 쪽으로 줄이고, 그럴 수 없으면(통째로 덮음) 막아요
  function makeRoom(list, me) {
    const ms = D.toMin(me.start), mt = D.toMin(me.end), plan = [];
    for (const x of list) {
      if (x === me || (x.id && x.id === me.id) || !overlap(x, me)) continue;
      const xs = D.toMin(x.start), xe = D.toMin(x.end);
      if (xs < ms && ms - xs >= 15) plan.push([x, x.start, me.start]);
      else if (xe > mt && xe - mt >= 15) plan.push([x, me.end, x.end]);
      else return { ok: false, blocker: x };
    }
    return { ok: true, plan };
  }
  // 옮기거나 늘린 뒤 다른 블록과 겹치면 알려 줘요
  const clashWith = (list, ev) => list.find(x => x !== ev && x.id !== ev.id && overlap(x, ev));

  /* ---------- 일정 편집 시트 ---------- */
  function openEvent(date, id, prefill = {}) {
    const day = D.getDay(date);
    const ev = id ? day.events.find(e => e.id === id) : null;
    const e = ev ? D.clone(ev) : Object.assign({ title: '', start: '09:00', end: '10:00', cat: 'work', pri: 2, fixed: false, memo: '', done: false, act: null }, prefill);
    const rec = ev && ev.src && ev.src.t === 'recurring' ? st().recurring.find(r => r.id === ev.src.ref) : null;
    const wd = D.parseD(date).getDay();
    openSheet(`${sheetHead(ev ? '일정 수정' : '일정 추가', dateLabel(date))}
      <form class="form" id="evf" autocomplete="off">
        ${ev ? chgBox(day, ev) : ''}
        <div class="fld"><label for="ev-t">제목</label><input class="inp" id="ev-t" name="title" value="${esc(e.title)}" required placeholder="예: 투자 검토 보고서 작성" data-af></div>
        <div class="two"><div class="fld"><label for="ev-s">시작</label><input class="inp num" type="time" id="ev-s" name="start" value="${e.start}" step="300" required></div>
          <div class="fld"><label for="ev-e">종료</label><input class="inp num" type="time" id="ev-e" name="end" value="${e.end === '24:00' ? '23:59' : e.end}" step="300" required></div></div>
        <div class="chips" id="quick-dur">${[15, 30, 60, 90, 120].map(m => `<button type="button" class="chip" data-dur="${m}">${fmtDur(m)}</button>`).join('')}</div>
        <div class="fld"><span class="lbl">카테고리</span><div class="catpick" role="group" aria-label="카테고리">${D.CATS.map(c => `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${e.cat === c.id}"><i class="dot"></i>${c.label}</button>`).join('')}</div></div>
        <div class="two"><div class="fld"><span class="lbl">우선순위</span><div class="seg" role="group" aria-label="우선순위" id="ev-pri">${[1, 2, 3].map(p => `<button type="button" data-p="${p}" aria-pressed="${e.pri === p}">${D.PRI[p]}</button>`).join('')}</div></div>
          <div class="fld"><span class="lbl">고정 일정</span><div class="row"><button type="button" class="sw" role="switch" aria-checked="${!!e.fixed}" id="ev-fx" aria-label="고정 일정"></button><span class="muted">다시 짜기에서 옮기지 않음</span></div></div></div>
        <div class="two"><div class="fld"><label for="ev-est">예상 소요(분)</label><input class="inp num" type="number" inputmode="numeric" min="0" id="ev-est" name="est" value="${e.est || ''}" placeholder="시간표 길이"></div>
          <div class="fld"><label for="ev-act">실제 소요(분)</label><input class="inp num" type="number" inputmode="numeric" min="0" id="ev-act" name="act" value="${e.act == null ? '' : e.act}" placeholder="완료 시 자동"></div></div>
        <div class="fld"><label for="ev-rep">반복</label>${rec ? `<p class="muted">반복 일정 · ${repLabel(rec)}. <button type="button" class="link" id="rep-stop">이날부터 반복 그만하기</button></p><input type="hidden" name="rep" value="keep">`
          : `<select class="inp" id="ev-rep" name="rep"><option value="none">반복 안 함</option><option value="daily">매일</option><option value="weekdays">평일 (월–금)</option><option value="weekend">주말</option><option value="weekly">매주 ${D.WEEKDAYS[wd]}요일</option></select>`}</div>
        <div class="fld"><label for="ev-m">메모</label><textarea class="inp" id="ev-m" name="memo" rows="3" placeholder="준비물, 링크, 생각">${esc(e.memo)}</textarea></div>
        ${ev ? `<div class="row"><button type="button" class="btn btn--line btn--sm" id="ev-dup">복제</button><button type="button" class="btn btn--line btn--sm" id="ev-tmr">내일로 보내기</button><button type="button" class="btn btn--line btn--sm" id="ev-preset">이 일정으로 타이머</button><button type="button" class="btn btn--danger btn--sm" id="ev-del">삭제</button></div>` : ''}
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary" type="submit">${ev ? '저장' : '추가'}</button></div>
      </form>`, el => {
      const f = $('#evf', el);
      let cat = e.cat, pri = e.pri;
      $$('.catpick button', el).forEach(b => b.addEventListener('click', () => { cat = b.dataset.cat; $$('.catpick button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
      $$('#ev-pri button', el).forEach(b => b.addEventListener('click', () => { pri = +b.dataset.p; $$('#ev-pri button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
      $('#ev-fx', el).addEventListener('click', ev2 => { const b = ev2.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); });
      $$('#quick-dur button', el).forEach(b => b.addEventListener('click', () => { f.end.value = D.fromMin(Math.min(1439, D.toMin(f.start.value) + +b.dataset.dur)); }));
      const rs = $('#rep-stop', el);
      if (rs) rs.addEventListener('click', () => { closeSheet(); stopRecurring(rec, date); });
      f.addEventListener('submit', x => {
        x.preventDefault();
        let s0 = D.toMin(f.start.value), e0 = D.toMin(f.end.value);
        if (f.end.value === '23:59') e0 = 1440;
        if (e0 <= s0) { f.end.classList.add('is-err'); toast('종료 시간이 시작보다 늦어야 해요'); return; }
        const data = { title: f.title.value.trim() || '제목 없는 일정', start: D.fromMin(s0), end: D.fromMin(e0), cat, pri, fixed: $('#ev-fx', el).getAttribute('aria-checked') === 'true',
          est: f.est.value ? +f.est.value : e0 - s0, act: f.act.value === '' ? null : +f.act.value, memo: f.memo.value.trim() };
        const rep = f.rep ? f.rep.value : 'none';
        commit(() => {
          const d = D.getDay(date);
          let target;
          if (ev) { target = d.events.find(z => z.id === ev.id); Object.assign(target, data); }
          else { target = D.eventFrom(data, prefill.src || { t: 'manual' }); target.act = data.act; d.events.push(target); }
          if (rep && rep !== 'none' && rep !== 'keep') {
            const r = { id: D.uid('r'), title: data.title, start: data.start, end: data.end, cat, pri, fixed: data.fixed, rule: { freq: rep, days: rep === 'weekly' ? [wd] : [] }, from: date, until: null };
            st().recurring.push(r);
            target.src = { t: 'recurring', ref: r.id };
            for (const k in st().days) if (k > date && D.ruleHits(r, k) && !st().days[k].events.some(z => z.title === r.title && z.start === r.start)) { st().days[k].events.push(D.eventFrom(r, { t: 'recurring', ref: r.id })); D.sortEv(st().days[k].events); }
          }
          D.sortEv(d.events);
        });
        closeSheet();
        const dd = D.getDay(date), me = ev ? dd.events.find(z => z.id === ev.id) : dd.events.find(z => z.title === data.title && z.start === data.start && z.end === data.end), c = me && clashWith(dd.events, me);
        toast((ev ? '일정을 고쳤어요' : (rep !== 'none' && rep !== 'keep' ? '반복 일정을 만들었어요' : '일정을 추가했어요')) + (c ? ` · '${c.title}'과 시간이 겹쳐요` : ''));
      });
      if (ev) {
        $('#ev-del', el).addEventListener('click', () => { const before = snapshot(); closeSheet(); commit(() => { const d = D.getDay(date); d.events = d.events.filter(z => z.id !== ev.id); }); toast('일정을 지웠어요', () => restore(before)); });
        $('#ev-dup', el).addEventListener('click', () => {
          closeSheet(); commit(() => { const d = D.getDay(date); const src = d.events.find(z => z.id === ev.id); const len = D.dur(src); const c = D.eventFrom(Object.assign({}, src, { start: src.end, end: D.fromMin(Math.min(1440, D.toMin(src.end) + len)) }), { t: 'manual' }); d.events.push(c); D.sortEv(d.events); });
          toast('바로 뒤에 복제했어요');
        });
        $('#ev-tmr', el).addEventListener('click', () => { closeSheet(); carryOver(date, [ev.id]); });
        bindChg(el, date, ev);
        $('#ev-preset', el).addEventListener('click', () => { closeSheet(); startTimer(ev.id); });
      }
    });
  }
  function repLabel(r) { return r.rule.freq === 'daily' ? '매일' : r.rule.freq === 'weekdays' ? '평일' : r.rule.freq === 'weekend' ? '주말' : '매주 ' + (r.rule.days || []).map(d => D.WEEKDAYS[d]).join('·') + '요일'; }
  function stopRecurring(r, date) {
    const before = snapshot();
    commit(s => {
      r.until = D.addDays(date, -1);
      for (const k in s.days) if (k >= date) s.days[k].events = s.days[k].events.filter(e => !(e.src && e.src.t === 'recurring' && e.src.ref === r.id && !e.done));
    });
    toast('이날부터 반복을 멈췄어요', () => restore(before));
  }
  function carryOver(date, ids, to = D.addDays(date, 1)) {
    const before = snapshot();
    commit(s => {
      const d = D.getDay(date);
      const moving = d.events.filter(e => ids.includes(e.id));
      d.events = d.events.filter(e => !ids.includes(e.id));
      if (s.days[to]) { moving.forEach(e => { s.days[to].events.push(Object.assign(D.eventFrom(e, { t: 'carry', ref: date }))); }); D.sortEv(s.days[to].events); }
      else { s.carry = (s.carry || []).concat(moving.map(e => ({ to, from: date, ev: { title: e.title, start: e.start, end: e.end, cat: e.cat, pri: e.pri, fixed: false, memo: e.memo } }))); }
    });
    toast(`${ids.length}개를 ${to === D.today() ? '오늘로' : '내일로'} 보냈어요`, () => restore(before));
  }

  /* ---------- 캔슬됨 · 일정 조정 ----------
     원래 일정은 지우지 않고 줄긋기로 남겨 '그날 이런 변동이 있었다'를 보이되, 실행률 · 리포트 · 빈 시간 찾기에선 빼요.
     두 버튼 모두 아래에 '바뀐 일정' 칸을 열어요. 적으면 새 일정을 만들고(swapOf = 원래 일정) 화면엔 원래 줄긋기 + 아래 바뀐 일정.
     캔슬됨은 비워 두면 캔슬만, 일정 조정은 제목 · 시간을 고쳐서(기본값은 원래 그대로) 바꿔요. */
  const ICO16 = k => ICON[k].replace('ico24', 'ico24 s16');
  function chgBox(day, ev) {
    const orig = day.events.find(o => o.id === ev.swapOf && o.cx);
    if (orig) return `<div class="ev-chg"><div class="ev-chg-h"><p><b><s>${esc(orig.title)}</s></b><span>${cxWord(orig)}하고 바꾼 일정 · 원래 ${orig.start}–${orig.end}</span></p><button type="button" class="btn btn--line btn--sm" id="ev-unswap">${ICO16('reset')}원래대로</button></div></div>`;
    if (ev.done) return '';
    const swapped = day.events.some(x => x.swapOf === ev.id);
    const form = `<div class="ev-swapf" hidden><label class="lbl" for="ev-new">바뀐 일정</label><input class="inp" id="ev-new" placeholder="대신 할 일 · 비워 두면 캔슬만" enterkeyhint="done" autocomplete="off">
      <div class="ev-swapt"><input class="inp num" type="time" id="ev-ns" value="${ev.start}" step="300" aria-label="바뀐 일정 시작"><span aria-hidden="true">–</span><input class="inp num" type="time" id="ev-ne" value="${ev.end === '24:00' ? '23:59' : ev.end}" step="300" aria-label="바뀐 일정 종료"><button type="button" class="btn btn--primary btn--sm" id="ev-swapgo">적용</button></div></div>`;
    if (ev.cx) return `<div class="ev-chg" data-st="cx"><div class="ev-chg-h"><p><b><s>${esc(ev.title)}</s></b><span>${cxWord(ev)}됨 · 실행률 · 리포트에서 빠져 있어요</span></p><div class="row">${swapped ? '' : `<button type="button" class="btn btn--line btn--sm" id="ev-addnew">${ICO16('plus')}바뀐 일정</button>`}<button type="button" class="btn btn--line btn--sm" id="ev-uncx">${ICO16('reset')}되돌리기</button></div></div>${swapped ? '' : form}</div>`;
    return `<div class="ev-chg"><span class="lbl">일정이 바뀌었나요?</span><div class="row"><button type="button" class="btn btn--line btn--sm" id="ev-cx" aria-pressed="false">${ICO16('close')}캔슬됨</button><button type="button" class="btn btn--line btn--sm" id="ev-adj" aria-pressed="false">${ICO16('edit')}일정 조정</button></div>${form}</div>`;
  }
  function bindChg(el, date, ev) {
    const box = $('.ev-chg', el); if (!box) return;
    const on = (id, fn) => { const b = $('#' + id, el); if (b) b.addEventListener('click', fn); };
    const sf = $('.ev-swapf', el), inp = $('#ev-new', el);
    let kind = ev.cxk || 'cx';
    const openForm = (k, btn) => {
      kind = k; sf.hidden = false; box.dataset.open = 'true';
      $$('#ev-cx, #ev-adj', el).forEach(b => b.setAttribute('aria-pressed', b === btn));
      if (btn && btn.id === 'ev-addnew') btn.hidden = true;
      inp.placeholder = k === 'adj' ? '바뀐 내용 · 비워 두면 제목 그대로' : '대신 할 일 · 비워 두면 캔슬만';
      if (k === 'adj' && !inp.value) inp.value = ev.title;
      if (k === 'cx' && inp.value === ev.title) inp.value = '';
      inp.focus(); if (k === 'adj') inp.select();
    };
    const go = () => {
      const t = inp.value.trim(), ns = $('#ev-ns', el).value, ne0 = $('#ev-ne', el).value;
      const s0 = D.toMin(ns), e0 = ne0 === '23:59' ? 1440 : D.toMin(ne0);
      if (e0 <= s0) { $('#ev-ne', el).classList.add('is-err'); toast('종료 시간이 시작보다 늦어야 해요'); return; }
      const moved = ns !== ev.start || D.fromMin(e0) !== ev.end;
      const title = t || (kind === 'adj' || moved ? ev.title : '');
      if (kind === 'adj' && title === ev.title && !moved) { inp.focus(); toast('바뀐 내용이나 시간을 적어 주세요'); return; }
      closeSheet(); cancelSwap(date, ev.id, kind, title, D.fromMin(s0), D.fromMin(e0));
    };
    on('ev-cx', e => openForm('cx', e.currentTarget));
    on('ev-adj', e => openForm('adj', e.currentTarget));
    on('ev-addnew', e => openForm(kind, e.currentTarget));
    on('ev-swapgo', go);
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } });
    on('ev-uncx', () => { closeSheet(); setCancel(date, ev.id, false); });
    on('ev-unswap', () => { closeSheet(); unswap(date, ev.id); });
  }
  function cancelSwap(date, id, kind, title, start, end) {
    const d = D.getDay(date), e = d.events.find(x => x.id === id);
    if (!e) return;
    const before = snapshot();
    commit(() => {
      if (!e.cx) { e.cx = true; e.cxk = kind; e.cxAt = Date.now(); e.done = false; e.doneAt = null; e.act = null; }
      if (title) { const n = D.eventFrom({ title, start: start || e.start, end: end || e.end, cat: e.cat, pri: e.pri, fixed: e.fixed, memo: '' }, { t: 'manual' }); n.swapOf = e.id; d.events.push(n); }
      D.sortEv(d.events);
    });
    const w = cxWord(e);
    toast(title ? `${w} · '${title}'(으)로 바꿨어요` : `'${e.title}' ${w}됨`, () => restore(before));
  }
  function unswap(date, id) {
    const d = D.getDay(date), n = d.events.find(x => x.id === id), o = n && d.events.find(x => x.id === n.swapOf);
    if (!n) return;
    const before = snapshot();
    commit(() => { d.events = d.events.filter(x => x !== n); if (o) { delete o.cx; delete o.cxk; delete o.cxAt; } });
    toast(o ? `'${o.title}'(으)로 되돌렸어요` : '바뀐 일정을 지웠어요', () => restore(before));
  }
  function setCancel(date, id) {
    const d = D.getDay(date), e = d.events.find(x => x.id === id);
    if (!e) return;
    const before = snapshot(), w = cxWord(e);
    commit(() => { delete e.cx; delete e.cxk; delete e.cxAt; });
    toast(`${w}을 되돌렸어요`, () => restore(before));
  }
  function toggleEvent(date, id, btn) {
    const d = D.getDay(date), e = d.events.find(x => x.id === id);
    if (!e) return;
    e.done = !e.done;
    e.doneAt = e.done ? Date.now() : null;
    if (e.done && e.act == null) e.act = D.dur(e);
    if (!e.done) e.act = null;
    if (e.src && e.src.t === 'goal') { const g = d.goals.find(x => x.id === e.src.ref); if (g) g.done = e.done; }   // 핵심 목표 일정 → 목표도 같이 완료 (v102)
    d.goals.forEach(g => { if (g.ev === e.id) g.done = e.done; });   // 기존 일정에 넣은 목표도 같이 (v110)
    if (e.src && e.src.t === 'project') { const p = st().projects.find(p => p.id === e.src.ref); const t = p && p.tasks.find(t => t.id === e.src.task); if (t) { t.done = e.done; t.doneAt = e.done ? date : null; } }
    S.save();
    if (e.done) { pop(btn); setTimeout(render, 380); const all = d.events.every(x => x.done || x.cx); toast(all ? '오늘 계획한 일을 모두 마쳤어요' : cheer()); }
    else render();
  }

  /* ---------- 날짜 바 · 달력 (홈 · 플래너 · 회고 · 묵상 공통) ----------
     큰 '12월' + 달력 아이콘 → 한 달 달력에서 날짜 고르기. 기록 있는 날은 점, 오늘은 강조 글자, 고른 날은 채움 */
  const hasJournal = d => !!(d && d.journal && Object.keys(d.journal).some(k => k !== 'savedAt' && k !== 'via' && String(d.journal[k] || '').trim()));
  const CAL = {
    planner: { get: () => ui.date, set: k => { ui.date = k; }, has: k => { const d = st().days[k]; return !!(d && d.events && d.events.length); }, mark: '일정이 있는 날', max: () => null },
    home: { get: () => homeDate(), set: k => { ui.homeDate = k === D.today() ? null : k; ui.memoAll = false; }, has: k => { const d = st().days[k]; return !!(d && ((d.events && d.events.length) || (d.goals && d.goals.some(g => g.text)) || (d.notes && d.notes.length) || d.mood || hasJournal(d))); }, mark: '기록이 있는 날', max: () => null },
    journal: { get: () => ui.journalDate, set: k => { ui.journalDate = k; }, has: k => hasJournal(st().days[k]), mark: '회고를 쓴 날', max: () => D.today() },
    devo: { get: () => ui.devoDate, set: k => { ui.devoDate = k; ui.devoAll = false; }, has: k => st().faith.devotions.some(d => d.date === k), mark: '묵상을 쓴 날', max: () => D.today() },
    // 신앙 › 기도 (v269): 오늘 화면 기도 타이머 기록(day.pray)이 쌓인 날
    pray: { get: () => ui.prayDate || D.today(), set: k => { ui.prayDate = k; ui.prayAll = false; }, has: k => { const d = st().days[k]; return !!(d && d.pray && d.pray.length); }, mark: '기도한 날', max: () => D.today() }
  };
  const ymOf = k => k.slice(0, 7);
  const awayLabel = k => { const n = Math.round((D.parseD(k) - D.parseD(D.today())) / 864e5); return n === -1 ? '어제' : n === 1 ? '내일' : n < 0 ? `${-n}일 전` : `${n}일 뒤`; };
  const shiftYM = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + D.pad(d.getMonth() + 1); };
  const dayBtn = (kind, k, cls, extra) => {
    const c = CAL[kind], mx = c.max(), has = c.has(k), d = D.parseD(k);
    // 달력에 두 번째 표시(예: 식단 탭의 운동한 날)가 있으면 점 옆에 작은 막대로
    const ex = cls === 'cal-d' && c.ex ? !!c.ex(k) : null;
    // 달력 칸 숫자 (v303 · 할 일): 점 자리에 '끝낸 수/그날 할 일' 작은 숫자. c.cnt(k) → { d, n } 또는 null
    const ct = cls === 'cal-d' && c.cnt ? c.cnt(k) : null;
    const mk = ct ? `<span class="cal-ct num" data-all="${ct.d === ct.n}" data-zero="${!ct.d}"><em>${ct.d}</em>/${ct.n}</span>` : cls === 'cal-d' && c.cnt ? '<span class="cal-ct" aria-hidden="true"></span>' : ex == null ? '<i></i>' : `<span class="cal-mk"><i></i><u data-on="${ex}"></u></span>`;
    return `<button class="${cls}" data-act="${cls === 'cal-d' ? 'cal-pick' : 'db-pick'}" data-cal="${kind}" data-d="${k}" aria-pressed="${k === c.get()}" data-today="${k === D.today()}" data-has="${has}" ${extra || ''} ${mx && k > mx ? 'disabled' : ''} aria-label="${dateLabel(k)}${ct ? ` · ${ct.n}개 중 ${ct.d}개 끝냄` : has ? ' · 기록 있음' : ''}${ex ? ` · ${c.exMark || '표시'}` : ''}">${cls === 'cal-d' ? '' : `<span>${D.WEEKDAYS[d.getDay()]}</span>`}<b class="num">${d.getDate()}</b>${mk}</button>`;
  };
  function dateBar(kind) {
    const c = CAL[kind], date = c.get(), mx = c.max(), ws = D.weekStart(date), d = D.parseD(date);
    const week = [...Array(7)].map((_, i) => D.addDays(ws, i));
    return `<section class="datebar" aria-label="날짜 고르기">
      <div class="db-top">
        <button class="db-month" data-act="cal-open" data-cal="${kind}" aria-label="달력 열기 · ${d.getFullYear()}년 ${d.getMonth() + 1}월"><span><b class="num">${d.getMonth() + 1}월</b><small class="num">${d.getFullYear()}</small></span></button>
        <div class="db-tools">${kind === 'home' && window.A && A.talkBtn ? A.talkBtn() : ''}${kind === 'home' ? `<button class="ibtn db-rep" data-act="go-reports" aria-label="리포트 모음 열기" title="리포트 모음">${ICON.reports.replace('<svg', '<svg class="ico24"')}</button>` : ''}${date !== D.today() ? `<button class="btn btn--line btn--sm" data-act="db-today" data-cal="${kind}">오늘</button>` : ''}${c.tools ? c.tools() : ''}<button class="ibtn" data-act="cal-open" data-cal="${kind}" aria-label="달력에서 날짜 고르기">${ICON.cal}</button><button class="ibtn" data-act="db-week" data-cal="${kind}" data-n="-1" aria-label="전날">${ICON.left}</button><button class="ibtn" data-act="db-week" data-cal="${kind}" data-n="1" ${mx && D.addDays(date, 1) > mx ? 'disabled' : ''} aria-label="다음 날">${ICON.right}</button></div>
      </div>
      <div class="week">${week.map(k => dayBtn(kind, k, 'wk-d')).join('')}</div>
    </section>`;
  }
  function calBody(kind, ym) {
    const c = CAL[kind], mx = c.max(), y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const last = ym + '-' + D.pad(new Date(y, m, 0).getDate()), end = D.addDays(D.weekStart(last), 6);
    const cells = []; let n = 0, nx = 0;
    for (let k = D.weekStart(ym + '-01'); k <= end; k = D.addDays(k, 1)) {
      if (ymOf(k) !== ym) { cells.push('<span class="cal-x" aria-hidden="true"></span>'); continue; }
      if (c.has(k)) n++;
      if (c.ex && c.ex(k)) nx++;
      cells.push(dayBtn(kind, k, 'cal-d'));
    }
    const atMax = mx && ym >= ymOf(mx), onToday = c.get() === D.today() && ym === ymOf(D.today());
    return `<div class="cal-head"><h4 class="cal-title"><b class="num">${m}월</b><span class="num">${y}</span></h4>
        <div class="row"><button class="ibtn" data-act="cal-month" data-n="-1" aria-label="이전 달">${ICON.left}</button><button class="ibtn" data-act="cal-month" data-n="1" ${atMax ? 'disabled' : ''} aria-label="다음 달">${ICON.right}</button></div></div>
      <div class="cal-wd" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map(w => `<span>${D.WEEKDAYS[w]}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
      <div class="cal-foot"><div class="cal-legs">${c.leg ? c.leg(ym, m) : `<p><i class="cal-dot" aria-hidden="true"></i><span>${m}월 ${c.mark} <b class="num">${n}</b>일</span></p>`}${c.ex ? `<p><u class="cal-exm" aria-hidden="true"></u><span>${m}월 ${c.exMark} <b class="num">${nx}</b>일</span></p>` : ''}</div>${onToday ? '' : '<button class="btn btn--line btn--sm" data-act="cal-today">오늘로</button>'}</div>`;
  }
  const paintCal = () => { const b = $('#cal-body'); if (b) b.innerHTML = calBody(ui.calKind, ui.calMonth); };
  function calGo(n) {
    const mx = CAL[ui.calKind].max(), next = shiftYM(ui.calMonth, n);
    if (mx && next > ymOf(mx)) return;
    ui.calMonth = next; paintCal();
  }
  function openCal(kind) {
    ui.calKind = kind; ui.calMonth = ymOf(CAL[kind].get());
    openSheet(`<div id="cal-body" class="calsheet">${calBody(kind, ui.calMonth)}</div>`, el => {
      let x0 = null, y0 = null;   // 달력 위에서 옆으로 밀면 이전 · 다음 달
      el.addEventListener('touchstart', e => { if (e.target.closest('#cal-body')) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
      el.addEventListener('touchend', e => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) calGo(dx < 0 ? 1 : -1);
      }, { passive: true });
    });
  }

  /* ---------- Planner ---------- */
  function presetEditView(p) {
    const s = st();
    p.blocks.forEach(b => { if (!b.id) b.id = D.uid('b'); });   // 목록 편집으로 저장된 블록도 끌 수 있게
    const tot = p.blocks.reduce((t, b) => t + D.toMin(b.end) - D.toMin(b.start), 0), cats = {};
    p.blocks.forEach(b => cats[b.cat] = (cats[b.cat] || 0) + D.toMin(b.end) - D.toMin(b.start));
    const used = [1, 2, 3, 4, 5, 6, 0].filter(w => s.settings.weekdayPreset[w] === p.id).map(w => D.WEEKDAYS[w]);
    return `<div class="page">
      <div class="phead"><div><h1>Planner</h1><p>프리셋 편집 · 바꾸는 대로 바로 저장돼요</p></div>
        <button class="btn btn--primary btn--sm" data-act="pe-done">완료</button></div>
      <div class="cols">
        <section class="sec" aria-label="프리셋 시간표">
          <div class="chips pe-pick" role="group" aria-label="편집할 프리셋">${s.presets.map(x => x.id === p.id
            ? `<button class="chip pe-cur" data-act="pe-pick" data-id="${x.id}" aria-pressed="true" aria-label="${esc(x.name)} · 이름 고치기">${esc(x.name)}${ICON.edit.replace('ico24', 'ico24 pe-ed')}</button>`
            : `<button class="chip" data-act="pe-pick" data-id="${x.id}" aria-pressed="false">${esc(x.name)}</button>`).join('')}<button class="chip" data-act="pe-new">${ICON.plus.replace('ico24', 'ico24" style="width:16px;height:16px')}새 프리셋</button></div>
          ${(n => n ? `<div class="pl-issue" role="status"><span class="pl-issue-ico" aria-hidden="true">${ICON.layers}</span><p><b>겹친 블록 ${n}곳</b><small>앞 블록을 다음 블록 시작에서 끝내 맞춰요</small></p><button class="btn btn--line btn--sm" data-act="pe-tidy" data-id="${p.id}">맞추기</button></div>` : '')(tidyBlocks(p.blocks).n)}
          <div class="kcard tight">${timelineHTML({ events: p.blocks }, 'ps:' + p.id)}</div>
          <p class="muted">위 이름 탭을 한 번 더 누르면 이름을 고쳐요. 빈 칸을 누르면 블록이 생기고, 블록을 누르면 이름 · 시간 · 색을 고쳐요. 길게 눌러 옮기고(PC는 끌기) 아래 끝을 끌면 길이가 바뀌어요.</p>
        </section>
        <aside class="aside stack">
          <div class="kcard stack-sm"><span class="lbl">이 프리셋</span>
            <p class="num" style="font-size:15px;font-weight:600">${p.blocks.length}개 · ${fmtH(tot)}시간${p.blocks.length ? ` · ${p.blocks[0].start}–${p.blocks[p.blocks.length - 1].end}` : ''}</p>
            ${tot ? `<div class="pe-bar">${Object.entries(cats).sort((x, y) => y[1] - x[1]).map(([c, v]) => `<i class="cat" data-cat="${c}" style="flex:${v}"></i>`).join('')}</div>` : ''}
            <p class="muted">${used.length ? used.join(' · ') + '요일 기본 프리셋이에요.' : '요일 기본 프리셋은 설정에서 고를 수 있어요.'}</p>
            <button class="btn btn--tint btn--sm" data-act="pe-apply" data-id="${p.id}" ${p.blocks.length ? '' : 'disabled'}>${dateLabel(ui.date)}에 적용</button></div>
          <div class="kcard soft stack-sm"><span class="lbl">더 하기</span>
            <div class="row"><button class="btn btn--line btn--sm" data-act="preset-list" data-id="${p.id}">목록으로 편집</button><button class="btn btn--line btn--sm" data-act="pe-dup" data-id="${p.id}">복제</button><button class="btn btn--danger btn--sm" data-act="pe-del" data-id="${p.id}">삭제</button></div></div>
        </aside>
      </div></div>`;
  }
  views.planner = function () {
    if (ui.presetEdit) { const pe = st().presets.find(x => x.id === ui.presetEdit); if (pe) return presetEditView(pe); ui.presetEdit = null; }
    const s = st(), date = ui.date, day = D.getDay(date), ws = D.weekStart(date), T = D.today();
    const stt = D.dayStats(day);
    const week = [...Array(7)].map((_, i) => D.addDays(ws, i));
    const preset = s.presets.find(p => p.id === day.presetId);
    return `<div class="page">
      <div class="phead"><div class="phead-t"><h1>Planner</h1><span class="phead-date">${shortDateLabel(date)}</span></div>
        <button class="btn btn--primary btn--sm" data-act="ev-new" data-date="${date}">일정 추가</button></div>
      ${dateBar('planner')}
      <div class="toolbar">
        <button class="inp grow pl-apply" data-act="pl-apply" aria-label="프리셋 적용${preset ? ' · 지금 ' + esc(preset.name) : ''}"><span class="lbl">프리셋</span><b>${preset ? esc(preset.name) : '적용하기'}</b>${ICON.down}</button>
        <div class="pl-ic">        <button class="ibtn pl-pe" data-act="preset-edit" data-id="${(preset || s.presets[0] || {}).id || ''}" aria-label="프리셋 편집" title="프리셋 편집">${ICON.tpl}</button>
        ${day.events.some(presetOnly) ? `<button class="ibtn pl-pe" data-act="pl-reset" data-date="${date}" aria-label="프리셋 일정 비우기" title="프리셋 일정 비우기">${ICON.reset}</button>` : ''}</div>
        <div class="seg" role="group" aria-label="보기"><button aria-pressed="${ui.plannerMode === 'timeline'}" data-act="pl-mode" data-m="timeline">타임라인</button><button aria-pressed="${ui.plannerMode === 'list'}" data-act="pl-mode" data-m="list">목록</button></div>
      </div>
      <div class="cols">
        <section class="sec" aria-label="시간표">
          ${issueBanner(day, date)}
          ${day.events.length ? (ui.plannerMode === 'timeline'
            ? `<div class="kcard tight">${timelineHTML(day, date)}</div><p class="muted">빈 칸을 누르면 그 시간에 일정이 생기고, 블록을 길게 누르면 옮길 수 있어요(PC는 끌기). 아래 끝을 끌면 길이가 바뀌어요. 끌기 단위 ${s.settings.snap}분.</p>`
            : `<div class="sched">${shownEvents(day.events).map((e, i, a) => listRow(e, date, i, a.length)).join('')}</div>`)
            : emptyBox('이날은 아직 비어 있어요', '프리셋을 적용하면 30분 단위 시간표가 바로 채워져요.', 'ev-new', '일정 추가', `data-date="${date}"`)}
        </section>
        <aside class="aside stack">
          <div class="kcard"><div class="stack-sm"><span class="lbl">이날 요약</span>
            <div class="sum"><span class="big num" style="border:0;padding:0">${stt.rate == null ? '–' : stt.rate}<u>%</u></span><span>일정<b>${stt.count}</b></span><span>계획<b>${fmtH(stt.planned)}h</b></span></div>
            <div class="hbars" style="margin-top:8px">${catBars(stt.cat, stt.planned)}</div></div></div>
          <div class="kcard soft stack-sm"><span class="lbl">이 시간표를 프리셋으로</span>
            <div class="row">${preset ? `<button class="btn btn--line btn--sm" data-act="preset-overwrite" data-date="${date}" data-id="${preset.id}">'${esc(preset.name)}'에 덮어쓰기</button>` : ''}<button class="btn btn--line btn--sm" data-act="preset-from-day" data-date="${date}">새 프리셋으로 저장</button></div></div>
          ${date >= T ? '' : `<div class="kcard soft stack-sm"><span class="lbl">지난 날</span><p class="muted">지난 날의 완료 체크와 실제 소요 시간도 고칠 수 있어요. 리포트에 바로 반영돼요.</p></div>`}
        </aside>
      </div></div>`;
  };
  function listRow(e, date, i, n) {
    return evRow(e, date, D.nowMin(), `<span class="side-acts"><button class="ibtn" data-act="ev-move" data-id="${e.id}" data-date="${date}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="앞 일정과 바꾸기">${ICON.up}</button><button class="ibtn" data-act="ev-move" data-id="${e.id}" data-date="${date}" data-dir="1" ${i === n - 1 ? 'disabled' : ''} aria-label="뒤 일정과 바꾸기">${ICON.down}</button></span>`);
  }
  function catBars(cat, total) {
    const rows = D.CATS.filter(c => cat[c.id]).map(c => ({ c, v: cat[c.id] })).sort((a, b) => b.v.planned - a.v.planned);
    if (!rows.length) return '<p class="muted">일정이 없어요</p>';
    const max = Math.max(...rows.map(r => r.v.planned));
    return rows.map(({ c, v }) => `<div class="hbar cat" data-cat="${c.id}"><span><i class="dot"></i>${c.label}</span><div class="tr"><i class="p" style="width:${v.planned / max * 100}%"></i><i class="a" style="width:${v.actual / max * 100}%"></i></div><b>${fmtH(v.actual)}/${fmtH(v.planned)}h</b></div>`).join('');
  }
  function swapEvents(date, id, dir) {
    const d = D.getDay(date); D.sortEv(d.events);
    const i = d.events.findIndex(e => e.id === id), j = i + dir;
    if (j < 0 || j >= d.events.length) return;
    const [x, y] = dir < 0 ? [d.events[j], d.events[i]] : [d.events[i], d.events[j]]; // x 가 앞
    const xs = D.toMin(x.start), xl = D.dur(x), yl = D.dur(y), gap = D.toMin(y.start) - D.toMin(x.end);
    y.start = D.fromMin(xs); y.end = D.fromMin(xs + yl);
    x.start = D.fromMin(xs + yl + Math.max(0, gap)); x.end = D.fromMin(D.toMin(x.start) + xl);
    D.sortEv(d.events);
  }

  /* ---------- Day Reset (규칙 기반 재설계) ---------- */
  function computeReset(date) {
    const s = st(), d = D.getDay(date);
    const nm = date === D.today() ? D.nowMin() : D.toMin(s.settings.dayStart);
    const t0 = Math.max(D.toMin(s.settings.dayStart), Math.ceil(nm / 5) * 5), dayEnd = D.toMin(s.settings.dayEnd);
    const cond = d.condition || 3;
    const todo = d.events.filter(e => !e.done && !e.cx);
    const fixed = todo.filter(e => e.fixed && D.toMin(e.end) > t0).map(e => ({ e, s: Math.max(t0, D.toMin(e.start)), t: D.toMin(e.end) }));
    const flex = todo.filter(e => !(e.fixed && D.toMin(e.end) > t0)).filter(e => !(e.fixed && D.toMin(e.end) <= t0));
    const missedFixed = todo.filter(e => e.fixed && D.toMin(e.end) <= t0);
    // 우선순위 높은 순, 같은 우선순위는 원래 순서
    flex.sort((a, b) => a.pri - b.pri || D.toMin(a.start) - D.toMin(b.start));
    const pool = flex.map(e => {
      let len = D.dur(e);
      if (D.toMin(e.start) < t0 && D.toMin(e.end) > t0) len = D.toMin(e.end) - t0 > 15 ? len : len; // 진행 중이던 일은 원래 길이 유지
      if (cond <= 2 && e.pri === 3) return { e, len, drop: true };
      return { e, len: cond <= 2 ? Math.max(15, Math.round(len * 0.8 / 5) * 5) : len };
    });
    const busy = fixed.slice().sort((a, b) => a.s - b.s);
    const placed = [], over = [];
    const buffer = cond <= 3 ? 10 : 0;
    const extras = [];
    if (cond <= 2) extras.push({ title: '회복 휴식', len: 20, cat: 'rest' });
    let cursor = t0;
    const free = () => { // 남은 빈 구간 목록
      const gaps = []; let c = t0;
      busy.concat(placed.map(p => ({ s: p.s, t: p.t }))).sort((a, b) => a.s - b.s).forEach(b => { if (b.s > c) gaps.push([c, b.s]); c = Math.max(c, b.t); });
      if (c < dayEnd) gaps.push([c, dayEnd]);
      return gaps;
    };
    const fit = len => { for (const [a, b] of free()) { const st0 = a === t0 ? a : a + (placed.length ? buffer : 0); if (b - st0 >= len) return st0; } return null; };
    extras.forEach(x => { const at = fit(x.len); if (at != null) placed.push({ extra: x, s: at, t: at + x.len }); });
    pool.forEach(p => {
      if (p.drop) { over.push({ e: p.e, why: '컨디션을 고려해 미룸' }); return; }
      const at = fit(p.len);
      if (at == null) over.push({ e: p.e, why: '남은 시간이 부족함' });
      else placed.push({ e: p.e, s: at, t: at + p.len });
    });
    missedFixed.forEach(e => over.push({ e, why: '이미 지난 고정 일정' }));
    cursor = dayEnd;
    return { t0, cond, plan: placed.concat(fixed.map(f => ({ e: f.e, s: D.toMin(f.e.start), t: f.t, keep: true }))).sort((a, b) => a.s - b.s), over, free: free().reduce((a, [x, y]) => a + (y - x), 0), avail: Math.max(0, dayEnd - t0) };
  }
  function openReset(date = D.today()) {
    const r = computeReset(date);
    const condLabel = ['', '많이 지침', '조금 피곤', '보통', '좋음', '아주 좋음'][r.cond];
    const choice = {};
    r.over.forEach(o => choice[o.e.id] = 'carry');
    const overRow = o => `<div class="ev cat" data-cat="${o.e.cat}" style="grid-template-columns:minmax(0,1fr) auto"><div class="bd" style="cursor:default"><b>${esc(o.e.title)}</b><span>${fmtDur(D.dur(o.e))} · ${o.why}</span></div>
      <div class="seg" role="group" aria-label="${esc(o.e.title)} 처리"><button type="button" data-oid="${o.e.id}" data-c="carry" aria-pressed="true">내일로</button><button type="button" data-oid="${o.e.id}" data-c="drop" aria-pressed="false">삭제</button><button type="button" data-oid="${o.e.id}" data-c="keep" aria-pressed="false">그대로</button></div></div>`;
    openSheet(`${sheetHead('남은 하루 다시 짜기', '규칙 기반 제안 · 반영 전에 확인해요')}
      <div class="stack">
        <div class="kpis"><div class="kpi"><span>지금부터</span><b class="num">${D.fromMin(r.t0)}</b></div><div class="kpi"><span>남은 가용 시간</span><b class="num">${fmtH(r.avail)}<small>시간</small></b></div><div class="kpi"><span>컨디션</span><b>${condLabel}</b><em>Today에서 바꿀 수 있어요</em></div></div>
        <p class="note">고정 일정은 그대로 두고, 남은 일과 놓친 일을 중요한 순서로 빈 시간에 다시 놓았어요.${r.cond <= 3 ? ' 일정 사이에 10분 여유를 넣었어요.' : ''}${r.cond <= 2 ? ' 컨디션이 낮아 회복 휴식을 먼저 넣고, 낮은 우선순위 일은 미뤘어요.' : ''}</p>
        <section class="sec"><header><h2 style="font-size:16px">새 시간표</h2><span class="meta">${r.plan.length}개</span></header>
          ${r.plan.length ? `<div class="diff">${r.plan.map(p => p.extra ? `<div class="ev cat" data-cat="rest"><span class="tm">${D.fromMin(p.s)}<small>${D.fromMin(p.t)}</small></span><div class="bd" style="cursor:default"><b>${esc(p.extra.title)}</b><span>새로 넣음</span></div><span></span></div>`
            : `<div class="ev cat" data-cat="${p.e.cat}"><span class="tm">${D.fromMin(p.s)}<small>${D.fromMin(p.t)}</small></span><div class="bd" style="cursor:default"><b>${esc(p.e.title)}${p.keep ? '<span class="badge">고정</span>' : ''}</b><span>${p.keep || p.e.start === D.fromMin(p.s) ? '그대로' : `<span class="old">${p.e.start}</span> 에서 옮김`}</span></div><span></span></div>`).join('')}</div>` : '<p class="muted">남은 시간에 놓을 일이 없어요.</p>'}
        </section>
        ${r.over.length ? `<section class="sec"><header><h2 style="font-size:16px">오늘 넣지 못한 일</h2><span class="meta">${r.over.length}개</span></header><div class="diff" id="over">${r.over.map(overRow).join('')}</div></section>` : ''}
        <p class="muted">계획이 틀어져도 괜찮아요. 지금부터 다시 시작하면 돼요.</p>
      </div>
      <div class="sh-foot"><button class="btn btn--line" data-act="close-sheet">그만두기</button><button class="btn btn--primary" id="rs-ok">이대로 반영</button></div>`, el => {
      $$('#over [data-oid]', el).forEach(b => b.addEventListener('click', () => { choice[b.dataset.oid] = b.dataset.c; $$(`#over [data-oid="${b.dataset.oid}"]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
      $('#rs-ok', el).addEventListener('click', () => {
        const before = snapshot();
        closeSheet();
        const carryIds = [];
        commit(s => {
          const d = D.getDay(date);
          r.plan.forEach(p => {
            if (p.extra) d.events.push(D.eventFrom({ title: p.extra.title, start: D.fromMin(p.s), end: D.fromMin(p.t), cat: p.extra.cat, pri: 2 }, { t: 'reset' }));
            else if (!p.keep) { p.e.start = D.fromMin(p.s); p.e.end = D.fromMin(p.t); }
          });
          r.over.forEach(o => { if (choice[o.e.id] === 'drop') d.events = d.events.filter(e => e.id !== o.e.id); if (choice[o.e.id] === 'carry') carryIds.push(o.e.id); });
          D.sortEv(d.events);
          d.resets.push({ at: Date.now(), t0: r.t0, moved: r.plan.filter(p => !p.keep).length, carried: carryIds.length });
        });
        if (carryIds.length) carryOver(date, carryIds);
        toast('남은 하루를 다시 짰어요', () => restore(before), 6000);
      });
    });
  }

  /* ---------- 하루 마무리 ---------- */
  function openClose() {
    const T = homeDate(), d = D.getDay(T), stt = D.dayStats(d);
    const left = d.events.filter(e => !e.done && !e.cx);
    const choice = {}; left.forEach(e => choice[e.id] = 'carry');
    openSheet(`${sheetHead('하루 마무리', dateLabel(T))}
      <div class="stack">
        <div class="kpis"><div class="kpi"><span>실행률</span><b class="num">${stt.rate == null ? '–' : stt.rate}<small>%</small></b></div><div class="kpi"><span>완료</span><b class="num">${stt.doneCount}<small>/${stt.count}</small></b></div><div class="kpi"><span>집중</span><b class="num">${stt.focus}<small>분</small></b></div><div class="kpi"><span>목표</span><b class="num">${d.goals.filter(g => g.text && g.done).length}<small>/3</small></b></div></div>
        <p class="note">${T === D.today() ? '오늘' : '이날'} 해낸 것에 먼저 눈을 두어요. 못 한 일은 실패가 아니라 다음 계획의 재료예요.</p>
        ${left.length ? `<section class="sec"><header><h2 style="font-size:16px">남은 일 정리</h2><span class="meta">${left.length}개</span></header><div class="diff" id="left">${left.map(e => `<div class="ev cat" data-cat="${e.cat}" style="grid-template-columns:minmax(0,1fr) auto"><div class="bd" style="cursor:default"><b>${esc(e.title)}</b><span class="num">${e.start} · ${fmtDur(D.dur(e))}</span></div>
          <div class="seg" role="group"><button type="button" data-oid="${e.id}" data-c="carry" aria-pressed="true">${T < D.today() ? '오늘로' : '내일로'}</button><button type="button" data-oid="${e.id}" data-c="drop" aria-pressed="false">삭제</button><button type="button" data-oid="${e.id}" data-c="keep" aria-pressed="false">두기</button></div></div>`).join('')}</div></section>` : '<p class="muted">계획한 일을 모두 마쳤어요. 수고했어요.</p>'}
      </div>
      <div class="sh-foot"><button class="btn btn--line" data-act="close-sheet">나중에</button><button class="btn btn--primary" id="cl-ok">정리하고 회고 쓰기</button></div>`, el => {
      $$('#left [data-oid]', el).forEach(b => b.addEventListener('click', () => { choice[b.dataset.oid] = b.dataset.c; $$(`#left [data-oid="${b.dataset.oid}"]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
      $('#cl-ok', el).addEventListener('click', () => {
        closeSheet();
        const carry = left.filter(e => choice[e.id] === 'carry').map(e => e.id);
        quiet(() => { d.events = d.events.filter(e => choice[e.id] !== 'drop'); d.closedAt = Date.now(); });
        if (carry.length) carryOver(T, carry, T < D.today() ? D.today() : D.addDays(T, 1));   // 지난 날을 마무리할 땐 오늘로
        ui.journalDate = T; go('journal');
      });
    });
  }

  /* ---------- 집중 타이머 ---------- */
  function timerCard(day) {
    const t = st().timer;
    const ev = t && t.eventId ? D.getDay(t.date || D.today()).events.find(e => e.id === t.eventId) : null;
    const running = t && !t.pausedAt;
    const opts = day.events.filter(e => !e.done && !e.cx);
    const name = ev ? ev.title : t && t.label;
    const head = `<header><h2 id="h-timer">집중 타이머</h2><span class="meta num">오늘 ${D.dayStats(day).focus}분</span></header>`;
    if (t) return `<section class="sec" id="focus-live" aria-labelledby="h-timer">${head}
      <div class="kcard timer on" data-run="${running}" role="timer" aria-live="off">
        <div class="face"><span class="clk num" data-timer="clk">${fmtLeft(timerLeft(t))}</span>
          <span class="lab"><b class="st"><i class="pulse" aria-hidden="true"></i>${running ? '집중하는 중' : '잠시 멈춤'}</b>${name ? `<span class="nm">${esc(name)}</span>` : ''}</span></div>
        <div class="prog"><i data-timer="bar" style="--v:${timerPct(t)}%"></i></div>
        <p class="sub num"><span data-timer="el">${timerElapsedTxt(t)}</span><span>${t.durMin}분 목표</span></p>
        <div class="acts"><button class="btn btn--tint btn--sm" data-act="timer-pause">${running ? ICON_PAUSE + '일시정지' : ICON_PLAY + '다시 시작'}</button><button class="btn btn--primary btn--sm" data-act="timer-stop">${ICON_STOP}끝내고 기록</button><button class="btn btn--ghost btn--sm" data-act="timer-cancel">취소</button></div>
        <p class="hint">타이머가 도는 동안 화면이 켜져 있어요. 끝나면 집중 시간이 오늘 기록과 리포트에${ev ? ', 이 일정의 실제 시간에도' : ''} 더해져요.</p>
      </div></section>`;
    return `<section class="sec" aria-labelledby="h-timer">${head}
      <div class="kcard timer">
        <p class="muted">정한 시간 동안 한 가지에 집중해요. 끝나면 집중한 시간이 오늘 기록과 리포트에 쌓여요.</p>
        <div class="seg fill" role="group" aria-label="시간">${[25, 50, 90].map(m => `<button aria-pressed="${(ui.timerMin || 50) === m}" data-act="timer-min" data-m="${m}">${m}분</button>`).join('')}</div>
        <input class="inp" id="timer-what" maxlength="40" enterkeyhint="done" autocomplete="off" placeholder="무엇에 집중할까요? (예: 투자 검토 보고서)" aria-label="집중할 것" value="${esc(ui.timerLabel || '')}">
        <select class="inp" id="timer-ev" aria-label="연결할 일정"><option value="">연결할 일정 고르기 (선택)</option>${opts.map(e => `<option value="${e.id}" ${ui.timerEv === e.id ? 'selected' : ''}>${e.start} ${esc(e.title)}</option>`).join('')}</select>
        <button class="btn btn--tint btn--block" data-act="timer-start">${ICON_PLAY}${ui.timerMin || 50}분 집중 시작</button>
      </div></section>`;
  }
  const ICON_PLAY = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';
  const ICON_PAUSE = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';
  const ICON_STOP = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  const ICON_X = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  const fmtLeft = ms => D.pad(Math.floor(ms / 60000)) + ':' + D.pad(Math.floor(ms / 1000) % 60);
  const timerPct = t => Math.min(100, Math.max(0, 100 - timerLeft(t) / (t.durMin * 600)));
  const timerElapsedTxt = t => '경과 ' + fmtLeft(t.durMin * 60000 - timerLeft(t));
  function startTimer(eventId, min, what) {
    const T = D.today();
    const ev = eventId ? D.getDay(T).events.find(e => e.id === eventId) : null;
    const label = (what || '').trim() || (ev ? ev.title : '');
    ui.timerLabel = ''; ui.timerEv = ''; ui.timerAuto = '';
    commit(s => { s.timer = { startAt: Date.now(), durMin: min || ui.timerMin || 50, pausedAt: null, pausedMs: 0, eventId: ev ? ev.id : null, date: T, label }; });
    showTimer();
    toast('집중을 시작했어요. 도는 동안 화면은 켜 둘게요.');
  }
  function showTimer() {
    if (ui.homeDate) { ui.homeDate = null; if (ui.view === 'today') render(); }
    if (ui.view !== 'today') go('today');
    setTimeout(() => { const el = $('#focus-live'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }
  function timerLeft(t) { const now = t.pausedAt || Date.now(); const el = now - t.startAt - t.pausedMs; return Math.max(0, t.durMin * 60000 - el); }
  function finishTimer(auto) {
    const t = st().timer; if (!t) return;
    const usedMin = Math.max(1, Math.round((t.durMin * 60000 - timerLeft(t)) / 60000));
    commit(s => {
      const d = D.getDay(t.date || D.today());
      d.focus.push({ id: D.uid('f'), at: D.fromMin(D.nowMin()), min: usedMin, eventId: t.eventId, label: t.label });
      if (t.eventId) { const e = d.events.find(e => e.id === t.eventId); if (e) e.act = (e.act || 0) + usedMin; }
      s.timer = null;
    });
    toast(auto ? `${usedMin}분 집중을 마쳤어요. 잠깐 쉬어 가요.` : `${usedMin}분 집중을 기록했어요`);
    try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) { }
  }
  // 집중 띠 (v97 · v104 위로): 타이머가 켜져 있으면 어느 화면에서든 머리줄 아래에 [무엇 · 집중 중] 남은 시간(초 단위) + 진행 막대
  function tickTimer() {
    const t = st().timer;
    let band = $('#focus-band');
    if (!t) { if (band) band.hidden = true; document.body.classList.remove('focusing'); timerWake(false); return; }
    const left = timerLeft(t);
    if (left <= 0 && !t.pausedAt) { finishTimer(true); return; }
    const txt = fmtLeft(left), pct = timerPct(t) + '%';
    $$('[data-timer=clk]').forEach(el => el.textContent = txt);
    $$('[data-timer=bar]').forEach(el => el.style.setProperty('--v', pct));
    $$('[data-timer=el]').forEach(el => el.textContent = timerElapsedTxt(t));
    const ev = t.eventId ? D.getDay(t.date || D.today()).events.find(e => e.id === t.eventId) : null;
    const name = t.label || (ev && ev.title) || '집중';
    const run = !t.pausedAt;
    if (!band) {
      // v104: 띠를 위(머리줄 바로 아래)에 붙이고, 일시정지 · 끝내고 기록 · 취소를 띠에서 바로 눌러요. 나머지 부분을 누르면 타이머 카드로
      band = document.createElement('div'); band.id = 'focus-band'; band.className = 'focus-band'; band.setAttribute('role', 'group');
      band.innerHTML = `<button type="button" class="fb-main" data-act="timer-show"><i class="fb-dot" aria-hidden="true"></i><span class="fb-nm"><b></b><small></small></span><span class="fb-t num"><b></b><small>남음</small></span></button>`
        + `<span class="fb-acts"><button type="button" class="fb-btn" data-act="timer-pause"></button><button type="button" class="fb-btn fb-btn--go" data-act="timer-stop" aria-label="끝내고 기록" title="끝내고 기록">${ICON_STOP}</button><button type="button" class="fb-btn" data-act="timer-cancel" aria-label="취소" title="취소">${ICON_X}</button></span>`
        + `<i class="fb-bar" aria-hidden="true"></i>`;
      const top = $('.main > .topbar');
      if (top) top.after(band); else document.body.append(band);
    }
    band.hidden = false;
    document.body.classList.add('focusing');
    if (band.dataset.run !== String(run)) {
      const pb = $('[data-act=timer-pause]', band), lb = run ? '일시정지' : '다시 시작';
      pb.innerHTML = run ? ICON_PAUSE : ICON_PLAY; pb.setAttribute('aria-label', lb); pb.title = lb;
    }
    band.dataset.run = run;
    $('.fb-nm b', band).textContent = name;
    $('.fb-nm small', band).textContent = run ? '집중 중' : '멈춤';
    $('.fb-t b', band).textContent = txt;
    band.style.setProperty('--v', pct);
    band.setAttribute('aria-label', `${name} ${run ? '집중 중' : '멈춤'}, ${txt} 남음`);
    $('.fb-main', band).setAttribute('aria-label', `${name} ${run ? '집중 중' : '멈춤'}, ${txt} 남음. 눌러서 타이머 보기`);
    timerWake(run);
  }
  // 화면 켜 두기: 타이머가 도는 동안만 (아이폰 홈 화면 앱은 iOS 18.4부터). 안 되는 기기는 조용히 넘어가요
  const TW = { lock: null, busy: false };
  async function timerWake(on) {
    if (on && (TW.lock || TW.busy || !navigator.wakeLock || document.visibilityState !== 'visible')) return;
    if (!on && !TW.lock) return;
    TW.busy = true;
    try {
      if (on) { TW.lock = await navigator.wakeLock.request('screen'); TW.lock.addEventListener('release', () => { TW.lock = null; }); }
      else { const w = TW.lock; TW.lock = null; await w.release(); }
    } catch (e) { TW.lock = null; }
    TW.busy = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tickTimer(); });
  // 시작 전 '무엇에 집중할까요?': 적은 것은 다시 그려도 남고, 일정을 고르면 비어 있을 때 그 이름으로 채워요
  document.addEventListener('input', e => { if (e.target.id === 'timer-what') ui.timerLabel = e.target.value; });
  // 마지막으로 손댄 핵심 목표 칸 (스케줄에 넣기를 그 목표부터 열려고 · v110)
  document.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('[data-bind=goal],[data-bind=goalmin]'); if (t) ui.goalPick = +t.dataset.i; });
  document.addEventListener('change', e => {
    if (e.target.id !== 'timer-ev') return;
    const inp = $('#timer-what'), prev = ui.timerAuto || '';
    const ev = D.getDay(D.today()).events.find(x => x.id === e.target.value);
    ui.timerEv = e.target.value;
    if (inp && (!inp.value.trim() || inp.value === prev)) { inp.value = ev ? ev.title : ''; ui.timerLabel = inp.value; }
    ui.timerAuto = ev ? ev.title : '';
  });

  /* ---------- 말씀 바꾸기 ---------- */
  function bookOptions(sel) {
    return `<optgroup label="구약">${BIBLE.books.filter(b => b.t === 'OT').map(b => `<option value="${b.id}" ${b.id === sel ? 'selected' : ''}>${b.name}</option>`).join('')}</optgroup>
      <optgroup label="신약">${BIBLE.books.filter(b => b.t === 'NT').map(b => `<option value="${b.id}" ${b.id === sel ? 'selected' : ''}>${b.name}</option>`).join('')}</optgroup>`;
  }
  function verseFields(v, withNote) {
    const b = BIBLE.byId[v.book] || BIBLE.books[0];
    return `<div class="three" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)"><div class="fld"><label for="vf-b">권</label><select class="inp" id="vf-b" name="book">${bookOptions(b.id)}</select></div>
      <div class="fld"><label for="vf-c">장</label><input class="inp num" type="number" inputmode="numeric" min="1" id="vf-c" name="ch" value="${v.ch || 1}" required></div>
      <div class="fld"><label for="vf-v">절</label><input class="inp num" id="vf-v" name="vs" value="${esc(v.vs || '')}" placeholder="예: 1-3" inputmode="text"></div></div>
      <p class="hint" id="vf-hint">${b.name}은 ${b.ch}장까지 있어요.</p>
      <div class="fld"><label for="vf-t">본문 (직접 옮겨 적기)</label><textarea class="inp" id="vf-t" name="text" rows="4" placeholder="성경에서 본문을 그대로 옮겨 적어 주세요">${esc(v.text || '')}</textarea><span class="hint">앱은 성경 본문을 만들어 넣지 않아요. 번역본 표기를 함께 남겨 두면 정확해요.</span></div>
      <div class="fld"><label for="vf-s">번역본</label><input class="inp" id="vf-s" name="source" value="${esc(v.source || st().settings.bibleVersion)}"></div>
      ${withNote ? `<div class="fld"><label for="vf-n">메모</label><input class="inp" id="vf-n" name="note" value="${esc(v.note || '')}" placeholder="이 말씀을 기억하고 싶은 이유"></div>` : ''}`;
  }
  function bindVerseFields(el) {
    const sel = $('#vf-b', el), ch = $('#vf-c', el), hint = $('#vf-hint', el);
    const up = () => { const b = BIBLE.byId[sel.value]; hint.textContent = `${b.name}은 ${b.ch}장까지 있어요.`; hint.classList.toggle('err', +ch.value > b.ch); };
    sel.addEventListener('change', up); ch.addEventListener('input', up);
  }
  function readVerse(f) {
    const b = BIBLE.byId[f.book.value]; const ch = Math.max(1, Math.min(b.ch, +f.ch.value || 1));
    return { book: b.id, ch, vs: f.vs.value.trim().replace(/[^0-9,\-–\s]/g, ''), text: f.text.value.trim(), source: f.source.value.trim() };
  }
  function openVerse() {
    const T = homeDate(), d = D.getDay(T), v = d.verse || { book: 'PSA', ch: 1 };
    const saved = st().faith.verses;
    openSheet(`${sheetHead(T === D.today() ? '오늘의 말씀' : '그날의 말씀', T === D.today() ? '' : dateLabel(T))}
      <form class="form" id="vf">${verseFields(v)}
        ${saved.length ? `<div class="fld"><span class="lbl">기억하고 싶은 구절에서 고르기</span><div class="chips">${saved.map(x => `<button type="button" class="chip" data-pick="${x.id}">${esc(verseRef(x))}</button>`).join('')}</div></div>` : ''}
        <div class="row"><button type="button" class="btn btn--line btn--sm" id="vf-save">기억할 구절에도 저장</button></div>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">오늘의 말씀으로</button></div></form>`, el => {
      bindVerseFields(el);
      const f = $('#vf', el);
      $$('[data-pick]', el).forEach(b => b.addEventListener('click', () => { const x = saved.find(s => s.id === b.dataset.pick); f.book.value = x.book; f.ch.value = x.ch; f.vs.value = x.vs || ''; f.text.value = x.text || ''; f.source.value = x.source || st().settings.bibleVersion; }));
      $('#vf-save', el).addEventListener('click', () => { const v2 = readVerse(f); quiet(s => s.faith.verses.unshift(Object.assign({ id: D.uid('s'), date: D.today(), at: new Date().toISOString(), note: '' }, v2))); toast('기억할 구절에 저장했어요'); });
      f.addEventListener('submit', e => { e.preventDefault(); const v2 = readVerse(f); closeSheet(); commit(() => { d.verse = v2; }); });
    });
  }

  /* ---------- 공통 클릭 처리 ---------- */
  Object.assign(acts, {
    'close-sheet': () => closeSheet(),
    go: el => go(el.dataset.v),
    // 로고: 어느 화면에 있든 오늘 탭의 오늘 날짜, 맨 위로 (이미 거기면 부드럽게 올라가기만)
    home: () => {
      closeSheet(true);
      const here = ui.view === 'today' && !ui.homeDate;
      ui.homeDate = null; render.keepScroll = false;
      go('today');
      setTimeout(() => window.scrollTo({ top: 0, behavior: here ? 'smooth' : 'auto' }), 0);
    },
    more: (el, e) => {
      e.preventDefault();
      openSheet(`${sheetHead('더보기')}<div class="stack-sm">${['cost', 'reports', 'projects', 'growth', 'life', 'report', 'prefs'].map(id => NAV.find(n => n[0] === id)).map(([id, en, ko]) => `<a class="lrow" href="#${id}" data-act="close-sheet" style="text-decoration:none;color:inherit;grid-template-columns:44px minmax(0,1fr);align-items:center"><span class="av">${ICON[id].replace('<svg', '<svg class="ico24"')}</span><div><b>${ko}</b><p>${{ projects: '회사 업무와 개인 프로젝트', growth: '독서 · 학습 · 통찰 기록', life: '습관 · 건강 · 가정', reports: '날마다 쓴 것 · 보낸 하루 정리 · AI 종합 분석', report: '주간 · 월간 · 연간 리포트', cost: '날짜별 · 이번 달 · 지금까지 AI에 쓴 금액', prefs: '프리셋 · 테마 · 백업' }[id]}</p></div></a>`).join('')}
        <a class="lrow more-work" href="work/" style="text-decoration:none;color:inherit;grid-template-columns:44px minmax(0,1fr) auto;align-items:center"><span class="av">${ICON.work.replace('<svg', '<svg class="ico24"')}</span><div><b>업무 버전</b><p>회사 업무 화면 · 휴대폰에선 보기 · 간단한 체크</p></div>${ICON.right.replace('ico24', 'ico24 more-ar')}</a></div>`);   // v243: 휴대폰에서 업무 버전으로 가는 길
    },
    'goal-sched': () => goalSched(),
    'goal-sched-slot': el => { const pick = el.closest('.gs-pick'); if (!pick) return; $('[name=start]', pick).value = D.fromMin(+el.dataset.m); gsSel(pick, null); gsCheck(pick);
      // 고른 자리가 시간표 밖이면 그쪽으로 (지난 시간을 고르면 위로)
      const line = $('.plm', pick), g = line && $('.plm-new', line);
      if (g && (g.offsetTop < line.scrollTop || g.offsetTop + g.offsetHeight > line.scrollTop + line.clientHeight)) line.scrollTo({ top: Math.max(0, g.offsetTop - 64), behavior: 'smooth' }); },
    'goal-sched-go': el => { const sh = el.closest('.app-sheet'); if (sh && sh._gs) { sh._gs.i = +el.dataset.k; gsStep(sh); } },
    'goal-sched-skip': el => { const sh = el.closest('.app-sheet'); if (sh && sh._gs) { sh._gs.i++; gsStep(sh); } },
    'goal-sched-put': el => { const sh = el.closest('.app-sheet'); if (sh && sh._gs) gsPut(sh); },
    'goal-toggle': el => { const d = D.getDay(homeDate()); const g = d.goals[+el.dataset.i]; if (!g.text) { toast('먼저 목표를 적어 주세요'); return; } g.done = !g.done; const gev = goalEv(homeDate(), g); if (gev && !goalIn(g, gev)) { gev.done = g.done; gev.doneAt = g.done ? Date.now() : null; gev.act = g.done ? (gev.act == null ? D.dur(gev) : gev.act) : null; } S.save(); if (g.done) { pop(el); const all = d.goals.filter(x => x.text).every(x => x.done); toast(all ? '오늘의 핵심 목표를 모두 이뤘어요' : cheer()); setTimeout(render, 380); } else render(); },
    mood: el => commit(() => { const d = D.getDay(homeDate()); d.mood = d.mood === el.dataset.m ? null : el.dataset.m; }),
    cond: el => commit(() => { const d = D.getDay(homeDate()); const n = +el.dataset.n; d.condition = d.condition === n ? null : n; }),
    'mood-edit': () => { ui.moodEdit = homeDate(); render(); },
    'mood-done': () => { ui.moodEdit = null; render(); },
    'ev-toggle': el => toggleEvent(el.dataset.date, el.dataset.id, el),
    'ev-edit': el => openEvent(el.dataset.date, el.dataset.id),
    'ev-uncx': el => setCancel(el.dataset.date, el.dataset.id, false),
    'ev-new': el => {
      const date = el.dataset.date || ui.date, d = D.getDay(date);
      let m = date === D.today() ? Math.ceil(D.nowMin() / 30) * 30 : 9 * 60;
      const last = d.events.filter(e => D.toMin(e.end) > m).length ? null : d.events[d.events.length - 1];
      if (last && date === D.today()) m = Math.max(m, D.toMin(last.end));
      openEvent(date, null, { start: D.fromMin(Math.min(m, 1380)), end: D.fromMin(Math.min(m + 60, 1440)) });
    },
    'ev-move': el => { commit(() => swapEvents(el.dataset.date, el.dataset.id, +el.dataset.dir)); },
    habit: el => {
      const d = D.getDay(homeDate()), id = el.dataset.id; d.habits[id] = !d.habits[id]; S.save();
      if (d.habits[id]) { pop($('.chk', el)); toast(cheer()); setTimeout(render, 380); } else render();
    },
    'memo-type': el => { ui.memoType = el.dataset.t; $$('[data-act=memo-type]').forEach(b => b.setAttribute('aria-pressed', b === el)); },
    'memo-edit': el => { ui.memoEdit = el.dataset.id; render(); requestAnimationFrame(() => { const t = $('.memo-ta2'); if (t) { memoGrow(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }); },
    'memo-edit-x': () => { ui.memoEdit = null; render(); },
    'memo-del': el => { const before = snapshot(); commit(() => { const d = D.getDay(homeDate()), id = el.dataset.id; d.notes = d.notes.filter(n => n.id !== id);
      if (memoLog(d, id)) { d.journal['log-insight'] = d.journal['log-insight'].filter(x => !(x && x.memo === id)); d.journal.savedAt = Date.now(); } }); toast('메모를 지웠어요', () => restore(before)); },   // 인사이트로 적은 메모는 오늘의 기록에 들어간 글도 함께 (v283)
    'reset-open': () => openReset(),
    'close-open': () => openClose(),
    'verse-edit': () => openVerse(),
    'verse-save': () => { const T = homeDate(), v = D.getDay(T).verse; if (v && v.text) saveVerse({ label: T === D.today() ? '오늘의 말씀' : dateLabel(T), ref: verseRef(v), text: v.text, src: v.source || st().settings.bibleVersion, date: T }); },
    'fill-go': el => fillGo(el),
    'timer-min': el => { ui.timerMin = +el.dataset.m; render(); },
    'timer-start': el => { const sel = $('#timer-ev'), w = $('#timer-what'); startTimer(el.dataset.id || (sel && sel.value) || null, el.dataset.id ? (+el.dataset.m || 50) : null, el.dataset.id ? '' : (w && w.value)); },
    'timer-pause': () => commit(s => { const t = s.timer; if (t.pausedAt) { t.pausedMs += Date.now() - t.pausedAt; t.pausedAt = null; } else t.pausedAt = Date.now(); }),
    'timer-stop': () => finishTimer(false),
    'timer-show': () => showTimer(),
    'timer-cancel': () => confirmBox('타이머 취소', '이번 집중 시간은 기록하지 않아요.', '취소하기', () => commit(s => { s.timer = null; }), true),
    'db-pick': el => { CAL[el.dataset.cal].set(el.dataset.d); render(); },
    // 주 넘기기: 지난주는 그 주의 마지막 날(바로 전날), 다음 주는 그 주의 첫날(바로 다음날)이 골라져 날짜가 끊기지 않게
    'db-week': el => { const c = CAL[el.dataset.cal], mx = c.max(); let k = D.addDays(c.get(), +el.dataset.n < 0 ? -1 : 1); if (mx && k > mx) k = mx; c.set(k); render(); },
    'db-today': el => { CAL[el.dataset.cal].set(D.today()); render(); },
    'cal-open': el => openCal(el.dataset.cal),
    'cal-month': el => calGo(+el.dataset.n),
    'cal-pick': el => { CAL[ui.calKind].set(el.dataset.d); closeSheet(); render(); },
    'cal-today': () => { CAL[ui.calKind].set(D.today()); closeSheet(); render(); },
    'past-toggle': () => { ui.showPast = !ui.showPast; render(); },
    'pl-mode': el => { ui.plannerMode = el.dataset.m; render(); },
    'preset-edit': el => editPreset(el.dataset.id),
    'pe-pick': el => el.dataset.id === ui.presetEdit ? peRename(el.dataset.id) : editPreset(el.dataset.id),
    'pe-done': () => { ui.presetEdit = null; render.keepScroll = false; render(); scrollTo(0, 0); },
    'pe-new': () => { const id = D.uid('ps'); quiet(s => s.presets.push({ id, name: '새 프리셋', builtin: false, blocks: [] })); editPreset(id); peRename(id); },
    'pl-apply': () => askApply(null, ui.date),
    'pl-reset': el => resetPreset(el.dataset.date || ui.date),
    'pl-tidy': el => openTidy(el.dataset.date),
    'pe-tidy': el => { const before = snapshot(); commit(s => { const q = s.presets.find(x => x.id === el.dataset.id); if (q) q.blocks = tidyBlocks(q.blocks).blocks; }); toast('겹친 블록을 맞췄어요', () => restore(before)); },
    'pe-apply': el => { const p = st().presets.find(x => x.id === el.dataset.id); if (p) askApply(p, ui.date); },
    'pe-dup': el => { const p = st().presets.find(x => x.id === el.dataset.id); if (!p) return; const id = D.uid('ps'); quiet(s => s.presets.push({ id, name: p.name + ' 복사본', builtin: false, blocks: p.blocks.map(b => Object.assign(D.clone(b), { id: D.uid('b') })) })); editPreset(id); peRename(id); toast('복제했어요. 이름을 바꿔 보세요.'); },
    'pe-del': el => { const p = st().presets.find(x => x.id === el.dataset.id); if (!p) return; confirmBox('프리셋 삭제', `'${p.name}' 프리셋을 지워요. 이미 채운 날의 일정은 그대로 남아요.`, '삭제', () => { const before = snapshot(); ui.presetEdit = null; commit(s => { s.presets = s.presets.filter(x => x.id !== p.id); for (const w in s.settings.weekdayPreset) if (s.settings.weekdayPreset[w] === p.id) s.settings.weekdayPreset[w] = null; }); toast('프리셋을 지웠어요', () => restore(before)); }, true); },
    'preset-overwrite': el => {
      const d = D.getDay(el.dataset.date), p = st().presets.find(x => x.id === el.dataset.id);
      if (!p) return;
      const evs = d.events.filter(e => !e.src || e.src.t === 'preset' || e.src.t === 'manual');
      confirmBox('프리셋 덮어쓰기', `'${p.name}' 프리셋을 지금 시간표(${evs.length}개 일정)로 바꿔요. 프로젝트 · 반복 일정은 빼고 저장해요.`, '덮어쓰기', () => {
        const before = snapshot();
        commit(s => { const q = s.presets.find(x => x.id === p.id); if (q) q.blocks = evs.map(e => ({ start: e.start, end: e.end, title: e.title, cat: e.cat, pri: e.pri, fixed: e.fixed })); });
        toast(`'${p.name}' 프리셋을 고쳤어요`, () => restore(before));
      });
    },
    'preset-from-day': el => {
      const d = D.getDay(el.dataset.date);
      openSheet(`${sheetHead('프리셋으로 저장', d.events.length + '개 일정')}<form class="form" id="pf"><div class="fld"><label for="pf-n">프리셋 이름</label><input class="inp" id="pf-n" required placeholder="예: 투자 심사 집중일" data-af></div>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">저장</button></div></form>`, sh => {
        $('#pf', sh).addEventListener('submit', e => { e.preventDefault(); const name = $('#pf-n', sh).value.trim(); closeSheet(); commit(s => s.presets.push({ id: D.uid('ps'), name, builtin: false, blocks: d.events.map(e => ({ start: e.start, end: e.end, title: e.title, cat: e.cat, pri: e.pri, fixed: e.fixed })) })); toast(`'${name}' 프리셋을 만들었어요`); });
      });
    }
  });
  const changes = {
    'pl-preset': el => {
      const pid = el.value; if (!pid) return;
      const p = st().presets.find(x => x.id === pid);
      el.value = '';
      if (p) askApply(p, ui.date);
    }
  };
  const binds = {
    memogrow: el => memoGrow(el),
    goal: el => quiet(() => { D.getDay(homeDate()).goals[+el.dataset.i].text = el.value; }),
    goalmin: el => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 3); if (v !== el.value) el.value = v; quiet(() => { const g = D.getDay(homeDate()).goals[+el.dataset.i]; if (+v) g.min = Math.min(600, +v); else delete g.min; }); },
    'pe-name': el => quiet(s => { const p = s.presets.find(x => x.id === el.dataset.id); if (p) p.name = el.value.trim() || '이름 없는 프리셋'; })
  };
  const forms = {
    memo: f => {
      const t = f.t.value.trim(), b = f.b.value.trim();
      if (!f.hasAttribute('data-step2')) {   // 1단계: 제목만 → '다음'을 누르면 아래 메모 칸이 열리고 단추는 '저장'으로
        if (!t) { f.t.focus(); return; }
        f.setAttribute('data-step2', ''); f.b.focus(); memoGrow(f.b); return;
      }
      if (!t && !b) return;
      const { text, h } = memoJoin(t, b), type = ui.memoType || 'memo', T = homeDate();
      commit(s => memoPush(s, T, type, text, h));
      const inp = $('[data-form=memo] [name=t]'); if (inp) inp.focus();
    },
    'memo-edit': f => {
      const { text, h } = memoJoin(f.h.value.trim(), f.t.value.trim()), id = f.dataset.id, T = homeDate();
      if (!text) { toast('비어 있으면 저장할 수 없어요. 지우려면 × 를 눌러요'); return; }
      ui.memoEdit = null;
      commit(s => { const n = D.getDay(T).notes.find(x => x.id === id); if (!n || (n.text === text && !!n.h === !!h)) return;
        if (n.type === 'insight') { const g = s.growth.insights.find(x => x.date === T && x.text === n.text); if (g) g.text = text; }   // 성장 기록에 같이 들어간 통찰도 함께
        if (n.type === 'insight') { const lg = memoLog(D.getDay(T), n.id); if (lg) { lg.t = text; delete lg.h; D.getDay(T).journal.savedAt = Date.now(); } }   // 인사이트 › 오늘의 기록에 같이 들어간 글도 (v283)
        n.text = text; if (h) n.h = 1; else delete n.h; });
    }
  };

  return { D, S, st, ui, views, memoPush, memoChips, acts, changes, binds, forms, esc, $, $$, fmtDur, fmtH, dateLabel, saveVerse, shortDate, catTag, verseRef, ICON, NAV,
    commit, quiet, render, go, openSheet, closeSheet, kbFit, sheetHead, confirmBox, toast, srOff, srKbOnly, srFail, srRetry, srLog, srLogGet, srLogClear, srEnv, pop, cheer, snapshot, restore, emptyBox, freeSlots, clashAt, pickLine, syncPickLine, bindPickLine,
    applyMode, tickClock, tickTimer, fillStat, fillGo, homeDate, openEvent, editPreset, verseFields, bindVerseFields, readVerse, bookOptions, catBars, timelineHTML, mq, dateBar, openCal, CAL };   // CAL: 다른 화면(인사이트)도 달력 종류를 더해 써요
})();
