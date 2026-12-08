/* DAY BY DAY · 중요한 대화 녹음 · 정리 (무료 · 기기 받아쓰기)
   상단 '중요한 대화' 아이콘 → 시트의 녹음 → 말을 글로 받아 적어 대화 기록(state.talks)에 계속 저장 → 끝내면 규칙으로 정리해 보여 줍니다.
   · 소리 파일은 만들지도 저장하지도 않습니다 (Firebase 무료 요금제는 파일 저장소를 새로 쓸 수 없고, 문서 한 개는 1MiB 한도)
   · 글자로 바꾸는 일은 기기 받아쓰기(아이폰 Apple · 크롬 Google)가 합니다. 화면이 꺼지거나 다른 앱으로 가면 멈추므로
     녹음 중엔 화면 꺼짐을 막고(Wake Lock), 멈추면 '이어 받아쓰기'로 같은 기록에 이어 붙입니다
   · 정리는 AI 없이 규칙으로: 핵심 문장 · 결정된 것 · 할 일 후보 · 날짜와 숫자 · 자주 나온 말
   · AI 요약 자리: talk.ai = { text, model, at } 를 채우면 상세 화면 맨 위에 보입니다. 붙일 때 TALK_AI 함수만 넣으면 됩니다 (지금은 비어 있음)
   흐름: tkStart → tkListen → tkResult(적기 · 2초마다 저장) → [기기가 스스로 끝내면 tkListen 다시] → tkPause / tkStop → openTalk(정리) */
