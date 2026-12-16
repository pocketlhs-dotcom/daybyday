/* DAY BY DAY · 플래너 > 식단 탭 (v152)
   · 플래너 위에 '스케줄 | 식단' 탭. 스케줄은 예전 그대로(core.js views.planner), 식단은 이 파일.
   · 내 몸 정보(성별 · 나이 · 키 · 몸무게 · 활동량) → 기초대사량(Mifflin-St Jeor) · 하루 소비량(활동 계수) → 목표별 권장 칼로리 · 탄단지(g)
   · 기록: 그날(day.meals)에 끼니별로. 직접 적거나, AI 키가 있으면 음식 이름만으로 칼로리 · 탄단지를 추정해 채워요(누를 때만 · 금액은 day.aiLog kind 'meal')
   · 저장: 몸 정보 · 목표는 state.diet(동기화 core 문서), 끼니 기록 · 클린 체크는 그날 기록(달별 문서). 몸무게는 Life > 건강(life.health[날짜].weight)에도 남겨요
   · 의료 조언이 아니라 일반 공식으로 낸 추정치라는 안내를 함께 보여 줘요
   · v185: 내 음식(state.diet.foods · 동기화) — DB에 없어 AI로 찾았거나 직접 적은 음식을 쌓아 두고 다음부터 검색에서 바로. 먹은 양 1/4 · 1/2 · 3/4 · 1 · 1½ · 2 로 고르면 영양값도 그만큼 */
