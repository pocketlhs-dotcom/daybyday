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
  // 기록 한 줄: 오후 1:30~ 1분 기도 | 기도 내용 (적으면 바로 저장) ×
  function recRow(date, x) {
    return `<li class="pr-rec"><span class="pr-at num">${ampm(x.at)}~</span><b class="num">${x.min}분 기도</b>${x.mode === 'voice' ? '<span class="pr-md" data-m="voice">육성</span>' : ''}<i class="pr-bar-sep" aria-hidden="true"></i>
      <input class="pr-note" data-date="${date}" data-id="${x.id}" value="${esc(x.note || '')}" placeholder="기도 내용을 입력하세요" aria-label="${ampm(x.at)} 기도 내용 한 줄" maxlength="200" enterkeyhint="done" autocomplete="off">
      <button type="button" class="pr-del" data-act="pray-del" data-date="${date}" data-id="${x.id}" aria-label="${ampm(x.at)} ${x.min}분 기록 지우기">${XS}</button></li>`;
  }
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
      ${isT ? goalRow(g) : ''}`;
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
  // 기도문 도움 받기: 기도 순서(찬양 · 회개 · 감사 · 간구)와 신앙 탭의 '기도 중' 제목을 펼쳐 보여요 (AI 없이)
  const ACTS = [['찬양', '하나님이 어떤 분이신지 고백해요'], ['회개', '오늘 돌이킬 것을 솔직히 아뢰어요'], ['감사', '받은 은혜를 하나씩 세어요'], ['간구', '나와 이웃의 필요를 맡겨요']];
  function helpBox() {
    if (!ui.prayHelp) return '';
    const ps = (st().faith.prayers || []).filter(p => p.status === 'praying').slice(0, 8);
    return `<div class="pr-help"><ol class="pr-acts4">${ACTS.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('')}</ol>
      ${ps.length ? `<p class="pr-hl">기도 제목</p><ul class="pr-tps">${ps.map(p => `<li>${esc(p.title)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  const sheetTop = T => `<div class="pr-head"><h4>기도</h4><i class="pr-bar-sep" aria-hidden="true"></i><span class="pr-sub">${T === D.today() ? '짧은 기도라도 전심으로' : esc(dateLabel(T))}</span>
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
  // 시트: 오늘 화면 카드 · 빠른 바의 기도 단추
  function openPray(date) {
    const T = date || D.today();
    ui.prayGoalOpen = false; ui.prayGoalEdit = false;
    openSheet(`<div class="pr-sh">${sheetTop(T)}<div id="pray-help">${helpBox()}</div><div id="pray-sh" data-date="${T}">${body(T)}</div></div>`, () => { if (VO.rec) paintVoice(); });
  }
  // 상태가 바뀌면 화면 · 열린 시트를 다시 그려요
  function refresh() {
    commit(null);
    const sh = $('#pray-sh'); if (sh) sh.innerHTML = body(sh.dataset.date || D.today());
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
    const v = i.value.trim(); if (v) x.note = v; else delete x.note; A.S.save();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.pr-note')) { e.preventDefault(); e.target.blur(); } });
  /* ---------- 빠른 바 연필: 빠른 메모 · 아이디어 바로 적기 (v249) ----------
     오늘 화면 '빠른 메모 · 아이디어'와 같은 곳(오늘 day.notes)에 저장하고, 종류(메모 · 아이디어 · 통찰)도 그 칸과 같이 써요 */
  function openMemo() {
    const ty = ui.memoType || 'memo';
    const chip = (k, n) => `<button type="button" class="chip" data-act="memo-type" data-t="${k}" aria-pressed="${ty === k}">${n}</button>`;
    openSheet(`${sheetHead('빠른 메모 · 아이디어', '떠오른 생각을 바로 적어요 · 오늘 기록에 들어가요')}
      <form class="qm-form" data-form="qmemo"><textarea class="inp qm-ta" name="t" rows="4" placeholder="떠오른 생각 · 깨달은 것" aria-label="빠른 메모" data-af></textarea>
        <div class="chips" role="group" aria-label="메모 종류">${chip('memo', '메모')}${chip('idea', '아이디어')}${chip('insight', '통찰 (성장 기록에도)')}</div>
        <button class="btn btn--primary btn--block" type="submit">저장</button></form>`,
      sh => { const t = $('textarea', sh); setTimeout(() => t && t.focus(), 80); });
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
    'pray-help': el => { ui.prayHelp = !ui.prayHelp; el.setAttribute('aria-pressed', ui.prayHelp); const h = $('#pray-help'); if (h) h.innerHTML = helpBox(); },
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
