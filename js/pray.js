/* DAY BY DAY · 빠른 바 + 기도 타이머 (v247)
   ① 빠른 바: 오늘 화면에서 'AI INSIGHT' 카드가 머리줄 밑으로 지나가면, 머리줄 아래에 작은 어두운 바가 붙어 따라와요.
      [AI insight · 채움 막대 · nn% 100%] + 단추 3개 (1 인사이트 쓰기 · 2 기도 · 3 일정 추가). 왼쪽을 누르면 카드로 올라가요.
      기도하는 중에는 어느 화면에서든 바가 보이고, 왼쪽이 [기도 중 mm:ss · 오늘 n/목표분]으로 바뀌어요.
   ② 기도 타이머: 집중 타이머와 비슷하지만 '남은 시간'이 아니라 '기도한 시간'을 세요(목표를 넘겨도 계속).
      · 오늘 목표(분)는 settings.prayGoal (기본 30) · 기록은 그날 day.pray = [{ id, at:'HH:MM'(시작), min }]
      · 도는 중인 타이머는 state.pray = { startAt, pausedAt, pausedMs, date } (다른 기기에서도 이어서 보임)
      · 화면이 꺼져도 시각으로 계산하므로 그대로 흘러요 (기도 중엔 화면 켜 두기를 하지 않아요) */