(function () {
  const { D, S, st, ui, acts, esc, $, $$, fmtDur, shortDate, ICON, commit, quiet, render, openSheet, closeSheet, sheetHead, confirmBox, toast, snapshot, restore, srOff, srKbOnly, srFail, srRetry } = A;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const TALK_AI = null;   // 나중에 AI 요약을 붙일 자리: async talk => ({ text, model }) · 월 상한 안에서만 부르도록
  const TK = window.TK = { on: false, id: null, st: 'idle', rec: null, base: '', done: '', prev: '', text: '', started: 0, tick: 0, fails: 0, wake: null, saveAt: 0, t: {} };
  const TK_MSG = { start: '마이크 켜는 중', listen: '받아 적는 중', paused: '멈춤 · 눌러서 이어 받아쓰기' };
  const talks = () => st().talks || (st().talks = []);
  const byId = id => talks().find(t => t.id === id);
  const clock = sec => { sec = Math.max(0, Math.round(sec || 0)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + D.pad(m) : m) + ':' + D.pad(s); };
  const durLabel = sec => sec < 60 ? '1분 미만' : fmtDur(sec / 60);

  /* =====================================================================
     규칙 기반 정리 (AI 없음 · 같은 글이면 항상 같은 결과)
     ===================================================================== */
  const RX_TODO = /(해야|하기로|할게요?|할께요?|하겠습니다|하겠어요|해\s?주세요|해\s?줘|해\s?주시|부탁|챙기|준비|보내|드릴게|연락|확인해|정리해|예약|제출|검토|공유|전달|알려\s?주|알려\s?드|올려\s?주|잡아\s?주|까지\s)/;
  const RX_DECIDE = /(하기로|기로\s?했|기로\s?해|결정|확정|합의|정했|정하자|으로\s?가자|로\s?가죠|로\s?하죠|로\s?하자|진행하죠|진행하자|진행하기로)/;
  const RX_FACT = /(\d{1,2}\s?월\s?\d{1,2}\s?일|\d{1,2}\s?일까지|[월화수목금토일]요일|오전\s?\d{1,2}\s?시(\s?\d{1,2}\s?분|\s?반)?|오후\s?\d{1,2}\s?시(\s?\d{1,2}\s?분|\s?반)?|\d{1,2}\s?시\s?(\d{1,2}\s?분|반)|내일|모레|다음\s?주(\s?[월화수목금토일]요일)?|이번\s?주(\s?[월화수목금토일]요일)?|다음\s?달|이번\s?달|월말|연말|\d[\d,.]*\s?(억|천만|백만|만\s?원|만원|원|%|퍼센트|명|개월|년))/g;
  const JOSA = /(에서는|에서|에게|한테|으로는|으로|로는|이랑|부터|까지|처럼|보다|이라도|라도|이나|에는|에도|은|는|이|가|을|를|에|로|와|과|도|만|의|랑|요)$/;
  const STOP = new Set('그리고 그래서 그런데 근데 이제 진짜 정말 너무 약간 그냥 이거 그거 저거 이건 그건 우리 저희 제가 내가 저는 나는 그러면 그럼 이렇게 그렇게 저렇게 아니 아니요 네네 그래 그쪽 이쪽 뭔가 무슨 어떤 이런 그런 저런 같은 많이 조금 일단 혹시 다시 지금 오늘 사실 계속 정도 하나 부분 생각 얘기 이야기 말씀 경우 때문 다음 이번 그때 거기 여기 저기 되는 되고 되면 된다 될까 거야 건지 건가 거지 하면 하니까 할까 그게 이게 저게 하고 해서 하는 있는 없는 있고 없고 했는데 하는데 그러니까 그러니 아마 혹은 또는 및 등 것 거 수 때 좀 뭐 막 또 더 잘 안 못 다 한번 한 두 세'.split(' '));
  function sentences(text) {
    let parts = String(text || '').replace(/\r/g, '').replace(/([.?!。？！])\s+/g, '$1\n').split(/\n+/);
    // 받아쓰기에 마침표가 거의 없으면 말끝(…다 · …요 · …죠 · …까)에서 나눕니다
    parts = parts.flatMap(p => p.length > 90 ? p.replace(/([가-힣](?:다|요|죠|까))\s+/g, '$1\n').split('\n') : [p]);
    const out = [];
    parts.map(p => p.trim()).filter(Boolean).forEach(p => {
      if (out.length && (out[out.length - 1].length < 10 || p.length < 6)) out[out.length - 1] += ' ' + p; else out.push(p);
    });
    return out;
  }
  function words(s) {
    return (s.match(/[가-힣A-Za-z0-9]{2,}/g) || []).map(w => {
      let x = w; for (let i = 0; i < 2 && x.length > 2 && JOSA.test(x); i++) x = x.replace(JOSA, '');
      return x;
    }).filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w) && !/(습니다|어요|아요|에요|예요|해요|었|았|겠|[다고서면데지죠네게니까야])$/.test(w));
  }
  function analyze(text) {
    const ss = sentences(text);
    const freq = {};
    const toks = ss.map(s => { const w = words(s); w.forEach(x => { freq[x] = (freq[x] || 0) + 1; }); return w; });
    const keys = Object.keys(freq).filter(k => freq[k] >= 2).sort((a, b) => freq[b] - freq[a] || b.length - a.length).slice(0, 8);
    const facts = [...new Set((String(text).match(RX_FACT) || []).map(f => f.replace(/\s+/g, ' ').trim()))].slice(0, 14);
    const todos = [], decide = [];
    ss.forEach(s => {
      if (s.length < 6 || /\?$/.test(s)) return;
      if (RX_DECIDE.test(s) && decide.length < 6) decide.push(s);
      if (RX_TODO.test(s.replace(/하기로/g, '')) && todos.length < 10) todos.push(s);   // '…하기로 했다'만 있으면 결정, 맡은 일이 함께 있으면 할 일에도
    });
    // 핵심 문장: 자주 나온 말을 많이 품은 문장 + 결정 · 날짜 · 숫자가 있으면 가산 → 원래 순서대로
    const n = ss.length <= 6 ? Math.min(2, ss.length) : ss.length <= 20 ? 3 : 5;
    const score = ss.map((s, i) => {
      const w = toks[i]; if (!w.length || s.length < 12) return { i, v: 0 };
      let v = w.reduce((a, x) => a + (freq[x] > 1 ? freq[x] : 0), 0) / Math.sqrt(w.length);
      if (RX_DECIDE.test(s)) v *= 1.4; RX_FACT.lastIndex = 0; if (RX_FACT.test(s)) v *= 1.2; RX_FACT.lastIndex = 0;
      return { i, v };
    });
    const key = score.filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n).sort((a, b) => a.i - b.i).map(x => ss[x.i]);
    return { ss, keys, facts, todos, decide, key, chars: String(text).replace(/\s/g, '').length };
  }
  const autoTitle = (t, a) => a.keys.length ? a.keys.slice(0, 2).join(' · ') + ' 대화' : t.at + ' 대화';

  /* =====================================================================
     상단 아이콘 (v101: 오늘 화면 카드를 없애고 '12월 2026' 줄 아이콘 맨 앞으로 · core.js 가 A.talkBtn() 으로 부릅니다)
     누르면 중요한 대화 시트(녹음 · 목록 · 정리)가 열려요. 녹음 중엔 아이콘이 초록으로 움직여요
     ===================================================================== */
  const WAVE = '<svg class="tk-wave" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 5.5v3M4 3.5v7M7 1v12M10 3.5v7M13 5.5v3"/></svg>';
  const WAVE24 = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5v3M8 7.5v9M12 4.5v15M16 7.5v9M20 10.5v3"/></svg>';
  A.talkBtn = function () {
    const n = talks().length;
    return `<button type="button" class="ibtn db-talk" data-act="tk-sheet" aria-pressed="${TK.on}" aria-label="중요한 대화${TK.on ? ' · 녹음 중' : n ? ` · 기록 ${n}개` : ''}" title="중요한 대화">${WAVE24}</button>`;
  };
  const TRASH = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
  A.talkCard = () => '';   // 예전 호출 자리 (오늘 화면에선 더 이상 카드를 그리지 않아요)
  function openTalks() {
    const list = talks().filter(t => t.id !== TK.id || !TK.on);
    const canSR = SR && !srOff();
    const top = TK.on
      ? `<button type="button" class="tk-go tk-on" data-act="tk-rec" aria-label="대화 녹음 끝내기">${WAVE}<span class="tk-t">녹음 중</span><span class="tk-m num" data-tk-clock>${clock(tkDur())}</span><span class="tk-end">끝내기</span></button>`
      : `<button type="button" class="tk-go" data-act="tk-rec" aria-label="${canSR ? '중요한 대화 녹음하기' : '대화 기록하기 (키보드 받아쓰기)'}"><i class="tk-dotb" aria-hidden="true">${WAVE}</i><span class="tk-t">${canSR ? '새 대화 녹음' : '새 대화 기록'}</span><span class="tk-m">${canSR ? '말을 글로 받아 적어요' : '키보드 🎤로 받아 적어요'}</span></button>`;
    const body = list.length ? `<div class="tk-list">${list.map(t => `<div class="tk-item">${tkRow(t)}<button type="button" class="ibtn tk-x" data-act="tk-del" data-id="${t.id}" aria-label="'${esc(t.title || autoTitle(t, analyze(t.text)))}' 기록 지우기">${TRASH}</button></div>`).join('')}</div>` : `<p class="tk-line tk-none">${WAVE}<span class="tk-m">녹음한 대화가 아직 없어요</span></p>`;
    const html = `<div class="tk-hub">${top}${body}</div>`, sub = list.length ? `기록 ${list.length}개` : '';
    // 이미 열려 있으면 시트를 다시 띄우지 않고 안만 바꿔요 (지우기 · 되돌리기 때 시트가 다시 올라오지 않게)
    const hub = $('.app-sheet .tk-hub');
    if (hub) { hub.outerHTML = html; const p = $('.app-sheet .sh-head .muted'); if (p) p.textContent = sub; return; }
    openSheet(`${sheetHead('중요한 대화', sub || ' ')}${html}`);
  }
  function tkRow(t) {
    const a = analyze(t.text), left = a.todos.filter(x => !(t.sent || []).includes(x)).length;
    return `<button type="button" class="tk-line" data-act="tk-open" data-id="${t.id}">${WAVE}<span class="tk-t">${esc(t.title || autoTitle(t, a))}</span><i class="tk-bar" aria-hidden="true"></i>
      <span class="tk-m num">${t.date === D.today() ? '오늘' : shortDate(t.date)} ${esc(t.at || '')}, ${durLabel(t.dur)}${left ? `, 할 일 ${left}` : ''}</span></button>`;
  }

  /* =====================================================================
     받아쓰기
     ===================================================================== */
  function tkStart(resumeId) {
    if (document.body.classList.contains('jq-voicing') && !TK.on) return toast('회고 말로 쓰기를 먼저 끝내 주세요');
    if (!SR || srOff()) return tkNo(resumeId);
    let t = resumeId && byId(resumeId);
    if (!t) {
      const now = new Date();
      t = { id: D.uid('tk'), date: D.today(), at: D.fromMin(D.nowMin()), title: '', startedAt: now.getTime(), dur: 0, text: '', sent: [], ai: null };
      quiet(s => { (s.talks = s.talks || []).unshift(t); });
    }
    Object.assign(TK, { on: true, id: t.id, done: '', prev: '', fails: 0, base: t.text.replace(/\s+$/, '') });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    closeSheet(true);
    document.body.classList.add('voicing', 'tk-on');
    tkDock(); tkListen(); tkWake(true);
    clearInterval(TK.t.clock); TK.t.clock = setInterval(tkClock, 1000);
    render();
  }
  // 받아쓰기가 없는 브라우저(아이폰 홈 화면 앱 등): 키보드 🎤로 적는 '쓰기 시트'를 엽니다 (v103)
  // · 글 칸이 시트 맨 위 · 시트가 키보드 바로 위까지 꽉 차게 맞춰져서 화면이 따로 밀려 올라가지 않아요
  // · 기록은 첫 글자를 적을 때 만들어요 (빈 기록이 목록에 쌓이지 않게)
  function tkNo(resumeId) {
    const old = resumeId && byId(resumeId);
    const t = old || { id: D.uid('tk'), date: D.today(), at: D.fromMin(D.nowMin()), title: '', startedAt: Date.now(), dur: 0, text: '', sent: [], ai: null };
    let added = !!old;
    openSheet(`${sheetHead(old ? '이어 적기' : '새 대화 기록', `${D.parseD(t.date).getMonth() + 1}월 ${D.parseD(t.date).getDate()}일 ${t.at || ''}`)}
      <p class="tk-kb">키보드의 🎤를 눌러 말해 주세요. 멈추면 🎤를 다시 누르면 이어서 적혀요</p>
      <textarea class="inp tk-wtext" id="tk-text" placeholder="여기에 바로 적거나 키보드 🎤로 받아 적어도 돼요">${esc(t.text)}</textarea>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">닫기</button><button type="button" class="btn btn--primary" id="tk-wdone">정리 보기</button></div>`, el => {
      el.classList.add('tk-sheet', 'tk-write');
      const ta = $('#tk-text', el);
      ta.addEventListener('input', () => {
        t.text = ta.value;
        if (!added && t.text.trim()) { added = true; quiet(s => { (s.talks = s.talks || []).unshift(t); }); }
        if (added) S.save();
      });
      $('#tk-wdone', el).addEventListener('click', () => { if (!t.text.trim()) { closeSheet(); return; } t.text = t.text.trim(); S.save(true); closeSheet(true); render(); openTalk(t.id); });
      const unfit = fitKb(el);
      el._onClose = () => { unfit(); if (added) { if (!t.text.trim()) commit(s => { s.talks = s.talks.filter(x => x.id !== t.id); }); else { S.save(true); render(); } } };
      // 누름 안에서 바로 커서(끝) → 키보드가 올라와 🎤를 바로 누를 수 있게. 화면은 움직이지 않게(preventScroll)
      try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
      const n = ta.value.length; try { ta.setSelectionRange(n, n); } catch (e) { }
    });
    A.srLog('대화 키보드 받아쓰기');
  }
  // 키보드가 올라오면 시트 바닥을 키보드 바로 위에, 높이는 보이는 화면에 꽉 차게 (아이폰이 화면을 밀어 올리는 것 대신)
  function fitKb(el) {
    const vv = window.visualViewport; if (!vv) return () => { };
    const fit = () => {
      if (!el.isConnected) return;
      const kb = window.innerHeight - vv.height > 120;
      const bottom = Math.max(0, window.innerHeight - (vv.offsetTop + vv.height));
      el.style.bottom = kb ? bottom + 'px' : '';
      el.style.height = el.style.maxHeight = kb ? Math.round(vv.height - 8) + 'px' : '';
      el.classList.toggle('kb', kb);
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }
  function tkListen() {
    tkAbort();
    const r = new SR(), mine = f => e => { if (TK.rec === r) f(e); };
    TK.rec = r; TK.started = 0; TK.prev = ''; TK.done = '';
    r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onstart = mine(() => { clearTimeout(TK.t.dog); TK.started = Date.now(); tkState('listen'); });
    r.onresult = mine(tkResult);
    r.onerror = mine(e => tkErr(e.error));
    r.onend = mine(tkEnd);
    tkState('start');
    TK.t.dog = setTimeout(() => { if (TK.rec === r && !TK.started) { tkAbort(); tkState('paused'); toast('마이크가 대답이 없어요. 다시 눌러 이어 받아쓰기를 해 보세요', null, 6000); } }, 5000);
    try { r.start(); A.srLog('대화 start()'); } catch (e) { A.srLog('대화 start() 실패', (e && (e.name || e.message)) || ''); tkAbort(); tkState('paused'); }
  }
  function tkAbort() {
    const r = TK.rec; TK.rec = null; clearTimeout(TK.t.dog);
    if (r) { r.onstart = r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch (e) { } }
  }
  // 결과 목록 → 한 줄 (회고 말로 쓰기와 같은 방식: 앞 결과를 되풀이해 보내는 기기는 바꿔 끼움)
  function join(res) {
    let acc = '';
    for (let i = 0; i < res.length; i++) {
      const t = ((res[i][0] || {}).transcript || '').replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const a = acc.replace(/\s/g, '');
      acc = a && t.replace(/\s/g, '').startsWith(a) ? t : acc ? acc + ' ' + t : t;
    }
    return acc;
  }
  function tkResult(e) {
    const raw = join(e.results), p = TK.prev;
    // 아이폰: 잠깐 쉬면 앞에 들은 말을 버리고 새로 시작할 때가 있어 앞 말을 굳혀 둡니다
    if (p.length >= 8 && raw.length < p.length / 2 && raw.slice(0, 3) !== p.slice(0, 3)) TK.done = (TK.done + ' ' + p).trim();
    TK.prev = raw;
    const now = (TK.done + ' ' + raw).trim();
    TK.text = TK.base && now ? TK.base + ' ' + now : TK.base + now;
    tkWrite(false);
    document.body.classList.add('vo-talk'); clearTimeout(TK.t.talk); TK.t.talk = setTimeout(() => document.body.classList.remove('vo-talk'), 700);
  }
  // 기록에 적기 · 2초마다 저장 (기기가 꺼지거나 앱이 닫혀도 거의 다 남도록)
  function tkWrite(force) {
    const t = byId(TK.id); if (!t) return;
    t.text = TK.text; tkPaintText();
    if (force || Date.now() - TK.saveAt > 2000) { TK.saveAt = Date.now(); S.save(); }
  }
  function tkEnd() {
    TK.rec = null; clearTimeout(TK.t.dog);
    if (!TK.on || TK.st === 'paused') return;
    TK.base = TK.text.replace(/\s+$/, '');   // 지금까지를 굳히고 이어 듣기
    TK.fails = !TK.started || Date.now() - TK.started < 1500 ? TK.fails + 1 : 0;
    if (TK.fails >= 3) { tkPause(); toast('받아쓰기가 자꾸 끊겨요. 눌러서 다시 이어 받아쓰기를 해 보세요', null, 6000); return; }
    tkListen();   // 기기가 듣기를 스스로 끝내면(조용하면 · 아이폰은 1분 안팎) 바로 이어서 듣습니다
  }
  function tkErr(err) {
    if (err === 'aborted' || err === 'no-speech') return;   // 끝(onend)에서 이어 듣습니다
    const msg = srFail(err);   // 권한 · 서비스 막힘은 기억해 두고 다음부터 바로 글 칸(키보드 🎤)으로
    tkPause(); toast(msg || '받아쓰기가 멈췄어요. 눌러서 이어 받아쓰기를 해 보세요', null, 7000);
  }
  function tkPause() {
    if (!TK.on) return;
    tkAbort(); TK.base = TK.text.replace(/\s+$/, '');
    tkState('paused'); tkWrite(true); tkWake(false);
  }
  function tkResume() { if (!TK.on) return; srRetry(); TK.fails = 0; tkListen(); tkWake(true); }
  function tkStop() {
    if (!TK.on) return;
    tkAbort(); tkWake(false);
    clearInterval(TK.t.clock); clearTimeout(TK.t.talk);
    const t = byId(TK.id), id = TK.id;
    Object.assign(TK, { on: false, id: null, st: 'idle', text: '', base: '' });
    document.body.classList.remove('voicing', 'tk-on', 'vo-talk');
    const d = $('.tk-dock:not(.out)'); if (d) { d.classList.add('out'); d.classList.remove('in'); setTimeout(() => d.remove(), 320); }
    if (!t) return render();
    if (!t.text.trim()) { commit(s => { s.talks = s.talks.filter(x => x.id !== id); }); toast('받아 적은 말이 없어 기록을 남기지 않았어요'); return; }
    t.text = t.text.trim();
    commit();
    openTalk(id);
  }
  // 녹음 시간: 실제로 듣는 동안만 셉니다
  function tkDur() { const t = byId(TK.id); return t ? t.dur : 0; }
  function tkClock() {
    if (!TK.on) return;
    const t = byId(TK.id); if (!t) return;
    if (TK.st === 'listen' || TK.st === 'start') t.dur = (t.dur || 0) + 1;
    $$('[data-tk-clock]').forEach(el => { el.textContent = clock(t.dur); });
  }
  // 화면 꺼짐 막기 (아이폰 홈 화면 앱은 iOS 18.4부터). 안 되는 기기는 조용히 넘어갑니다
  async function tkWake(on) {
    try {
      if (on && !TK.wake && navigator.wakeLock && document.visibilityState === 'visible') { TK.wake = await navigator.wakeLock.request('screen'); TK.wake.addEventListener('release', () => { TK.wake = null; }); }
      if (!on && TK.wake) { const w = TK.wake; TK.wake = null; await w.release(); }
    } catch (e) { TK.wake = null; }
  }

  /* ---------- 녹음 카드 (화면 아래 · 다시 그려도 그대로) ---------- */
  function tkDock() {
    let d = $('.tk-dock:not(.out)'); if (d) return d;
    d = document.createElement('div');
    d.className = 'tk-dock'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', '대화 녹음');
    d.innerHTML = `<div class="tk-head"><i class="tk-dot" aria-hidden="true"></i><b>녹음 중</b><span class="num" data-tk-clock>0:00</span></div>
      <p class="tk-txt" aria-live="off"></p>
      <div class="vo-bot"><button type="button" class="vo-st" data-act="tk-resume"><span class="vo-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="vo-msg"></span></button>
        <button type="button" class="ibtn" data-act="tk-pause" aria-label="잠시 멈추기"><svg class="ico24" viewBox="0 0 24 24"><path d="M9 6.5v11M15 6.5v11"/></svg></button>
        <button type="button" class="vo-go" data-act="tk-stop"><span>끝내고 정리</span><i class="vo-gi n">${ICON.stop}</i></button></div>`;
    document.body.append(d);
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));
    document.body.style.setProperty('--vo-h', d.offsetHeight + 'px');
    return d;
  }
  function tkState(s) {
    TK.st = s;
    const d = $('.tk-dock:not(.out)'); if (!d) return;
    d.dataset.st = s;
    $('.vo-msg', d).textContent = TK_MSG[s] || '';
    $('[data-act=tk-pause]', d).hidden = s === 'paused';
    $('.tk-head b', d).textContent = s === 'paused' ? '멈춤' : '녹음 중';
  }
  function tkPaintText() {
    const d = $('.tk-dock:not(.out)'); if (!d) return;
    const p = $('.tk-txt', d), s = TK.text;
    p.textContent = s ? (s.length > 160 ? '…' + s.slice(-160) : s) : '말하면 여기에 글로 적혀요';
    p.classList.toggle('ph', !s);
  }

  /* =====================================================================
     대화 기록 보기 · 정리
     ===================================================================== */
  function openTalk(id, edit, kb) {   // kb = 키보드 🎤 받아쓰기로 연 경우(아이폰 · 받아쓰기 없는 곳): 글 칸 위에 안내
    const t = byId(id); if (!t) return;
    const a = analyze(t.text), sent = t.sent || [];
    const sec = (title, body, sub) => body ? `<section class="tk-blk"><h5>${title}${sub ? `<small>${sub}</small>` : ''}</h5>${body}</section>` : '';
    const list = arr => `<ul class="tk-ul">${arr.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`;
    const todo = a.todos.length ? `<div class="tk-todos">${a.todos.map((s, i) => { const on = sent.includes(s);
      return `<div class="tk-todo" data-on="${on}"><span>${esc(s)}</span><button type="button" class="btn btn--sm ${on ? 'btn--ghost' : 'btn--tint'}" data-tk-todo="${i}" ${on ? 'disabled' : ''}>${on ? '담음' : '메모로'}</button></div>`; }).join('')}</div>` : '';
    openSheet(`${sheetHead(t.title || autoTitle(t, a), `${D.parseD(t.date).getMonth() + 1}월 ${D.parseD(t.date).getDate()}일 ${t.at || ''} · ${durLabel(t.dur)} · ${a.chars.toLocaleString('ko-KR')}자`)}
      <p class="tk-save" id="tk-save" role="status" aria-live="polite"><i aria-hidden="true"></i><span></span></p>
      <div class="stack tk-detail">
        ${t.ai && t.ai.text ? sec('AI 요약', `<p class="tk-ai">${esc(t.ai.text)}</p>`, esc(t.ai.model || '')) : ''}
        ${a.keys.length ? `<div class="chips tk-keys" aria-label="자주 나온 말">${a.keys.map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>` : ''}
        ${sec('핵심 문장', a.key.length ? list(a.key) : '')}
        ${sec('결정된 것', a.decide.length ? list(a.decide) : '')}
        ${sec('할 일 후보', todo, '누르면 오늘 메모에 담겨요')}
        ${sec('날짜 · 숫자', a.facts.length ? `<div class="chips">${a.facts.map(f => `<span class="chip">${esc(f)}</span>`).join('')}</div>` : '')}
        ${!a.key.length && !a.decide.length && !a.todos.length ? '<p class="muted">아직 정리할 만큼 글이 많지 않아요. 아래 받아 적은 글을 고치거나 더 이어서 녹음해 보세요.</p>' : ''}
        <div class="fld"><label for="tk-title">제목</label><input class="inp" id="tk-title" value="${esc(t.title)}" placeholder="${esc(autoTitle(t, a))}" autocomplete="off" enterkeyhint="done"></div>
        <details class="more tk-full" ${edit ? 'open' : ''}><summary>받아 적은 글 전체 · 고치기</summary>
          ${kb ? '<p class="tk-kb">키보드의 🎤를 눌러 말해 주세요. 멈추면 🎤를 다시 누르면 이어서 적혀요</p>' : ''}
          <textarea class="inp" id="tk-text" rows="10" ${edit ? 'data-af' : ''} placeholder="여기에 바로 적거나 키보드 🎤로 받아 적어도 돼요">${esc(t.text)}</textarea>
          <p class="muted">고치는 대로 바로 저장돼요. 정리는 다시 열면 새로 뽑아요</p></details>
      </div>
      <div class="sh-foot"><button type="button" class="ibtn" id="tk-del" aria-label="이 기록 지우기"><svg class="ico24" viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg></button>
        <button type="button" class="ibtn" id="tk-copy" aria-label="정리와 전체 글 복사"><svg class="ico24" viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg></button>
        <button type="button" class="btn btn--line" id="tk-more">${SR && !srOff() ? ICON.mic.replace('ico24', 'ico24 s16') + '이어 녹음' : '이어 적기'}</button>
        <button type="button" class="btn btn--primary" id="tk-done">완료</button></div>`, el => {
      el.classList.add('tk-sheet');
      // 고친 내용은 바로 기록에 넣고 저장(기기 0.25초 · 클라우드 1.5초 뒤). 위 줄에 '저장 중…' → '저장됨 · 동기화됨'
      let editAt = 0;
      const paint = () => {
        const p = $('#tk-save', el); if (!p) return;
        const busy = Date.now() - editAt < 700 || S.status === 'busy';
        const [k, msg] = busy ? ['busy', '저장 중…'] : S.status === 'cloud' ? ['ok', '저장됨 · 동기화됨'] : S.status === 'offline' ? ['ok', '이 기기에 저장됨 · 연결되면 동기화'] : S.status === 'full' || S.status === 'denied' ? ['warn', '이 기기에 저장됨 · 동기화 안 됨'] : ['ok', '이 기기에 저장됨'];
        p.dataset.s = k; $('span', p).textContent = msg;
      };
      const save = () => { editAt = Date.now(); S.save(); paint(); setTimeout(paint, 750); };
      paint(); clearInterval(TK.t.paint); TK.t.paint = setInterval(() => { if (!el.isConnected) return clearInterval(TK.t.paint); paint(); }, 500);
      $('#tk-title', el).addEventListener('input', e => { t.title = e.target.value.trim(); const h = $('#sheet-title', el); if (h) h.textContent = t.title || autoTitle(t, a); save(); });
      $('#tk-title', el).addEventListener('blur', () => render());   // 오늘 카드 목록 제목도 바로
      $('#tk-title', el).addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
      $('#tk-text', el).addEventListener('input', e => { t.text = e.target.value; save(); });
      $$('[data-tk-todo]', el).forEach(b => b.addEventListener('click', () => {
        const s = a.todos[+b.dataset.tkTodo]; if (!s || (t.sent || []).includes(s)) return;
        quiet(st => { D.getDay(D.today()).notes.push({ id: D.uid('n'), at: D.fromMin(D.nowMin()), type: 'memo', text: '할 일 · ' + s, src: { t: 'talk', ref: t.id } }); (t.sent = t.sent || []).push(s); });
        b.disabled = true; b.textContent = '담음'; b.classList.replace('btn--tint', 'btn--ghost'); b.closest('.tk-todo').dataset.on = 'true';
        toast('오늘 메모에 담았어요');
      }));
      $('#tk-copy', el).addEventListener('click', async () => {
        const out = [t.title || autoTitle(t, a), `${t.date} ${t.at || ''}`, '', ...(a.key.length ? ['핵심', ...a.key.map(s => '· ' + s), ''] : []), ...(a.decide.length ? ['결정', ...a.decide.map(s => '· ' + s), ''] : []), ...(a.todos.length ? ['할 일', ...a.todos.map(s => '· ' + s), ''] : []), '전체', t.text].join('\n');
        try { await navigator.clipboard.writeText(out); toast('정리와 전체 글을 복사했어요'); } catch (e) { const d = $('.tk-full', el); d.open = true; $('#tk-text', el).select(); toast('복사가 막혀 있어 전체 글을 선택해 두었어요'); }
      });
      $('#tk-more', el).addEventListener('click', () => { S.save(true); closeSheet(true); tkStart(t.id); });
      $('#tk-done', el).addEventListener('click', () => { S.save(true); closeSheet(); render(); toast(S.adapter ? '저장했어요 · 다른 기기에도 곧 반영돼요' : '이 기기에 저장했어요'); });
      $('#tk-del', el).addEventListener('click', () => { closeSheet(); confirmBox('대화 기록 지우기', `'${t.title || autoTitle(t, a)}' 기록과 받아 적은 글을 지워요.`, '지우기', () => { const b = snapshot(); commit(s => { s.talks = s.talks.filter(x => x.id !== t.id); }); toast('대화 기록을 지웠어요', () => restore(b)); }, true); });
    });
  }
  A.analyzeTalk = analyze;   // 다른 화면(리포트 · AI 요약)에서 쓸 수 있게

  Object.assign(acts, {
    'tk-rec': () => TK.on ? tkStop() : tkStart(),
    'tk-stop': () => tkStop(),
    'tk-pause': () => tkPause(),
    'tk-resume': () => { if (TK.on && TK.st === 'paused') tkResume(); },
    'tk-focus': () => { const d = $('.tk-dock:not(.out)'); if (d && TK.st === 'paused') tkResume(); },
    'tk-open': el => { closeSheet(true); openTalk(el.dataset.id); },
    'tk-all': () => openTalks(),
    'tk-sheet': () => openTalks(),
    // v104: 목록 줄 오른쪽 휴지통 → 바로 지우고 '되돌리기'를 잠깐 띄워요 (시트는 그대로, 목록만 다시)
    'tk-del': el => { const id = el.dataset.id; if (!byId(id)) return; const b = snapshot(); commit(s => { s.talks = s.talks.filter(x => x.id !== id); }); openTalks(); toast('대화 기록을 지웠어요', () => { restore(b); openTalks(); }); }
  });
  // 화면이 꺼지거나 다른 앱으로 가면 기기가 받아쓰기를 끊습니다 → 지금까지 저장하고 멈춤으로. 돌아오면 눌러서 이어 받아쓰기
  document.addEventListener('visibilitychange', () => {
    if (!TK.on) return;
    if (document.hidden) { tkPause(); }
    else if (TK.st === 'paused') toast('화면이 꺼져 받아쓰기가 멈췄어요. 아래 카드를 눌러 이어 받아쓰기를 해 주세요', null, 6000);
  });
  window.addEventListener('pagehide', () => { if (TK.on) { tkAbort(); const t = byId(TK.id); if (t) { t.text = TK.text || t.text; S.save(true); } } });
  // 앱을 다시 열었을 때 녹음 중이던 기록이 비어 있으면 치웁니다
  setTimeout(() => { const s = st(); if (s && s.talks && s.talks.some(t => !t.text || !t.text.trim())) { s.talks = s.talks.filter(t => (t.text && t.text.trim()) || t.id === TK.id); S.save(); } }, 1500);
})();
