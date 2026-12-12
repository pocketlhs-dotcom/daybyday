/* DAY BY DAY · WORK (업무 버전 ver2) · 시안 v0.1
   보면서 다듬기 위한 첫 화면입니다. 데이터는 이 브라우저에만 저장되고(daybyday.work.v0), Day by Day 기록과 섞이지 않습니다.
   구조: 프로젝트 → 단계(마일스톤, 비중) → 업무(상태 · 기간 · 선행 업무 · 체크리스트 · 인사이트)
   진척도 = 단계마다 (완료 업무 / 업무 수) × 단계 비중 의 합 · 계획 = 오늘까지 끝났어야 할 업무로 같은 계산 */
(() => {
  'use strict';
  const KEY = 'daybyday.work.v0';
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
    ins: '<svg class="i s" viewBox="0 0 16 16"><path d="M6 12.5h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.7.6 1.2v.6h4v-.6c0-.5.2-.9.6-1.2A4.5 4.5 0 0 0 8 1.5Z"/></svg>',
    up: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>',
    x: '<svg class="i" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    today: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></svg>',
    week: '<svg class="i" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/></svg>',
    block: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M3.8 12.2l8.4-8.4"/></svg>',
    bulb: '<svg class="i" viewBox="0 0 16 16"><path d="M6 12.5h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.7.6 1.2v.6h4v-.6c0-.5.2-.9.6-1.2A4.5 4.5 0 0 0 8 1.5Z"/></svg>',
    review: '<svg class="i" viewBox="0 0 16 16"><path d="M2 13.5h12M4 11V7M8 11V3.5M12 11V8.5"/></svg>',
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
    return {
      sel: { p: 'p1', task: by('비즈니스 계정 · 픽셀 설치'), view: 'flow' }, link: {},
      projects: [
        { id: 'p1', title: '파우치 활성화', area: '회사', color: 'var(--color-accent)', goal: '월 판매 1,000개', start: at(-11), end: at(50),
          ms: [{ id: 'm1', title: '랜딩 제작', w: 35 }, { id: 'm2', title: '메타 광고 세팅', w: 30 }, { id: 'm3', title: '롤링 · 확대', w: 35 }], tasks: t, ins },
        mini('p2', '텀블러 신제품 런칭', 'var(--pt-1)', 0.22, 1),
        mini('p3', '스마트스토어 리뉴얼', 'var(--pt-3)', 0.68, 0),
        mini('p4', 'B2B 납품 제안', 'var(--pt-5)', 0.1, 0)
      ]
    };
  }
  // 다른 프로젝트는 목록 · 진척도만 보이는 자리 (시안)
  function mini(id, title, color, r, blocked) {
    const tasks = Array.from({ length: 10 }, (_, i) => ({ id: id + 't' + i, ms: id + 'm1', title: '업무 ' + (i + 1), s: i < Math.round(r * 10) ? 'done' : i === 9 && blocked ? 'block' : 'wait', start: at(i - 3), due: at(i), after: [], notes: [], check: [] }));
    return { id, title, area: '회사', color, goal: '', start: at(-10), end: at(30), ms: [{ id: id + 'm1', title: '진행', w: 100 }], tasks, ins: [], mini: true };
  }

  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!S || !S.projects) S = sample();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const P = () => S.projects.find(p => p.id === S.sel.p) || S.projects[0];
  const tk = (p, id) => p.tasks.find(t => t.id === id);

  /* ---------- 계산 ---------- */
  function progress(p, planned) {
    let sum = 0, wsum = 0;
    p.ms.forEach(m => {
      const ts = p.tasks.filter(t => t.ms === m.id); if (!ts.length) return;
      const k = planned ? ts.filter(t => diff(t.due) < 0).length : ts.filter(t => t.s === 'done').length;
      sum += m.w * k / ts.length; wsum += m.w;
    });
    return wsum ? Math.round(sum / wsum * 100) : 0;
  }
  const msPct = (p, m) => { const ts = p.tasks.filter(t => t.ms === m.id); return ts.length ? Math.round(ts.filter(t => t.s === 'done').length / ts.length * 100) : 0; };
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
      <div class="sd-h">프로젝트 <button class="ib" type="button" data-act="soon" aria-label="프로젝트 추가">${I.plus}</button></div>
      ${S.projects.map(p => { const g = progress(p); return `
        <button class="sd-i sd-p" type="button" data-act="proj" data-id="${p.id}" aria-current="${p.id === S.sel.p}">
          <span class="pdot" style="background:${p.color}"></span><span class="t">${esc(p.title)}</span><span class="n">${g}%</span>
          <span class="pbar"><i style="width:${g}%"></i></span></button>`; }).join('')}
      <div class="sd-h">돌아보기</div>
      <button class="sd-i" type="button" data-act="soon">${I.review}<span class="t">주간 리뷰</span><span class="sd-soon">다음 단계</span></button>
      <button class="sd-i" type="button" data-act="soon">${I.tmpl}<span class="t">업무 절차 틀</span><span class="sd-soon">다음 단계</span></button>`;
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
        <div><h1>${esc(p.title)}</h1>
          <div class="pj-goal">${p.goal ? `<span>목표 <b>${esc(p.goal)}</b></span><span class="sep"></span>` : ''}<span class="num">${mdw(p.start)} – ${mdw(p.end)}</span><span class="sep"></span><span class="num">마감까지 ${diff(p.end)}일</span></div></div>
        <div class="pj-acts"><button class="btn btn--line btn--sm" type="button" data-act="tab" data-v="ins">${I.ins}인사이트 적기</button><button class="btn btn--primary btn--sm" type="button" data-act="soon">${I.plus}업무 추가</button></div>
      </div>
      <div class="kpis">
        <div class="kpi pg"><span>진척도</span><b class="num">${g}<small>%</small></b>
          <div class="pgbar" title="검은 선 = 오늘까지 계획"><i style="width:${g}%"></i><em style="left:${plan}%"></em></div>
          <p>오늘까지 계획 ${plan}% · ${gap === 0 ? '<b class="ok">계획대로</b>' : `<b class="${gap > 0 ? 'ok' : ''}">${gap > 0 ? '+' + gap : gap}%p</b> ${gap > 0 ? '앞섬' : '뒤처짐'}`}</p></div>
        <div class="kpi"><span>다음 마감</span><b>${nd ? dueTxt(nd.due) : '없음'}</b><p>${nd ? esc(nd.title) : '열린 업무가 없어요'}</p></div>
        <div class="kpi"><span>막힌 일</span><b class="num">${blocks.length}<small>건</small></b><p class="${blocks.length ? 'bad' : ''}">${blocks.length ? `${esc(blocks[0].title)} · ${blockedDays(blocks[0])}일째` : '막힌 일 없음'}</p></div>
        <div class="kpi"><span>지난 7일 마감</span><b class="num">${wkDone}<small>/ ${wk.length}</small></b><p>그중 끝낸 업무</p></div>
      </div>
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
          ${[['flow', '흐름', p.tasks.length], ['gantt', '일정', ''], ['ins', '인사이트', p.ins.length]].map(([v, n, c]) => `<button type="button" role="tab" data-act="tab" data-v="${v}" aria-selected="${S.sel.view === v}">${n}${c !== '' ? `<small>${c}</small>` : ''}</button>`).join('')}
          <div class="r">${S.sel.view === 'gantt' ? `<span class="legend"><span><i style="background:var(--color-accent)"></i>진행</span><span><i style="background:var(--color-danger)"></i>막힘</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--color-text-off)"></i>대기</span><span><i style="background:var(--color-line-1)"></i>완료</span></span>` : S.sel.view === 'flow' ? '<span>단계 비중으로 진척도를 계산해요</span>' : ''}</div>
        </div>
        <div class="vbody">${S.sel.view === 'gantt' ? gantt(p) : S.sel.view === 'ins' ? insights(p) : flow(p)}</div>
      </section>`;
  }
  const msName = (p, t) => (p.ms.find(m => m.id === t.ms) || {}).title || '';

  function flow(p) {
    return `<div class="flowc">${p.ms.map((m, mi) => { const ts = p.tasks.filter(t => t.ms === m.id), pc = msPct(p, m);
      const rng = ts.length ? `${md(ts.reduce((a, t) => t.start < a ? t.start : a, ts[0].start))} – ${md(ts.reduce((a, t) => t.due > a ? t.due : a, ts[0].due))}` : '';
      return `<div class="ms"><div class="ms-h"><span class="no${pc === 100 ? ' done' : ''}">${mi + 1}</span><h3>${esc(m.title)}</h3><span class="pc">${pc}%</span>
        <span class="meta num">${rng} · 비중 ${m.w}% · ${ts.filter(t => t.s === 'done').length}/${ts.length}</span><span class="pbar"><i style="width:${pc}%"></i></span></div>
        ${ts.map(t => card(p, t)).join('')}
        <button class="ms-add" type="button" data-act="soon">${I.plus}업무 추가</button></div>`; }).join('')}</div>`;
  }
  function card(p, t) {
    const w = waitingOn(p, t), ni = p.ins.filter(x => x.task === t.id).length;
    return `<button class="tk" type="button" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}">
      <span class="l1"><b>${esc(t.title)}</b><span class="st" data-s="${t.s}">${ST[t.s]}</span></span>
      ${t.s === 'block' ? `<span class="why">${blockedDays(t)}일째 · ${esc(t.block.why)}</span>` : ''}
      <span class="l2">${t.repeat ? `<span class="rep">${I.rep}${esc(t.repeat)}</span>` : `<span class="due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${t.s === 'done' ? md(t.due) + ' 완료' : md(t.due) + ' 마감 · ' + dueTxt(t.due)}</span>`}
        ${t.s !== 'done' && w.length ? `<span class="dep">${I.dep}${esc(w[0].title)}${w.length > 1 ? ` 외 ${w.length - 1}` : ''}</span>` : ''}
        ${ni ? `<span class="ni">${I.ins}${ni}</span>` : ''}</span></button>`;
  }

  function gantt(p) {
    const s0 = pd(p.start), days = Math.max(28, Math.round((pd(p.end) - s0) / DAY) + 1);
    const x = s => ((pd(s) - s0) / DAY) / days * 100, wdt = (a, b) => ((pd(b) - pd(a)) / DAY + 1) / days * 100;
    const weeks = []; for (let d = new Date(s0); d - s0 < days * DAY; d = new Date(d.getTime() + DAY)) if (d.getDay() === 1) weeks.push(iso(d));
    const grid = weeks.map(w => `<span class="gt-wk" style="left:${x(w)}%"></span>`).join('');
    const tl = diff(p.start) <= 0 && -diff(p.start) < days ? `<span class="gt-today" style="left:${x(iso(T0)) + 0.5 / days * 100}%"></span>` : '';
    let rows = `<div class="gt-row hd"><div class="gt-n">업무</div><div class="gt-tr">${weeks.map(w => `<span class="gt-wk" style="left:${x(w)}%"><span>${md(w)}</span></span>`).join('')}${tl.replace('</span>', '<b>오늘</b></span>')}</div></div>`;
    p.ms.forEach(m => {
      const ts = p.tasks.filter(t => t.ms === m.id); if (!ts.length) return;
      const a = ts.reduce((q, t) => t.start < q ? t.start : q, ts[0].start), b = ts.reduce((q, t) => t.due > q ? t.due : q, ts[0].due);
      rows += `<div class="gt-row msr"><div class="gt-n"><span>${esc(m.title)}</span></div><div class="gt-tr">${grid}${tl}<span class="gt-ms" style="left:${x(a)}%;width:${wdt(a, b)}%"><i style="width:${msPct(p, m)}%"></i></span></div></div>`;
      ts.forEach(t => {
        const sl = slack(p, t), lim = sl && t.s !== 'done' ? `<span class="gt-dl" style="left:${x(sl.by.start)}%" title="${esc(sl.by.title)} 시작"></span>` : '';
        rows += `<div class="gt-row"><div class="gt-n"><span class="st" data-s="${t.s}" style="padding:0;background:none;box-shadow:none" aria-label="${ST[t.s]}"></span><span>${esc(t.title)}</span></div>
          <div class="gt-tr">${grid}${tl}<button class="gt-bar" type="button" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}" style="left:${x(t.start)}%;width:${wdt(t.start, t.due)}%" aria-label="${esc(t.title)} ${md(t.start)} – ${md(t.due)}"></button>${lim}</div></div>`;
      });
    });
    return `<div class="gt">${rows}</div><p class="hint" style="margin-top:12px;font-size:var(--fs-w-meta)">빨간 눈금 = 뒤 업무가 시작하는 날. 막대가 눈금을 넘으면 뒤 일정이 함께 밀려요. (다음 단계: 막대를 끌어 기간 바꾸기 · 밀리면 뒤 업무 자동으로 같이 밀기)</p>`;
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
      <h2>${esc(t.title)}</h2>
      <div class="dt-seg" role="group" aria-label="상태">${Object.keys(ST).map(k => `<button type="button" data-act="st" data-s="${k}" aria-pressed="${t.s === k}">${ST[k]}</button>`).join('')}</div>
      ${t.s === 'block' && t.block ? `<div class="dt-block"><b>${blockedDays(t)}일째</b>${esc(t.block.why)}</div>` : ''}
      <dl class="props">
        <dt>기간</dt><dd class="num">${mdw(t.start)} – ${mdw(t.due)}${t.s !== 'done' ? `<span class="muted">· ${dueTxt(t.due)}</span>` : ''}</dd>
        ${t.repeat ? `<dt>반복</dt><dd>${esc(t.repeat)}</dd>` : ''}
        <dt>담당</dt><dd>나</dd>
        <dt>먼저 끝낼 일</dt><dd>${w.length ? w.map(lk).join('') : '<span class="muted">없음</span>'}</dd>
        <dt>이어지는 일</dt><dd>${nx.length ? nx.map(lk).join('') : '<span class="muted">없음</span>'}</dd>
        ${sl && t.s !== 'done' ? `<dt>여유</dt><dd>${sl.days <= 0 ? `<b style="color:var(--wk-block)">없음</b><span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>` : `${sl.days}일<span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>`}</dd>` : ''}
      </dl>
      ${t.check.length ? `<div class="dt-sec"><h3>할 일 <small>${t.check.filter(c => c[1]).length}/${t.check.length}</small></h3><div class="cl">${t.check.map((c, i) => `<label><input type="checkbox" data-act="ck" data-i="${i}" ${c[1] ? 'checked' : ''}><span>${esc(c[0])}</span></label>`).join('')}</div></div>` : ''}
      <div class="dt-sec"><h3>${I.ins}인사이트 <small>${notes.length}</small></h3>
        <div class="nt">${notes.map(n => { const m = n.made && tk(p, n.made); return `<div class="note-i"><time>${mdw(n.date)}</time>${esc(n.text)}${m ? `<div class="made">→ ${esc(m.title)}</div>` : `<br><button class="mk" type="button" data-act="mk" data-id="${n.id}">${I.up}다음 업무로 만들기</button>`}</div>`; }).join('')}
          <form class="note-add" data-form="ins"><input class="inp" name="t" placeholder="떠오른 것 적기" autocomplete="off"><button class="btn btn--line btn--sm" style="--bh:36px">남기기</button></form></div></div>
      <div class="dt-foot">
        <div class="link-db"><div><b>Day by Day 오늘 일정으로</b><small>켜면 개인 버전 플래너에 내려가고, 완료하면 여기로 올라와요</small></div>
          <button class="sw-t tg" type="button" role="switch" data-act="link" aria-checked="${on}" aria-label="Day by Day 오늘 일정으로 보내기"></button></div>
        <p class="hint">연동은 다음 단계예요. 지금은 표시만 바뀌어요.</p>
      </div></div>`;
  }

  /* ---------- 동작 ---------- */
  function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('#toasts').append(t); setTimeout(() => t.remove(), 2400); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, p = P();
    if (a === 'proj') { S.sel.p = b.dataset.id; S.sel.task = (P().tasks.find(t => t.s === 'block') || P().tasks.find(t => t.s === 'doing') || {}).id; render(); if (P().mini) toast('시안에선 파우치 활성화만 자세히 채워 두었어요'); }
    else if (a === 'task') { S.sel.task = b.dataset.id; render(); }
    else if (a === 'tab') { S.sel.view = b.dataset.v; render(); if (b.dataset.v === 'ins') setTimeout(() => { const i = $('.ins-add .inp'); i && i.focus(); }, 0); }
    else if (a === 'close') { S.sel.task = null; render(); }
    else if (a === 'st') { const t = tk(p, S.sel.task); t.s = b.dataset.s; if (t.s === 'block' && !t.block) t.block = { since: iso(T0), why: '막힌 이유를 적어 주세요' }; if (t.s !== 'block') delete t.block; render(); toast(`${t.title} · ${ST[t.s]} · 진척도 ${progress(p)}%`); }
    else if (a === 'ck') { const t = tk(p, S.sel.task); t.check[+b.dataset.i][1] = b.checked ? 1 : 0; render(); }
    else if (a === 'mk') {
      const n = p.ins.find(x => x.id === b.dataset.id), src = tk(p, n.task), ms = src ? src.ms : p.ms[0].id;
      const t = { id: 't' + Date.now(), ms, title: n.text.split(/[.。→]/)[0].slice(0, 28), s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [] };
      p.tasks.push(t); n.made = t.id; S.sel.task = t.id; render(); toast('인사이트를 새 업무로 만들었어요 · 제목과 기간을 다듬어 주세요');
    }
    else if (a === 'link') { S.link[S.sel.task] = !S.link[S.sel.task]; render(); toast(S.link[S.sel.task] ? '오늘 일정으로 보낼 업무로 표시했어요 (시안)' : '표시를 껐어요'); }
    else if (a === 'mode') { const d = document.body.dataset.mode === 'dark'; setMode(!d); try { localStorage.setItem(KEY + '.mode', d ? 'light' : 'dark'); } catch (e) { } }
    else if (a === 'soon') toast('시안이라 아직 자리만 있어요');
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
  if (new URLSearchParams(location.search).has('reset')) S = sample();
  render();
})();
