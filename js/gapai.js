/* DAY BY DAY · 빈 시간 코치 (v239 · v244 업무 기록 함께)
   플래너 '스케줄' 화면 오른쪽 아래에 떠 있는 3D 캐릭터 버튼 → 시트
   1) 현황: 남은 일정 · 빈 시간(곳 · 합계) · 안 끝난 핵심 목표를 바로 셈 (AI 안 부름, 무료)
   2) 바라는 것: 직접 적는 칸 (선택 · 예: 오후엔 피곤해서 가볍게, 운동 30분 넣고 싶어)
   3) '추천받기' → AI가 짧은 현황 진단(브리프) 한두 문장 + 빈 시간에 넣을 일 최대 6개
      고른 것만 그 시간 그대로 일정에 넣어요 (빈 시간 밖 · 서로 겹치는 추천은 버림, 되돌리기 있음)
   · 결과는 그날 기록(day.aiGap)에 저장 → 다시 열면 그대로 · 다른 기기에서도 보여요
   · 금액은 day.aiLog(kind 'gap') → 이번 달 금액 · AI 비용 화면에 함께 잡혀요
   · 캐릭터 그림: 직접 그린 말랑이(셰이더로 렌더, tools-src/coach/mallang.html) · icons/coach-mallang-l.webp */
