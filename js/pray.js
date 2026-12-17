/* DAY BY DAY · 빠른 바 + 기도 타이머 (v247)
   ① 빠른 바: 오늘 화면에서 'AI INSIGHT' 카드가 머리줄 밑으로 지나가면, 머리줄 아래에 작은 어두운 바가 붙어 따라와요.
      [AI insight · 채움 막대 · nn% 100%] + 단추 3개 (1 인사이트 쓰기 · 2 기도 · 3 일정 추가). 왼쪽을 누르면 카드로 올라가요.
      기도하는 중에는 어느 화면에서든 바가 보이고, 왼쪽이 [기도 중 mm:ss · 오늘 n/목표분]으로 바뀌어요.
   ② 기도 타이머: 집중 타이머와 비슷하지만 '남은 시간'이 아니라 '기도한 시간'을 세요(목표를 넘겨도 계속).
      · 오늘 목표(분)는 settings.prayGoal (기본 30) · 기록은 그날 day.pray = [{ id, at:'HH:MM'(시작), min }]
      · 도는 중인 타이머는 state.pray = { startAt, pausedAt, pausedMs, date } (다른 기기에서도 이어서 보임)
      · 화면이 꺼져도 시각으로 계산하므로 그대로 흘러요 (기도 중엔 화면 켜 두기를 하지 않아요) */