(function () {
  const { D, st, ui, views, acts, esc, $, $$, dateLabel, ICON, commit, render, openSheet, closeSheet, sheetHead, toast, snapshot, restore, dateBar, CAL } = A;

  /* ---------- 계산 ---------- */
  const ACT = [
    [1.2, '거의 앉아서', '운동 거의 없음 · 사무 업무'],
    [1.375, '가볍게', '주 1–3회 가벼운 운동'],
    [1.55, '보통', '주 3–5회 운동'],
    [1.725, '많이', '주 6–7회 운동'],
    [1.9, '아주 많이', '몸 쓰는 일 + 매일 운동']
  ];
  const GOALS = {
    cut: { l: '감량', d: '소비량보다 20% 적게 · 단백질을 넉넉히', k: 0.8, p: 2.0, f: 0.25 },
    keep: { l: '유지', d: '소비량만큼 · 균형 잡힌 탄단지', k: 1, p: 1.6, f: 0.3 },
    clean: { l: '클린', d: '소비량만큼 · 덜 가공된 음식 위주로', k: 1, p: 1.8, f: 0.3 },
    gain: { l: '근육', d: '소비량보다 10% 많이 · 단백질 우선', k: 1.1, p: 2.0, f: 0.25 }
  };
  const SLOTS = [['b', '아침'], ['l', '점심'], ['d', '저녁'], ['s', '간식']];
  const SLOT = Object.fromEntries(SLOTS);
  const CLEAN = [['veg', '채소 · 과일 세 번'], ['water', '물 1.5L'], ['noproc', '가공식품 없이'], ['nosugar', '단 음료 · 간식 없이'], ['nolate', '밤 8시 뒤 안 먹기']];

  const diet = () => Object.assign({ profile: null, goal: 'keep', inbody: [] }, st().diet || {});
  // 인바디 (v154): 가끔 넣는 측정 기록. 가장 최근 것으로 기초대사량을 맞춰요
  const ibList = () => (diet().inbody || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const ibLast = () => { const l = ibList(); return l[l.length - 1] || null; };
  function plan(p, goal, ib) {
    if (!p || !p.w || !p.h || !p.age) return null;
    if (ib === undefined) ib = ibLast();
    // 기초대사량: 인바디 결과지 값 → 체지방률로 Katch-McArdle → Mifflin-St Jeor 순
    let bmr = 10 * p.w + 6.25 * p.h - 5 * p.age + (p.sex === 'f' ? -161 : 5), src = 'mifflin';
    if (ib && +ib.bmr > 0) { bmr = +ib.bmr; src = 'inbody'; }
    else if (ib && +ib.fat > 0) { bmr = 370 + 21.6 * p.w * (1 - ib.fat / 100); src = 'katch'; }
    const tdee = bmr * (+p.act || 1.2), g = GOALS[goal] || GOALS.keep;
    // 감량이어도 기초대사량 · 최소선(여 1,200 · 남 1,500) 아래로는 권하지 않아요
    const floor = Math.max(bmr, p.sex === 'f' ? 1200 : 1500);
    const kcal = Math.round(Math.max(goal === 'cut' ? floor : 0, tdee * g.k) / 10) * 10;
    const pr = Math.round(p.w * g.p), fat = Math.round(kcal * g.f / 9);
    const carb = Math.max(0, Math.round((kcal - pr * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p: pr, f: fat, c: carb, src };
  }
  const meals = k => ((st().days[k] || {}).meals || []);
  const sum = list => list.reduce((t, m) => ({ kcal: t.kcal + (+m.kcal || 0), c: t.c + (+m.c || 0), p: t.p + (+m.p || 0), f: t.f + (+m.f || 0) }), { kcal: 0, c: 0, p: 0, f: 0 });
  const n0 = v => Math.round(+v || 0).toLocaleString('ko-KR');
  const defSlot = () => { const m = D.nowMin(); return m < 630 ? 'b' : m < 900 ? 'l' : m < 1260 ? 'd' : 's'; };

  // 달력 · 날짜 바: 식단 기록이 있는 날에 점
  CAL.diet = { get: () => ui.date, set: k => { ui.date = k; }, has: k => meals(k).length > 0, mark: '식단을 적은 날', max: () => null,
    ex: k => { const h = st().life.health[k] || {}; return !!(h.ex || +h.exMin > 0); }, exMark: '운동한 날' };

  /* ---------- 화면 ---------- */
  const tabsHTML = cur => `<div class="subtabs pl-tabs"><div class="tabs" role="tablist" aria-label="플래너 보기">${[['sched', '스케줄'], ['todo', '할 일'], ['diet', '식단&amp;운동']].map(([v, l]) => `<button class="tab" role="tab" aria-selected="${cur === v}" data-act="pl-tab" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const base = views.planner;
  views.planner = function () {
    const html = base();
    const i = html.indexOf('<section class="datebar"');
    if (i < 0) return html;   // 프리셋 편집 화면
    const head = html.slice(0, i);
    if (ui.planTab === 'todo' && A.todoView) return A.todoView(head, tabsHTML('todo'));   // v260: 할 일 탭 (todo.js)
    if (ui.planTab !== 'diet') return head + tabsHTML('sched') + html.slice(i);
    const h = head.replace(/<button[^>]*data-act="ev-new"[^>]*>[^<]*<\/button>/, `<button class="btn btn--primary btn--sm" data-act="dt-add">식단 기록</button>`).replace('시간표와 일정', '식단과 운동');
    return h + tabsHTML('diet') + dateBar('diet').replace(/<div class="week">[\s\S]*?<\/div>/, dtWeek()) + dietBody() + '</div>';
  };

  // 운동 체크 (v162): 위 주간 날짜 바로 아래, 요일 칸에 맞춰 작은 아이콘. 누르면 그날 운동 했음/안 함
  const exOn = k => { const h = st().life.health[k] || {}; return !!(h.ex || +h.exMin > 0); };
  const DUMB = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6.5v3M4 4.5v7M12 4.5v7M14.5 6.5v3M4 8h8"/></svg>';
  // 식단 탭 주간 칸 (v164): 한 칸 = 요일 · 날짜 · 운동 아이콘. 위쪽은 그 날짜로, 아래쪽(보이지 않는 넓은 영역)은 운동 표시
  function dtWeek() {
    const week = [...Array(7)].map((_, i) => D.addDays(D.weekStart(ui.date), i)), T = D.today();
    return `<div class="dtw" role="group" aria-label="이번 주">${week.map(k => {
      const on = exOn(k), dd = D.parseD(k), lb = `${dd.getMonth() + 1}월 ${dd.getDate()}일`, h = st().life.health[k] || {}, mn = +h.exMin || 0, ty = (h.exType || '').trim();
      const say = on ? ` 운동 ${[ty, mn ? mn + '분' : ''].filter(Boolean).join(' ') || '함'}` : ' 운동 적기';
      return `<div class="dtw-c" data-sel="${k === ui.date}" data-today="${k === T}" data-has="${meals(k).length > 0}" data-ex="${on}">
        <button type="button" class="dtw-d" data-act="db-pick" data-cal="diet" data-d="${k}" aria-pressed="${k === ui.date}" aria-label="${lb}${meals(k).length ? ' · 식단 기록 있음' : ''}"><i class="dtw-dot" aria-hidden="true"></i><span>${D.WEEKDAYS[dd.getDay()]}</span><b class="num">${dd.getDate()}</b></button>
        <button type="button" class="dtw-x" data-act="dt-ex" data-d="${k}" aria-pressed="${on}" ${k > T ? 'disabled' : ''} aria-label="${lb}${esc(say)}">${DUMB}</button>
      </div>`; }).join('')}</div>${exRow(week)}`;
  }
  // 적은 날 (v180): 주간 칸 바로 아래, 왼쪽 정렬 목록. '12월 7일 : 20분 • 유산소'. 누르면 그날 운동 시트
  function exRow(week) {
    // v182: 고른 날 것만 한 줄 (기록 없으면 줄 없음) · v258: 여러 운동이면 '빠르게 걷기 35분 • 웨이트 40분'
    const k = week.find(d => d === ui.date); if (!k) return '';
    const xs = exList(k).filter(e => e.t || e.m);
    if (!xs.length) return '';
    return `<ul class="dtw-ex"><li><button type="button" data-act="dt-ex" data-d="${k}"><b class="num">${md(k)}</b><span class="dtw-ex-s">:</span><span class="num">${xs.map(e => [esc(e.t), e.m ? e.m + '분' : ''].filter(Boolean).join(' ')).join('<i aria-hidden="true">•</i>')}</span></button></li></ul>`;
  }

  /* ---------- 주간 운동 목표 (v258) ----------
     · 기본값: 유산소 주 150분 이상 · 근력 주 2–3회 + 운동별(빠르게 걷기 주 5회 30–40분 · 가벼운 러닝 · 실내 자전거 · 웨이트 주 2–3회). 목표 시트에서 고쳐요
     · 저장: 목표는 state.diet.exGoal(동기화). 운동 기록은 그날 life.health[날짜].exs = [{ t 이름, m 분, k 'c' 유산소 · 's' 근력 · 'o' 기타, g 목표 운동 id }]
       예전 기록(exType · exMin 한 줄)도 그대로 읽어요. 다른 화면이 읽는 exType · exMin · ex 는 합계로 같이 맞춰 둬요
     · 주 = 고른 날짜가 있는 주(월–일). 유산소는 분 합계, 근력은 근력 운동을 한 날 수 */
  const EXG_DEF = { cardio: 150, str: [2, 3], items: [
    { id: 'walk', n: '빠르게 걷기', k: 'c', per: [5, 5], m: [30, 40], note: '' },
    { id: 'run', n: '가벼운 러닝', k: 'c', per: null, m: [20, 30], note: '회복 후 선택' },
    { id: 'bike', n: '실내 자전거', k: 'c', per: null, m: [30, 40], note: '유산소 대체' },
    { id: 'wt', n: '웨이트 트레이닝', k: 's', per: [2, 3], m: [30, 40], note: '' }
  ] };
  const exGoal = () => { const g = diet().exGoal; return g && Array.isArray(g.items) ? g : EXG_DEF; };
  const KIND = { c: '유산소', s: '근력', o: '기타' };
  const RX_S = /웨이트|근력|헬스|덤벨|바벨|케틀벨|스쿼트|데드|벤치|하체|상체|등\s?운동|가슴|어깨|PT|턱걸이|푸시업|팔굽|머신/i;
  const RX_C = /걷|워킹|러닝|런닝|달리|조깅|자전거|사이클|스피닝|수영|등산|줄넘기|로잉|유산소|일립|트레드|계단|에어로|댄스|배드민턴|테니스|축구|농구/;
  const kindOf = t => RX_S.test(t || '') ? 's' : RX_C.test(t || '') ? 'c' : 'o';
  const nm = t => String(t || '').replace(/\s+/g, '');
  // 기록 한 줄 → 목표 운동. 고를 때 붙은 id → 이름(전체나 마지막 낱말) → 근력 운동이 하나뿐이면 근력 기록은 그것으로
  function itemOf(e, items) {
    if (e.g) { const y = items.find(x => x.id === e.g); if (y) return y; }
    const t = nm(e.t); if (!t) return null;
    const y = items.find(x => { const w = x.n.trim().split(/\s+/); return t.includes(nm(x.n)) || nm(x.n).includes(t) && t.length >= 2 || t.includes(w[w.length - 1]); });
    if (y) return y;
    const ks = items.filter(x => x.k === (e.k || kindOf(e.t)));
    return ks.length === 1 && ks[0].k === 's' ? ks[0] : null;
  }
  function exList(k) {
    const h = st().life.health[k] || {};
    if (Array.isArray(h.exs)) return h.exs.map(e => ({ t: e.t || '', m: +e.m || 0, k: e.k || kindOf(e.t), g: e.g || '' }));
    const t = (h.exType || '').trim(), m = +h.exMin || 0;
    return t || m ? [{ t, m, k: kindOf(t), g: '' }] : [];
  }
  // 하루 운동 목록 저장 + 다른 화면용 합계(ex · exMin · exType)
  function putEx(s, k, list) {
    const h = Object.assign({}, s.life.health[k] || {});
    if (list.length) { h.exs = list.map(e => Object.assign({ t: e.t, m: e.m, k: e.k }, e.g ? { g: e.g } : {})); h.ex = true; h.exMin = list.reduce((a, e) => a + (+e.m || 0), 0); const ty = [...new Set(list.map(e => e.t).filter(Boolean))].join(' · '); if (ty) h.exType = ty.slice(0, 80); else delete h.exType; }
    else { delete h.exs; delete h.exType; h.exMin = 0; }
    s.life.health[k] = h;
  }
  function exWeek(date) {
    const G = exGoal(), T = D.today(), ws = D.weekStart(date), days = [...Array(7)].map((_, i) => D.addDays(ws, i));
    const per = G.items.map(y => ({ y, n: 0, m: 0 }));
    let cMin = 0, sDays = 0, other = 0;
    days.forEach(k => {
      const xs = exList(k); let s0 = false; const seen = new Set();
      xs.forEach(e => {
        if (e.k === 'c') cMin += e.m; else if (e.k === 's') s0 = true; else other += e.m;
        const y = itemOf(e, G.items); if (!y) return;
        const r = per.find(z => z.y === y); r.m += e.m; if (!seen.has(y.id)) { seen.add(y.id); r.n++; }
      });
      if (s0) sDays++;
    });
    return { G, ws, days, cur: days.includes(T), past: days[0] > T ? 0 : days.filter(k => k <= T).length, cMin, sDays, other, per };
  }
  // AI 분석에 넣는 한 줄 요약
  function exLine(date) {
    const w = exWeek(date), G = w.G;
    return `${md(w.ws)} 주(${w.cur ? `${w.past}일째` : '지난 주'}) 운동 목표 · 유산소 ${w.cMin}/${G.cardio}분 이상 · 근력 ${w.sDays}/${rng(G.str)}회` + (w.per.length ? ' · 운동별 ' + w.per.map(({ y, n, m }) => `${y.n} ${n}${y.per ? '/' + rng(y.per) : ''}회${m ? ' ' + m + '분' : ''}${y.m ? ` (한 번 ${rng(y.m)}분)` : ''}${y.note ? ` [${y.note}]` : ''}`).join(', ') : '');
  }
  const rng = a => !a ? '' : a[0] === a[1] || !a[1] ? `${a[0]}` : `${a[0]}–${a[1]}`;
  // v259: 운동별 줄을 누르면 그 운동으로 바로 적기. 고른 날이 앞날이면 오늘에
  const exDay = () => ui.date > D.today() ? D.today() : ui.date;
  const CHEV = '<svg class="eg-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';
  const EXG_OPEN = 'dbd-exg-open';
  const exgOpen = () => { try { return localStorage.getItem(EXG_OPEN) === '1'; } catch (e) { return false; } };
  function exGoalCard() {
    const w = exWeek(ui.date), G = w.G, sMax = G.str[1] || G.str[0], open = exgOpen();
    const cOk = w.cMin >= G.cardio, sOk = w.sDays >= G.str[0];
    const pips = (n, of, lo) => `<span class="eg-pips" aria-hidden="true">${[...Array(Math.max(1, of))].map((_, i) => `<i data-on="${i < n}"${i >= lo ? ' data-opt="true"' : ''}></i>`).join('')}</span>`;
    const head = w.cur ? '이번 주 운동' : `${md(w.ws)} 주 운동`;
    const logDay = exDay();
    const rows = w.per.map(({ y, n, m }) => {
      const hi = y.per ? (y.per[1] || y.per[0]) : 0, lo = y.per ? y.per[0] : 0, ok = hi && n >= lo;
      const tgt = [y.per ? `주 ${rng(y.per)}회` : '', y.m && y.m[0] ? `${rng(y.m)}분` : '', y.note].filter(Boolean).join(' · ');
      return `<li data-ok="${!!ok}"><button type="button" class="eg-row" data-act="eg-log" data-g="${esc(y.id)}" aria-label="${esc(y.n)} ${md(logDay)} 기록하기"><span class="eg-in"><b>${esc(y.n)}</b><small class="num">${esc(tgt)}</small></span>
        <span class="eg-iv num">${hi ? pips(n, Math.max(hi, n), lo) : ''}<span class="eg-ic">${hi ? `<span><b>${n}</b>/${rng(y.per)}회</span>` : n ? `<span><b>${n}</b>회</span>` : '<span class="eg-z">–</span>'}${m ? `<small>${m}분</small>` : ''}</span></span>${CHEV}</button></li>`;
    }).join('');
    return `<section class="kcard eg" aria-label="${head}">
      <div class="eg-h"><b>${head}</b><button type="button" class="eg-set" data-act="eg-goal">목표 ${ICON.edit.replace('ico24', 'ico24 s16')}</button></div>
      <div class="eg-n">
        <div data-ok="${cOk}"><span>유산소${cOk ? '' : ` <small class="num">${G.cardio - w.cMin}분 남음</small>`}</span><p class="num"><b>${w.cMin}</b><small>/ ${G.cardio}분 이상</small>${cOk ? '<i class="eg-done">달성</i>' : ''}</p>${bar(w.cMin, G.cardio, 'eg-bar eg-bar--c')}</div>
        <div data-ok="${sOk}"><span>근력${sOk ? '' : ` <small class="num">${G.str[0] - w.sDays}회 더</small>`}</span><p class="num"><b>${w.sDays}</b><small>/ ${rng(G.str)}회</small>${sOk ? '<i class="eg-done">달성</i>' : ''}</p>${pips(w.sDays, Math.max(sMax, w.sDays), G.str[0])}</div>
      </div>
      ${G.items.length ? `<ul class="eg-rows" ${open ? '' : 'hidden'}>${rows}</ul>
      <button type="button" class="eg-fold" data-act="eg-fold" aria-expanded="${open}">${open ? '운동별 접기' : '운동별 보기'}${(open ? ICON.up : ICON.down).replace('ico24', 'ico24 s16')}</button>` : ''}
    </section>`;
  }
  // 목표 고치기 시트: 유산소 분 · 근력 횟수 + 운동 목록(이름 · 유산소/근력 · 주 몇 회 · 몇 분 · 메모)
  function exGoalSheet() {
    const G = JSON.parse(JSON.stringify(exGoal()));
    const numIn = (name, v, ph, lb) => `<input class="inp num eg-ni" name="${name}" type="number" inputmode="numeric" min="0" max="999" value="${v == null || v === 0 && name !== 'cardio' ? '' : v}" placeholder="${ph}" aria-label="${lb}">`;
    const itemHTML = (y, i) => `<li class="eg-it" data-i="${i}">
        <div class="eg-r1"><input class="inp" name="n" maxlength="30" value="${esc(y.n)}" placeholder="운동 이름" aria-label="운동 이름"><div class="seg eg-k" role="group" aria-label="종류">${['c', 's'].map(k => `<button type="button" data-k="${k}" aria-pressed="${y.k === k}">${KIND[k]}</button>`).join('')}</div><button type="button" class="ibtn eg-del" data-del aria-label="${esc(y.n || '운동')} 빼기">${ICON.close.replace('ico24', 'ico24 s16')}</button></div>
        <div class="eg-r2"><span class="eg-u">주</span>${numIn('p0', y.per ? y.per[0] : '', '–', '주 최소 횟수')}<span class="eg-t">~</span>${numIn('p1', y.per && y.per[1] !== y.per[0] ? y.per[1] : '', '–', '주 최대 횟수')}<span class="eg-u">회</span><i class="eg-sp" aria-hidden="true"></i>${numIn('m0', y.m ? y.m[0] : '', '30', '한 번 최소 분')}<span class="eg-t">~</span>${numIn('m1', y.m && y.m[1] !== y.m[0] ? y.m[1] : '', '40', '한 번 최대 분')}<span class="eg-u">분</span></div>
        <input class="inp eg-note" name="note" maxlength="30" value="${esc(y.note || '')}" placeholder="메모 (예: 회복 후 선택)" aria-label="메모">
      </li>`;
    openSheet(`${sheetHead('주간 운동 목표', '한 주에 채울 양을 정해요. 운동을 적으면 저절로 채워져요')}
      <form class="form eg-f" id="eg-f" autocomplete="off">
        <div class="eg-tg">
          <label class="eg-tc"><span>유산소</span><span class="eg-tv">${numIn('cardio', G.cardio, '150', '주간 유산소 분')}<em>분 이상</em></span></label>
          <label class="eg-tc"><span>근력</span><span class="eg-tv">${numIn('s0', G.str[0], '2', '근력 최소 횟수')}<i>~</i>${numIn('s1', G.str[1] !== G.str[0] ? G.str[1] : '', '3', '근력 최대 횟수')}<em>회</em></span></label>
        </div>
        <section class="eg-ls"><header><h6>운동별 목표</h6><small>횟수를 비우면 대체 · 선택 운동이에요</small></header><ul class="eg-its">${G.items.map(itemHTML).join('')}</ul>
          <button type="button" class="btn btn--line btn--sm eg-add" data-add>${ICON.plus.replace('ico24', 'ico24 s16')}운동 더하기</button></section>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-reset>권장값으로</button><button class="btn btn--primary">저장</button></div>
      </form>`, el => {
      const f = $('#eg-f', el), ul = $('.eg-its', el);
      const read = () => [...ul.children].map(li => {
        const v = n => { const x = li.querySelector(`[name=${n}]`).value; return x === '' ? null : Math.max(0, Math.min(999, Math.round(+x))); };
        const p0 = v('p0'), p1 = v('p1'), m0 = v('m0'), m1 = v('m1'), y0 = G.items[+li.dataset.i] || {};
        const pr = p0 || p1 ? [p0 || p1, Math.max(p0 || p1, p1 || p0)] : null, mr = m0 || m1 ? [m0 || m1, Math.max(m0 || m1, m1 || m0)] : null;
        return { id: y0.id || 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: li.querySelector('[name=n]').value.trim().slice(0, 30), k: li.querySelector('.eg-k [aria-pressed=true]').dataset.k, per: pr, m: mr, note: li.querySelector('[name=note]').value.trim().slice(0, 30) };
      }).filter(y => y.n);
      el.addEventListener('click', e => {
        const kb = e.target.closest('.eg-k button'), del = e.target.closest('[data-del]');
        if (kb) { kb.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === kb))); return; }
        if (del) { del.closest('li').remove(); return; }
        if (e.target.closest('[data-add]')) {
          const i = G.items.length; G.items.push({ id: '', n: '', k: 'c', per: null, m: null, note: '' });
          ul.insertAdjacentHTML('beforeend', itemHTML(G.items[i], i)); ul.lastElementChild.querySelector('[name=n]').focus(); return;
        }
        if (e.target.closest('[data-reset]')) {
          const s0 = snapshot(); closeSheet();
          commit(s => { s.diet = Object.assign({ profile: null }, s.diet || {}); delete s.diet.exGoal; });
          toast('운동 목표를 권장값으로 되돌렸어요', () => restore(s0));
        }
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const c = Math.max(0, Math.min(3000, Math.round(+f.cardio.value || 0))), a = Math.round(+f.s0.value || 0), b = Math.round(+f.s1.value || 0);
        const g = { cardio: c, str: [a || b || 0, Math.max(a || b || 0, b || a || 0)], items: read() };
        closeSheet();
        commit(s => { s.diet = Object.assign({ profile: null }, s.diet || {}, { exGoal: g }); });
        toast('주간 운동 목표를 저장했어요');
      });
      return el;
    });
  }

  function bar(v, max, cls = '') { const r = max ? Math.min(1, v / max) : 0; return `<span class="dt-bar ${cls}${max && v > max * 1.05 ? ' is-over' : ''}"><i style="width:${(r * 100).toFixed(1)}%"></i></span>`; }
  function dietBody() {
    const dt = diet(), date = ui.date, list = meals(date), t = sum(list), P = plan(dt.profile, dt.goal), g = GOALS[dt.goal] || GOALS.keep;
    const left = P ? P.kcal - t.kcal : null;
    const sumCard = `<div class="kcard dt-sum">
        <div class="dt-top"><span class="lbl">${date === D.today() ? '오늘' : '이날'} 먹은 칼로리</span>${P ? `<span class="dt-goal">${g.l} 목표</span>` : ''}</div>
        <p class="dt-big num"><b>${n0(t.kcal)}</b>${P ? `<span>/ ${n0(P.kcal)} kcal</span>` : '<span>kcal</span>'}${P ? `<em class="${left < 0 ? 'is-over' : ''}">${left < 0 ? `${n0(-left)} 넘음` : `${n0(left)} 남음`}</em>` : ''}</p>
        ${P ? bar(t.kcal, P.kcal, 'dt-bar--k') : ''}
        <div class="dt-macros">${[['c', '탄수화물'], ['p', '단백질'], ['f', '지방']].map(([k, l]) => `<div class="dt-m" data-m="${k}"><span class="dt-ml">${l}</span><span class="dt-mv num"><b>${n0(t[k])}</b>${P ? ` / ${n0(P[k])}` : ''}g</span>${P ? bar(t[k], P[k]) : ''}</div>`).join('')}</div>
      </div>`;
    const goalSeg = `<div class="dt-goals"><div class="seg fill" role="group" aria-label="목표">${Object.entries(GOALS).map(([k, x]) => `<button aria-pressed="${dt.goal === k}" data-act="dt-goal" data-v="${k}">${x.l}</button>`).join('')}</div><p class="dt-gd">${esc(g.d)}${P ? ` · 단백질 끼니당 약 ${Math.round(P.p / 3)}g` : ''}</p></div>`;
    const setup = P ? '' : `<div class="kcard soft dt-setup"><p><b>내 몸에 맞는 하루 권장량</b><span>키 · 몸무게 · 나이 · 활동량을 넣으면 기초대사량과 하루 권장 칼로리 · 탄단지를 계산해요.</span></p><button class="btn btn--primary btn--sm" data-act="dt-prof">몸 정보 넣기</button></div>`;
    const slotHTML = ([s, l]) => {
      const xs = list.filter(m => m.slot === s), k = sum(xs).kcal;
      return `<div class="dt-slot"><div class="dt-sh"><b>${l}</b>${xs.length ? `<span class="num">${n0(k)} kcal</span>` : ''}<button class="ibtn dt-plus" data-act="dt-add" data-slot="${s}" aria-label="${l} 기록 더하기">${ICON.plus.replace('ico24', 'ico24 s16')}</button></div>
        ${xs.map(m => `<button class="dt-item" data-act="dt-edit" data-id="${m.id}"><span class="dt-in"><b>${esc(m.name || '이름 없음')}</b>${m.parts && m.parts.length > 1 ? `<small>${esc(m.parts.map(x => x.name).join(' · '))}</small>` : ''}</span><span class="dt-ik num">${m.kcal === '' || m.kcal == null ? '–' : n0(m.kcal)}<small>kcal</small></span>${m.by === 'ai' ? '<i class="dt-ai" title="AI 추정" aria-label="AI 추정">AI</i>' : ''}</button>`).join('')}</div>`;
    };
    const day = st().days[date] || {}, cl = day.clean || {}, clN = CLEAN.filter(([k]) => cl[k]).length;
    const clean = dt.goal === 'clean' ? `<section class="sec dt-clean"><header><h2>클린 체크</h2><span class="meta num">${clN}/${CLEAN.length}</span></header>
        <div class="chips">${CLEAN.map(([k, l]) => `<button class="chip" data-act="dt-clean" data-k="${k}" aria-pressed="${!!cl[k]}">${l}</button>`).join('')}</div></section>` : '';
    // 최근 7일 칼로리 (목표선)
    const last = [...Array(7)].map((_, i) => D.addDays(date, i - 6)), ks = last.map(k => sum(meals(k)).kcal);
    const mx = Math.max(P ? P.kcal * 1.2 : 0, ...ks, 1), logged = ks.filter(Boolean);
    const week = `<section class="sec"><header><h2>최근 7일</h2>${logged.length ? `<span class="meta">평균 <b class="num">${n0(logged.reduce((a, b) => a + b, 0) / logged.length)}</b> kcal</span>` : ''}</header>
        <div class="kcard tight dt-week">${logged.length ? `<div class="vbars" style="--n:7">${last.map((k, i) => `<div><b>${ks[i] ? n0(ks[i] / 100) / 10 + 'k' : ''}</b><span class="col">${P ? `<u style="bottom:${(P.kcal / mx * 100).toFixed(1)}%"></u>` : ''}<i data-z="${!ks[i]}" data-over="${!!(P && ks[i] > P.kcal * 1.05)}" style="height:${Math.max(2, ks[i] / mx * 100)}%"></i></span><span class="l">${D.WEEKDAYS[D.parseD(k).getDay()]}</span></div>`).join('')}</div>${P ? '<p class="dt-legend"><u></u>권장 칼로리</p>' : ''}` : `<div class="dt-wd">${last.map(k => `<span>${D.WEEKDAYS[D.parseD(k).getDay()]}</span>`).join('')}</div>`}</div></section>`;
    return `<div class="dt">${exGoalCard()}${setup}${A.health ? A.health.card(date) : ''}${sumCard}${goalSeg}${aiCard(date)}
      <section class="sec dt-meals"><header><h2>${date === D.today() ? '오늘 식단' : '이날 식단'}</h2><span class="dt-mh"><span class="meta">${list.length ? `${list.length}개` : '끼니 옆 + 로 적어요'}</span>${myFoods().length ? `<button type="button" class="dt-myf" data-act="dt-foods">내 음식 <b class="num">${myFoods().length}</b></button>` : ''}</span></header>${SLOTS.map(slotHTML).join('')}</section>
      ${clean}${week}
      <p class="dt-note">기초대사량은 인바디 측정값, 없으면 체지방률(Katch-McArdle)이나 Mifflin-St Jeor 공식으로 계산하고, 음식 칼로리는 일반적인 1인분 기준 추정치예요. 의료 조언이 아니니 질환 · 임신 · 약 복용 중이라면 전문가와 상의해 주세요.</p></div>`;
  }

  const md = k => { const d = D.parseD(k); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const ago = k => { const n = Math.round((D.parseD(D.today()) - D.parseD(k)) / 864e5); return n <= 0 ? '오늘' : n < 7 ? `${n}일 전` : n < 60 ? `${Math.round(n / 7)}주 전` : `${Math.round(n / 30)}달 전`; };
  const ibVals = x => [x.fat ? `체지방 ${x.fat}%` : '', x.smm ? `골격근 ${x.smm}kg` : '', x.bmr ? `기초 ${n0(x.bmr)}` : ''].filter(Boolean).join(' · ');
  /* ---------- 식단 AI 인사이트 (v154) ----------
     v176: 권장(actions) → '이렇게 해 보세요'(fixes: 언제 · 할 일 · 이유). 예전 기록의 actions 는 그대로 보여 줘요
     목표 설명 아래 · 오늘 식단 위. 누를 때만 그날 식단 + 최근 7일 + 운동 + 인바디 + 체중 흐름으로 분석 · 권장
     저장: 그날 기록 day.dietAi → 동기화. 금액은 day.aiLog(kind 'diet'). 카드 · 시트 모양은 메모 AI 인사이트와 같아요 */
  const aiBusy = {};
  function aiCard(date) {
    const ai = A.aiCore; if (!ai || !ai.cfg().on) return '';
    const x = (st().days[date] || {}).dietAi, on = aiBusy[date], at = `data-date="${date}"`;
    if (on) return `<div class="mai-w dt-aiw" data-dd="${date}"><span class="mai-go is-busy" role="status">${ai.SPARK}<span data-mai-since="${on}">식단 분석 중 · ${ai.since(on)}</span><small>보통 30초–1분</small></span></div>`;
    if (!x) return `<div class="mai-w dt-aiw" data-dd="${date}"><button type="button" class="mai-go" data-act="dt-ai-run" ${at}>${ai.SPARK}<span>식단 AI 인사이트</span></button></div>`;
    return `<div class="mai-w dt-aiw" data-dd="${date}"><div class="mai" data-act="dt-ai-open" ${at}>
      <div class="mai-h">${ai.SPARK}<span class="mai-l">AI insight</span><span class="mai-m num">${ai.hm(x.at)}</span><span class="mai-bs"><button type="button" class="mai-b" data-act="dt-ai-run" ${at} data-again="1">재생성</button><button type="button" class="mai-b mai-b--on" data-act="dt-ai-open" ${at}>자세히</button></span></div>
      <p class="mai-core">${esc(String(x.preview || '').replace(/\*\*/g, ''))}</p></div></div>`;
  }
  const paintAi = date => { const w = document.querySelector(`.dt-aiw[data-dd="${date}"]`); if (w) w.outerHTML = aiCard(date) || ''; };
  const DSCHEMA = { type: 'object', additionalProperties: false, required: ['preview', 'body', 'fixes', 'next', 'plan'], properties: {
    preview: { type: 'string', description: '카드 미리보기: 지금 가장 중요한 진단 한두 문장 (50–90자, 평서문, 기호 없음)' },
    body: { type: 'string', description: '분석: 목표 대비 오늘 · 최근 7일 식단, 탄단지 균형, 운동 · 체성분 흐름을 숫자로 짚는 2–3문단 (문단 사이 빈 줄). 가장 중요한 1–2곳만 **굵게**. 소제목 · 목록 기호 · 인사말 없음' },
    fixes: { type: 'array', description: '이렇게 해 보세요 (v176): 분석에서 짚은 불균형(넘친 것 · 모자란 것)마다 어떻게 대처할지 3–4가지. 가장 급한 것부터', items: { type: 'object', additionalProperties: false, required: ['when', 'do', 'why'], properties: {
      when: { type: 'string', enum: ['오늘 남은 끼니', '내일', '외식 때', '운동', '이번 주'], description: '언제 하는 일인지' },
      do: { type: 'string', description: '할 일 한 문장. 구체적인 음식 · 양 · 횟수를 넣어서 (예: 저녁은 닭가슴살 150g과 두부 반 모로 단백질 50g 채우기)' },
      why: { type: 'string', description: '왜 그렇게 하는지 한두 문장. 이 사람의 숫자와 몸의 원리(포만감 · 근육 유지 · 지방 1g=9kcal 등)를 이어서, 짧고 쉽게' } } } },
    next: { type: 'string', description: '오늘 남은 끼니(또는 내일 아침) 메뉴 제안 한두 문장. 남은 칼로리 · 단백질에 맞춰. 필요 없으면 빈 글' },
    plan: { type: 'array', description: '오늘 남은 끼니에 더할 권장량 (v161, 그래프로 그려요). 아직 기록이 없는 끼니만, 먹는 순서대로 1–3개. next · actions 의 제안과 같은 숫자. 지난 날이거나 더할 게 없으면 빈 배열', items: { type: 'object', additionalProperties: false, required: ['slot', 'food', 'kcal', 'p'], properties: {
      slot: { type: 'string', enum: ['b', 'l', 'd', 's'], description: 'b 아침 · l 점심 · d 저녁 · s 간식' },
      food: { type: 'string', description: '음식과 양, 짧게 (예: 닭가슴살 200g · 현미밥 반 공기)' },
      kcal: { type: 'number', description: '이 끼니로 더할 칼로리' }, p: { type: 'number', description: '이 끼니로 더할 단백질 g' } } } } } };
  const DSYS = `당신은 스포츠 영양사이자 체중 관리 코치입니다. 사용자의 목표(감량 · 유지 · 클린 식단 · 근육 증가)와 몸 정보, 식단 기록, 운동 체크, 인바디(체성분) 흐름을 읽고, 숫자에 근거한 분석과 실천할 권장을 한국어로 씁니다.
- 기록에 있는 숫자만 근거로 씁니다. 없는 기록을 지어내지 않고, 기록이 적으면 그렇다고 짧게 말합니다.
- 목표별 초점: 감량은 적자 크기와 단백질 · 포만감, 근육 증가는 단백질 총량 · 끼니 분배 · 운동 날 탄수화물, 클린은 가공식품 · 당 · 채소, 유지는 균형과 꾸준함.
- 한국 식단(밥 · 국 · 찌개 · 외식 · 편의점)에서 바로 고를 수 있는 구체적인 음식과 양으로 권합니다.
- 운동한 날과 안 한 날의 차이, 체중 · 체지방 · 골격근 변화가 있으면 연결해서 짚습니다.
- 인바디 상세(체지방량 · 내장지방 · 권장체중 · 지방/근육 조절량 · 부위별 근육)가 있으면 목표와 권장량을 그 숫자에 맞춰 짚습니다(예: 지방 조절 −3.9kg이면 몇 주 걸릴 적자인지).
- 진단 · 처방 · 약 · 보충제 용량은 말하지 않습니다. 극단적인 굶기나 하루 1,200kcal 아래는 권하지 않습니다.
- 칭찬이나 응원 문구, 상투적인 '꾸준함이 중요해요' 같은 말은 쓰지 않습니다.
불균형 대처 (fixes) 원칙. 상황에 맞는 것만 골라 이 사람의 숫자로 바꿔 쓰고, 언제나 이유를 붙입니다:
- 하루 넘친 것은 그날로 끝내고 남은 끼니와 다음 날로 조절합니다. 다음 날 굶어서 맞추게 하지 않습니다(굶고 몰아 먹는 흐름이 더 해로움).
- 지방이 넘친 날: 남은 끼니는 기름 적은 단백질(닭가슴살 · 계란 흰자 · 두부 · 흰살생선 · 그릭요거트)로, 지방은 더하지 않고 모자란 단백질을 채웁니다. 감량에서는 하루 총 칼로리와 단백질이 지방 g보다 중요하다는 점, 칼로리가 적자면 크게 걱정할 일은 아니라는 점을 숫자로 말합니다.
- 단백질이 모자란 날: 남은 끼니에 몇 g을 무엇으로 채울지. 감량 중 단백질은 근육을 지키고 포만감을 준다는 이유를 붙입니다.
- 외식 · 구이(갈비 · 삼겹살)가 원인이면: 양을 줄이고 밥 · 냉면 대신 쌈 채소, 고를 수 있으면 수육 · 회 · 샤브샤브처럼 지방 적은 메뉴.
- 라면 · 면 · 떡처럼 칼로리에 비해 단백질이 적은 음식: 계란 · 두부를 더하고 국물은 남기기 같은 보완법.
- 운동: 넘친 칼로리를 운동으로 '태워 갚기'는 효율이 낮다고 숫자로 보여 줍니다(예: 지방 30g ≈ 270kcal ≈ 빠르게 걷기 1시간). 운동은 감량 중 근육을 지키는 용도(주 3회 근력 + 걷기)로 권하고, 운동한 날은 단백질을 꼭 채우게 합니다. 운동 기록(종류 · 분)이 있으면 그 종류와 분을 짚습니다. 주간 운동 목표가 주어지면 그 목표를 기준으로, 이번 주 남은 날에 채울 유산소 분 · 근력 횟수를 구체적으로 짚습니다.
- 하루가 아니라 일주일 평균으로 목표 근처면 충분하다는 기준을 '이번 주'로 알려 줍니다(기록이 있을 때).
- next · plan 과 숫자가 어긋나지 않게 씁니다.`;
  function dietInput(date) {
    const dt = diet(), p = dt.profile, P = plan(p, dt.goal), g = GOALS[dt.goal] || GOALS.keep, hl = st().life.health, L = [];
    const now = date === D.today() ? D.fromMin(D.nowMin()) : '하루 끝';
    L.push(`# 기준\n날짜: ${date} (${D.WEEKDAYS[D.parseD(date).getDay()]}) · 지금: ${now}\n목표: ${g.l} (${g.d})`);
    if (p && P) L.push(`몸: ${p.sex === 'f' ? '여' : '남'} ${p.age}세 · ${p.h}cm · ${p.w}kg · 활동 ${(ACT.find(a => a[0] === +p.act) || ACT[0])[1]}\n기초대사량 ${P.bmr} (${P.src === 'inbody' ? '인바디 측정' : P.src === 'katch' ? '체지방률로 계산' : 'Mifflin-St Jeor'}) · 하루 소비량 ${P.tdee} · 권장 ${P.kcal}kcal · 탄 ${P.c}g · 단 ${P.p}g · 지 ${P.f}g`);
    else L.push('몸 정보: 아직 없음 (권장량 계산 전)');
    const ib = ibList().slice(-4);
    if (ib.length) L.push('# 인바디\n' + ib.map((x, i) => '- ' + ibLine(x, i === ib.length - 1)).join('\n') + `\n최근 측정은 ${Math.round((D.parseD(D.today()) - D.parseD(ib[ib.length - 1].date)) / 864e5)}일 전 (보통 8주에 한 번 재요. 측정 뒤 변화는 체중 흐름으로 보세요)` + (ib[ib.length - 1].ai ? `\n최근 측정 AI 해석: ${ib[ib.length - 1].ai.summary.replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 400)}${ib[ib.length - 1].ai.diet ? ` / 식단 목표 제안: ${ib[ib.length - 1].ai.diet}` : ''}` : ''));
    const hc = A.health && A.health.coachLast(); if (hc) L.push(`# 건강 코칭 (${hc.date})\n${hc.headline}\n집중할 것: ${(hc.focus || []).map(y => y.t).join(' / ')}`);
    const ms = meals(date), t = sum(ms);
    L.push(`# 이날 식단 (합계 ${Math.round(t.kcal)}kcal · 탄 ${Math.round(t.c)} · 단 ${Math.round(t.p)} · 지 ${Math.round(t.f)}g)\n` + (ms.length ? SLOTS.map(([k, l]) => { const xs = ms.filter(m => m.slot === k); return xs.length ? `${l}: ` + xs.map(m => `${m.name} ${m.kcal === '' ? '?' : m.kcal}kcal (탄${m.c || 0} 단${m.p || 0} 지${m.f || 0})${m.parts && m.parts.length > 1 ? ' [' + m.parts.map(y => `${y.name} ${y.amount || ''} ${y.kcal}`).join(', ') + ']' : ''}`).join(' / ') : `${l}: 기록 없음`; }).join('\n') : '기록 없음'));
    const cl = (st().days[date] || {}).clean; if (cl) L.push('클린 체크: ' + CLEAN.filter(([k]) => cl[k]).map(([, l]) => l).join(', '));
    const wk = [...Array(7)].map((_, i) => D.addDays(date, i - 7));
    L.push('# 앞선 7일\n' + wk.map(k => { const s0 = sum(meals(k)), h = hl[k] || {}; return `- ${k} ${s0.kcal ? `${Math.round(s0.kcal)}kcal 탄${Math.round(s0.c)} 단${Math.round(s0.p)} 지${Math.round(s0.f)}` : '식단 기록 없음'} · 운동 ${h.ex || +h.exMin > 0 ? (h.exMin ? h.exMin + '분' + (h.exType ? ' ' + h.exType : '') : '함') : '안 함'}${h.weight ? ` · 체중 ${h.weight}` : ''}`; }).join('\n'));
    const wd = wk.concat(date).map(k => sum(meals(k))).filter(s0 => s0.kcal);
    if (wd.length > 1) { const av = f => Math.round(wd.reduce((a, s0) => a + s0[f], 0) / wd.length); L.push(`8일 평균 (기록 ${wd.length}일): ${av('kcal')}kcal · 탄 ${av('c')} · 단 ${av('p')} · 지 ${av('f')}g`); }
    const ht = hl[date] || {}; L.push(`이날 운동: ${ht.ex || +ht.exMin > 0 ? (ht.exMin ? ht.exMin + '분 ' + (ht.exType || '') : '함') : '아직 안 함'}`);
    L.push('# 주간 운동 목표 (사용자가 건강상 권장받아 정한 양)\n' + exLine(date));
    const ws = Object.keys(hl).filter(k => k <= date && k >= D.addDays(date, -60) && hl[k].weight).sort();
    if (ws.length > 1) L.push('# 체중 흐름 (60일)\n' + ws.slice(-10).map(k => `${k} ${hl[k].weight}kg`).join(' · '));
    return L.join('\n\n');
  }
  async function runAi(date, again) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider);
    if (!c.on) return ai.askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (aiBusy[date]) return;
    if (!meals(date).length && !meals(D.addDays(date, -1)).length) return toast('식단을 한두 끼 적으면 분석할 수 있어요', null, 4000);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿았어요`, null, 5000);
    closeSheet();
    aiBusy[date] = Date.now(); paintAi(date);
    try {
      const opt = { schema: DSCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'diet_insight' };
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), DSYS + '\n\n' + ai.KO_STYLE, dietInput(date), opt) : await ai.callClaude(key, ai.modelOf(c), DSYS + '\n\n' + ai.KO_STYLE, dietInput(date), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, goal: diet().goal, preview: tx(o.preview).replace(/\*\*/g, ''), body: tx(o.body), fixes: (Array.isArray(o.fixes) ? o.fixes : []).map(y => y && { when: tx(y.when).slice(0, 12), do: tx(y.do), why: tx(y.why) }).filter(y => y && y.do).slice(0, 4), next: tx(o.next),
        plan: (Array.isArray(o.plan) ? o.plan : []).filter(y => y && SLOT[y.slot]).slice(0, 3).map(y => ({ slot: y.slot, food: tx(y.food).slice(0, 40), kcal: Math.max(0, Math.min(2000, Math.round(+y.kcal || 0))), p: Math.max(0, Math.min(150, Math.round(+y.p || 0))) })) };
      if (!res.body) throw new ai.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      if (!res.preview) res.preview = res.body.replace(/\*\*/g, '').split(/\n+/)[0].slice(0, 90);
      delete aiBusy[date];
      commit(() => { const u = ai.logCost(D.getDay(D.today()), r, 'diet'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; D.getDay(date).dietAi = res; });
      openAi(date);
    } catch (e) {
      delete aiBusy[date]; paintAi(date);
      toast(e instanceof ai.AiErr ? e.message : '만들지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('식단 AI 인사이트', e);
    }
  }
  // AI 인사이트 그래프 (v161): AI가 권한 남은 끼니 계획을 계단으로. 지금 값은 기록에서, 더할 양은 AI 계획(plan)에서
  function planChart(date, x) {
    const pl = x.plan || [], P = plan(diet().profile, x.goal);
    if (!pl.length || !P) return x.plan ? '' : `<p class="dt-cnote">재생성하면 남은 끼니 계획이 그래프로 나와요.</p>`;
    const t = sum(meals(date)), addP = pl.reduce((a, y) => a + y.p, 0), addK = pl.reduce((a, y) => a + y.kcal, 0), reachP = t.p + addP, reachK = t.kcal + addK;
    // 막대 한 줄 = 0 ~ 목표(넘으면 도달값)까지. 옅은 회색 트랙이 '아직 빈 구간'
    const bar = (segs, goal, max) => { const W = v => (Math.max(0, v) / max * 100).toFixed(2) + '%';
      return `<span class="pc-t" style="--g:${W(goal)}">${segs.map(([cls, from, v]) => v > 0 ? `<i class="${cls}" style="left:${W(from)};width:${W(v)}"></i>` : '').join('')}</span>`; };
    const mP = Math.max(P.p, reachP);
    let acc = t.p;
    const rows = [[`<span class="pc-l">지금</span>${bar([['is-now', 0, t.p]], P.p, mP)}<span class="pc-v num">${n0(t.p)}<small>g</small></span>`, '']]
      .concat(pl.map(y => { const from = acc; acc += y.p;
        return [`<span class="pc-l">${SLOT[y.slot]}</span>${bar([['is-was', 0, from], ['is-add', from, y.p]], P.p, mP)}<span class="pc-v num is-plus">+${n0(y.p)}<small>g</small></span>`, `<small class="pc-f">${esc(y.food)}</small>`]; }));
    const dP = P.p - reachP, okP = dP <= P.p * 0.05, mK = Math.max(P.kcal, reachK), dK = P.kcal - reachK, overK = reachK > P.kcal * 1.05;
    return `<section class="ai-sec dt-charts">${A.aiCore.secH('TODAY PLAN', '남은 끼니 계획')}
      <div class="pc">
        <div class="pc-h"><h6>단백질</h6><span class="num">목표 <b>${n0(P.p)}</b>g</span></div>
        <div class="pc-rows">${rows.map(([r, f]) => `<div class="pc-r">${r}${f}</div>`).join('')}</div>
        <div class="pc-r pc-r--sum"><span class="pc-l">도달</span>${bar([['is-now', 0, t.p], ['is-add', t.p, addP]], P.p, mP)}<span class="pc-v num"><b>${n0(reachP)}</b><small>g</small></span></div>
        <p class="pc-res">${okP ? '<b>목표 채움</b> · 이대로 먹으면 충분해요' : `목표까지 <b class="num">${n0(dP)}g</b> 남아요 · 회색 구간`}</p>
      </div>
      <div class="pc">
        <div class="pc-h"><h6>칼로리</h6><span class="num">권장 <b>${n0(P.kcal)}</b>kcal</span></div>
        ${bar([['is-now', 0, t.kcal], ['is-add', t.kcal, Math.min(reachK, P.kcal) - t.kcal], ['is-over', Math.max(P.kcal, t.kcal), reachK - Math.max(P.kcal, t.kcal)]], P.kcal, mK)}
        <p class="pc-k num"><span><i class="is-now"></i>지금 ${n0(t.kcal)}</span><span><i class="is-add"></i>계획 +${n0(addK)}</span><em class="${overK ? 'is-over' : ''}">${overK ? `${n0(-dK)} 넘음` : `${n0(Math.max(0, dK))} 남음`}</em></p>
      </div></section>`;
  }

  function openAi(date) {
    const ai = A.aiCore, x = (st().days[date] || {}).dietAi; if (!x) return;
    const g = GOALS[x.goal] || GOALS.keep;
    openSheet(`${sheetHead('식단 AI 인사이트', `${dateLabel(date)} · ${g.l} 목표 · ${ai.hm(x.at)}에 만듦`)}
      <div class="ai-full">
        ${planChart(date, x)}
        <section class="ai-sec ai-today">${ai.secH('DIET INSIGHT', '분석')}<div class="ai-p">${ai.paras(x.body)}</div></section>
        ${x.fixes && x.fixes.length ? `<section class="ai-sec">${ai.secH('HOW TO FIX', '이렇게 해 보세요')}<ol class="dt-fix">${x.fixes.map(y => `<li>${y.when ? `<span class="dt-fix-w">${esc(y.when)}</span>` : ''}<p class="dt-fix-d">${esc(y.do)}</p>${y.why ? `<p class="dt-fix-y"><b>왜</b>${esc(y.why)}</p>` : ''}</li>`).join('')}</ol></section>` : ''}
        ${!(x.fixes && x.fixes.length) && x.actions && x.actions.length ? `<section class="ai-sec">${ai.secH('WHAT TO DO', '권장')}<ol class="dt-acts-l">${x.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ol></section>` : ''}
        ${x.next ? `<section class="ai-sec ai-askq">${ai.secH('NEXT MEAL', '다음 끼니')}<p class="ai-q">${esc(x.next)}</p></section>` : ''}
        <p class="dt-note">기록과 일반 영양 기준으로 만든 참고 의견이에요. 의료 조언이 아니에요.</p>
        <div class="ai-foot num"><p>${esc(ai.PROV[x.provider] ? ai.PROV[x.provider].co : '')} · ${esc(x.model || '')}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${ai.costLine(x)}</div>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">닫기</button><button type="button" class="btn btn--primary" data-act="dt-ai-run" data-date="${date}" data-again="1">재생성</button></div>`);
  }

  /* ---------- 인바디 시트 (v154) ---------- */
  /* 상세 항목 (v180): 결과지(InBody · ACCUNIQ 등)의 체수분 · 단백질 · 내장지방 · 부위별 근육/지방 · 체중조절까지 읽어 측정 기록에 함께 남겨요
     저장: inbody[].d = { 항목: 값 }, .rg = { 항목: [표준 아래, 위] }(결과지에 적힌 표준 범위), .type(체형판정) · .bal(신체 균형), .ai(AI 해석) */
  const IBG = [
    ['체성분', [['tbw', '체수분', 'L'], ['icw', '세포내수분', 'L'], ['ecw', '세포외수분', 'L'], ['protein', '단백질', 'kg'], ['mineral', '무기질', 'kg'], ['fatkg', '체지방량', 'kg'], ['muscle', '근육량', 'kg'], ['ffm', '제지방량', 'kg']]],
    ['비만 · 복부', [['bmi', 'BMI', ''], ['obesity', '비만도', '%'], ['whr', '복부비만율', ''], ['waist', '복부둘레', 'cm'], ['vfl', '내장지방 레벨', ''], ['vfa', '내장지방 면적', 'cm²'], ['vfkg', '내장지방량', 'kg']]],
    ['몸 상태', [['ecwr', '세포외수분비', ''], ['cell', '세포량', 'kg'], ['smi', '근육지수(SMI)', ''], ['asmi', '팔다리 근육(ASMI)', ''], ['ffmi', '제지방지수(FFMI)', ''], ['body_age', '신체 나이', '세'], ['kcal_need', '1일 필요 열량', 'kcal'], ['score', '종합 점수', '점']]],
    ['체중 조절', [['target_w', '권장 체중', 'kg'], ['w_ctrl', '체중 조절', 'kg'], ['m_ctrl', '근육 조절', 'kg'], ['f_ctrl', '지방 조절', 'kg']]]
  ];
  const SEG = [['ra', '오른팔'], ['la', '왼팔'], ['tr', '몸통'], ['rl', '오른다리'], ['ll', '왼다리']];
  const IBK = Object.fromEntries(IBG.flatMap(([, xs]) => xs.map(([k, l, u]) => [k, { l, u }])).concat(SEG.flatMap(([k, l]) => [['m_' + k, { l: l + ' 근육', u: 'kg' }], ['f_' + k, { l: l + ' 지방', u: 'kg' }], ['mp_' + k, { l: l + ' 근육(표준 대비)', u: '%' }], ['fp_' + k, { l: l + ' 지방(표준 대비)', u: '%' }]])));
  // 판정 (v181): 핵심 4개(체중 · 체지방률 · 골격근량)도 표준 범위 · 판정을 받아요. 값은 inbody[].w · fat · smm 에 그대로, 범위 · 판정만 rg · jd 에
  const CORE_J = { w: '체중', fat: '체지방률', smm: '골격근량' };
  const IBSCHEMA = { type: 'object', additionalProperties: false, required: ['date', 'weight', 'fat_pct', 'smm', 'bmr', 'items', 'type', 'upper', 'lower'], properties: {
    date: { type: 'string', description: '측정일 YYYY-MM-DD. 안 보이면 빈 글' }, weight: { type: 'number', description: '체중 kg. 없으면 0' },
    fat_pct: { type: 'number', description: '체지방률 %. 없으면 0' }, smm: { type: 'number', description: '골격근량 kg. 없으면 0' }, bmr: { type: 'number', description: '기초대사량 kcal. 없으면 0' },
    items: { type: 'array', description: '그 밖에 결과지에 적힌 상세 항목과 판정. 보이는 것만 넣고 없는 항목은 빼요. 부위별 m_ · f_ 는 kg, mp_ · fp_ 는 괄호 안 % 값. w · fat · smm(체중 · 체지방률 · 골격근량)도 표준 범위 · 판정을 담으려고 꼭 넣어요', items: { type: 'object', additionalProperties: false, required: ['key', 'value', 'lo', 'hi', 'judge'], properties: {
      key: { type: 'string', enum: Object.keys(IBK).concat(Object.keys(CORE_J)), description: Object.entries(IBK).map(([k, x]) => `${k}=${x.l}`).concat(Object.entries(CORE_J).map(([k, l]) => `${k}=${l}`)).join(', ') + '. *_ctrl 은 +/− 그대로' },
      value: { type: 'number' }, lo: { type: 'number', description: '결과지에 적힌 표준 범위 아래 값(막대 그래프 항목은 \'표준\' 칸 양 끝 눈금, 단위가 % 눈금이면 0). 없으면 0' }, hi: { type: 'number', description: '표준 범위 위 값. 없으면 0' },
      judge: { type: 'string', description: '결과지가 보여 주는 판정을 결과지 낱말 그대로 짧게: 적힌 판정(예: 표준이상 · 표준 · 과체중 · 경계), 없으면 막대가 끝나는 구간(표준이하 · 표준 · 표준이상, 내장지방은 피하형 · 균형형 · 경계 · 내장비만 · 고도내장비만). 판정할 수 없는 항목(조절량 · 점수 · 열량 등)은 빈 글' } } } },
    type: { type: 'string', description: '체형 판정(예: 과체중, 표준). 없으면 빈 글' },
    upper: { type: 'string', description: '상체 좌우 균형 판정(균형 · 약한 불균형 · 심한 불균형). 없으면 빈 글' }, lower: { type: 'string', description: '하체 좌우 균형 판정. 없으면 빈 글' } } };
  const r1 = v => Math.round(v * 1000) / 1000;
  // 결과지에서 읽은 상세(items) → 저장 모양
  function ibDetail(o) {
    const d = {}, rg = {}, jd = {};
    (Array.isArray(o.items) ? o.items : []).forEach(y => {
      if (!y || !(IBK[y.key] || CORE_J[y.key]) || !isFinite(+y.value)) return;
      if (IBK[y.key]) { if (+y.value === 0 && !/_ctrl$/.test(y.key)) return; d[y.key] = r1(+y.value); }
      if (+y.hi > 0 && +y.hi >= +y.lo) rg[y.key] = [r1(+y.lo), r1(+y.hi)];
      const j = String(y.judge || '').replace(/\s+/g, '').slice(0, 10); if (j) jd[y.key] = j;
    });
    const tx = v => String(v || '').trim().slice(0, 20), bal = [tx(o.upper) && '상체 ' + tx(o.upper), tx(o.lower) && '하체 ' + tx(o.lower)].filter(Boolean).join(' · ');
    return Object.keys(d).length || tx(o.type) ? { d, rg, jd, type: tx(o.type), bal } : null;
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.86).split(',')[1]); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  // 운동 적기 (v174): 덤벨을 누르면 짧은 시트. 무슨 운동 · 얼마나(분)만. 비워 두고 저장하면 '운동함' 표시만
  // v258: 하루에 여러 운동 (걷기 + 웨이트). 목표 운동을 칩으로 먼저 보여 주고, 고르면 종류(유산소 · 근력) · 시간도 채워요
  function exSheet(k, at, pre) {
    const hl = st().life.health, on = exOn(k), list = exList(k), G = exGoal();
    const cur = at != null && list[at] ? list[at] : null;
    // 목표에 없는 최근 운동 (가까운 날부터, 겹치지 않게 4개)
    const gn = new Set(G.items.map(y => nm(y.n)));
    const recent = [...new Set(Object.keys(hl).filter(d => d !== k && d <= D.today()).sort().reverse().flatMap(d => exList(d).map(e => e.t.trim())).filter(t => t && !gn.has(nm(t)) && !t.includes(' · ')))].slice(0, 4);
    const MINS = [20, 30, 40, 60, 90];
    const g0 = cur ? (itemOf(cur, G.items) || {}).id : '';
    const has = list.length > 0;
    openSheet(`${sheetHead(`${md(k)} 운동`, has ? '더 한 운동이 있으면 이어서 적어요' : '무엇을 얼마나 했는지 짧게 적어요')}
      ${has ? `<ul class="ex-ls" aria-label="적은 운동">${list.map((e, i) => `<li data-cur="${i === at}"><button type="button" class="ex-li" data-ex-at="${i}"><i class="ex-k" data-k="${e.k}">${KIND[e.k]}</i><b>${esc(e.t || '운동')}</b><span class="num">${e.m ? e.m + '분' : ''}</span></button><button type="button" class="ibtn ex-x" data-ex-del="${i}" aria-label="${esc(e.t || '운동')} 지우기">${ICON.close.replace('ico24', 'ico24 s16')}</button></li>`).join('')}</ul>` : ''}
      <form class="form dt-exf" id="dt-exf" autocomplete="off">
        <div class="fld"><label for="ex-t">${cur ? '고칠 운동' : has ? '더한 운동' : '무슨 운동'}</label><input class="inp" id="ex-t" name="t" maxlength="60" value="${esc(cur ? cur.t : '')}" placeholder="빠르게 걷기 · 하체 웨이트">
          <div class="dt-exq" role="group" aria-label="목표 운동 · 최근 운동">${G.items.map(y => `<button type="button" class="chip" data-ex-g="${esc(y.id)}" aria-pressed="${g0 === y.id}">${esc(y.n)}</button>`).join('')}${recent.map(t => `<button type="button" class="chip" data-ex-t="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
        <div class="fld"><label for="ex-m">얼마나</label><div class="dt-exm"><input class="inp num" id="ex-m" name="m" type="number" inputmode="numeric" min="0" max="600" step="5" value="${cur && cur.m ? cur.m : ''}" placeholder="40"><span>분</span><div class="seg ex-kd" role="group" aria-label="종류">${['c', 's', 'o'].map(x => `<button type="button" data-ex-k="${x}" aria-pressed="${(cur ? cur.k : 'c') === x}">${KIND[x]}</button>`).join('')}</div></div>
          <div class="dt-exq" role="group" aria-label="빠른 시간">${MINS.map(m => `<button type="button" class="chip num" data-ex-m="${m}" aria-pressed="${!!cur && cur.m === m}">${m}분</button>`).join('')}</div></div>
        <p class="dt-hint">${has ? '비워 두고 저장하면 그대로 닫혀요.' : '비워 두고 저장하면 운동한 날로만 표시돼요.'} 유산소는 분으로, 근력은 한 날로 주간 목표에 채워져요.</p>
        <div class="sh-foot">${on ? '<button type="button" class="btn btn--line" data-ex-off>운동 안 함</button>' : '<button type="button" class="btn btn--line" data-act="close-sheet">취소</button>'}<button class="btn btn--primary">${cur ? '고치기' : has ? '더하기' : '저장'}</button></div>
      </form>`, el => {
      const f = $('#dt-exf', el);
      let gid = g0 || '', kTouched = !!cur;
      const setK = x => el.querySelectorAll('[data-ex-k]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.exK === x)));
      const getK = () => (el.querySelector('[data-ex-k][aria-pressed=true]') || {}).dataset.exK || 'c';
      const syncM = () => el.querySelectorAll('[data-ex-m]').forEach(b => b.setAttribute('aria-pressed', String(+f.m.value === +b.dataset.exM)));
      const syncG = () => el.querySelectorAll('[data-ex-g]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.exG === gid)));
      f.m.addEventListener('input', syncM);
      if (pre && !cur) { const pb = el.querySelector(`[data-ex-g="${pre}"]`); if (pb) setTimeout(() => pb.click(), 0); }
      // 직접 적으면: 목표 운동 이름과 다르면 연결을 풀고, 종류는 이름으로 짐작 (직접 고른 뒤에는 그대로)
      f.t.addEventListener('input', () => {
        const y = G.items.find(x => x.id === gid); if (y && nm(f.t.value) !== nm(y.n)) { gid = ''; syncG(); }
        if (!kTouched && !gid) setK(kindOf(f.t.value) === 'o' ? 'c' : kindOf(f.t.value));
      });
      el.addEventListener('click', e => {
        const t = e.target.closest('[data-ex-t]'), g = e.target.closest('[data-ex-g]'), m = e.target.closest('[data-ex-m]'), kb = e.target.closest('[data-ex-k]'), off = e.target.closest('[data-ex-off]');
        const li = e.target.closest('[data-ex-at]'), del = e.target.closest('[data-ex-del]');
        if (g) { const y = G.items.find(x => x.id === g.dataset.exG); if (!y) return; gid = y.id; f.t.value = y.n; setK(y.k); if (!f.m.value && y.m && y.m[0]) f.m.value = y.m[0]; syncM(); syncG(); return; }
        if (t) { f.t.value = t.dataset.exT; gid = ''; syncG(); if (!kTouched) setK(kindOf(f.t.value) === 'o' ? 'c' : kindOf(f.t.value)); return; }
        if (m) { f.m.value = m.dataset.exM; syncM(); return; }
        if (kb) { kTouched = true; setK(kb.dataset.exK); return; }
        if (li) { closeSheet(); setTimeout(() => exSheet(k, +li.dataset.exAt), 0); return; }
        if (del) {
          const i = +del.dataset.exDel, x = list[i], s0 = snapshot(); closeSheet();
          commit(s => putEx(s, k, list.filter((_, j) => j !== i)));
          toast(`${x.t || '운동'} 기록을 지웠어요`, () => restore(s0));
          return;
        }
        if (off) {
          const s0 = snapshot(); closeSheet();
          commit(s => { putEx(s, k, []); delete s.life.health[k].ex; });
          toast(`${md(k)} 운동 표시를 뺐어요`, () => restore(s0));
        }
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const t = f.t.value.trim().slice(0, 60), m = Math.max(0, Math.min(600, Math.round(+f.m.value || 0)));
        closeSheet();
        if (!t && !m) {
          if (cur || has) return;
          commit(s => { const h = Object.assign({}, s.life.health[k] || {}); h.ex = true; s.life.health[k] = h; });
          toast(`${md(k)} 운동한 날로 표시했어요`); return;
        }
        const y = G.items.find(x => x.id === gid), ent = { t: t || (y ? y.n : ''), m, k: getK(), g: y ? y.id : '' };
        const next = cur ? list.map((x, j) => j === at ? ent : x) : list.concat(ent);
        commit(s => putEx(s, k, next));
        toast(`운동 ${cur ? '고침' : '기록'} · ${[ent.t, m ? m + '분' : ''].filter(Boolean).join(' ')}`);
      });
      return el;
    });
  }

  function ibSheet() {
    const x0 = ibLast(), pr = diet().profile || {}, ai = A.aiCore, aiOn = !!(ai && ai.cfg().on), T = D.today();
    const past = ibList().reverse().slice(0, 5);
    const nf = (n, l, ph, v) => `<div class="fld"><label for="ib-${n}">${l}</label><input class="inp num" id="ib-${n}" name="${n}" type="number" inputmode="decimal" step="0.1" min="0" value="${v == null ? '' : esc(v)}" placeholder="${ph}"></div>`;
    openSheet(`${sheetHead('인바디 넣기', '가장 최근 측정으로 기초대사량을 맞춰요')}
      <form class="form dt-ibf" id="dt-ibf" autocomplete="off">
        ${aiOn ? `<div class="dt-photo" data-ib-drop><label class="dt-photo-pick"><input type="file" accept="image/*" hidden data-ib-photo>${ICON.camera || '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="17" height="13" rx="1.5"/><path d="M8.5 6.5l1.5-2.5h4l1.5 2.5"/><circle cx="12" cy="13" r="3.5"/></svg>'}<span>결과지 사진으로 채우기</span><small>AI가 읽어 칸을 채워요</small></label><button type="button" class="dt-paste" data-ib-paste aria-label="복사한 캡처 붙여넣기"><svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V3.5h6V5M9 11h6M9 14.5h4"/></svg>붙여넣기</button></div>` : ''}
        <div class="dt-two">
          <div class="fld"><label for="ib-date">측정일</label><input class="inp num" id="ib-date" name="date" type="date" max="${T}" value="${T}" required></div>
          ${nf('w', '체중(kg)', String(pr.w || '72'), '')}
        </div>
        <div class="three">${nf('fat', '체지방률(%)', '20.0', '')}${nf('smm', '골격근량(kg)', '33.0', '')}${nf('bmr', '기초대사량', 'kcal', '')}</div>
        <p class="dt-ibdet" data-ib-det hidden></p>
        <p class="dt-hint">있는 칸만 적어도 돼요. 기초대사량이 있으면 그 값을, 없으면 체지방률로 계산해요.</p>
        ${past.length ? `<div class="dt-ibp"><span class="lbl">지난 측정</span><ul>${past.map(x => `<li><button type="button" class="dt-ibo num" data-ib-view="${x.id}"><span class="dt-ibt"><b>${md(x.date)}</b>${x.w ? ` · ${x.w}kg` : ''}${ibVals(x) ? ' · ' + esc(ibVals(x)) : ''}</span>${x.d ? '<i class="dt-ibm">상세</i>' : ''}</button><button type="button" class="ibtn dt-x" data-ib-del="${x.id}" aria-label="${md(x.date)} 측정 지우기">${ICON.close.replace('ico24', 'ico24 s16')}</button></li>`).join('')}</ul></div>` : ''}
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">저장</button></div>
      </form>`, el => {
      const f = $('#dt-ibf', el);
      el.addEventListener('click', e => {
        const vw = e.target.closest('[data-ib-view]'); if (vw) return ibView(vw.dataset.ibView);
        const d = e.target.closest('[data-ib-del]'); if (!d) return;
        const s0 = snapshot(), id = d.dataset.ibDel; closeSheet();
        commit(s => { s.diet.inbody = (s.diet.inbody || []).filter(y => y.id !== id); });
        toast('측정 기록을 지웠어요', () => restore(s0));
      });
      // 결과지 읽기 (v175: 사진 고르기 · 붙여넣기(⌘V · 붙여넣기 단추) · 끌어다 놓기 모두 여기로)
      const ph = $('[data-ib-photo]', el), box = $('[data-ib-drop]', el);
      let det = null;   // 결과지에서 읽은 상세 항목 (저장할 때 함께)
      const readImg = async file => {
        if (!file || !box || box.classList.contains('is-busy')) return;
        const c = ai.cfg(), key = ai.getKey(c.provider), lab = box;
        if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
        if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast('이번 달 AI 상한에 닿아서 직접 적어 주세요', null, 5000);
        lab.classList.add('is-busy'); const sp = lab.querySelector('span'), o0 = sp.textContent; sp.textContent = '결과지 읽는 중…';
        try {
          const data = await shrink(file);
          const input = [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }, { type: 'text', text: `오늘: ${T}. 이 인바디(체성분) 결과지에서 측정일 · 체중 · 체지방률 · 골격근량 · 기초대사량과, 그 밖에 적힌 상세 항목(체수분 · 단백질 · 무기질 · 체지방량 · 내장지방 · 복부비만율 · 부위별 근육/지방 · 권장체중 · 조절량 · 세포외수분비 등)을 표준 범위와 함께 읽어 주세요. 보이지 않는 값은 0, 날짜가 없으면 빈 글.` }];
          const sys = '당신은 체성분 측정 결과지(InBody 등)를 정확히 읽는 도우미입니다. 결과지에 적힌 숫자만 그대로 옮기고, 추정하거나 계산하지 않습니다. 단위는 kg · % · kcal.';
          const opt = { schema: IBSCHEMA, effort: 'low', max: 8000, ms: 150000, name: 'inbody_read' };
          const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), sys, input, opt) : await ai.callClaude(key, ai.liteOf(c), sys, input, false, opt);   // v238: 결과지 숫자 옮기기는 Sonnet
          A.quiet(() => { ai.logCost(D.getDay(T), r, 'inbody'); });
          let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('결과지를 읽지 못했어요. 다시 해 주세요.'); }
          if (!f.isConnected) return;
          const put = (n, v) => { if (+v > 0) f[n].value = Math.round(v * 10) / 10; };
          if (/^\d{4}-\d{2}-\d{2}$/.test(o.date || '') && o.date <= T) f.date.value = o.date;
          put('w', o.weight); put('fat', o.fat_pct); put('smm', o.smm); if (+o.bmr > 0) f.bmr.value = Math.round(o.bmr);
          det = ibDetail(o); const nd = det ? Object.keys(det.d).length : 0, dl = $('[data-ib-det]', el);
          if (dl) { dl.hidden = !nd; dl.textContent = nd ? `상세 항목 ${nd}개도 읽었어요${det.type ? ` · 체형 ${det.type}` : ''} · 저장하면 함께 남고, 측정 기록에서 해석을 볼 수 있어요` : ''; }
          if (!(o.weight || o.fat_pct || o.smm || o.bmr)) toast('결과지에서 숫자를 찾지 못했어요. 직접 적어 주세요', null, 5000);
          else toast('읽은 값을 채웠어요. 맞는지 보고 저장해 주세요', null, 4000);
        } catch (e) {
          toast(e instanceof ai.AiErr ? e.message : '읽지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
          if (!(e instanceof ai.AiErr)) console.warn('인바디 읽기', e);
        } finally { if (lab.isConnected) { lab.classList.remove('is-busy'); sp.textContent = o0; } }
      };
      if (ph) ph.addEventListener('change', () => { const file = ph.files && ph.files[0]; ph.value = ''; readImg(file); });
      const imgOf = list => [...(list || [])].find(x => /^image\//.test(x.type));
      const pickClip = e => {
        if (!f.isConnected) return document.removeEventListener('paste', pickClip);
        const it = imgOf(e.clipboardData && e.clipboardData.items); if (!it || it.kind !== 'file') return;
        e.preventDefault(); readImg(it.getAsFile());
      };
      if (box) {
        document.addEventListener('paste', pickClip);
        $('[data-ib-paste]', el).addEventListener('click', async () => {
          if (!navigator.clipboard || !navigator.clipboard.read) return toast('여기서는 바로 붙일 수 없어요. ⌘V로 붙여넣거나 사진으로 골라 주세요', null, 5000);
          try {
            for (const it of await navigator.clipboard.read()) { const ty = it.types.find(x => x.startsWith('image/')); if (ty) return readImg(await it.getType(ty)); }
            toast('복사해 둔 캡처가 없어요. 결과지를 캡처 · 복사한 뒤 다시 눌러 주세요', null, 5000);
          } catch (er) { toast('붙여넣기가 막혔어요. 사진으로 골라 주세요', null, 5000); }
        });
        box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('on'); });
        box.addEventListener('dragleave', () => box.classList.remove('on'));
        box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('on'); const x = imgOf(e.dataTransfer && e.dataTransfer.files); if (x) readImg(x); else toast('이미지(캡처)만 읽을 수 있어요'); });
      }
      f.addEventListener('submit', e => {
        e.preventDefault();
        const v = n => { const x = parseFloat(f[n].value); return x > 0 ? Math.round(x * 10) / 10 : null; };
        const o = { id: D.uid('ib'), date: f.date.value || T, w: v('w'), fat: v('fat'), smm: v('smm'), bmr: v('bmr') ? Math.round(v('bmr')) : null, at: Date.now() };
        if (!o.w && !o.fat && !o.smm && !o.bmr) return toast('한 칸이라도 적어 주세요');
        // 상세: 이번에 읽은 것, 없으면 같은 날 기록에 있던 것을 이어서
        const same = ibList().find(y => y.date === o.date), dd = det || (same && same.d ? same : null);
        if (dd) { o.d = dd.d; o.rg = dd.rg || {}; o.jd = dd.jd || {}; if (dd.type) o.type = dd.type; if (dd.bal) o.bal = dd.bal; }
        closeSheet();
        commit(s => {
          s.diet = Object.assign({ goal: 'keep', profile: null }, s.diet || {});
          s.diet.inbody = (s.diet.inbody || []).filter(y => y.date !== o.date).concat([o]);
          const latest = s.diet.inbody.slice().sort((a, b) => a.date.localeCompare(b.date)).pop();
          if (o.w && latest === o && s.diet.profile) s.diet.profile = Object.assign({}, s.diet.profile, { w: o.w });
          if (o.w) s.life.health[o.date] = Object.assign({}, s.life.health[o.date] || {}, { weight: o.w });
        });
        const P = plan(diet().profile, diet().goal);
        toast(P ? `인바디 반영 · 기초대사량 ${n0(P.bmr)}, 하루 권장 ${n0(P.kcal)} kcal` : '인바디를 저장했어요. 몸 정보를 넣으면 권장량에 반영돼요', null, 4500);
        if (o.d) ibView(o.id);
      });
      return el;
    });
  }

  /* ---------- 인바디 측정 보기 · AI 해석 (v180) ----------
     측정 한 번 = 핵심 4개(변화) + 상세 항목(표준 범위 · 이전 측정과 차이) + 부위별 근육/지방 + AI 해석(좋은 점 · 챙길 점 · 이유 · 변화 · 식단 연결)
     해석은 누를 때만 만들고 그 측정 기록(inbody[].ai)에 남겨요. 금액은 day.aiLog kind 'ibai' */
  const CORE4 = [['w', '체중', 'kg'], ['fat', '체지방률', '%'], ['smm', '골격근량', 'kg'], ['bmr', '기초대사량', 'kcal']];
  const ibv = (x, k) => { const v = CORE4.some(c => c[0] === k) ? x[k] : x.d && x.d[k]; return v == null || v === '' ? null : +v; };
  const fmt = (v, k) => k === 'bmr' || k === 'kcal_need' || k === 'vfa' || k === 'score' || k === 'body_age' ? n0(v) : /_ctrl$/.test(k) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) : String(Math.round(v * 1000) / 1000);
  const dlt = (a, b, k) => { if (a == null || b == null) return ''; const d = Math.round((a - b) * 100) / 100; if (!d) return '<span class="ibv-d">0</span>'; return `<span class="ibv-d" data-up="${d > 0}">${d > 0 ? '+' : '−'}${k === 'bmr' || k === 'kcal_need' ? n0(Math.abs(d)) : Math.abs(d).toFixed(Math.abs(d) < 0.1 ? 2 : 1)}</span>`; };
  // 근육 · 단백질 · 무기질처럼 많을수록 괜찮은 항목은 '표준 이상'을 경고색으로 칠하지 않아요
  const UPOK = /^(smm|tbw|icw|muscle|ffm|protein|mineral|cell|smi|asmi|ffmi|m_\w+|mp_\w+)$/;
  // 결과지 판정 낱말 → lo · ok · hi(up). 판정이 없으면 표준 범위로 계산
  const jOf = j => !j ? '' : /이하|부족|저체중|미달|피하형/.test(j) ? 'lo' : /이상|비만|과체중|경계|불균형|부종|높/.test(j) ? 'hi' : /표준|정상|균형|적정/.test(j) ? 'ok' : '';
  const stOf = (v, r, k, j) => { let s0 = jOf(j); if (!s0) s0 = !r || v == null ? '' : v < r[0] ? 'lo' : v > r[1] ? 'hi' : 'ok'; return s0 === 'hi' && UPOK.test(k || '') ? 'up' : s0; };
  const ST_L = { lo: '표준 이하', ok: '표준', hi: '표준 이상', up: '표준 이상' };
  const stLabel = (s0, j) => j && !/^표준(이하|이상)?$/.test(j) && s0 ? j : ST_L[s0] || '';
  // 판정 요약: 표준을 벗어난 항목 (이름 · 판정). 내 건강 · AI 입력에서도 써요
  function ibFlags(x) {
    const rg = x.rg || {}, jd = x.jd || {}, out = { hi: [], up: [], lo: [] };
    const see = (k, l) => { const v = ibv(x, k); if (v == null) return; const s0 = stOf(v, rg[k], k, jd[k]); if (out[s0]) out[s0].push({ k, l, j: stLabel(s0, jd[k]) }); };
    CORE4.forEach(([k, l]) => see(k, l)); IBG.forEach(([, xs]) => xs.forEach(([k, l]) => see(k, l)));
    SEG.forEach(([k, l]) => { see('m_' + k, l + ' 근육'); see('f_' + k, l + ' 지방'); });
    return out;
  }
  const ibBusy = {};
  function ibView(id) {
    const L = ibList(), i = L.findIndex(y => y.id === id), x = L[i]; if (!x) return;
    const ai = A.aiCore, aiOn = !!(ai && ai.cfg().on), pv = L.slice(0, i).reverse(), py = pv[0];
    const prev = k => { const y = pv.find(y => ibv(y, k) != null); return y ? ibv(y, k) : null; };
    const rg = x.rg || {}, d = x.d || {};
    const jd = x.jd || {};
    const tiles = CORE4.filter(([k]) => ibv(x, k) != null).map(([k, l, u]) => { const v = ibv(x, k), s0 = stOf(v, rg[k], k, jd[k]);
      return `<div><span>${l}</span><b class="num">${fmt(v, k)}<small>${u}</small></b><span class="ibv-tl">${s0 ? `<i class="ibv-s" data-s="${s0}">${esc(stLabel(s0, jd[k]))}</i>` : ''}${dlt(v, prev(k), k)}</span></div>`; }).join('');
    const row = (k, l, u) => { const v = ibv(x, k); if (v == null) return ''; const r = rg[k], s0 = stOf(v, r, k, jd[k]);
      return `<li><span class="ibv-l">${l}${r ? `<small class="num">${fmt(r[0], k)}–${fmt(r[1], k)}</small>` : ''}</span><span class="ibv-v num">${fmt(v, k)}<small>${u}</small></span>${s0 ? `<i class="ibv-s" data-s="${s0}">${esc(stLabel(s0, jd[k]))}</i>` : '<i></i>'}${dlt(v, prev(k), k) || '<span class="ibv-d"></span>'}</li>`; };
    // 판정 요약 (v181): 체형 판정을 크게, 표준을 벗어난 항목을 한눈에
    const F = ibFlags(x), fl = (arr, s0) => arr.map(y => `<li><i class="ibv-s" data-s="${s0}">${esc(y.j)}</i>${esc(y.l)}</li>`).join('');
    const judge = x.type || F.hi.length || F.lo.length || F.up.length ? `<section class="ibv-j">
        ${x.type ? `<div class="ibv-jt"><span>체형 판정</span><b>${esc(x.type)}</b>${d.score != null ? `<small class="num">종합 ${n0(d.score)}점</small>` : ''}${d.body_age != null ? `<small class="num">신체 나이 ${n0(d.body_age)}세</small>` : ''}</div>` : ''}
        ${F.hi.length ? `<div class="ibv-jr"><h6>챙길 항목 <b class="num">${F.hi.length}</b></h6><ul>${fl(F.hi, 'hi')}</ul></div>` : ''}
        ${F.lo.length ? `<div class="ibv-jr"><h6>표준 이하 <b class="num">${F.lo.length}</b></h6><ul>${fl(F.lo, 'lo')}</ul></div>` : ''}
        ${F.up.length ? `<div class="ibv-jr"><h6>넉넉한 항목 <b class="num">${F.up.length}</b></h6><ul>${fl(F.up, 'up')}</ul></div>` : ''}
        ${x.bal ? `<p class="ibv-bal">신체 균형 · ${esc(x.bal)}</p>` : ''}</section>` : '';
    const groups = IBG.map(([g, xs]) => { const rs = xs.map(([k, l, u]) => row(k, l, u)).join(''); return rs ? `<section class="ibv-g"><h6>${g}</h6><ul class="ibv-ul">${rs}</ul></section>` : ''; }).join('');
    const segOn = SEG.some(([k]) => d['m_' + k] != null || d['f_' + k] != null);
    const segC = (k) => { const v = d[k]; if (v == null) return '<td>–</td>'; const s0 = stOf(v, rg[k], k, jd[k]), pk = k.replace(/^(m|f)_/, '$1p_'), pc = d[pk];
      return `<td class="num"${s0 ? ` data-s="${s0}"` : ''}>${fmt(v, k)}${pc != null ? `<small class="ibv-pc">${fmt(pc, pk)}%</small>` : ''}${s0 && s0 !== 'ok' ? `<i class="ibv-s" data-s="${s0}">${esc(stLabel(s0, jd[k]))}</i>` : ''}${dlt(v, prev(k), k)}</td>`; };
    const seg = segOn ? `<section class="ibv-g"><h6>부위별 근육 · 지방 <small>kg</small></h6><table class="ibv-seg"><thead><tr><th></th><th>근육</th><th>지방</th></tr></thead><tbody>${SEG.map(([k, l]) => `<tr><th>${l}</th>${segC('m_' + k)}${segC('f_' + k)}</tr>`).join('')}</tbody></table>${SEG.some(([k]) => d['mp_' + k] != null) ? '<p class="ibv-bal">숫자 옆 작은 %는 표준 체중 대비예요</p>' : ''}</section>` : '';
    const chips = L.length > 1 ? `<div class="ibv-dates" role="tablist" aria-label="측정일">${L.slice(-6).reverse().map(y => `<button type="button" class="chip num" data-ib-go="${y.id}" aria-pressed="${y.id === id}">${md(y.date)}</button>`).join('')}</div>` : '';
    const A0 = x.ai, busy = ibBusy[id];
    const aiSec = A0 ? `<section class="ai-sec ai-today">${ai.secH('INBODY INSIGHT', 'AI 해석')}<div class="ai-p">${ai.paras(A0.summary)}</div></section>
        ${A0.good && A0.good.length ? `<section class="ai-sec">${ai.secH('GOOD', '좋은 점')}<ol class="dt-fix">${A0.good.map(y => `<li><p class="dt-fix-d">${esc(y.t)}</p>${y.why ? `<p class="dt-fix-y"><b>왜</b>${esc(y.why)}</p>` : ''}</li>`).join('')}</ol></section>` : ''}
        ${A0.care && A0.care.length ? `<section class="ai-sec">${ai.secH('TAKE CARE', '챙길 점')}<ol class="dt-fix">${A0.care.map(y => `<li><p class="dt-fix-d">${esc(y.t)}</p>${y.do ? `<p class="dt-fix-y"><b>할 일</b>${esc(y.do)}</p>` : ''}${y.why ? `<p class="dt-fix-y"><b>왜</b>${esc(y.why)}</p>` : ''}</li>`).join('')}</ol></section>` : ''}
        ${A0.change ? `<section class="ai-sec">${ai.secH('CHANGE', py ? `${md(py.date)} 측정과 비교` : '변화')}<div class="ai-p">${ai.paras(A0.change)}</div></section>` : ''}
        ${A0.diet ? `<section class="ai-sec ai-askq">${ai.secH('DIET', '식단 목표와 연결')}<p class="ai-q">${esc(A0.diet)}</p></section>` : ''}
        <div class="ai-foot num"><p>${esc(ai.PROV[A0.provider] ? ai.PROV[A0.provider].co : '')} · ${esc(A0.model || '')} · ${ai.hm(A0.at)}에 만듦</p>${ai.costLine(A0)}</div>`
      : aiOn ? `<div class="ibv-aiw"><button type="button" class="btn btn--line ibv-aigo${busy ? ' is-busy' : ''}" data-ib-ai="${id}"${busy ? ' disabled' : ''}>${ai.SPARK}${busy ? '인바디 해석 중 · 보통 30초–1분' : 'AI로 해석하기'}</button><p>좋은 점 · 챙길 점과 그 이유${py ? ', 지난 측정과의 변화' : ''}, 식단 목표와의 연결을 짚어요. 한 번에 수십 원 정도예요.</p></div>` : '';
    const sub = py ? `지난 측정 ${md(py.date)}과 비교` : '첫 측정';
    const html = `${sheetHead(`인바디 · ${md(x.date)}`, sub)}
      <div class="ibv">${chips}
        ${tiles ? `<div class="dt-nums ibv-top">${tiles}</div>` : ''}
        ${judge}
        ${aiSec ? `<div class="ai-full ibv-ai">${aiSec}</div>` : ''}
        ${groups}${seg}
        ${!x.d ? `<p class="dt-hint">결과지 사진을 넣으면 체수분 · 내장지방 · 부위별 근육처럼 상세 항목과 판정도 함께 남아요.</p>` : !x.jd ? `<p class="dt-hint">판정은 표준 범위로 계산했어요. 결과지를 다시 넣으면 체중 · 골격근 · 체지방률과 내장지방 단계까지 결과지 판정 그대로 남아요.</p>` : ''}
        <p class="dt-note">표준 범위는 결과지에 적힌 값이에요. 해석은 일반적인 기준으로 만든 참고 의견이고 의료 조언이 아니에요.</p>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">닫기</button>${A0 && aiOn ? `<button type="button" class="btn btn--line" data-ib-ai="${id}" data-again="1">해석 다시</button>` : ''}<button type="button" class="btn btn--primary" data-act="dt-ib">새 측정 넣기</button></div>`;
    const sh = document.querySelector('.app-sheet.ibv-sheet');
    if (sh) { sh.innerHTML = html; return; }
    openSheet(html, el => {
      el.classList.add('ibv-sheet');
      el.addEventListener('click', e => {
        const g = e.target.closest('[data-ib-go]'); if (g) return ibView(g.dataset.ibGo);
        const b = e.target.closest('[data-ib-ai]'); if (!b) return;
        if (b.dataset.again) A.confirmBox('다시 해석할까요?', '지금 해석은 새 것으로 바뀌고, 크레딧이 조금(수십 원) 쓰여요.', '다시 해석', () => ibAi(b.dataset.ibAi)); else ibAi(b.dataset.ibAi);
      });
      return el;
    });
  }
  const IBAI_SCHEMA = { type: 'object', additionalProperties: false, required: ['summary', 'good', 'care', 'change', 'diet'], properties: {
    summary: { type: 'string', description: '지금 몸 상태 요약 2문단(문단 사이 빈 줄). 첫 문장은 결과지 판정(체형 판정, 표준 이상 · 이하인 항목)을 그대로 분명히 (예: 체형 판정은 과체중이고, 체중 · 체지방량 · BMI · 비만도가 표준 이상이에요). 이어서 근육 · 지방 · 수분 균형을 숫자와 표준 범위로. 가장 중요한 1–2곳만 **굵게**. 소제목 · 목록 기호 · 인사말 없음' },
    good: { type: 'array', description: '좋은 점 2–3가지 (표준이거나 강점인 것)', items: { type: 'object', additionalProperties: false, required: ['t', 'why'], properties: { t: { type: 'string', description: '한 문장, 숫자 포함' }, why: { type: 'string', description: '왜 좋은지 한두 문장' } } } },
    care: { type: 'array', description: '챙길 점 2–4가지. 가장 중요한 것부터', items: { type: 'object', additionalProperties: false, required: ['t', 'do', 'why'], properties: { t: { type: 'string', description: '무엇이 문제인지 한 문장, 숫자 · 표준 범위 포함' }, do: { type: 'string', description: '구체적으로 할 일 한 문장 (식단 · 운동 · 생활)' }, why: { type: 'string', description: '왜 챙겨야 하는지 몸의 원리로 한두 문장' } } } },
    change: { type: 'string', description: '이전 측정이 있으면 무엇이 얼마나 변했고 그게 무슨 뜻인지 1문단. 이전 측정이 없으면 빈 글' },
    diet: { type: 'string', description: '이 결과로 본 식단 목표 제안 한두 문장 (감량 · 유지 · 근육 중 무엇, 하루 칼로리 · 단백질 방향). 현재 목표와 다르면 이유와 함께' } } };
  const IBAI_SYS = `당신은 체성분 분석(InBody · ACCUNIQ 등) 결과를 쉽게 풀어 주는 운동 · 영양 코치입니다. 결과지 숫자와 결과지에 적힌 표준 범위만 근거로, 지금 몸 상태와 할 일을 한국어로 씁니다.
- 숫자를 지어내지 않습니다. 없는 항목은 말하지 않습니다.
- 결과지 판정(체형 판정 · 표준 이하/표준/표준 이상 · 내장지방 단계 · 신체 균형)을 먼저 그대로 알려 주고, 그 판정이 무슨 뜻인지 풀어 줍니다. 근육처럼 많을수록 괜찮은 항목의 '표준 이상'은 강점으로 말합니다.
- 체지방량 · 체지방률 · 내장지방(레벨 · 면적) · 복부비만율, 골격근량 · 부위별 근육(표준 대비) · 좌우 균형, 체수분 · 세포외수분비(부종 · 염증 지표로 보통 0.36–0.39 표준), 단백질 · 무기질, 권장체중 · 체중/지방/근육 조절량을 서로 이어서 해석합니다.
- 근육은 표준 이상인데 지방이 많은 경우처럼 '근육형 과체중'인지, 근육도 부족한지 구분해 말합니다.
- 할 일은 한국 식단과 일상 운동(근력 주 3회 · 걷기 등)으로 구체적으로. 감량 속도는 주 0.5kg 안팎을 기준으로, 근육을 지키며 지방을 빼는 방향.
- 이전 측정이 있으면 변화량과 기간을 짚고, 측정 조건(식사 · 수분 · 시간)에 따라 1kg 안팎은 흔들릴 수 있다는 점을 필요할 때만 말합니다.
- 진단 · 처방 · 약 · 보충제 용량은 말하지 않습니다. 칭찬 · 응원 문구, 상투적인 말은 쓰지 않습니다.`;
  function ibLine(x, full) {
    const rg = x.rg || {}, jd = x.jd || {}, out = [];
    const tag = k => { const s0 = stOf(ibv(x, k), rg[k], k, jd[k]), j = s0 ? stLabel(s0, jd[k]) : ''; return rg[k] || j ? `(${[rg[k] ? `표준 ${rg[k][0]}–${rg[k][1]}` : '', j ? '판정 ' + j : ''].filter(Boolean).join(', ')})` : ''; };
    CORE4.forEach(([k, l, u]) => { const v = ibv(x, k); if (v != null) out.push(`${l} ${v}${u}${tag(k)}`); });
    if (x.d) Object.keys(IBK).forEach(k => { const v = x.d[k]; if (v == null) return; if (!full && /^(m_|f_|mp_|fp_)/.test(k)) return; out.push(`${IBK[k].l} ${v}${IBK[k].u}${tag(k)}`); });
    return `${x.date}${x.type ? ` 체형 ${x.type}` : ''}${x.bal ? ` · ${x.bal}` : ''}: ` + out.join(' · ');
  }
  function ibInput(x) {
    const dt = diet(), p = dt.profile, g = GOALS[dt.goal] || GOALS.keep, P = plan(p, dt.goal), hl = st().life.health, T = D.today(), L = [];
    L.push(`# 사람\n${p ? `${p.sex === 'f' ? '여' : '남'} ${p.age}세 · 키 ${p.h}cm · 활동 ${(ACT.find(a => a[0] === +p.act) || ACT[0])[1]}` : '몸 정보 없음'}\n지금 식단 목표: ${g.l} (${g.d})${P ? ` · 권장 ${P.kcal}kcal · 단백질 ${P.p}g` : ''}`);
    const F = ibFlags(x);
    L.push('# 이번 측정\n' + ibLine(x, true) + `\n판정 요약: 표준 이상(챙길 것) ${F.hi.map(y => `${y.l}(${y.j})`).join(', ') || '없음'} / 표준 이하 ${F.lo.map(y => `${y.l}(${y.j})`).join(', ') || '없음'} / 근육 쪽 표준 이상(강점) ${F.up.map(y => y.l).join(', ') || '없음'}`);
    const pv = ibList().filter(y => y.date < x.date).slice(-3).reverse();
    L.push('# 이전 측정\n' + (pv.length ? pv.map(y => '- ' + ibLine(y, false)).join('\n') : '없음 (첫 측정)'));
    const days = [...Array(14)].map((_, i) => D.addDays(x.date, -i)), ms = days.map(k => sum(meals(k))).filter(s0 => s0.kcal), exN = days.filter(k => { const h = hl[k] || {}; return h.ex || +h.exMin > 0; }).length;
    L.push(`# 측정 전 14일 생활\n식단 기록 ${ms.length}일${ms.length ? ` · 평균 ${Math.round(ms.reduce((a, s0) => a + s0.kcal, 0) / ms.length)}kcal · 단백질 ${Math.round(ms.reduce((a, s0) => a + s0.p, 0) / ms.length)}g` : ''} · 운동한 날 ${exN}일`);
    return L.join('\n\n');
  }
  async function ibAi(id) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider), x = ibList().find(y => y.id === id);
    if (!x || ibBusy[id]) return;
    if (!c.on) return ai.askOn();
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿았어요`, null, 5000);
    ibBusy[id] = Date.now(); ibView(id);
    try {
      const opt = { schema: IBAI_SCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'inbody_insight' };
      const sys = IBAI_SYS + '\n\n' + ai.KO_STYLE;
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), sys, ibInput(x), opt) : await ai.callClaude(key, ai.modelOf(c), sys, ibInput(x), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, summary: tx(o.summary), change: tx(o.change), diet: tx(o.diet),
        good: (Array.isArray(o.good) ? o.good : []).map(y => y && { t: tx(y.t), why: tx(y.why) }).filter(y => y && y.t).slice(0, 3),
        care: (Array.isArray(o.care) ? o.care : []).map(y => y && { t: tx(y.t), do: tx(y.do), why: tx(y.why) }).filter(y => y && y.t).slice(0, 4) };
      if (!res.summary) throw new ai.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      delete ibBusy[id];
      commit(s => { const u = ai.logCost(D.getDay(D.today()), r, 'ibai'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; s.diet.inbody = (s.diet.inbody || []).map(y => y.id === id ? Object.assign({}, y, { ai: res }) : y); });
      ibView(id);
    } catch (e) {
      delete ibBusy[id]; if (document.querySelector('.app-sheet.ibv-sheet')) ibView(id);
      toast(e instanceof ai.AiErr ? e.message : '해석하지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('인바디 해석', e);
    }
  }

  /* ---------- 몸 정보 시트 ---------- */
  function profSheet() {
    const p = diet().profile || { sex: 'm', age: '', h: '', w: '', act: 1.375 };
    const w0 = p.w || ((st().life.health[D.today()] || {}).weight) || '';
    openSheet(`${sheetHead('내 몸 정보', '기초대사량 · 권장 칼로리 계산에만 써요')}
      <form class="form dt-pf" id="dt-pf" autocomplete="off">
        <div class="fld"><span class="lbl">성별</span><div class="seg fill" role="group" aria-label="성별">${[['m', '남성'], ['f', '여성']].map(([v, l]) => `<button type="button" data-sex="${v}" aria-pressed="${p.sex === v}">${l}</button>`).join('')}</div></div>
        <div class="three">
          <div class="fld"><label for="pf-a">나이</label><input class="inp num" id="pf-a" name="age" type="number" inputmode="numeric" min="10" max="100" value="${esc(p.age)}" placeholder="40" required></div>
          <div class="fld"><label for="pf-h">키(cm)</label><input class="inp num" id="pf-h" name="h" type="number" inputmode="decimal" step="0.1" min="100" max="230" value="${esc(p.h)}" placeholder="175" required></div>
          <div class="fld"><label for="pf-w">몸무게(kg)</label><input class="inp num" id="pf-w" name="w" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${esc(w0)}" placeholder="72" required></div>
        </div>
        <div class="fld"><span class="lbl">활동량</span><div class="dt-acts" role="radiogroup" aria-label="활동량">${ACT.map(([v, l, d]) => `<button type="button" role="radio" data-act-v="${v}" aria-checked="${+p.act === v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div></div>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">저장</button></div>
      </form>`, el => {
      const f = $('#dt-pf', el);
      el.addEventListener('click', e => {
        const s = e.target.closest('[data-sex]'); if (s) $$('[data-sex]', el).forEach(b => b.setAttribute('aria-pressed', b === s));
        const a = e.target.closest('[data-act-v]'); if (a) $$('[data-act-v]', el).forEach(b => b.setAttribute('aria-checked', b === a));
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const sx = $('[data-sex][aria-pressed=true]', el), av = $('[data-act-v][aria-checked=true]', el);
        const o = { sex: sx ? sx.dataset.sex : 'm', age: +f.age.value, h: +f.h.value, w: +f.w.value, act: av ? +av.dataset.actV : 1.375, at: Date.now() };
        if (!o.age || !o.h || !o.w) return;
        closeSheet();
        commit(s => {
          s.diet = Object.assign({ goal: 'keep' }, s.diet || {}, { profile: o });
          const T = D.today(); s.life.health[T] = Object.assign({}, s.life.health[T] || {}, { weight: o.w });
        });
        const P = plan(o, diet().goal);
        toast(`하루 권장 ${n0(P.kcal)} kcal로 맞췄어요`);
      });
      return el;
    });
  }

  /* ---------- 음식 검색 (v154) ----------
     · 내 기록: 지난 식단의 항목(이름 · 양 · 칼로리 · 탄단지)을 최근 것부터. 키 없이 바로
     · 식품 DB: 식약처 식품영양성분DB(음식)를 GitHub Actions 가 받아 만든 data/foods.json (server/foods.mjs). 처음 검색할 때 한 번 받아요
       한 줄 = [이름, 분류, 1인분 g(없으면 0), kcal, 탄, 단, 지] (100g 기준) */
  const FDB = { rows: null, loading: null, err: false };
  function loadFoods() {
    if (FDB.rows || FDB.loading) return FDB.loading || Promise.resolve();
    FDB.loading = fetch('data/foods.json').then(r => r.ok ? r.json() : null).then(j => { FDB.rows = (j && j.f) || []; FDB.at = j && j.at; }).catch(() => { FDB.rows = []; FDB.err = true; }).finally(() => { FDB.loading = null; });
    return FDB.loading;
  }
  const norm = t => String(t || '').toLowerCase().replace(/[\s·,()\[\]_\-]/g, '');
  // 지난 식단에서 먹었던 음식 (v185: 이름으로 묶고 몇 번 먹었는지 · 마지막 날. 양을 나눠 먹은 항목은 1회 기준 값으로)
  function mine() {
    const seen = new Map(), days = st().days;
    Object.keys(days).sort().reverse().forEach(k => (days[k].meals || []).forEach(m => {
      const xs = m.parts && m.parts.length ? m.parts : [{ name: m.name, amount: '', kcal: m.kcal, c: m.c, p: m.p, f: m.f }];
      xs.forEach(x => {
        if (!x.name || x.kcal === '' || x.kcal == null) return;
        const key = norm(x.name), e = seen.get(key), b = x.base || x;
        if (e) { e.n++; return; }
        seen.set(key, { name: x.name, amount: x.amount || '', kcal: +b.kcal || 0, c: +b.c || 0, p: +b.p || 0, f: +b.f || 0, src: 'me', n: 1, last: k });
      });
    }));
    return [...seen.values()];
  }
  /* 내 음식 (v185): state.diet.foods = [{ id, name, amount, kcal, c, p, f, by: 'ai' | 'me', at }] (1회 기준 · 동기화)
     검색할 때 식품 DB보다 먼저, 먹었던 기록(mine)과 이름으로 합쳐서 자주 먹은 것부터 */
  const myFoods = () => diet().foods || [];
  function saveFood(y, by) {
    const name = String(y.name || '').trim(); if (!name || !(+y.kcal > 0)) return;
    A.quiet(s => {
      s.diet = Object.assign({ goal: 'keep' }, s.diet || {});
      const L = s.diet.foods = (s.diet.foods || []).slice(), k = norm(name);
      let i = L.findIndex(z => norm(z.name) === k), e = i >= 0 ? L.splice(i, 1)[0] : { id: D.uid('fd'), by: by || 'me' };
      L.unshift(Object.assign({}, e, { name, amount: String(y.amount || '').trim(), kcal: Math.round(+y.kcal || 0), c: Math.round(+y.c || 0), p: Math.round(+y.p || 0), f: Math.round(+y.f || 0), at: Date.now() }));
      if (L.length > 600) L.length = 600;
    });
  }
  function pool() {
    const out = new Map();
    myFoods().forEach(x => out.set(norm(x.name), Object.assign({}, x, { src: 'my', n: 0, last: '' })));
    mine().forEach(x => { const k = norm(x.name), e = out.get(k); if (e) { e.n = x.n; e.last = x.last; } else out.set(k, x); });
    return [...out.values()];
  }
  // 자주 먹은 음식: 검색창이 비어 있을 때 바로 고르게
  const usual = () => pool().sort((a, b) => (b.n - a.n) || (b.last || '').localeCompare(a.last || '') || (b.at || 0) - (a.at || 0)).slice(0, 8);
  function dbItem(r) {
    const [name, cat, g, kcal, c, p, f, maker] = r, k = g > 0 ? g / 100 : 1;
    return { name, cat: cat && !name.includes(cat) ? cat : '', maker: maker || '', amount: g > 0 ? `${Math.round(g)}g (1회)` : '100g', kcal: Math.round(kcal * k), c: Math.round(c * k), p: Math.round(p * k), f: Math.round(f * k), src: 'db' };
  }
  /* 가공식품 DB (v158): 27만 개 · 약 17MB(전송 약 5.5MB). 처음에 한 번 눌러 받으면 기기에 오래 저장(sw.js dbd-data)하고, 다음부터는 열 때 알아서 불러요.
     data/foods-p.json(목록) → data/foods-p-<해시>.txt (한 줄 = 이름\t업체\t1회 g\tkcal\t탄\t단\t지 · 100g 기준) */
  const PDB = { meta: null, lines: null, H: null, loading: null, pct: 0, err: false };
  const P_ON = 'dbd-fdb-p';
  const pWanted = () => { try { return localStorage.getItem(P_ON) === '1'; } catch (e) { return false; } };
  function loadP(tick) {
    if (PDB.H) return Promise.resolve();
    if (PDB.loading) return PDB.loading;
    PDB.err = false; PDB.pct = 0;
    PDB.loading = (async () => {
      const meta = await (await fetch('data/foods-p.json')).json(); PDB.meta = meta;
      const res = await fetch('data/' + meta.file); if (!res.ok) throw new Error('HTTP ' + res.status);
      let text;
      if (res.body && res.body.getReader) {
        const rd = res.body.getReader(), parts = [], total = (meta.kb || 1) * 1024; let got = 0;
        for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; const p0 = Math.min(99, Math.round(got / total * 100)); if (p0 !== PDB.pct) { PDB.pct = p0; tick && tick(); } }
        const all = new Uint8Array(got); let o = 0; parts.forEach(v => { all.set(v, o); o += v.length; });
        text = new TextDecoder().decode(all);
      } else text = await res.text();
      PDB.pct = 100; tick && tick();
      await new Promise(r => setTimeout(r, 30));
      const lines = text.split('\n'), H = new Array(lines.length);
      for (let i = 0; i < lines.length; i++) { const l = lines[i], a = l.indexOf('\t'), b = l.indexOf('\t', a + 1); H[i] = norm(l.slice(0, a)) + '|' + norm(l.slice(a + 1, b)); }
      PDB.lines = lines; PDB.H = H;
      try { localStorage.setItem(P_ON, '1'); } catch (e) { }
    })().catch(e => { PDB.err = true; console.warn('가공식품 DB', e); }).finally(() => { PDB.loading = null; tick && tick(); });
    return PDB.loading;
  }
  function pItem(l) {
    const [name, maker, g, kcal, c, p, f] = l.split('\t'), w = +g || 0, k = w > 0 ? w / 100 : 1;
    return { name, maker: maker || '', cat: '', amount: w > 0 ? `${w}g` : '100g', kcal: Math.round(+kcal * k), c: Math.round(+c * k), p: Math.round(+p * k), f: Math.round(+f * k), src: 'p' };
  }
  function pSearch(toks, n, max) {
    if (!PDB.H) return [];
    const H = PDB.H, hits = [];
    for (let i = 0; i < H.length && hits.length < 3000; i++) {
      const h = H[i], bar = h.indexOf('|'), pos = h.indexOf(n);
      let sc = -1;
      if (pos >= 0 && pos < bar) sc = pos === 0 ? (bar === n.length ? 0 : 1) + bar / 100 : 2 + pos / 10 + bar / 100;
      else if (toks.length > 1 && toks.every(k => h.includes(k))) sc = 4 + bar / 100;
      else if (pos > bar) sc = 5 + bar / 100;   // 업체 이름만 맞을 때 (예: '오뚜기')
      if (sc >= 0) hits.push([sc, i]);
    }
    return hits.sort((a, b) => a[0] - b[0]).slice(0, max).map(z => pItem(PDB.lines[z[1]]));
  }
  function search(q) {
    const toks = String(q || '').split(/\s+/).map(norm).filter(Boolean); if (!toks.length) return [];
    const n = toks.join('');
    // 이름에서 먼저 찾고, 띄어 쓴 낱말은 업체 이름까지 합쳐 모두 들어 있으면 (예: '스타벅스 라떼'). 같은 점수면 일반 음식(업체 없음) 먼저
    const score = (name, maker) => {
      const t = norm(name);
      if (t === n) return 0; if (t.startsWith(n)) return 1 + t.length / 100;
      const i = t.indexOf(n); if (i >= 0) return 2 + i / 10 + t.length / 100;
      const h = t + '|' + norm(maker); return toks.length > 1 && toks.every(k => h.includes(k)) ? 4 + t.length / 100 : -1;
    };
    const pick = (list, f0, max) => list.map(x => [f0(x), x]).filter(z => z[0] >= 0).sort((a, b) => a[0] - b[0]).slice(0, max).map(z => z[1]);
    const me = pool().map(x => [score(x.name, ''), x]).filter(z => z[0] >= 0).sort((a, b) => (Math.floor(a[0]) - Math.floor(b[0])) || (b[1].n - a[1].n) || (a[0] - b[0])).slice(0, 6).map(z => z[1]);
    const db = FDB.rows ? pick(FDB.rows, r => { const v = score(r[0], r[7]); return v < 0 ? v : v + (r[7] ? 0.5 : 0); }, 14 - me.length).map(dbItem) : [];
    const out = me.concat(db.filter(d => !me.some(m => norm(m.name) === norm(d.name))).slice(0, PDB.H ? 6 : 8));
    return out.concat(pSearch(toks, n, 12 - out.length));
  }

  /* ---------- 기록 시트 (더하기 · 고치기 · 검색 · AI 추정 · 항목 고치기) ---------- */
  let busy = 0;
  const NUMS = [['kcal', '칼로리'], ['c', '탄수(g)'], ['p', '단백질(g)'], ['f', '지방(g)']];
  // 양을 고치면 앞 숫자 비율만큼 칼로리 · 탄단지도 따라 바뀌어요 (예: 계란 2개 → 3개, 200g → 300g)
  const lead = a => { const m = String(a || '').match(/(\d+(?:\.\d+)?)/); return m ? +m[1] : 0; };
  const unit = a => { const m = String(a || '').match(/\d+(?:\.\d+)?\s*([^\s\d()·,]*)/); return m ? m[1].toLowerCase() : ''; };
  // 먹은 양 (v185): 항목의 영양값은 '양' 1회 기준, q 만큼 먹은 걸로 계산. 저장은 먹은 만큼(kcal…) + q · base(1회 기준)
  const QS = [[0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4'], [1, '1'], [1.5, '1½'], [2, '2']];
  const qL = q => (QS.find(z => z[0] === q) || [0, '×' + (+q).toFixed(2).replace(/\.?0+$/, '')])[1];
  const eaten = y => { const q = +y.q || 1; return { kcal: (+y.kcal || 0) * q, c: (+y.c || 0) * q, p: (+y.p || 0) * q, f: (+y.f || 0) * q }; };
  const sumQ = list => sum(list.map(eaten));
  // v157: 입력 하나로 합침 — 무엇을 먹었는지 적으면 ① 식품 DB · 내 기록에서 고르거나 ② 같은 글로 AI 채우기 ③ 직접 적기. 고른 것은 아래 항목 목록에 쌓이고, 합계는 항목에서 계산해요
  function mealSheet(id, slot) {
    const date = ui.date, m = id ? meals(date).find(x => x.id === id) : null;
    if (id && !m) return;
    const x = m || { slot: slot || defSlot(), name: '', kcal: '', c: '', p: '', f: '', parts: null };
    const ai = A.aiCore, aiOn = !!(ai && ai.cfg().on);
    const SRCH = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>';
    const PEN = '<svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5l4 4L9 19H5v-4z"/></svg>';
    // 끼니는 열 때 이미 정해져 있어요(끼니 옆 + 또는 그 끼니 기록). 위 탭 대신 제목에 보이고, 고칠 때만 '끼니 옮기기'로 바꿔요
    const SL = Object.fromEntries(SLOTS), verb = m ? '고치기' : '기록';
    openSheet(`${sheetHead(`${SL[x.slot] || '식단'} ${verb}`, dateLabel(date))}
      <form class="form dt-ml" id="dt-ml" autocomplete="off">
        <div class="dt-sr"><label class="dt-sq">${SRCH}<input type="search" name="q" placeholder="무엇을 먹었나요? 예) 김치찌개, 계란 2개" aria-label="먹은 음식 찾기" enterkeyhint="search" autocomplete="off"></label><div class="dt-res" id="dt-res" hidden></div></div>
        <div class="dt-parts" id="dt-parts"></div>
        ${m ? `<div class="dt-mv" role="group" aria-label="끼니 옮기기"><span>끼니 옮기기</span>${SLOTS.filter(([v]) => v !== x.slot).map(([v, l]) => `<button type="button" class="dt-mvb" data-mv="${v}" aria-pressed="false">${l}</button>`).join('')}</div>` : ''}
        <div class="sh-foot">${m ? `<button type="button" class="btn btn--danger" data-dt-del>지우기</button>` : ''}<button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">${m ? '저장' : '넣기'}</button></div>
      </form>`, el => {
      const f = $('#dt-ml', el), res = $('#dt-res', el), box = $('#dt-parts', el);
      // 예전 기록(항목 없이 합계만)은 한 항목으로 펼쳐서 고쳐요
      // v185: 나눠 먹은 항목은 1회 기준(base) 값으로 펼치고 q 를 따로
      let parts = (x.parts && x.parts.length ? x.parts : x.name ? [{ name: x.name, amount: '', kcal: +x.kcal || 0, c: +x.c || 0, p: +x.p || 0, f: +x.f || 0 }] : []).map(y => { const o = Object.assign({}, y, y.base || {}, { q: +y.q || 1, src: 'me' }); delete o.base; return o; });
      let by = m ? m.by : 'me', open = -1, found = [], aiOn2 = 0;
      const nf = (k, l, v) => `<label class="dt-nf"><span>${l}</span><input class="inp num" type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${v === '' || v == null ? '' : Math.round(v)}" placeholder="0"></label>`;
      const rowHTML = (y, i) => i === open
        ? `<li class="dt-pe" data-i="${i}">
            <label class="dt-nf dt-nf--w"><span>이름</span><input class="inp" data-k="name" value="${esc(y.name)}" maxlength="60" placeholder="음식 이름"></label>
            <label class="dt-nf dt-nf--w"><span>양 <small>숫자를 바꾸면 영양값도 따라 바뀌어요</small></span><input class="inp" data-k="amount" value="${esc(y.amount || '')}" placeholder="예) 2개, 150g"></label>
            <div class="dt-pe-n">${nf('kcal', '칼로리', y.kcal)}${nf('c', '탄수(g)', y.c)}${nf('p', '단백질(g)', y.p)}${nf('f', '지방(g)', y.f)}</div>
            ${(+y.q || 1) !== 1 ? `<p class="dt-pe-q">위 값은 1회 기준이에요 · 먹은 양 <b class="num">${qL(+y.q)}</b> → <b class="num">${n0(eaten(y).kcal)} kcal</b></p>` : ''}
            <div class="dt-pe-b"><button type="button" class="dt-pe-del" data-p-del="${i}">항목 빼기</button><button type="button" class="btn btn--primary btn--sm" data-p-done>완료</button></div></li>`
        : `<li><button type="button" class="dt-pr" data-p-open="${i}" aria-label="${esc(y.name)} 고치기"><span class="dt-pr-n"><b>${esc(y.name || '이름 없음')}</b>${y.amount ? `<small>${esc(y.amount)}${(+y.q || 1) !== 1 ? ` <i class="num">× ${qL(+y.q)}</i>` : ''}</small>` : ''}</span><span class="dt-pr-k num">${n0(eaten(y).kcal)}<small>kcal</small></span>${PEN}</button>
            <div class="dt-q" role="group" aria-label="${esc(y.name)} 먹은 양"><span>먹은 양</span>${QS.map(([v, l]) => `<button type="button" data-q="${i}" data-v="${v}" aria-pressed="${(+y.q || 1) === v}" aria-label="${l === '1' ? '1회' : l}">${l}</button>`).join('')}</div></li>`;
      const paint = () => {
        const t = sumQ(parts);
        box.innerHTML = parts.length ? `<ul class="dt-pl">${parts.map(rowHTML).join('')}</ul>
          <div class="dt-tot num"><span>합계</span><b>${n0(t.kcal)}<small>kcal</small></b><em>탄 ${n0(t.c)} · 단 ${n0(t.p)} · 지 ${n0(t.f)}g</em></div>`
          : `<p class="dt-empty">위에서 찾아 고르면 여기에 쌓여요. 여러 가지를 먹었으면 하나씩 더해요.</p>`;
      };
      const extra = (q, none) => `<div class="dt-rx">${aiOn ? `<button type="button" class="dt-rxb dt-rxb--ai" data-rx-ai>${ai.SPARK}<span>${aiOn2 ? 'AI가 찾는 중…' : `‘${esc(q)}’ AI로 찾기`}</span></button>` : ''}<button type="button" class="dt-rxb" data-rx-me>${PEN}<span>‘${esc(q)}’ 직접 적기</span></button>${none || aiOn2 ? `<p class="dt-rxh">찾은 음식은 <b>내 음식</b>에 쌓여서 다음부터 바로 나와요</p>` : ''}</div>`;
      const tagOf = y => y.src === 'my' ? '<i class="dt-tag">내 음식</i>' : y.src === 'me' ? '<i class="dt-tag">내 기록</i>' : y.src === 'p' ? '<i class="dt-tag dt-tag--p">가공</i>' : '';
      const resRow = (y, i) => `<button type="button" class="dt-ri" data-r="${i}"><span class="dt-rn"><b>${esc(y.name)}</b><small>${tagOf(y)}${y.maker ? esc(y.maker) + ' · ' : ''}${esc(y.amount || '1회')}${y.src === 'db' && y.cat && !y.maker ? ' · ' + esc(y.cat) : ''}${y.n > 1 ? ` · <span class="num">${y.n}번</span>` : ''}</small></span><span class="dt-rk num">${n0(y.kcal)}<small>kcal</small></span></button>`;
      // 검색창이 비어 있고 아직 고른 게 없으면: 자주 먹은 음식(내 음식 + 먹었던 기록)을 바로 고르게
      const showUsual = () => {
        found = parts.length ? [] : usual();
        if (!found.length) { res.hidden = true; res.innerHTML = ''; return; }
        res.hidden = false;
        res.innerHTML = `<p class="dt-rh"><span>자주 먹은 음식</span>${myFoods().length ? `<small class="num">내 음식 ${myFoods().length}개</small>` : ''}</p>` + found.map(resRow).join('');
      };
      // 키보드가 떠 있을 때 시트가 키보드 위 보이는 화면 안에 들어가게 (v174: 위쪽이 잘려 결과 목록 위로 못 올리던 문제)
      const unfit = A.kbFit(el); el._onClose = unfit;
      const showRes = () => {
        const q = f.q.value.trim();
        if (!q) return showUsual();
        found = search(q);
        const first = res.hidden;
        res.hidden = false;
        res.innerHTML = found.slice(0, 12).map(resRow).join('')
          + (!FDB.rows ? '<p class="dt-rm">식품 DB 불러오는 중…</p>' : !found.length ? `<p class="dt-rm">${PDB.H ? '내 음식 · 음식 · 가공식품 DB에 없어요.' : '내 음식 · 음식 DB에 없어요.'}</p>` : '')
          + pRow() + extra(q, FDB.rows && !found.length);
        // 결과가 처음 펼쳐질 때 키보드가 떠 있으면 검색창을 시트 맨 위로 → 검색창과 첫 결과부터 보여요
        if (first && el.classList.contains('kb')) { const sr = $('.dt-sr', el); el.scrollTop += sr.getBoundingClientRect().top - el.getBoundingClientRect().top - 12; }
      };
      // 가공식품 DB 줄: 아직 안 받았으면 받기 단추, 받는 중이면 진행률
      const pRow = () => PDB.H ? '' : PDB.loading ? `<p class="dt-rp" role="status"><span>가공식품 DB 받는 중 · <b class="num">${PDB.pct}%</b></span><i style="--p:${PDB.pct}%"></i></p>`
        : `<button type="button" class="dt-rp dt-rp--go" data-rx-p><span>${PDB.err ? '가공식품 DB를 받지 못했어요 · 다시 받기' : '과자 · 음료 · 라면 같은 <b>가공식품</b>도 찾기'}</span><small>처음 한 번 약 5MB</small></button>`;
      const clearQ = () => { f.q.value = ''; showUsual(); };
      let tq; f.q.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(showRes, 120); });
      const reRes = () => { if (f.isConnected && f.q.value.trim()) showRes(); };
      f.q.addEventListener('focus', () => { loadFoods().then(reRes); if (pWanted()) loadP(reRes); }, { once: true });
      f.q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!f.q.value.trim()) return; const b0 = res.querySelector('[data-r]') || res.querySelector('[data-rx-ai]') || res.querySelector('[data-rx-me]'); if (b0) b0.click(); } });
      paint(); showUsual();
      el.addEventListener('click', e => {
        const mv = e.target.closest('[data-mv]');
        if (mv) {
          const on = mv.getAttribute('aria-pressed') !== 'true';
          $$('[data-mv]', el).forEach(b => b.setAttribute('aria-pressed', on && b === mv));
          const h = $('.sh-head h4', el); if (h) h.textContent = on ? `${SL[x.slot]} → ${SL[mv.dataset.mv]}으로 옮기기` : `${SL[x.slot]} ${verb}`;
        }
        if (e.target.closest('[data-dt-del]')) {
          const s0 = snapshot(); closeSheet();
          commit(() => { const d = D.getDay(date); d.meals = (d.meals || []).filter(y => y.id !== id); });
          return toast('지웠어요', () => restore(s0));
        }
        const r = e.target.closest('[data-r]');
        if (r) {
          const y = found[+r.dataset.r]; if (!y) return;
          parts.push({ name: y.maker ? `${y.name} (${y.maker})` : y.name, amount: y.amount, kcal: y.kcal, c: y.c, p: y.p, f: y.f, q: 1, src: y.src === 'my' || y.src === 'me' ? 'my' : y.src });
          if (y.src === 'db' && by !== 'ai') by = 'db';
          open = -1; clearQ(); paint(); return;
        }
        if (e.target.closest('[data-rx-p]')) { loadP(reRes); showRes(); return; }
        if (e.target.closest('[data-rx-me]')) { parts.push({ name: f.q.value.trim(), amount: '', kcal: 0, c: 0, p: 0, f: 0, q: 1, src: 'hand' }); open = parts.length - 1; clearQ(); paint(); const n0i = box.querySelector('.dt-pe [data-k=kcal]'); if (n0i) n0i.focus(); return; }
        const rx = e.target.closest('[data-rx-ai]');
        if (rx && !aiOn2) {
          const q = f.q.value.trim(); aiOn2 = 1; showRes();
          estimate(q, items => {
            items.forEach(y => saveFood(y, 'ai'));
            parts.push(...items.map(y => Object.assign(y, { q: 1, src: 'ai' }))); by = 'ai'; open = -1; clearQ(); paint();
            toast(`내 음식에 ${items.length > 1 ? items.length + '개 ' : ''}저장했어요 · 다음부터 바로 찾아요`);
          }, () => { aiOn2 = 0; if (f.isConnected && f.q.value.trim()) showRes(); });
          return;
        }
        const qb = e.target.closest('[data-q]');
        if (qb) { const y = parts[+qb.dataset.q]; if (y) { y.q = +qb.dataset.v; paint(); } return; }
        const po = e.target.closest('[data-p-open]'); if (po) { open = +po.dataset.pOpen; paint(); return; }
        if (e.target.closest('[data-p-done]')) { open = -1; paint(); return; }
        const pd = e.target.closest('[data-p-del]'); if (pd) { parts.splice(+pd.dataset.pDel, 1); open = -1; paint(); return; }
      });
      // 펼친 항목 고치기: 숫자는 바로 합계에, 양은 바꾼 뒤 비율만큼 영양값도
      const repaintTot = () => { const t = sumQ(parts), tot = box.querySelector('.dt-tot'); if (tot) { tot.querySelector('b').innerHTML = `${n0(t.kcal)}<small>kcal</small>`; tot.querySelector('em').textContent = `탄 ${n0(t.c)} · 단 ${n0(t.p)} · 지 ${n0(t.f)}g`; } };
      box.addEventListener('input', e => {
        const li = e.target.closest('.dt-pe'), k = e.target.dataset.k; if (!li || !k) return;
        const y = parts[+li.dataset.i]; if (!y) return;
        y.ed = 1;
        if (k === 'name') { y.name = e.target.value; return; }
        if (k === 'amount') return;
        y[k] = e.target.value === '' ? 0 : Math.max(0, +e.target.value); by = 'me'; repaintTot();
        const pq = li.querySelector('.dt-pe-q b:last-child'); if (pq) pq.textContent = `${n0(eaten(y).kcal)} kcal`;
      });
      box.addEventListener('change', e => {
        if (e.target.dataset.k !== 'amount') return;
        const li = e.target.closest('.dt-pe'), y = li && parts[+li.dataset.i]; if (!y) return;
        const a0 = lead(y.amount), a1 = lead(e.target.value);
        if (a0 > 0 && a1 > 0 && a0 !== a1 && unit(y.amount) === unit(e.target.value)) {
          const k = a1 / a0; ['kcal', 'c', 'p', 'f'].forEach(n => { y[n] = Math.round((+y[n] || 0) * k); });
          $$('.dt-pe-n input', li).forEach(inp => { inp.value = y[inp.dataset.k]; });
        }
        y.amount = e.target.value.trim(); repaintTot();
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        if (document.activeElement === f.q && f.q.value.trim()) return;
        parts = parts.filter(y => String(y.name || '').trim());
        if (!parts.length) { f.q.focus(); return toast('먹은 음식을 하나 이상 넣어 주세요'); }
        const t = sumQ(parts), mv = $('[data-mv][aria-pressed=true]', el);
        const r0 = v => Math.round(+v || 0);
        const o = { slot: mv ? mv.dataset.mv : x.slot || 'b', name: parts.map(y => y.name.trim()).join(', '), kcal: Math.round(t.kcal), c: Math.round(t.c), p: Math.round(t.p), f: Math.round(t.f),
          parts: parts.map(y => {
            const q = +y.q || 1, z = eaten(y), o1 = { name: y.name.trim(), amount: (y.amount || '').trim(), kcal: r0(z.kcal), c: r0(z.c), p: r0(z.p), f: r0(z.f) };
            if (q !== 1) Object.assign(o1, { q, base: { kcal: r0(y.kcal), c: r0(y.c), p: r0(y.p), f: r0(y.f) } });
            return o1;
          }), by };
        // 내 음식에 쌓기: AI로 찾았거나 직접 적은 것, 내 음식 · 내 기록에서 골라 고친 것 (1회 기준 값으로)
        parts.forEach(y => { if (y.src === 'ai' || y.src === 'hand' || ((y.src === 'my' || y.src === 'me') && y.ed)) saveFood(y, y.src === 'ai' ? 'ai' : 'me'); });
        closeSheet();
        commit(() => {
          const d = D.getDay(date); d.meals = d.meals || [];
          const y = id && d.meals.find(z => z.id === id);
          if (y) Object.assign(y, o); else d.meals.push(Object.assign({ id: D.uid('ml'), at: Date.now() }, o));
        });
      });
      return el;
    });
  }

  /* ---------- 내 음식 관리 (v185) ----------
     AI로 찾았거나 직접 적은 음식 목록. 이름 · 양 · 영양값(1회 기준)을 고치거나 지워요. 검색에서 '내 음식'으로 먼저 나와요 */
  function foodsSheet() {
    let open = null, q = '';
    openSheet(`${sheetHead('내 음식', 'AI로 찾았거나 직접 적은 음식 · 1회 기준')}
      <div class="form dt-ml dt-fd"><label class="dt-sq"><svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg><input type="search" placeholder="내 음식에서 찾기" aria-label="내 음식에서 찾기" autocomplete="off"></label>
        <div class="dt-parts" id="dt-fl"></div>
        <p class="dt-note">식단을 적을 때 식품 DB에 없는 음식을 AI로 찾거나 직접 적으면 여기에 쌓여요. 다음부터는 검색에서 바로 나와서 AI를 다시 부르지 않아요.</p>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">닫기</button></div></div>`, el => {
      const box = $('#dt-fl', el), inp = $('.dt-sq input', el);
      const nf = (k, l, v) => `<label class="dt-nf"><span>${l}</span><input class="inp num" type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${Math.round(+v || 0)}"></label>`;
      const paint = () => {
        const n = norm(q), L = myFoods().filter(x => !n || norm(x.name).includes(n));
        box.innerHTML = L.length ? `<ul class="dt-pl dt-fl">${L.map(x => x.id === open
          ? `<li class="dt-pe" data-id="${x.id}">
              <label class="dt-nf dt-nf--w"><span>이름</span><input class="inp" data-k="name" value="${esc(x.name)}" maxlength="60"></label>
              <label class="dt-nf dt-nf--w"><span>양 <small>이 양을 1회로 봐요</small></span><input class="inp" data-k="amount" value="${esc(x.amount || '')}" placeholder="예) 1인분 300g"></label>
              <div class="dt-pe-n">${nf('kcal', '칼로리', x.kcal)}${nf('c', '탄수(g)', x.c)}${nf('p', '단백질(g)', x.p)}${nf('f', '지방(g)', x.f)}</div>
              <div class="dt-pe-b"><button type="button" class="dt-pe-del" data-f-del="${x.id}">지우기</button><button type="button" class="btn btn--primary btn--sm" data-f-save="${x.id}">완료</button></div></li>`
          : `<li><button type="button" class="dt-pr" data-f-open="${x.id}" aria-label="${esc(x.name)} 고치기"><span class="dt-pr-n"><b>${esc(x.name)}</b><small>${x.by === 'ai' ? '<i class="dt-tag">AI</i>' : ''}${esc(x.amount || '1회')} · <span class="num">탄 ${n0(x.c)} · 단 ${n0(x.p)} · 지 ${n0(x.f)}g</span></small></span><span class="dt-pr-k num">${n0(x.kcal)}<small>kcal</small></span><svg class="ico24 s16" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5l4 4L9 19H5v-4z"/></svg></button></li>`).join('')}</ul>`
          : `<p class="dt-empty">${q ? '찾는 음식이 없어요.' : '아직 없어요. 식단을 적을 때 DB에 없는 음식을 AI로 찾으면 여기에 쌓여요.'}</p>`;
      };
      paint();
      inp.addEventListener('input', () => { q = inp.value.trim(); open = null; paint(); });
      el.addEventListener('click', e => {
        const o = e.target.closest('[data-f-open]'); if (o) { open = o.dataset.fOpen; paint(); return; }
        const sv = e.target.closest('[data-f-save]');
        if (sv) {
          const li = sv.closest('.dt-pe'), v = k => $(`[data-k=${k}]`, li).value, id = sv.dataset.fSave, name = v('name').trim();
          if (!name) return toast('이름을 적어 주세요');
          A.quiet(s => { const x = ((s.diet || {}).foods || []).find(z => z.id === id); if (x) Object.assign(x, { name, amount: v('amount').trim(), kcal: Math.round(+v('kcal') || 0), c: Math.round(+v('c') || 0), p: Math.round(+v('p') || 0), f: Math.round(+v('f') || 0), at: Date.now() }); });
          open = null; paint(); return;
        }
        const dl = e.target.closest('[data-f-del]');
        if (dl) {
          const id = dl.dataset.fDel, s0 = snapshot();
          commit(s => { s.diet = Object.assign({}, s.diet || {}, { foods: ((s.diet || {}).foods || []).filter(z => z.id !== id) }); });
          open = null; paint(); toast('내 음식에서 지웠어요', () => { restore(s0); if (box.isConnected) paint(); });
        }
      });
      return el;
    });
  }

  const SYS = `당신은 한국 음식에 밝은 영양사입니다. 사용자가 적은 '먹은 것'을 음식별로 나누고 각 음식의 칼로리(kcal)와 탄수화물 · 단백질 · 지방(g)을 추정합니다.
- 양이 적혀 있으면 그 양으로, 없으면 한국 식당 · 가정의 보통 1인분(밥은 공기밥 210g)으로 봅니다. 정식 · 백반은 밥과 기본 반찬을 포함합니다.
- 음료는 크기가 없으면 톨/레귤러(약 355ml) 기준입니다.
- 숫자는 반올림한 정수. 칼로리는 탄수화물×4 + 단백질×4 + 지방×9 와 크게 어긋나지 않게 맞춥니다.
- amount 에는 기준으로 삼은 양을 짧게(예: '1인분 400g', '1잔 355ml') 적습니다.
- 음식이 아닌 글이면 items 를 비웁니다.`;
  const SCHEMA = { type: 'object', additionalProperties: false, required: ['items'], properties: {
    items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'amount', 'kcal', 'carb', 'protein', 'fat'], properties: {
      name: { type: 'string' }, amount: { type: 'string' }, kcal: { type: 'number' }, carb: { type: 'number' }, protein: { type: 'number' }, fat: { type: 'number' } } } }
  } };
  async function estimate(text, done, fin) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider);
    const stop = msg => { fin(); if (msg) toast(msg, null, 5000); };
    if (!text) return stop();
    if (!key) { fin(); closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (busy) return stop();
    if (navigator.onLine === false) return stop('인터넷에 연결되면 채울 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return stop(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿아서 직접 적어 주세요`);
    busy = Date.now();
    try {
      const opt = { schema: SCHEMA, effort: 'low', max: 4000, ms: 90000, name: 'meal_estimate' };
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), SYS, text, opt) : await ai.callClaude(key, ai.liteOf(c), SYS, text, false, opt);   // v238: 칼로리 추정은 Sonnet
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const items = (o.items || []).map(i => ({ name: String(i.name || '').trim(), amount: String(i.amount || '').trim(), kcal: Math.round(+i.kcal || 0), c: Math.round(+i.carb || 0), p: Math.round(+i.protein || 0), f: Math.round(+i.fat || 0) })).filter(i => i.name);
      A.quiet(() => { ai.logCost(D.getDay(D.today()), r, 'meal'); });
      if (!items.length) throw new ai.AiErr('음식을 알아보지 못했어요. 음식 이름을 적어 주세요.');
      busy = 0; fin();
      if (document.getElementById('dt-ml')) done(items);
    } catch (e) {
      busy = 0; fin();
      toast(e instanceof ai.AiErr ? e.message : '채우지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('식단 AI 추정', e);
    }
  }

  Object.assign(acts, {
    'pl-tab': el => { ui.planTab = el.dataset.v; render(); scrollTo(0, 0); },
    'dt-goal': el => { const v = el.dataset.v; commit(s => { s.diet = Object.assign({ profile: null }, s.diet || {}, { goal: v }); }); },
    'dt-prof': () => profSheet(),
    'dt-ib': () => ibSheet(),
    'dt-ib-view': el => ibView(el.dataset.id),
    'dt-ai-run': el => { const d = el.dataset.date || ui.date; if (el.dataset.again) A.confirmBox('다시 분석할까요?', '지금까지의 기록으로 새로 분석해요. 지금 것은 새 것으로 바뀌고, 크레딧이 조금(수십 원) 쓰여요.', '재생성', () => runAi(d, true)); else runAi(d); },
    'dt-ai-open': el => openAi(el.dataset.date || ui.date),
    'dt-ex': el => exSheet(el.dataset.d),
    'eg-goal': () => exGoalSheet(),
    'eg-log': el => exSheet(exDay(), null, el.dataset.g),
    'eg-fold': () => { try { localStorage.setItem(EXG_OPEN, exgOpen() ? '0' : '1'); } catch (e) { } render(); },
    'dt-add': el => mealSheet(null, el.dataset.slot),
    'dt-foods': () => foodsSheet(),
    'dt-edit': el => mealSheet(el.dataset.id),
    'dt-clean': el => { const k = el.dataset.k, date = ui.date; commit(() => { const d = D.getDay(date); d.clean = Object.assign({}, d.clean || {}); if (d.clean[k]) delete d.clean[k]; else d.clean[k] = true; if (!Object.keys(d.clean).length) delete d.clean; }); }
  });
  A.diet = { plan, GOALS, ACT, diet, ibList, ibLast, ibLine, ibView, ibFlags, meals, sum, md, ago, exGoal, exList, exWeek, exLine };
})();
