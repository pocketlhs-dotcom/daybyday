/* DAY BY DAY · 플래너 > 식단 탭 > 내 건강 (v180)
   · 식단 탭 맨 위(오늘 먹은 칼로리 위)에 작은 요약 카드. 누르면 '내 건강' 시트
   · 카드: 체중 · 체지방률 · 골격근량(변화) + 지금 상태 한 줄 + 오늘 체크(칸 · 남은 것)
   · 오늘 체크(키 없이 기록에서 바로 계산): 칼로리 목표 안 · 단백질 채움 · 운동 · 체중 기록. 날마다 채워지고 4주 흐름으로 쌓여요
   · 인바디 상세는 식단 탭의 측정 보기(diet.js ibView)를 그대로 열어요. 이 파일에는 측정 화면을 따로 두지 않아요
   · AI 건강 코치(누를 때만): 인바디 · 4주 식단 · 운동 · 체중 · 수면 · 지난 코칭을 읽고 지금 상태 · 이렇게 하면 좋아요 · 오늘 할 일 · 지난번과 비교
     저장 state.diet.coach[](최근 20개, 동기화) · 금액은 day.aiLog kind 'health' */
(function () {
  const { D, st, ui, acts, esc, $, ICON, commit, openSheet, closeSheet, sheetHead, toast } = A;
  const X = () => A.diet;
  const n0 = v => Math.round(+v || 0).toLocaleString('ko-KR');
  const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');

  /* ---------- 하루 체크 ---------- */
  // 칼로리 목표 범위: 감량은 넘지 않게(아래로는 75%까지), 근육은 채우게, 유지 · 클린은 ±10%
  const KR = { cut: [0.75, 1.05], gain: [0.95, 1.15], keep: [0.9, 1.1], clean: [0.9, 1.1] };
  function checks(k) {
    const x = X(), dt = x.diet(), P = x.plan(dt.profile, dt.goal), t = x.sum(x.meals(k)), h = st().life.health[k] || {}, out = [];
    const logged = x.meals(k).length > 0;
    if (P) {
      const r = KR[dt.goal] || KR.keep, ok = logged && t.kcal >= P.kcal * r[0] && t.kcal <= P.kcal * r[1];
      out.push({ k: 'kcal', l: '칼로리 목표 안', ok, v: logged ? `${n0(t.kcal)} / ${n0(P.kcal)}` : '기록 없음', left: logged ? '' : '식단 기록' });
      const pok = t.p >= P.p * 0.9;
      out.push({ k: 'p', l: '단백질 채우기', ok: pok, v: `${n0(t.p)} / ${n0(P.p)}g`, left: pok ? '' : `단백질 ${n0(P.p - t.p)}g` });
    } else out.push({ k: 'log', l: '식단 기록', ok: logged, v: logged ? `${x.meals(k).length}개` : '아직', left: logged ? '' : '식단 기록' });
    const ex = !!(h.ex || +h.exMin > 0), ty = (h.exType || '').trim();
    out.push({ k: 'ex', l: '운동', ok: ex, v: ex ? [h.exMin ? h.exMin + '분' : '', ty].filter(Boolean).join(' · ') || '함' : '아직', left: ex ? '' : '운동' });
    out.push({ k: 'w', l: '체중 기록', ok: !!h.weight, v: h.weight ? `${h.weight}kg` : '아직', left: h.weight ? '' : '체중' });
    return out;
  }
  const score = k => { const c = checks(k); return { n: c.filter(y => y.ok).length, of: c.length }; };

  /* ---------- 몸 숫자 ---------- */
  // 체중: 날마다 적는 체중(life.health) + 인바디 체중을 한 줄로
  function weights(upto) {
    const m = {}, hl = st().life.health;
    X().ibList().forEach(y => { if (y.w) m[y.date] = +y.w; });
    Object.keys(hl).forEach(k => { if (+hl[k].weight > 0) m[k] = +hl[k].weight; });
    return Object.keys(m).filter(k => k <= upto).sort().map(k => ({ k, v: m[k] }));
  }
  // 인바디 (v183): 두 달에 한 번쯤 재요. 고른 날짜와 상관없이 가장 최근 측정을 쓰고, 그사이는 날마다 체중으로 흐름을 이어요
  const IB_DUE = 56;   // 8주가 지나면 다음 측정을 가볍게 알려 줘요
  const ibAge = ib => ib ? Math.max(0, Math.round((D.parseD(D.today()) - D.parseD(ib.date)) / 864e5)) : null;
  function body() {
    const upto = D.today(), ws = weights(upto), last = ws[ws.length - 1] || null;
    // 체중 변화: 4주쯤 전 기록과 (없으면 가장 오래된 90일 안 기록과)
    let base = null;
    if (last) { const cut = D.addDays(last.k, -21), lo = D.addDays(last.k, -90); base = ws.filter(y => y.k <= cut && y.k >= lo).pop() || ws.find(y => y.k >= lo && y.k < last.k) || null; }
    const L = X().ibList().filter(y => y.date <= upto), ib = L[L.length - 1] || null;
    const prevOf = f => { for (let i = L.length - 2; i >= 0; i--) if (L[i][f] != null && L[i][f] !== '') return +L[i][f]; return null; };
    // 측정 후 체중 변화: 측정일 체중(없으면 측정일 이전 마지막 기록) → 지금
    const wAt = ib ? (ib.w ? +ib.w : (ws.filter(y => y.k <= ib.date).pop() || {}).v) : null, wAfter = ib && last && last.k > ib.date && wAt ? Math.round((last.v - wAt) * 10) / 10 : null;
    return { w: last, w0: base, ib, age: ibAge(ib), wAfter, fat: ib && ib.fat ? +ib.fat : null, fat0: ib ? prevOf('fat') : null, smm: ib && ib.smm ? +ib.smm : null, smm0: ib ? prevOf('smm') : null, vfl: ib && ib.d && ib.d.vfl != null ? +ib.d.vfl : null, ws };
  }
  // 좋은 방향이면 파랑, 아니면 주황. 체중은 목표를 따라요 (감량 ↓ · 근육 ↑ · 유지 · 클린은 0.5kg 안이면 그대로)
  function delta(v, v0, kind) {
    if (v == null || v0 == null) return '';
    const d = Math.round((v - v0) * 10) / 10; if (!d) return '<i class="hl-d">0</i>';
    const goal = X().diet().goal;
    const good = kind === 'smm' ? d > 0 : kind === 'fat' ? d < 0 : goal === 'gain' ? d > 0 : goal === 'cut' ? d < 0 : null;
    return `<i class="hl-d"${good == null ? '' : ` data-g="${good ? 1 : 0}"`}>${d > 0 ? '+' : '−'}${n1(Math.abs(d))}</i>`;
  }

  const coachList = () => (X().diet().coach || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0));
  const coachLast = () => { const l = coachList(); return l[l.length - 1] || null; };

  // 지금 상태 한 줄: AI 코칭 → 인바디 해석의 챙길 점 → 인바디 조절량 · 표준 범위 → 기록 흐름
  function stateLine(b) {
    const c = coachLast(); if (c && c.headline) return { t: c.headline, ai: true };
    const ib = b.ib;
    if (ib && ib.ai && ib.ai.care && ib.ai.care[0]) return { t: ib.ai.care[0].t, ai: true };
    if (ib && ib.d) {
      const fc = ib.d.f_ctrl, mc = ib.d.m_ctrl, rf = ib.rg && ib.rg.fatkg;
      if (fc < 0 && mc > 0) return { t: `지방 ${n1(-fc)}kg 줄이고 근육 ${n1(mc)}kg 늘리기가 권장돼요` };
      if (fc < 0) return { t: `근육은 지키면서 지방 ${n1(-fc)}kg 줄이기가 권장돼요` };
      if (rf && ib.d.fatkg > rf[1]) return { t: `체지방량 ${n1(ib.d.fatkg)}kg · 표준(${rf[0]}–${rf[1]})보다 많아요` };
    }
    if (!ib) return { t: '인바디를 넣으면 체성분으로 지금 상태를 짚어요', empty: true };
    return { t: '측정 기록과 날마다 체크로 흐름을 쌓아 가요' };
  }

  /* ---------- 카드 (식단 탭 위) ---------- */
  function card(date) {
    const x = X(), dt = x.diet();
    if (!dt.profile && !x.ibList().length) return '';   // 몸 정보 넣기 카드가 먼저
    const b = body(), c = checks(date), n = c.filter(y => y.ok).length, T = D.today(), s0 = stateLine(b), P = x.plan(dt.profile, dt.goal);
    const tile = (l, v, u, d) => `<div><span>${l}</span><b class="num">${v == null ? '–' : v}${v == null ? '' : `<small>${u}</small>`}</b>${d}</div>`;
    const left = c.filter(y => !y.ok && y.left).map(y => y.left);
    const ago = b.ib ? x.ago(b.ib.date) : '';
    return `<button type="button" class="kcard hl" data-act="hl-open" aria-label="내 건강 자세히">
      <span class="hl-h"><b>내 건강</b><span class="hl-m num">${b.ib ? `${x.md(b.ib.date)} 측정${b.age ? ` · ${esc(ago)}` : ''}${b.age >= IB_DUE ? ' · <b class="hl-due">다시 잴 때</b>' : b.ib.type ? ` · <b class="hl-mt">${esc(b.ib.type)}</b>` : ''}` : '인바디 없음'}</span>${ICON.right ? ICON.right.replace('ico24', 'ico24 s16') : '›'}</span>
      <span class="hl-n">${tile('체중', b.w ? n1(b.w.v) : null, 'kg', delta(b.w && b.w.v, b.w0 && b.w0.v, 'w'))}${tile('체지방률', b.fat != null ? n1(b.fat) : null, '%', delta(b.fat, b.fat0, 'fat'))}${tile('골격근량', b.smm != null ? n1(b.smm) : null, 'kg', delta(b.smm, b.smm0, 'smm'))}</span>
${P ? `<span class="hl-b num"><span>기초대사량 <b>${n0(P.bmr)}</b></span><span>하루 소비 <b>${n0(P.tdee)}</b></span><span>권장 <b>${n0(P.kcal)}</b>kcal</span></span>` : ''}
      <span class="hl-s${s0.empty ? ' is-e' : ''}">${s0.ai ? (A.aiCore ? A.aiCore.SPARK : '') : ''}<span>${esc(s0.t)}</span></span>
      <span class="hl-c"><span class="hl-pips" aria-hidden="true">${c.map(y => `<i data-on="${y.ok}"></i>`).join('')}</span><span class="hl-ct num"><b>${date === T ? '오늘' : x.md(date)} ${n}/${c.length}</b>${n === c.length ? ' · 다 채웠어요' : date === T && left.length ? ` · 남은 것 ${esc(left.join(' · '))}` : ''}</span></span>
    </button>`;
  }

  /* ---------- 상세 시트 ---------- */
  const busy = { on: 0 };
  let view = null;   // 시트에서 보고 있는 코칭 (지난 코칭을 눌렀을 때)
  function heat(date) {
    // 4주 = 오늘이 있는 주까지 4줄 · 월요일 시작. 앞날은 빈칸
    const T = D.today(), end = D.addDays(D.weekStart(date), 6), start = D.addDays(end, -27), days = [...Array(28)].map((_, i) => D.addDays(start, i));
    const rows = days.map(k => { if (k > T) return { k, f: true }; const s = score(k); return { k, r: s.of ? s.n / s.of : 0, n: s.n, of: s.of }; });
    const past = rows.filter(y => !y.f), cnt = f => past.filter(y => checks(y.k).some(c => c.k === f && c.ok)).length;
    const full = past.filter(y => y.n === y.of).length, avg = past.length ? Math.round(past.reduce((a, y) => a + y.r, 0) / past.length * 100) : 0;
    const P = X().plan(X().diet().profile, X().diet().goal);
    const stats = [['운동', cnt('ex')], P ? ['단백질 채운 날', cnt('p')] : ['식단 기록', cnt('log')], P ? ['칼로리 목표 안', cnt('kcal')] : null, ['체중 기록', cnt('w')]].filter(Boolean);
    return `<section class="hl-sec"><header class="hl-sh"><h6>4주 흐름</h6><span class="num">평균 <b>${avg}%</b> · 다 채운 날 <b>${full}</b>일</span></header>
      <div class="hl-heat"><span class="hl-wd">${[1, 2, 3, 4, 5, 6, 0].map(i => `<i>${D.WEEKDAYS[i]}</i>`).join('')}</span><span class="hl-grid">${rows.map(y => `<i title="${X().md(y.k)}${y.f ? '' : ` · ${y.n}/${y.of}`}" data-f="${!!y.f}" data-t="${y.k === T}" style="--r:${y.f ? 0 : y.r.toFixed(2)}"></i>`).join('')}</span></div>
      <ul class="hl-st">${stats.map(([l, v]) => `<li><span>${l}</span><b class="num">${v}<small>/${past.length}일</small></b></li>`).join('')}</ul>
      ${spark(date)}</section>`;
  }
  // 체중 60일 흐름: 작은 선. 점 두 개 이상일 때만
  function spark(date) {
    const lo = D.addDays(date, -59), ws = weights(date).filter(y => y.k >= lo); if (ws.length < 2) return '';
    const t0 = D.parseD(lo).getTime(), span = 59 * 864e5, vs = ws.map(y => y.v), mn = Math.min(...vs), mx = Math.max(...vs), rg = Math.max(0.6, mx - mn);
    const W = 300, H = 44, pts = ws.map(y => [((D.parseD(y.k).getTime() - t0) / span * W).toFixed(1), (H - 4 - (y.v - mn) / rg * (H - 8)).toFixed(1)]);
    const a = ws[0], z = ws[ws.length - 1], d = Math.round((z.v - a.v) * 10) / 10;
    return `<div class="hl-sp"><div class="hl-sh"><h6>체중 60일</h6><span class="num">${X().md(a.k)} ${n1(a.v)} → <b>${n1(z.v)}kg</b> ${d ? `(${d > 0 ? '+' : '−'}${n1(Math.abs(d))})` : ''}</span></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}"/></svg></div>`;
  }
  function coachHTML(c, date) {
    const ai = A.aiCore, aiOn = !!(ai && ai.cfg().on), T = D.today();
    if (busy.on) return `<div class="hl-aiw"><span class="mai-go is-busy" role="status">${ai.SPARK}<span data-hl-since="${busy.on}">지금 상태 보는 중 · ${ai.since(busy.on)}</span><small>보통 30초–1분</small></span></div>`;
    if (!c) {
      const b = body(), ib = b.ib, rule = [];
      if (ib && ib.ai) rule.push(ib.ai.summary.replace(/\*\*/g, '').split(/\n+/)[0]);
      return `<section class="hl-sec"><header class="hl-sh"><h6>지금 내 상태</h6></header>
        ${rule.length ? `<p class="hl-p">${esc(rule[0])}</p>` : `<p class="hl-p">${esc(stateLine(b).t)}</p>`}
        ${aiOn ? `<div class="hl-aiw"><button type="button" class="btn btn--line hl-aigo" data-hl-ai>${ai.SPARK}AI로 지금 상태 보기</button><p>인바디 · 최근 4주 식단 · 운동 · 체중을 읽고 지금 상태, 이렇게 하면 좋은 것, 오늘 할 일을 짚어요. 다음부터는 지난번과 비교해요. 한 번에 수십 원 정도예요.</p></div>` : ''}</section>`;
    }
    const L = coachList(), i = L.indexOf(c), pv = L[i - 1];
    return `<div class="ai-full hl-ai">
      <section class="ai-sec ai-today">${ai.secH('MY STATE', '지금 내 상태')}<div class="ai-p">${ai.paras(c.state)}</div></section>
      ${c.focus && c.focus.length ? `<section class="ai-sec">${ai.secH('HOW TO', '이렇게 하면 좋아요')}<ol class="dt-fix">${c.focus.map(y => `<li><p class="dt-fix-d">${esc(y.t)}</p>${y.do ? `<p class="dt-fix-y"><b>할 일</b>${esc(y.do)}</p>` : ''}${y.why ? `<p class="dt-fix-y"><b>왜</b>${esc(y.why)}</p>` : ''}</li>`).join('')}</ol></section>` : ''}
      ${c.today ? `<section class="ai-sec ai-askq">${ai.secH('TODAY', c.date === T ? '오늘 할 일' : `${X().md(c.date)}의 할 일`)}<p class="ai-q">${esc(c.today)}</p></section>` : ''}
      ${c.progress ? `<section class="ai-sec">${ai.secH('PROGRESS', pv ? `${X().md(pv.date)} 코칭과 비교` : '지난번과 비교')}<div class="ai-p">${ai.paras(c.progress)}</div></section>` : ''}
      <div class="ai-foot num"><p>${esc(ai.PROV[c.provider] ? ai.PROV[c.provider].co : '')} · ${esc(c.model || '')} · ${c.date === T ? '오늘' : X().md(c.date)} ${ai.hm(c.at)}에 만듦</p>${ai.costLine(c)}</div></div>`;
  }
  function sheetHTML(date) {
    const x = X(), T = D.today(), b = body(), c = checks(date), n = c.filter(y => y.ok).length, ai = A.aiCore, aiOn = !!(ai && ai.cfg().on);
    const L = coachList(), cur = view && L.find(y => y.id === view) || coachLast();
    const tile = (l, v, u, d, sub) => `<div><span>${l}</span><b class="num">${v == null ? '–' : v}${v == null ? '' : `<small>${u}</small>`}</b>${d}${sub ? `<small class="hl-ts num">${sub}</small>` : ''}</div>`;
    const ib = b.ib;
    const tiles = `<div class="hl-n hl-n4">${tile('체중', b.w ? n1(b.w.v) : null, 'kg', delta(b.w && b.w.v, b.w0 && b.w0.v, 'w'), b.w ? (b.w0 ? `${x.md(b.w0.k)} 대비` : x.md(b.w.k)) : '')}${tile('체지방률', b.fat != null ? n1(b.fat) : null, '%', delta(b.fat, b.fat0, 'fat'), b.fat0 != null ? '지난 측정 대비' : '')}${tile('골격근량', b.smm != null ? n1(b.smm) : null, 'kg', delta(b.smm, b.smm0, 'smm'), b.smm0 != null ? '지난 측정 대비' : '')}${b.vfl != null ? tile('내장지방', n0(b.vfl), '레벨', '', ib.rg && ib.rg.vfl ? `표준 ${ib.rg.vfl[0]}–${ib.rg.vfl[1]}` : '') : tile('기초대사량', ib && ib.bmr ? n0(ib.bmr) : null, 'kcal', '', '')}</div>`;
    // 판정 (v181): 체형 판정 + 표준을 벗어난 항목을 칩으로
    const F = ib && x.ibFlags ? x.ibFlags(ib) : null;
    const judge = ib && (ib.type || (F && (F.hi.length || F.lo.length))) ? `<div class="hl-jd">${ib.type ? `<span class="hl-jt">${esc(ib.type)}</span>` : ''}${F ? F.hi.slice(0, 6).map(y => `<i class="ibv-s" data-s="hi">${esc(y.l)} ${esc(y.j)}</i>`).join('') + F.lo.slice(0, 3).map(y => `<i class="ibv-s" data-s="lo">${esc(y.l)} ${esc(y.j)}</i>`).join('') : ''}${F && F.hi.length > 6 ? `<small class="num">외 ${F.hi.length - 6}개</small>` : ''}</div>` : '';
    const ibBar = judge + `<div class="hl-ib">${ib ? `<button type="button" class="hl-ibl" data-act="dt-ib-view" data-id="${ib.id}"><span>인바디 <b class="num">${x.md(ib.date)}</b> <small>${esc(x.ago(ib.date))}</small>${ib.ai ? ' · 해석 있음' : ''}</span>측정 보기${ICON.right ? ICON.right.replace('ico24', 'ico24 s16') : '›'}</button>` : `<span class="hl-ibl is-e">인바디 결과를 넣으면 체성분과 변화가 함께 보여요</span>`}<button type="button" class="btn btn--line btn--sm" data-act="dt-ib">새 측정</button></div>${ib ? `<p class="hl-ibn${b.age >= IB_DUE ? ' is-due' : ''}">${b.wAfter != null ? `<b class="num">측정 후 체중 ${b.wAfter > 0 ? '+' : b.wAfter < 0 ? '−' : ''}${n1(Math.abs(b.wAfter))}kg</b> · ` : ''}${b.age >= IB_DUE ? `측정한 지 ${Math.round(b.age / 7)}주가 지났어요. 다시 재면 그동안 식단 · 운동이 몸에 어떻게 남았는지 비교해요.` : `인바디는 두 달에 한 번쯤 재요. 그사이는 날마다 적는 체중으로 흐름을 이어요 · 다음 측정 ${x.md(D.addDays(ib.date, IB_DUE))} 무렵`}</p>` : ''}`;
    const wNow = (st().life.health[date] || {}).weight;
    const chk = `<section class="hl-sec"><header class="hl-sh"><h6>${date === T ? '오늘' : x.md(date)} 체크</h6><span class="num"><b>${n}</b>/${c.length}</span></header>
      <ul class="hl-ck">${c.map(y => `<li data-on="${y.ok}"><i class="hl-box" aria-hidden="true">${y.ok ? '<svg viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.5l4.5-5"/></svg>' : ''}</i><span class="hl-cl">${y.l}</span>${y.k === 'w' ? `<form class="hl-wf" data-hl-w><input class="inp num" name="w" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${wNow || ''}" placeholder="kg" aria-label="체중(kg)"${date > T ? ' disabled' : ''}><button class="btn btn--line btn--sm"${date > T ? ' disabled' : ''}>${wNow ? '고치기' : '저장'}</button></form>` : `<span class="hl-cv num">${esc(y.v)}</span>`}</li>`).join('')}</ul>
      <p class="hl-hint">식단 · 운동 기록에서 저절로 채워져요. 운동은 위 주간 칸의 아령을 눌러 적어요.</p></section>`;
    const again = cur && aiOn && !busy.on ? `<button type="button" class="btn btn--line" data-hl-ai data-again="1">${cur.date === T ? '다시 보기' : '오늘 다시 보기'}</button>` : '';
    const hist = L.length > 1 ? `<section class="hl-sec"><header class="hl-sh"><h6>지난 코칭</h6><span class="num">${L.length}번</span></header><ul class="hl-hs">${L.slice().reverse().slice(0, 8).map(y => `<li><button type="button" data-hl-go="${y.id}" aria-pressed="${cur && y.id === cur.id}"><b class="num">${x.md(y.date)}</b><span>${esc(y.headline || '')}</span></button></li>`).join('')}</ul></section>` : '';
    return `${sheetHead('내 건강', '날마다 식단 · 운동 · 체중으로 체크하고 쌓여요')}
      <div class="hl-sheet"><div class="hl-top">${tiles}${ibBar}</div>${basis()}${chk}${coachHTML(cur, date)}${heat(date)}${hist}
        <p class="dt-note">기록과 결과지 숫자로 만든 참고 의견이에요. 의료 조언이 아니니 질환 · 약 복용 중이라면 전문가와 상의해 주세요.</p></div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">닫기</button>${again}</div>`;
  }
  // 내 기준 (v183): 아래 '내 기준' 섹션을 여기로 합쳤어요. 기초대사량 · 하루 소비량 · 권장 칼로리 + 몸 정보 · 고치기
  function basis() {
    const x = X(), dt = x.diet(), p = dt.profile, P = x.plan(p, dt.goal);
    if (!P) return `<section class="hl-sec"><header class="hl-sh"><h6>내 기준</h6><button type="button" class="btn btn--line btn--sm" data-act="dt-prof">몸 정보 넣기</button></header><p class="hl-hint">키 · 몸무게 · 나이 · 활동량을 넣으면 기초대사량과 하루 권장 칼로리 · 탄단지를 계산해요.</p></section>`;
    const src = P.src === 'inbody' ? '인바디 측정값' : P.src === 'katch' ? '체지방률로 계산' : '키 · 몸무게로 계산';
    return `<section class="hl-sec"><header class="hl-sh"><h6>내 기준</h6><button type="button" class="btn btn--line btn--sm" data-act="dt-prof">고치기</button></header>
      <div class="hl-n hl-bs"><div><span>기초대사량</span><b class="num">${n0(P.bmr)}<small>kcal</small></b><small class="hl-ts">${src}</small></div><div><span>하루 소비량</span><b class="num">${n0(P.tdee)}<small>kcal</small></b><small class="hl-ts">활동 ${esc((x.ACT.find(a => a[0] === +p.act) || x.ACT[0])[1])}</small></div><div><span>권장 칼로리</span><b class="num hl-acc">${n0(P.kcal)}<small>kcal</small></b><small class="hl-ts">${esc((x.GOALS[dt.goal] || x.GOALS.keep).l)} 목표</small></div></div>
      <p class="hl-who num">${p.sex === 'f' ? '여' : '남'} · ${p.age}세 · ${p.h}cm · ${p.w}kg</p></section>`;
  }
  function openHL(date) {
    const sh = document.querySelector('.app-sheet.hl-sh-wrap');
    if (sh) { sh.innerHTML = sheetHTML(date); return; }
    openSheet(sheetHTML(date), el => {
      el.classList.add('hl-sh-wrap');
      el.addEventListener('click', e => {
        const g = e.target.closest('[data-hl-go]'); if (g) { view = g.dataset.hlGo; return openHL(date); }
        const b = e.target.closest('[data-hl-ai]'); if (!b) return;
        if (b.dataset.again) A.confirmBox('지금 상태를 다시 볼까요?', '지금까지의 기록으로 새로 봐요. 지난 코칭은 기록으로 남고, 크레딧이 조금(수십 원) 쓰여요.', '다시 보기', () => runCoach(date)); else runCoach(date);
      });
      el.addEventListener('submit', e => {
        const f = e.target.closest('[data-hl-w]'); if (!f) return; e.preventDefault();
        const v = Math.round(parseFloat(f.w.value) * 10) / 10;
        if (!(v >= 30 && v <= 250)) return toast('체중을 kg으로 적어 주세요');
        commit(s => { s.life.health[date] = Object.assign({}, s.life.health[date] || {}, { weight: v }); if (date === D.today() && s.diet && s.diet.profile) s.diet.profile = Object.assign({}, s.diet.profile, { w: v }); });
        toast(`${date === D.today() ? '오늘' : X().md(date)} 체중 ${n1(v)}kg`);
        openHL(date);
      });
      return el;
    });
  }

  /* ---------- AI 건강 코치 ---------- */
  const SCHEMA = { type: 'object', additionalProperties: false, required: ['headline', 'state', 'focus', 'today', 'progress'], properties: {
    headline: { type: 'string', description: '카드에 보일 지금 상태 한 줄 (25–45자, 평서문, 숫자 하나 이상, 기호 없음)' },
    state: { type: 'string', description: '지금 내 상태 해석 2문단(문단 사이 빈 줄). 체성분(근육 · 지방 · 내장지방 · 수분)과 최근 4주 식단 · 운동 · 체중 흐름을 숫자로 이어서. 가장 중요한 1–2곳만 **굵게**. 소제목 · 목록 기호 · 인사말 없음' },
    focus: { type: 'array', description: '이렇게 하면 좋아요: 앞으로 1–2주 집중할 것 2–3가지. 가장 중요한 것부터', items: { type: 'object', additionalProperties: false, required: ['t', 'do', 'why'], properties: {
      t: { type: 'string', description: '무엇에 집중할지 한 문장 (숫자 목표 포함, 예: 단백질을 하루 130g 가까이 채우기)' },
      do: { type: 'string', description: '구체적으로 하는 법 한 문장 (음식 · 양 · 운동 종류 · 횟수)' },
      why: { type: 'string', description: '왜 그런지 이 사람의 숫자와 몸의 원리로 한두 문장' } } } },
    today: { type: 'string', description: '오늘 할 일 한두 문장. 오늘 체크에서 아직 안 된 것과 남은 끼니에 맞춰' },
    progress: { type: 'string', description: '지난 코칭이 있으면 그때 집중하기로 한 것을 얼마나 했고(체크 기록 숫자) 몸 숫자가 어떻게 바뀌었는지 1문단. 지난 코칭이 없으면 빈 글' } } };
  const SYS = `당신은 한 사람의 건강을 꾸준히 지켜보는 운동 · 영양 코치입니다. 인바디(체성분) 결과, 날마다의 식단 · 운동 · 체중 · 수면 기록, 지난 코칭을 읽고 지금 상태와 할 일을 한국어로 씁니다.
- 기록에 있는 숫자만 근거로 씁니다. 없는 기록을 지어내지 않고, 기록이 적으면 그렇다고 짧게 말합니다.
- 체성분은 근육과 지방을 나눠 봅니다(근육은 충분한데 지방이 많은지, 둘 다 부족한지). 결과지의 표준 범위와 조절량(지방 · 근육)을 기준으로 삼습니다.
- 날마다 체크(칼로리 목표 안 · 단백질 채움 · 운동 · 체중 기록)의 4주 숫자로 습관을 짚고, 가장 효과가 클 한두 가지에 집중하게 합니다.
- 지난 코칭이 있으면 그때 집중하기로 한 것을 실제로 얼마나 했는지, 그사이 몸 숫자가 어떻게 바뀌었는지 이어서 말하고, 잘 된 것은 이어 가고 안 된 것은 더 쉬운 방법으로 바꿉니다. 같은 권장을 반복만 하지 않습니다.
- 감량 속도는 주 0.5kg 안팎, 근육을 지키며 지방을 빼는 방향. 근력 운동 주 3회와 걷기, 한국 식단에서 바로 고를 수 있는 음식과 양으로 권합니다. 주간 운동 목표가 주어지면 운동 권장은 그 목표(유산소 분 · 근력 횟수 · 운동별 횟수)를 기준으로 하고, 이번 주 채운 양과 남은 양을 숫자로 짚습니다.
- 인바디는 보통 두 달에 한 번 잽니다. 체성분 숫자는 그 측정일 기준이라는 점을 감안해, 측정 뒤의 변화는 날마다 체중과 식단 · 운동 기록으로 추정하고 단정하지 않습니다. 측정한 지 6주가 넘었으면 체성분 숫자가 달라졌을 수 있다고 짧게 말하고, 8주가 넘었으면 다시 재 보기를 할 일 하나로 권합니다.
- 진단 · 처방 · 약 · 보충제 용량은 말하지 않습니다. 하루 1,200kcal 아래나 굶기는 권하지 않습니다. 칭찬 · 응원 문구, 상투적인 말은 쓰지 않습니다.`;
  function input(date) {
    const x = X(), dt = x.diet(), p = dt.profile, g = x.GOALS[dt.goal] || x.GOALS.keep, P = x.plan(p, dt.goal), hl = st().life.health, L = [];
    L.push(`# 기준\n오늘: ${date} (${D.WEEKDAYS[D.parseD(date).getDay()]})${date === D.today() ? ` · 지금 ${D.fromMin(D.nowMin())}` : ''}\n${p ? `${p.sex === 'f' ? '여' : '남'} ${p.age}세 · 키 ${p.h}cm · 활동 ${(x.ACT.find(a => a[0] === +p.act) || x.ACT[0])[1]}` : '몸 정보 없음'}\n식단 목표: ${g.l} (${g.d})${P ? ` · 권장 ${P.kcal}kcal · 탄 ${P.c}g · 단 ${P.p}g · 지 ${P.f}g · 기초대사량 ${P.bmr}` : ''}`);
    const ib = x.ibList().filter(y => y.date <= date).slice(-3);
    if (ib.length) { const z = ib[ib.length - 1]; L.push('# 인바디\n' + ib.map((y, i) => '- ' + x.ibLine(y, i === ib.length - 1)).join('\n') + `\n최근 측정은 ${ibAge(z)}일 전 (보통 8주에 한 번 잼)${(() => { const bb = body(); return bb.wAfter != null ? ` · 측정 후 체중 ${bb.wAfter > 0 ? '+' : ''}${bb.wAfter}kg (지금 ${bb.w.v}kg)` : ''; })()}` + (z.ai ? `\n최근 측정 해석: ${z.ai.summary.replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 500)}` : '')); }
    else L.push('# 인바디\n없음');
    const days = [...Array(28)].map((_, i) => D.addDays(date, i - 27));
    L.push('# 최근 4주 (날짜 · 식단 · 운동 · 체중 · 수면 · 체크)\n' + days.map(k => { const s0 = x.sum(x.meals(k)), h = hl[k] || {}, c = checks(k);
      return `- ${k.slice(5)} ${s0.kcal ? `${Math.round(s0.kcal)}kcal 단${Math.round(s0.p)}` : '식단 없음'} · 운동 ${h.ex || +h.exMin > 0 ? (h.exMin ? h.exMin + '분' + (h.exType ? ' ' + h.exType : '') : '함') : '안 함'}${h.weight ? ` · ${h.weight}kg` : ''}${h.sleep ? ` · 수면 ${h.sleep}h` : ''} · 체크 ${c.filter(y => y.ok).map(y => y.l).join('/') || '없음'}`; }).join('\n'));
    const cnt = f => days.filter(k => checks(k).some(c => c.k === f && c.ok)).length;
    L.push(`4주 체크 합계: 운동 ${cnt('ex')}일 · 단백질 채움 ${cnt('p')}일 · 칼로리 목표 안 ${cnt('kcal')}일 · 체중 기록 ${cnt('w')}일`);
    if (x.exLine) L.push(`# 주간 운동 목표 (사용자가 건강상 권장받아 정한 양)\n이번 주: ${x.exLine(date)}\n지난 주: ${x.exLine(D.addDays(date, -7))}`);
    const ws = weights(date).filter(y => y.k >= D.addDays(date, -90));
    if (ws.length > 1) L.push('# 체중 흐름 (90일)\n' + ws.slice(-12).map(y => `${y.k} ${y.v}kg`).join(' · '));
    const pc = coachList().filter(y => y.date < date || (y.date === date)).slice(-2);
    if (pc.length) L.push('# 지난 코칭\n' + pc.map(y => `- ${y.date}: ${y.headline}\n  집중하기로 한 것: ${(y.focus || []).map(f => f.t).join(' / ')}`).join('\n'));
    else L.push('# 지난 코칭\n없음 (처음)');
    return L.join('\n\n');
  }
  async function runCoach(date) {
    const ai = A.aiCore, c = ai.cfg(), key = ai.getKey(c.provider);
    if (!c.on) return ai.askOn();
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return ai.openPrefs(); }
    if (busy.on) return;
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (Math.round(ai.spentMonth() * ai.fxOf()) >= ai.CAP_WON) return toast(`이번 달 AI 상한(₩${ai.CAP_WON.toLocaleString('ko-KR')})에 닿았어요`, null, 5000);
    busy.on = Date.now(); view = null; repaint(date);
    try {
      const opt = { schema: SCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'health_coach' };
      const sys = SYS + '\n\n' + ai.KO_STYLE;
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), sys, input(date), opt) : await ai.callClaude(key, ai.modelOf(c), sys, input(date), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { id: D.uid('hc'), date, at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, goal: X().diet().goal,
        headline: tx(o.headline).replace(/\*\*/g, '').slice(0, 60), state: tx(o.state), today: tx(o.today), progress: tx(o.progress),
        focus: (Array.isArray(o.focus) ? o.focus : []).map(y => y && { t: tx(y.t), do: tx(y.do), why: tx(y.why) }).filter(y => y && y.t).slice(0, 3) };
      if (!res.state) throw new ai.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      if (!res.headline) res.headline = res.state.replace(/\*\*/g, '').split(/[.\n]/)[0].slice(0, 45);
      busy.on = 0;
      commit(s => { const u = ai.logCost(D.getDay(D.today()), r, 'health'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; s.diet = Object.assign({ goal: 'keep', profile: null }, s.diet || {}); s.diet.coach = (s.diet.coach || []).concat([res]).slice(-20); });
      repaint(date);
    } catch (e) {
      busy.on = 0; repaint(date);
      toast(e instanceof ai.AiErr ? e.message : '만들지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof ai.AiErr)) console.warn('건강 코치', e);
    }
  }
  setInterval(() => { document.querySelectorAll('[data-hl-since]').forEach(el => { el.textContent = '지금 상태 보는 중 · ' + A.aiCore.since(+el.dataset.hlSince); }); }, 1000);
  const repaint = date => { if (document.querySelector('.app-sheet.hl-sh-wrap')) openHL(date); };

  Object.assign(acts, { 'hl-open': () => { view = null; openHL(ui.date); } });
  A.health = { card, checks, coachLast };
})();