(function () {
  const { D, st, ui, acts, esc, $, $$, commit, openSheet, sheetHead, confirmBox, toast, dateLabel } = A;
  const GOALS = [10, 20, 30, 60];
  const goal = () => Math.max(1, +(st().settings.prayGoal) || 30);
  const p2 = n => String(n).padStart(2, '0');
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + p2(m) : p2(m)) + ':' + p2(s % 60); };
  const elapsed = t => t ? Math.max(0, (t.pausedAt || Date.now()) - t.startAt - (t.pausedMs || 0)) : 0;
  const recMin = date => ((st().days[date] || {}).pray || []).reduce((a, x) => a + (x.min || 0), 0);
  // 오늘 기도한 분(기록 + 지금 도는 것). 도는 타이머가 그날 것일 때만 더해요
  const totalMs = date => { const t = st().pray; return recMin(date) * 60000 + (t && t.date === date ? elapsed(t) : 0); };
  const pctOf = date => Math.min(100, Math.round(totalMs(date) / (goal() * 600)));
  const minTxt = ms => Math.floor(ms / 60000);

  /* ---------- 아이콘 (시안 main.svg 의 연필 · 달력을 그대로, 가운데는 기도 = 십자) ---------- */
  const IC_PEN = '<svg viewBox="292.5 17.5 10 10" aria-hidden="true"><path d="M296.122 25.9985H302V27H293V24.8739L297.95 19.9167L300.071 22.0428L296.122 25.9985ZM298.657 19.2087L299.717 18.1466C299.811 18.0527 299.938 18 300.071 18C300.204 18 300.331 18.0527 300.425 18.1466L301.839 19.5627C301.933 19.6566 301.985 19.7839 301.985 19.9167C301.985 20.0495 301.933 20.1768 301.839 20.2707L300.778 21.3332L298.657 19.2087Z"/></svg>';
  const IC_PRAY = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M4.35 0h1.3v2.6H8.3v1.3H5.65V10h-1.3V3.9H1.7V2.6h2.65z"/></svg>';
  const IC_CAL = '<svg viewBox="349.5 16.5 11 11" aria-hidden="true"><path d="M351.751 17.8987H358.189C359.156 17.8987 359.94 18.6825 359.94 19.6498V25.4982C359.94 26.1097 359.44 26.61 358.828 26.61H351.112C350.5 26.61 350 26.1097 350 25.4982V19.6498C350 18.6825 350.784 17.8987 351.751 17.8987Z" opacity=".72"/><path d="M351.112 17.8987H358.828C359.44 17.8987 359.94 18.399 359.94 19.0105V20.1001H350V19.0105C350 18.399 350.5 17.8987 351.112 17.8987Z"/><path d="M352.991 17.0369C353.308 17.0369 353.569 17.2982 353.569 17.615V18.1932H352.413V17.615C352.413 17.2982 352.674 17.0369 352.991 17.0369Z"/><path d="M356.949 17.0369C357.266 17.0369 357.527 17.2982 357.527 17.615V18.1932H356.371V17.615C356.371 17.2982 356.632 17.0369 356.949 17.0369Z"/></svg>';
  const PLAY = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';
  const PAUSE = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';
  const STOP = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  const XS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';

  const MIC = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25"/><path d="M3.25 7.5a4.75 4.75 0 0 0 9.5 0M8 12.25v2"/></svg>';
  const MODES = [['voice', '육성 기도'], ['silent', '묵도']];
  const modeOf = () => st().settings.prayMode === 'voice' ? 'voice' : 'silent';
  const modeName = m => m === 'voice' ? '육성 기도' : '묵도';

  /* ---------- 기도 (v251 · 시안 111 · 222) ----------
     오늘 화면: 회색 한 줄 [✝ 오늘 기도 목표 · 작은 막대 · n분 기도 | 30 min · 상세]
     상세 시트: [기도 | 짧은 기도라도 전심으로 · 기도문 도움 받기] → 큰 막대 · n분 기도 | 30 min · 연필
       연필을 누르면 아래에 '오늘 기도 목표' 줄이 열리고, 고르면 저절로 닫혀요 → 기도 방식 → 시작 → 기록 줄들 */
  const IC_CROSS = '<svg class="pr-cross" viewBox="0 0 8 12" aria-hidden="true"><path d="M4 .5v11M1 4.2h6"/></svg>';
  const IC_EDIT = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.12 10.5H10v1H1V9.37L5.95 4.42l2.12 2.12zM6.66 3.71l1.06-1.06a.5.5 0 0 1 .71 0l1.41 1.41a.5.5 0 0 1 0 .71L8.78 5.83z"/></svg>';
  // 'HH:MM' → '오후 1:30'
  const ampm = at => { const [h, m] = String(at || '').split(':').map(Number); if (isNaN(h)) return esc(at || ''); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${p2(m || 0)}`; };
  const minOf = g => g >= 60 && g % 60 === 0 ? [g / 60, 'h'] : [g, 'min'];
  // n분 기도 | 30 min (카드 · 시트가 같이 씀)
  const stat = (date, big) => { const [n, u] = minOf(goal()); return `<span class="pr-st num"><span class="pr-done"><b data-pray="tot">${minTxt(totalMs(date))}</b>분 기도</span><i class="pr-bar-sep" aria-hidden="true"></i><span class="pr-goalv${big ? ' is-big' : ''}"><b>${n}</b> ${u}</span></span>`; };
  /* 기록 (v262): 위 줄 [오후 1:30~ · 1분 기도 · 육성 ····· ✦ 기도문으로 | ×] + 아래 기도 내용(길어지면 줄이 늘어나요)
     '기도문으로'는 적은 내용이 있을 때만 · 누를 때만 그 내용으로 도움 받은 기도문을 만들어요 (비용 · 상한은 기도문 도움과 같음) */
  function recRow(date, x) {
    const has = !!String(x.note || '').trim(), ai = A.aiCore, kept = !!(x.bid && book().some(b => b.id === x.bid));
    return `<li class="pr-rec" data-id="${x.id}"><div class="pr-rh"><span class="pr-at num">${ampm(x.at)}~</span><i class="pr-dot" aria-hidden="true"></i><b class="num">${x.min}분 기도</b>${x.mode === 'voice' ? `<span class="pr-md pr-md--i" data-m="voice" role="img" aria-label="육성 기도" title="육성 기도">${MIC}</span>` : ''}
        <span class="pr-ra"><button type="button" class="pr-mk pr-mk--me" data-act="pray-rec-save" data-date="${date}" data-id="${x.id}" aria-pressed="${kept}"${has ? '' : ' hidden'}>${kept ? IC_CHK + '담았어요' : IC_BOOK + '내 기도문'}</button><button type="button" class="pr-mk" data-act="pray-rec-ai" data-date="${date}" data-id="${x.id}"${has ? '' : ' hidden'}>${ai ? ai.SPARK : ''}도움 받기</button><i class="pr-bar-sep" aria-hidden="true"${has ? '' : ' hidden'}></i>
        <button type="button" class="pr-del" data-act="pray-del" data-date="${date}" data-id="${x.id}" aria-label="${ampm(x.at)} ${x.min}분 기록 지우기">${XS}</button></span></div>
      <textarea class="pr-note" data-date="${date}" data-id="${x.id}" rows="1" placeholder="어떤 기도를 드렸는지 적어 두세요" aria-label="${ampm(x.at)} 기도 내용" maxlength="500" enterkeyhint="done" autocomplete="off">${esc(x.note || '')}</textarea></li>`;
  }
  // 기도 내용 칸: 글 길이만큼 높이를 맞춰요
  const grow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  const growAll = () => $$('.pr-note').forEach(grow);
  // 연필을 누르면 열리는 '오늘 기도 목표' 줄 (고르면 닫힘 · 시계는 돌려서 고르기)
  function goalRow(g) {
    if (!ui.prayGoalOpen) return '';
    return `<div class="pr-grow"><span class="pr-gl">오늘 <b>기도 목표</b></span>
        <div class="pr-gseg" role="group" aria-label="오늘 기도 목표">${GOALS.map(m => `<button aria-pressed="${g === m}" data-act="pray-goal" data-m="${m}">${m}분</button>`).join('')}${custom(g)}</div>
        <i class="pr-bar-sep" aria-hidden="true"></i><button type="button" class="pr-gx" data-act="pray-goal-open" aria-label="목표 닫기">${XS}</button></div>
      ${ui.prayGoalEdit ? picker(g) : ''}`;
  }
  function body(date) {
    const t = st().pray, on = !!(t && t.date === date), run = on && !t.pausedAt, isT = date === D.today();
    const g = goal(), done = totalMs(date) >= g * 60000;
    const list = ((st().days[date] || {}).pray || []);
    const recs = list.length ? `<ul class="pr-recs" aria-label="기도 기록">${list.slice().reverse().map(x => recRow(date, x)).join('')}</ul>` : '';
    const top = `<div class="pr-top"><span class="pr-big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctOf(date)}"><i data-pray="bar" style="--v:${pctOf(date)}%"></i></span>${stat(date, true)}
        ${isT ? `<button type="button" class="pr-pen" data-act="pray-goal-open" aria-pressed="${!!ui.prayGoalOpen}" aria-label="오늘 기도 목표 바꾸기" title="기도 목표">${IC_EDIT}</button>` : ''}</div>
      <span class="pr-badge" data-pray="ok"${done ? '' : ' hidden'}>오늘 목표를 채웠어요</span>
      ${isT ? goalRow(g) : ''}<hr class="pr-hr pr-hr--soft">`;   // v252: 막대 줄 아래 옅은 선 (목표 · 진행 ↔ 기도 방식 · 시작)
    if (on) {
      const voice = t.mode === 'voice', lis = !!VO.rec;
      return `<div class="pray pr-on" data-run="${run}">${top}
        <div class="pr-face" role="timer" aria-live="off"><span class="pr-clk num" data-pray="clk">${clock(elapsed(t))}</span><span class="pr-stt"><i class="pulse" aria-hidden="true"></i>${run ? modeName(t.mode) + ' 중' : '잠시 멈춤'}</span></div>
        ${voice ? `<div class="pr-voice" data-on="${lis}"><button type="button" class="pr-mic" data-act="pray-mic" aria-pressed="${lis}" aria-label="${lis ? '받아쓰기 멈추기' : '받아쓰기 시작'}">${MIC}</button>
          <p class="pr-vt" id="pr-vt">${t.text ? esc(t.text) : `<span class="pr-vh">${lis ? '듣고 있어요…' : '마이크를 누르면 기도를 글로 받아 적어요'}</span>`}</p></div>` : ''}
        <div class="pr-acts"><button class="btn btn--tint" data-act="pray-pause">${run ? '일시정지' : '다시 시작'}</button><button class="btn btn--primary" data-act="pray-stop">끝내고 기록</button><button class="btn btn--ghost" data-act="pray-cancel">취소</button></div>
        ${recs ? '<hr class="pr-hr">' + recs : ''}
      </div>`;
    }
    const md = modeOf();
    return `<div class="pray">${top}
        ${isT ? `<div class="pr-mode"><span>기도 방식</span><div class="seg" role="group" aria-label="기도 방식">${MODES.map(([k, n]) => `<button aria-pressed="${md === k}" data-act="pray-mode" data-m="${k}">${n}</button>`).join('')}</div></div>
        <button class="btn btn--tint btn--block pr-go" data-act="pray-start">${modeName(md)} 시작</button>` : ''}
        ${recs ? (isT ? '<hr class="pr-hr">' : '') + recs : (isT ? '' : '<p class="muted">이날은 기도 기록이 없어요</p>')}
      </div>`;
  }
  // 목표 직접 정하기: 네 칸 옆 시계 단추 → 타임피커. 네 칸에 없는 분이면 그 단추가 'n분'으로 눌린 채 보여요
  const IC_SET = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2 1.3"/></svg>';
  const custom = g => { const own = !GOALS.includes(g); return `<button class="pr-own" aria-pressed="${own}"${ui.prayGoalEdit ? ' data-on="true"' : ''} data-act="pray-goal-edit" aria-label="목표 직접 정하기${own ? ' · 지금 ' + g + '분' : ''}" title="직접 정하기">${own ? g + '분' : IC_SET}</button>`; };
  /* 기도문 도움 받기 (v252)
     ① 내 기도 메모: 기도 순서 · 늘 드리는 제목을 직접 적어 두는 칸 (settings.prayMemo · 동기화)
     ② AI 기도문: 누를 때만 불러요(비용 · 월 상한). 적은 '오늘 무엇을 위해'와 내 기도 메모 · 기도 제목 · 오늘 말씀 장절 ·
        최근 기도 기록 한 줄들을 보내 짧은 기도문과 기도 포인트를 받아요. 성경 본문은 만들어 넣지 않고 장절만 (앱 원칙).
        결과는 그날 day.prayAi 에 · 금액은 오늘 day.aiLog(kind 'prayai') */
  const PRAY_SCHEMA = { type: 'object', additionalProperties: false, required: ['prayer', 'points', 'refs'], properties: {
    prayer: { type: 'string', description: '따라 드릴 수 있는 기도문. 200–450자, 2–4문단, 하나님께 직접 말하는 1인칭 기도' },
    points: { type: 'array', items: { type: 'string' }, description: '이어서 스스로 기도할 짧은 포인트 2–4개 (각 30자 안)' },
    refs: { type: 'array', items: { type: 'string' }, description: '함께 묵상할 말씀 장절 0–2개 (예: 빌립보서 4:6-7). 본문 인용 금지' } } };
  const PRAY_SYS = `당신은 'DAY BY DAY' 안에서 한 사람(개혁주의 신학을 지향하는 그리스도인)의 기도를 돕는 동반자예요.
그가 적은 '오늘 무엇을 위해 기도할지', 자기 기도 메모, 기도 제목, 오늘 말씀 장절, 최근 기도 기록을 읽고 오늘 따라 드릴 짧은 기도문을 써요.
- 하나님께 직접 드리는 1인칭 기도로 써요. '주님', '하나님 아버지'처럼 부르고, 예수 그리스도의 이름으로 마쳐요.
- 찬양 · 회개 · 감사 · 간구가 자연스럽게 흐르되 형식을 드러내지 않아요. 기록에 나온 구체적인 사람 · 일 · 마음을 담아요.
- 성경 본문을 만들어 인용하지 마세요. 말씀은 장절만 refs 에 적어요(예: 시편 23:1). 확실하지 않으면 비워요.
- 번영 신학 · 막연한 위로 · 설교조를 피하고, 하나님의 주권과 은혜를 신뢰하는 말로 써요. 판단하거나 숙제를 주지 않아요.
- 개인 정보를 되풀이해 늘어놓지 말고 기도에 필요한 만큼만 써요.
` ;
  const PRAY_BUSY = { on: 0 };
  function prayInput(T, what) {
    const s = st(), c = A.aiCore.cfg(), d = s.days[T] || {}, L = [];
    L.push(`# 오늘 (${T})\n무엇을 위해: ${what || '(적지 않음 · 아래 기록으로 짐작해 주세요)'}\n기도 방식: ${modeName(modeOf())}`);
    L.push('# 내 기도 순서\n' + actsOf().map(([k, v]) => `- ${k}: ${v}`).join('\n'));
    if (String(s.settings.prayMemo || '').trim()) L.push('# 내 기도 메모\n' + String(s.settings.prayMemo).trim().slice(0, 1500));
    const ps = (s.faith.prayers || []).filter(p => p.status === 'praying').slice(0, 10);
    if (ps.length) L.push('# 기도 제목 (기도 중)\n' + ps.map(p => `- ${p.title}${p.detail ? ' · ' + p.detail : ''}`).join('\n'));
    if (d.verse && d.verse.book) L.push('# 오늘 말씀 장절\n' + (A.verseRef ? A.verseRef(d.verse) : ''));
    const recs = []; Object.keys(s.days).sort().slice(-14).forEach(k => ((s.days[k] || {}).pray || []).forEach(x => { if (x.note) recs.push(`- ${k} ${x.min}분: ${x.note}`); }));
    if (recs.length) L.push('# 최근 기도 기록\n' + recs.slice(-10).join('\n'));
    if (String(c.about || '').trim()) L.push('# 이 사람에 대해 (짧게 참고)\n' + String(c.about).trim().slice(0, 800));
    return L.join('\n\n');
  }
  async function runPrayAi(force) {
    const ai = A.aiCore; if (!ai) return;
    const c = ai.cfg(), key = ai.getKey(c.provider), T = D.today();
    if (!c.on) return ai.askOn();
    if (!key) { A.closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (PRAY_BUSY.on) return;
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (!force && Math.round(ai.spentMonth() * ai.fxOf()) >= ai.capWon()) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${ai.capWon().toLocaleString('ko-KR')}을 넘었어요. 그래도 기도문 하나만 만들까요? (수십 원)`, '그래도 만들기', () => { openPray(); ui.prayHelp = true; paintHelp(); runPrayAi(true); });
    const w = $('#pr-what'), what = w ? w.value.trim() : String(ui.prayWhat || '').trim();
    ui.prayWhat = what;
    PRAY_BUSY.on = Date.now(); paintHelp();
    try {
      const opt = { schema: PRAY_SCHEMA, effort: 'medium', max: 6000, ms: 120000, name: 'prayer_help' };
      const sys = PRAY_SYS + '\n' + ai.KO_STYLE.replace(/~습니다\/~입니다/g, '기도에 맞는 말투');
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), sys, prayInput(T, what), opt) : await ai.callClaude(key, ai.modelOf(c), sys, prayInput(T, what), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { at: Date.now(), what, model: r.model, provider: c.provider, usage: r.usage, prayer: tx(o.prayer),
        points: (Array.isArray(o.points) ? o.points : []).map(tx).filter(Boolean).slice(0, 4), refs: (Array.isArray(o.refs) ? o.refs : []).map(tx).filter(Boolean).slice(0, 2) };
      if (!res.prayer) throw new ai.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      PRAY_BUSY.on = 0;
      commit(() => { const d = D.getDay(T), u = ai.logCost(d, r, 'prayai'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; const it = bookItem(T, res); res.bid = it.id; book().unshift(it); d.prayAi = res; });
      paintHelp();
    } catch (e) {
      PRAY_BUSY.on = 0; paintHelp();
      toast(e instanceof ai.AiErr ? e.message : '만들지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('기도문 도움', e);
    }
  }
  const paintHelp = () => { const h = $('#pray-help'); if (h) h.innerHTML = helpBox(); const b = $('.pr-helpb'); if (b) b.setAttribute('aria-pressed', !!ui.prayHelp); foldTick(); };
  /* 접기 바 (v255): 도움 패널이 길어 시트를 내려 읽는 동안, 패널 머리가 위로 지나가면 시트 위에 얇은 바가 붙어요 → 눌러서 바로 접기 */
  function foldTick() {
    const sh = $('.app-sheet'), w = $('.pr-sh'), h = $('#pray-help .pr-help'); if (!sh || !w || $('#pb-sh')) return;
    let on = false;
    if (ui.prayHelp && h) { const t = sh.getBoundingClientRect().top, r = h.getBoundingClientRect(); on = r.top < t - 4 && r.bottom > t + 72; }
    if (w.dataset.fold !== String(on)) { w.dataset.fold = on; $$('.ph-fold button', w).forEach(f => { f.tabIndex = on ? 0 : -1; }); }
  }
  function helpBox() {
    if (!ui.prayHelp) return '';
    const s = st(), x = (s.days[D.today()] || {}).prayAi, ai = A.aiCore, busy = PRAY_BUSY.on;
    const ps = (s.faith.prayers || []).filter(p => p.status === 'praying').slice(0, 12);
    const out = x ? `<div class="pa-box"><div class="pa-h">${ai ? ai.SPARK : ''}<span>도움 받은 기도문</span>${x.what ? `<em>${esc(x.what)}</em>` : ''}<button type="button" class="pa-x" data-act="pray-ai-clear" aria-label="도움 받은 기도문 지우기">${XS}</button></div>
        <div class="pa-t">${String(x.prayer).split(/\n{1,}/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}</div>
        ${x.points.length ? `<p class="pr-hl">이어서 기도할 것</p><ul class="pr-tps">${x.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        ${x.refs.length ? `<p class="pr-refs">함께 볼 말씀 · ${x.refs.map(esc).join(' · ')}</p>` : ''}
        ${ai && x.usd != null ? `<p class="pr-cost">이번 기도문 ${ai.money(x.usd)} · 이번 달 ${ai.money(ai.spentMonth())}</p>` : ''}
        ${x.bid ? '<p class="pr-cost"><button type="button" class="pa-kept" data-act="pb-book">모아보기에 담았어요<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.75 2L6.75 5l-3 3"/></svg></button></p>' : ''}</div>` : '';
    // AI 기도문 | 내 기도문 (v256): 모아보기와 같은 흐름. 받은 것 · 쓴 것 모두 모아보기에 쌓여요
    const tab = ui.prayTab === 'me' ? 'me' : 'ai', B = book(), nAi = B.filter(b => b.ai).length, nMe = B.length - nAi;
    const tabs = `<div class="pb-seg ph-tab" role="tablist" aria-label="기도문">${[['ai', '도움 받은 기도문', nAi], ['me', '내 기도문', nMe]].map(([k, l, n]) => `<button type="button" role="tab" data-act="pray-tab" data-t="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${l}<span class="num">${n}</span></button>`).join('')}</div>`;
    const meHtml = `<div class="ph-me"><input class="inp" id="ph-title" maxlength="60" value="${esc(ui.prayMeT || '')}" placeholder="제목 (비워도 돼요)" aria-label="내 기도문 제목" autocomplete="off">
        <textarea class="inp" id="ph-text" rows="6" placeholder="드린 기도, 늘 드리는 기도문을 적어 두세요" aria-label="내 기도문">${esc(ui.prayMeX || '')}</textarea>
        <div class="ph-me-f">${nMe ? `<button type="button" class="pa-kept" data-act="pb-book" data-f="me">내 기도문 ${nMe}개 보기<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.75 2L6.75 5l-3 3"/></svg></button>` : '<span></span>'}<button type="button" class="btn btn--tint pr-aib" data-act="pray-me-save">모아보기에 저장</button></div></div>`;
    const acts = actsOf(), ed = ui.prayEdit || '';
    // 칸 머리: 이름 + 오른쪽 '고치기 / 완료' (v253: 고칠 수 있다는 게 보이게)
    const head = (k, lbl, forId) => `<div class="ph-h">${forId ? `<label class="ph-l" for="${forId}">${lbl}</label>` : `<span class="ph-l">${lbl}</span>`}${k ? `<button type="button" class="ph-e" data-act="pray-edit" data-k="${k}" aria-pressed="${ed === k}">${ed === k ? '완료' : IC_EDIT + '고치기'}</button>` : ''}</div>`;
    const actsHtml = ed === 'acts'
      ? `<ol class="ph-list ph-edit">${acts.map(([k, v], i) => `<li><input class="inp pr-ak" data-i="${i}" data-f="0" value="${esc(k)}" maxlength="6" aria-label="${i + 1}번째 순서 이름" autocomplete="off"><input class="inp pr-av" data-i="${i}" data-f="1" value="${esc(v)}" maxlength="40" aria-label="${esc(k)} 설명" autocomplete="off"></li>`).join('')}</ol>`
      : `<ol class="ph-list ph-acts">${acts.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ol>`;
    const topicsHtml = ed === 'topics'
      ? `<ul class="ph-list ph-edit">${ps.map(p => `<li><input class="inp pr-tp" data-id="${p.id}" value="${esc(p.title)}" maxlength="80" aria-label="기도 제목" autocomplete="off"><button type="button" class="ph-x" data-act="pray-tp-del" data-id="${p.id}" aria-label="${esc(p.title)} 지우기">${XS}</button></li>`).join('')}
          <li><input class="inp pr-tp-new" id="pr-tp-new" maxlength="80" placeholder="새 기도 제목" aria-label="새 기도 제목" enterkeyhint="done" autocomplete="off"><button type="button" class="ph-add" data-act="pray-tp-add">더하기</button></li></ul>`
      : ps.length ? `<ul class="ph-list ph-tps">${ps.map(p => `<li>${esc(p.title)}</li>`).join('')}</ul>` : '<p class="ph-empty">아직 기도 제목이 없어요. 고치기를 눌러 더해 보세요.</p>';
    return `<div class="ph-fold-w"><div class="ph-fold"><button type="button" class="ph-fold-l" data-act="pray-help-fold" tabindex="-1" aria-label="기도문 도움 접기">기도문 도움</button><button type="button" class="ph-fold-b" data-act="pb-book" tabindex="-1" title="기도문 모아보기" aria-label="기도문 모아보기">${IC_BOOK}</button><i class="ph-fold-sep" aria-hidden="true"></i><button type="button" class="ph-fold-r" data-act="pray-help-fold" tabindex="-1" aria-label="기도문 도움 접기">접기<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.75L6 4.25l3.5 3.5"/></svg></button></div></div><div class="pr-help">
      <section class="ph-sec">${head('acts', '기도 순서')}${actsHtml}</section>
      <section class="ph-sec">${head('topics', '기도 제목')}${topicsHtml}</section>
      <section class="ph-sec">${head('', '내 기도 메모', 'pr-memo')}<textarea class="inp pr-memo" id="pr-memo" rows="3" placeholder="오늘 마음에 둔 기도, 늘 드리는 제목을 적어 두세요">${esc(s.settings.prayMemo || '')}</textarea></section>
      <section class="ph-sec ph-ai">${tabs}${tab === 'me' ? meHtml : `<div class="pr-ask"><input class="inp" id="pr-what" maxlength="200" value="${esc(ui.prayWhat || '')}" placeholder="무엇을 위해 기도할까요? (비워도 돼요)" aria-label="오늘 무엇을 위해 기도할까요" enterkeyhint="go" autocomplete="off">
        <button type="button" class="btn btn--tint pr-aib" data-act="pray-ai"${busy ? ' disabled' : ''}>${ai ? ai.SPARK : ''}<span>${busy ? '쓰는 중…' : x ? '다시 쓰기' : '만들기'}</span></button></div>
      ${out}`}</section>
    </div>`;
  }
  // 기도 순서: 이름 · 설명을 눌러 바로 고쳐요 (settings.prayActs · 비우면 처음 문구로)
  const ACTS0 = [['찬양', '하나님이 어떤 분이신지 고백해요'], ['회개', '오늘 돌이킬 것을 솔직히 아뢰어요'], ['감사', '받은 은혜를 하나씩 세어요'], ['간구', '나와 이웃의 필요를 맡겨요']];
  const actsOf = () => { const a = st().settings.prayActs; return ACTS0.map((d, i) => [(a && a[i] && a[i][0]) || d[0], (a && a[i] && a[i][1]) || d[1]]); };
  document.addEventListener('change', e => {
    const el = e.target; if (!el.matches || !el.matches('.pr-ak,.pr-av')) return;
    const a = actsOf(), i = +el.dataset.i, f = +el.dataset.f, v = el.value.trim();
    a[i][f] = v || ACTS0[i][f]; if (!v) el.value = ACTS0[i][f];
    st().settings.prayActs = a; A.S.save();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.pr-ak,.pr-av')) { e.preventDefault(); e.target.blur(); } });
  // 기도 제목 (신앙 탭 '기도 중'과 같은 목록): 고치기 · 더하기 · 지우기
  document.addEventListener('change', e => {
    const el = e.target; if (!el.matches || !el.matches('.pr-tp')) return;
    const p = (st().faith.prayers || []).find(x => x.id === el.dataset.id), v = el.value.trim(); if (!p) return;
    if (!v) { el.value = p.title; return; }
    p.title = v; A.S.save();
  });
  function addTopic() {
    const i = $('#pr-tp-new'), v = i ? i.value.trim() : ''; if (!v) { if (i) i.focus(); return; }
    st().faith.prayers = st().faith.prayers || [];
    st().faith.prayers.unshift({ id: D.uid('r'), title: v, detail: '', cat: '', createdAt: D.today(), status: 'praying' });
    commit(null); paintHelp(); requestAnimationFrame(() => { const n = $('#pr-tp-new'); if (n) n.focus(); });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches) return;
    if (e.target.matches('#pr-tp-new')) { e.preventDefault(); addTopic(); }
    else if (e.target.matches('.pr-tp')) { e.preventDefault(); e.target.blur(); }
  });
  // 내 기도 메모: 칸에서 나가면 저장
  document.addEventListener('change', e => { if (e.target.id === 'pr-memo') { const v = e.target.value.trim(); if (v) st().settings.prayMemo = v; else delete st().settings.prayMemo; A.S.save(); } });
  document.addEventListener('input', e => { const id = e.target.id; if (id === 'pr-what') ui.prayWhat = e.target.value; else if (id === 'ph-title') ui.prayMeT = e.target.value; else if (id === 'ph-text') ui.prayMeX = e.target.value; });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'pr-what') { e.preventDefault(); runPrayAi(); } });
  /* ---------- 기도문 모아보기 (v255) ----------
     faith.prayBook = [{ id, d:'YYYY-MM-DD', at, ai, title, text, points?, refs? }] (최신이 앞 · 동기화)
     · AI 기도문은 만들 때마다 저절로 담겨요(AI 태그). 오늘 상자에서 지워도 모아보기에는 남아요.
     · 내가 쓴 기도문은 '직접 쓰기'로 담고, 고치기 · 지우기(되돌리기) · 복사 */
  const IC_BOOK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1.5h6.5a1.5 1.5 0 0 1 1.5 1.5v7.5H3.5A1.5 1.5 0 0 1 2 9z"/><path d="M2 9a1.5 1.5 0 0 1 1.5-1.5H10M4.5 4h3"/></svg>';
  const IC_CHK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.25l2.25 2.25L9.5 3.75"/></svg>';
  const book = () => { const f = st().faith; return f.prayBook || (f.prayBook = []); };
  const bookItem = (d, x) => ({ id: D.uid('pb'), d, at: x.at || Date.now(), ai: true, title: x.what || '', text: x.prayer, points: x.points || [], refs: x.refs || [] });
  // 모아보기 전에 만든 AI 기도문(그날 day.prayAi)도 한 번 담아요
  function bookSync() {
    const s = st(); let n = 0;
    Object.keys(s.days).forEach(k => { const x = (s.days[k] || {}).prayAi; if (x && x.prayer && !x.bid) { const it = bookItem(k, x); book().push(it); x.bid = it.id; n++; } });
    if (n) { book().sort((a, b) => (b.at || 0) - (a.at || 0)); A.S.save(); }
  }
  const BK_F = [['all', '전체'], ['ai', '도움 받은'], ['me', '내 기도문']];
  const firstLine = t => String(t || '').trim().split(/\n/)[0].slice(0, 40);
  function bookForm(it) {
    return `<div class="pb-form"><input class="inp" id="pb-title" maxlength="60" value="${esc(it ? it.title : '')}" placeholder="제목 (비워도 돼요)" aria-label="기도문 제목" autocomplete="off">
      <textarea class="inp" id="pb-text" rows="7" placeholder="기도문을 적어 두세요" aria-label="기도문">${esc(it ? it.text : '')}</textarea>
      <div class="pb-fa"><button type="button" class="btn btn--line" data-act="pb-cancel">취소</button><button type="button" class="btn btn--primary" data-act="pb-save" data-id="${it ? it.id : ''}">저장</button></div></div>`;
  }
  function bookHtml() {
    const L = book(), f = ui.bookF || 'all', ed = ui.bookEdit || '', op = ui.bookOpen || '';
    const cnt = { all: L.length, ai: L.filter(x => x.ai).length, me: L.filter(x => !x.ai).length };
    const list = L.filter(x => f === 'all' || (f === 'ai' ? x.ai : !x.ai));
    const item = x => {
      if (ed === x.id) return `<li class="pb-it" data-open="true">${bookForm(x)}</li>`;
      const open = op === x.id, t = x.title || firstLine(x.text);
      return `<li class="pb-it" data-open="${open}">
        <button type="button" class="pb-top" data-act="pb-open" data-id="${x.id}" aria-expanded="${open}">
          <span class="pb-meta">${x.ai ? '<span class="badge info pb-tag">AI</span>' : '<span class="badge pb-tag">내 기도문</span>'}<span class="num">${esc(dateLabel(x.d, { noWd: true }))}</span></span>
          <b class="pb-t">${esc(t)}</b>
          <span class="pb-tx">${open ? String(x.text || '').trim().split(/\n+/).filter(Boolean).map(q => `<span>${esc(q.trim())}</span>`).join('') : esc(String(x.text || '').trim().replace(/\s+/g, ' '))}</span></button>
        ${open ? `<div class="pb-more">
          ${(x.points || []).length ? `<p class="pb-l">이어서 기도할 것</p><ul class="ph-list ph-tps">${x.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          ${(x.refs || []).length ? `<p class="pb-refs">함께 볼 말씀 · ${x.refs.map(esc).join(' · ')}</p>` : ''}
          <div class="pb-acts"><button type="button" data-act="pb-copy" data-id="${x.id}">복사</button><button type="button" data-act="pb-edit" data-id="${x.id}">고치기</button><button type="button" data-act="pb-del" data-id="${x.id}">지우기</button></div></div>` : ''}</li>`;
    };
    const empty = !L.length ? '<p class="pb-empty">아직 담긴 기도문이 없어요.<br>도움 받은 기도문은 받을 때마다 여기 모이고, 내 기도문은 직접 쓰기로 담을 수 있어요.</p>'
      : !list.length ? `<p class="pb-empty">${f === 'ai' ? '도움 받은 기도문이 아직 없어요.' : '직접 쓴 기도문이 아직 없어요.'}</p>` : '';
    return `<div class="pr-head"><button type="button" class="pb-back" data-act="pb-back" aria-label="기도로 돌아가기"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5L4 6l3.5 3.5"/></svg></button><h4>기도문 모아보기</h4><i class="pr-bar-sep" aria-hidden="true"></i><span class="pr-sub num">${L.length}개</span>
        <button type="button" class="pr-helpb" data-act="pb-new" aria-pressed="${ed === 'new'}">직접 쓰기</button></div>
      <div class="pb-seg" role="group" aria-label="보기">${BK_F.map(([k, l]) => `<button type="button" data-act="pb-f" data-f="${k}" aria-pressed="${f === k}">${l}<span class="num">${cnt[k]}</span></button>`).join('')}</div>
      ${ed === 'new' ? bookForm(null) : ''}
      ${list.length ? `<ul class="pb-list">${list.map(item).join('')}</ul>` : empty}`;
  }
  const paintBook = () => { const b = $('#pb-sh'); if (b) b.innerHTML = bookHtml(); };
  function openBook() {
    bookSync(); ui.bookEdit = ''; ui.bookOpen = '';
    openSheet(`<div class="pr-sh pb-sh" id="pb-sh">${bookHtml()}</div>`);
  }
  function bookSave(id) {
    const t = $('#pb-title'), x = $('#pb-text'), title = t ? t.value.trim() : '', text = x ? x.value.trim() : '';
    if (!text) { toast('기도문을 적어 주세요'); if (x) x.focus(); return; }
    let it = id && book().find(b => b.id === id);
    if (it) { it.title = title; it.text = text; it.edited = Date.now(); }
    else { it = { id: D.uid('pb'), d: D.today(), at: Date.now(), ai: false, title, text }; book().unshift(it); if (ui.bookF === 'ai') ui.bookF = 'all'; }
    commit(null); ui.bookEdit = ''; ui.bookOpen = it.id; paintBook(); toast('기도문을 저장했어요');
  }
  const sheetTop = T => `<div class="pr-head"><h4>기도</h4><i class="pr-bar-sep" aria-hidden="true"></i><span class="pr-sub">${T === D.today() ? '짧은 기도라도 전심으로' : esc(dateLabel(T))}</span>
      <button type="button" class="pr-bookb" data-act="pb-book" title="기도문 모아보기" aria-label="기도문 모아보기${book().length ? ' · ' + book().length + '개' : ''}">${IC_BOOK}<span>모아보기</span></button>
      <button type="button" class="pr-helpb" data-act="pray-help" aria-pressed="${!!ui.prayHelp}">기도문 도움 받기</button></div>`;
  // 오늘 화면: 회색 한 줄 카드. 누르면(상세) 기도 시트
  A.prayCard = function (date, day) {
    const t = st().pray, isT = date === D.today(), on = !!(t && t.date === date);
    if (!isT && !(day.pray || []).length && !on) return '';
    const lab = on ? `<span class="pc-l pc-run" data-run="${!t.pausedAt}"><i class="pulse" aria-hidden="true"></i><b class="num" data-pray="clk">${clock(elapsed(t))}</b></span>`
      : `<span class="pc-l">${IC_CROSS}${isT ? '오늘' : '이날'} <b>기도 목표</b></span>`;
    return `<section class="sec" id="pray-live" aria-labelledby="h-pray"><header><h2 id="h-pray">기도</h2></header>
      <button type="button" class="pr-card" data-act="pray-open" data-date="${date}" data-on="${on}" aria-label="기도 ${minTxt(totalMs(date))}분 · 목표 ${goal()}분${on ? ' · 기도하는 중' : ''}. 상세 열기">
        ${lab}<span class="pc-bar" aria-hidden="true"><i data-pray="bar" style="--v:${pctOf(date)}%"></i></span>${stat(date)}<span class="pc-more">상세</span>
      </button></section>`;
  };
  /* 신앙 › 기도 탭 (v269): 오늘 화면에서 드린 기도 기록(day.pray)을 날짜별로 · 모아서 봐요
     A.prayDay(date) = 그날 막대 · n분 기도 | 목표 + 기록 줄(시트와 같은 줄 · 내용 고치기 · 내 기도문 · 도움 받기 · 지우기)
     A.prayDays()   = 기록이 있는 날 [{ date, list, min }] 최신 날이 위 (모아보기) */
  A.prayDay = function (date) {
    const list = ((st().days[date] || {}).pray || []);
    if (!list.length) return '';
    requestAnimationFrame(growAll);
    return `<div class="pray fa-pray"><ul class="pr-recs" aria-label="기도 기록">${list.slice().reverse().map(x => recRow(date, x)).join('')}</ul></div>`;
  };
  // v271: 막대 · n분 기도 | 목표 · 단추를 한 줄로 (막대는 짧게, 숫자는 카드 크기)
  A.prayRow = (date, btn) => `<div class="pray fa-prow"><span class="pr-big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctOf(date)}" aria-label="기도 목표 채움"><i data-pray="bar" style="--v:${pctOf(date)}%"></i></span>${stat(date)}${btn || ''}</div>`;
  A.prayDays = () => { const s = st(); return Object.keys(s.days).filter(k => (s.days[k].pray || []).length).sort().reverse().map(k => { const list = s.days[k].pray; return { date: k, list, min: list.reduce((a, x) => a + (x.min || 0), 0) }; }); };
  A.prayAmpm = ampm; A.prayMic = MIC;
  // 시트: 오늘 화면 카드 · 빠른 바의 기도 단추
  function openPray(date) {
    const T = date || D.today();
    ui.prayGoalOpen = false; ui.prayGoalEdit = false; ui.prayEdit = ""; bookSync();
    openSheet(`<div class="pr-sh">${sheetTop(T)}<div id="pray-help">${helpBox()}</div><div id="pray-sh" data-date="${T}">${body(T)}</div></div>`, el => { if (VO.rec) paintVoice(); el.addEventListener('scroll', foldTick, { passive: true }); requestAnimationFrame(growAll); });
  }
  // 상태가 바뀌면 화면 · 열린 시트를 다시 그려요
  function refresh() {
    commit(null);
    const sh = $('#pray-sh'); if (sh) { sh.innerHTML = body(sh.dataset.date || D.today()); growAll(); }
    tick();
  }

  /* ---------- 동작 ---------- */
  function start() {
    const T = D.today();
    if (st().pray) return;
    st().pray = { startAt: Date.now(), pausedAt: null, pausedMs: 0, date: T, mode: modeOf(), text: '' };
    ui.prayHit = totalMs(T) >= goal() * 60000;   // 이미 채운 날이면 '목표 채움' 알림을 다시 띄우지 않게
    refresh();
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) { }
  }
  function pause() {
    const t = st().pray; if (!t) return;
    if (!t.pausedAt) micOff();
    if (t.pausedAt) { t.pausedMs += Date.now() - t.pausedAt; t.pausedAt = null; } else t.pausedAt = Date.now();
    refresh();
  }
  function stop() {
    micOff();
    const t = st().pray; if (!t) return;
    const ms = elapsed(t), min = Math.round(ms / 60000);
    const d = D.getDay(t.date || D.today());
    if (min >= 1) {
      const at = new Date(t.startAt);
      const rec = { id: D.uid('p'), at: p2(at.getHours()) + ':' + p2(at.getMinutes()), min, mode: t.mode || 'silent' };
      if ((t.text || '').trim()) rec.note = t.text.trim();   // 육성 기도: 받아 적은 글이 그 기록의 한 줄이 돼요
      (d.pray = d.pray || []).push(rec); ui.prayNew = rec.id;
      d.prayGoal = goal();   // 그날의 목표를 함께 남겨 두면, 나중에 목표를 바꿔도 지난 날은 그대로 보여요
    }
    st().pray = null;
    refresh();
    toast(min >= 1 ? `${min}분 기도를 기록했어요 · 오늘 ${recMin(d.date)}분` : '1분이 안 돼서 기록하지 않았어요');
    // 방금 남긴 기록의 한 줄 칸으로 (묵도면 어떤 기도였는지 바로 적게)
    if (min >= 1 && ui.prayNew) requestAnimationFrame(() => { const i = $(`#pray-sh .pr-note[data-id="${ui.prayNew}"]`); ui.prayNew = null; if (i && !i.value) i.focus(); });
  }
  function cancel() {
    const t = st().pray; if (!t) return;
    const ms = elapsed(t);
    micOff();
    if (ms < 60000) { st().pray = null; refresh(); return; }
    confirmBox('이번 기도를 지울까요?', `${clock(ms)} 동안의 기도 시간이 기록되지 않아요.`, '지우기', () => { st().pray = null; refresh(); }, true);
  }
  function del(date, id) {
    const d = D.getDay(date), i = (d.pray || []).findIndex(x => x.id === id); if (i < 0) return;
    const [x] = d.pray.splice(i, 1);
    refresh();
    toast(`${x.at} ${x.min}분 기록을 지웠어요`, () => { const dd = D.getDay(date); (dd.pray = dd.pray || []).splice(i, 0, x); refresh(); });
  }
  /* ---------- 목표 타임피커 (v249): 시간 0–5 · 분 0–55(5분 단위)를 돌려서 골라요 ---------- */
  const PK_H = 36;
  const goalTxt = m => m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분';
  function picker(g) {
    g = Math.round(g / 5) * 5;
    const col = (k, n, step, sel) => `<div class="pk-col" data-k="${k}" tabindex="0" aria-label="${k === 'h' ? '시간' : '분'}">${Array.from({ length: n }, (_, i) => `<span data-v="${i * step}"${i * step === sel ? ' data-sel' : ''}>${i * step}</span>`).join('')}</div>`;
    return `<div class="pr-pick" role="group" aria-label="오늘 기도 목표 고르기"><div class="pk-cols">${col('h', 6, 1, Math.min(5, Math.floor(g / 60)))}<span class="pk-u">시간</span>${col('m', 12, 5, g % 60)}<span class="pk-u">분</span></div>
      <div class="pk-acts"><button class="btn btn--ghost btn--sm" type="button" data-act="pray-goal-edit">취소</button><button class="btn btn--tint btn--sm" type="button" data-act="pray-goal-set">정하기</button></div></div>`;
  }
  function pickInit(root) {
    $$('.pk-col', root).forEach(c => {
      const s = $('[data-sel]', c); if (s) c.scrollTop = [...c.children].indexOf(s) * PK_H;
      c.addEventListener('scroll', () => { const i = Math.round(c.scrollTop / PK_H); [...c.children].forEach((x, j) => x.toggleAttribute('data-sel', j === i)); }, { passive: true });
      c.addEventListener('click', e => { const x = e.target.closest('[data-v]'); if (x) c.scrollTo({ top: [...c.children].indexOf(x) * PK_H, behavior: 'smooth' }); });
      c.addEventListener('keydown', e => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); c.scrollBy({ top: e.key === 'ArrowUp' ? -PK_H : PK_H, behavior: 'smooth' }); });
    });
  }
  const pickVal = root => $$('.pk-col', root).reduce((a, c) => { const x = c.children[Math.round(c.scrollTop / PK_H)]; return a + (x ? +x.dataset.v * (c.dataset.k === 'h' ? 60 : 1) : 0); }, 0);

  /* ---------- 육성 기도 받아쓰기 (v249): 마이크는 직접 눌러요. 소리는 저장하지 않고 글만 남겨요 ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const VO = { rec: null, interim: '' };
  function paintVoice() {
    const el = $('#pr-vt'), t = st().pray; if (!el || !t) return;
    const txt = (t.text || '') + (VO.interim ? (t.text ? ' ' : '') + VO.interim : '');
    el.innerHTML = txt ? esc(txt) : `<span class="pr-vh">${VO.rec ? '듣고 있어요…' : '마이크를 누르면 기도를 글로 받아 적어요'}</span>`;
    const box = el.closest('.pr-voice'); if (box) box.dataset.on = !!VO.rec;
    const b = $('.pr-mic'); if (b) { b.setAttribute('aria-pressed', !!VO.rec); b.setAttribute('aria-label', VO.rec ? '받아쓰기 멈추기' : '받아쓰기 시작'); }
    el.scrollTop = el.scrollHeight;
  }
  function micOff() { const r = VO.rec; VO.rec = null; VO.interim = ''; if (r) try { r.stop(); } catch (e) { } paintVoice(); }
  function micOn() {
    const t = st().pray; if (!t) return;
    if (!SR) return toast('이 기기에서는 받아쓰기를 쓸 수 없어요');
    if (t.pausedAt) { t.pausedMs += Date.now() - t.pausedAt; t.pausedAt = null; refresh(); }
    const r = new SR(); r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true;
    r.onresult = e => {
      let fin = '', mid = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript; else mid += x[0].transcript; }
      const p = st().pray; if (!p) return;
      if (fin.trim()) { p.text = ((p.text || '') + ' ' + fin.trim()).trim(); A.S.save(); }
      VO.interim = mid.trim(); paintVoice();
    };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('마이크 권한을 허용해 주세요'); };
    r.onend = () => { if (VO.rec === r) { VO.rec = null; VO.interim = ''; paintVoice(); } };   // 기기가 스스로 멈추면 다시 누르면 이어 적어요
    try { r.start(); VO.rec = r; paintVoice(); } catch (e) { toast('받아쓰기를 시작하지 못했어요. 다시 눌러 주세요'); }
  }
  // 기록 한 줄 적기: 칸에서 나가거나 엔터를 누르면 저장 (다시 그리지 않아 커서가 튀지 않아요)
  document.addEventListener('change', e => {
    const i = e.target.closest && e.target.closest('.pr-note'); if (!i) return;
    const x = ((st().days[i.dataset.date] || {}).pray || []).find(r => r.id === i.dataset.id); if (!x) return;
    const v = i.value.trim(); if (v) x.note = v; else delete x.note;
    const it = x.bid && book().find(b => b.id === x.bid); if (it && v) { it.text = v; it.edited = Date.now(); }   // 담아 둔 내 기도문도 같이 고쳐요
    A.S.save();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.pr-note')) { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('input', e => {
    const i = e.target; if (!i.matches || !i.matches('.pr-note')) return;
    grow(i); const li = i.closest('.pr-rec'), has = !!i.value.trim();
    if (li) $$('.pr-mk, .pr-ra .pr-bar-sep', li).forEach(b => { b.hidden = !has; });
  });
  /* ---------- 빠른 바 연필: 빠른 메모 · 아이디어 바로 적기 (v249) ----------
     오늘 화면 '빠른 메모 · 아이디어'와 같은 곳(오늘 day.notes)에 저장하고, 종류(메모 · 아이디어 · 통찰)도 그 칸과 같이 써요 */
  function openMemo() {
    const ty = ui.memoType || 'memo';
    const chip = (k, n) => `<button type="button" class="chip" data-act="memo-type" data-t="${k}" aria-pressed="${ty === k}">${n}</button>`;
    openSheet(`${sheetHead('빠른 메모 · 아이디어', '떠오른 생각을 바로 적어요 · 오늘 기록에 들어가요')}
      <form class="qm-form" data-form="qmemo"${ty === 'todo' ? ' data-todo' : ''}><textarea class="inp qm-ta" name="t" rows="4" placeholder="떠오른 생각 · 깨달은 것" aria-label="빠른 메모" data-af></textarea>${A.todoFields ? A.todoFields() : ''}
        <div class="chips" role="group" aria-label="메모 종류">${chip('memo', '메모')}${chip('todo', '할 일')}${chip('idea', '아이디어')}${chip('insight', '통찰 (성장 기록에도)')}</div>
        <button class="btn btn--primary btn--block" type="submit">저장</button></form>`,
      sh => { const t = ty === 'todo' ? $('[name=tt]', sh) : $('textarea', sh); setTimeout(() => t && t.focus(), 80); });
  }
  A.forms.qmemo = f => {
    const text = f.t.value.trim(); if (!text) { f.t.focus(); return; }
    const type = ui.memoType || 'memo', T = D.today();
    A.closeSheet();
    commit(s => { D.getDay(T).notes.push({ id: D.uid('n'), at: D.fromMin(D.nowMin()), type, text }); if (type === 'insight') s.growth.insights.unshift({ id: D.uid('i'), date: T, text, tag: '' }); });
    toast(type === 'insight' ? '통찰을 적었어요 · 성장 기록에도 넣었어요' : type === 'idea' ? '아이디어를 적었어요' : '메모를 적었어요');
  };
  Object.assign(acts, {
    'pray-open': el => openPray(el.dataset.date),
    'pray-mode': el => { st().settings.prayMode = el.dataset.m; refresh(); },
    'pray-mic': () => VO.rec ? micOff() : micOn(),
    'pray-goal-set': () => {
      const pk = $('#pray-sh .pr-pick') || $('.pr-pick'), m = pk ? pickVal(pk) : 0;
      if (m < 5) return toast('5분 이상으로 골라 주세요');
      ui.prayGoalEdit = false; ui.prayGoalOpen = false; st().settings.prayGoal = m; refresh();
      toast(`오늘 기도 목표를 ${goalTxt(m)}으로 정했어요`);
    },
    'pray-start': () => start(),
    'pray-pause': () => pause(),
    'pray-stop': () => stop(),
    'pray-cancel': () => cancel(),
    'pray-del': el => del(el.dataset.date, el.dataset.id),
    'pray-goal': el => { ui.prayGoalEdit = false; ui.prayGoalOpen = false; st().settings.prayGoal = +el.dataset.m; refresh(); toast(`오늘 기도 목표를 ${goalTxt(+el.dataset.m)}으로 정했어요`); },
    'pray-goal-open': () => { ui.prayGoalOpen = !ui.prayGoalOpen; ui.prayGoalEdit = false; refresh(); },
    'pray-help': () => { ui.prayHelp = !ui.prayHelp; paintHelp(); },
    'pray-help-fold': () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      ui.prayHelp = false; paintHelp(); const sh = $('.app-sheet'); if (sh) sh.scrollTo({ top: 0, behavior: 'smooth' });
    },
    'pray-ai': () => runPrayAi(),
    // 기록 → 내 기도문으로 (AI 없이 그대로 모아보기에). 담은 뒤 다시 누르면 모아보기 '내 기도문'
    'pray-rec-save': el => {
      const x = ((st().days[el.dataset.date] || {}).pray || []).find(r => r.id === el.dataset.id); if (!x) return;
      if (x.bid && book().some(b => b.id === x.bid)) { ui.bookF = 'me'; return openBook(); }
      const i = $(`.pr-note[data-id="${x.id}"]`), note = String(i ? i.value : x.note || '').trim(); if (!note) return;
      x.note = note; const it = { id: D.uid('pb'), d: el.dataset.date, at: Date.now(), ai: false, title: '', text: note, rec: x.id };
      book().unshift(it); x.bid = it.id; commit(null);
      el.setAttribute('aria-pressed', 'true'); el.innerHTML = IC_CHK + '담았어요';
      paintHelp(); toast('내 기도문으로 모아보기에 담았어요', () => { const L = book(), k = L.indexOf(it); if (k >= 0) L.splice(k, 1); delete x.bid; commit(null); refresh(); paintHelp(); });
    },
    // 기록 한 줄 → 도움 받은 기도문 (누를 때만)
    'pray-rec-ai': el => {
      const i = $(`.pr-note[data-id="${el.dataset.id}"]`), x = ((st().days[el.dataset.date] || {}).pray || []).find(r => r.id === el.dataset.id);
      const note = String(i ? i.value : (x && x.note) || '').trim(); if (!note) return;
      if (x && x.note !== note) { x.note = note; A.S.save(); }
      if (!$('#pray-help')) openPray();   // 신앙 › 기도 탭에서 누르면 기도 시트를 열고 그 안에서 만들어요
      ui.prayHelp = true; ui.prayTab = 'ai'; ui.prayWhat = note.slice(0, 200); paintHelp();
      const sec = $('.ph-ai'); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      runPrayAi();
    },
    'pb-book': el => { if (el && el.dataset && el.dataset.f) ui.bookF = el.dataset.f; openBook(); },
    'pray-tab': el => { ui.prayTab = el.dataset.t; paintHelp(); },
    'pray-me-save': () => {
      const t = $('#ph-title'), x = $('#ph-text'), title = t ? t.value.trim() : '', text = x ? x.value.trim() : '';
      if (!text) { toast('기도문을 적어 주세요'); if (x) x.focus(); return; }
      book().unshift({ id: D.uid('pb'), d: D.today(), at: Date.now(), ai: false, title, text });
      ui.prayMeT = ''; ui.prayMeX = ''; commit(null); paintHelp();
      toast('내 기도문을 모아보기에 담았어요', null, 3000);
    },
    'pb-back': () => openPray(),
    'pb-f': el => { ui.bookF = el.dataset.f; ui.bookOpen = ''; if (ui.bookEdit !== 'new') ui.bookEdit = ''; paintBook(); },
    'pb-open': el => { ui.bookOpen = ui.bookOpen === el.dataset.id ? '' : el.dataset.id; paintBook(); },
    'pb-new': () => { ui.bookEdit = ui.bookEdit === 'new' ? '' : 'new'; paintBook(); if (ui.bookEdit) requestAnimationFrame(() => { const x = $('#pb-text'); if (x) x.focus(); }); },
    'pb-edit': el => { ui.bookEdit = el.dataset.id; paintBook(); requestAnimationFrame(() => { const x = $('#pb-text'); if (x) x.focus(); }); },
    'pb-cancel': () => { ui.bookEdit = ''; paintBook(); },
    'pb-save': el => bookSave(el.dataset.id),
    'pb-copy': el => {
      const x = book().find(b => b.id === el.dataset.id); if (!x) return;
      const txt = (x.title ? x.title + '\n\n' : '') + x.text;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('기도문을 복사했어요'), () => toast('복사하지 못했어요'));
      else toast('여기서는 복사할 수 없어요');
    },
    'pb-del': el => {
      const L = book(), i = L.findIndex(b => b.id === el.dataset.id); if (i < 0) return;
      const [x] = L.splice(i, 1); commit(null); paintBook();
      toast('기도문을 지웠어요', () => { book().splice(i, 0, x); commit(null); paintBook(); });
    },
    'pray-edit': el => { const k = el.dataset.k; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); ui.prayEdit = ui.prayEdit === k ? '' : k; paintHelp(); },
    'pray-tp-add': () => addTopic(),
    'pray-tp-del': el => {
      const L = st().faith.prayers || [], i = L.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
      const [x] = L.splice(i, 1); commit(null); paintHelp();
      toast(`'${x.title.slice(0, 16)}' 기도 제목을 지웠어요`, () => { (st().faith.prayers = st().faith.prayers || []).splice(i, 0, x); commit(null); paintHelp(); });
    },
    'pray-ai-clear': () => { const d = D.getDay(D.today()); if (!d.prayAi) return; const x = d.prayAi; delete d.prayAi; commit(null); paintHelp(); toast('도움 받은 기도문을 지웠어요', () => { D.getDay(D.today()).prayAi = x; commit(null); paintHelp(); }); },
    'pray-goal-edit': () => {
      ui.prayGoalEdit = !ui.prayGoalEdit; refresh();
      if (ui.prayGoalEdit) requestAnimationFrame(() => { const pk = $('#pray-sh .pr-pick'); if (pk) pickInit(pk); });
    },
    // 빠른 바
    'qb-top': () => { const c = $('.aifill'); if (st().pray && (!c || ui.view !== 'today')) return openPray(); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    'qb-write': () => openMemo(),   // 1 인사이트 쓰기 (v249): 오늘 '빠른 메모 · 아이디어'에 바로 적는 시트
    'qb-pray': () => openPray(),
    'qb-ev': () => acts['ev-new']({ dataset: { date: D.today() } })
  });

  /* ---------- 빠른 바 ---------- */
  let bar = null;
  function ensureBar() {
    if (bar && bar.isConnected) return bar;
    const w = document.createElement('div'); w.className = 'qbar-w'; w.id = 'qbar';
    w.innerHTML = `<div class="qbar" role="toolbar" aria-label="빠른 바">
      <button type="button" class="qb-main" data-act="qb-top"><span class="qb-ins"><b class="qb-h"><em>AI</em> insight</b><i class="qb-bar" aria-hidden="true"><i></i></i><span class="qb-pct num"><b></b><span>100%</span></span></span>
        <span class="qb-pr"><i class="qb-dot" aria-hidden="true"></i><b class="qb-h">기도</b><span class="qb-clk num"></span><span class="qb-tot num"></span></span></button>
      <span class="qb-btns"><button type="button" class="qb-b" data-act="qb-write" aria-label="빠른 메모 · 아이디어 적기" title="빠른 메모 · 아이디어">${IC_PEN}</button><button type="button" class="qb-b qb-b--pray" data-act="qb-pray" aria-label="기도" title="기도">${IC_PRAY}</button><button type="button" class="qb-b" data-act="qb-ev" aria-label="일정 추가" title="일정 추가">${IC_CAL}</button></span>
    </div>`;
    const top = $('.main > .topbar'); if (!top) return null;
    top.after(w);
    return (bar = w);
  }
  function tick() {
    const b = ensureBar(); if (!b) return;
    const t = st().pray, T = D.today();
    // 오늘 화면: AI INSIGHT 카드가 머리줄(과 집중 띠) 밑으로 지나가면 보여요. 기도 중이면 어느 화면이든
    const c = ui.view === 'today' ? $('.aifill') : null;
    const lim = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 56) + (document.body.classList.contains('focusing') ? 56 : 0);
    const past = !!c && c.getBoundingClientRect().bottom < lim + 8;
    const show = past || !!t;
    if (b.dataset.on !== String(show)) { b.dataset.on = show; $('.qbar', b).inert = !show; }
    b.dataset.pray = !!t;
    if (!show) return;
    if (c) {
      const day = D.getDay(A.homeDate()), f = A.fillStat(A.homeDate(), day);
      $('.qb-bar i', b).style.setProperty('--v', f.pct + '%');
      $('.qb-pct b', b).textContent = f.pct + '%';
    }
    $('.qb-ins', b).hidden = !!t; $('.qb-pr', b).hidden = !t;
    if (t) {
      const run = !t.pausedAt;
      b.dataset.run = run;
      $('.qb-clk', b).textContent = clock(elapsed(t));
      $('.qb-tot', b).textContent = `오늘 ${minTxt(totalMs(t.date))}/${goal()}분`;
      $('.qb-main', b).setAttribute('aria-label', `기도 ${run ? '중' : '멈춤'} ${clock(elapsed(t))}, 오늘 ${minTxt(totalMs(t.date))}분 · 목표 ${goal()}분. 눌러서 기도 열기`);
    } else $('.qb-main', b).setAttribute('aria-label', `AI 인사이트 채움 ${$('.qb-pct b', b).textContent}. 눌러서 카드로 가기`);
    // 기도 카드 · 시트의 숫자
    if (t) {
      const ms = totalMs(t.date), ok = ms >= goal() * 60000;
      $$('[data-pray=clk]').forEach(el => el.textContent = clock(elapsed(t)));
      $$('[data-pray=tot],[data-pray=min]').forEach(el => el.textContent = minTxt(ms));
      $$('[data-pray=bar]').forEach(el => el.style.setProperty('--v', pctOf(t.date) + '%'));
      $$('[data-pray=ok]').forEach(el => el.hidden = !ok);
      if (ok && !ui.prayHit && t.date === T) { ui.prayHit = true; toast(`오늘 기도 목표 ${goal()}분을 채웠어요`); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) { } }
    }
  }
  A.tickPray = tick;
  let raf = 0;
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); }, { passive: true });
  window.addEventListener('resize', () => tick());
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
  // 화면을 다시 그리거나(오늘 ↔ 다른 화면) 다른 기기 변경이 들어오면 바로 맞춰요
  const view = $('#view'); if (view) new MutationObserver(() => tick()).observe(view, { childList: true });
  A.S.on(() => setTimeout(tick, 0));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
})();
