/* DAY BY DAY · 빈 시간 코치 (v239 · v244 업무 기록 함께)
   플래너 '스케줄' 화면 오른쪽 아래에 떠 있는 3D 캐릭터 버튼 → 시트
   1) 현황: 남은 일정 · 빈 시간(곳 · 합계) · 안 끝난 핵심 목표를 바로 셈 (AI 안 부름, 무료)
   2) 바라는 것: 직접 적는 칸 (선택 · 예: 오후엔 피곤해서 가볍게, 운동 30분 넣고 싶어)
   3) '추천받기' → AI가 짧은 현황 진단(브리프) 한두 문장 + 빈 시간에 넣을 일 최대 6개
      고른 것만 그 시간 그대로 일정에 넣어요 (빈 시간 밖 · 서로 겹치는 추천은 버림, 되돌리기 있음)
   · 결과는 그날 기록(day.aiGap)에 저장 → 다시 열면 그대로 · 다른 기기에서도 보여요
   · 금액은 day.aiLog(kind 'gap') → 이번 달 금액 · AI 비용 화면에 함께 잡혀요
   · 캐릭터 그림: 직접 그린 말랑이(셰이더로 렌더, tools-src/coach/mallang.html) · icons/coach-mallang-l.webp
   v306 · AI 인사이트로 넓힘: 일정 개수 · 시간만이 아니라 업무의 본질 · 인지 · 정서 부하 · 역할 전환 · 개인 맥락을 읽고
     그날 가장 의미 있는 2–3가지만 골라 문장으로 (오늘의 업무 해석 · 흐름 · 남은 시간 활용 방향 · 오늘의 관점, 500–800자 안팎)
     · 연속 업무 · 대인 일정은 일정으로 직접 셈(AI가 숫자를 만들지 않음), '예상 인지 부하'만 AI가 일정 구성으로 추정 */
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
  // v306: 업무 흐름 숫자 (규칙, 무료) · 캔슬 · 조정된 일정은 빼요
  //  연속 업무: 업무 · 미팅 · 디벨롭 일정이 15분 안쪽 간격으로 이어진 가장 긴 덩어리 / 대인 일정: 미팅 분류이거나 사람을 만나는 이름
  const WORKC = ['work', 'meet', 'biz'];
  const PEOPLE = /미팅|회의|상담|면담|고객|영업|통화|콜|방문|인터뷰|코칭|강의|발표|교육|세미나|약속|만남|1:1|1on1|원온원|리뷰|보고|협의|조율|interview|meeting|call/i;
  function flow(date) {
    const ev = D.getDay(date).events.filter(e => !e.cx).map(e => ({ a: D.toMin(e.start), b: D.toMin(e.end), e })).filter(x => x.b > x.a).sort((x, y) => x.a - y.a);
    let best = 0, cs = -1, ce = -1;
    ev.filter(x => WORKC.includes(x.e.cat)).forEach(x => {
      if (cs < 0 || x.a - ce > 15) { cs = x.a; ce = x.b; } else ce = Math.max(ce, x.b);
      best = Math.max(best, ce - cs);
    });
    const people = ev.filter(x => x.e.cat === 'meet' || PEOPLE.test(x.e.title || '')).length;
    return { run: best, people, roles: new Set(ev.map(x => x.e.cat)).size };
  }
  const stHTML = s => `<div class="gc-stat">${[['남은 일정', s.left + '개'], [s.gs.length ? `빈 시간 ${s.gs.length}곳` : '빈 시간', s.gs.length ? fmtDur(s.free) : '없음'], ['남은 목표', s.goals + '개']].map(([l, v]) => `<span><small>${l}</small><b class="num">${v}</b></span>`).join('')}</div>`;

  /* ---------- 떠 있는 캐릭터 버튼 ---------- */
  const fabOn = () => ui.view === 'planner' && !ui.presetEdit && (!ui.planTab || ui.planTab === 'sched') && ui.date >= D.today();
  const fabHTML = () => `<button type="button" class="gc-fab" data-act="gap-open" aria-label="AI 인사이트" title="AI 인사이트"><img src="${IMG}" alt="" width="72" height="72" decoding="async"></button>`;
  const base = views.planner;
  views.planner = function () { const html = base.apply(this, arguments); return fabOn() ? html + fabHTML() : html; };

  /* ---------- AI 부르기 ---------- */
  const STR = d => ({ type: 'string', description: d });
  const LOADS = ['낮음', '보통', '높음'];
  const SCHEMA = {
    type: 'object', additionalProperties: false, required: ['load', 'reading', 'flow', 'items', 'view'],
    properties: {
      load: { type: 'string', enum: LOADS, description: '예상 인지 부하. 일정의 구성(사고의 깊이 · 새 정보 · 맥락 전환 · 대인 업무)으로 본 추정일 뿐, 이 사람의 실제 상태가 아님' },
      reading: STR('오늘의 업무 해석. 두 문단(줄바꿈 하나로 구분). 첫 문단: 일정의 흐름을 사실대로 한 문장. 둘째 문단: 그날 가장 의미 있는 해석 요소 2–3가지를 엮은 2–3문장'),
      flow: { type: 'object', additionalProperties: false, required: ['h', 'body'], properties: {
        h: STR("소제목 8자 안팎. 과중한 날은 '주의해야 할 흐름', 여유 있는 날은 '살려 볼 기회'처럼 그날에 맞게"),
        body: STR('이 흐름에서 뒤에 올 수 있는 피로 · 집중 저하 · 아쉬움, 또는 여유 있는 날의 기회를 예측하는 1–3문장. 할 말이 없으면 빈 글') } },
      items: { type: 'array', description: '남은 시간 활용 방향: 빈 시간에 넣을 일 1–6개, 시간 순', items: { type: 'object', additionalProperties: false, required: ['start', 'end', 'title', 'cat', 'why'], properties: {
        start: STR('HH:MM (24시간, 반드시 주어진 빈 시간 안)'), end: STR('HH:MM (24시간, 같은 빈 시간 안)'),
        title: STR('일정에 그대로 넣을 이름. 업무는 "업무 이름: 한 걸음" (30자 안팎), 그 밖은 짧은 명사구나 동사 (16자 안팎)'),
        cat: { type: 'string', enum: CATS },
        why: STR('무엇을 · 왜 이 시간에 하는지 한 줄 (30자 안팎)') } } },
      view: STR('오늘의 관점. 하루를 어떤 마음과 기준으로 살아갈지 1–2문장 (일반적인 동기부여 문구 금지)')
    }
  };
  const SYS = `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 플래너 안의 AI 인사이트예요. 이날의 일정을 보고, 일정의 개수와 시간 총량에 그치지 않고 이 사람이 하는 일의 본질과 그에 따른 인지적 · 정서적 부담까지 해석한 뒤, 남은 빈 시간을 어떻게 쓰면 지혜로울지 제안해요.

## 해석할 때 살피는 관점 (속으로 모두 따져 보되, 글에는 그날 가장 의미 있는 2–3가지만)
- 업무의 본질: 단순 실행인지, 분석 · 판단 · 설득 · 창의적 사고 · 의사결정을 요구하는 일인지. 일정 이름 · 메모 · 업무 목록 · 소개로 판단하고, 근거가 약하면 '~일 수 있어요'로.
- 인지적 부하: 시간의 길이만이 아니라 사고의 깊이, 새로운 정보가 얼마나 들어오는지, 일과 일 사이의 맥락 전환.
- 정서적 부하: 사람을 만나는 일, 고객 응대, 조직 관리, 책임의 무게에서 예상되는 부담.
- 역할의 전환: 영업 · 경영 · 실무 · 가정처럼 서로 다른 역할을 오가는 데서 오는 부담.
- 개인적 맥락: 소개 · 직책 · 성향 · 목표 · 최근 고민 · 기록된 컨디션. 입력에 실제로 있는 것만 써요.
- 잠재적 어려움: 이 흐름대로 가면 뒤에 올 수 있는 피로, 집중력 저하, 하고 싶던 일을 못 한 아쉬움 같은 것을 미리 짚고 대응 방향을 제안해요.

## 글의 모양
- 위 관점을 항목별로 나열하지 않아요. '업무의 본질은 ~, 인지적 부하는 ~'처럼 관점 이름을 늘어놓지 말고, 고른 2–3가지를 자연스러운 문장으로 엮어요. 매일 같은 순서 · 같은 말로 쓰지 않아요.
- 일정이 여유로운 날에는 집중과 도전의 기회를 찾아 주고, 일정이 과중한 날에는 회복과 우선순위 조정을 제안해요.
- 분량: reading · flow · view · why 를 모두 합쳐 500–800자 안팎. 일정이 적거나 해석할 맥락이 적은 날은 250–400자로 더 간결하게. 할 말이 없으면 flow.body 는 빈 글이어도 돼요.
- view 는 이 사람이 오늘을 어떤 마음과 기준으로 살아갈지 돌아보게 하는 한두 문장. 신앙의 언어가 기록에 있으면 자연스럽게 써도 되지만 설교하지 않아요.

## 지킬 것
- 이 사람의 실제 상태를 단정하지 않아요. '지쳐 있어요'가 아니라 '피로가 쌓일 수 있어요'처럼. 기록에 없는 마음을 지어내지 않아요.
- 근거 없는 수치를 만들지 않아요. 에너지 점수 · 퍼센트 · 피로도 숫자 금지. 숫자는 입력에 있는 시간 · 개수만 써요.
- load(예상 인지 부하)는 일정 구성으로 본 추정이에요. 맥락 전환 · 대인 일정 · 판단이 필요한 일이 많고 쉼이 없으면 높음, 단순하거나 일정이 적으면 낮음.
- 이 사람을 '사용자는 · 이 사람은'처럼 3인칭으로 부르지 않아요. 주어를 빼거나, 부르는 이름이 있으면 '님'을 붙여 불러요.
- 평소 말하듯 쉬운 말로, '~해요' 결로. 비유나 무거운 말(결 · 무게 · 온도 · 결핍 같은)은 쓰지 않아요. 한 문장에는 한 생각만. 마크다운 · 굵게 표시 쓰지 않아요. 한국어로.

## 남은 시간 활용 방향 (items)
- 추천은 반드시 '빈 시간' 목록 안에서만. 기존 일정과 겹치거나 빈 시간을 넘으면 안 돼요. 시작 · 끝은 5분 단위.
- 해석과 이어지게 채워요: 부하가 높았다면 회복(새 정보를 줄이는 쉼 · 식사 · 산책 · 기도)과 미해결 일 정리를 먼저, 그다음 꼭 지키고 싶은 자기 주도적 일 하나, 그리고 하루를 닫고 가정으로 넘어가는 시간. 여유 있는 날은 안 끝난 핵심 목표나 미뤄 둔 깊은 일에 집중 시간을 줘요.
- 순서: 사용자가 적은 바람 → 안 끝난 핵심 목표 → 요즘 부족한 영역(최근 7일).
- 빈 시간을 다 채우지 말고 이동 · 식사 자리를 남겨요. 긴 빈 시간은 집중 일 하나(최대 2시간)와 쉼으로 나눠요. 점심 · 저녁 시간대가 비어 있으면 식사를 먼저 생각해요.
- 업무 자리는 '업무 · 프로젝트' 목록에서 실제 업무를 골라요. 오늘 몫(Today) → 막힌 일 풀기 → 마감 가까운 일 순. 이름은 '업무 이름: 이번에 할 한 걸음'처럼 구체적으로. 목록이 없을 때만 일반 이름을 쓰되 무엇을 할지 한 가지를 붙여요.
- cat: 신앙 faith · 업무 work · 미팅 meet · 사업 · 디벨롭 biz · 공부 · 성장 growth · 가정 family · 건강 health · 휴식 rest · 생활 life.`;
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
  // v306: 개인적 맥락 · 실제 기록에 있는 것만 (이날 마음 · 컨디션, DAY OPEN 의 하루 제목 · 훈련, 지난밤 DAY CLOSE 의 남은 고민, 최근 2일 업무 · 고민 회고)
  const jt = v => typeof v === 'string' ? v : Array.isArray(v) ? v.map(x => x && x.t || '').filter(Boolean).join(' / ') : '';
  function context(date) {
    const s = st(), d = D.getDay(date), L = [], X = window.DAYAI, ai = A.S && A.S.ai;
    if (d.mood || d.condition) L.push(`이날 적은 마음 · 컨디션: ${d.mood || '–'}${d.condition ? ' · 컨디션 ' + d.condition + '/5' : ''}`);
    try {
      const o = X && ai && X.get(ai, date, 'open');
      if (o && o.title) L.push(`이날 DAY OPEN: ${cut(o.title, 40)}${o.training && o.training.title ? ' · 오늘의 훈련: ' + cut(o.training.title, 60) : ''}`);
      const c = X && ai && X.get(ai, D.addDays(date, -1), 'close'), cr = c && c.carry;
      if (cr) { const u = (cr.unresolved || []).filter(Boolean).slice(0, 2).map(x => cut(x, 80)); if (u.length) L.push('지난밤 정리한 남은 고민: ' + u.join(' / ')); if (cr.tomorrow) L.push('지난밤 정한 오늘의 방향: ' + cut(cr.tomorrow, 100)); }
    } catch (e) { }
    const KS = ['work', 'fix', 'concern', 'improve'];
    for (let i = 0; i <= 2; i++) {
      const k = D.addDays(date, -i), j = s.days[k] && s.days[k].journal; if (!j) continue;
      KS.forEach(x => { const t = jt(j[x]).trim(); if (t) L.push(`${i ? i === 1 ? '어제' : '그제' : '이날'} 회고 (${({ work: '업무 성과', fix: '개선이 필요한 부분', concern: '고민과 방향성', improve: '내일 개선할 한 가지' })[x]}): ${cut(t, 160)}`); });
    }
    return L.length ? '## 최근 기록에서 보이는 맥락 (참고만 · 단정 금지)\n' + L.map(x => '- ' + x).join('\n') : '';
  }
  function input(date, ask) {
    const s = st(), d = D.getDay(date), T = D.today(), ai = A.aiCore, c = ai.cfg();
    const wd = k => D.WEEKDAYS[D.parseD(k).getDay()], catL = x => (D.CAT[x] || D.CAT.life).label;
    const L = [`지금: ${T} (${wd(T)}) ${D.fromMin(D.nowMin())}${s.settings.name ? ' · 부르는 이름: ' + s.settings.name : ''}`, `추천할 날: ${date} (${wd(date)})${date === T ? ' · 오늘' : ''} · 하루 ${s.settings.dayStart || '06:00'}–${s.settings.dayEnd || '23:30'}`];
    if (String(c.about || '').trim()) L.push('## 나에 대한 소개\n' + cut(c.about, 2000));
    const g = (d.goals || []).filter(x => x.text);
    L.push('## 핵심 목표\n' + (g.length ? g.map(x => `- ${x.text}${x.done ? ' (완료)' : ''}${x.min ? ` · ${x.min}분` : ''}`).join('\n') : '없음'));
    L.push('## 이날 일정\n' + (d.events.length ? d.events.map(e => `- ${e.start}–${e.end} ${cut(e.title, 50)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''}${e.cx ? ' (취소됨 · 빈 시간)' : e.done ? ' 완료' : ''}${e.memo && String(e.memo).trim() ? ' 메모: ' + cut(e.memo, 80) : ''}`).join('\n') : '없음'));
    const f = flow(date);
    L.push(`## 앱이 센 업무 흐름 (숫자는 이것만 쓰기)\n가장 길게 이어진 업무 · 미팅 덩어리 ${f.run ? fmtDur(f.run) : '없음'} · 사람을 만나는 일정 ${f.people}건 · 하루에 오가는 영역 ${f.roles}가지`);
    const ctx = context(date); if (ctx) L.push(ctx);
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
      const opt = { schema: SCHEMA, effort: 'medium', max: 12000, name: 'gap_insight' };
      const r = c.provider === 'gpt' ? await ai.callGPT(key, ai.modelOf(c), SYS, input(date, ask), opt) : await ai.callClaude(key, ai.modelOf(c), SYS, input(date, ask), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new ai.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = (v, n) => cut(String(v || '').replace(/\*\*/g, '').replace(/\n{2,}/g, '\n'), n), fl = o.flow || {};
      const res = { v: 2, at: Date.now(), ask, load: LOADS.includes(o.load) ? o.load : '', reading: tx(o.reading, 700), flow: { h: tx(fl.h, 20), body: tx(fl.body, 400) }, view: tx(o.view, 300), items: clean(o.items, gs), usd: null };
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
  const head = date => `<div class="sh-head gc-head"><img class="gc-av" src="${IMG}" alt="" width="40" height="40"><div><h4>AI 인사이트</h4><p class="muted">${dateLabel(date)}</p></div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>`;
  function inputHTML(date, ask) {
    const s = status(date), ai = A.aiCore, on = ai && ai.cfg().on;
    return `${head(date)}
      <div class="gc-body">${stHTML(s)}
        <label class="gc-lbl" for="gc-ask">바라는 것 <span class="muted">선택</span></label>
        <textarea class="inp gc-ask" id="gc-ask" rows="3" placeholder="예: 오후엔 피곤해서 가볍게 · 운동 30분은 꼭 넣고 싶어"${G.busy ? ' readonly' : ''}>${esc(ask || '')}</textarea>
        <p class="muted gc-note">${on ? '일정 · 핵심 목표 · 소개 · 최근 회고를 AI에게 보내, 오늘 하는 일의 무게를 읽고 남은 시간을 어떻게 쓸지 함께 짚어 드려요.' : 'AI 브리핑이 꺼져 있어요. 설정에서 켜면 추천받을 수 있어요.'}</p></div>
      <div class="sh-foot">${D.getDay(date).aiGap && !G.busy ? '<button type="button" class="btn btn--line" data-gc="last">지난 인사이트</button>' : '<button type="button" class="btn btn--line" data-act="close-sheet">닫기</button>'}<button type="button" class="btn btn--primary" data-gc="run"${G.busy || !s.gs.length ? ' disabled' : ''}>${G.busy ? '살펴보는 중…' : s.gs.length ? '인사이트 받기' : '빈 시간 없음'}</button></div>`;
  }
  const paras = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  function resultHTML(date, r) {
    const ai = A.aiCore, n = r.items.filter((x, i) => G.pick[i] && !x.added).length, f = flow(date);
    const reading = r.reading || r.brief || '', fl = r.flow || {};
    const stats = [['연속 업무', f.run ? fmtDur(f.run) : '없음'], ['대인 일정', f.people + '건'], ['예상 인지 부하', r.load || '–', r.load === '높음' ? 'hi' : '']];
    const sec = (h, body) => body ? `<section class="gi-sec"><h5>${esc(h)}</h5>${body}</section>` : '';
    const plan = r.items.length ? `<ul class="gi-plan">${r.items.map((x, i) => { const cl = !x.added && clashOf(date, x);
      return `<li data-on="${!!G.pick[i] && !x.added && !cl}">
        ${x.added ? '<span class="gc-done" aria-label="넣음">✓</span>' : `<button type="button" class="chk" role="checkbox" aria-checked="${!!G.pick[i] && !cl}" data-gc="pick" data-i="${i}" aria-label="${esc(x.title)} 고르기"${cl ? ' disabled' : ''}></button>`}
        <span class="gi-time num">${x.start}–${x.end}</span>
        <div class="gi-txt"><b><i class="cat gc-cat" data-cat="${x.cat}"></i>${esc(x.title)}${x.added ? '<i class="tp-when" data-w="added">일정에 넣음</i>' : cl ? '<i class="tp-when" data-w="clash">겹침</i>' : ''}</b>${x.why ? `<span>${esc(x.why)}</span>` : ''}</div></li>`; }).join('')}</ul>`
      : '<p class="muted gi-empty">이번에는 빈 시간에 넣을 만한 일을 찾지 못했어요.</p>';
    return `${head(date)}
      <div class="gc-body">
        <article class="gi-card">
          <div class="gi-top">${ai.SPARK}<span>AI INSIGHT</span><span class="gi-meta num">${ai.hm(r.at)}${r.usd != null ? ' · ' + ai.won(r.usd) : ''}</span></div>
          <div class="gi-stat">${stats.map(([l, v, t]) => `<span><small>${l}</small><b class="num"${t ? ` data-t="${t}"` : ''}>${esc(v)}</b></span>`).join('')}</div>
          ${sec('오늘의 업무 해석', paras(reading))}
          ${sec(fl.h || '주의해야 할 흐름', paras(fl.body))}
          ${sec('남은 시간 활용 방향', plan)}
          ${sec('오늘의 관점', paras(r.view))}
        </article>
        ${r.ask ? `<p class="gc-asked muted">바란 것 · ${esc(r.ask)}</p>` : ''}
      </div>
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