(function () {
  const { D, st, ui, acts, esc, $, $$, commit, openSheet, sheetHead, confirmBox, toast } = A;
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

  /* ---------- 기도 카드 (오늘 화면 · 시트가 같은 몸통을 써요) ---------- */
  function body(date, inSheet) {
    const t = st().pray, on = !!(t && t.date === date), run = on && !t.pausedAt, isT = date === D.today();
    const g = goal(), tot = totalMs(date), done = tot >= g * 60000;
    const list = ((st().days[date] || {}).pray || []);
    const recs = list.length ? `<ul class="pr-recs" aria-label="기도 기록">${list.map(x => `<li><span class="num">${esc(x.at || '')}</span><b class="num">${x.min}분</b><button type="button" class="pr-del" data-act="pray-del" data-date="${date}" data-id="${x.id}" aria-label="${esc(x.at || '')} ${x.min}분 기록 지우기">${XS}</button></li>`).join('')}</ul>` : '';
    const sum = `<div class="pr-sum"><p class="pr-tot num">${on ? '<em>오늘</em>' : ''}<b data-pray="tot">${minTxt(tot)}</b><small>분</small><span>/ ${g}분</span></p><span class="pr-badge" data-pray="ok"${done ? '' : ' hidden'}>목표 채움</span></div>
      <div class="prog pr-prog"><i data-pray="bar" style="--v:${pctOf(date)}%"></i></div>`;
    if (on) return `<div class="kcard timer on pray" data-run="${run}" role="timer" aria-live="off">
        <div class="face"><span class="clk num" data-pray="clk">${clock(elapsed(t))}</span>
          <span class="lab"><b class="st"><i class="pulse" aria-hidden="true"></i>${run ? '기도하는 중' : '잠시 멈춤'}</b><span class="nm">이번 기도</span></span></div>
        ${sum}
        <div class="acts"><button class="btn btn--tint btn--sm" data-act="pray-pause">${run ? PAUSE + '일시정지' : PLAY + '다시 시작'}</button><button class="btn btn--primary btn--sm" data-act="pray-stop">${STOP}끝내고 기록</button><button class="btn btn--ghost btn--sm" data-act="pray-cancel">취소</button></div>
        ${inSheet ? topics() : ''}${recs}
      </div>`;
    return `<div class="kcard timer pray">
        ${sum}
        ${isT ? `<div class="pr-goal"><span>오늘 목표</span><div class="seg" role="group" aria-label="오늘 기도 목표">${GOALS.map(m => `<button aria-pressed="${g === m}" data-act="pray-goal" data-m="${m}">${m}분</button>`).join('')}${custom(g)}</div></div>
        ${ui.prayGoalEdit ? `<form class="pr-gin" data-form="pray-goal"><input class="inp num" name="m" type="number" inputmode="numeric" min="1" max="600" step="1" value="${g}" aria-label="오늘 기도 목표(분)" data-af><span>분</span><button class="btn btn--tint btn--sm" type="submit">정하기</button><button class="btn btn--ghost btn--sm" type="button" data-act="pray-goal-edit">취소</button></form>` : ''}
        <button class="btn btn--tint btn--block" data-act="pray-start">${PLAY}기도 시작</button>` : ''}
        ${recs || (isT ? '' : '<p class="muted">이날은 기도 기록이 없어요</p>')}
      </div>`;
  }
  // 목표 직접 정하기 (v248): 네 칸 옆 작은 시계 단추. 네 칸에 없는 분이면 그 단추가 'n분'으로 눌린 채 보여요
  const IC_SET = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2 1.3"/></svg>';
  const custom = g => { const own = !GOALS.includes(g); return `<button class="pr-own" aria-pressed="${own}"${ui.prayGoalEdit ? ' data-on="true"' : ''} data-act="pray-goal-edit" aria-label="목표 직접 정하기${own ? ' · 지금 ' + g + '분' : ''}" title="직접 정하기">${own ? g + '분' : IC_SET}</button>`; };
  // 시트에서 기도하는 동안: 신앙 탭의 '기도 중' 제목을 작게 보여 줘요 (하나씩 떠올리며 기도하도록)
  function topics() {
    const ps = (st().faith.prayers || []).filter(p => p.status === 'praying').slice(0, 8);
    return ps.length ? `<div class="pr-topics"><p>기도 제목</p><ul>${ps.map(p => `<li>${esc(p.title)}</li>`).join('')}</ul></div>` : '';
  }
  A.prayCard = function (date, day) {
    const t = st().pray, isT = date === D.today();
    if (!isT && !(day.pray || []).length && !(t && t.date === date)) return '';
    return `<section class="sec" id="pray-live" aria-labelledby="h-pray"><header><h2 id="h-pray">기도</h2><span class="meta num">${isT ? '오늘' : '이날'} <span data-pray="min">${minTxt(totalMs(date))}</span>분 · 목표 ${goal()}분</span></header>${body(date, false)}</section>`;
  };
  // 시트: 빠른 바의 기도 단추
  function openPray() {
    const T = D.today();
    openSheet(`${sheetHead('기도', '오늘 기도한 시간을 쌓아요')}<div id="pray-sh">${body(T, true)}</div>`);
  }
  // 상태가 바뀌면 화면 · 열린 시트를 다시 그려요
  function refresh() {
    commit(null);
    const sh = $('#pray-sh'); if (sh) sh.innerHTML = body(D.today(), true);
    tick();
  }

  /* ---------- 동작 ---------- */
  function start() {
    const T = D.today();
    if (st().pray) return;
    st().pray = { startAt: Date.now(), pausedAt: null, pausedMs: 0, date: T };
    ui.prayHit = totalMs(T) >= goal() * 60000;   // 이미 채운 날이면 '목표 채움' 알림을 다시 띄우지 않게
    refresh();
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) { }
  }
  function pause() {
    const t = st().pray; if (!t) return;
    if (t.pausedAt) { t.pausedMs += Date.now() - t.pausedAt; t.pausedAt = null; } else t.pausedAt = Date.now();
    refresh();
  }
  function stop() {
    const t = st().pray; if (!t) return;
    const ms = elapsed(t), min = Math.round(ms / 60000);
    const d = D.getDay(t.date || D.today());
    if (min >= 1) {
      const at = new Date(t.startAt);
      (d.pray = d.pray || []).push({ id: D.uid('p'), at: p2(at.getHours()) + ':' + p2(at.getMinutes()), min });
      d.prayGoal = goal();   // 그날의 목표를 함께 남겨 두면, 나중에 목표를 바꿔도 지난 날은 그대로 보여요
    }
    st().pray = null;
    refresh();
    toast(min >= 1 ? `${min}분 기도를 기록했어요 · 오늘 ${recMin(d.date)}분` : '1분이 안 돼서 기록하지 않았어요');
  }
  function cancel() {
    const t = st().pray; if (!t) return;
    const ms = elapsed(t);
    if (ms < 60000) { st().pray = null; refresh(); return; }
    confirmBox('이번 기도를 지울까요?', `${clock(ms)} 동안의 기도 시간이 기록되지 않아요.`, '지우기', () => { st().pray = null; refresh(); }, true);
  }
  function del(date, id) {
    const d = D.getDay(date), i = (d.pray || []).findIndex(x => x.id === id); if (i < 0) return;
    const [x] = d.pray.splice(i, 1);
    refresh();
    toast(`${x.at} ${x.min}분 기록을 지웠어요`, () => { const dd = D.getDay(date); (dd.pray = dd.pray || []).splice(i, 0, x); refresh(); });
  }
  A.forms['pray-goal'] = f => {
    const m = Math.round(+f.m.value);
    if (!(m >= 1 && m <= 600)) { toast('1분에서 600분 사이로 적어 주세요'); f.m.focus(); return; }
    ui.prayGoalEdit = false; st().settings.prayGoal = m; f.m.blur(); refresh();
    toast(`오늘 기도 목표를 ${m}분으로 정했어요`);
  };
  Object.assign(acts, {
    'pray-open': () => openPray(),
    'pray-start': () => start(),
    'pray-pause': () => pause(),
    'pray-stop': () => stop(),
    'pray-cancel': () => cancel(),
    'pray-del': el => del(el.dataset.date, el.dataset.id),
    'pray-goal': el => { ui.prayGoalEdit = false; st().settings.prayGoal = +el.dataset.m; refresh(); },
    'pray-goal-edit': () => {
      ui.prayGoalEdit = !ui.prayGoalEdit; refresh();
      if (ui.prayGoalEdit) requestAnimationFrame(() => { const i = $('#pray-sh .pr-gin input') || $('.pr-gin input'); if (i) { i.focus(); i.select(); } });
    },
    // 빠른 바
    'qb-top': () => { const c = $('.aifill'); if (st().pray && (!c || ui.view !== 'today')) return openPray(); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    'qb-write': () => {   // 인사이트 쓰기: AI INSIGHT 의 아직 안 채운 칸(말씀 → 묵상 → 회고)으로, 다 채웠으면 회고로
      const T = A.homeDate() <= D.today() ? A.homeDate() : D.today(), f = A.fillStat(T, D.getDay(T));
      const k = !f.v ? 'verse' : !f.devo ? 'devo' : 'journal';
      A.fillGo({ dataset: { date: T, k } });
    },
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
      <span class="qb-btns"><button type="button" class="qb-b" data-act="qb-write" aria-label="인사이트 쓰기" title="인사이트 쓰기">${IC_PEN}</button><button type="button" class="qb-b qb-b--pray" data-act="qb-pray" aria-label="기도" title="기도">${IC_PRAY}</button><button type="button" class="qb-b" data-act="qb-ev" aria-label="일정 추가" title="일정 추가">${IC_CAL}</button></span>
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