(function () {
  const { D, st, ui, acts, esc, $, views, dateLabel, ICON, commit, render, openSheet, closeSheet, sheetHead, toast, snapshot, restore, fmtDur } = A;
  const CATS = D.CATS.map(c => c.id);
  const IMG = 'icons/coach-mallang-l.webp';
  const G = { busy: false, pick: {}, date: null };

  /* ---------- 빈 시간 · 현황 (규칙, 무료) ---------- */
  const fromOf = date => { const s0 = st().settings, T = D.today(); return Math.max(D.toMin(s0.dayStart || '06:00'), date === T ? Math.ceil(D.nowMin() / 5) * 5 : 0); };
  const endOf = () => { const m = D.toMin(st().settings.dayEnd || '23:30'); return m < 360 ? 1440 : m; };
  // 그날 빈 시간 [시작, 끝](분): 하루 시작(오늘이면 지금 이후) ~ 하루 끝, 캔슬 · 조정된 일정 자리는 빈 시간. 15분 넘는 것만
  function gaps(date) {
    const from = fromOf(date), endM = endOf(), out = [];
    const evs = D.getDay(date).events.filter(e => !e.cx).map(e => [D.toMin(e.start), D.toMin(e.end)]).sort((a, b) => a[0] - b[0]);
    let m = from;
    for (const [a, b] of evs) { if (b <= m) continue; if (a > m) out.push([m, Math.min(a, endM)]); m = Math.max(m, b); if (m >= endM) break; }
    if (m < endM) out.push([m, endM]);
    return out.filter(([a, b]) => b - a >= 15);
  }
  function status(date) {
    const d = D.getDay(date), T = D.today(), now = date === T ? D.nowMin() : -1;
    const left = d.events.filter(e => !e.cx && !e.done && D.toMin(e.end) > now).length;
    const gs = gaps(date), free = gs.reduce((a, [x, y]) => a + y - x, 0);
    const goals = (d.goals || []).filter(g => g.text && !g.done).length;
    return { left, gs, free, goals };
  }
  const stHTML = s => `<div class="gc-stat">${[['남은 일정', s.left + '개'], [s.gs.length ? `빈 시간 ${s.gs.length}곳` : '빈 시간', s.gs.length ? fmtDur(s.free) : '없음'], ['남은 목표', s.goals + '개']].map(([l, v]) => `<span><small>${l}</small><b class="num">${v}</b></span>`).join('')}</div>`;

  /* ---------- 떠 있는 캐릭터 버튼 ---------- */
  const fabOn = () => ui.view === 'planner' && !ui.presetEdit && (!ui.planTab || ui.planTab === 'sched') && ui.date >= D.today();
  const fabHTML = () => `<button type="button" class="gc-fab" data-act="gap-open" aria-label="빈 시간 AI 추천" title="빈 시간 AI 추천"><img src="${IMG}" alt="" width="72" height="72" decoding="async"></button>`;
  const base = views.planner;
  views.planner = function () { const html = base.apply(this, arguments); return fabOn() ? html + fabHTML() : html; };

  /* ---------- AI 부르기 ---------- */
  const STR = d => ({ type: 'string', description: d });
  const SCHEMA = {
    type: 'object', additionalProperties: false, required: ['brief', 'items'],
    properties: {
      brief: STR('지금 이날의 현황을 짧게 진단한 브리프. 두 문장 이내 (90자 안팎). 무엇이 잘 되고 있고, 남은 빈 시간을 어디에 쓰면 좋은지'),
      items: { type: 'array', description: '빈 시간에 넣을 추천 1–6개, 시간 순', items: { type: 'object', additionalProperties: false, required: ['start', 'end', 'title', 'cat', 'why'], properties: {
        start: STR('HH:MM (24시간, 반드시 주어진 빈 시간 안)'), end: STR('HH:MM (24시간, 같은 빈 시간 안)'),
        title: STR('일정에 그대로 넣을 이름. 업무는 "업무 이름: 한 걸음" (30자 안팎), 그 밖은 동사로 끝나게 (20자 안팎)'),
        cat: { type: 'string', enum: CATS },
        why: STR('왜 이 시간에 이 일인지 한 줄 (35자 안팎)') } } }
    }
  };
  const SYS = `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 안의 일정 코치예요. 이 사람의 하루 일정과 빈 시간을 보고, 짧게 현황을 진단한 뒤 빈 시간에 넣을 일을 추천해 주세요.
- 추천은 반드시 '빈 시간' 목록 안에서만. 기존 일정과 겹치거나 빈 시간을 넘으면 안 돼요. 시작 · 끝은 5분 단위.
- 먼저 안 끝난 핵심 목표, 그다음 사용자가 적은 바람, 그다음 요즘 부족한 영역(최근 7일) 순으로 채워요.
- 빈 시간을 다 채우지 말고 쉼 · 이동 · 식사 자리를 남겨요. 긴 빈 시간은 집중 일 하나(최대 2시간)와 쉼으로 나눠요. 점심 · 저녁 시간대가 비어 있으면 식사를 먼저 생각해요.
- 사용자가 적은 바람(예: 피곤함, 운동하고 싶음)이 있으면 가장 먼저 따라요.
- 업무 자리는 '업무 · 프로젝트' 목록에서 실제 업무를 골라요. 오늘 몫(Today) → 막힌 일 풀기 → 마감 가까운 일 순. 이름은 '업무 이름: 이번에 할 한 걸음'처럼 구체적으로(남은 체크 항목이 있으면 그중 하나, 막힌 일이면 막힌 이유를 푸는 행동). 시간 길이는 그 한 걸음에 맞게. why 에는 어느 프로젝트 · 왜 지금인지.
- 업무 목록이 없거나 일정에 있는 미팅을 준비할 때만 '미팅 준비' 같은 일반 이름을 쓰되, 무엇을 준비할지 한 가지를 붙여요.
- cat: 신앙 faith · 업무 work · 미팅 meet · 사업 · 디벨롭 biz · 공부 · 성장 growth · 가정 family · 건강 health · 휴식 rest · 생활 life.
- brief 는 사람에게 말하듯 짧고 따뜻하게. 숫자는 꼭 필요한 것만. 기록에 없는 마음을 지어내지 않아요. 한국어로.`;
  const cut = (v, n) => { const t = String(v == null ? '' : v).trim(); return t.length > n ? t.slice(0, n) + '…' : t; };

  /* ---------- 업무 기록 (v244) ----------
     업무 버전(work/)은 같은 주소라 이 기기 저장소(daybyday.work.v1)를 그대로 읽을 수 있어요. 업무 버전을 열 때 클라우드에서 받아 오므로,
     이 기기에서 업무 버전을 연 적이 없으면 비어 있거나 예전 것일 수 있어요. 예시 데이터(sample)는 보내지 않아요.
     보내는 것: 프로젝트 목표 · Today 몫 · 우선순위(내가 정한 순서 → 막힘 · 마감 순) 앞 6개 · 상태 · 마감 · 막힌 이유 · 남은 체크 항목 · 최근 AI 점검의 '지금 밀 일' */
  const WK_KEY = 'daybyday.work.v1';
  function workText(date) {
    let W = null; try { W = JSON.parse(localStorage.getItem(WK_KEY) || 'null'); } catch (e) { }
    const L = [];
    const dd = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return ''; const n = Math.round((D.parseD(s) - D.parseD(date)) / 864e5); return n === 0 ? '오늘 마감' : n === 1 ? '내일 마감' : n < 0 ? `마감 ${-n}일 지남` : `마감 D-${n}`; };
    const ST = { wait: '대기', doing: '진행', block: '막힘' };
    if (W && !W.sample && Array.isArray(W.projects)) W.projects.forEach(p => {
      const open = (p.tasks || []).filter(t => t && t.s !== 'done' && !t.repeat); if (!open.length) return;
      const ms = id => { const m = (p.ms || []).find(x => x.id === id); return m ? m.title : ''; };
      const o = Array.isArray(p.order) ? p.order : [], pos = t => { const i = o.indexOf(t.id); return i < 0 ? 1e6 : i; };
      const sc = t => (t.s === 'block' ? -100 : 0) + (/^\d{4}/.test(t.due || '') ? Math.round((D.parseD(t.due) - D.parseD(date)) / 864e5) : 99) * 2;
      const td = open.filter(t => t.today === date), rest = open.filter(t => t.today !== date).sort((a, b) => pos(a) - pos(b) || sc(a) - sc(b));
      const line = t => {
        const left = (t.check || []).filter(c => c && !c[1]).map(c => cut(c[0], 30)).slice(0, 3);
        return `- ${cut(t.title, 50)} [${ST[t.s] || t.s}${ms(t.ms) ? ' · ' + cut(ms(t.ms), 20) : ''}${dd(t.due) ? ' · ' + dd(t.due) : ''}]${t.s === 'block' && t.block && t.block.why ? ` 막힌 이유: ${cut(t.block.why, 60)}` : ''}${left.length ? ` · 남은 체크: ${left.join(' / ')}` : ''}`;
      };
      L.push(`### ${cut(p.title, 40)}${p.goal ? ' · 목표: ' + cut(p.goal, 60) : ''}`);
      if (td.length) L.push('오늘 몫(Today):\n' + td.map(line).join('\n'));
      if (rest.length) L.push('우선순위 순:\n' + rest.slice(0, 6).map(line).join('\n'));
      const R = p.ai && !p.ai.demo && p.ai.r, push = R && Array.isArray(R.push) ? R.push.filter(x => x && x.task).slice(0, 2) : [];
      if (push.length) L.push('최근 AI 점검의 지금 밀 일: ' + push.map(x => `${cut(x.task, 40)}${x.action ? ' → ' + cut(x.action, 70) : ''}`).join(' / '));
    });
    const s = st();
    if (!(s.meta && s.meta.sample)) (s.projects || []).filter(p => p.status !== 'done' && p.status !== 'archived').forEach(p => {
      const open = (p.tasks || []).filter(t => t && !t.done); if (!open.length) return;
      L.push(`### ${cut(p.title, 40)} (프로젝트 탭)${p.goal ? ' · 목표: ' + cut(p.goal, 60) : ''}\n` + open.slice(0, 5).map(t => `- ${cut(t.title, 50)}${t.est ? ` · 예상 ${t.est}분` : ''}`).join('\n'));
    });
    return L.length ? '## 업무 · 프로젝트 (업무 추천은 여기서 고르기)\n' + L.join('\n') : '';
  }
  function input(date, ask) {
    const s = st(), d = D.getDay(date), T = D.today(), ai = A.aiCore, c = ai.cfg();
    const wd = k => D.WEEKDAYS[D.parseD(k).getDay()], catL = x => (D.CAT[x] || D.CAT.life).label;
    const L = [`지금: ${T} (${wd(T)}) ${D.fromMin(D.nowMin())}`, `추천할 날: ${date} (${wd(date)})${date === T ? ' · 오늘' : ''} · 하루 ${s.settings.dayStart || '06:00'}–${s.settings.dayEnd || '23:30'}`];
    if (String(c.about || '').trim()) L.push('## 나에 대한 소개\n' + cut(c.about, 2000));
    const g = (d.goals || []).filter(x => x.text);
    L.push('## 핵심 목표\n' + (g.length ? g.map(x => `- ${x.text}${x.done ? ' (완료)' : ''}${x.min ? ` · ${x.min}분` : ''}`).join('\n') : '없음'));
    L.push('## 이날 일정\n' + (d.events.length ? d.events.map(e => `- ${e.start}–${e.end} ${cut(e.title, 50)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''}${e.cx ? ' (취소됨 · 빈 시간)' : e.done ? ' 완료' : ''}`).join('\n') : '없음'));
    const gs = gaps(date);
    L.push('## 빈 시간 (여기 안에서만 추천)\n' + (gs.length ? gs.map(([a, b]) => `- ${D.fromMin(a)}–${D.fromMin(b)} (${b - a}분)`).join('\n') : '없음'));
    const hs = s.habits.filter(h => h.active && !d.habits[h.id]); if (hs.length) L.push('## 이날 아직 안 한 습관\n' + hs.map(h => '- ' + h.name).join('\n'));
    // 최근 7일 영역별 실제로 끝낸 시간 → 부족한 영역
    const tot = {}; for (let i = 1; i <= 7; i++) { const x = s.days[D.addDays(date, -i)]; if (x) x.events.forEach(e => { if (e.done && !e.cx) tot[e.cat] = (tot[e.cat] || 0) + (e.act || D.toMin(e.end) - D.toMin(e.start)); }); }
    L.push('## 최근 7일 끝낸 시간 (영역별)\n' + CATS.map(k => `${catL(k)} ${Math.round((tot[k] || 0) / 6) / 10}시간`).join(' · '));
    const wk = workText(date); if (wk) L.push(wk);
    if (ask) L.push('## 사용자가 적은 바람\n' + cut(ask, 800));
    return L.join('\n\n');
  }
  const hm2 = v => { const m = String(v || '').match(/^(\d{1,2}):(\d{2})/); return m && +m[1] <= 24 && +m[2] < 60 ? Math.min(1440, +m[1] * 60 + +m[2]) : null; };
  // 빈 시간 안에 들어가는 것만 · 서로 겹치지 않게 (앞 것 우선)
  function clean(list, gs) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach(x => {
      let a = hm2(x && x.start), b = hm2(x && x.end); if (a == null || b == null) return;
      a = Math.round(a / 5) * 5; b = Math.round(b / 5) * 5; if (b - a < 10) return;
      if (!gs.some(([p, q]) => a >= p && b <= q)) return;
      if (out.some(y => y.a < b && a < y.b)) return;
      const title = cut(String(x.title || ''), 50); if (!title) return;
      out.push({ a, b, start: D.fromMin(a), end: D.fromMin(b), title, cat: CATS.includes(x.cat) ? x.cat : 'life', why: cut(String(x.why || ''), 70) });
    });
    return out.sort((x, y) => x.a - y.a).slice(0, 6).map(({ a, b, ...r }) => r);
  }
  async function run(el) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider), date = G.date;
    if (G.busy) return;
    if (!c.on) return ai.askOn();
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (navigator.onLine === false) return toast('인터넷에 연결되면 추천받을 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿았어요`, null, 5000);
    const gs = gaps(date); if (!gs.length) return toast('하루 끝까지 빈 시간이 없어요', null, 4000);
    const t = $('#gc-ask', el), ask = String(t && t.value || '').trim();
    G.busy = true; paint(el, ask);
    try {
      const opt = { schema: SCHEMA, effort: 'low', max: 6000, name: 'gap_coach' };
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), SYS, input(date, ask), opt) : await ai.callClaude(key, ai.modelOf(c), SYS, input(date, ask), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const res = { at: Date.now(), ask, brief: cut(String(o.brief || '').replace(/\*\*/g, ''), 200), items: clean(o.items, gs), usd: null };
      commit(() => { const u = ai.logCost(D.getDay(D.today()), r, 'gap'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; D.getDay(date).aiGap = res; }, { render: false });
      G.busy = false; G.pick = {}; res.items.forEach((x, i) => { G.pick[i] = true; });
      paint(el);
    } catch (e) {
      G.busy = false; paint(el, ask);
      toast(e instanceof ai.AiErr ? e.message : '추천을 받지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('빈 시간 추천', e);
    }
  }

  /* ---------- 시트 ---------- */
  // 넣으려는 추천이 지금 일정과 겹치는지 (추천 받은 뒤 시간표가 바뀌었을 수 있어서 넣기 전에 다시 봐요)
  const clashOf = (date, x) => D.getDay(date).events.find(e => !e.cx && D.toMin(e.start) < D.toMin(x.end) && D.toMin(x.start) < D.toMin(e.end));
  const head = date => `<div class="sh-head gc-head"><img class="gc-av" src="${IMG}" alt="" width="40" height="40"><div><h4>빈 시간 추천</h4><p class="muted">${dateLabel(date)}</p></div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>`;
  function inputHTML(date, ask) {
    const s = status(date), ai = A.aiCore, on = ai && ai.cfg().on;
    return `${head(date)}
      <div class="gc-body">${stHTML(s)}
        <label class="gc-lbl" for="gc-ask">바라는 것 <span class="muted">선택</span></label>
        <textarea class="inp gc-ask" id="gc-ask" rows="3" placeholder="예: 오후엔 피곤해서 가볍게 · 운동 30분은 꼭 넣고 싶어"${G.busy ? ' readonly' : ''}>${esc(ask || '')}</textarea>
        <p class="muted gc-note">${on ? '일정 · 핵심 목표 · 최근 7일 기록을 AI에게 보내 짧게 진단하고, 빈 시간에 넣을 일을 골라 드려요.' : 'AI 브리핑이 꺼져 있어요. 설정에서 켜면 추천받을 수 있어요.'}</p></div>
      <div class="sh-foot">${D.getDay(date).aiGap && !G.busy ? '<button type="button" class="btn btn--line" data-gc="last">지난 추천</button>' : '<button type="button" class="btn btn--line" data-act="close-sheet">닫기</button>'}<button type="button" class="btn btn--primary" data-gc="run"${G.busy || !s.gs.length ? ' disabled' : ''}>${G.busy ? '살펴보는 중…' : s.gs.length ? '추천받기' : '빈 시간 없음'}</button></div>`;
  }
  function resultHTML(date, r) {
    const ai = A.aiCore, n = r.items.filter((x, i) => G.pick[i] && !x.added).length;
    return `${head(date)}
      <div class="gc-body">${stHTML(status(date))}
        ${r.brief ? `<p class="gc-brief">${esc(r.brief)}</p>` : ''}
        ${r.ask ? `<p class="gc-asked muted">바란 것 · ${esc(r.ask)}</p>` : ''}
        ${r.items.length ? `<ul class="tp-list gc-list">${r.items.map((x, i) => { const cl = !x.added && clashOf(date, x);
          return `<li class="tp-it" data-on="${!!G.pick[i] && !x.added && !cl}">
          ${x.added ? '<span class="gc-done" aria-label="넣음">✓</span>' : `<button type="button" class="chk" role="checkbox" aria-checked="${!!G.pick[i] && !cl}" data-gc="pick" data-i="${i}" aria-label="${esc(x.title)} 고르기"${cl ? ' disabled' : ''}></button>`}
          <div class="tp-txt"><b><i class="cat gc-cat" data-cat="${x.cat}"></i>${esc(x.title)}</b><span class="tp-meta">${x.added ? '<i class="tp-when" data-w="added">일정에 넣음</i>' : cl ? '<i class="tp-when" data-w="clash">겹침</i>' : ''}${x.why ? `<span>${esc(x.why)}</span>` : ''}</span></div>
          <span class="tp-time num">${x.start}–${x.end}</span></li>`; }).join('')}</ul>`
          : '<p class="muted">이번에는 넣을 만한 일을 찾지 못했어요. 바라는 것을 적고 다시 받아 보세요.</p>'}
        <p class="muted gc-note">${ai.hm(r.at)}에 추천${r.usd != null ? ' · 약 ' + ai.won(r.usd) : ''}</p></div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-gc="again">다시 받기</button>${r.items.length ? `<button type="button" class="btn btn--primary" data-gc="add"${n ? '' : ' disabled'}>${n ? n + '개 일정에 넣기' : '고른 일 없음'}</button>` : '<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button>'}</div>`;
  }
  let view = 'input';
  function paint(el, ask) {
    el = el || document.querySelector('.app-sheet.gc-sheet'); if (!el) return;
    const r = D.getDay(G.date).aiGap;
    el.innerHTML = view === 'result' && r && !G.busy ? resultHTML(G.date, r) : inputHTML(G.date, ask);
  }
  function add() {
    const date = G.date, r = D.getDay(date).aiGap; if (!r) return;
    const b = snapshot(); let n = 0;
    commit(() => {
      const d = D.getDay(date);
      r.items.forEach((x, i) => {
        if (!G.pick[i] || x.added || clashOf(date, x)) return;
        d.events.push(D.eventFrom({ title: x.title, start: x.start, end: x.end, cat: x.cat, memo: x.why }, { t: 'ai-gap' })); D.sortEv(d.events);
        x.added = true; n++;
      });
    });
    if (!n) return toast('넣을 수 있는 추천이 없어요');
    closeSheet();
    toast(`빈 시간에 ${n}개 넣었어요`, () => restore(b), 7000);
  }
  function mount(el) {
    el.classList.add('gc-sheet');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-gc]'); if (!b) return;
      const a = b.dataset.gc;
      if (a === 'run') { view = 'result'; run(el); }
      if (a === 'again') { view = 'input'; const r = D.getDay(G.date).aiGap; paint(el, r && r.ask); setTimeout(() => { const t = $('#gc-ask', el); if (t) t.focus(); }, 50); }
      if (a === 'last') { view = 'result'; const r = D.getDay(G.date).aiGap; G.pick = {}; r.items.forEach((x, i) => { G.pick[i] = !x.added; }); paint(el); }
      if (a === 'pick') { G.pick[b.dataset.i] = !G.pick[b.dataset.i]; paint(el); }
      if (a === 'add') add();
    });
  }
  function open() {
    const date = ui.date, r = D.getDay(date).aiGap;
    G.date = date; G.pick = {};
    // 오늘 받은 추천이 1시간 안이면 결과부터, 아니면 새로 받는 화면부터
    view = r && Date.now() - r.at < 3600e3 ? 'result' : 'input';
    if (r) r.items.forEach((x, i) => { G.pick[i] = !x.added; });
    openSheet('', mount); paint();
  }
  acts['gap-open'] = () => open();
})();
