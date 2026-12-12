/* DAY BY DAY · WORK (업무 버전 ver2) · 시안 v0.1
   보면서 다듬기 위한 첫 화면입니다. 데이터는 이 브라우저에만 저장되고(daybyday.work.v0), Day by Day 기록과 섞이지 않습니다.
   구조: 프로젝트 → 단계(마일스톤, 비중) → 업무(상태 · 기간 · 선행 업무 · 체크리스트 · 인사이트)
   진척도 = 단계마다 (완료 업무 / 업무 수) × 단계 비중 의 합 · 계획 = 오늘까지 끝났어야 할 업무로 같은 계산 */
(() => {
  'use strict';
  const KEY = 'daybyday.work.v1';   // v168: 단계 비중 자동 · AI 예시가 들어간 새 예시 데이터로 (v0 시안 데이터는 두고 안 씀)
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DAY = 864e5;
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const T0 = today0();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = n => iso(new Date(T0.getTime() + n * DAY));           // 오늘 기준 n일 뒤 (예시 데이터가 늘 '지금'처럼 보이게)
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const diff = s => Math.round((pd(s) - T0) / DAY);
  const md = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const WD = '일월화수목금토';
  const mdw = s => `${md(s)}(${WD[pd(s).getDay()]})`;
  const dueTxt = s => { const n = diff(s); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : n < 0 ? `${-n}일 지남` : `D-${n}`; };
  const ST = { wait: '대기', doing: '진행', block: '막힘', done: '완료' };
  const I = {
    plus: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',
    dep: '<svg class="i s" viewBox="0 0 16 16"><path d="M3 3v5a2 2 0 0 0 2 2h8"/><path d="m10 7 3 3-3 3"/></svg>',
    rep: '<svg class="i s" viewBox="0 0 16 16"><path d="M12.5 6A5 5 0 0 0 3.6 4.6M3.5 10a5 5 0 0 0 8.9 1.4"/><path d="M3.5 2v3h3M12.5 14v-3h-3"/></svg>',
    ins: '<svg class="i s spk" viewBox="0 0 16 16"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z"/></svg>',   // 인사이트 = 개인 버전과 같은 엣지 있는 별
    up: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>',
    x: '<svg class="i" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    today: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></svg>',
    week: '<svg class="i" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/></svg>',
    block: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M3.8 12.2l8.4-8.4"/></svg>',
    bulb: '<svg class="i spk" viewBox="0 0 16 16"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z"/></svg>',
    review: '<svg class="i" viewBox="0 0 16 16"><path d="M2 13.5h12M4 11V7M8 11V3.5M12 11V8.5"/></svg>',
    spark: '<svg class="i s spk" viewBox="0 0 16 16"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z"/></svg>',
    lt: '<svg class="i" viewBox="0 0 16 16"><path d="m10 3.5-4.5 4.5 4.5 4.5"/></svg>',
    gt: '<svg class="i" viewBox="0 0 16 16"><path d="m6 3.5 4.5 4.5-4.5 4.5"/></svg>',
    more: '<svg class="i" viewBox="0 0 16 16"><circle cx="3.5" cy="8" r=".6" fill="currentColor"/><circle cx="8" cy="8" r=".6" fill="currentColor"/><circle cx="12.5" cy="8" r=".6" fill="currentColor"/></svg>',
    tmpl: '<svg class="i" viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><path d="M11.5 9v5M9 11.5h5"/></svg>'
  };

  /* ---------- 예시 데이터: 파우치 활성화 ---------- */
  function sample() {
    let n = 0; const id = () => 't' + (++n);
    const T = (ms, title, s, start, due, o = {}) => Object.assign({ id: id(), ms, title, s, start: at(start), due: at(due), after: [], notes: [], check: [] }, o);
    const t = [
      T('m1', '타깃 · 소구점 정리', 'done', -11, -9, { check: [['30대 직장인 · 가방 속 정리', 1], ['경쟁 3사 비교', 1]] }),
      T('m1', '랜딩 카피 쓰기', 'done', -9, -6),
      T('m1', '상세 이미지 촬영', 'doing', -3, 1, { check: [['사용 장면 컷 4장', 1], ['디테일 컷 6장', 0], ['보정', 0]] }),
      T('m1', '랜딩 디자인', 'doing', -2, 3),
      T('m1', '랜딩 개발 · 오픈', 'wait', 3, 6),
      T('m2', '비즈니스 계정 · 픽셀 설치', 'block', -2, 0, { block: { since: at(-3), why: '개발사에 관리자 권한 요청 → 답 없음' }, check: [['비즈니스 관리자 만들기', 1], ['개발사 권한 받기', 0], ['픽셀 · 전환 API 설치', 0]] }),
      T('m2', '광고 소재 3종 제작', 'doing', -1, 6, { check: [['꺼내기 쉬움 컷', 0], ['수납력 컷', 0], ['선물용 컷', 0]] }),
      T('m2', '타깃 오디언스 설정', 'wait', 5, 7),
      T('m2', '예산 · 입찰 설정', 'wait', 7, 8),
      T('m2', '광고 시작', 'wait', 10, 10),
      T('m3', '주 1회 광고 성과 점검', 'wait', 14, 50, { repeat: '매주 월' }),
      T('m3', '소재 A/B 교체', 'wait', 17, 24),
      T('m3', '예산 증액 판단', 'wait', 24, 24),
      T('m3', '구매 후기 이벤트', 'wait', 20, 34)
    ];
    const by = s => t.find(x => x.title === s).id;
    Object.entries({ '랜딩 디자인': ['랜딩 카피 쓰기'], '랜딩 개발 · 오픈': ['랜딩 디자인', '상세 이미지 촬영'], '타깃 오디언스 설정': ['타깃 · 소구점 정리'],
      '예산 · 입찰 설정': ['타깃 오디언스 설정'], '광고 시작': ['랜딩 개발 · 오픈', '비즈니스 계정 · 픽셀 설치', '광고 소재 3종 제작', '예산 · 입찰 설정'],
      '주 1회 광고 성과 점검': ['광고 시작'], '소재 A/B 교체': ['광고 시작'], '예산 증액 판단': ['주 1회 광고 성과 점검'] })
      .forEach(([k, v]) => { t.find(x => x.title === k).after = v.map(by); });
    const ins = [
      { id: 'i1', date: at(0), text: '광고 시작이 이대로면 랜딩은 늦어도 오픈 4일 전엔 나와야 검수 · 픽셀 확인 시간이 생김. 디자인을 하루 당기기.', task: by('랜딩 디자인') },
      { id: 'i2', date: at(-1), text: '경쟁사 랜딩은 첫 화면이 전부 사용 장면. 우리도 "가방 속에서 바로 꺼내는" 장면을 첫 컷으로.', task: by('상세 이미지 촬영') },
      { id: 'i3', date: at(-3), text: '지인 5명 반응: "수납"보다 "꺼내기 쉬움"에 더 끌림 → 광고 소재 A/B로 확인해 보기.', task: by('랜딩 카피 쓰기'), made: by('소재 A/B 교체') },
      { id: 'i4', date: at(-6), text: '픽셀은 개발사 권한이 필요함. 다음 프로젝트에선 1단계 첫 업무로 미리 요청하기.', task: by('비즈니스 계정 · 픽셀 설치') }
    ];
    // 지난 기록(캘린더용): 완료는 마감날, 진행은 시작날, 막힘은 막힌 날
    t.forEach(x => { x.log = []; if (x.s !== 'wait') x.log.push({ d: x.start, s: 'doing' }); if (x.s === 'done') x.log.push({ d: x.due, s: 'done' }); if (x.block) x.log.push({ d: x.block.since, s: 'block' }); });
    const px = t.find(x => x.title === '비즈니스 계정 · 픽셀 설치');
    px.ai = { demo: true, at: at(0), model: '', r: {
      guess: '개발사 담당자가 요청을 우선순위로 보지 않았거나, 무엇을 해 줘야 하는지 정확히 몰라 미루고 있을 수 있어요.',
      options: [
        { title: '개발사에 전화로 직접 요청', how: '메일 대신 담당자에게 바로 전화해 "비즈니스 관리자에 관리자 권한 추가"만 5분이면 된다고 구체적으로 알려 주고, 오늘 안에 해 달라고 날짜를 정해요.', size: '30분' },
        { title: '파트너 권한만 받아 직접 설치', how: '전체 관리자 대신 내 비즈니스 관리자를 파트너로 추가해 달라고 하면 권한 범위가 작아 더 빨리 받아요. 픽셀은 쇼핑몰 설정 화면에서 직접 넣어요.', size: '반나절' },
        { title: '전환 API는 광고 시작 뒤로 미루기', how: '광고 시작(12/22)에는 기본 픽셀만 있어도 돼요. 전환 API는 롤링 단계 첫 주 업무로 옮겨 지금 막힘을 줄여요.', size: '30분' }],
      pick: 0, why: '광고 시작까지 10일이고 랜딩 오픈 뒤 픽셀 확인이 필요해서, 3일째 답이 없는 지금은 채널을 바꿔 오늘 끝내는 게 가장 빨라요.',
      meanwhile: ['광고 소재 3종 중 "꺼내기 쉬움" 컷부터 만들기', '타깃 오디언스 초안을 미리 적어 두기'] } };
    const proj = { demo: true, at: at(0), model: '', r: {
      summary: '랜딩은 계획대로 가고 있지만, 픽셀 막힘이 광고 시작(12/22)을 붙잡는 가장 큰 위험이에요.',
      push: [{ task: '비즈니스 계정 · 픽셀 설치', why: '3일째 막혀 있고, 광고 시작 전에 랜딩에서 전환 확인까지 해야 해요.' },
        { task: '랜딩 디자인', why: '오픈까지 여유가 없어서 하루만 밀려도 광고 시작이 같이 밀려요.' },
        { task: '광고 소재 3종 제작', why: '"꺼내기 쉬움" 반응이 좋았으니 그 컷부터 만들면 A/B 준비가 같이 돼요.' }],
      missing: ['광고 시작 뒤 성과를 판단할 기준(CPA · ROAS 목표)이 아직 없어요.', '랜딩 오픈 뒤 결제 · 모바일 점검 업무가 빠져 있어요.'],
      next: '이번 주는 막힘을 푸는 데 집중하고, 다음 주 초에 광고 성과 기준을 정해 롤링 단계의 "예산 증액 판단"이 숫자로 결정되게 해요.' } };
    return {
      sample: true, sel: { p: 'p1', task: by('비즈니스 계정 · 픽셀 설치'), view: 'flow', lay: 'board', fold: true }, link: {}, ui: { open: {}, lc: {} },
      projects: [
        { id: 'p1', title: '파우치 활성화', area: '회사', color: 'var(--color-accent)', goal: '월 판매 1,000개', start: at(-11), end: at(50), ai: proj,
          ms: [{ id: 'm1', title: '랜딩 제작' }, { id: 'm2', title: '메타 광고 세팅' }, { id: 'm3', title: '롤링 · 확대' }], tasks: t, ins },
        mini('p2', '텀블러 신제품 런칭', 'var(--pt-1)', 0.22, 1),
        mini('p3', '스마트스토어 리뉴얼', 'var(--pt-3)', 0.68, 0),
        mini('p4', 'B2B 납품 제안', 'var(--pt-5)', 0.1, 0)
      ]
    };
  }
  // 다른 프로젝트는 목록 · 진척도만 보이는 자리 (시안)
  function mini(id, title, color, r, blocked) {
    const tasks = Array.from({ length: 10 }, (_, i) => ({ id: id + 't' + i, ms: id + 'm1', title: '업무 ' + (i + 1), s: i < Math.round(r * 10) ? 'done' : i === 9 && blocked ? 'block' : 'wait', start: at(i - 3), due: at(i), after: [], notes: [], check: [] }));
    return { id, title, area: '회사', color, goal: '', start: at(-10), end: at(30), ms: [{ id: id + 'm1', title: '진행' }], tasks, ins: [], mini: true };
  }

  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!S || !S.projects) S = sample();
  // v0.1 저장본: 비중이 숫자로 박혀 있던 단계는 '직접 정함'으로 옮김
  function fix() { S.ui = { open: {}, lc: {} }; S.sel.lay = S.sel.lay || 'board'; if (S.sel.fold == null) S.sel.fold = true;
    S.projects.forEach(p => p.ms.forEach(m => { if (m.w != null && m.wm == null) m.wm = true; })); }
  fix();
  // 저장: 이 기기에 바로, 데이터가 바뀌었으면 클라우드에도 (아래 SYNC)
  let lastJ = null;
  const save = () => {
    const j = JSON.stringify({ projects: S.projects, link: S.link, sample: S.sample });
    if (j !== lastJ) { if (lastJ !== null) S.savedAt = Date.now(); lastJ = j; if (typeof cloudSave === 'function') cloudSave(); }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  };
  const P = () => S.projects.find(p => p.id === S.sel.p) || S.projects[0];
  const tk = (p, id) => p.tasks.find(t => t.id === id);

  /* ---------- 계산 ---------- */
  // 단계 묶음: 단계에 안 들어간 업무가 있으면 맨 앞에 '단계 없음' 묶음 (단계 없이 업무 목록만으로도 씀)
  const NONE = { id: '', title: '단계 없음', none: true };
  const hasMs = (p, t) => t.ms && p.ms.some(m => m.id === t.ms);
  const inG = (p, g) => p.tasks.filter(t => g.none ? !hasMs(p, t) : t.ms === g.id);
  const groups = p => (p.tasks.some(t => !hasMs(p, t)) || !p.ms.length ? [NONE] : []).concat(p.ms);
  // 비중: 기본은 자동(남은 비중을 고르게), 직접 정한 단계(wm)만 그 값
  function weights(p) {
    const gs = groups(p), man = gs.filter(g => g.wm), fixed = man.reduce((a, g) => a + (+g.w || 0), 0), rest = gs.length - man.length;
    const each = rest ? Math.max(0, 100 - fixed) / rest : 0, o = {};
    gs.forEach(g => { o[g.id] = g.wm ? +g.w || 0 : each; }); o.over = fixed > 100; return o;
  }
  function progress(p, planned) {
    const W = weights(p); let sum = 0, wsum = 0;
    groups(p).forEach(g => {
      const ts = inG(p, g); if (!ts.length) return;
      const k = planned ? ts.filter(t => diff(t.due) < 0).length : ts.filter(t => t.s === 'done').length;
      sum += W[g.id] * k / ts.length; wsum += W[g.id];
    });
    return wsum ? Math.round(sum / wsum * 100) : 0;
  }
  const msPct = (p, m) => { const ts = inG(p, m); return ts.length ? Math.round(ts.filter(t => t.s === 'done').length / ts.length * 100) : 0; };
  const span = ts => ts.length ? [ts.reduce((a, t) => t.start < a ? t.start : a, ts[0].start), ts.reduce((a, t) => t.due > a ? t.due : a, ts[0].due)] : null;
  const nexts = (p, t) => p.tasks.filter(x => x.after.includes(t.id));
  const waitingOn = (p, t) => t.after.map(i => tk(p, i)).filter(x => x && x.s !== 'done');
  // 여유: 뒤에 이어지는 업무가 시작해야 하는 날까지 남은 날 (뒤 업무가 없으면 자기 마감)
  function slack(p, t) {
    const nx = nexts(p, t).filter(x => x.s !== 'done');
    if (!nx.length) return null;
    const lim = nx.reduce((a, x) => Math.min(a, diff(x.start)), Infinity);
    return { days: lim - diff(t.due), by: nx.sort((a, b) => diff(a.start) - diff(b.start))[0] };
  }
  // 지금 밀어야 할 것: 막힘 → 마감 가까운 순, 뒤 업무를 붙잡고 있는 것 먼저
  function pushList(p) {
    return p.tasks.filter(t => t.s !== 'done' && !t.repeat && diff(t.start) <= 2)
      .map(t => ({ t, sl: slack(p, t), score: (t.s === 'block' ? -100 : 0) + diff(t.due) * 2 - nexts(p, t).length }))
      .sort((a, b) => a.score - b.score).slice(0, 4);
  }
  const blockedDays = t => t.block ? -diff(t.block.since) : 0;

  /* ---------- 그리기 ---------- */
  function render() { side(); main(); aside(); save(); }

  function side() {
    const all = S.projects.flatMap(p => p.tasks.map(t => ({ p, t })));
    const todayN = all.filter(x => x.t.s !== 'done' && diff(x.t.start) <= 0 && diff(x.t.due) >= 0).length;
    const weekN = all.filter(x => x.t.s !== 'done' && diff(x.t.due) >= 0 && diff(x.t.due) <= 6).length;
    const blockN = all.filter(x => x.t.s === 'block').length;
    const insN = S.projects.reduce((a, p) => a + p.ins.length, 0);
    $('#side').innerHTML = `
      <div class="sd-h">모아 보기</div>
      <button class="sd-i" type="button" data-act="soon">${I.today}<span class="t">오늘 할 일</span><span class="n">${todayN}</span></button>
      <button class="sd-i" type="button" data-act="soon">${I.week}<span class="t">이번 주 마감</span><span class="n">${weekN}</span></button>
      <button class="sd-i" type="button" data-act="soon">${I.block}<span class="t">막힌 일</span><span class="n${blockN ? ' bad' : ''}">${blockN}</span></button>
      <button class="sd-i" type="button" data-act="soon">${I.bulb}<span class="t">인사이트 전체</span><span class="n">${insN}</span></button>
      <div class="sd-h">프로젝트 <button class="ib" type="button" data-act="proj-add" aria-label="프로젝트 추가">${I.plus}</button></div>
      ${S.projects.map(p => { const g = progress(p); return `
        <button class="sd-i sd-p" type="button" data-act="proj" data-id="${p.id}" aria-current="${p.id === S.sel.p}">
          <span class="pdot" style="background:${p.color}"></span><span class="t">${esc(p.title)}</span><span class="n">${g}%</span>
          <span class="pbar"><i style="width:${g}%"></i></span></button>`; }).join('')}
      <div class="sd-h">돌아보기</div>
      <button class="sd-i" type="button" data-act="soon">${I.review}<span class="t">주간 리뷰</span><span class="sd-soon">다음 단계</span></button>
      <button class="sd-i" type="button" data-act="soon">${I.tmpl}<span class="t">업무 절차 틀</span><span class="sd-soon">다음 단계</span></button>
      ${S.sample ? `<div class="sd-sample"><b>지금은 예시 데이터예요</b><p>파우치 예시로 둘러본 뒤, 비우고 내 프로젝트로 시작해요.</p><button class="btn btn--line btn--sm" type="button" data-act="clear-sample">예시 지우고 시작</button></div>` : ''}`;
  }

  function main() {
    const p = P(), g = progress(p), plan = progress(p, true), gap = g - plan;
    const open = p.tasks.filter(t => t.s !== 'done' && !t.repeat).sort((a, b) => diff(a.due) - diff(b.due));
    const nd = open[0], blocks = p.tasks.filter(t => t.s === 'block');
    const wk = p.tasks.filter(t => diff(t.due) >= -6 && diff(t.due) <= 0), wkDone = wk.filter(t => t.s === 'done').length;
    const pl = pushList(p);
    $('#main').innerHTML = `
      <div class="pj-crumb">프로젝트<span>›</span><span class="badge">${esc(p.area)}</span></div>
      <div class="pj-h">
        <div class="pj-hl"><input class="pj-title" data-pj="title" value="${esc(p.title)}" maxlength="40" aria-label="프로젝트 이름" spellcheck="false">
          <div class="pj-goal"><label class="pj-g">목표<input data-pj="goal" value="${esc(p.goal || '')}" placeholder="예: 월 판매 1,000개" maxlength="40" size="${Math.max(10, (p.goal || '').length + 2)}"></label><span class="sep"></span><span class="num dt-dates"><label class="dpick"><span>${mdw(p.start)}</span><input type="date" data-pj="start" value="${p.start}" aria-label="프로젝트 시작일"></label><i>–</i><label class="dpick"><span>${mdw(p.end)}</span><input type="date" data-pj="end" value="${p.end}" aria-label="프로젝트 마감일"></label></span><span class="sep"></span><span class="num">마감까지 ${diff(p.end)}일</span></div></div>
        <div class="pj-acts"><button class="btn btn--line btn--sm" type="button" data-act="tab" data-v="ins">${I.ins}인사이트 적기</button><button class="btn btn--primary btn--sm" type="button" data-act="task-add">${I.plus}업무 추가</button></div>
      </div>
      <div class="kpis">
        <div class="kpi pg"><span>진척도</span><b class="num">${g}<small>%</small></b>
          <div class="pgbar" title="검은 선 = 오늘까지 계획"><i style="width:${g}%"></i><em style="left:${plan}%"></em></div>
          <p>오늘까지 계획 ${plan}% · ${gap === 0 ? '<b class="ok">계획대로</b>' : `<b class="${gap > 0 ? 'ok' : ''}">${gap > 0 ? '+' + gap : gap}%p</b> ${gap > 0 ? '앞섬' : '뒤처짐'}`}</p></div>
        <div class="kpi"><span>다음 마감</span><b>${nd ? dueTxt(nd.due) : '없음'}</b><p>${nd ? esc(nd.title) : '열린 업무가 없어요'}</p></div>
        <div class="kpi"><span>막힌 일</span><b class="num">${blocks.length}<small>건</small></b><p class="${blocks.length ? 'bad' : ''}">${blocks.length ? `${esc(blocks[0].title)} · ${blockedDays(blocks[0])}일째` : '막힌 일 없음'}</p></div>
        <div class="kpi"><span>지난 7일 마감</span><b class="num">${wkDone}<small>/ ${wk.length}</small></b><p>그중 끝낸 업무</p></div>
      </div>
      ${aiDir(p)}
      ${pl.length ? `<section class="sec"><div class="sec-h"><h2>지금 밀어야 할 것</h2><span class="cap">막힌 일 · 뒤 일정을 붙잡고 있는 일 먼저</span></div>
      <div class="push">${pl.map((x, i) => { const t = x.t, w = waitingOn(p, t);
        const why = t.s === 'block' ? `<em>${blockedDays(t)}일째 막힘</em> · ${esc(t.block.why)}`
          : x.sl ? `${esc(x.sl.by.title)}(${md(x.sl.by.start)}부터) 앞 단계 · ${x.sl.days <= 0 ? '<em>여유 없음</em>' : `여유 ${x.sl.days}일`}`
          : w.length ? `${esc(w[0].title)} 끝나야 시작` : esc(msName(p, t));
        return `<button class="push-r" type="button" data-act="task" data-id="${t.id}" aria-current="${t.id === S.sel.task}">
          <span class="k${t.s === 'block' ? ' bad' : ''}">${i + 1}</span><span class="tt"><b>${esc(t.title)}</b><small>${why}</small></span>
          <span class="st" data-s="${t.s}">${ST[t.s]}</span><span class="due${diff(t.due) <= 1 ? ' hot' : ''}">${dueTxt(t.due)}</span></button>`; }).join('')}</div></section>` : ''}
      <section class="sec">
        <div class="vtabs" role="tablist">
          ${[['flow', '흐름', p.tasks.length], ['gantt', '타임라인', ''], ['cal', '캘린더', ''], ['ins', '인사이트', p.ins.length]].map(([v, n, c]) => `<button type="button" role="tab" data-act="tab" data-v="${v}" aria-selected="${S.sel.view === v}">${n}${c !== '' ? `<small>${c}</small>` : ''}</button>`).join('')}
          <div class="r">${S.sel.view === 'gantt' ? `<span class="legend">${['doing', 'block', 'wait', 'done'].map(k => `<span><i data-s="${k}"></i>${ST[k]}</span>`).join('')}</span>` : ''}</div>
        </div>
        <div class="vbody">${S.sel.view === 'gantt' ? gantt(p) : S.sel.view === 'cal' ? calendar(p) : S.sel.view === 'ins' ? insights(p) : flow(p)}</div>
      </section>`;
  }
  const msName = (p, t) => (p.ms.find(m => m.id === t.ms) || NONE).title;

  /* ---------- 흐름: 단계 칸(옆으로 넘김) · 목록 ----------
     단계는 자유롭게: 추가 · 이름 고치기 · 지우기(안의 업무 옮기기) · 끌어서 순서 바꾸기 · 비중 자동/직접.
     업무 카드는 다른 단계로 끌어 옮겨요. 단계가 4개 이상이면 위에 단계 띠(누르면 그 칸으로). 다 된 단계는 접혀요 */
  function flow(p) {
    const gs = groups(p), W = weights(p), many = gs.length > 3;
    const bar = `<div class="fl-bar">
      <div class="seg fl-seg" role="group" aria-label="보기">${[['board', '칸'], ['list', '목록']].map(([v, n]) => `<button type="button" data-act="lay" data-v="${v}" aria-pressed="${S.sel.lay === v}">${n}</button>`).join('')}</div>
      <label class="fl-fold"><input type="checkbox" data-act="fold" ${S.sel.fold ? 'checked' : ''}><span>다 된 단계 접기</span></label>
      ${W.over ? '<span class="fl-warn">직접 정한 비중이 100%를 넘어요</span>' : ''}
      <button class="btn btn--line btn--sm fl-add" type="button" data-act="ms-add">${I.plus}단계 추가</button></div>`;
    const strip = many && S.sel.lay === 'board' ? `<div class="mstrip" role="list">${gs.map((g, i) => { const pc = msPct(p, g); return `<button type="button" role="listitem" data-act="ms-go" data-g="${g.id}" class="${pc === 100 ? 'done' : ''}">
      <span class="no">${g.none ? '–' : noOf(p, g)}</span><span class="t">${esc(g.title)}</span><span class="pc num">${pc}%</span></button>${i < gs.length - 1 ? '<i aria-hidden="true"></i>' : ''}`; }).join('')}</div>` : '';
    return bar + strip + (S.sel.lay === 'list' ? listView(p, gs, W) : board(p, gs, W));
  }
  const noOf = (p, g) => p.ms.indexOf(g) + 1;
  const wTxt = (g, W) => `비중 ${Math.round(W[g.id])}%${g.wm ? ' · 직접' : ''}`;
  const folded = (p, g) => S.sel.fold && !g.none && inG(p, g).length && msPct(p, g) === 100 && !S.ui.open[g.id];

  function board(p, gs, W) {
    return `<div class="board${gs.length > 3 ? ' many' : ''}" id="board">${gs.map(g => {
      const ts = inG(p, g), pc = msPct(p, g), sp = span(ts);
      if (folded(p, g)) return `<button class="ms fold" type="button" data-act="ms-open" data-g="${g.id}" data-col="${g.id}" title="${esc(g.title)} 펼치기">
        <span class="no done">${noOf(p, g)}</span><span class="vt">${esc(g.title)}</span><span class="ok">${ts.length}/${ts.length}</span></button>`;
      return `<div class="ms${g.none ? ' none' : ''}" data-col="${g.id}" data-dropg="${g.id}">
        <div class="ms-h" ${g.none ? '' : `draggable="true" data-dragms="${g.id}"`}>
          ${g.none ? '<span class="no off">–</span>' : `<span class="no${pc === 100 ? ' done' : ''}">${noOf(p, g)}</span>`}
          ${S.ui.edit === g.id ? `<input class="ms-in" data-msname="${g.id}" value="${esc(g.title)}" maxlength="30" aria-label="단계 이름">` : `<h3 ${g.none ? '' : `data-act="ms-rename" data-g="${g.id}" title="눌러서 이름 고치기"`}>${esc(g.title)}</h3>`}
          <span class="pc">${pc}%</span>
          ${g.none ? '' : `<button class="ib ms-more" type="button" data-act="ms-menu" data-g="${g.id}" aria-label="${esc(g.title)} 단계 메뉴" aria-expanded="${S.ui.menu === g.id}">${I.more}</button>`}
          <span class="meta num">${sp ? `${md(sp[0])} – ${md(sp[1])} · ` : ''}${wTxt(g, W)} · ${ts.filter(t => t.s === 'done').length}/${ts.length}</span><span class="pbar"><i style="width:${pc}%"></i></span>
          ${S.ui.menu === g.id ? msMenu(p, g, W) : ''}</div>
        ${S.ui.del === g.id ? delBox(p, g) : ''}
        <div class="ms-body">${ts.map(t => card(p, t)).join('') || '<p class="ms-empty">업무를 여기로 끌어 오거나 추가해요</p>'}</div>
        <button class="ms-add" type="button" data-act="task-add" data-g="${g.id}">${I.plus}업무 추가</button></div>`; }).join('')}</div>`;
  }
  function msMenu(p, g, W) {
    const i = p.ms.indexOf(g);
    return `<div class="menu" role="menu">
      <button type="button" role="menuitem" data-act="ms-rename" data-g="${g.id}">이름 고치기</button>
      <div class="menu-w"><span>비중</span><input class="num" type="number" min="0" max="100" step="5" data-msw="${g.id}" value="${Math.round(W[g.id])}" aria-label="비중(%)"><span>%</span>
        <button type="button" class="${g.wm ? '' : 'on'}" data-act="ms-wauto" data-g="${g.id}">자동</button></div>
      <button type="button" role="menuitem" data-act="ms-move" data-g="${g.id}" data-d="-1" ${i <= 0 ? 'disabled' : ''}>왼쪽으로</button>
      <button type="button" role="menuitem" data-act="ms-move" data-g="${g.id}" data-d="1" ${i >= p.ms.length - 1 ? 'disabled' : ''}>오른쪽으로</button>
      <button type="button" role="menuitem" class="bad" data-act="ms-del" data-g="${g.id}">단계 지우기</button></div>`;
  }
  function delBox(p, g) {
    const n = inG(p, g).length, i = p.ms.indexOf(g), prev = p.ms[i - 1], next = p.ms[i + 1];
    return `<div class="delbox"><b>‘${esc(g.title)}’ 안의 업무 ${n}개를 어떻게 할까요?</b>
      ${prev ? `<button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="${prev.id}">앞 단계 ‘${esc(prev.title)}’로 옮기기</button>` : ''}
      ${next ? `<button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="${next.id}">뒤 단계 ‘${esc(next.title)}’로 옮기기</button>` : ''}
      <button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="">단계 없이 남기기</button>
      <div class="delbox-f"><button type="button" class="btn btn--danger btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="-">업무까지 지우기</button><button type="button" class="btn btn--ghost btn--sm" data-act="ms-del-x">취소</button></div></div>`;
  }

  function listView(p, gs, W) {
    return `<div class="lv">${gs.map(g => {
      const ts = inG(p, g), pc = msPct(p, g), sp = span(ts), shut = S.ui.lc[g.id] != null ? S.ui.lc[g.id] : folded(p, g);
      return `<section class="lv-g" data-dropg="${g.id}">
        <div class="lv-h" ${g.none ? '' : `draggable="true" data-dragms="${g.id}"`}>
          <button class="lv-tg" type="button" data-act="lv-tg" data-g="${g.id}" aria-expanded="${!shut}" aria-label="${esc(g.title)} ${shut ? '펼치기' : '접기'}"><svg class="i s" viewBox="0 0 16 16"><path d="m6 4 4 4-4 4"/></svg></button>
          ${g.none ? '<span class="no off">–</span>' : `<span class="no${pc === 100 ? ' done' : ''}">${noOf(p, g)}</span>`}
          ${S.ui.edit === g.id ? `<input class="ms-in" data-msname="${g.id}" value="${esc(g.title)}" maxlength="30" aria-label="단계 이름">` : `<b ${g.none ? '' : `data-act="ms-rename" data-g="${g.id}"`}>${esc(g.title)}</b>`}
          <span class="lv-bar"><i style="width:${pc}%"></i></span><span class="pc num">${pc}%</span>
          <span class="meta num">${sp ? `${md(sp[0])} – ${md(sp[1])}` : ''}</span><span class="meta">${wTxt(g, W)}</span><span class="meta num">${ts.filter(t => t.s === 'done').length}/${ts.length}</span>
          ${g.none ? '<span></span>' : `<button class="ib ms-more" type="button" data-act="ms-menu" data-g="${g.id}" aria-label="${esc(g.title)} 단계 메뉴">${I.more}</button>`}
          ${S.ui.menu === g.id ? msMenu(p, g, W) : ''}</div>
        ${S.ui.del === g.id ? delBox(p, g) : ''}
        ${shut ? '' : `<div class="ms-body">${ts.map(t => { const w = waitingOn(p, t), ni = p.ins.filter(x => x.task === t.id).length;
          return `<button class="lv-r" type="button" draggable="true" data-dragtask="${t.id}" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}">
            <span class="st" data-s="${t.s}">${ST[t.s]}</span><b>${esc(t.title)}</b>
            <span class="dep">${t.s !== 'done' && w.length ? `${I.dep}${esc(w[0].title)}${w.length > 1 ? ` 외 ${w.length - 1}` : ''}` : t.s === 'block' && t.block ? `<em>${esc(t.block.why)}</em>` : ''}</span>
            <span class="ni">${ni ? `${I.ins}${ni}` : ''}</span>
            <span class="due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${t.repeat ? esc(t.repeat) : `${md(t.start)} – ${md(t.due)}`}</span>
            <span class="dd num">${t.s === 'done' ? '완료' : t.repeat ? '' : dueTxt(t.due)}</span></button>`; }).join('') || '<p class="ms-empty">업무를 여기로 끌어 오거나 추가해요</p>'}</div>`}
      </section>`; }).join('')}</div>`;
  }
  function card(p, t) {
    const w = waitingOn(p, t), ni = p.ins.filter(x => x.task === t.id).length;
    return `<button class="tk" type="button" draggable="true" data-dragtask="${t.id}" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}">
      <span class="l1"><b>${esc(t.title)}</b><span class="st" data-s="${t.s}">${ST[t.s]}</span></span>
      ${t.s === 'block' ? `<span class="why">${blockedDays(t)}일째 · ${esc(t.block.why)}</span>` : ''}
      <span class="l2">${t.repeat ? `<span class="rep">${I.rep}${esc(t.repeat)}</span>` : `<span class="due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${t.s === 'done' ? md(t.due) + ' 완료' : md(t.due) + ' 마감 · ' + dueTxt(t.due)}</span>`}
        ${t.s !== 'done' && w.length ? `<span class="dep">${I.dep}${esc(w[0].title)}${w.length > 1 ? ` 외 ${w.length - 1}` : ''}</span>` : ''}
        ${ni ? `<span class="ni">${I.ins}${ni}</span>` : ''}</span></button>`;
  }

  /* 일정: 날짜 눈금(달 · 월요일) · 주말 옅게 · 단계 띠 · 업무 막대(옆에 날짜) · 오늘 선 · 뒤 업무 시작일 눈금 */
  function gantt(p) {
    const all = p.tasks, sp = span(all) || [p.start, p.end];
    const s0 = pd(sp[0] < p.start ? sp[0] : p.start), e0 = pd(sp[1] > p.end ? sp[1] : p.end), days = Math.max(28, Math.round((e0 - s0) / DAY) + 1);
    const x = s => ((pd(s) - s0) / DAY) / days * 100, wdt = (a, b) => ((pd(b) - pd(a)) / DAY + 1) / days * 100, cw = 100 / days;
    const dl = []; for (let i = 0; i < days; i++) dl.push(new Date(s0.getTime() + i * DAY));
    const wkend = dl.map((d, i) => d.getDay() === 0 || d.getDay() === 6 ? `<i class="gt-we" style="left:${i * cw}%;width:${cw}%"></i>` : '').join('');
    const mons = dl.map((d, i) => d.getDay() === 1 ? `<i class="gt-wk" style="left:${i * cw}%"></i>` : '').join('');
    const bg = `<div class="gt-bg">${wkend}${mons}</div>`;
    const ti = -diff(iso(s0)), tl = ti >= 0 && ti < days ? `<i class="gt-now" style="left:${(ti + .5) * cw}%"></i>` : '';
    const months = []; dl.forEach((d, i) => { if (i === 0 || d.getDate() === 1) months.push(`<span class="gt-mo" style="left:${i * cw}%">${d.getMonth() + 1}월</span>`); });
    const ticks = dl.map((d, i) => d.getDay() === 1 ? `<span class="gt-d" style="left:${i * cw}%">${d.getDate()}</span>` : '').join('');
    let rows = `<div class="gt-hd"><div class="gt-n"><span>업무</span><span class="gt-cnt">${all.length}</span></div><div class="gt-tr">${months.join('')}${ticks}${ti >= 0 && ti < days ? `<span class="gt-nowl" style="left:${(ti + .5) * cw}%">오늘</span>` : ''}</div></div>`;
    groups(p).forEach(m => {
      const ts = inG(p, m); if (!ts.length) return;
      const [a, b] = span(ts), pc = msPct(p, m);
      rows += `<div class="gt-row msr"><div class="gt-n"><b>${esc(m.title)}</b><span class="num">${pc}%</span></div><div class="gt-tr">${bg}${tl}<span class="gt-ms" style="left:${x(a)}%;width:${wdt(a, b)}%"><i style="width:${pc}%"></i></span></div></div>`;
      ts.forEach(t => {
        const sl = slack(p, t), lim = sl && t.s !== 'done' ? `<i class="gt-dl${sl.days <= 0 ? ' hot' : ''}" style="left:${x(sl.by.start)}%" title="${esc(sl.by.title)} ${md(sl.by.start)}부터"></i>` : '';
        const L = x(t.start), Wd = wdt(t.start, t.due), right = L + Wd > 82;
        rows += `<div class="gt-row${t.id === S.sel.task ? ' on' : ''}" data-act="task" data-id="${t.id}"><div class="gt-n"><span class="dot" data-s="${t.s}" aria-label="${ST[t.s]}"></span><span class="t">${esc(t.title)}</span></div>
          <div class="gt-tr">${bg}${tl}${lim}<span class="gt-bar" data-s="${t.s}" style="left:${L}%;width:${Wd}%"></span><span class="gt-lb num${right ? ' r' : ''}" style="${right ? `right:${100 - L + .6}%` : `left:${L + Wd + .6}%`}">${t.repeat ? esc(t.repeat) : `${md(t.start)}${t.start !== t.due ? ' – ' + md(t.due) : ''}`}${t.s === 'block' ? ` · ${blockedDays(t)}일째 막힘` : ''}</span></div></div>`;
      });
    });
    return `<div class="gt">${rows}</div><p class="gt-note"><i class="gt-dl"></i>뒤 업무가 시작하는 날 · 막대가 이 눈금을 넘으면 뒤 일정도 밀려요</p>`;
  }
  /* ---------- 캘린더: 하루하루 어떻게 전개됐나 ----------
     지난 날 = 실제로 일어난 일(완료 · 시작 · 막힘 · 인사이트 · 마감 지남), 오늘부터 = 계획(시작 예정 · 마감).
     업무 상태가 바뀔 때마다 그날을 업무 기록(t.log)에 남겨서 그립니다. 타임라인(막대표)은 기간 · 선후 계획을, 캘린더는 날짜별 흐름을 봐요 */
  const KIND = { done: ['완료', 'done'], doing: ['시작', 'go'], block: ['막힘', 'bad'], ins: ['인사이트', 'ins'], due: ['마감', 'due'], late: ['마감 지남', 'bad'], plan: ['시작 예정', 'plan'] };
  function dayItems(p, d) {
    const past = d < iso(T0), out = [];
    p.tasks.forEach(t => (t.log || []).forEach(l => { if (l.d === d && KIND[l.s]) out.push({ k: l.s, t }); }));
    p.ins.forEach(n => { if (n.date === d) out.push({ k: 'ins', n, t: tk(p, n.task) }); });
    p.tasks.forEach(t => {
      if (t.s === 'done' || t.repeat) return;
      if (t.due === d) out.push({ k: past ? 'late' : 'due', t });
      else if (!past && t.start === d && t.s === 'wait') out.push({ k: 'plan', t });
    });
    const ord = { block: 0, late: 1, done: 2, doing: 3, due: 4, plan: 5, ins: 6 };
    return out.sort((a, b) => ord[a.k] - ord[b.k]);
  }
  function calendar(p) {
    const span = S.sel.cal || 7, base = S.sel.calAt ? pd(S.sel.calAt) : T0;
    let s0;
    if (span === 30) { s0 = new Date(base.getFullYear(), base.getMonth(), 1); }
    else s0 = new Date(base);
    const wd = (s0.getDay() + 6) % 7; s0 = new Date(s0.getTime() - wd * DAY);                     // 월요일부터
    const n = span === 30 ? Math.ceil((wd + new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()) / 7) * 7 : span;
    const days = Array.from({ length: n }, (_, i) => new Date(s0.getTime() + i * DAY));
    const mon = base.getMonth(), lim = span === 7 ? 9 : span === 14 ? 5 : 3;
    const title = span === 30 ? `${base.getFullYear()}년 ${mon + 1}월` : `${md(iso(days[0]))} – ${md(iso(days[n - 1]))}`;
    // 이 기간 요약
    const all = days.flatMap(d => dayItems(p, iso(d)));
    const cnt = k => all.filter(x => x.k === k).length;
    const head = `<div class="cal-bar">
      <div class="seg fl-seg" role="group" aria-label="기간">${[[7, '1주'], [14, '2주'], [30, '한 달']].map(([v, l]) => `<button type="button" data-act="cal" data-v="${v}" aria-pressed="${span === v}">${l}</button>`).join('')}</div>
      <div class="cal-nav"><button class="ib" type="button" data-act="cal-mv" data-d="-1" aria-label="이전">${I.lt}</button><b class="num">${title}</b><button class="ib" type="button" data-act="cal-mv" data-d="1" aria-label="다음">${I.gt}</button>
        <button class="btn btn--line btn--sm" type="button" data-act="cal-today">오늘</button></div>
      <div class="cal-sum">${[['done', '완료'], ['doing', '시작'], ['block', '막힘'], ['ins', '인사이트']].map(([k, l]) => `<span class="ck-${KIND[k][1]}"><i></i>${l} <b class="num">${cnt(k)}</b></span>`).join('')}</div></div>`;
    const grid = `<div class="cal cal-${span}">${['월', '화', '수', '목', '금', '토', '일'].map((w, i) => `<div class="cal-w${i > 4 ? ' we' : ''}">${w}</div>`).join('')}
      ${days.map(d => { const k = iso(d), it = dayItems(p, k), past = k < iso(T0), today = k === iso(T0), out = span === 30 && d.getMonth() !== mon;
        return `<div class="cal-d${past ? ' past' : ''}${today ? ' today' : ''}${out ? ' out' : ''}${d.getDay() % 6 === 0 ? ' we' : ''}">
          <div class="cal-dh"><span class="num">${d.getDate() === 1 || (span !== 30 && d === days[0]) ? `${d.getMonth() + 1}/${d.getDate()}` : d.getDate()}</span>${today ? '<em>오늘</em>' : ''}${it.length > lim ? `<small>${it.length}</small>` : ''}</div>
          <div class="cal-it">${it.slice(0, lim).map(x => {
            const [lab, cls] = KIND[x.k], t = x.t;
            return x.k === 'ins' ? `<button type="button" class="ci ci-ins" ${t ? `data-act="task" data-id="${t.id}"` : ''} title="${esc(x.n.text)}">${I.ins}<span>${esc(x.n.text)}</span></button>`
              : `<button type="button" class="ci ci-${cls}${t.id === S.sel.task ? ' on' : ''}" data-act="task" data-id="${t.id}" title="${lab} · ${esc(t.title)}"><i></i><span>${esc(t.title)}</span>${span === 7 ? `<small>${lab}</small>` : ''}</button>`; }).join('')}
            ${it.length > lim ? `<button type="button" class="ci-more" data-act="cal-day" data-d="${k}">외 ${it.length - lim}개</button>` : ''}</div></div>`; }).join('')}</div>`;
    return head + grid + `<p class="gt-note">지난 날은 실제로 한 일, 오늘부터는 계획이에요 · 업무 상태를 바꾸면 그날 기록에 남아요</p>`;
  }

  function insights(p) {
    return `<form class="ins-add" data-form="ins"><input class="inp" name="t" placeholder="일하다 떠오른 것, 바로 적어 두기 (선택한 업무에 붙어요)" autocomplete="off"><button class="btn btn--primary btn--sm" style="--bh:44px">남기기</button></form>
      <div class="ins-l">${p.ins.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(n => { const t = tk(p, n.task), m = n.made && tk(p, n.made);
        return `<div class="ins"><time>${mdw(n.date)}</time><div><p>${esc(n.text)}</p><div class="on">${t ? `<a data-act="task" data-id="${t.id}">${I.dep}${esc(t.title)}</a>` : ''}${m ? `<span class="made">→ 업무로 만듦: ${esc(m.title)}</span>` : ''}</div></div>
          <div class="act">${m ? '' : `<button class="btn btn--tint btn--sm" type="button" data-act="mk" data-id="${n.id}">${I.up}다음 업무로</button>`}</div></div>`; }).join('') || '<div class="ins"><time></time><p style="color:var(--color-text-5)">아직 인사이트가 없어요</p></div>'}</div>`;
  }

  function aside() {
    const p = P(), t = tk(p, S.sel.task);
    if (!t) { $('#aside').innerHTML = `<div class="dt"><p style="color:var(--color-text-5);font-size:var(--fs-w-tool);padding-top:8px">업무를 고르면 여기서 자세히 보고 고쳐요.</p></div>`; return; }
    const w = t.after.map(i => tk(p, i)).filter(Boolean), nx = nexts(p, t), notes = p.ins.filter(n => n.task === t.id), sl = slack(p, t);
    const lk = x => `<button class="lk" type="button" data-act="task" data-id="${x.id}"><span class="st" data-s="${x.s}" aria-label="${ST[x.s]}"></span>${esc(x.title)}</button>`;
    const on = !!S.link[t.id];
    $('#aside').innerHTML = `<div class="dt">
      <div class="dt-crumb"><span>${esc(p.title)}</span><span>›</span><span>${esc(msName(p, t))}</span><button class="ib" type="button" data-act="close" aria-label="닫기">${I.x}</button></div>
      <textarea class="dt-title" data-ed="title" rows="1" maxlength="60" aria-label="업무 제목" spellcheck="false">${esc(t.title)}</textarea>
      <div class="dt-seg" role="group" aria-label="상태">${Object.keys(ST).map(k => `<button type="button" data-act="st" data-s="${k}" aria-pressed="${t.s === k}">${ST[k]}</button>`).join('')}</div>
      ${t.s === 'block' && t.block ? `<label class="dt-block"><b>${blockedDays(t)}일째</b><input data-ed="why" value="${esc(t.block.why)}" placeholder="왜 막혔는지 · 누구를 기다리는지" aria-label="막힌 이유"></label>` : ''}
      ${t.s === 'block' || t.ai ? aiUnblock(p, t) : ''}
      <dl class="props">
        <dt>단계</dt><dd><select class="dt-sel" data-chg="ms" aria-label="단계 옮기기">${groups(p).concat(groups(p).some(g => g.none) ? [] : [NONE]).map(g => `<option value="${g.id}" ${(hasMs(p, t) ? t.ms : '') === g.id ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></dd>
        <dt>기간</dt><dd class="num dt-dates"><label class="dpick"><span>${mdw(t.start)}</span><input type="date" data-ed="start" value="${t.start}" aria-label="시작일 바꾸기"></label><i>–</i><label class="dpick"><span>${mdw(t.due)}</span><input type="date" data-ed="due" value="${t.due}" aria-label="마감일 바꾸기"></label>${t.s !== 'done' ? `<span class="muted">${dueTxt(t.due)}</span>` : ''}</dd>
        ${t.repeat ? `<dt>반복</dt><dd>${esc(t.repeat)}</dd>` : ''}
        <dt>담당</dt><dd>나</dd>
        <dt>먼저 끝낼 일</dt><dd>${w.map(x => `<span class="lkx">${lk(x)}<button type="button" class="lk-x" data-act="dep-x" data-id="${x.id}" aria-label="${esc(x.title)} 빼기">${I.x}</button></span>`).join('')}
          <select class="dt-sel dt-add" data-chg="dep" aria-label="먼저 끝낼 일 더하기"><option value="">${w.length ? '+' : '+ 더하기'}</option>${p.tasks.filter(x => x.id !== t.id && !t.after.includes(x.id) && !nexts(p, t).includes(x)).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></dd>
        <dt>이어지는 일</dt><dd>${nx.length ? nx.map(lk).join('') : '<span class="muted">없음</span>'}</dd>
        ${sl && t.s !== 'done' ? `<dt>여유</dt><dd>${sl.days <= 0 ? `<b style="color:var(--wk-block)">없음</b><span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>` : `${sl.days}일<span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>`}</dd>` : ''}
      </dl>
      <div class="dt-sec"><h3>할 일 <small>${t.check.filter(c => c[1]).length}/${t.check.length}</small></h3><div class="cl">${t.check.map((c, i) => `<div class="cl-r${c[1] ? ' on' : ''}"><input type="checkbox" data-act="ck" data-i="${i}" ${c[1] ? 'checked' : ''} aria-label="${esc(c[0])} 했음"><input class="cl-t" data-ck="${i}" value="${esc(c[0])}" aria-label="할 일 고치기"><button type="button" class="cl-x" data-act="ck-x" data-i="${i}" aria-label="${esc(c[0])} 지우기">${I.x}</button></div>`).join('')}
          <form class="cl-add" data-form="ck-add">${I.plus}<input name="t" placeholder="할 일 추가 · Enter" autocomplete="off" aria-label="할 일 추가"></form></div></div>
      <div class="dt-sec"><h3>${I.ins}인사이트 <small>${notes.length}</small></h3>
        <div class="nt">${notes.map(n => { const m = n.made && tk(p, n.made); return `<div class="note-i"><time>${mdw(n.date)}</time>${esc(n.text)}${m ? `<div class="made">→ ${esc(m.title)}</div>` : `<br><button class="mk" type="button" data-act="mk" data-id="${n.id}">${I.up}다음 업무로 만들기</button>`}</div>`; }).join('')}
          <form class="note-add" data-form="ins"><input class="inp" name="t" placeholder="떠오른 것 적기" autocomplete="off"><button class="btn btn--line btn--sm" style="--bh:36px">남기기</button></form></div></div>
      <div class="dt-foot">
        <div class="link-db"><div><b>Day by Day 오늘 일정으로</b><small>켜면 개인 버전 플래너에 내려가고, 완료하면 여기로 올라와요</small></div>
          <button class="sw-t tg" type="button" role="switch" data-act="link" aria-checked="${on}" aria-label="Day by Day 오늘 일정으로 보내기"></button></div>
        <p class="hint">연동은 다음 단계예요. 지금은 표시만 바뀌어요.</p>
        <button type="button" class="dt-del" data-act="task-del">업무 지우기</button>
      </div></div>`;
    const ta = $('.dt-title'); if (ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
  }

  /* ---------- AI: 막힌 업무 풀기 · 프로젝트 방향 점검 · 이어서 묻기 ----------
     개인 버전과 같은 키 · 회사 · 모델(설정 → AI)을 씁니다. 누를 때만 부르고, 한 달 상한(기본 2만 원, 많은 달 3만 원)을 넘으면 부르지 않아요.
     쓴 금액은 이 기기의 업무 버전 기록(daybyday.work.ailog)에 남기고, 상한은 개인 버전에서 이번 달 쓴 금액과 합쳐서 봐요. */
  const AIK = KEY + '.ailog';
  const mainSt = () => { try { return JSON.parse(localStorage.getItem('daybyday.v1') || '{}'); } catch (e) { return {}; } };
  const aiCfg = () => Object.assign({ on: false, provider: 'claude', model: '', ws: '', fx: '' }, (mainSt().settings || {}).ai || {});
  const DEFM = { claude: 'claude-opus-5-5', gpt: 'gpt-6.2-astra' };
  const aiKey = pv => { try { return String(localStorage.getItem('dbd-ai-key-' + pv) || '').replace(/[\s"'`​-‍﻿]/g, '').replace(/^(bearer|x-api-key:)/i, ''); } catch (e) { return ''; } };
  const aiReady = () => !!aiKey(aiCfg().provider);
  const aiLog = () => { try { return JSON.parse(localStorage.getItem(AIK) || '[]'); } catch (e) { return []; } };
  const fx = () => +aiCfg().fx || 1320;
  const wonOf = usd => usd == null ? '' : '₩' + Math.max(1, Math.round(usd * fx())).toLocaleString('ko-KR');
  function monthWon() {
    const mk = iso(T0).slice(0, 7); let usd = 0;
    Object.entries(mainSt().days || {}).forEach(([k, d]) => { if (k.startsWith(mk)) (d && d.aiLog || []).forEach(x => { usd += x.usd || 0; }); });
    aiLog().forEach(x => { if (x.m === mk) usd += x.usd || 0; });
    return usd * fx();
  }
  const capWon = () => window.DAYAI ? DAYAI.capOf(aiCfg(), iso(T0).slice(0, 7)) : 20000;
  const STR = d => ({ type: 'string', description: d });
  const obj = (req, props) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
  const SC = {
    unblock: obj(['guess', 'options', 'pick', 'why', 'meanwhile'], {
      guess: STR('왜 막혔는지 짐작 한 문장 (확실하지 않으면 ~일 수 있어요)'),
      options: { type: 'array', description: '풀 방법 2–3개', items: obj(['title', 'how', 'size'], { title: STR('업무 제목으로 바로 쓸 수 있는 짧은 행동 (20자 안팎)'), how: STR('어떻게 하는지 1–2문장, 누구에게 무엇을'), size: { type: 'string', enum: ['30분', '반나절', '하루 이상'] } }) },
      pick: { type: 'integer', description: '추천하는 방법의 번호 (0부터)' }, why: STR('그 방법을 추천하는 이유 한 문장 (일정 · 뒤 업무와 연결해서)'),
      meanwhile: { type: 'array', description: '기다리는 동안 먼저 할 수 있는 일 0–2개 (진척을 멈추지 않게)', items: STR('짧은 행동') } }),
    dir: obj(['summary', 'push', 'missing', 'next'], {
      summary: STR('지금 프로젝트 상태 한 문장 진단'),
      push: { type: 'array', description: '이번 주 가장 밀어야 할 것 2–3개', items: obj(['task', 'why'], { task: STR('업무 이름 (기존 업무면 그 이름 그대로)'), why: STR('왜 지금인지 한 문장') }) },
      missing: { type: 'array', description: '놓치고 있는 것 1–3개 (업무 목록에 없는 것)', items: STR('한 문장') },
      next: STR('다음 단계 방향 한두 문장') }),
    ask: obj(['answer'], { answer: STR('질문에 대한 답. 3–6문장, 바로 할 수 있게 구체적으로') })
  };
  const SYS = '너는 혼자 회사를 운영하는 사람 곁의 실무 코치야. 프로젝트 기록(목표 · 단계 · 업무 · 선후 관계 · 막힘 · 인사이트)을 읽고, 진척을 실제로 밀어 주는 구체적인 다음 행동을 제안해. 일반론 말고 이 기록에 있는 이름 · 날짜 · 사람을 써. 한국어 존댓말(해요체), 짧고 분명하게. 기록에 없는 사실은 지어내지 말고 짐작이면 짐작이라고 말해.';
  function ctxOf(p, t) {
    const L = [`오늘: ${mdw(iso(T0))}`, `프로젝트: ${p.title}${p.goal ? ` · 목표 ${p.goal}` : ''} · 기간 ${mdw(p.start)} – ${mdw(p.end)} · 진척도 ${progress(p)}% (오늘까지 계획 ${progress(p, true)}%)`];
    groups(p).forEach(g => { L.push(`\n[단계] ${g.title} (${msPct(p, g)}%)`); inG(p, g).forEach(x => {
      const w = x.after.map(i => tk(p, i)).filter(Boolean).map(y => y.title);
      L.push(`- ${x.title} · ${ST[x.s]} · ${md(x.start)}–${md(x.due)}${x.repeat ? ' · ' + x.repeat : ''}${w.length ? ` · 먼저: ${w.join(', ')}` : ''}${x.block ? ` · 막힘 ${blockedDays(x)}일째: ${x.block.why}` : ''}${x.check.length ? ` · 할 일 ${x.check.map(c => (c[1] ? '[v]' : '[ ]') + c[0]).join(' ')}` : ''}`); }); });
    if (p.ins.length) { L.push('\n[인사이트]'); p.ins.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(n => L.push(`- ${md(n.date)} ${n.text}${n.task && tk(p, n.task) ? ` (업무: ${tk(p, n.task).title})` : ''}`)); }
    if (t) L.push(`\n[지금 볼 업무] ${t.title}`);
    return L.join('\n');
  }
  async function callAI(kind, user) {
    const c = aiCfg(), pv = c.provider === 'gpt' ? 'gpt' : 'claude', key = aiKey(pv), model = (c.model || '').trim() || DEFM[pv];
    if (!key) throw new Error('KEY');
    if (monthWon() >= capWon()) throw new Error(`이번 달 AI 상한(₩${capWon().toLocaleString('ko-KR')})에 닿아서 부르지 않았어요.`);
    let r, j;
    if (pv === 'claude') {
      const h = way => Object.assign({ 'content-type': 'application/json', 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' }, way === 'x' ? { 'x-api-key': key } : { authorization: 'Bearer ' + key }, c.ws ? { 'anthropic-workspace-id': c.ws } : {});
      const body = JSON.stringify({ model, max_tokens: 4000, system: SYS, messages: [{ role: 'user', content: user }], output_config: { effort: 'medium', format: { type: 'json_schema', schema: SC[kind] } } });
      let way = localStorage.getItem('dbd-ai-auth') === 'x' ? 'x' : 'b';
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h(way), body });
      if (r.status === 401) { way = way === 'x' ? 'b' : 'x'; r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h(way), body }); }
      j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`AI가 답하지 못했어요 (${r.status}${j.error ? ' · ' + String(j.error.message || '').slice(0, 80) : ''})`);
      const u = j.usage || {};
      return { r: JSON.parse((j.content || []).filter(b => b.type === 'text').map(b => b.text).join('')), model: j.model || model, usage: { in: u.input_tokens || 0, out: u.output_tokens || 0 } };
    }
    r = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, input: [{ role: 'system', content: SYS }, { role: 'user', content: user }], max_output_tokens: 4000, text: { format: { type: 'json_schema', name: kind, schema: SC[kind], strict: true } } }) });
    j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`AI가 답하지 못했어요 (${r.status})`);
    const part = (j.output || []).flatMap(o => o.content || []).find(x => x.type === 'output_text') || {};
    return { r: JSON.parse(part.text || '{}'), model: j.model || model, usage: { in: (j.usage || {}).input_tokens || 0, out: (j.usage || {}).output_tokens || 0 } };
  }
  async function runAI(kind, target, user, put) {
    if (!aiReady()) { S.ui.aiNeed = kind; render(); return; }
    S.ui.busy = kind + (target.id || ''); render();
    try {
      const x = await callAI(kind, user), usd = window.DAYAI ? DAYAI.usdOf(x.model, x.usage) : null;
      try { localStorage.setItem(AIK, JSON.stringify(aiLog().concat([{ at: Date.now(), m: iso(T0).slice(0, 7), kind, model: x.model, usd }]).slice(-300))); } catch (e) { }
      put({ at: iso(T0), model: x.model, usd, r: x.r });
    } catch (e) { toast(e.message === 'KEY' ? 'AI 키가 없어요' : e.message); }
    S.ui.busy = null; render();
  }
  const aiFoot = a => `<div class="ai-f"><span>${a.demo ? '예시 답 · 실제로는 내 기록으로 만들어요' : `${mdw(a.at)} · ${esc(a.model)}${a.usd != null ? ' · 약 ' + wonOf(a.usd) : ''}`}</span></div>`;
  const aiNeed = () => `<div class="ai-need">개인 버전 <a href="../#prefs">설정 → AI</a>에 키를 넣으면 같은 키로 여기서도 써요. 업무 내용이 AI 회사로 보내지고, 한 번에 수십 원 정도예요.</div>`;
  const busy = k => S.ui.busy === k;
  // 막힌 업무 상세: 풀 방법 2–3개 · 추천 · 기다리며 할 일 · 이어서 묻기
  function aiUnblock(p, t) {
    const a = t.ai, k = 'unblock' + t.id;
    if (!a) return `<div class="ai ai-empty"><div class="ai-h">${I.spark}<b>AI 풀 방법</b></div>
      <p>프로젝트 목표 · 일정 · 그동안 쌓인 인사이트를 읽고, 이 막힘을 풀 방법 2–3개와 추천 하나를 드려요.</p>
      <button class="btn btn--secondary btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-unblock">${I.spark}풀 방법 묻기</button>${S.ui.aiNeed === 'unblock' ? aiNeed() : ''}</div>`;
    const R = a.r;
    return `<div class="ai"><div class="ai-h">${I.spark}<b>AI 풀 방법</b>${a.demo ? '<span class="ai-tag">예시</span>' : ''}<button class="ai-re${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-unblock">다시 묻기</button></div>
      <p class="ai-guess">${esc(R.guess)}</p>
      <ol class="ai-opts">${R.options.map((o, i) => { const made = (a.made || {})[i] && tk(p, a.made[i]); return `<li class="${i === R.pick ? 'pick' : ''}">
        <div class="ai-ot"><span class="n">${i + 1}</span><b>${esc(o.title)}</b>${i === R.pick ? '<span class="ai-pick">추천</span>' : ''}<span class="ai-sz">${esc(o.size)}</span></div>
        <p>${esc(o.how)}</p>${made ? `<span class="ai-made">→ 업무로 만듦</span>` : `<button class="ai-mk" type="button" data-act="ai-mk" data-i="${i}">${I.up}업무로 만들기</button>`}</li>`; }).join('')}</ol>
      <p class="ai-why"><b>추천 이유</b>${esc(R.why)}</p>
      ${R.meanwhile && R.meanwhile.length ? `<div class="ai-mw"><b>기다리는 동안</b><ul>${R.meanwhile.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
      ${(a.qa || []).map(q => `<div class="ai-qa"><b>${esc(q.q)}</b><p>${esc(q.a)}</p></div>`).join('')}
      <form class="ai-ask" data-form="ai-ask"><input class="inp" name="q" placeholder="이어서 묻기 · 예: 개발사가 계속 답이 없으면?" autocomplete="off"><button class="btn btn--line btn--sm${busy('ask' + t.id) ? ' is-busy' : ''}" style="--bh:36px">묻기</button></form>
      ${S.ui.aiNeed === 'unblock' || S.ui.aiNeed === 'ask' ? aiNeed() : ''}${aiFoot(a)}</div>`;
  }
  // 프로젝트 방향 점검: 진단 한 줄 · 지금 밀 것 · 놓치고 있는 것 · 다음 방향
  function aiDir(p) {
    const a = p.ai, k = 'dir' + p.id;
    if (!a) return `<section class="aid aid-empty"><div class="ai-h">${I.spark}<b>AI 방향 점검</b><span class="cap">진척 · 지연 · 인사이트를 읽고 지금 밀 것과 놓치고 있는 것을 정리해요</span>
      <button class="btn btn--secondary btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-dir">${I.spark}점검하기</button></div>${S.ui.aiNeed === 'dir' ? aiNeed() : ''}</section>`;
    const R = a.r;
    return `<section class="aid"><div class="ai-h">${I.spark}<b>AI 방향 점검</b>${a.demo ? '<span class="ai-tag">예시</span>' : ''}<span class="cap">${a.demo ? '' : mdw(a.at)}</span><button class="ai-re${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-dir">다시 점검</button></div>
      <p class="aid-sum">${esc(R.summary)}</p>
      ${!S.ui.dirOpen ? `<button class="aid-more" type="button" data-act="dir-tg">지금 밀 것 · 놓치고 있는 것 · 다음 방향 보기<svg class="i s" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg></button></section>` : ''}
      <div class="aid-c"><div><h4>지금 밀 것</h4><ol>${R.push.map(x => { const m = p.tasks.find(t => t.title === x.task); return `<li>${m ? `<a data-act="task" data-id="${m.id}">${esc(x.task)}</a>` : `<b>${esc(x.task)}</b>`}<span>${esc(x.why)}</span></li>`; }).join('')}</ol></div>
        <div><h4>놓치고 있는 것</h4><ul>${R.missing.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div><h4>다음 방향</h4><p>${esc(R.next)}</p></div></div>
      ${S.ui.aiNeed === 'dir' ? aiNeed() : ''}<div class="aid-f">${aiFoot(a)}<button class="aid-more" type="button" data-act="dir-tg">접기<svg class="i s" viewBox="0 0 16 16"><path d="m4 10 4-4 4 4"/></svg></button></div></section>`;
  }
  function aiAct(a, b, p) {
    const t = tk(p, S.sel.task);
    if (a === 'ai-unblock') runAI('unblock', t, ctxOf(p, t) + `\n\n이 업무가 막혔어요: "${t.title}" — 이유: ${t.block ? t.block.why : '(이유 없음)'}. 풀 방법 2–3개와 추천 하나, 기다리는 동안 할 일을 주세요.`, x => { t.ai = x; });
    else if (a === 'ai-dir') runAI('dir', p, ctxOf(p) + '\n\n이 프로젝트의 방향을 점검해 주세요.', x => { p.ai = x; });
    else if (a === 'ai-mk') {
      const i = +b.dataset.i, o = t.ai.r.options[i], n = { id: 't' + Date.now(), ms: t.ms, title: o.title, s: 'doing', start: iso(T0), due: at(o.size === '하루 이상' ? 2 : 0), after: [], notes: [], check: [] };
      p.tasks.splice(p.tasks.indexOf(t), 0, n); t.after = t.after.concat(n.id); t.ai.made = Object.assign({}, t.ai.made, { [i]: n.id }); render(); toast(`‘${o.title}’ 업무를 만들고, 막힌 업무 앞에 걸었어요`);
    }
    else return false;
    return true;
  }
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ai-ask]'); if (!f) return; e.preventDefault();
    const q = f.q.value.trim(); if (!q) return; const p = P(), t = tk(p, S.sel.task);
    if (!aiReady()) { S.ui.aiNeed = 'ask'; render(); return; }
    runAI('ask', { id: t.id }, ctxOf(p, t) + `\n\n앞서 받은 제안: ${JSON.stringify(t.ai.r)}\n${(t.ai.qa || []).map(x => `Q: ${x.q}\nA: ${x.a}`).join('\n')}\n\n이어서 묻는 말: ${q}`, x => { t.ai.qa = (t.ai.qa || []).concat({ q, a: x.r.answer }); });
  });

  /* ---------- 저장: 이 기기(localStorage) + 클라우드(Firestore users/<uid>/docs/work) ----------
     개인 버전과 같은 Google 로그인 · 같은 Firebase 를 쓰고, 문서만 'work' 하나로 따로 둬요 (보안 규칙은 그대로: 본인 uid 경로만).
     동기화하는 것 = 프로젝트 · 연동 표시(projects · link · sample). 보고 있던 화면(sel · ui)은 기기마다 따로.
     병합: 마지막으로 맞춘 내용(base)과 비교해 클라우드만 바뀌었으면 받고, 둘 다 바뀌면 나중에 저장한 쪽 */
  const SYNC = { ad: null, base: null, at: 0, timer: null, st: 'local', user: null, pend: null };
  const BASEK = KEY + '.base';
  const dataOf = () => ({ projects: S.projects, link: S.link || {}, sample: !!S.sample });
  const jsonOf = () => JSON.stringify(dataOf());
  function setSt(s) {
    SYNC.st = s; const el = $('#wk-sync'); if (!el) return;
    const L = { local: '이 기기에만 저장', signin: '로그인하면 동기화', busy: '저장 중', cloud: '동기화됨', offline: '오프라인 · 기기에 저장', denied: '저장 권한 없음' };
    el.dataset.s = s; el.querySelector('span').textContent = L[s] || s;
  }
  function cloudSave(now) {
    if (!SYNC.ad) return;
    clearTimeout(SYNC.timer);
    SYNC.timer = setTimeout(async () => {
      const j = jsonOf(); if (j === SYNC.base) { setSt('cloud'); return; }
      if (navigator.onLine === false) { setSt('offline'); return; }
      setSt('busy'); const at = Date.now();
      try { await SYNC.ad.set('work', { v: 1, updatedAt: at, json: j }); SYNC.base = j; SYNC.at = at; try { localStorage.setItem(BASEK, JSON.stringify({ j, at })); } catch (e) { } setSt('cloud'); }
      catch (e) { console.warn('업무 저장 실패', e); setSt(e && e.code === 'permission-denied' ? 'denied' : 'offline'); }
    }, now ? 200 : 1200);
  }
  const editing = () => { const a = document.activeElement; return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!drag; };
  function takeRemote(r) {
    try { const d = JSON.parse(r.json); S.projects = d.projects || []; S.link = d.link || {}; S.sample = !!d.sample; } catch (e) { return; }
    SYNC.base = r.json; SYNC.at = r.updatedAt || 0; try { localStorage.setItem(BASEK, JSON.stringify({ j: r.json, at: SYNC.at })); } catch (e) { }
    if (!P()) S.sel.p = (S.projects[0] || {}).id;
    if (S.sel.task && !tk(P(), S.sel.task)) S.sel.task = null;
    render();
  }
  function onRemote(r, first) {
    if (!r || typeof r.json !== 'string') { if (first) cloudSave(true); return; }   // 클라우드에 아직 없음 → 지금 것을 올림
    const local = jsonOf();
    if (r.json === local) { SYNC.base = r.json; SYNC.at = r.updatedAt || 0; setSt('cloud'); return; }
    const mineChanged = SYNC.base != null && local !== SYNC.base;
    const cloudChanged = SYNC.base == null || r.json !== SYNC.base;
    if (first && S.sample && !mineChanged) { takeRemote(r); setSt('cloud'); return; }       // 예시만 있던 기기 → 클라우드 그대로
    if (cloudChanged && (!mineChanged || (r.updatedAt || 0) >= (S.savedAt || 0))) {
      if (!first && editing()) { SYNC.pend = r; return; }                                   // 입력 중이면 끝난 뒤 반영
      takeRemote(r); setSt('cloud'); if (!first) toast('다른 기기에서 바꾼 내용을 받았어요');
    } else cloudSave(true);
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (SYNC.pend && !editing()) { const r = SYNC.pend; SYNC.pend = null; onRemote(r, false); } }, 50));
  function connect() {
    const F = window.DBDFire; if (!F) return;
    try { const b = JSON.parse(localStorage.getItem(BASEK) || 'null'); if (b) { SYNC.base = b.j; SYNC.at = b.at; } } catch (e) { }
    F.onUser(u => {
      SYNC.user = u;
      if (!u) { SYNC.ad = null; setSt('signin'); return; }
      SYNC.ad = F.adapter(u.uid); setSt('busy'); let first = true;
      SYNC.ad.watch(docs => { if (first) { first = false; onRemote(docs.work, true); return; } if (docs.work) onRemote(docs.work, false); },
        e => { console.warn('클라우드 연결 안 됨', e); setSt(e && e.code === 'permission-denied' ? 'denied' : 'offline'); });
    });
  }
  if (window.DBDFire) connect(); else window.addEventListener('dbdfire', connect, { once: true });
  window.addEventListener('online', () => cloudSave(true));
  window.addEventListener('offline', () => { if (SYNC.ad) setSt('offline'); });

  /* ---------- 동작 ---------- */
  function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('#toasts').append(t); setTimeout(() => t.remove(), 2400); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, p = P();
    if (a === 'proj') { S.sel.p = b.dataset.id; S.sel.task = (P().tasks.find(t => t.s === 'block') || P().tasks.find(t => t.s === 'doing') || {}).id; render(); if (P().mini) toast('시안에선 파우치 활성화만 자세히 채워 두었어요'); }
    else if (a === 'task') { S.sel.task = b.dataset.id; render(); }
    else if (a === 'tab') { S.sel.view = b.dataset.v; render(); if (b.dataset.v === 'ins') setTimeout(() => { const i = $('.ins-add .inp'); i && i.focus(); }, 0); }
    else if (a === 'close') { S.sel.task = null; render(); }
    else if (a === 'st') { const t = tk(p, S.sel.task); t.s = b.dataset.s; t.log = (t.log || []).filter(l => !(l.d === iso(T0) && l.s !== 'add')).concat(t.s === 'wait' ? [] : [{ d: iso(T0), s: t.s }]); if (t.s === 'block' && !t.block) t.block = { since: iso(T0), why: '막힌 이유를 적어 주세요' }; if (t.s !== 'block') delete t.block; render(); toast(`${t.title} · ${ST[t.s]} · 진척도 ${progress(p)}%`); }
    else if (a === 'ck') { const t = tk(p, S.sel.task); t.check[+b.dataset.i][1] = b.checked ? 1 : 0; render(); }
    else if (a === 'mk') {
      const n = p.ins.find(x => x.id === b.dataset.id), src = tk(p, n.task), ms = src ? src.ms : (p.ms[0] || NONE).id;
      const t = { id: 't' + Date.now(), ms, title: n.text.split(/[.。→]/)[0].slice(0, 28), s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [] };
      p.tasks.push(t); n.made = t.id; S.sel.task = t.id; render(); toast('인사이트를 새 업무로 만들었어요 · 제목과 기간을 다듬어 주세요');
    }
    else if (a === 'link') { S.link[S.sel.task] = !S.link[S.sel.task]; render(); toast(S.link[S.sel.task] ? '오늘 일정으로 보낼 업무로 표시했어요 (시안)' : '표시를 껐어요'); }
    else if (a === 'mode') { const d = document.body.dataset.mode === 'dark'; setMode(!d); try { localStorage.setItem(KEY + '.mode', d ? 'light' : 'dark'); } catch (e) { } }
    else if (a === 'soon') toast('시안이라 아직 자리만 있어요');
    else if (a === 'cal') { S.sel.cal = +b.dataset.v; render(); }
    else if (a === 'cal-today') { S.sel.calAt = null; render(); }
    else if (a === 'cal-mv') { const span = S.sel.cal || 7, c = S.sel.calAt ? pd(S.sel.calAt) : new Date(T0); if (span === 30) c.setMonth(c.getMonth() + +b.dataset.d, 1); else c.setDate(c.getDate() + span * b.dataset.d); S.sel.calAt = iso(c); render(); }
    else if (a === 'cal-day') { S.sel.cal = 7; S.sel.calAt = b.dataset.d; render(); }
    else if (a === 'proj-add') {
      const np = { id: 'p' + Date.now(), title: '새 프로젝트', area: '회사', color: ['var(--pt-1)', 'var(--pt-3)', 'var(--pt-5)', 'var(--color-accent)'][S.projects.length % 4], goal: '', start: iso(T0), end: at(30), ms: [], tasks: [], ins: [] };
      S.projects.push(np); S.sel.p = np.id; S.sel.task = null; S.sel.view = 'flow'; render(); const i = $('.pj-title'); if (i) { i.focus(); i.select(); }
    }
    else if (a === 'clear-sample') {
      const np = { id: 'p' + Date.now(), title: '첫 프로젝트', area: '회사', color: 'var(--color-accent)', goal: '', start: iso(T0), end: at(30), ms: [], tasks: [], ins: [] };
      S.projects = [np]; S.link = {}; S.sample = false; S.sel = { p: np.id, task: null, view: 'flow', lay: 'board', fold: true }; S.ui = { open: {}, lc: {} }; render();
      toast('예시를 지웠어요 · 프로젝트 이름부터 적어 주세요'); const i = $('.pj-title'); if (i) { i.focus(); i.select(); }
    }
    else if (a === 'sync') { if (SYNC.st === 'signin' && window.DBDFire) window.DBDFire.signIn().catch(() => toast('로그인하지 못했어요')); else if (SYNC.st !== 'cloud') cloudSave(true); }
    else if (a === 'dir-tg') { S.ui.dirOpen = !S.ui.dirOpen; render(); }
    else if (a === 'task-add') {
      const g = b.dataset.g != null ? b.dataset.g : (p.ms[0] || NONE).id;
      const t = { id: 't' + Date.now(), ms: g || null, title: '새 업무', s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [] };
      p.tasks.push(t); S.sel.task = t.id; render(); const ta = $('.dt-title'); if (ta) { ta.focus(); ta.select(); }
    }
    else if (a === 'task-del') {
      const t = tk(p, S.sel.task), i = p.tasks.indexOf(t); p.tasks.splice(i, 1); p.tasks.forEach(x => { x.after = x.after.filter(y => y !== t.id); });
      S.undo = { t, i }; S.sel.task = null; render(); toastUndo(`‘${t.title || '새 업무'}’를 지웠어요`);
    }
    else if (a === 'undo' && S.undo) { const u = S.undo; p.tasks.splice(u.i, 0, u.t); S.sel.task = u.t.id; S.undo = null; render(); }
    else if (a === 'dep-x') { const t = tk(p, S.sel.task); t.after = t.after.filter(x => x !== b.dataset.id); render(); }
    else if (a === 'ck-x') { const t = tk(p, S.sel.task); t.check.splice(+b.dataset.i, 1); render(); }
    else if (!aiAct(a, b, p)) msAct(a, b, p, e);
  });
  /* ---------- 단계 조정 ---------- */
  const msOf = (p, id) => p.ms.find(m => m.id === id);
  function msAct(a, b, p, e) {
    const g = msOf(p, b.dataset.g);
    if (a === 'lay') { S.sel.lay = b.dataset.v; S.ui.menu = S.ui.del = null; render(); }
    else if (a === 'fold') { S.sel.fold = b.checked; S.ui.open = {}; S.ui.lc = {}; render(); }
    else if (a === 'ms-add') {
      const m = { id: 'm' + Date.now(), title: '새 단계' }; p.ms.push(m); S.ui.edit = m.id; S.ui.menu = null; render();
      const el = document.querySelector(`[data-col="${m.id}"]`); el && el.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
    }
    else if (a === 'ms-go') { const el = document.querySelector(`[data-col="${b.dataset.g}"]`); if (el) { el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900); } }
    else if (a === 'ms-open') { S.ui.open[b.dataset.g] = 1; render(); }
    else if (a === 'lv-tg') { const sh = b.getAttribute('aria-expanded') === 'true'; S.ui.lc[b.dataset.g] = sh; render(); }
    else if (a === 'ms-menu') { S.ui.menu = S.ui.menu === b.dataset.g ? null : b.dataset.g; S.ui.del = null; render(); }
    else if (a === 'ms-rename') { if (S.ui.edit === b.dataset.g) return; S.ui.edit = b.dataset.g; S.ui.menu = null; render(); }
    else if (a === 'ms-wauto') { if (g) { delete g.w; delete g.wm; } render(); toast('비중을 자동으로 돌렸어요'); }
    else if (a === 'ms-move') { const i = p.ms.indexOf(g), j = i + +b.dataset.d; if (j < 0 || j >= p.ms.length) return; p.ms.splice(i, 1); p.ms.splice(j, 0, g); render(); }
    else if (a === 'ms-del') { S.ui.menu = null; if (!inG(p, g).length) { p.ms.splice(p.ms.indexOf(g), 1); render(); toast(`‘${g.title}’ 단계를 지웠어요`); } else { S.ui.del = g.id; render(); } }
    else if (a === 'ms-del-x') { S.ui.del = null; render(); }
    else if (a === 'ms-del-go') {
      const to = b.dataset.to, ts = inG(p, g), n = ts.length;
      if (to === '-') { const ids = new Set(ts.map(t => t.id)); p.tasks = p.tasks.filter(t => !ids.has(t.id)); p.tasks.forEach(t => { t.after = t.after.filter(i => !ids.has(i)); }); if (ids.has(S.sel.task)) S.sel.task = null; }
      else ts.forEach(t => { t.ms = to || null; });
      p.ms.splice(p.ms.indexOf(g), 1); S.ui.del = null; render();
      toast(to === '-' ? `단계와 업무 ${n}개를 지웠어요` : `단계를 지우고 업무 ${n}개를 ${to ? `‘${msOf(p, to).title}’로` : '단계 없이'} 옮겼어요`);
    }
  }
  // 이름 고치기: Enter · 다른 곳 누르면 저장, Esc 는 취소
  function nameDone(inp, keep) {
    const p = P(), g = msOf(p, inp.dataset.msname); S.ui.edit = null;
    if (g && keep) { const v = inp.value.trim(); if (v) g.title = v; }
    render();
  }
  document.addEventListener('keydown', e => {
    const n = e.target.closest && e.target.closest('[data-msname]');
    if (n && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); nameDone(n, e.key === 'Enter'); }
    if (e.key === 'Escape' && (S.ui.menu || S.ui.del)) { S.ui.menu = S.ui.del = null; render(); }
  });
  document.addEventListener('focusout', e => { const n = e.target.closest && e.target.closest('[data-msname]'); if (n && S.ui.edit) setTimeout(() => { if (S.ui.edit === n.dataset.msname) nameDone(n, true); }, 0); });
  // 상세에서 고치기: 제목 · 기간 · 막힌 이유 · 할 일 · 먼저 끝낼 일
  document.addEventListener('click', e => { const d = e.target.closest('.dpick input'); if (d && d.showPicker) try { d.showPicker(); } catch (er) { } });
  document.addEventListener('input', e => { if (e.target.matches('.dt-title')) { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; } });
  document.addEventListener('keydown', e => { if (e.target.matches && e.target.matches('.dt-title,.cl-t,[data-ed=why],[data-pj]') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('change', e => {
    const p = P(), t = tk(p, S.sel.task), ed = e.target.dataset.ed, ck = e.target.dataset.ck, pj = e.target.dataset.pj;
    if (pj) { const v = e.target.value.trim(); if (pj === 'title') { if (v) p.title = v; } else if (pj === 'goal') p.goal = v; else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { p[pj] = v; if (p.start > p.end) { if (pj === 'start') p.end = v; else p.start = v; } } render(); return; }
    if (t && ed) {
      const v = e.target.value;
      if (ed === 'title') { const n = v.replace(/\s+/g, ' ').trim(); if (n) t.title = n; else if (!t.title) { p.tasks.splice(p.tasks.indexOf(t), 1); S.sel.task = null; } }
      else if (ed === 'why') t.block.why = v.trim() || t.block.why;
      else if ((ed === 'start' || ed === 'due') && /^\d{4}-\d{2}-\d{2}$/.test(v)) { t[ed] = v; if (t.start > t.due) { if (ed === 'start') t.due = v; else t.start = v; } }
      render(); return;
    }
    if (t && ck != null) { const v = e.target.value.trim(); if (v) t.check[+ck][0] = v; else t.check.splice(+ck, 1); render(); return; }
    if (t && e.target.dataset.chg === 'dep' && e.target.value) { t.after.push(e.target.value); render(); return; }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ck-add]'); if (!f) return; e.preventDefault();
    const v = f.t.value.trim(); if (!v) return; const t = tk(P(), S.sel.task); t.check.push([v, 0]); render(); const n = $('.cl-add input'); n && n.focus();
  });
  function toastUndo(m) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${esc(m)}<button type="button" class="toast-u" data-act="undo">되돌리기</button>`; $('#toasts').append(t); setTimeout(() => t.remove(), 5000); }
  document.addEventListener('change', e => {
    const w = e.target.closest('[data-msw]'), sel = e.target.closest('[data-chg=ms]'), p = P();
    if (w) { const g = msOf(p, w.dataset.msw), v = Math.max(0, Math.min(100, Math.round(+w.value || 0))); g.w = v; g.wm = true; render(); toast(`‘${g.title}’ 비중을 ${v}%로 정했어요 · 나머지 단계는 자동`); }
    if (sel) { const t = tk(p, S.sel.task); t.ms = sel.value || null; render(); toast(`‘${msName(p, t)}’로 옮겼어요`); }
  });
  // 메뉴 밖을 누르면 닫기
  document.addEventListener('pointerdown', e => { if (S.ui.menu && !e.target.closest('.menu,[data-act=ms-menu]')) { S.ui.menu = null; render(); } });

  /* 끌어서 옮기기: 업무 카드 → 다른 단계(놓은 자리 순서까지) · 단계 머리 → 단계 순서 */
  let drag = null, ph = null;
  const clearDrop = () => { if (ph) ph.remove(); ph = null; document.querySelectorAll('.drop-l,.drop-r,.drop-on').forEach(x => x.classList.remove('drop-l', 'drop-r', 'drop-on')); };
  document.addEventListener('dragstart', e => {
    const t = e.target.closest && e.target.closest('[data-dragtask]'), m = e.target.closest && e.target.closest('[data-dragms]');
    if (t) drag = { type: 'task', id: t.dataset.dragtask, el: t }; else if (m) drag = { type: 'ms', id: m.dataset.dragms }; else return;
    e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.id); } catch (er) { }
    setTimeout(() => { if (drag && drag.el) drag.el.classList.add('dragging'); }, 0);
  });
  document.addEventListener('dragend', () => { if (drag && drag.el) drag.el.classList.remove('dragging'); drag = null; clearDrop(); });
  document.addEventListener('dragover', e => {
    if (!drag) return;
    const col = e.target.closest('[data-dropg]'); if (!col) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    if (drag.type === 'task') {
      const body = col.querySelector('.ms-body') || col; col.classList.add('drop-on');
      const items = [...body.querySelectorAll('[data-dragtask]')].filter(x => x.dataset.dragtask !== drag.id);
      const before = items.find(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      if (!ph) { ph = document.createElement('div'); ph.className = 'drop-ph'; }
      ph.dataset.before = before ? before.dataset.dragtask : ''; ph.dataset.g = col.dataset.dropg;
      before ? body.insertBefore(ph, before) : body.append(ph);
      document.querySelectorAll('.drop-on').forEach(x => { if (x !== col) x.classList.remove('drop-on'); });
    } else {
      if (col.dataset.dropg === '' || col.dataset.dropg === drag.id) { document.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r')); return; }
      const r = col.getBoundingClientRect(), left = S.sel.lay === 'list' ? e.clientY < r.top + r.height / 2 : e.clientX < r.left + r.width / 2;
      document.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r'));
      col.classList.add(left ? 'drop-l' : 'drop-r'); drag.at = { g: col.dataset.dropg, left };
    }
  });
  document.addEventListener('drop', e => {
    if (!drag) return; e.preventDefault(); const p = P();
    if (drag.type === 'task' && ph) {
      const t = tk(p, drag.id), g = ph.dataset.g, bf = ph.dataset.before, from = msName(p, t);
      t.ms = g || null; p.tasks.splice(p.tasks.indexOf(t), 1);
      const bi = bf ? p.tasks.findIndex(x => x.id === bf) : -1;
      if (bi >= 0) p.tasks.splice(bi, 0, t); else { const last = p.tasks.map(x => x.ms || null).lastIndexOf(g || null); p.tasks.splice(last + 1 || p.tasks.length, 0, t); }
      const to = msName(p, t); clearDrop(); drag = null; render(); if (from !== to) toast(`‘${t.title}’ → ${to}`);
    } else if (drag.type === 'ms' && drag.at) {
      const m = msOf(p, drag.id), tg = msOf(p, drag.at.g); p.ms.splice(p.ms.indexOf(m), 1);
      p.ms.splice(p.ms.indexOf(tg) + (drag.at.left ? 0 : 1), 0, m); clearDrop(); drag = null; render();
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ins]'); if (!f) return; e.preventDefault();
    const v = f.t.value.trim(); if (!v) return;
    const p = P(); p.ins.push({ id: 'i' + Date.now(), date: iso(T0), text: v, task: S.sel.task || null }); render(); toast('인사이트를 남겼어요');
  });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); toast('찾기는 다음 단계예요'); } });

  /* ---------- 화면 밝기: ?mode= → 이 화면에서 고른 값 → Day by Day 설정 → 기기 ---------- */
  function setMode(dark) { document.body.dataset.mode = dark ? 'dark' : 'light'; const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#121214' : '#ffffff'; }
  (() => {
    const q = new URLSearchParams(location.search).get('mode');
    let pref = q; try { pref = pref || localStorage.getItem(KEY + '.mode'); if (!pref) pref = (JSON.parse(localStorage.getItem('daybyday.v1') || '{}').settings || {}).theme; } catch (e) { }
    setMode(pref === 'dark' || ((!pref || pref === 'system') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches));
  })();
  if (new URLSearchParams(location.search).has('reset')) { S = sample(); fix(); }
  render();
})();
