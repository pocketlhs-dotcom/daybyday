/* DAY BY DAY · 플래너 > 식단 탭 (v152)
   · 플래너 위에 '스케줄 | 식단' 탭. 스케줄은 예전 그대로(core.js views.planner), 식단은 이 파일.
   · 내 몸 정보(성별 · 나이 · 키 · 몸무게 · 활동량) → 기초대사량(Mifflin-St Jeor) · 하루 소비량(활동 계수) → 목표별 권장 칼로리 · 탄단지(g)
   · 기록: 그날(day.meals)에 끼니별로. 직접 적거나, AI 키가 있으면 음식 이름만으로 칼로리 · 탄단지를 추정해 채워요(누를 때만 · 금액은 day.aiLog kind 'meal')
   · 저장: 몸 정보 · 목표는 state.diet(동기화 core 문서), 끼니 기록 · 클린 체크는 그날 기록(달별 문서). 몸무게는 Life > 건강(life.health[날짜].weight)에도 남겨요
   · 의료 조언이 아니라 일반 공식으로 낸 추정치라는 안내를 함께 보여 줘요 */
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

  const diet = () => Object.assign({ profile: null, goal: 'keep' }, st().diet || {});
  function plan(p, goal) {
    if (!p || !p.w || !p.h || !p.age) return null;
    const bmr = 10 * p.w + 6.25 * p.h - 5 * p.age + (p.sex === 'f' ? -161 : 5);
    const tdee = bmr * (+p.act || 1.2), g = GOALS[goal] || GOALS.keep;
    // 감량이어도 기초대사량 · 최소선(여 1,200 · 남 1,500) 아래로는 권하지 않아요
    const floor = Math.max(bmr, p.sex === 'f' ? 1200 : 1500);
    const kcal = Math.round(Math.max(goal === 'cut' ? floor : 0, tdee * g.k) / 10) * 10;
    const pr = Math.round(p.w * g.p), fat = Math.round(kcal * g.f / 9);
    const carb = Math.max(0, Math.round((kcal - pr * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p: pr, f: fat, c: carb };
  }
  const meals = k => ((st().days[k] || {}).meals || []);
  const sum = list => list.reduce((t, m) => ({ kcal: t.kcal + (+m.kcal || 0), c: t.c + (+m.c || 0), p: t.p + (+m.p || 0), f: t.f + (+m.f || 0) }), { kcal: 0, c: 0, p: 0, f: 0 });
  const n0 = v => Math.round(+v || 0).toLocaleString('ko-KR');
  const defSlot = () => { const m = D.nowMin(); return m < 630 ? 'b' : m < 900 ? 'l' : m < 1260 ? 'd' : 's'; };

  // 달력 · 날짜 바: 식단 기록이 있는 날에 점
  CAL.diet = { get: () => ui.date, set: k => { ui.date = k; }, has: k => meals(k).length > 0, mark: '식단을 적은 날', max: () => null };

  /* ---------- 화면 ---------- */
  const tabsHTML = cur => `<div class="subtabs pl-tabs"><div class="tabs" role="tablist" aria-label="플래너 보기">${[['sched', '스케줄'], ['diet', '식단']].map(([v, l]) => `<button class="tab" role="tab" aria-selected="${cur === v}" data-act="pl-tab" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const base = views.planner;
  views.planner = function () {
    const html = base();
    const i = html.indexOf('<section class="datebar"');
    if (i < 0) return html;   // 프리셋 편집 화면
    const head = html.slice(0, i);
    if (ui.planTab !== 'diet') return head + tabsHTML('sched') + html.slice(i);
    const h = head.replace(/<button[^>]*data-act="ev-new"[^>]*>[^<]*<\/button>/, `<button class="btn btn--primary btn--sm" data-act="dt-add">식단 기록</button>`).replace('시간표와 일정', '식단과 영양');
    return h + tabsHTML('diet') + dateBar('diet') + dietBody() + '</div>';
  };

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
    const week = logged.length ? `<section class="sec"><header><h2>최근 7일</h2><span class="meta">평균 <b class="num">${n0(logged.reduce((a, b) => a + b, 0) / logged.length)}</b> kcal</span></header>
        <div class="kcard tight dt-week"><div class="vbars" style="--n:7">${last.map((k, i) => `<div><b>${ks[i] ? n0(ks[i] / 100) / 10 + 'k' : ''}</b><span class="col">${P ? `<u style="bottom:${(P.kcal / mx * 100).toFixed(1)}%"></u>` : ''}<i data-z="${!ks[i]}" data-over="${!!(P && ks[i] > P.kcal * 1.05)}" style="height:${Math.max(2, ks[i] / mx * 100)}%"></i></span><span class="l">${D.WEEKDAYS[D.parseD(k).getDay()]}</span></div>`).join('')}</div>${P ? '<p class="dt-legend"><u></u>권장 칼로리</p>' : ''}</div></section>` : '';
    const p = dt.profile;
    const body = P ? `<section class="sec"><header><h2>내 기준</h2><button class="btn btn--line btn--sm" data-act="dt-prof">고치기</button></header>
        <div class="kcard dt-base">
          <div class="dt-nums"><div><span>기초대사량</span><b class="num">${n0(P.bmr)}</b></div><div><span>하루 소비량</span><b class="num">${n0(P.tdee)}</b></div><div><span>권장 칼로리</span><b class="num">${n0(P.kcal)}</b></div></div>
          <p class="dt-who num">${p.sex === 'f' ? '여' : '남'} · ${p.age}세 · ${p.h}cm · ${p.w}kg · 활동 ${esc((ACT.find(a => a[0] === +p.act) || ACT[0])[1])}</p>
        </div></section>` : '';
    return `<div class="dt">${setup}${sumCard}${goalSeg}
      <section class="sec dt-meals"><header><h2>${date === D.today() ? '오늘 식단' : '이날 식단'}</h2><span class="meta">${list.length ? `${list.length}개` : '끼니 옆 + 로 적어요'}</span></header>${SLOTS.map(slotHTML).join('')}</section>
      ${clean}${week}${body}
      <p class="dt-note">기초대사량은 Mifflin-St Jeor 공식, 음식 칼로리는 일반적인 1인분 기준 추정치예요. 의료 조언이 아니니 질환 · 임신 · 약 복용 중이라면 전문가와 상의해 주세요.</p></div>`;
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

  /* ---------- 기록 시트 (더하기 · 고치기 · AI 추정) ---------- */
  let busy = 0;
  function mealSheet(id, slot) {
    const date = ui.date, m = id ? meals(date).find(x => x.id === id) : null;
    if (id && !m) return;
    const x = m || { slot: slot || defSlot(), name: '', kcal: '', c: '', p: '', f: '', parts: null };
    const ai = A.aiCore, aiOn = !!(ai && ai.cfg().on);
    const num = (n, l, v, ph) => `<div class="fld"><label for="ml-${n}">${l}</label><input class="inp num" id="ml-${n}" name="${n}" type="number" inputmode="decimal" min="0" step="any" value="${v === '' || v == null ? '' : esc(Math.round(v))}" placeholder="${ph}"></div>`;
    openSheet(`${sheetHead(m ? '식단 고치기' : '식단 기록', dateLabel(date))}
      <form class="form dt-ml" id="dt-ml" autocomplete="off">
        <div class="seg fill" role="group" aria-label="끼니">${SLOTS.map(([v, l]) => `<button type="button" data-slot="${v}" aria-pressed="${x.slot === v}">${l}</button>`).join('')}</div>
        <div class="fld"><label for="ml-n">먹은 것</label><textarea class="inp" id="ml-n" name="name" rows="2" maxlength="200" placeholder="예) 제육볶음 정식, 아이스 라떼 한 잔" required>${esc(x.name)}</textarea>
          ${aiOn ? `<div class="dt-aibar"><button type="button" class="mai-go" data-dt-ai>${ai.SPARK}<span>AI로 칼로리 · 탄단지 채우기</span></button><small>양을 함께 적으면 더 정확해요</small></div>` : `<small class="dt-hint">설정에서 AI를 켜면 음식 이름만으로 칼로리를 채울 수 있어요.</small>`}</div>
        <div class="dt-parts" id="dt-parts">${partsHTML(x.parts)}</div>
        <div class="dt-four">${num('kcal', '칼로리', x.kcal, 'kcal')}${num('c', '탄수(g)', x.c, '0')}${num('p', '단백질(g)', x.p, '0')}${num('f', '지방(g)', x.f, '0')}</div>
        <div class="sh-foot">${m ? `<button type="button" class="btn btn--danger" data-dt-del>지우기</button>` : ''}<button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">${m ? '저장' : '넣기'}</button></div>
      </form>`, el => {
      const f = $('#dt-ml', el); let parts = x.parts || null, by = m ? m.by : 'me';
      el.addEventListener('click', e => {
        const s = e.target.closest('[data-slot]'); if (s) $$('[data-slot]', el).forEach(b => b.setAttribute('aria-pressed', b === s));
        if (e.target.closest('[data-dt-del]')) {
          const s0 = snapshot(); closeSheet();
          commit(() => { const d = D.getDay(date); d.meals = (d.meals || []).filter(y => y.id !== id); });
          toast('지웠어요', () => restore(s0));
        }
        const b = e.target.closest('[data-dt-ai]'); if (b) estimate(f, b, r => { parts = r; by = 'ai'; });
      });
      // 숫자를 손으로 고치면 '직접'으로
      f.addEventListener('input', e => { if (e.target.type === 'number') by = 'me'; });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const name = f.name.value.trim(); if (!name) return;
        const sl = ($('[data-slot][aria-pressed=true]', el) || {}).dataset || {};
        const v = k => f[k].value === '' ? '' : Math.max(0, Math.round(+f[k].value));
        const o = { slot: sl.slot || 'b', name, kcal: v('kcal'), c: v('c'), p: v('p'), f: v('f'), parts, by };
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
  function partsHTML(parts) {
    if (!parts || parts.length < 2) return '';
    return `<ul class="dt-pl">${parts.map(p => `<li><span>${esc(p.name)}${p.amount ? ` <small>${esc(p.amount)}</small>` : ''}</span><b class="num">${n0(p.kcal)}</b></li>`).join('')}</ul>`;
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
  async function estimate(f, btn, done) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider), text = f.name.value.trim();
    if (!text) { f.name.focus(); return toast('먹은 것을 먼저 적어 주세요'); }
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (busy) return;
    if (navigator.onLine === false) return toast('인터넷에 연결되면 채울 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿아서 직접 적어 주세요`, null, 5000);
    busy = Date.now(); btn.classList.add('is-busy'); btn.disabled = true; const lab = btn.querySelector('span'), old = lab.textContent; lab.textContent = '추정하는 중…';
    try {
      const opt = { schema: SCHEMA, effort: 'low', max: 4000, ms: 90000, name: 'meal_estimate' };
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), SYS, text, opt) : await ai.callClaude(key, ai.modelOf(c), SYS, text, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const items = (o.items || []).map(i => ({ name: String(i.name || '').trim(), amount: String(i.amount || '').trim(), kcal: Math.round(+i.kcal || 0), c: Math.round(+i.carb || 0), p: Math.round(+i.protein || 0), f: Math.round(+i.fat || 0) })).filter(i => i.name);
      A.quiet(() => { ai.logCost(D.getDay(D.today()), r, 'meal'); });
      if (!items.length) throw new ai.AiErr('음식을 알아보지 못했어요. 음식 이름을 적어 주세요.');
      const t = sum(items);
      if (f.isConnected) {
        ['kcal', 'c', 'p', 'f'].forEach(k => { f[k].value = t[k]; });
        const pl = document.getElementById('dt-parts'); if (pl) pl.innerHTML = partsHTML(items);
        done(items);
      }
    } catch (e) {
      toast(e instanceof ai.AiErr ? e.message : '채우지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('식단 AI 추정', e);
    } finally {
      busy = 0; if (btn.isConnected) { btn.classList.remove('is-busy'); btn.disabled = false; lab.textContent = old; }
    }
  }

  Object.assign(acts, {
    'pl-tab': el => { ui.planTab = el.dataset.v; render(); scrollTo(0, 0); },
    'dt-goal': el => { const v = el.dataset.v; commit(s => { s.diet = Object.assign({ profile: null }, s.diet || {}, { goal: v }); }); },
    'dt-prof': () => profSheet(),
    'dt-add': el => mealSheet(null, el.dataset.slot),
    'dt-edit': el => mealSheet(el.dataset.id),
    'dt-clean': el => { const k = el.dataset.k, date = ui.date; commit(() => { const d = D.getDay(date); d.clean = Object.assign({}, d.clean || {}); if (d.clean[k]) delete d.clean[k]; else d.clean[k] = true; if (!Object.keys(d.clean).length) delete d.clean; }); }
  });
  A.diet = { plan, GOALS, ACT };
})();
