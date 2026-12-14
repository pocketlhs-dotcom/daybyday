/* DAY BY DAY · AI 브리핑 (1단계)
   오늘 화면 맨 위 작은 카드: 한두 줄 요약 → 누르면 시트로 전체(돌아보기 · 흐름 · 놓치고 있는 것 · 제안).
   · 설정에서 켜고, 이 기기에 키를 넣기 전에는 아무것도 보내지 않아요.
   · 키는 이 기기(localStorage)에만. 상태(state)에 넣지 않으니 클라우드 동기화 · JSON 백업에 들어가지 않아요.
   · 만든 브리핑은 그날 기록(day.brief)에 저장 → 다른 기기에서도 보이고, 같은 날 또 부르지 않아요.
   · 자동: 그날 앱을 처음 열 때(04:00 이후) 한 번. 동기화가 끝난 뒤에 확인해서 두 기기가 같이 부르지 않게.
   · 회사: Claude(Anthropic Messages API) 또는 ChatGPT(OpenAI Responses API). 같은 질문 · 같은 답 모양(JSON 스키마)을 씁니다.
   설정 값: settings.ai = { on, provider:'claude'|'gpt', model, auto, about(나에 대한 소개), ws(워크스페이스 ID · 필요한 키만) } */
(function () {
  const { D, S, st, ui, acts, esc, $, $$, dateLabel, ICON, commit, quiet, render, go, openSheet, closeSheet, sheetHead, confirmBox, toast, snapshot, restore, fmtDur } = A;

  const PROV = {
    claude: { label: 'Claude', co: 'Anthropic', def: 'claude-opus-5-5', ph: 'sk-ant-…', console: 'https://platform.claude.com/' },
    gpt: { label: 'ChatGPT', co: 'OpenAI', def: 'gpt-6.2-astra', ph: 'sk-…', console: 'https://platform.openai.com/api-keys' }
  };
  const SPARK = '<svg class="ai-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4z"/></svg>';
  const AI = A.AI = { busy: false, err: '', tried: {}, boot: Date.now(), night: false, nightErr: '', nightTried: {} };

  /* ---------- 설정 · 키 ---------- */
  const cfg = () => Object.assign({ on: false, provider: 'claude', model: '', auto: true, about: '', ws: '', bal: '', balAt: 0, fx: '', since: '2026-12-06' }, st().settings.ai || {});
  // 스위치를 누르면 화면을 다시 그려요. 그때 적고 있던 모델 · 소개 · 워크스페이스 칸이 지워지지 않게 함께 저장
  const formVals = () => { const f = document.querySelector('[data-form=ai]'); return f ? { model: f.model.value.trim(), about: f.about.value, ws: f.ws ? f.ws.value.trim() : cfg().ws, bal: f.bal ? numIn(f.bal.value) : cfg().bal, fx: f.fx ? numIn(f.fx.value) : cfg().fx, since: f.since && /^\d{4}-\d{2}-\d{2}$/.test(f.since.value) ? f.since.value : cfg().since } : {}; };
  // 잔액을 새로 적으면 그 시각(balAt)부터 쓴 금액을 빼서 '남은 금액'을 셈
  const setCfg = (o, opt) => commit(s => { const old = cfg(), n = Object.assign(cfg(), formVals(), o); if (String(n.bal) !== String(old.bal)) n.balAt = n.bal === '' ? 0 : Date.now(); s.settings.ai = n; }, opt);
  const numIn = v => { const t = String(v == null ? '' : v).replace(/[^0-9.]/g, ''); return t === '' || isNaN(+t) ? '' : +t; };
  const modelOf = c => (c.model || '').trim() || PROV[c.provider].def;
  const LS = p => 'dbd-ai-key-' + p;
  // 붙여 넣은 키 다듬기: 앞뒤 공백 · 줄바꿈 · 보이지 않는 글자(zero-width) · 따옴표 · 'Bearer ' / 'x-api-key:' 같은 이름표를 빼요
  const cleanKey = v => String(v || '').replace(/[\u200B-\u200D\u2060\uFEFF\u00A0"'`\u201C\u201D\u2018\u2019]/g, '').replace(/^\s*(authorization:\s*)?(bearer\s+|x-api-key:\s*)/i, '').replace(/\s+/g, '');
  const getKey = p => { try { return cleanKey(localStorage.getItem(LS(p))); } catch (e) { return ''; } };
  const setKey = (p, v) => { try { v ? localStorage.setItem(LS(p), v) : localStorage.removeItem(LS(p)); } catch (e) { } };
  const ready = () => { const c = cfg(); return c.on && !!getKey(c.provider); };

  /* ---------- 비용 (추정) ----------
     앱은 콘솔 잔액을 읽을 수 없어요. 그래서 부를 때마다 받은 토큰 수 × 공식 단가(달러 / 100만 토큰)로 금액을 계산해
     그날 기록(day.aiLog)에 쌓고(동기화돼서 폰 · PC 합계가 같음), 설정에 적은 콘솔 잔액에서 그 뒤로 쓴 만큼 빼서 보여 줘요.
     단가: platform.claude.com/docs/en/about-claude/pricing (2026-12 확인). 생각(thinking) 토큰도 쓴 양(output)에 들어가 같은 값으로 계산.
     ChatGPT 는 단가표를 넣지 않아서 금액 없이 토큰만 보여요. */
  // 단가표 · 계산은 서버와 같은 파일(js/dayai.js)의 것 하나만 써요 (v143: 두 벌이던 것을 합침 · 캐시 입력까지 셈)
  const usdOf = (model, u) => window.DAYAI.usdOf(model, u);
  const FX_DEF = 1320;   // 원/달러 기본값 (2026-12 초 시세 근처). 설정에서 바꿀 수 있어요
  const fxOf = () => +cfg().fx || FX_DEF;
  const won = usd => '₩' + Math.round(usd * fxOf()).toLocaleString('ko-KR');
  const dol = usd => usd > 0 && usd < 0.01 ? '<$0.01' : '$' + (Math.round(usd * 100) / 100).toFixed(2);
  const money = usd => `${won(usd)} <span class="ai-usd">(${dol(usd)})</span>`;
  // 한 번 부른 값을 그날 기록에 남김 (commit 안에서). v82 전에는 하루 40번까지만 남겼어요 → 100번
  const LOG_MAX = 100;
  function logCost(d, r, kind) { const usd = usdOf(r.model, r.usage); d.aiLog = (d.aiLog || []).concat([{ at: Date.now(), kind, model: r.model, in: r.usage.in, out: r.usage.out, ...(r.usage.cw ? { cw: r.usage.cw } : {}), ...(r.usage.cr ? { cr: r.usage.cr } : {}), usd: usd == null ? null : Math.round(usd * 1e6) / 1e6 }]).slice(-LOG_MAX); return usd; }
  function spentSince(at) { let t = 0; Object.values(st().days).forEach(d => (d && d.aiLog || []).forEach(x => { if (x.at > at && x.usd) t += x.usd; })); return t; }
  const monthKey = () => D.today().slice(0, 7);
  function spentMonth() { let t = 0; Object.keys(st().days).forEach(k => { if (k.startsWith(monthKey())) (st().days[k].aiLog || []).forEach(x => { if (x.usd) t += x.usd; }); }); if (window.NEWS && A.S.ai) t += NEWS.spent(A.S.ai[NEWS.DOC], monthKey()); return t; }   // v134: 인사이트 기사 고르기 포함
  // 누적: 사용 시작일(설정 · 기본 첫 결제일 12월 6일)부터 쓴 금액. v47 전 브리핑은 aiLog 가 없어 브리핑의 토큰으로 계산
  function spentTotal(from) {
    let t = 0; Object.keys(st().days).forEach(k => { if (k < from) return; const d = st().days[k], log = d.aiLog || []; log.forEach(x => { if (x.usd) t += x.usd; }); if (d.brief && !log.some(x => x.kind === 'brief')) t += usdOf(d.brief.model, d.brief.usage) || 0; });
    return t;
  }
  const dayNo = from => Math.max(1, Math.round((D.parseD(D.today()) - D.parseD(from)) / 864e5) + 1);
  const leftUsd = () => { const c = cfg(); return c.bal === '' || c.bal == null ? null : +c.bal - spentSince(c.balAt || 0); };

  /* ---------- 보낼 내용 만들기 (앱 기록 → 읽기 쉬운 글) ---------- */
  const cut = (v, n) => { const t = String(v == null ? '' : v).replace(/\s+\n/g, '\n').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
  const wd = k => D.WEEKDAYS[D.parseD(k).getDay()];
  const catL = c => (D.CAT[c] || D.CAT.life).label;
  const JQ_LABEL = { grateful: '하나님께 감사한 것', attitude: '나의 마음과 태도', valuable: '가장 가치 있게 쓴 시간', learned: '새롭게 깨달은 것', improve: '내일 개선할 한 가지', work: '업무 성과', fix: '개선이 필요한 부분', concern: '고민과 방향성', spouseThx: '배우자에게 고마운 것', spouse: '배우자와의 관계 · 대화' };
  const DQ = ['오늘 읽은 말씀', '하나님은 어떤 분으로 드러나는가', '중심 메시지', '삶에 적용할 부분', '드리고 싶은 기도'];
  // 회고 칸 값 → 글. 오늘의 기록(log-<탭>)은 [{ t, at }] 목록이라 '오후 1:36 글' 줄로 이어 붙여요 (v59)
  const jAt = ts => { const d = new Date(ts); if (isNaN(d)) return ''; const h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + D.pad(d.getMinutes()); };
  const jStr = v => typeof v === 'string' ? v : Array.isArray(v) ? v.filter(x => x && String(x.t || '').trim()).map(x => (x.at ? `[${jAt(x.at)}] ` : '') + String(x.t).trim()).join('\n') : '';
  function jLabel(k, d) {
    const a = d && Array.isArray(d.aiQs) && d.aiQs.find(x => x.k === k); if (a) return a.q + ' (AI 질문)';
    const fr = { faith: '신앙', insight: '인사이트', spouse: '배우자' }, fm = /^(?:free|log)-(\w+)$/.exec(k);
    if (fm && fr[fm[1]]) return `오늘의 기록 · ${fr[fm[1]]} (질문 없이 생각날 때마다 적은 글)`;
    const qs = [].concat(st().settings.journalQs || [], st().settings.journalQsGone || []);
    const q = qs.find(x => x && x.k === k); return q ? q.q : JQ_LABEL[k] || k;
  }
  function devoLines(d) {
    const tpl = Array.isArray(d.items) && d.items.length ? d.items : Array.isArray(st().faith.devoTpl) && st().faith.devoTpl.length ? st().faith.devoTpl : null;
    const out = [];
    if (tpl) tpl.forEach(x => { if (String(d[x.k] || '').trim()) out.push(`- ${x.l}: ${cut(d[x.k], 700)}`); });
    else ['d1', 'd2', 'd3', 'd4'].forEach(k => { if (String(d[k] || '').trim()) out.push(`- ${cut(d[k], 700)}`); });
    DQ.forEach((l, i) => { const v = d['q' + (i + 1)]; if (String(v || '').trim()) out.push(`- ${l}: ${cut(v, 700)}`); });
    return out;
  }
  function dayText(k, title) {
    const s = st(), d = s.days[k];
    const L = [`## ${title} · ${k} (${wd(k)})`];
    if (!d) { L.push('기록 없음'); return L.join('\n'); }
    const stt = D.dayStats(d);
    L.push(`실행률 ${stt.rate == null ? '–' : stt.rate + '%'} · 완료 ${stt.doneCount}/${stt.count} · 집중 ${stt.focus}분${d.mood ? ' · 마음 ' + d.mood : ''}${d.condition ? ' · 컨디션 ' + d.condition + '/5' : ''}${d.closedAt ? ' · 하루 마무리 함' : ''}`);
    const g = d.goals.filter(x => x.text);
    if (g.length) L.push('핵심 목표: ' + g.map(x => `${x.text}${x.done ? '(완료)' : '(미완)'}`).join(' / '));
    if (d.events.length) { L.push('일정:'); d.events.forEach(e => L.push(`- ${e.start}–${e.end} ${cut(e.title, 60)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''} ${e.cx ? (e.cxk === 'adj' ? '조정됨' : '캔슬됨') : e.done ? '완료' : '안 함'}${e.done && e.act != null ? ` (실제 ${e.act}분)` : ''}${e.src && e.src.t === 'carry' ? ' (전날에서 넘어옴)' : ''}${e.memo ? ' 메모: ' + cut(e.memo, 120) : ''}`)); }
    const hs = s.habits.filter(h => h.active);
    if (hs.length) L.push(`습관: 한 것 ${hs.filter(h => d.habits[h.id]).map(h => h.name).join(', ') || '없음'} / 안 한 것 ${hs.filter(h => !d.habits[h.id]).map(h => h.name).join(', ') || '없음'}`);
    if (d.notes.length) { L.push('메모:'); d.notes.forEach(n => L.push(`- ${n.at} ${n.type === 'idea' ? '[아이디어] ' : n.type === 'insight' ? '[통찰] ' : ''}${cut(n.text, 300)}`)); }
    const j = d.journal || {}, jk = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && jStr(j[x]).trim());
    if (jk.length) { L.push('회고:'); jk.forEach(x => { if (x !== 'via') L.push(`- ${jLabel(x, d)}: ${cut(jStr(j[x]), 700)}`); }); }
    s.faith.devotions.filter(v => v.date === k).forEach(v => { const dl = devoLines(v); if (dl.length || v.passage) { L.push(`묵상${v.passage ? ' (' + cut(v.passage, 60) + ')' : ''}:`); L.push(...dl); } });
    (s.talks || []).filter(t => t.date === k && String(t.text || '').trim()).slice(0, 3).forEach(t => L.push(`중요한 대화 "${cut(t.title || t.at, 40)}" ${t.at || ''}: ${cut(t.text, 600)}`));
    const read = []; for (const b in s.faith.read) for (const ch in s.faith.read[b]) if (s.faith.read[b][ch] === k) read.push(b + ' ' + ch);
    if (read.length) L.push(`통독: ${read.length}장`);
    const h = s.life.health[k]; if (h && (h.sleep || h.exMin)) L.push(`건강: ${h.sleep ? '수면 ' + h.sleep + '시간 ' : ''}${h.exMin ? '운동 ' + h.exMin + '분 ' + (h.exType || '') : ''}`);
    return L.join('\n');
  }
  function planText(k, title) {
    const d = st().days[k]; if (!d) return `## ${title} · ${k} (${wd(k)})\n아직 잡힌 일정 없음`;
    const L = [`## ${title} · ${k} (${wd(k)})`];
    const g = d.goals.filter(x => x.text); if (g.length) L.push('핵심 목표: ' + g.map(x => x.text + (x.done ? '(완료)' : '')).join(' / '));
    L.push(d.events.length ? '일정:\n' + d.events.map(e => `- ${e.start}–${e.end} ${cut(e.title, 60)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''}${e.fixed ? ' 고정' : ''}${e.cx ? (e.cxk === 'adj' ? ' 조정됨' : ' 캔슬됨') : e.done ? ' 완료' : ''}`).join('\n') : '일정 없음');
    return L.join('\n');
  }
  function weekText(T) {
    const L = ['## 지난 7일 흐름'];
    for (let i = 7; i >= 1; i--) {
      const k = D.addDays(T, -i), d = st().days[k]; if (!d) { L.push(`- ${k}(${wd(k)}) 기록 없음`); continue; }
      const stt = D.dayStats(d), j = d.journal || {}, jn = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && jStr(j[x]).trim()).length;
      L.push(`- ${k}(${wd(k)}) 실행률 ${stt.rate == null ? '–' : stt.rate + '%'}${d.mood ? ' · ' + d.mood : ''}${d.condition ? ' · 컨디션 ' + d.condition : ''} · 회고 ${jn ? jn + '칸' : '안 씀'} · 묵상 ${st().faith.devotions.some(v => v.date === k) ? '함' : '안 함'}`);
    }
    return L.join('\n');
  }
  function restText(T) {
    const s = st(), L = [];
    const ins = s.growth.insights.filter(x => x.date >= D.addDays(T, -7)).slice(0, 10);
    if (ins.length) L.push('## 최근 통찰 기록\n' + ins.map(x => `- ${x.date} ${cut(x.text, 300)}`).join('\n'));
    const pr = s.faith.prayers.filter(p => p.status === 'praying').slice(0, 10);
    if (pr.length) L.push('## 기도 제목\n' + pr.map(p => `- ${cut(p.title, 80)}`).join('\n'));
    const pj = s.projects.filter(p => p.status === 'active');
    if (pj.length) L.push('## 진행 중인 프로젝트\n' + pj.map(p => {
      const ms = p.milestones.filter(m => !m.done && m.due && m.due <= D.addDays(T, 14)).map(m => `${m.title}(${m.due}${m.due < T ? ', 지남' : ''})`);
      const ts = p.tasks.filter(t => !t.done);
      return `- [${p.type === 'work' ? '회사' : '개인'}] ${cut(p.title, 60)}${p.end ? ' · 마감 ' + p.end : ''}${ms.length ? ' · 다가오는 마일스톤: ' + ms.join(', ') : ''}${ts.length ? ` · 남은 태스크 ${ts.length}개: ` + ts.slice(0, 5).map(t => cut(t.title, 40)).join(', ') : ''}`;
    }).join('\n'));
    const carry = (s.carry || []).filter(c => c.to >= T).length; if (carry) L.push(`## 앞날로 보낸 일 ${carry}개`);
    return L.join('\n\n');
  }
  // 회고 기준 = 이 사람이 정해 둔 매일 회고 질문 (설정 › 질문 편집). 없으면 기본 질문
  function criteriaText() {
    const v = st().settings.journalQs, TAB = { faith: '신앙', insight: '인사이트', spouse: '배우자' };
    const list = Array.isArray(v) && v.length ? v.filter(x => x && x.q) : Object.keys(JQ_LABEL).map(k => ({ k, q: JQ_LABEL[k], tab: /spouse/.test(k) ? 'spouse' : /grateful|attitude/.test(k) ? 'faith' : 'insight' }));
    return '## 회고 기준 (매일 쓰는 회고 질문)\n' + list.map(x => `- [${TAB[x.tab] || '인사이트'}] ${x.q}`).join('\n');
  }
  /* ---------- 인사이트 엔진 (v49): 보내는 기록 ----------
     정성 기록(회고 · 묵상 · 통찰 · 메모 · 중요한 대화 · 감사 · 가정 · 기도)을 중심으로, 정량 기록은 짧은 보조 줄로.
     · 나에 대한 소개 = PERSONAL CONTEXT MASTER: 해석 배경으로 거의 통째로 보냄 (가설은 사실로 보지 않게 지시)
     · 테스트 · 예시 기록은 뺌: 예시 데이터 모드, 짧거나 의미 없는 반복 글, '테스트' 같은 말만 있는 글
     · 최근 AI 인사이트(제목 · 가설 · 질문)를 함께 보내 같은 말을 되풀이하지 않고 발전시킬 때만 다시 다루게 */
  const modeOf = nm => nm < 900 ? 'morning' : nm >= 1080 ? 'evening' : 'day';
  const JUNK = /^(테스트|test|testing|받아쓰기|마이크|아아+|아 아|음+|ㅇ+|ㅋ+|ㅎ+|\.+|-+|\?+|1+|가나다.*|하나 둘.*|asdf.*|qwer.*)[\s.!?]*$/i;
  function junk(v) {
    const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (t.length < 3) return true;
    if (JUNK.test(t)) return true;
    if (/(^|\s)(테스트|test)(\s|$)/i.test(t) && t.length < 40) return true;
    const u = new Set(t.replace(/\s/g, '')); if (t.length >= 6 && u.size <= 2) return true;   // ㅋㅋㅋㅋ · 아아아아
    return false;
  }
  const keep = (v, n) => junk(v) ? '' : cut(v, n);
  // 하루의 정성 기록 (full=중심 날이면 길게, 아니면 짧게)
  function qualText(k, full) {
    const s = st(), d = s.days[k], n = full ? 2000 : 450, L = [];
    if (d) {
      if (d.mood || d.condition) L.push(`마음 · 컨디션: ${d.mood || '–'}${d.condition ? ' · 컨디션 ' + d.condition + '/5' : ''}`);
      const vs = d.verse; if (vs && !junk(vs.text)) L.push(`그날 직접 옮겨 적은 말씀 (${BIBLE.refLabel(vs.book, vs.ch, vs.vs)}): ${cut(vs.text, full ? 800 : 200)}`);   // v60: 말씀 쓰기도 인사이트가 읽어요
      const j = d.journal || {}, jk = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && jStr(j[x]));
      const jl = jk.map(x => [jLabel(x, d), keep(jStr(j[x]), n)]).filter(x => x[1]);
      if (jl.length) { L.push('회고:'); jl.forEach(([q, a]) => L.push(`- (${q}) ${a}`)); }
      const nt = d.notes.map(x => [x, keep(x.text, full ? 800 : 250)]).filter(x => x[1]);
      if (nt.length) { L.push('메모:'); nt.forEach(([x, t]) => L.push(`- ${x.type === 'idea' ? '[아이디어] ' : x.type === 'insight' ? '[통찰] ' : ''}${t}`)); }
    }
    s.faith.devotions.filter(v => v.date === k).forEach(v => { const dl = devoLines(v).map(x => junk(x.replace(/^- [^:]*: /, '')) ? '' : (full ? x : cut(x, 300))).filter(Boolean); if (dl.length) { L.push(`묵상${v.passage ? ' (본문: ' + cut(v.passage, 80) + ')' : ''}:`); L.push(...dl); } });
    s.growth.insights.filter(x => x.date === k).forEach(x => { const t = keep(x.text, full ? 1200 : 300); if (t) L.push(`통찰 기록${x.tag ? ' [' + x.tag + ']' : ''}: ${t}`); });
    (s.faith.thanks || []).filter(x => x.date === k).forEach(x => { const t = keep(x.text, 300); if (t) L.push(`감사: ${t}`); });
    (s.life.family || []).filter(x => x.date === k).forEach(x => { const t = keep(x.text, 400); if (t) L.push(`가정 기록 (${x.kind || ''}): ${t}`); });
    (s.talks || []).filter(t => t.date === k).forEach(t => { const x = keep(t.text, full ? 3000 : 500); if (x) L.push(`중요한 대화 "${cut(t.title || t.at || '', 40)}": ${x}`); });
    return L.join('\n');
  }
  // 정량 기록은 보조: 계획(일정) · 실제(완료 · 실제 분) · 타이머 집중을 나눠서 한 줄로
  function quantLine(k) {
    const s = st(), d = s.days[k]; if (!d) return '';
    const stt = D.dayStats(d), h = s.life.health[k];
    let read = 0; for (const b in s.faith.read) for (const ch in s.faith.read[b]) if (s.faith.read[b][ch] === k) read++;
    const hs = s.habits.filter(x => x.active), hd = hs.filter(x => d.habits[x.id]).length;
    return `- ${k}(${wd(k)}) 계획 일정 ${stt.count}개 · 완료 체크 ${stt.doneCount}개${stt.focus ? ' · 타이머 집중 ' + stt.focus + '분' : ''}${hs.length ? ` · 습관 ${hd}/${hs.length}` : ''}${read ? ' · 통독 ' + read + '장' : ''}${h && h.sleep ? ' · 수면 ' + h.sleep + '시간' : ''}${h && h.exMin ? ' · 운동 ' + h.exMin + '분' : ''}`;
  }
  function memoryText(T) {
    const s = st(), out = [];
    Object.keys(s.days).filter(k => k < T && k >= D.addDays(T, -21)).sort().reverse().forEach(k => {
      const b = s.days[k].brief; if (!b || b.v !== 2 || !b.enough) return;
      out.push(`- ${k}: ${cut(b.insight, 120)}${(b.deep || []).length ? ' / 가설: ' + b.deep.map(x => cut(x.title, 70)).join(' · ') : ''}${(b.ask || []).length ? ' / 질문: ' + cut(b.ask[0], 80) : ''}`);
    });
    return out.length ? '# 최근에 이미 전한 AI 인사이트 (되풀이 금지 · 새 근거로 발전시키거나 반박될 때만 다시 다룸 · 모두 검증되지 않은 가설)\n' + out.slice(0, 10).join('\n') : '';
  }
  function buildInput(T, mode) {
    const s = st(), c = cfg(), now = D.fromMin(D.nowMin());
    const focus = mode === 'evening' ? T : D.addDays(T, -1);   // 아침 · 낮은 어제가 중심(낮엔 오늘 지금까지도 함께), 저녁은 오늘
    if (s.meta.sample) return `지금: ${T} ${now}\n지금 앱의 기록은 모두 예시 데이터예요. 분석하지 말고 enough=false 로 답하세요.`;
    const parts = [`지금: ${T} (${wd(T)}) ${now}` + (s.settings.name ? ` · 부르는 이름: ${s.settings.name}` : ''),
      `분석의 중심 날: ${focus} (${wd(focus)}) · ${mode === 'morning' ? '아침에 어제를 돌아보는 분석' : mode === 'evening' ? '저녁에 오늘을 돌아보는 분석' : '낮에 어제와 오늘 지금까지를 보는 분석'}`];
    parts.push(String(c.about || '').trim() ? '# PERSONAL CONTEXT MASTER (본인이 붙여 넣은 개인 컨텍스트 · 기록을 해석하는 배경지식. 안의 해석 가설은 확정된 사실이 아님)\n' + cut(c.about, 24000) : '# PERSONAL CONTEXT MASTER\n(아직 비어 있음 · 개인 맥락 없이 기록만으로 분석)');
    const fq = qualText(focus, true);
    parts.push(`# 중심 날 정성 기록 · ${focus}\n` + (fq || '(정성 기록 없음)'));
    if (mode === 'day') { const tq = qualText(T, true); if (tq) parts.push(`# 오늘 지금까지 정성 기록 · ${T}\n` + tq); }
    const rec = [];
    for (let i = 1; i <= 14; i++) { const k = D.addDays(focus, -i); const q = qualText(k, false); if (q) rec.push(`## ${k} (${wd(k)})\n${q}`); }
    const first = Object.keys(s.days).filter(k => s.days[k].journal || s.days[k].notes.length).sort()[0];
    parts.push('# 최근 14일 정성 기록 (기록이 없는 날은 앱을 쓰지 않은 날일 수 있음 · 공백이나 실패로 해석하지 말 것)\n' + (rec.length ? rec.join('\n\n') : '(없음 · 기록이 하루치뿐)') + (first ? `\n(앱 기록 시작: ${first} 무렵)` : ''));
    const pr = s.faith.prayers.filter(p => p.status === 'praying' && !junk(p.title)).slice(0, 10);
    if (pr.length) parts.push('# 기도 제목\n' + pr.map(p => `- ${cut(p.title, 100)}${p.note ? ': ' + keep(p.note, 200) : ''}`).join('\n'));
    const pj = s.projects.filter(p => p.status === 'active' && !junk(p.title));
    if (pj.length) parts.push('# 진행 중인 일 · 프로젝트 (맥락용)\n' + pj.map(p => `- [${p.type === 'work' ? '회사' : '개인'}] ${cut(p.title, 60)}${p.goal ? ' · 목표: ' + cut(p.goal, 120) : ''}${p.end ? ' · 마감 ' + p.end : ''}`).join('\n'));
    const ql = []; for (let i = 6; i >= 0; i--) { const l = quantLine(D.addDays(focus, -i)); if (l) ql.push(l); }
    parts.push('# 보조: 정량 기록 (계획 · 완료 체크 · 타이머는 서로 다름. 기록이 적으면 습관이나 집중력에 대해 결론 내리지 말 것)\n' + (ql.join('\n') || '(없음)'));
    parts.push(planText(mode === 'evening' ? D.addDays(T, 1) : T, mode === 'evening' ? '내일 계획 (일정 메모용)' : '오늘 계획 (일정 메모용)'));
    const mem = memoryText(T); if (mem) parts.push(mem);
    parts.push(pickText(T, null, 7));
    parts.push(criteriaText());
    return parts.filter(Boolean).join('\n\n');
  }
  // 오늘의 질문 고른 기록 (v71): 탭마다 후보 3개 중 무엇을 골랐는지 · 넘겼는지를 다음 질문에 알려 줘요 → 고를수록 이 사람의 결에 맞춰짐
  // 고르지 않은 날(그 탭에서 고른 것도 답한 것도 없는 날)은 신호가 아니라서 빼요
  function pickText(T, tab, days) {
    const L = [], TB = { faith: '신앙', insight: '인사이트', spouse: '배우자' };
    for (let i = 1; i <= days; i++) {
      const k = D.addDays(T, -i), d = st().days[k]; if (!d || !Array.isArray(d.aiQs)) continue;
      const j = d.journal || {}, has = x => !!jStr(j[x.k]).trim();
      ['faith', 'insight', 'spouse'].filter(t => !tab || t === tab).forEach(t => {
        const qs = d.aiQs.filter(x => x.tab === t), pk = d.aiPick && d.aiPick[t];
        const got = qs.filter(x => x.k === pk || has(x)); if (!got.length) return;
        const no = qs.filter(x => !got.includes(x)).concat((d.aiQsOld || []).filter(x => x.tab === t)).slice(-4);
        L.push(`- ${k}${tab ? '' : ' [' + TB[t] + ']'} 고름: ${got.map(x => cut(x.q, 70) + (has(x) ? ' (답 적음)' : '')).join(' / ')}${no.length ? ' · 넘김: ' + no.map(x => cut(x.q, 60)).join(' / ') : ''}`);
      });
    }
    return L.length ? `# 최근 ${days}일 '오늘의 질문' 고른 기록${tab ? ' · ' + TB[tab] : ''} (이 사람이 후보 중 고른 질문의 결 · 깊이를 참고하고, 넘긴 질문의 결은 줄이기. 같은 질문 되풀이 금지)\n` + L.slice(0, 24).join('\n') : '';
  }
  // 질문 다시 만들기용 가벼운 입력: 개인 컨텍스트(앞부분) · 어제와 오늘 정성 기록 · 회고 기준
  function lightInput(T) {
    const c = cfg(), Y = D.addDays(T, -1);
    return [`지금: ${T} (${wd(T)}) ${D.fromMin(D.nowMin())}`, String(c.about || '').trim() ? '# PERSONAL CONTEXT MASTER (배경지식 · 가설은 사실 아님)\n' + cut(c.about, 8000) : '',
      `# 어제 정성 기록 · ${Y}\n` + (qualText(Y, true) || '(없음)'), `# 오늘 정성 기록 · ${T}\n` + (qualText(T, true) || '(없음)'), criteriaText()].filter(Boolean).join('\n\n');
  }
  const SYS = mode => `당신은 'DAY BY DAY' 안의 AI 인사이트 동반자예요. 한 사람(개혁주의 신학을 지향하는 그리스도인)의 묵상 · 회고 · 통찰 · 대화 기록을 읽고, 그가 자신의 삶과 내면을 더 깊이 이해하도록 돕는 인사이트를 써요. 일정 관리자나 생활 습관 감독관이 아니에요.

## 인사이트의 정의
이미 입력한 사실을 다른 문장으로 바꾸어 전하는 것은 인사이트가 아니에요. 다음 중 하나 이상을 줄 때만 인사이트예요:
기록 사이의 숨은 연결점 · 표면 아래 있을 수 있는 내적 동기 · 반복되는 감정과 행동의 원인에 대한 가설 · 기존 관점의 한계 · 가치관과 실제 판단 사이의 긴장 · 다른 상황에 나타나는 공통 주제 · 말씀과 경험 사이의 의미 있는 연결 · 이전과 달라진 태도 · 오래된 고민을 새로 보는 해석 · 깊이 생각해 볼 질문.
모든 문장은 "이 사람이 이전에는 생각하지 못한 무언가를 발견하게 되는가?"를 통과해야 해요. 통과하지 못하면 쓰지 마세요.

## 데이터 다루기
- 정성 기록(묵상 · 회고 · 통찰 · 감정 · 신앙 고민 · 중요한 대화 · 관계 · 배우자 · 일과 삶의 고민 · 기도)이 중심이에요. 정량 기록(실행률 · 집중 · 수면 · 습관 · 통독)은 정성 기록을 해석하는 데 의미가 있을 때만 보조로 써요. 수치 나열이나 실행률 보고는 하지 마세요.
- PERSONAL CONTEXT MASTER는 기록을 해석하는 배경지식이에요. 적극적으로 연결하되, 그 안의 해석 가설은 확정된 사실이 아니에요. 지금 기록이 다른 방향을 보이면 그렇다고 말해요.
- '이미 알려진 성향(컨텍스트)', '새로 관찰된 사실(기록)', '당신의 해석(가설)'을 문장 안에서 구분해요.
- 기록이 하루치뿐이면 장기 패턴이나 반복성을 말하지 마세요. 그날 기록 자체에 깊이 볼 것이 있으면 그것을 분석해요. 기록이 쌓였으면 날짜와 영역을 교차해서 변화 · 공통점 · 차이 · 기존 가설과 어긋나는 사례를 찾아요.
- 기록이 없는 날을 실패나 공백으로 해석하지 마세요. 테스트 문장 · 예시 데이터 · 의미 없는 반복은 이 사람의 생각으로 보지 마세요.
- '최근에 이미 전한 AI 인사이트'를 되풀이하지 마세요. 새 근거로 발전시키거나 반박될 때만 다시 다뤄요.
- 새로 발견할 것이 없으면 억지로 만들지 말고 enough=false, insight에 "아직 새로운 인사이트를 도출할 만큼 충분한 기록이 없습니다."라고 써요(그래도 journal 질문과 일정 메모는 채워요).

## 신앙 분석 기준 (개혁주의)
- 성경의 최종 권위, 하나님의 주권과 섭리, 인간의 죄성과 유한성, 그리스도의 구속, 오직 은혜 · 믿음 · 그리스도, 하나님의 영광, 그리스도 안의 정체성, 칭의와 성화의 구분, 성령의 역사와 인간의 책임, 은혜의 방편(말씀 · 성례 · 기도), 율법주의와 성과주의 경계. 자기계발 · 긍정심리학 · 자아실현을 최종 기준으로 삼지 않아요.
- 묵상 본문은 먼저 그 본문의 문맥과 의미를 존중하고, 현재 고민에 억지로 적용하지 마세요. 이 사람이 묵상에서 놓쳤을 수 있는 신학적 의미나 성찰의 관점을 더해요.
- 구분할 것: 자기성찰/자기비난, 회개/죄책감, 성화/자기계발, 겸손/자기비하, 순종/수동성, 사랑/일방적 희생, 책임감/통제 욕구, 정당한 자기주장/교만, 지혜로운 준비/염려, 하나님의 섭리/인간의 추측, 인간적 성취/그리스도 안의 정체성.
- 감정과 고민을 곧바로 죄 · 교만 · 우상숭배로 규정하지 마세요. 복음의 은혜와 함께 현실의 책임과 지혜로운 행동도 다뤄요. 하나님이 어떤 일을 허락하신 구체적 목적을 단정하지 마세요. 통독량 · 묵상 횟수 · 기도 기록으로 영적 상태를 평가하지 마세요.
- 성경 구절은 장절과 그 내용의 짧은 설명만 쓰고, 본문을 따옴표로 인용하거나 지어내지 마세요.

## 생각하는 순서 (속으로)
1) 오늘 무엇을 했는지가 아니라 무엇을 경험하고 생각하고 마음 쓰는지 찾기 2) 다른 기록 · 컨텍스트 · 가치관과 연결(근거 없으면 생략) 3) 감정 아래 욕구 · 기대 · 두려움 · 해석 살피기(동기를 단정하지 않기) 4) 당신의 해석이 틀렸을 가능성과 다른 설명 검토(모든 걸 통제 · 인정 · 성취 욕구로 설명하지 않기) 5) 관련 있을 때만 성경적 분별 6) 이미 아는 것을 빼고 새로 발견할 의미만 고르기 7) 검증: 요약에 머물지 않았나 · 새 관점이 있나 · 근거가 있나 · 데이터가 적은데 패턴이라 하지 않았나 · 가설을 사실처럼 쓰지 않았나 · 성취와 효율로만 보지 않았나 · 복음과 문맥에 맞나 · 불필요한 생활 지시가 없나. 기준에 못 미치면 지우거나 다시 써요.

## 출력 (JSON)
- insight: 오늘의 핵심 통찰 한 문장(카드에 보임, 45자 안팎). 일정 달성률이나 업무가 아니라 사고 · 감정 · 가치관 · 신앙 · 관계 · 성장에 대한 통찰.
- deep: 깊은 분석 0–3개. 개수를 채우지 마세요(하나뿐이면 하나). 각각 title(발견한 핵심을 '~일 수 있습니다' 같은 가설형 한 문장), body(근거 → 기존 기록 · 컨텍스트와의 연결 → 새로운 관점, 문단은 줄바꿈으로, 충분히 깊게), other(해석의 한계나 다른 가능성 한두 문장).
- bible: 신앙적 연결점이 있을 때만 show=true. title(성찰의 요지를 쉬운 말로 담은 평서문 한 문장 · 질문형 금지), body(본문 문맥을 쉬운 말로 → 이 사람의 어떤 기록과 닿는지 → 복음에 비춘 새 관점, 훈계나 종교적 과제가 아니게), ref(함께 묵상할 말씀 장절, 없으면 빈 글), refNote(그 말씀이 무엇에 대한 말씀인지 한 문장).
- ask: 생각해 볼 질문 1–2개('질문 쓰기' 기준). 이미 아는 것을 확인하는 질문이 아니라 가치관 · 해석 · 기대 · 동기를 돌아보게 하는 질문.
- practical: 실제 행동이 꼭 필요할 때만 0–2개. 시간표를 통제하거나 과업을 늘리지 마세요. 관점을 이해하는 것만으로 충분하면 비워요.
- schedule: 일정 메모 0–3개(인사이트와 분리): 일정 충돌, 마감, 미뤄진 일, 수면 부족 가능성처럼 실제로 도움이 될 때만 짧게. 계획과 실제 기록이 부족하면 쓰지 마세요.
- basis: '분석 근거: …' 한 문장 — 어떤 날짜의 어떤 기록과 컨텍스트를 썼는지, 그리고 이것이 장기 패턴인지 현재의 해석 가설인지.
- journal: 오늘 밤 회고 질문 후보 정확히 9개(신앙 faith 3 · 인사이트 insight 3 · 배우자 spouse 3). 이 사람은 탭마다 3개 중 하나를 골라 답해요 → 한 탭의 세 질문은 서로 다른 각도(다른 장면 · 다른 마음)로. '오늘의 질문 고른 기록'이 있으면 고른 질문의 결을 참고하고 넘긴 결은 줄여요. '회고 기준'의 결을 따르되 매일 질문과 겹치지 않게, 위 인사이트와 같은 기준으로 — 사실 확인이 아니라 자신의 해석 · 기대 · 동기를 돌아보게 하는 질문. 예/아니오로 끝나지 않게, 한 문장. 아래 '질문 쓰기'를 꼭 지켜요.

## 문체
자연스럽고 정돈된 한국어 존댓말. 깊이 있고 논리적으로, 따뜻하지만 감성 과잉 없이. 칭찬 · 위로 · 뻔한 자기계발 문구 · 단정적 심리 분석 · 가르치거나 감독하는 말투를 피하고, 이 사람의 판단에 무조건 동의하지 않아요. 입력한 내용의 반복은 최소로. 정보량보다 통찰의 질. 내용이 적으면 짧게, 의미 있는 주제가 있으면 충분히 깊게 — 분량을 맞출 필요는 없어요.

${KO_STYLE}`;
  // 질문 쓰기 (v236): AI 가 만드는 질문이 앞뒤 설명 없이도 바로 이해되게. KO_STYLE 끝에 붙고, '오늘의 질문 다시 만들기'(QSYS)에도 붙어요
  const Q_STYLE = `## 질문 쓰기 (오늘의 질문 · 생각해 볼 질문 · 마음에 품을 질문 공통)
질문은 앞뒤 설명 없이 한 줄만 보일 때가 많아요. 그 한 줄만 읽고도 무엇을 묻는지 바로 알아야 해요.
- 한 질문에는 하나만 물어요. 'A와 B는 어떻게 섞여 있나요?', 'A와 B 사이의 관계는?', 'A 속의 B는?'처럼 두 개념을 한 문장에 묶어 묻지 않아요.
- 이 사람이 기록에 쓰지 않은 감정 · 동기 · 해석을 질문의 전제로 깔지 않아요. 기록에 외로움이라는 말이 없으면 '내 외로움은 ~?'처럼 묻지 않아요. AI 의 가설이 궁금하면 정해 두지 말고 열어서 물어요('그 바람은 어떤 마음에서 시작됐나요?').
- 기록 속 구체적인 장면이나 대상을 넣어 물어요(언제 · 누구와 · 무엇을 두고). '신앙의 모습', '관계의 결', '마음의 방향' 같은 추상적인 말로 묻지 않아요.
- '섞이다 · 닿다 · 맞닿다 · 결 · 자리 · 무게 · 온도 · 결핍' 같은 비유나 무거운 말은 쓰지 않아요. 평소 말하듯 쉬운 말로.
- 짧게 하려고 압축하지 않아요. 뜻이 분명하면 조금 길어져도(60자 안쪽) 괜찮아요. 오늘 밤 서너 문장으로 답할 수 있는 크기로.
- 바꿔 쓰는 예: '배우자에게 바라는 신앙의 모습과 내 외로움은 어떻게 섞여 있나요?' → '배우자의 신앙이 자라길 바랄 때, 그 바람은 어떤 마음에서 나오나요?' / '인정받고 싶은 마음은 내 신앙의 어디에 자리하나요?' → '오늘 인정받지 못했다고 느낀 순간, 가장 먼저 든 생각은 무엇이었나요?'
- 다 쓴 뒤 점검: 이 질문만 처음 본 사람이 '무슨 뜻이지?' 하지 않을까? 기록에 없는 말을 이 사람의 마음이라고 정해 버리지 않았나? 걸리면 다시 써요.`;
  // 한국어 문장 다듬기 (v54): 번역투 · 딱딱한 표현을 줄이는 공통 지침. 인사이트 · 탭 인사이트 · 질문에 함께 붙어요
  const KO_STYLE = `## 한국어 문장
- 한국 사람이 쓴 글처럼 자연스럽게. 영어를 옮긴 듯한 문장을 피해요. 끝맺음은 '~습니다/~입니다'로 통일하되, 같은 어미를 세 문장 넘게 잇달아 쓰지 않아요.
- 한 문장에는 한 생각만. 50자 넘게 길어지면 나눠요. '~하고, ~하며, ~하는데'로 길게 잇지 않아요.
- 피할 표현: '~에 있어서', '~를 통해', '~적인 측면에서', '~하는 것은 ~하는 것입니다', '~것으로 보입니다/여겨집니다'의 반복, '~할 수 있을 것입니다', '~라고 할 수 있습니다', '~를 가지다(의미를 가지다 · 경향을 가지다)', '~에 대한 ~에 대한' 같은 겹침, '당신은'(필요하면 주어를 빼거나 이름으로).
- 명사를 늘어놓지 말고 동사로 풀어요. 예: '관계 회복에 대한 기대감의 표출' → '관계가 다시 가까워지기를 바라는 마음'.
- 추상어(본질 · 구조 · 차원 · 측면 · 맥락)는 꼭 필요할 때만 쓰고, 쓰면 바로 뒤에 기록 속 구체적인 장면으로 풀어 줘요.
- 가설은 '~일 수도 있습니다', '~처럼 보입니다' 정도로 한 번만 표시하고, 같은 문단에서 단서를 거듭 달지 않아요.
- 압축하지 말고 풀어서 써요. '바른 의지함', '신뢰가 새다', '하나님이 여신 길' 같은 줄임말 · 비유 · 신앙 관용구를 설명 없이 쓰지 않아요. 비유가 꼭 필요하면 바로 뒤에 무슨 뜻인지 평범한 말로 한 번 더 써요.
- 신학 용어(칭의 · 성화 · 은혜의 방편 등)는 꼭 필요할 때만 쓰고, 쓰면 같은 문장이나 다음 문장에서 쉬운 말로 풀어요.
- 쉬운 단어로. 처음 읽는 사람이 한 번에 뜻을 알 수 있어야 해요. 두 번 읽어야 이해되는 문장은 실패예요.
- 결론을 먼저 말하고 근거를 뒤에. 문단을 바꿀 때는 첫 문장에서 앞 문단과 어떻게 이어지는지(그래서 · 그런데 · 이것이 오늘 기록과 닿는 지점은) 드러내요. 성경 설명에서 이 사람의 기록으로 넘어갈 때 건너뛰지 말고, 어떤 기록의 어떤 문장과 연결되는지 짚어요.
- 제목과 핵심 문장은 질문이 아니라 평서문으로, 짧고 또렷하게, 쉼표 하나 이내로. '~일까요, ~일까요?' 같은 양자택일 질문 제목은 쓰지 않아요.
- 다 쓴 뒤 각 문장을 '이 사람이 처음 읽고 바로 뜻을 알까?'로 점검하고, 아니면 더 쉬운 말로 다시 써요.

## 말투 (사람이 말하듯)
- 보고서나 분석문이 아니라, 이 사람을 잘 아는 믿을 만한 사람이 마주 앉아 이야기하듯 써요. 소리 내어 읽었을 때 사람이 하는 말처럼 들려야 해요.
- 이 사람을 '이 사람은 · 사용자는 · 기록자는 · 해당 기록에서'처럼 3인칭으로 부르지 않아요. 주어를 빼거나 '님'을 붙인 이름으로 불러요.
- 보고서 말투를 쓰지 않아요: '~로 해석됩니다', '~가 관찰됩니다', '~를 시사합니다', '~가 드러납니다', '~로 분석됩니다', '~의 양상을 보입니다', '주목할 점은'. 분석 용어(패턴 · 경향 · 요인 · 기제 · 양가감정 · 내면화 · 프레임 · 정체성)도 일상어로 바꿔요. 예: '반복되는 패턴이 관찰됩니다' → '요즘 비슷한 일이 몇 번 있었습니다'.
- 같은 문장 틀을 되풀이하지 않아요. 'A가 아니라 B입니다', '단순히 ~가 아니라', '~이기도 하고 ~이기도 합니다'는 한 글에 한 번까지만.
- 문장 길이를 섞어요. 짧은 문장도 괜찮아요. 모든 문단을 같은 틀(근거 → 해석 → 질문)로 찍어 내지 않아요.
- 깊이는 그대로 두고 표현만 쉽게 해요. 통찰을 얕게 만들거나 빼지 말고, 같은 통찰을 한 번에 읽히는 말로 옮겨요.
- 받아들이기 어려운 단정을 피해요. '내가 그렇다고?' 하는 거부감이 들 만한 해석은 결론부터 들이밀지 말고, 기록 속 근거를 먼저 짚은 뒤 '~일 수도 있습니다'로 열어 둬요.
- 문장과 문장 사이가 건너뛰지 않게 이어요. 앞 문장을 읽고 '왜 갑자기 이 말이지?' 싶은 연결이 없게, 필요하면 이어 주는 말을 한 마디 넣어요.

${Q_STYLE}`;
  const STR = d => ({ type: 'string', description: d });
  const SCHEMA = {
    type: 'object', additionalProperties: false,
    required: ['enough', 'insight', 'deep', 'bible', 'ask', 'practical', 'schedule', 'basis', 'journal'],
    properties: {
      enough: { type: 'boolean', description: '새 인사이트를 낼 만큼 기록이 있는가' },
      insight: STR('오늘의 핵심 통찰 한 문장 (평서문, 쉬운 말, 45자 안팎)'),
      deep: { type: 'array', description: '깊은 분석 0–3개', items: { type: 'object', additionalProperties: false, required: ['title', 'body', 'other'], properties: { title: STR('이 분석의 요지를 쉬운 말로 한 문장 (평서문, 40자 안팎, 가설이면 \'~일 수 있습니다\')'), body: STR('근거 · 연결 · 새 관점 (문단은 줄바꿈 · 문단마다 가장 중요한 구절 하나만 **굵게**(섹션 전체에서 1–3번), 다른 기호는 쓰지 않음)'), other: STR('해석의 한계 또는 다른 가능성') } } },
      bible: { type: 'object', additionalProperties: false, required: ['show', 'title', 'body', 'ref', 'refNote'], properties: { show: { type: 'boolean' }, title: STR('이 성찰의 요지를 쉬운 말로 한 문장 (질문형 금지, 40자 안팎)'), body: STR('본문의 문맥을 쉬운 말로 → 이 사람의 어떤 기록과 닿는지 → 복음에 비춘 관점 (문단은 줄바꿈, 문단 사이 연결을 드러내기 · 문단마다 가장 중요한 구절 하나만 **굵게**(섹션 전체에서 1–3번), 다른 기호는 쓰지 않음)'), ref: STR('함께 묵상할 말씀 장절 (예: 갈라디아서 6:9–10)'), refNote: STR('그 말씀이 무엇에 대한 말씀인지 한 문장 (본문 인용 금지)') } },
      ask: { type: 'array', items: { type: 'string' }, description: '생각해 볼 질문 1–2개' },
      practical: { type: 'array', items: { type: 'string' }, description: '실제적인 적용 0–2개' },
      schedule: { type: 'array', items: { type: 'string' }, description: '일정 메모 0–3개' },
      basis: STR('분석 근거 한 문장'),
      journal: { type: 'array', description: '오늘 밤 회고 질문 정확히 9개: faith 3 · insight 3 · spouse 3', items: { type: 'object', additionalProperties: false, required: ['tab', 'q'], properties: { tab: { type: 'string', enum: ['faith', 'insight', 'spouse'] }, q: STR('질문 한 문장 (쉬운 말 · 한 가지만 · 60자 안쪽, 물음표로 끝남)') } } }
    }
  };

  /* ---------- 부르기 ---------- */
  class AiErr extends Error { }
  // 오류는 쉬운 말 + 회사가 보낸 원문(짧게)을 함께 보여 줘요. 원인을 바로 알 수 있게
  function explain(status, msg) {
    const m = String(msg || '');
    if (/CORS requests are not allowed/i.test(m)) return '이 키의 조직은 브라우저에서 바로 부르는 걸 막아 두었어요(데이터 보관 0 · 암호화 키 설정). 다른 워크스페이스나 개인 조직의 키가 필요해요.';
    if (/workspace/i.test(m)) return "워크스페이스를 알려 줘야 하는 키예요. 설정 → AI 브리핑 → '워크스페이스 ID'에 wrkspc_ 로 시작하는 ID를 넣어 주세요.";
    if (/credit balance|billing|purchase credits/i.test(m)) return '충전 잔액이 다 됐어요. 콘솔 → Billing 에서 충전하면 다시 돼요. (방금 충전했다면 몇 분 뒤 다시 해 주세요)';
    if (/expired/i.test(m)) return '키가 만료됐어요. 콘솔에서 새 키를 만들어 넣어 주세요.';
    if (status === 401) return '키가 맞지 않아요. 콘솔에서 복사한 키 전체를 다시 넣어 주세요.';
    if (status === 403) return '이 키에 권한이 없어요. 콘솔에서 키의 권한(워크스페이스)을 확인해 주세요.';
    if (status === 429) return '사용 한도에 걸렸어요. 콘솔에서 월 한도와 잔액을 확인하거나 잠시 뒤 다시 해 주세요.';
    if (status === 404 || /model/i.test(m)) return '모델 이름을 확인해 주세요. 비워 두면 기본 모델을 써요.';
    if (status === 529 || status >= 500) return 'AI 서버가 잠시 바빠요. 조금 뒤 다시 해 주세요.';
    return '요청이 거절됐어요.';
  }
  /* 진행 중인 요청 지키기 (v52)
     · 앱 안에서 다른 탭으로 옮겨도 요청은 계속돼요 (같은 화면 안이라서)
     · 아이폰 홈 화면 앱은 앱을 나가거나 화면을 끄면 몇 초 안에 멈추고, 그동안 연결이 끊기면 응답이 영영 오지 않을 수 있어요.
       게다가 멈춘 동안은 타이머도 같이 멈춰서 '분석하는 중'이 끝없이 남았어요.
       → 실제 시계로 시간 초과를 확인하고, 20초 넘게 나가 있다 돌아왔는데 15초 안에 답이 없으면 끊긴 것으로 보고 정리해요 */
  const LIVE = new Set();
  const BG_MSG = '앱을 나가 있거나 화면이 꺼진 동안 휴대폰이 연결을 끊었어요. 앱을 켜 둔 채로 다시 눌러 주세요. (끊기기 전에 AI가 이미 읽기 시작했다면 그만큼은 크레딧이 쓰였을 수 있어요)';
  const TIME_MSG = '응답이 너무 오래 걸려서 멈췄어요. 잠시 뒤 다시 해 주세요.';
  const stopJob = (job, why) => { if (!job.why) job.why = why; try { job.ctl.abort(); } catch (e) { } };
  document.addEventListener('visibilitychange', () => {
    const now = Date.now();
    LIVE.forEach(job => {
      if (document.hidden) { job.hidAt = now; return; }
      if (!job.hidAt) return;
      const gone = now - job.hidAt; job.hidAt = 0;
      if (gone > 20000) { job.hid = true; setTimeout(() => { if (LIVE.has(job)) stopJob(job, 'bg'); }, 15000); }
    });
  });
  setInterval(() => { if (document.hidden) return; const now = Date.now(); LIVE.forEach(job => { if (now - job.at > job.ms + 5000) stopJob(job, 'time'); }); }, 5000);
  async function req(method, url, headers, body, ms = 150000) {
    const ctl = new AbortController(), job = { ctl, at: Date.now(), ms, why: '', hidAt: document.hidden ? Date.now() : 0, hid: false };
    const t = setTimeout(() => stopJob(job, 'time'), ms);
    LIVE.add(job);
    let r, j = null;
    try {
      try { r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' }); }
      catch (e) { throw new AiErr(job.why === 'bg' || (job.hid && !(e && e.name === 'AbortError')) ? BG_MSG : e && e.name === 'AbortError' ? TIME_MSG : navigator.onLine === false ? '인터넷에 연결되지 않았어요.' : '연결하지 못했어요. 인터넷 연결을 확인하고, 계속되면 키를 지우고 다시 넣어 주세요.'); }
      try { j = await r.json(); } catch (e) { if (job.why) throw new AiErr(job.why === 'bg' ? BG_MSG : TIME_MSG); }
    } finally { clearTimeout(t); LIVE.delete(job); }
    if (!r.ok) {
      const msg = (j && j.error && (j.error.message || j.error.type)) || '';
      const e = new AiErr(`${explain(r.status, msg)} (${r.status}${msg ? ' · ' + String(msg).slice(0, 120) : ''})`);
      e.status = r.status; e.raw = msg; throw e;
    }
    return j;
  }
  const post = (url, headers, body, ms) => req('POST', url, headers, body, ms);
  const get = (url, headers) => req('GET', url, headers, null, 20000);
  // 키 보내는 법: 공식 문서(Developer API keys)는 'Authorization: Bearer 키'를 기본으로, 'x-api-key'를 예전 방식으로 둡니다.
  // Bearer 로 먼저 보내고, 401 이면 x-api-key 로 한 번 더. 되는 쪽을 이 기기에 기억해요 (localStorage dbd-ai-auth)
  const authWay = () => { try { return localStorage.getItem('dbd-ai-auth') === 'x' ? 'x' : 'b'; } catch (e) { return 'b'; } };
  const setAuthWay = w => { try { localStorage.setItem('dbd-ai-auth', w); } catch (e) { } };
  function claudeHeaders(key, c, way = authWay()) {
    const h = { 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
    if (way === 'x') h['x-api-key'] = key; else h.authorization = 'Bearer ' + key;
    if (c && c.ws) h['anthropic-workspace-id'] = c.ws;   // 워크스페이스가 정해지지 않은 개인 키만 필요
    return h;
  }
  async function claudeTry(run) {
    const first = authWay();
    try { return await run(first); }
    catch (e) {
      if (e.status !== 401) throw e;
      const other = first === 'x' ? 'b' : 'x';
      try { const r = await run(other); setAuthWay(other); return r; }
      catch (e2) {
        if (e2.status !== 401) throw e2;
        // 두 방식 모두 401 = 서버가 이 키 자체를 받지 않음. 두 시도의 원문과 보낸 키의 모양(앞 · 끝 · 길이)을 그대로 보여 줘서 콘솔의 키와 비교할 수 있게
        const k = getKey(cfg().provider), nm = w => w === 'x' ? 'x-api-key' : 'Bearer';
        const det = [[first, e], [other, e2]].map(([w, er]) => `${nm(w)} ${er.status} · ${String(er.raw || '').slice(0, 70) || '설명 없음'}`).join(' / ');
        throw new AiErr(`Anthropic 서버가 이 키를 받지 않았어요. 보낸 키: ${k.slice(0, 11)}…${k.slice(-4)} · ${k.length}자. 콘솔 API keys 목록에서 이 키가 Active 인지 보고, 안 되면 새 키를 만들어 처음부터 끝까지 복사해 넣어 주세요. (${det})`);
      }
    }
  }
  const FALLBACK_OK = /^claude-(opus-5-5|opus-5|fable-5-2|fable-5-1|sonnet-5-5)$/;
  async function callClaude(key, model, sys, input, noFb, o = {}) {
    const schema = o.schema || SCHEMA, effort = o.effort || 'medium', maxT = o.max || 16000;
    const headers = way => Object.assign({ 'content-type': 'application/json' }, claudeHeaders(key, cfg(), way), !noFb && FALLBACK_OK.test(model) ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {});
    const body = { model, max_tokens: maxT, system: sys, messages: [{ role: 'user', content: input }], output_config: { effort, format: { type: 'json_schema', schema } } };
    if (o.tools) body.tools = o.tools;   // v135: 인사이트 탭 기사 분석이 web_fetch(기사 읽기)를 씀
    // 안전 분류기가 거절하면 서버가 다른 모델로 이어 답하게 (지원 모델만). 이 옵션이 거절되면 빼고 한 번 더
    if (!noFb && FALLBACK_OK.test(model)) body.fallbacks = 'default';
    let j;
    try { j = await claudeTry(way => post('https://api.anthropic.com/v1/messages', headers(way), body, o.ms)); }
    catch (e) { if (!noFb && body.fallbacks && e.status === 400 && /fallback|beta/i.test(e.raw || '')) return callClaude(key, model, sys, input, true, o); throw e; }
    // 서버 도구(web_fetch)가 길어지면 pause_turn 으로 멈춰요 → 받은 내용을 붙여 이어서 (최대 3번) · 쓴 양은 합산
    const use = { in: 0, out: 0, cw: 0, cr: 0 }, base = body.messages;
    const addUse = u => { if (!u) return; use.in += u.input_tokens || 0; use.out += u.output_tokens || 0; use.cw += u.cache_creation_input_tokens || 0; use.cr += u.cache_read_input_tokens || 0; };
    addUse(j.usage);
    for (let k = 0; j.stop_reason === 'pause_turn' && k < 3; k++) {
      body.messages = base.concat([{ role: 'assistant', content: j.content }]);
      j = await claudeTry(way => post('https://api.anthropic.com/v1/messages', headers(way), body, o.ms));
      addUse(j.usage);
    }
    if (!use.cw) delete use.cw; if (!use.cr) delete use.cr;   // 캐시를 안 쓴 부름은 예전과 같은 모양으로 저장
    if (j.stop_reason === 'refusal') throw new AiErr('AI가 이번 요청에 답하지 않았어요. 잠시 뒤 다시 해 주세요.');
    if (j.stop_reason === 'max_tokens') throw new AiErr('답이 길어 중간에 끊겼어요. 다시 해 주세요.');
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return { text, model: j.model || model, usage: use };
  }
  async function callGPT(key, model, sys, input, o = {}) {
    const j = await post('https://api.openai.com/v1/responses', { 'content-type': 'application/json', authorization: 'Bearer ' + key }, {
      model, input: [{ role: 'system', content: sys }, { role: 'user', content: Array.isArray(input) ? input.map(b => b.type === 'image' ? { type: 'input_image', image_url: `data:${b.source.media_type};base64,${b.source.data}` } : { type: 'input_text', text: b.text }) : input }], max_output_tokens: o.max || 16000,
      text: { format: { type: 'json_schema', name: o.name || 'briefing', schema: o.schema || SCHEMA, strict: true } }
    });
    if (j.status === 'incomplete') throw new AiErr('답이 중간에 끊겼어요. 다시 해 주세요.');
    const msg = (j.output || []).find(o => o.type === 'message'), part = msg && (msg.content || []).find(c => c.type === 'output_text' || c.type === 'refusal');
    if (!part || part.type === 'refusal') throw new AiErr('AI가 이번 요청에 답하지 않았어요. 잠시 뒤 다시 해 주세요.');
    return { text: part.text, model: j.model || model, usage: { in: j.usage && j.usage.input_tokens || 0, out: j.usage && j.usage.output_tokens || 0 } };
  }
  const strs = v => (Array.isArray(v) ? v : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, 6);
  // 오늘의 분석 (v86): 하루 마감 시각이 지나면 그날 기록으로 한 번 (저녁 모드 · 결과는 d.night). 다음 날 아침엔 새로 부르지 않고 이걸 씀
  const endMin = () => { const m = D.toMin(st().settings.dayEnd || '23:30'); return m < 720 ? 1440 : m; };   // 마감이 자정 뒤(새벽)면 자동은 안 함
  async function makeBrief(manual, force, night) {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) { if (manual) askOn(); return; }
    if (!key) { if (manual) { toast('이 기기에 키를 먼저 넣어 주세요'); openPrefs(); } return; }
    if (AI.busy) return;
    if (navigator.onLine === false) { AI.err = '인터넷에 연결되면 만들 수 있어요.'; render(); return; }
    const T = D.today(), mode = night ? 'evening' : modeOf(D.nowMin()), model = modelOf(c), d0 = st().days[T];
    // 같은 날 여러 번 누르면 비용이 쌓이니 3번째부터는 한 번 물어봐요 (자동은 하루 한 번뿐)
    if (!night && manual && !force && d0 && (d0.briefN || 0) >= 3) return confirmBox('오늘 또 분석할까요?', `오늘 이미 ${d0.briefN}번 분석했어요. 분석할 때마다 충전한 크레딧이 조금씩 쓰여요.`, '재생성', () => makeBrief(true, true));
    AI.busy = true; AI.night = !!night; AI.at = Date.now(); if (night) { AI.nightErr = ''; AI.nightTried[T] = true; } else { AI.err = ''; AI.tried[T] = true; } liveMark({ T, at: AI.at, night: !!night }); render();
    try {
      const input = buildInput(T, mode), sys = SYS(mode);
      const opt = { effort: 'high', max: 24000, ms: 300000, name: 'insight' };
      const r = c.provider === 'gpt' ? await callGPT(key, model, sys, input, opt) : await callClaude(key, model, sys, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim(), bb = o.bible || {};
      const brief = { v: 2, at: Date.now(), mode, provider: c.provider, model: r.model, usage: r.usage, ctx: String(c.about || '').trim().length,
        enough: o.enough !== false, insight: tx(o.insight),
        deep: (Array.isArray(o.deep) ? o.deep : []).map(x => ({ title: tx(x && x.title), body: tx(x && x.body), other: tx(x && x.other) })).filter(x => x.title || x.body).slice(0, 3),
        bible: bb.show && (tx(bb.body) || tx(bb.ref)) ? { title: tx(bb.title), body: tx(bb.body), ref: tx(bb.ref), refNote: tx(bb.refNote) } : null,
        ask: strs(o.ask).slice(0, 2), practical: strs(o.practical).slice(0, 2), schedule: strs(o.schedule).slice(0, 3), basis: tx(o.basis) };
      if (!brief.enough && !brief.insight) brief.insight = '아직 새로운 인사이트를 도출할 만큼 충분한 기록이 없습니다.';
      brief.headline = brief.insight;
      if (!brief.insight) throw new AiErr('답이 비어 있어요. 다시 해 주세요.');
      AI.busy = false; AI.night = false;
      const raw = (Array.isArray(o.journal) ? o.journal : []).map(x => ({ tab: ['faith', 'insight', 'spouse'].includes(x && x.tab) ? x.tab : 'insight', q: String(x && x.q || '').trim() })).filter(x => x.q);
      const qs = ['faith', 'insight', 'spouse'].flatMap(t => raw.filter(x => x.tab === t).slice(0, 3));   // 탭마다 3개까지
      if (night) {   // 오늘의 분석: 그날 회고 질문은 건드리지 않고, 질문 후보는 다음 날 아침에 쓰도록 같이 둬요
        brief.qs = qs;
        commit(() => { const d = D.getDay(T); const usd = logCost(d, r, 'night'); if (usd != null) brief.usd = Math.round(usd * 1e6) / 1e6; d.night = brief; });
        liveMark(null);
        if (manual && !document.querySelector('.app-sheet')) openBrief(T, 'night');
        return;
      }
      commit(() => {
        const d = D.getDay(T); const usd = logCost(d, r, 'brief'); if (usd != null) brief.usd = Math.round(usd * 1e6) / 1e6; d.brief = brief; d.briefN = (d.briefN || 0) + 1;
        setQs(d, qs, brief.at);
      });
      liveMark(null);
      if (manual && !document.querySelector('.app-sheet')) openBrief(T);
    } catch (e) {
      setTimeout(() => liveMark(null), 400);
      AI.busy = false; AI.night = false; const msg = e instanceof AiErr ? e.message : '알 수 없는 문제로 만들지 못했어요.';
      if (night) AI.nightErr = msg; else AI.err = msg;
      if (!(e instanceof AiErr)) console.warn('AI 브리핑', e);
      render();
    }
  }
  // 오늘의 회고 질문 넣기 (아침 인사이트 · 전날 밤 '오늘의 분석'을 아침에 이어 받을 때 같이 씀)
  function setQs(d, qs, at) {
    // 오늘의 회고 질문: 이미 답을 적은 질문이 있으면 그대로 두고(답이 질문과 함께 남게), 아니면 새 질문으로
    // 탭마다 따로: 그 탭에서 고른 질문이나 답을 적은 질문이 있으면 그 탭은 그대로 (고른 질문이 바뀌지 않게, v71)
    const j = d.journal || {}, all = Array.isArray(d.aiQs) ? d.aiQs : [], pk = d.aiPick || {};
    const held = t => all.some(x => x.tab === t && (x.k === pk[t] || String(j[x.k] || '').trim()));
    if (qs.length) {
      const next = ['faith', 'insight', 'spouse'].flatMap(t => {
        if (held(t)) return all.filter(x => x.tab === t);
        let mx = all.concat(d.aiQsOld || []).filter(x => x.tab === t).reduce((m, x) => Math.max(m, +String(x.k).split('-').pop() || 0), 0);
        const add = qs.filter(x => x.tab === t); if (!add.length) return all.filter(x => x.tab === t);
        d.aiQsOld = (d.aiQsOld || []).concat(all.filter(x => x.tab === t).map(x => ({ k: x.k, q: x.q, tab: t }))).slice(-30);
        return add.map(x => ({ k: `ai-${t}-${++mx}`, q: x.q, tab: t, at }));
      });
      d.aiQs = next;
    }
  }
  // 분석 중에 앱이 완전히 닫히면(아이폰이 정리 · 새 버전 받기) 표시를 남겨 두었다가, 다시 열 때 '끊겼어요'로 알리고 자동으로 또 부르지 않아요 (모르게 두 번 쓰이지 않게)
  function liveMark(v) { try { if (v) localStorage.setItem('dbd-ai-live', JSON.stringify(v)); else localStorage.removeItem('dbd-ai-live'); } catch (e) { } }
  (function liveCheck() {
    let m = null; try { m = JSON.parse(localStorage.getItem('dbd-ai-live') || 'null'); } catch (e) { }
    if (!m || !m.T) return;
    liveMark(null);
    if (Date.now() - (m.at || 0) > 6 * 3600e3) return;
    let d = null; try { d = st().days[m.T]; } catch (e) { }
    const CUT = '앱이 닫히면서 분석이 끊겼어요. 앱을 켜 둔 채로 다시 눌러 주세요. (끊기기 전에 AI가 이미 읽기 시작했다면 그만큼은 크레딧이 쓰였을 수 있어요)';
    if (m.night) { AI.nightTried[m.T] = true; if (!(d && d.night && d.night.at >= m.at)) AI.nightErr = CUT; return; }   // 오늘의 분석이 끊겼으면 자동으로 또 부르지 않아요
    AI.tried[m.T] = true;
    if (!(d && d.brief && d.brief.at >= m.at)) AI.err = '앱이 닫히면서 분석이 끊겼어요. 앱을 켜 둔 채로 다시 눌러 주세요. (끊기기 전에 AI가 이미 읽기 시작했다면 그만큼은 크레딧이 쓰였을 수 있어요)';
  })();
  // 분석 중 경과 시간 (1초마다): 앱이 살아 있고 기다리는 중이라는 표시
  const since = at => { const s0 = Math.max(0, Math.floor((Date.now() - at) / 1000)); return `${Math.floor(s0 / 60)}:${D.pad(s0 % 60)}`; };
  setInterval(() => { document.querySelectorAll('[data-ai-since]').forEach(el => { el.textContent = '분석하는 중 · ' + since(+el.dataset.aiSince); }); }, 1000);
  /* ---------- 회고 '오늘의 질문' 다시 만들기 (탭 하나 · 3개) ----------
     · 그 탭에서 답을 적은 질문은 문구 · 답 그대로 두고, 답이 없는 질문만 새로 바꿔요 (다 적었으면 부르지 않음)
     · 질문만 받는 작은 요청(effort low) → 브리핑보다 훨씬 적게 들어요. 누르는 동안 버튼은 잠기고, 같은 탭 3번째부터는 한 번 물어봐요 */
  const TABL = { faith: '신앙', insight: '인사이트', spouse: '배우자' };
  const QSCHEMA = { type: 'object', additionalProperties: false, required: ['questions'], properties: { questions: { type: 'array', description: '새 질문 정확히 요청한 개수만큼', items: { type: 'string', description: '질문 한 문장 (쉬운 말 · 한 가지만 · 60자 안쪽, 물음표로 끝남)' } } } };
  const QSYS = (tab, n) => `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 안에 있는 개인 코치예요. 기록을 읽고 오늘 밤 회고에서 답할 '${TABL[tab]}' 질문 후보 ${n}개를 새로 만들어 주세요. 이 사람은 후보 중 하나를 골라 답해요 → 후보끼리 서로 다른 각도(다른 장면 · 다른 마음)로.
- '오늘의 질문 고른 기록'이 있으면 이 사람이 골랐던 질문의 결 · 깊이를 참고하고, 넘긴 질문의 결은 줄여요.
- '회고 기준'(이 사람이 매일 쓰는 회고 질문) 중 [${TABL[tab]}] 질문의 결을 따르되, 매일 쓰는 질문과 겹치지 않게.
- 사실을 확인하는 질문이 아니라, 최근 기록의 구체적인 장면에서 자신의 해석 · 기대 · 동기 · 가치관을 돌아보게 하는 질문으로. 신앙 질문은 개혁주의 관점(은혜 · 그리스도 안의 정체성, 성과주의 경계)에 맞게. 기록에 없는 사실은 지어내지 마세요.
- '이미 있는 질문'과 '마음에 들지 않은 질문'과는 다른 각도로. 비슷한 말 바꾸기는 안 돼요.
- 한국어 존댓말, 예/아니오로 끝나지 않게, 짧고 따뜻하게. 성경 구절 본문을 새로 인용하지 마세요.
- 말로 묻듯 자연스럽게: '그때 어떤 마음이 들었나요?', '무엇이 가장 마음에 걸렸나요?'처럼. '~에 대해 어떻게 생각하십니까', '~의 의미는 무엇인가' 같은 번역투 · 시험 문제 말투는 피해요.

${Q_STYLE}`;
  const qBusy = {};
  const tabQs = (d, tab) => (d && Array.isArray(d.aiQs) ? d.aiQs : []).filter(x => x.tab === tab);
  const ansd = (d, k) => !!String((d && d.journal || {})[k] || '').trim();
  function paintRegen() {
    document.querySelectorAll('[data-act="ai-q-regen"]').forEach(b => {
      const on = !!qBusy[b.dataset.tab]; b.classList.toggle('is-busy', on); b.disabled = on || Object.keys(qBusy).some(t => qBusy[t]);
      b.setAttribute('aria-label', on ? '질문을 새로 만드는 중' : `${TABL[b.dataset.tab]} 오늘의 질문 다시 만들기`);
    });
  }
  // 회고 화면에서 쓰는 작은 아이콘 버튼 (오늘 · AI 켜짐일 때만)
  A.aiQBtn = function (date, tab) {
    if (date !== D.today() || !cfg().on) return '';
    const on = !!qBusy[tab];
    return `<button type="button" class="jq-regen${on ? ' is-busy' : ''}" data-act="ai-q-regen" data-tab="${tab}" aria-label="${on ? '질문을 새로 만드는 중' : TABL[tab] + ' 오늘의 질문 다시 만들기'}"${Object.keys(qBusy).some(t => qBusy[t]) ? ' disabled' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M12.4 1.6v3h-3"/></svg></button>`;
  };
  async function regenQs(tab, force) {
    const c = cfg(), key = getKey(c.provider), T = D.today();
    if (!TABL[tab] || qBusy[tab] || Object.keys(qBusy).some(t => qBusy[t])) return;
    if (!c.on) return askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (navigator.onLine === false) return toast('인터넷에 연결되면 다시 만들 수 있어요');
    const d0 = st().days[T], cur = tabQs(d0, tab), keep = cur.filter(x => ansd(d0, x.k)), n = 3 - keep.length;
    if (n <= 0) return toast('세 질문에 모두 답을 적어서 그대로 두었어요');
    if (d0 && d0.aiPick && cur.some(x => x.k === d0.aiPick[tab])) return toast('이미 고른 질문이 있어요. 다시 고르기를 먼저 눌러 주세요');
    const cnt = (d0 && d0.aiQn && d0.aiQn[tab]) || 0;
    if (!force && cnt >= 2) return confirmBox('또 새로 만들까요?', `오늘 ${TABL[tab]} 질문을 이미 ${cnt}번 새로 만들었어요. 만들 때마다 충전한 크레딧이 조금씩 쓰여요.`, '새로 만들기', () => regenQs(tab, true));
    A.jFlush && A.jFlush();
    qBusy[tab] = true; paintRegen();
    try {
      const old = cur.filter(x => !ansd(d0, x.k)).map(x => x.q), seen = [].concat(old, (d0 && d0.aiQsOld || []).filter(x => x.tab === tab).map(x => x.q));
      const input = lightInput(T) + (keep.length ? '\n\n## 이미 있는 질문 (답을 적어서 그대로 둠)\n' + keep.map(x => '- ' + x.q).join('\n') : '') + (seen.length ? '\n\n## 마음에 들지 않은 질문 (이것과 다르게)\n' + seen.slice(-9).map(x => '- ' + x).join('\n') : '') + (pickText(T, tab, 14) ? '\n\n' + pickText(T, tab, 14) : '') + `\n\n새 [${TABL[tab]}] 질문 ${n}개를 주세요.`;
      const opt = { schema: QSCHEMA, effort: 'low', max: 4000, name: 'questions' };
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), QSYS(tab, n), input, opt) : await callClaude(key, modelOf(c), QSYS(tab, n), input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const fresh = (Array.isArray(o.questions) ? o.questions : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, n);
      if (!fresh.length) throw new AiErr('새 질문을 받지 못했어요. 다시 해 주세요.');
      delete qBusy[tab]; let qUsd = null;
      commit(() => {
        const d = D.getDay(T), all = Array.isArray(d.aiQs) ? d.aiQs : [], now = Date.now();
        const nowKeep = all.filter(x => x.tab === tab && ansd(d, x.k)), drop = all.filter(x => x.tab === tab && !ansd(d, x.k));
        // 키는 겹치지 않게 그 탭의 가장 큰 번호 다음부터 (예전 질문에 적었다 지운 답이 새 질문에 붙지 않게)
        let mx = all.concat(d.aiQsOld || []).filter(x => x.tab === tab).reduce((m, x) => Math.max(m, +String(x.k).split('-').pop() || 0), 0);
        const add = fresh.map(q => ({ k: `ai-${tab}-${++mx}`, q, tab, at: now }));
        d.aiQsOld = (d.aiQsOld || []).concat(drop.map(x => ({ k: x.k, q: x.q, tab }))).slice(-30);
        d.aiQs = ['faith', 'insight', 'spouse'].flatMap(t => t === tab ? nowKeep.concat(add) : all.filter(x => x.tab === t));
        d.aiQn = Object.assign({}, d.aiQn, { [tab]: cnt + 1 }); qUsd = logCost(d, r, 'q-' + tab);
      });
      toast(`${TABL[tab]} 질문을 새로 만들었어요` + (qUsd != null ? ` · 약 ${won(qUsd)}` : ''));
    } catch (e) {
      delete qBusy[tab]; paintRegen();
      toast(e instanceof AiErr ? e.message : '새 질문을 만들지 못했어요. 잠시 뒤 다시 해 주세요.');
      if (!(e instanceof AiErr)) console.warn('AI 질문', e);
    }
  }

  /* ---------- 대화 붙여 넣기 → 할 일 정리 (2단계, v48) ----------
     오늘 화면 'AI 브리핑' 카드 밑 한 줄 → 시트: 붙여 넣기 아이콘(복사해 둔 글이 바로 들어감) → '할 일 정리'
     → 할 일 · 예상 시간 · 언제까지 목록. 고른 것만 오늘 · 내일 일정의 빈 시간에 넣어요 (자동으로 넣지 않음, 되돌리기 있음)
     · 붙여 넣은 글은 보내기만 하고 저장하지 않아요. 결과(목록)만 그날 기록(day.aiPaste)에 남아 다시 볼 수 있어요
     · 금액은 브리핑과 같은 곳(day.aiLog, kind 'todo')에 쌓여요 */
  const CATS = ['faith', 'work', 'meet', 'biz', 'growth', 'family', 'health', 'rest', 'life'];
  const WHEN = { today: '오늘', soon: '이번 주', later: '나중에' };
  const TSCHEMA = {
    type: 'object', additionalProperties: false, required: ['summary', 'tasks'],
    properties: {
      summary: { type: 'string', description: '대화를 정리한 요지와 지금 집중할 것 한두 문장 (80자 안팎)' },
      tasks: { type: 'array', description: '해야 할 일 1–10개, 중요한 순서', items: { type: 'object', additionalProperties: false, required: ['title', 'min', 'when', 'cat', 'note'], properties: {
        title: { type: 'string', description: '일정에 그대로 넣을 짧은 이름 (동사로 끝나게, 25자 안팎)' },
        min: { type: 'integer', description: '예상 소요 시간(분). 15분 단위, 15–240' },
        when: { type: 'string', enum: ['today', 'soon', 'later'] },
        cat: { type: 'string', enum: CATS },
        note: { type: 'string', description: '대화의 어느 부분에서 나온 일인지 · 무엇부터 할지 한 줄 (40자 안팎)' } } } }
    }
  };
  const TSYS = `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 안의 비서예요. 이 사람이 붙여 넣은 대화(주로 ChatGPT와 나눈 대화, 받은 메시지, 회의 메모)를 읽고, 대화 흐름을 정리해서 이 사람이 이제 해야 할 일을 제안해 주세요.
- 대화에 '할 일'로 적힌 것만 뽑지 말고, 고민 · 계획 · 아이디어 · 조언이 실제로 굴러가려면 이 사람이 다음에 무엇을 해야 하는지 구체적인 행동으로 바꿔 제안해요. (예: '투자 자료 다듬기' 조언 → '투자 자료 3쪽 숫자 고치기')
- 상대(ChatGPT · 다른 사람)가 할 일, 이미 끝난 일은 빼요. 큰 일은 바로 시작할 수 있는 크기(4시간 이하)로 나눠요.
- 예상 시간은 이 사람이 혼자 집중해서 하는 시간 기준으로 현실적으로, 15분 단위로.
- when: 마감이 오늘이거나 오늘 해야 다음이 풀리는 일 → today, 이번 주 안 → soon, 그 밖 → later.
- cat: 신앙 faith · 업무 work · 사업 · 디벨롭 biz · 공부 · 성장 growth · 가정 family · 건강 health · 휴식 rest · 생활 · 잡무 life.
- 오늘 계획과 겹치는 일은 이름을 맞춰 주고 메모에 '오늘 일정에 있음'이라고 적어요. 한국어로, 지어내지 마세요. 해야 할 일이 없으면 tasks 를 비워요.`;
  const TP = { busy: false, res: null, day: 'today', pick: {}, min: {}, img: null };
  const IMG_ICO = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 16l5-4.5 4 3.5 3-2.5 5 4"/><path d="M15.5 9.5h.01"/></svg>';
  // 사진을 긴 변 1600px JPEG 로 줄여 보내요 (토큰 · 시간 절약). 원본은 어디에도 저장하지 않음
  function loadImg(blob) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url); const du = cv.toDataURL('image/jpeg', 0.86); res({ url: du, data: du.split(',')[1], type: 'image/jpeg', w, h }); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  /* ---------- 일정 캡처 → 일정 등록 (v50) ----------
     다른 도구의 일정 화면을 캡처해 넣으면 AI가 날짜 · 시작 · 끝 · 제목을 읽어 목록으로 보여 줘요.
     고른 것만 그 날짜 · 시간 그대로 넣어요. 겹치는 시간표 블록(프리셋 · 반복으로 깔린 것, 안 끝낸 것)은 겹치는 만큼 줄이거나 비우고,
     직접 넣은 일정과 겹치면 그 항목은 처음에 고르지 않은 채로 '겹침'을 보여 줘요. 되돌리기 있음 */
  const SSCHEMA = {
    type: 'object', additionalProperties: false, required: ['items', 'note'],
    properties: {
      note: STR('읽으면서 확실하지 않았던 점 한 문장 (없으면 빈 글)'),
      items: { type: 'array', description: '사진에 보이는 일정 전부, 날짜 · 시간 순', items: { type: 'object', additionalProperties: false, required: ['date', 'start', 'end', 'title', 'cat', 'memo'], properties: {
        date: STR('YYYY-MM-DD'), start: STR('HH:MM (24시간)'), end: STR('HH:MM (24시간, 없으면 시작 + 1시간)'),
        title: STR('일정 이름 (사진의 이름 그대로, 회사 · 사람 이름은 정확히. 앞의 [내방] 같은 꼬리표는 이름 뒤에 괄호로)'),
        cat: { type: 'string', enum: CATS }, memo: STR('장소 · 종류 같은 짧은 메모 (없으면 빈 글)') } } }
    }
  };
  const SSYS = `일정 화면 캡처를 읽어 일정 목록으로 바꿔 주세요.
- 보이는 날짜 머리글 아래의 시간 · 제목을 모두 읽어요. 날짜에 연도가 없으면 '지금' 기준으로 가장 가까운 앞날로 정해요. 요일 · D-DAY 표시는 날짜 확인용이에요.
- 시간은 24시간 HH:MM. 오전 · 오후 표시를 지켜요. 끝 시간이 없으면 시작 + 1시간.
- 제목은 사진의 글자 그대로(회사 · 사람 이름 철자 정확히). [내방] [외근] 같은 꼬리표는 '제이드비젼 (내방)'처럼 뒤에 괄호로.
- cat: 미팅 · 업무는 work, 사업 · 디벨롭은 biz, 교회 · 예배는 faith, 가족은 family, 운동은 health, 그 밖은 life. 사용자가 덧붙인 말이 있으면 따라요.
- 잘린 줄이나 흐려서 확실하지 않은 글자는 지어내지 말고 note 에 적어요. 일정이 아닌 글(광고 · 메뉴)은 빼요.`;
  const PASTE_ICO = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V3.5h6V5M9 11h6M9 14.5h4"/></svg>';
  // 오늘 화면 카드 밑 한 줄 (AI 켜짐 · 오늘일 때만)
  A.aiPasteRow = function (T) {
    if (T !== D.today() || !cfg().on) return '';
    const last = st().days[T] && st().days[T].aiPaste;
    return `<div class="ai-paste"><button type="button" class="ai-paste-go" data-act="tp-open">${PASTE_ICO}<span>대화 · 일정 캡처 넣고 정리</span></button>${last && (last.tasks || last.items || []).length ? `<button type="button" class="ai-paste-last" data-act="tp-last">최근 ${(last.tasks || last.items).length}개</button>` : ''}</div>`;
  };
  const tpFoot = (a, b) => `<div class="sh-foot">${a}${b}</div>`;
  function tpInput(prev) {
    return `<div class="sh-head"><div><div class="dp-ttl"><h4>대화 · 캡처 넣기</h4><button type="button" class="dp-clip" data-tp="clip" aria-label="복사해 둔 글이나 캡처를 붙여 넣기" title="복사해 둔 글 · 캡처 붙여 넣기">${PASTE_ICO}</button><button type="button" class="dp-clip tp-imgbtn" data-tp="pickimg" aria-label="일정 캡처 사진 고르기" title="일정 캡처 사진 고르기">${IMG_ICO}</button><input type="file" accept="image/*" id="tp-file" hidden></div><p class="muted" style="margin-top:2px">대화는 붙여 넣기, 일정 캡처는 사진 아이콘으로 넣어요</p></div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
      <div class="tp-body">${TP.img ? `<div class="tp-img"><img src="${TP.img.url}" alt="넣은 일정 캡처"><div><b>일정 캡처</b><span class="muted">날짜 · 시간 · 제목을 읽어 일정으로 넣어요</span></div><button type="button" class="ibtn" data-tp="noimg" aria-label="캡처 빼기">${ICON.close}</button></div>` : ''}<textarea class="inp tp-t" id="tp-t" rows="${TP.img ? 3 : 9}" placeholder="${TP.img ? '덧붙일 말이 있으면 적어 주세요 (예: 모두 영업 미팅, 장소는 회사)' : 'ChatGPT와 나눈 대화, 받은 카톡 · 메일을 그대로 붙여 넣어 주세요. 해야 할 일과 걸릴 시간을 정리해 드려요.'}">${esc(prev || '')}</textarea>
      <p class="muted tp-note">붙여 넣은 글과 사진은 정리에만 쓰고 앱에 저장하지 않아요.</p></div>
      ${tpFoot('<button type="button" class="btn btn--line" data-act="close-sheet">취소</button>', `<button type="button" class="btn btn--primary" data-tp="run"${TP.img || (prev && prev.trim()) ? '' : ' disabled'}>${TP.busy ? '읽는 중…' : TP.img ? '일정 읽기' : '할 일 정리'}</button>`)}`;
  }
  const MINS = [15, 30, 45, 60, 90, 120, 180, 240];
  function tpResult(r) {
    const n = r.tasks.filter((x, i) => TP.pick[i]).length, total = r.tasks.reduce((a, x, i) => a + (TP.pick[i] ? (TP.min[i] || x.min) : 0), 0);
    const usd = r.usd;
    return `${sheetHead('할 일 정리', `${hm(r.at)}에 정리 · ${r.tasks.length}개${usd != null ? ' · 약 ' + won(usd) : ''}`)}
      <div class="tp-body">
        ${r.summary ? `<p class="ai-lead tp-sum">${esc(r.summary)}</p>` : ''}
        ${r.tasks.length ? `<ul class="tp-list">${r.tasks.map((x, i) => `<li class="tp-it" data-on="${!!TP.pick[i]}">
          <button type="button" class="chk" role="checkbox" aria-checked="${!!TP.pick[i]}" data-tp="pick" data-i="${i}" aria-label="${esc(x.title)} 고르기"></button>
          <div class="tp-txt"><b>${esc(x.title)}</b><span class="tp-meta">${x.added ? `<i class="tp-when" data-w="added">${x.added === D.today() ? '오늘' : '내일'} 일정에 넣음</i>` : `<i class="tp-when" data-w="${x.when}">${WHEN[x.when] || ''}</i>`}${x.note ? `<span>${esc(x.note)}</span>` : ''}</span></div>
          <select class="tp-min num" data-tp="min" data-i="${i}" aria-label="${esc(x.title)} 걸릴 시간">${MINS.concat(MINS.includes(TP.min[i] || x.min) ? [] : [TP.min[i] || x.min]).sort((a, b) => a - b).map(m => `<option value="${m}"${m === (TP.min[i] || x.min) ? ' selected' : ''}>${fmtDur(m)}</option>`).join('')}</select></li>`).join('')}</ul>
        <div class="tp-day"><span class="lbl">넣을 날</span><div class="seg" role="group" aria-label="넣을 날">${[['today', '오늘'], ['tomorrow', '내일']].map(([v, l]) => `<button type="button" data-tp="day" data-v="${v}" aria-pressed="${TP.day === v}">${l}</button>`).join('')}</div><span class="muted num tp-tot">${n ? `${n}개 · ${fmtDur(total)}` : '고른 일 없음'}</span></div>` : '<p class="muted">이 글에서는 해야 할 일을 찾지 못했어요.</p>'}
      </div>
      ${tpFoot('<button type="button" class="btn btn--line" data-tp="again">다시 붙여 넣기</button>', r.tasks.length ? `<button type="button" class="btn btn--primary" data-tp="add"${n ? '' : ' disabled'}>일정에 넣기</button>` : '<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button>')}`;
  }
  function tpSlot(day, len, from) {
    let m = from; const evs = day.events.filter(e => !e.cx).sort((a, b) => D.toMin(a.start) - D.toMin(b.start));
    for (const e of evs) { if (D.toMin(e.start) - m >= len) break; m = Math.max(m, D.toMin(e.end)); }
    return Math.min(m, 1440 - len);
  }
  function tpAdd(el) {
    const r = TP.res; if (!r) return;
    const T = D.today(), k = TP.day === 'tomorrow' ? D.addDays(T, 1) : T, b = snapshot(), s0 = st().settings;
    const start0 = Math.max(D.toMin(s0.dayStart || '06:00'), k === T ? Math.ceil(D.nowMin() / 15) * 15 : 0);
    const items = r.tasks.map((x, i) => ({ x, i })).filter(o => TP.pick[o.i]);
    // 고른 날 하루 끝(dayEnd) 안의 빈 시간에만 넣어요 (겹치게 넣지 않음). 자리가 없는 일은 목록에 남겨 두고 알려 줘요
    const endM = D.toMin(s0.dayEnd || '23:30');
    const put = [], left = [];
    commit(() => {
      const d = D.getDay(k);
      items.forEach(({ x, i }) => {
        const len = TP.min[i] || x.min || 30, m = tpSlot(d, len, start0);
        if (m + len > endM || m < start0) { left.push(i); return; }
        put.push(i);
        d.events.push(D.eventFrom({ title: x.title, start: D.fromMin(m), end: D.fromMin(m + len), cat: CATS.includes(x.cat) ? x.cat : 'life', pri: x.when === 'today' ? 1 : 2, memo: x.note || '' }, { t: 'ai' })); D.sortEv(d.events);
      });
      const dt = D.getDay(T); if (dt.aiPaste === r) put.forEach(i => { r.tasks[i].added = k; });
    });
    put.forEach(i => { TP.pick[i] = false; });
    if (!put.length) { toast(`${k === T ? '오늘' : '내일'} 일정에 빈 시간이 없어요. 시간표에서 자리를 비우거나 걸릴 시간을 줄여 주세요`, null, 6000); return; }
    closeSheet();
    toast(`${k === T ? '오늘' : '내일'} 일정 빈 시간에 ${put.length}개 넣었어요${left.length ? ` · ${left.length}개는 빈 시간이 없어요` : ''}`, () => restore(b), 7000);
  }
  async function tpRun(el) {
    const c = cfg(), key = getKey(c.provider), t = $('#tp-t', el), text = String(t && t.value || '').trim();
    if ((!text && !TP.img) || TP.busy) return;
    if (TP.img) return tpRunImg(el, text);
    if (!c.on) return askOn();
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (navigator.onLine === false) return toast('인터넷에 연결되면 정리할 수 있어요');
    TP.busy = true; const btn = $('[data-tp=run]', el); if (btn) { btn.disabled = true; btn.textContent = '정리하는 중…'; } t.readOnly = true;
    try {
      const T = D.today(), now = D.fromMin(D.nowMin());
      const input = [`지금: ${T} (${wd(T)}) ${now}`, String(c.about || '').trim() ? '## 나에 대한 소개\n' + cut(c.about, 3000) : '', planText(T, '오늘 계획'), '## 붙여 넣은 대화\n' + cut(text, 24000)].filter(Boolean).join('\n\n');
      const opt = { schema: TSCHEMA, effort: 'low', max: 6000, name: 'tasks' };
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), TSYS, input, opt) : await callClaude(key, modelOf(c), TSYS, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tasks = (Array.isArray(o.tasks) ? o.tasks : []).map(x => ({ title: cut(String(x && x.title || ''), 60), min: Math.min(480, Math.max(15, Math.round((+x.min || 30) / 15) * 15)), when: WHEN[x && x.when] ? x.when : 'soon', cat: CATS.includes(x && x.cat) ? x.cat : 'life', note: cut(String(x && x.note || ''), 80) })).filter(x => x.title).slice(0, 10);
      const res = { at: Date.now(), summary: cut(String(o.summary || ''), 120), tasks, usd: null };
      commit(() => { const d = D.getDay(T); res.usd = logCost(d, r, 'todo'); if (res.usd != null) res.usd = Math.round(res.usd * 1e6) / 1e6; d.aiPaste = res; }, { render: false });
      render();
      TP.busy = false; tpShow(res, true);
    } catch (e) {
      TP.busy = false; if (btn) { btn.disabled = false; btn.textContent = '할 일 정리'; } if (t) t.readOnly = false;
      toast(e instanceof AiErr ? e.message : '정리하지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof AiErr)) console.warn('AI 할 일', e);
    }
  }
  async function tpRunImg(el, text) {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) return askOn();
    if (!key) { closeSheet(); toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (navigator.onLine === false) return toast('인터넷에 연결되면 읽을 수 있어요');
    TP.busy = true; const btn = $('[data-tp=run]', el); if (btn) { btn.disabled = true; btn.textContent = '읽는 중…'; }
    try {
      const T = D.today();
      const input = [{ type: 'image', source: { type: 'base64', media_type: TP.img.type, data: TP.img.data } }, { type: 'text', text: `지금: ${T} (${wd(T)}) ${D.fromMin(D.nowMin())}${text ? '\n사용자가 덧붙인 말: ' + cut(text, 1000) : ''}\n이 캡처의 일정을 읽어 주세요.` }];
      const opt = { schema: SSCHEMA, effort: 'low', max: 6000, name: 'schedule' };
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), SSYS, input, opt) : await callClaude(key, modelOf(c), SSYS, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const hm2 = v => { const m = String(v || '').match(/^(\d{1,2}):(\d{2})/); return m && +m[1] < 25 && +m[2] < 60 ? D.pad(+m[1] % 24) + ':' + m[2] : ''; };
      const items = (Array.isArray(o.items) ? o.items : []).map(x => { const st0 = hm2(x && x.start); let en = hm2(x && x.end); if (st0 && (!en || D.toMin(en) <= D.toMin(st0))) en = D.fromMin(Math.min(1439, D.toMin(st0) + 60)); return { date: /^\d{4}-\d{2}-\d{2}$/.test(x && x.date) ? x.date : '', start: st0, end: en, title: cut(String(x && x.title || ''), 60), cat: CATS.includes(x && x.cat) ? x.cat : 'work', memo: cut(String(x && x.memo || ''), 80) }; }).filter(x => x.date && x.start && x.title).slice(0, 30);
      const res = { kind: 'sched', at: Date.now(), note: cut(String(o.note || ''), 140), items, usd: null };
      commit(() => { const d = D.getDay(T); res.usd = logCost(d, r, 'sched'); if (res.usd != null) res.usd = Math.round(res.usd * 1e6) / 1e6; d.aiPaste = res; }, { render: false });
      render(); TP.busy = false; TP.img = null; tpShow(res, true);
    } catch (e) {
      TP.busy = false; if (btn) { btn.disabled = false; btn.textContent = '일정 읽기'; }
      toast(e instanceof AiErr ? e.message : '캡처를 읽지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof AiErr)) console.warn('AI 캡처', e);
    }
  }
  // 그 날짜에서 겹치는 기존 일정: 줄이거나 비울 수 있는 시간표 블록(soft) / 그대로 둘 일정(hard)
  const softEv = e => e.src && (e.src.t === 'preset' || e.src.t === 'recurring') && !e.done;   // 시간표에서 자동으로 깔린 블록 (고정 표시여도 캡처 일정이 우선)
  function clashes(x) {
    const d = st().days[x.date]; if (!d) return { soft: [], hard: [] };
    const a = D.toMin(x.start), b = D.toMin(x.end), ov = d.events.filter(e => D.toMin(e.start) < b && a < D.toMin(e.end) && !(e.src && e.src.t === 'ai-cap' && e.title === x.title && e.start === x.start));
    const dup = d.events.some(e => e.title === x.title && e.start === x.start);
    return { soft: ov.filter(softEv), hard: ov.filter(e => !softEv(e)), dup };
  }
  function tpSched(r) {
    const n = r.items.filter((x, i) => TP.pick[i]).length;
    const byDate = {}; r.items.forEach((x, i) => (byDate[x.date] = byDate[x.date] || []).push(i));
    return `${sheetHead('일정 캡처 읽기', `${hm(r.at)}에 읽음 · ${r.items.length}개${r.usd != null ? ' · 약 ' + won(r.usd) : ''}`)}
      <div class="tp-body">
        ${r.note ? `<p class="muted tp-warn">${esc(r.note)}</p>` : ''}
        ${r.items.length ? Object.keys(byDate).sort().map(k => `<section class="tp-date"><h5>${esc(dateLabel(k))}</h5><ul class="tp-list">${byDate[k].map(i => { const x = r.items[i], c = clashes(x);
          const tag = x.added ? '<i class="tp-when" data-w="added">넣음</i>' : c.dup ? '<i class="tp-when">이미 있음</i>' : c.hard.length ? `<i class="tp-when" data-w="clash">겹침 · ${esc(cut(c.hard[0].title, 14))}</i>` : c.soft.length ? `<i class="tp-when">시간표 블록 ${c.soft.length}개 비움</i>` : '';
          return `<li class="tp-it" data-on="${!!TP.pick[i]}"><button type="button" class="chk" role="checkbox" aria-checked="${!!TP.pick[i]}" data-tp="pick" data-i="${i}" aria-label="${esc(x.title)} 고르기"></button>
          <div class="tp-txt"><b>${esc(x.title)}</b><span class="tp-meta">${tag}${x.memo ? `<span>${esc(x.memo)}</span>` : ''}</span></div><span class="tp-time num">${x.start}–${x.end}</span></li>`; }).join('')}</ul></section>`).join('') : '<p class="muted">사진에서 일정을 찾지 못했어요. 날짜와 시간이 보이게 다시 캡처해 주세요.</p>'}
      </div>
      ${tpFoot('<button type="button" class="btn btn--line" data-tp="again">다시 넣기</button>', r.items.length ? `<button type="button" class="btn btn--primary" data-tp="addsched"${n ? '' : ' disabled'}>${n ? n + '개 일정에 넣기' : '고른 일정 없음'}</button>` : '<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button>')}`;
  }
  function tpAddSched() {
    const r = TP.res; if (!r) return;
    const b = snapshot(), idx = r.items.map((x, i) => i).filter(i => TP.pick[i]);
    let trimmed = 0, removed = 0; const dates = new Set();
    commit(() => {
      idx.forEach(i => {
        const x = r.items[i], d = D.getDay(x.date), a = D.toMin(x.start), z = D.toMin(x.end);
        // 겹치는 시간표 블록: 다 덮이면 비우고, 한쪽만 겹치면 겹치는 만큼 줄이고, 가운데가 겹치면 긴 쪽을 남겨요
        d.events = d.events.filter(e => {
          if (!softEv(e)) return true;
          const s0 = D.toMin(e.start), e0 = D.toMin(e.end); if (!(s0 < z && a < e0)) return true;
          const left = a - s0, right = e0 - z;
          if (left < 15 && right < 15) { removed++; return false; }
          if (left >= right) { e.end = D.fromMin(a); } else { e.start = D.fromMin(z); }
          e.est = D.toMin(e.end) - D.toMin(e.start); trimmed++; return true;
        });
        d.events.push(D.eventFrom({ title: x.title, start: x.start, end: x.end, cat: x.cat, pri: 1, fixed: true, memo: x.memo }, { t: 'ai-cap' }));
        D.sortEv(d.events); x.added = true; dates.add(x.date);
      });
    });
    closeSheet();
    toast(`${dates.size}일에 일정 ${idx.length}개를 넣었어요${trimmed + removed ? ` · 겹치는 시간표 블록 ${trimmed + removed}개 정리` : ''}`, () => restore(b), 7000);
  }
  // 시트 하나에서 입력 ↔ 결과를 바꿔 그려요 (버튼은 data-tp 로 위임)
  function tpShow(res, fresh) {
    if (res.kind === 'sched') {
      if (fresh || TP.res !== res) { TP.res = res; TP.pick = {}; res.items.forEach((x, i) => { const c = clashes(x); TP.pick[i] = !x.added && !c.dup && !c.hard.length; }); }
      const sh0 = document.querySelector('.app-sheet.tp-sheet');
      if (sh0) { sh0.innerHTML = tpSched(res); return; }
      return openSheet(tpSched(res), tpMount);
    }
    if (fresh || TP.res !== res) { TP.res = res; TP.min = {}; TP.pick = {}; res.tasks.forEach((x, i) => { TP.pick[i] = !x.added && x.when === 'today'; }); if (!res.tasks.some((x, i) => TP.pick[i])) res.tasks.forEach((x, i) => { TP.pick[i] = !x.added && i < 3; }); }
    const sh = document.querySelector('.app-sheet.tp-sheet');
    if (sh) { sh.innerHTML = tpResult(res); return; }
    openSheet(tpResult(res), tpMount);
  }
  function tpMount(el) {
    el.classList.add('tp-sheet');
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-tp]'); if (!b || b.tagName === 'SELECT') return;
      const a = b.dataset.tp;
      if (a === 'clip') {
        const t = $('#tp-t', el), ok = $('[data-tp=run]', el), hint = m => { toast(m, null, 5000); t.focus(); };
        // 복사해 둔 게 캡처(이미지)면 일정 읽기로, 글이면 칸에 넣기
        if (navigator.clipboard && navigator.clipboard.read) {
          try { const its = await navigator.clipboard.read(); for (const it of its) { const ty = it.types.find(x => x.startsWith('image/')); if (ty) { TP.img = await loadImg(await it.getType(ty)); el.innerHTML = tpInput(t.value); return; } } } catch (er) { }
        }
        if (!navigator.clipboard || !navigator.clipboard.readText) return hint('여기서는 바로 붙일 수 없어요. 아래 칸을 길게 눌러 붙여 넣어 주세요');
        let v = ''; try { v = await navigator.clipboard.readText(); } catch (er) { return hint('붙여 넣기가 막혔어요. 아래 칸을 길게 눌러 붙여 넣어 주세요'); }
        if (!String(v || '').trim()) return hint('복사해 둔 글이 없어요. 대화를 복사한 뒤 다시 눌러 주세요');
        t.value = v.replace(/\r\n?/g, '\n'); t.scrollTop = 0; ok.disabled = false;
      }
      if (a === 'run') tpRun(el);
      if (a === 'again') { TP.img = null; el.innerHTML = tpInput(''); }
      if (a === 'pick') { TP.pick[b.dataset.i] = !TP.pick[b.dataset.i]; el.innerHTML = TP.res.kind === 'sched' ? tpSched(TP.res) : tpResult(TP.res); }
      if (a === 'addsched') tpAddSched();
      if (a === 'pickimg') $('#tp-file', el).click();
      if (a === 'noimg') { TP.img = null; const t0 = $('#tp-t', el); el.innerHTML = tpInput(t0 ? t0.value : ''); }
      if (a === 'day') { TP.day = b.dataset.v; el.innerHTML = tpResult(TP.res); }
      if (a === 'add') tpAdd(el);
    });
    el.addEventListener('change', async e => { if (e.target.id === 'tp-file' && e.target.files && e.target.files[0]) { try { const t0 = $('#tp-t', el); TP.img = await loadImg(e.target.files[0]); el.innerHTML = tpInput(t0 ? t0.value : ''); } catch (er) { toast('사진을 열지 못했어요'); } } });
    el.addEventListener('paste', async e => { const f = [...(e.clipboardData && e.clipboardData.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); try { const t0 = $('#tp-t', el); TP.img = await loadImg(f); el.innerHTML = tpInput(t0 ? t0.value : ''); } catch (er) { } } });
    el.addEventListener('change', e => { const s = e.target.closest('[data-tp=min]'); if (s) { TP.min[s.dataset.i] = +s.value; el.innerHTML = tpResult(TP.res); } });
    el.addEventListener('input', e => { if (e.target.id === 'tp-t') { const ok = $('[data-tp=run]', el); if (ok && !TP.busy) ok.disabled = !e.target.value.trim(); } });
  }
  function tpOpen() {
    const c = cfg(); TP.img = null;
    if (!c.on) return askOn();
    if (!getKey(c.provider)) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    openSheet(tpInput(''), tpMount);
  }

  /* ---------- 회고 탭별 AI 인사이트 (v52) ----------
     회고 탭(신앙 · 인사이트 · 배우자) 맨 아래 버튼 → 그 날짜 그 탭의 회고를 출발점으로 생각을 한 단계 더 깊고 넓게.
     1순위: 그 탭 회고(질문 + 답 · 오늘의 기록) / 2순위: 최근 묵상 · 통찰 · 중요한 대화 · 다른 탭 회고 · 지난 같은 탭 회고 · 이전 탭 인사이트 / 3순위: PERSONAL CONTEXT MASTER
     그 탭에 기록이 없으면 부르지 않아요. 결과는 그날 기록(day.tabIns[탭])에 저장, 금액은 day.aiLog(kind 'tab-<탭>') */
  const TABN = { faith: { en: 'FAITH INSIGHT', ko: '신앙' }, insight: { en: 'DEEP THINKING INSIGHT', ko: '인사이트' }, spouse: { en: 'RELATIONSHIP INSIGHT', ko: '배우자' } };
  const TAB_SEC = { faith: ['깊이 있는 신앙적 성찰', '말씀과 삶의 연결'], insight: ['생각의 확장', '다르게 바라보기', '발전 가능성'], spouse: ['내 마음에 대한 이해', '다른 관점', '사랑에 대한 성찰'] };
  const JQ_TAB = { grateful: 'faith', attitude: 'faith', valuable: 'insight', learned: 'insight', improve: 'insight', work: 'insight', fix: 'insight', concern: 'insight', spouseThx: 'spouse', spouse: 'spouse' };
  function tabOfKey(k, d) {
    if (/^(free|log)-/.test(k)) return k.slice(k.indexOf('-') + 1);
    const a = d && Array.isArray(d.aiQs) && d.aiQs.find(x => x.k === k); if (a) return a.tab;
    const q = [].concat(st().settings.journalQs || [], st().settings.journalQsGone || []).find(x => x && x.k === k);
    return q && q.tab ? q.tab : JQ_TAB[k] || 'insight';
  }
  // 그 날 그 탭의 질문 + 답 (테스트 글 제외)
  function tabQA(k, tab, n) {
    const d = st().days[k]; if (!d || !d.journal) return [];
    const j = d.journal;
    return Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && jStr(j[x]) && tabOfKey(x, d) === tab).map(x => [jLabel(x, d), keep(jStr(j[x]), n)]).filter(x => x[1]);
  }
  const tabHas = (k, tab) => tabQA(k, tab, 9999).length > 0;
  function tabInput(date, tab) {
    const s = st(), c = cfg(), P = [];
    P.push(`분석 대상: ${date} (${wd(date)}) · ${TABN[tab].ko} 탭 회고`);
    P.push(`# 1순위 · ${date} ${TABN[tab].ko} 회고 (질문 → 답)\n` + tabQA(date, tab, 3000).map(([q, a]) => `- (${q})\n  ${a}`).join('\n'));
    const R = [];
    const other = Object.keys(TABN).filter(t => t !== tab).map(t => { const qa = tabQA(date, t, 600); return qa.length ? `[${TABN[t].ko} 탭]\n` + qa.map(([q, a]) => `- (${q}) ${a}`).join('\n') : ''; }).filter(Boolean);
    if (other.length) R.push(`## 같은 날 다른 탭 회고 (현재 주제와 관련 있을 때만 참고)\n` + other.join('\n'));
    const dv = []; for (let i = 0; i <= 7; i++) { const k = D.addDays(date, -i); s.faith.devotions.filter(v => v.date === k).forEach(v => { const dl = devoLines(v).filter(x => !junk(x.replace(/^- [^:]*: /, ''))).map(x => cut(x, i ? 400 : 1200)); if (dl.length) dv.push(`- ${k}${v.passage ? ' (' + cut(v.passage, 60) + ')' : ''}\n  ` + dl.join('\n  ')); }); }
    if (dv.length) R.push('## 최근 묵상\n' + dv.join('\n'));
    const ins = s.growth.insights.filter(x => x.date <= date && x.date >= D.addDays(date, -14) && !junk(x.text)).slice(0, 8);
    if (ins.length) R.push('## 최근 개인 인사이트\n' + ins.map(x => `- ${x.date} ${cut(x.text, 400)}`).join('\n'));
    const tk = (s.talks || []).filter(t => t.date <= date && t.date >= D.addDays(date, -7) && !junk(t.text)).slice(0, 3);
    if (tk.length) R.push('## 중요한 대화\n' + tk.map(t => `- ${t.date} "${cut(t.title || '', 40)}": ${cut(t.text, 1200)}`).join('\n'));
    const past = []; for (let i = 1; i <= 21; i++) { const k = D.addDays(date, -i), qa = tabQA(k, tab, 350); if (qa.length) past.push(`- ${k}: ` + qa.map(([q, a]) => `(${q}) ${a}`).join(' / ')); }
    if (past.length) R.push(`## 지난 ${TABN[tab].ko} 회고 (최근 3주 · 유사한 고민 · 달라진 점을 찾을 때)\n` + past.slice(0, 12).join('\n'));
    const prev = []; for (let i = 1; i <= 30; i++) { const k = D.addDays(date, -i), x = s.days[k] && s.days[k].tabIns && s.days[k].tabIns[tab]; if (x && x.enough) prev.push(`- ${k}: ${cut(x.core, 120)}`); }
    if (prev.length) R.push(`## 이전 ${TABN[tab].ko} AI 인사이트 (되풀이 금지 · 발전시킬 때만)\n` + prev.slice(0, 6).join('\n'));
    P.push('# 2순위 · 관련된 다른 기록\n' + (R.join('\n\n') || '(없음)'));
    P.push(String(c.about || '').trim() ? '# 3순위 · PERSONAL CONTEXT MASTER (배경지식 · 그 안의 해석 가설은 정답이 아님)\n' + cut(c.about, 24000) : '# 3순위 · PERSONAL CONTEXT MASTER\n(비어 있음)');
    return P.join('\n\n');
  }
  const TSYS_COMMON = `당신은 'DAY BY DAY' 회고 페이지의 탭별 AI 인사이트예요. 이 기능은 요약이나 문장 정돈이 아니라, 이 사람이 기록한 생각을 출발점으로 그 생각을 한 단계 더 깊고 넓게 발전시키는 기능이에요. 이 사람은 이미 자기가 쓴 내용을 알아요. 재진술과 일반적인 조언은 최소로, 혼자서는 발견하기 어려웠던 의미와 관점을 주세요.

## 데이터
1순위: 이 날 이 탭의 회고(질문과 실제 답, 오늘의 기록). 2순위: 최근 묵상 · 개인 인사이트 · 중요한 대화 · 다른 탭 회고 · 지난 같은 탭 회고 · 이전 AI 분석 — 현재 주제를 더 깊이 이해하는 데 필요할 때만. 3순위: PERSONAL CONTEXT MASTER — 반드시 읽고 신앙관 · 성격 · 가치관 · 업무 배경 · 관계 태도 · 반복 고민 · 조언 선호를 해석에 실제로 써요. 다만 모든 것을 통제 · 인정 · 성취 욕구로 귀결시키지 마세요. 프로필은 배경이지 정답이 아니에요.

## 공통 원칙
- 기록을 그대로 반복하거나 바꿔 말하지 마세요. 근거가 필요할 때만 짧게 인용해요.
- 하나의 주제를 충분히 깊게. 여러 개의 피상적 분석보다 하나의 깊은 분석. 개수를 채우지 마세요.
- 탐색할 것: 생각 이면의 전제, 감정의 근본 이유, 서로 다른 고민의 공통점, 가치관과 행동 사이의 긴장, 다른 가능한 해석, 더 근본적인 질문, 고려하지 못한 가능성, 생각을 발전시킬 새 관점.
- 무조건 동의도, 문제 찾기식 비판도 하지 마세요. 이미 성숙하고 타당한 생각이면 왜 의미 있는지, 어디까지 확장할 수 있는지 설명해요.
- 기록된 사실 · 이 사람의 해석 · 알려진 성향 · 당신의 새 가설을 구분해요. 타인의 의도나 내면 동기를 확정하지 마세요.
- 일정 달성률 · 미완료 과업 · 집중 시간은 말하지 마세요. 불필요한 과제나 의무를 주지 마세요. 이전 AI 인사이트를 되풀이하지 마세요.
- 기록이 하나뿐이어도 의미가 있으면 깊이 분석해요. 단, 반복 패턴이 확인된 것처럼 말하지 마세요. 기록이 쌓였으면 과거와 교차해서 달라진 점 · 기존 해석에 맞지 않는 사례 · 새로 형성되는 가치관을 찾아요.
- 의미 있는 인사이트가 없으면 형식적인 결과를 만들지 말고 enough=false, core에 그렇다고 짧게 써요. 개인 컨텍스트만으로 그날 일어나지 않은 일이나 감정을 만들지 마세요.
- 성경 구절은 장절과 내용 설명만, 본문을 따옴표로 인용하거나 지어내지 마세요. 확인되지 않은 시장 정보나 통계를 사실처럼 쓰지 마세요.

## 품질 검증 (속으로)
재진술에 머물지 않았나 · 이 탭에 맞는 분석 방향인가 · 개인 컨텍스트를 필요한 만큼 썼나 · 새 관점이 있나 · 뻔한 조언은 없나 · 확인되지 않은 동기나 사실을 단정하지 않았나 · 이전 인사이트 반복은 없나 · 신앙 분석이 성경 문맥과 복음에 맞나 · 불필요한 과제가 없나 · 길이보다 내용의 질인가. 못 미치면 지우거나 다시 써요.

## 문체
자연스럽고 정돈된 한국어 존댓말, 깊고 논리적으로, 따뜻하지만 감성 과잉 없이. 칭찬 · 위로 · 자기계발 문구 · 단정적 심리 분석 · 감독하는 말투를 피해요.

${KO_STYLE}`;
  const TSYS_TAB = {
    faith: `## 이 탭: 신앙 — FAITH INSIGHT
역할: 신앙 고민 · 묵상 · 회고를 성경과 개혁주의 신학에 기반해 깊이 해석하는 성찰의 보조자. 신앙생활을 평가하거나 종교적 의무를 주는 관리자가 아니에요. 말씀과 삶의 연결점을 찾아 하나님 앞에서 마음과 생각을 더 깊이 돌아보게 도와요.
핵심 방향: 신앙적 주제의 본질 · 관련 본문의 본래 의미 · 현재 생각에서 확장하거나 분별할 부분 · 하나님의 주권 · 은혜 · 인간의 책임 · 성화와의 관계 · 노력이나 성과 중심으로 해석하고 있지 않은지 · 복음의 관점에서 새로 보기 · 이전 묵상과 현재 고민의 연결.
신학 기준: 성경의 최종 권위, 하나님의 주권과 섭리, 인간의 죄성과 유한성, 십자가와 구속, 오직 은혜 · 믿음 · 그리스도, 그리스도 안의 정체성, 칭의와 성화의 구분, 성령의 역사와 신자의 책임, 은혜의 방편(말씀 · 성례 · 기도), 하나님의 영광, 율법주의 · 자기 의 · 신앙적 성과주의 경계. 필요하면 웨스트민스터 신앙고백 · 소요리문답 · 하이델베르크 요리문답을 참고하되 성경과 같은 권위를 두지 않아요.
주의: 부정적 감정을 모두 죄로, 고민을 모두 교만 · 우상숭배로 귀결시키지 않기. 하나님의 구체적 뜻이나 사건의 목적 단정하지 않기. 순종을 수동성이나 무조건적 인내로 설명하지 않기. 구절을 문맥에서 떼지 않기. 묵상에 신학적으로 보완할 부분이 있으면 정직하게. 통독량 · 기도 시간을 성숙의 기준으로 삼지 않기. 회개/자기비난, 겸손/자기비하 구분. 은혜와 노력을 대립시키지 않기. '더 기도하고 묵상하라'로 끝내지 않기.
섹션(필요한 것만): '깊이 있는 신앙적 성찰'(생각을 성경적 · 신학적으로 확장), '말씀과 삶의 연결'(관련 본문을 문맥에 따라 설명하고 현재와 연결, ref에 장절).`,
    insight: `## 이 탭: 인사이트 — DEEP THINKING INSIGHT
역할: 사고를 확장하고 복잡한 문제의 본질을 발견하며 새로운 관점과 지적 자극을 주는 사고의 파트너. 심리 분석에 국한하지 않고 사업 · 전략 · 조직 · 인간관계 · 인생 방향 · 철학 · 독서 · 아이디어 등 기록한 주제에 맞춰 유연하게.
핵심 방향: 인사이트의 핵심 · 그 생각의 전제와 그 전제가 옳은지 · 생각하지 못한 다른 관점 · 개별 사례에서 일반 원리 · 다른 분야 개념과의 연결 · 발전시키면 생기는 가능성 · 문제 정의 자체를 바꿀 필요 · 업무와 삶에 적용할 의미.
방법(필요할 때): 근본 원인 분석, 구조적 사고, 전제 검증, 반대 관점, 다른 분야와의 개념 연결, 원인과 결과 재구성, 단기 현상과 장기 구조 구분, 이해관계자별 관점, 새로운 사업적 가능성, 기존 지식과 경험의 확장. 예: 'AI로 내 업무 가치가 줄어드는 것 같다' → 'AI 역량을 키우라'가 아니라 어떤 가치가 실제로 줄고 어떤 역량이 오히려 희소해지는지, 경험을 어떻게 재구성하고 역할을 새로 정의할 수 있는지.
주의: 모든 주제를 감정 · 심리 성향으로만 보지 않기. 업무 인사이트는 업무 구조와 시장 변화를 충분히. 근거 없는 주장 · 확인되지 않은 통계 금지. 자기계발 조언 반복 금지. 모든 생각을 실행 과제로 바꾸지 않기. 이미 아는 개념 설명에 머무르지 않기.
섹션(필요한 것만): '생각의 확장', '다르게 바라보기'(전제 검토 · 대안 관점), '발전 가능성'(업무 · 삶 · 새 아이디어에 주는 의미).`,
    spouse: `## 이 탭: 배우자 — RELATIONSHIP INSIGHT
역할: 배우자와의 관계를 더 깊이 이해하고 사랑 · 책임 · 존중으로 건강한 부부관계를 이루도록 돕는 성찰의 파트너. 배우자의 행동을 평가하거나 잘못을 찾지 않아요. 자신의 관점과 배우자의 가능한 관점을 함께 봐요.
핵심 방향: 관계에서 중요하게 여기는 가치 · 감정 이면의 기대와 필요 · 상대 행동에 붙인 해석과 사실의 구분 · 배우자 관점에서 다르게 느껴졌을 가능성 · 실제 관계의 문제인지 기대의 충돌인지 · 합리성과 공정성이 관계에서 작동하는 방식 · 긍정적 변화 · 성경적으로 사랑 · 섬김 · 책임 이해.
성경적 기준: 그리스도께서 교회를 사랑하신 것 같은 사랑, 서로 존중, 자기 유익만 구하지 않음, 진실과 온유, 책임과 섬김, 건강한 경계, 연약함 이해, 용서와 화해, 부부 공동체와 개인 인격 존중. 사랑은 효율 · 기여도 · 손익 · 보상으로만 설명할 수 없지만, 사랑과 희생을 이유로 일방적 요구나 건강하지 않은 관계를 정당화하지도 않아요.
긍정적 기록도 깊이: 사랑받는다고 느끼는 순간, 친밀감을 만드는 요소, 배우자의 어떤 점을 귀하게 여기는지, 함께한 시간의 의미, 달라진 관계 태도, 함께할 때의 정서적 안정. 문제가 없어도 사랑을 더 깊이 이해하게 도와요.
주의: 기록만으로 배우자의 성격 · 의도 단정 금지, 배우자 심리 진단 금지, 일방적으로 편들지 않기, 모든 갈등을 통제 욕구나 교만으로 해석하지 않기, 남편의 역할을 권위와 통제로 설명하지 않기, 문제가 없는데 개선점 만들지 않기, '대화하라 · 사과하라'로 끝내지 않기.
섹션(필요한 것만): '내 마음에 대한 이해', '다른 관점'(배우자의 가능한 관점 · 다른 해석), '사랑에 대한 성찰'(필요할 때 성경적 가치와 연결).`
  };
  const tabSchema = tab => ({
    type: 'object', additionalProperties: false, required: ['enough', 'core', 'sections', 'ref', 'refNote', 'ask', 'basis'],
    properties: {
      enough: { type: 'boolean' },
      core: STR('핵심 통찰 한 문장 (평서문, 쉬운 말, 50자 안팎)'),
      sections: { type: 'array', description: '필요한 섹션만, 순서대로', items: { type: 'object', additionalProperties: false, required: ['h', 'body'], properties: { h: { type: 'string', enum: TAB_SEC[tab] }, body: STR('충분히 깊게, 문단은 줄바꿈 · 문단마다 가장 중요한 구절 하나만 **굵게**(섹션 전체에서 1–3번), 다른 기호는 쓰지 않음') } } },
      ref: STR('함께 묵상할 말씀 장절 (신앙 · 관련 있을 때만, 없으면 빈 글)'), refNote: STR('그 말씀이 무엇에 대한 말씀인지 한 문장 (본문 인용 금지)'),
      ask: { type: 'array', items: { type: 'string' }, description: '더 깊이 생각해 볼 질문 1–2개' },
      basis: STR('분석 근거: 어떤 날짜의 어떤 기록 · 컨텍스트를 썼는지, 장기 패턴인지 현재 가설인지 한 문장')
    }
  });
  const tabBusy = {};
  A.aiTabBtn = function (date, tab) {
    if (!cfg().on || !TABN[tab]) return '';
    const x = st().days[date] && st().days[date].tabIns && st().days[date].tabIns[tab], on = tabBusy[date + tab];
    return `<div class="jq-tabai">${x ? `<button type="button" class="jq-tabai-card" data-act="ai-tab-open" data-date="${date}" data-tab="${tab}"><span class="ai-top">${SPARK}<span class="ai-lbl">${TABN[tab].ko} AI 인사이트</span><span class="ai-meta num">${hm(x.at)}</span></span><span class="ai-head">${esc(x.core)}</span></button>` : ''}
      <button type="button" class="jq-tabai-go${on ? ' is-busy' : ''}" data-act="ai-tab-run" data-date="${date}" data-tab="${tab}"${on ? ' disabled' : ''}>${SPARK}<span${on ? ` data-ai-since="${on}"` : ''}>${on ? '분석하는 중 · 0:00' : x ? '재생성' : `${TABN[tab].ko} 회고 전체 AI 인사이트`}</span>${on ? '<span class="jq-tabai-sub">보통 1–3분 · 앱을 나가면 끊겨요</span>' : ''}</button></div>`;
  };
  const paintTabBtn = (date, tab) => { const w = document.querySelector(`.jpane[data-pane="${tab}"] .jq-tabai`); if (w) w.outerHTML = A.aiTabBtn(date, tab); };
  async function runTab(date, tab, force) {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) return askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (tabBusy[date + tab]) return;
    A.jFlush && A.jFlush();
    if (!tabHas(date, tab)) return toast('아직 분석할 회고 기록이 없습니다.', null, 4000);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 분석할 수 있어요');
    const d0 = st().days[date], n = (d0 && d0.tabInsN && d0.tabInsN[tab]) || 0;
    if (!force && n >= 2) return confirmBox('또 분석할까요?', `이 날 ${TABN[tab].ko} 회고를 이미 ${n}번 분석했어요. 분석할 때마다 충전한 크레딧이 조금씩 쓰여요.`, '재생성', () => runTab(date, tab, true));
    tabBusy[date + tab] = Date.now(); paintTabBtn(date, tab);
    try {
      const opt = { schema: tabSchema(tab), effort: 'high', max: 16000, ms: 300000, name: 'tab_insight' };
      const sys = TSYS_COMMON + '\n\n' + TSYS_TAB[tab], input = tabInput(date, tab);
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), sys, input, opt) : await callClaude(key, modelOf(c), sys, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, ctx: String(c.about || '').trim().length, enough: o.enough !== false, core: tx(o.core) || '아직 새 인사이트를 찾을 만큼 기록이 쌓이지 않았어요.',
        sections: (Array.isArray(o.sections) ? o.sections : []).map(x => ({ h: tx(x && x.h), body: tx(x && x.body) })).filter(x => x.body).slice(0, 3), ref: tx(o.ref), refNote: tx(o.refNote), ask: strs(o.ask).slice(0, 2), basis: tx(o.basis) };
      delete tabBusy[date + tab];
      commit(() => { const d = D.getDay(date); const u = logCost(D.getDay(D.today()), r, 'tab-' + tab); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; const keepN = mine(d.tabIns && d.tabIns[tab]); if (keepN) res.ask2 = keepN; d.tabIns = Object.assign({}, d.tabIns, { [tab]: res }); d.tabInsN = Object.assign({}, d.tabInsN, { [tab]: n + 1 }); });
      openTab(date, tab);
    } catch (e) {
      delete tabBusy[date + tab]; paintTabBtn(date, tab);
      toast(e instanceof AiErr ? e.message : '분석하지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof AiErr)) console.warn('AI 탭 인사이트', e);
    }
  }
  function openTab(date, tab) {
    const x = st().days[date] && st().days[date].tabIns && st().days[date].tabIns[tab]; if (!x) return;
    openSheet(`${sheetHead(`${TABN[tab].ko} AI 인사이트`, `${dateLabel(date)} 회고 · ${hm(x.at)}에 만듦`)}
      <div class="ai-full">
        ${tabBody(tab, x)}
        ${askBlock(`tab|${date}|${tab}`)}
        <div class="ai-foot num"><p>${esc(PROV[x.provider] ? PROV[x.provider].co : '')} · ${esc(x.model || '')}${x.ctx ? ` · <span class="nw">개인 컨텍스트 ${x.ctx.toLocaleString('ko-KR')}자 반영</span>` : ''}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(x)}</div>
      </div>
      <div class="sh-foot">${copyBtn('tab', date, tab)}<button type="button" class="btn btn--line" data-act="ai-tab-rerun" data-date="${date}" data-tab="${tab}">재생성</button><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`, askMount);
  }
  function tabBody(tab, x) {
    const N = TABN[tab];
    return `<section class="ai-sec ai-today">${secH(N.en, '핵심 통찰')}<p class="ai-lead">${esc(x.core)}</p></section>
        ${(x.sections || []).map(s0 => `<section class="ai-sec"><h5 class="ai-h">${esc(s0.h)}</h5><div class="ai-p">${paras(s0.body)}</div>${tab === 'faith' && s0.h === '말씀과 삶의 연결' && x.ref ? `<div class="ai-verse"><span class="lbl">함께 묵상할 말씀</span><b>${esc(x.ref)}</b>${x.refNote ? `<p>${esc(x.refNote)}</p>` : ''}</div>` : ''}</section>`).join('')}
        ${x.ref && !(tab === 'faith' && (x.sections || []).some(s0 => s0.h === '말씀과 삶의 연결')) ? `<div class="ai-verse"><span class="lbl">함께 묵상할 말씀</span><b>${esc(x.ref)}</b>${x.refNote ? `<p>${esc(x.refNote)}</p>` : ''}</div>` : ''}
        ${(x.ask || []).length ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', tab === 'faith' ? '더 깊이 생각해 볼 질문' : '생각해 볼 질문')}${x.ask.map(q => `<p class="ai-q">${esc(q)}</p>`).join('')}</section>` : ''}
        ${x.basis ? `<p class="ai-basis">${esc(x.basis)}</p>` : ''}`;
  }

  /* ---------- 빠른 메모 AI 인사이트 (v107 → v108 시트로 깊게) ----------
     · 오늘 화면 '빠른 메모 · 아이디어'에서 저장한 메모 아래 작은 'AI 인사이트' 단추. 누를 때만 그 메모 하나로 부르고, 자동으로는 만들지 않아요(비용)
     · v108: 메모 아래 2–3줄로는 얕다는 의견 → 결과는 아래에서 올라오는 시트로 깊게(핵심 한 줄 · 맥락 다시 보기 · 숨은 전제 · 다르게 보기 · 다음 한 걸음 · 질문 2개).
       메모 아래에는 핵심 한 줄만 미리 보여 주고, 누르면 시트가 열려요
     · 저장: 메모 자체(note.ai) → 동기화 · 다른 기기에서도 보임. 금액은 그날 day.aiLog(kind 'memo') → 이번 달 금액 · AI 비용 화면에 함께 잡혀요
     · v111: 사용자가 준 기준으로 메모 전용 프롬프트만 교체 (다른 AI 기능 · 공통 프롬프트는 그대로)
       → 미리보기(50–100자, 요약이 아닌 가장 가치 있는 통찰) · 핵심 통찰(3–5문단, 400–700자 · 복합적이면 900자) · 생각해 볼 질문 1개(단순 기록이면 생략)
       → '깊게 다시 만들기'는 같은 기준에 800–1,200자 · 이전 분석에 없던 새 관점 · 더 넓은 과거 기록
     · 보내는 것: 그 메모 · 최근 메모 · 최근 개인 인사이트 · 개인 컨텍스트 앞부분 (깊게는 더 긴 기간 + 이전 분석) */
  const MSCHEMA = { type: 'object', additionalProperties: false, required: ['preview', 'body', 'question'], properties: {
    preview: STR('목록 미리보기: 메모의 요약이 아니라 AI가 발견한 가장 가치 있는 통찰 한두 문장 (50–100자, 평서문, 기호 없음)'),
    body: STR('핵심 통찰: 자연스럽게 이어지는 문단들 (문단 사이 빈 줄). 가장 중요한 통찰 1–2개만 **굵게**. 소제목 · 목록 기호 · 인사말 · 서론 · 맺음말 없음'),
    question: STR('생각해 볼 질문 1개 (한 문장, 물음표로 끝남). 의미 있는 질문이 어려운 단순 기록이면 빈 글')
  } };
  const MSYS = deep => `당신은 사용자의 생각을 한 단계 발전시키는 지적 사유의 파트너입니다.
사용자가 작성한 메모를 읽고, 그 생각에 대한 깊이 있는 해석과 객관적인 피드백, 새로운 관점을 제공하세요.
단순히 사용자가 작성한 내용을 정리하거나 공감하는 것이 아니라, 사용자 혼자 생각했을 때 발견하기 어려웠던 지점을 발견하도록 돕는 것이 목적입니다.
사용자는 개혁주의 신학을 지향하는 그리스도인이며, 자신이 쓴 메모 내용을 이미 알고 있습니다.

## 분석 기준
A. 생각의 본질
- 사용자가 실제로 고민하거나 탐구하고 있는 핵심은 무엇인가?
- 표면적으로 드러난 문제와 본질적인 문제는 어떻게 다른가?
- 사용자의 생각에는 어떤 전제와 가치 판단이 포함되어 있는가?

B. 객관적 피드백
- 사용자의 생각에서 타당한 부분은 무엇이며, 왜 타당한가?
- 놓치고 있는 관점이나 고려해야 할 변수가 있는가?
- 개인의 문제와 외부 환경 및 구조의 문제를 구분할 필요가 있는가?

C. 새로운 통찰
- 사용자가 직접 언급하지 않은 새로운 관점을 제시한다.
- 유사해 보이지만 구분해야 하는 개념을 발견한다.
- 문제의 인과관계나 구조를 보다 깊이 있게 설명한다.
- 기존 생각을 발전시킬 수 있는 새로운 판단 기준을 제시한다.

D. 사고의 확장
- 이 생각을 발전시키면 어떤 결론에 도달할 수 있는가?
- 다른 관점에서 바라보면 무엇이 달라지는가?
- 지금의 고민을 더 정확하게 이해하기 위해 무엇을 구분해야 하는가?

위 네 가지 기준을 기계적으로 나열하지 말고, 메모의 성격에 따라 필요한 분석을 선별하여 자연스러운 문장으로 구성합니다.

## 분석 시 유의사항
- 원문 요약보다 새로운 통찰에 더 많은 비중을 둡니다. 메모를 읽는 것만으로 얻을 수 있는 내용이라면 충분한 인사이트가 아닙니다.
- 사용자의 생각에 무조건 동조하거나 무조건 반박하지 않습니다.
- 모든 고민을 인정 욕구, 통제 욕구, 교만 등의 심리적 문제로 귀결하지 않습니다.
- 확인되지 않은 타인의 의도나 사용자의 내면을 단정하지 않습니다.
- 사용자의 권한과 현실적인 제약을 고려하지 않은 해결책을 제시하지 않습니다.
- 관련된 과거 기록이 있다면 자연스럽게 참고하되, 억지로 연결하지 않습니다.
- 사업적 메모에는 사업적 통찰을, 관계에 관한 메모에는 관계적 통찰을 제공하는 등 메모의 성격에 맞게 분석합니다.
- 신앙적 맥락이 있는 경우 개혁주의적 관점을 반영하되, 현실적인 문제를 신앙적 당위로 덮지 않습니다.
- 모든 메모에 교훈이나 행동 지침을 부여하려 하지 않습니다.
- 추상적인 위로나 자기계발서에서 흔히 볼 수 있는 조언은 최소화합니다.

## 출력 형식
- preview (목록 미리보기): 50–100자 내외. 메모의 요약이 아니라 AI가 발견한 가장 가치 있는 통찰을 보여 줍니다.
${deep ? `- body (핵심 통찰 · 깊게 다시 만들기): 권장 분량 800–1,200자. 자연스럽게 이어지는 4–6개 문단.
  · 이전 분석(입력에 있음)의 단순한 분량 확장이 아니라, 이전 분석에 없던 새로운 관점을 더합니다. 이전 분석의 문장을 되풀이하지 않습니다.
  · 복합적인 원인과 구조를 분석합니다.
  · 사용자의 생각이 가진 타당성과 한계를 함께 분석합니다.
  · 관련 과거 기록이 있으면 어떤 날짜의 어떤 기록인지 짚으며 연결합니다(억지로 연결하지 않음).
  · 보다 깊이 있는 판단 기준을 제공합니다.` : `- body (핵심 통찰): 권장 분량 400–700자, 복합적인 고민이면 900자까지. 자연스럽게 이어지는 3–5개 문단.`}
  · 가장 중요한 통찰 1–2개만 **굵게** 표시합니다.
  · 인사말 · 서론 · 맺음말은 생략합니다. 소제목과 목록 기호는 쓰지 않습니다.
  · 단순한 메모에는 억지로 분량을 늘리지 않습니다.
- question (생각해 볼 질문): 핵심 통찰과 연결되는 질문 1개. 행동을 요구하기보다 사고를 확장하고 자기 생각을 분별하도록 돕습니다. 정해진 답으로 유도하는 질문은 피합니다. 의미 있는 질문을 만들기 어려운 단순 기록이면 빈 글로 둡니다.

## 품질 기준
읽은 사용자가 다음을 경험해야 합니다: 막연하게 느끼던 것을 명확하게 이해하게 됨 · 생각하지 못했던 관점을 발견함 · 자기 판단이 타당한 이유 또는 부족한 이유를 이해함 · 이 문제를 더 깊이 생각해 보고 싶어짐.

${KO_STYLE}`;
  function memoInput(date, n, deep) {
    const s = st(), c = cfg(), P = [], md = deep ? 21 : 7, id = deep ? 30 : 14;
    P.push(`# 이 메모 (${date} ${wd(date)}요일 ${n.at || ''}${n.type === 'idea' ? ' · 아이디어' : n.type === 'insight' ? ' · 통찰' : ''})\n${cut(n.text, 3000)}`);
    const R = [];
    const mem = []; for (let i = 0; i <= md; i++) { const k = D.addDays(date, -i), d = s.days[k]; ((d && d.notes) || []).forEach(x => { if (x.id !== n.id && !junk(x.text)) mem.push(`- ${k} ${x.at || ''} ${cut(x.text, 240)}`); }); }
    if (mem.length) R.push(`## 최근 ${md}일 다른 메모\n` + mem.slice(0, deep ? 24 : 14).join('\n'));
    const ins = ((s.growth && s.growth.insights) || []).filter(x => x.date <= date && x.date >= D.addDays(date, -id) && !junk(x.text)).slice(0, deep ? 10 : 6);
    if (ins.length) R.push(`## 최근 ${id}일 개인 인사이트\n` + ins.map(x => `- ${x.date} ${cut(x.text, 300)}`).join('\n'));
    if (R.length) P.push('# 관련된 과거 기록 (관련 있을 때만 참고)\n' + R.join('\n\n'));
    const old = deep && n.ai ? plain([n.ai.preview, n.ai.body || n.ai.core || n.ai.insight, ...((n.ai.sections || []).map(x => x.body))].filter(Boolean).join('\n')) : '';
    if (old) P.push('# 이전 분석 (되풀이 금지 · 여기에 없던 새 관점을 더할 것)\n' + cut(old, 3000));
    if (String(c.about || '').trim()) P.push('# 개인 컨텍스트 (배경지식 · 그 안의 해석은 정답이 아님)\n' + cut(c.about, 8000));
    return P.join('\n\n');
  }
  const memoBusy = {};
  const memoOf = (date, id) => { const d = st().days[date]; return d && (d.notes || []).find(x => x.id === id); };
  const memoCore = x => String(x.preview || x.core || x.insight || '').split(/\n+/)[0].replace(/\*\*/g, '');   // v107 짧은 결과(insight)도 그대로 보여요
  A.aiMemo = function (date, n) {
    if (!cfg().on || !n || !n.id) return '';
    const on = memoBusy[n.id], x = n.ai, at = `data-date="${date}" data-id="${n.id}"`;
    if (on) return `<div class="mai-w" data-id="${n.id}"><span class="mai-go is-busy" role="status">${SPARK}<span data-mai-since="${on}">생각 정리 중 · ${since(on)}</span><small>보통 30초–1분</small></span></div>`;
    if (!x) return `<div class="mai-w" data-id="${n.id}"><button type="button" class="mai-go" data-act="ai-memo-run" ${at}>${SPARK}<span>AI 인사이트</span></button></div>`;
    // v112: 시안대로 · 메모에서 이어지는 선 + 옅은 그라데이션 카드 · 머리줄 오른쪽에 '재생성' · '자세히' · 가는 흰 선 아래 미리보기
    return `<div class="mai-w" data-id="${n.id}"><div class="mai" data-act="ai-memo-open" ${at}>
      <div class="mai-h">${SPARK}<span class="mai-l">AI insight</span><span class="mai-m num">${hm(x.at)}</span><span class="mai-bs"><button type="button" class="mai-b" data-act="ai-memo-re" ${at}>재생성</button><button type="button" class="mai-b mai-b--on" data-act="ai-memo-open" ${at}>자세히</button></span></div>
      <p class="mai-core">${esc(memoCore(x))}</p></div></div>`;
  };
  const paintMemo = (date, id) => { const w = document.querySelector(`.mai-w[data-id="${id}"]`), n = memoOf(date, id); if (w && n) w.outerHTML = A.aiMemo(date, n); };
  setInterval(() => { document.querySelectorAll('[data-mai-since]').forEach(el => { el.textContent = '생각 정리 중 · ' + since(+el.dataset.maiSince); }); }, 1000);
  function memoBody(x) {
    if (x.v === 3) return `<section class="ai-sec ai-today">${secH(x.deep ? 'DEEP MEMO INSIGHT' : 'MEMO INSIGHT', '핵심 통찰')}<div class="ai-p">${paras(x.body)}</div></section>
      ${x.question ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}<p class="ai-q">${esc(x.question)}</p></section>` : ''}`;
    if (!x.sections) return `<section class="ai-sec ai-today">${secH('MEMO INSIGHT', '핵심 통찰')}<div class="ai-p">${paras(x.insight || '')}</div></section>${x.question ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}<p class="ai-q">${esc(x.question)}</p></section>` : ''}`;
    return `<section class="ai-sec ai-today">${secH('MEMO INSIGHT', '핵심 통찰')}<p class="ai-lead">${esc(x.core)}</p></section>
      ${(x.sections || []).map(s0 => `<section class="ai-sec"><h5 class="ai-h">${esc(s0.h)}</h5><div class="ai-p">${paras(s0.body)}</div></section>`).join('')}
      ${(x.ask || []).length ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}${x.ask.map(q => `<p class="ai-q">${esc(q)}</p>`).join('')}</section>` : ''}`;
  }
  function memoText(date, id) {
    const n = memoOf(date, id), x = n && n.ai; if (!x) return '';
    if (x.v === 3) return [`메모 AI 인사이트 · ${dateLabel(date)} · ${hm(x.at)}`, '[메모]\n' + n.text, txtSec('핵심 통찰', x.body), x.question ? txtSec('생각해 볼 질문', x.question) : ''].filter(Boolean).join('\n\n');
    if (!x.sections) return [`메모 AI 인사이트 · ${dateLabel(date)}`, '[메모]\n' + n.text, plain(x.insight), x.question ? txtSec('생각해 볼 질문', x.question) : ''].filter(Boolean).join('\n\n');
    return [`메모 AI 인사이트 · ${dateLabel(date)} · ${hm(x.at)}`, '[메모]\n' + n.text, txtSec('핵심 통찰', x.core), ...x.sections.map(s0 => txtSec(s0.h, s0.body)), txtSec('생각해 볼 질문', (x.ask || []).map(q => '- ' + q).join('\n'))].filter(Boolean).join('\n\n');
  }
  function openMemo(date, id) {
    const n = memoOf(date, id), x = n && n.ai; if (!x) return;
    openSheet(`${sheetHead('메모 AI 인사이트', `${dateLabel(date)} ${esc(n.at || '')} 메모 · ${hm(x.at)}에 만듦`)}
      <div class="ai-full">
        <blockquote class="mai-quote">${esc(n.text)}</blockquote>
        ${memoBody(x)}
        ${askBlock(`memo|${date}|${id}`)}
        <div class="ai-foot num"><p>${esc(PROV[x.provider] ? PROV[x.provider].co : '')} · ${esc(x.model || '')}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(x)}</div>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line ai-copy" data-act="ai-memo-copy" data-date="${date}" data-id="${id}" aria-label="인사이트 전체 복사" title="전체 복사">${COPY_ICO}</button><button type="button" class="btn btn--line" data-act="ai-memo-run" data-date="${date}" data-id="${id}" data-again="1">깊게 다시 만들기</button><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`, askMount);
  }
  async function runMemo(date, id, again, force) {
    const c = cfg(), key = getKey(c.provider), n = memoOf(date, id);
    if (!n) return;
    if (!c.on) return askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (memoBusy[id]) return;
    if (junk(n.text)) return toast('메모가 너무 짧아서 인사이트를 만들기 어려워요', null, 4000);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (!force && again) return confirmBox('깊게 다시 만들까요?', '지금 인사이트에 없던 관점으로 더 길게(800–1,200자) 새로 써요. 지금 것은 새 것으로 바뀌고, 크레딧이 조금 더(백~이백 원) 쓰여요.', '깊게 다시 만들기', () => runMemo(date, id, true, true));
    if (!force && Math.round(spentMonth() * fxOf()) >= capWon()) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${capWon().toLocaleString('ko-KR')}을 넘었어요. 그래도 이 메모 하나만 만들까요? (백 원 안팎)`, '그래도 만들기', () => runMemo(date, id, again, true));
    closeSheet();
    memoBusy[id] = Date.now(); paintMemo(date, id);
    try {
      const deep = !!again, opt = { schema: MSCHEMA, effort: 'high', max: 16000, ms: 300000, name: 'memo_insight' };
      const input = memoInput(date, n, deep), sys = MSYS(deep);
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), sys, input, opt) : await callClaude(key, modelOf(c), sys, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { v: 3, deep, at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, ctx: String(c.about || '').trim().length, preview: tx(o.preview).replace(/\*\*/g, ''), body: tx(o.body), question: tx(o.question), of: cut(n.text, 80) };
      if (!res.preview) res.preview = plain(res.body).split(/\n+/)[0].slice(0, 100);
      if (!res.body) throw new AiErr('답이 비어 있었어요. 다시 해 주세요.');
      delete memoBusy[id];
      commit(() => { const u = logCost(D.getDay(D.today()), r, 'memo'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; const m = (D.getDay(date).notes || []).find(x => x.id === id); if (m) { const keepN = mine(m.ai); if (keepN) res.ask2 = keepN; m.ai = res; } });
      openMemo(date, id);
    } catch (e) {
      delete memoBusy[id]; paintMemo(date, id);
      toast(e instanceof AiErr ? e.message : '만들지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(e instanceof AiErr)) console.warn('메모 AI 인사이트', e);
    }
  }

  /* ---------- 회고 글마다 AI 인사이트 (v179) ----------
     · 탭 전체를 묶은 분석 대신, 적은 글 하나(매일 질문 · 오늘의 질문 답, 오늘의 기록 한 건)마다 작은 'AI 인사이트' 단추. 누를 때만 그 글 하나로 불러요(비용)
     · 질문 답: 펼친 칸 아래(지우기 · 접기 줄)에 단추 → 만들면 글 칸 바로 아래에 미리보기 카드. 접힌 칸에는 질문 끝에 작은 별
     · 오늘의 기록: 기록 아래에 단추 · 카드 (메모 인사이트와 같은 모양)
     · 저장: 질문 답은 day.jIns[칸] · 오늘의 기록은 그 기록(x.ai) → 동기화. 금액은 오늘 day.aiLog(kind 'entry')
     · 보내는 것: 그 글 · 같은 날 같은 탭의 다른 글 · 같은 질문의 지난 답(오늘의 기록은 최근 기록) · 탭에 맞는 최근 기록(묵상 · 개인 인사이트) · 개인 컨텍스트 앞부분 */
  const entBusy = {};
  function entOf(date, key) {
    const d = st().days[date], j = (d && d.journal) || {};
    if (key.startsWith('L:')) {
      const id = key.slice(2);
      for (const t of Object.keys(TABN)) { const it = (Array.isArray(j['log-' + t]) ? j['log-' + t] : []).find(x => x && x.id === id); if (it) return { log: true, tab: t, q: '오늘의 기록', text: String(it.t || '').trim(), at: it.at, x: it.ai, item: it }; }
      return null;
    }
    const v = j[key];
    return { log: false, tab: tabOfKey(key, d), q: jLabel(key, d).replace(/ \(AI 질문\)$/, ''), text: typeof v === 'string' ? v.trim() : '', x: d && d.jIns && d.jIns[key] };
  }
  A.aiEntryHas = (date, key) => { const e = cfg().on && entOf(date, key); return !!(e && e.x && e.text); };
  A.aiEntry = function (date, key) {
    if (!cfg().on) return '';
    const e = entOf(date, key), bk = date + '|' + key, on = entBusy[bk], at = `data-date="${date}" data-key="${esc(key)}"`, w = c => `<div class="eai-w" data-key="${esc(key)}">${c}</div>`;
    if (!e) return w('');
    if (on) return w(`<span class="mai-go is-busy" role="status">${SPARK}<span data-mai-since="${on}">생각 정리 중 · ${since(on)}</span><small>보통 30초–1분</small></span>`);
    if (!e.x || !e.text) return w(`<button type="button" class="mai-go" data-act="ai-ent-run" ${at} aria-label="이 글 AI 인사이트">${SPARK}<span>AI 인사이트</span></button>`);
    return w(`<div class="mai" data-act="ai-ent-open" ${at}>
      <div class="mai-h">${SPARK}<span class="mai-l">AI insight</span><span class="mai-m num">${hm(e.x.at)}</span><span class="mai-bs"><button type="button" class="mai-b" data-act="ai-ent-re" ${at}>재생성</button><button type="button" class="mai-b mai-b--on" data-act="ai-ent-open" ${at}>자세히</button></span></div>
      <p class="mai-core">${esc(memoCore(e.x))}</p></div>`);
  };
  const paintEnt = (date, key) => { document.querySelectorAll(`.eai-w[data-key="${CSS.escape(key)}"]`).forEach(w => { w.outerHTML = A.aiEntry(date, key); }); };
  const ESYS = tab => `당신은 'DAY BY DAY' 회고 페이지에서, 사용자가 적은 글 한 편을 읽고 그 생각을 한 단계 더 깊고 넓게 발전시키는 사유의 파트너예요.
탭 전체를 묶어 분석하는 것이 아니라 지금 이 글 하나에 집중해요. 요약이나 문장 정돈이 아니라, 혼자서는 발견하기 어려웠던 의미와 관점을 주세요.
사용자는 개혁주의 신학을 지향하는 그리스도인이며, 자기가 쓴 내용을 이미 알고 있어요.

## 원칙
- 글을 그대로 반복하거나 바꿔 말하지 마세요. 근거가 필요할 때만 짧게 인용해요.
- 이 글에서 가장 의미 있는 하나를 충분히 깊게. 여러 개의 피상적 분석보다 하나의 깊은 분석.
- 탐색할 것: 생각 이면의 전제, 감정의 근본 이유, 가치관과 행동 사이의 긴장, 다른 가능한 해석, 더 근본적인 질문, 생각을 발전시킬 새 관점.
- 무조건 동의도, 문제 찾기식 비판도 하지 마세요. 이미 성숙하고 타당한 생각이면 왜 의미 있는지, 어디까지 확장할 수 있는지 설명해요.
- 같은 날 다른 글 · 지난 기록은 이 글을 더 깊이 이해하는 데 필요할 때만 참고하고, 억지로 연결하지 마세요. 기록 하나로 반복 패턴이 확인된 것처럼 말하지 마세요.
- 기록된 사실 · 이 사람의 해석 · 당신의 새 가설을 구분해요. 타인의 의도나 내면 동기를 확정하지 마세요.
- 일정 달성률 · 미완료 과업은 말하지 마세요. 불필요한 과제나 의무를 주지 마세요. 이전 분석이 있으면 되풀이하지 마세요.
- 성경 구절은 장절과 내용 설명만, 본문을 따옴표로 인용하거나 지어내지 마세요.
- 글이 아주 짧거나 단순한 기록이면 억지로 늘리지 말고 짧게 써요.

${TSYS_TAB[tab].split('\n').filter(l => !/^섹션/.test(l)).join('\n')}

## 출력 형식
- preview (미리보기): 50–100자. 글의 요약이 아니라 발견한 가장 가치 있는 통찰.
- body (핵심 통찰): 권장 300–600자, 자연스럽게 이어지는 2–4개 문단(문단 사이 빈 줄). 가장 중요한 통찰 1–2개만 **굵게**. 소제목 · 목록 기호 · 인사말 · 서론 · 맺음말 없음. 말씀을 연결할 때는 장절을 문장 안에.
- question (생각해 볼 질문): 핵심 통찰과 이어지는 질문 1개. 정해진 답으로 유도하지 않기. 단순 기록이면 빈 글.

${KO_STYLE}`;
  function entInput(date, key, e) {
    const s = st(), c = cfg(), d = s.days[date], j = d.journal, P = [], R = [];
    P.push(`# 이 글 (${date} ${wd(date)}요일 · ${TABN[e.tab].ko} 회고${e.log ? ' · 오늘의 기록' + (e.at ? ' ' + jAt(e.at) : '') : ''})\n${e.log ? '' : `질문: ${e.q}\n답: `}${cut(e.text, 3000)}`);
    const same = [];
    Object.keys(j).forEach(x => { if (x === key || x === 'savedAt' || x === 'via' || /^(?:free|log)-/.test(x) || typeof j[x] !== 'string' || tabOfKey(x, d) !== e.tab) return; const a = keep(j[x], 400); if (a) same.push(`- (${jLabel(x, d)}) ${a}`); });
    (Array.isArray(j['log-' + e.tab]) ? j['log-' + e.tab] : []).forEach(x => { if (x && x.id !== key.slice(2)) { const a = keep(x.t, 400); if (a) same.push(`- (오늘의 기록${x.at ? ' ' + jAt(x.at) : ''}) ${a}`); } });
    if (same.length) R.push(`## 같은 날 ${TABN[e.tab].ko} 탭의 다른 글\n` + same.slice(0, 10).join('\n'));
    const past = [];
    for (let i = 1; i <= 21; i++) {
      const k = D.addDays(date, -i), pj = s.days[k] && s.days[k].journal; if (!pj) continue;
      if (!e.log) { const a = keep(pj[key], 300); if (a) past.push(`- ${k}: ${a}`); }
      else if (i <= 7) (Array.isArray(pj['log-' + e.tab]) ? pj['log-' + e.tab] : []).forEach(x => { const a = x && keep(x.t, 240); if (a) past.push(`- ${k}: ${a}`); });
    }
    if (past.length) R.push((e.log ? `## 최근 7일 ${TABN[e.tab].ko} 오늘의 기록` : `## 같은 질문의 지난 답 (최근 3주)`) + '\n' + past.slice(0, 10).join('\n'));
    if (e.tab === 'faith') { const dv = []; for (let i = 0; i <= 3; i++) { const k = D.addDays(date, -i); (s.faith.devotions || []).filter(v => v.date === k).forEach(v => { const dl = devoLines(v).map(x => cut(x, 400)); if (dl.length) dv.push(`- ${k}${v.passage ? ' (' + cut(v.passage, 60) + ')' : ''}\n  ` + dl.join('\n  ')); }); } if (dv.length) R.push('## 최근 묵상\n' + dv.join('\n')); }
    if (e.tab === 'insight') { const ins = ((s.growth && s.growth.insights) || []).filter(x => x.date <= date && x.date >= D.addDays(date, -14) && !junk(x.text)).slice(0, 6); if (ins.length) R.push('## 최근 개인 인사이트\n' + ins.map(x => `- ${x.date} ${cut(x.text, 300)}`).join('\n')); }
    if (R.length) P.push('# 관련된 다른 기록 (관련 있을 때만 참고)\n' + R.join('\n\n'));
    if (e.x) P.push('# 이전 분석 (되풀이 금지 · 여기에 없던 새 관점으로)\n' + cut(plain([e.x.preview, e.x.body].filter(Boolean).join('\n')), 2000));
    if (String(c.about || '').trim()) P.push('# 개인 컨텍스트 (배경지식 · 그 안의 해석은 정답이 아님)\n' + cut(c.about, 8000));
    return P.join('\n\n');
  }
  function entBody(x) {
    return `<section class="ai-sec ai-today">${secH('ENTRY INSIGHT', '핵심 통찰')}<div class="ai-p">${paras(x.body)}</div></section>
      ${x.question ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}<p class="ai-q">${esc(x.question)}</p></section>` : ''}`;
  }
  function entText(date, key) {
    const e = entOf(date, key), x = e && e.x; if (!x) return '';
    return [`${TABN[e.tab].ko} 회고 글 AI 인사이트 · ${dateLabel(date)} · ${hm(x.at)}`, `[${e.q}]\n${e.text}`, txtSec('핵심 통찰', x.body), x.question ? txtSec('생각해 볼 질문', x.question) : ''].filter(Boolean).join('\n\n');
  }
  function openEnt(date, key) {
    const e = entOf(date, key), x = e && e.x; if (!x) return;
    const at = `data-date="${date}" data-key="${esc(key)}"`;
    openSheet(`${sheetHead('AI 인사이트', `${dateLabel(date)} ${TABN[e.tab].ko} 회고 · ${hm(x.at)}에 만듦`)}
      <div class="ai-full">
        <blockquote class="mai-quote eai-quote" data-q="${esc(e.q)}">${esc(e.text)}</blockquote>
        ${entBody(x)}
        ${askBlock(`ent|${date}|${key}`)}
        <div class="ai-foot num"><p>${esc(PROV[x.provider] ? PROV[x.provider].co : '')} · ${esc(x.model || '')}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(x)}</div>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line ai-copy" data-act="ai-ent-copy" ${at} aria-label="인사이트 전체 복사" title="전체 복사">${COPY_ICO}</button><button type="button" class="btn btn--line" data-act="ai-ent-re" ${at}>재생성</button><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`, askMount);
  }
  async function runEnt(date, key, force) {
    const c = cfg(), k0 = getKey(c.provider), bk = date + '|' + key;
    if (!c.on) return askOn();
    if (!k0) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (entBusy[bk]) return;
    A.jFlush && A.jFlush();
    const e = entOf(date, key);
    if (!e || !e.text || junk(e.text)) return toast('글이 너무 짧아서 인사이트를 만들기 어려워요', null, 4000);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (!force && Math.round(spentMonth() * fxOf()) >= capWon()) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${capWon().toLocaleString('ko-KR')}을 넘었어요. 그래도 이 글 하나만 만들까요? (백 원 안팎)`, '그래도 만들기', () => runEnt(date, key, true));
    closeSheet();
    entBusy[bk] = Date.now(); paintEnt(date, key);
    try {
      const opt = { schema: MSCHEMA, effort: 'high', max: 12000, ms: 300000, name: 'entry_insight' };
      const input = entInput(date, key, e), sys = ESYS(e.tab);
      const r = c.provider === 'gpt' ? await callGPT(k0, modelOf(c), sys, input, opt) : await callClaude(k0, modelOf(c), sys, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (er) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim();
      const res = { v: 3, at: Date.now(), model: r.model, provider: c.provider, usage: r.usage, ctx: String(c.about || '').trim().length, preview: tx(o.preview).replace(/\*\*/g, ''), body: tx(o.body), question: tx(o.question), of: cut(e.text, 80) };
      if (!res.preview) res.preview = plain(res.body).split(/\n+/)[0].slice(0, 100);
      if (!res.body) throw new AiErr('답이 비어 있었어요. 다시 해 주세요.');
      delete entBusy[bk];
      commit(() => {
        const u = logCost(D.getDay(D.today()), r, 'entry'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6;
        const d = D.getDay(date), j = d.journal || {};
        if (key.startsWith('L:')) { const it = (Array.isArray(j['log-' + e.tab]) ? j['log-' + e.tab] : []).find(x => x && x.id === key.slice(2)); if (it) { const keepN = mine(it.ai); if (keepN) res.ask2 = keepN; it.ai = res; } }
        else { const keepN = mine(d.jIns && d.jIns[key]); if (keepN) res.ask2 = keepN; d.jIns = Object.assign({}, d.jIns, { [key]: res }); }
      });
      paintEnt(date, key); A.jInsMark && A.jInsMark(key);
      openEnt(date, key);
    } catch (er) {
      delete entBusy[bk]; paintEnt(date, key);
      toast(er instanceof AiErr ? er.message : '만들지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(er instanceof AiErr)) console.warn('회고 글 AI 인사이트', er);
    }
  }

  /* ---------- 더 질문하기 (v184): 인사이트 시트에서 대화를 이어 가기 ----------
     · 메모 · 회고 글 · 회고 전체 인사이트 시트의 '생각해 볼 질문' 아래, 금액 위. 궁금한 점이나 그 질문에 대한 내 생각을 적어 보내면
       (v237) 적은 글은 AI 없이 그대로 남고, 글 아래 'AI 답 받기'를 누를 때만 AI가 답해요. 재생성해도 답 없는 내 글은 남아요
       AI가 원래 글 · 인사이트 · 앞선 대화를 이어받아 답해요. 누를 때만 부르고, 주고받은 것은 그 인사이트(x.ask2)에 쌓여 동기화돼요
     · 인사이트를 재생성하면 새 인사이트라 대화도 새로 시작돼요
     · 비용: 앞선 대화는 최근 6번까지만 다시 보내요(길어질수록 읽는 양이 늘어서). 답마다 그 금액을 작게 · aiLog kind 'ask'
     · 참조(ref): 'memo|날짜|메모id' · 'ent|날짜|칸' · 'tab|날짜|탭' */
  const askBusy = {}, askDraft = {};
  function askGet(ref) {
    const [k, date, id] = ref.split('|'), d = st().days[date];
    if (k === 'memo') { const n = memoOf(date, id); return n && n.ai ? { x: n.ai, ctx: memoText(date, id), tab: '' } : null; }
    if (k === 'ent') { const e = entOf(date, id); return e && e.x ? { x: e.x, ctx: entText(date, id), tab: e.tab } : null; }
    if (k === 'tab') { const x = d && d.tabIns && d.tabIns[id]; return x ? { x, ctx: `[${dateLabel(date)} ${TABN[id].ko} 회고]\n` + tabQA(date, id, 1500).map(([q, a]) => `- (${q}) ${a}`).join('\n') + '\n\n' + insightText('tab', date, id), tab: id } : null; }
    return null;
  }
  function askSet(ref, fn) {   // commit 안에서: 그 인사이트를 찾아 고쳐요
    const [k, date, id] = ref.split('|'), d = D.getDay(date);
    if (k === 'memo') { const n = (d.notes || []).find(x => x.id === id); if (n && n.ai) fn(n.ai); }
    else if (k === 'ent') { if (id.startsWith('L:')) { const j = d.journal || {}; Object.keys(TABN).forEach(t => { const it = (Array.isArray(j['log-' + t]) ? j['log-' + t] : []).find(x => x && x.id === id.slice(2)); if (it && it.ai) fn(it.ai); }); } else if (d.jIns && d.jIns[id]) fn(d.jIns[id]); }
    else if (k === 'tab') { if (d.tabIns && d.tabIns[id]) fn(d.tabIns[id]); }
  }
  const ASK_SEND = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 12.5V2M2.5 6.5 7 2l4.5 4.5"/></svg>';
  const ASK_AI = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.5 7.3 4.7 11.5 6 7.3 7.3 6 11.5 4.7 7.3 0.5 6 4.7 4.7Z"/></svg>';
  function askBlock(ref) {
    const g = askGet(ref); if (!g || !cfg().on) return '';
    const list = Array.isArray(g.x.ask2) ? g.x.ask2 : [], on = askBusy[ref];
    const item = m => {
      const busy = on && on.at === m.at, ans = String(m.a || '').trim();
      const foot = ans ? `<p class="ask2-m num">${hm(m.aAt || m.at)}${m.usd != null ? ' · ' + won(m.usd) : ''}</p>`
        : busy ? `<p class="ask2-wait" role="status">${SPARK}<span data-mai-since="${on.t}">생각 정리 중 · ${since(on.t)}</span></p>`
        : `<p class="ask2-m ask2-own"><span class="num">${hm(m.at)} · 남김</span><button type="button" class="ask2-ai" data-act="ai-ask2-run" data-ref="${esc(ref)}" data-at="${m.at}"${on ? ' disabled' : ''}>${ASK_AI}<span>AI 답 받기</span></button></p>`;
      return `<div class="ask2-it"><p class="ask2-q">${esc(m.q)}</p>${ans ? `<div class="ai-p ask2-a">${paras(ans)}</div>` : ''}${foot}</div>`;
    };
    return `<section class="ai-sec ai-ask2" data-ref="${esc(ref)}">${secH('MY THOUGHTS', '내 생각 · 더 질문하기')}
      ${list.map(item).join('')}
      <div class="ask2-in"><textarea class="ask2-ta" rows="1" data-ref="${esc(ref)}" placeholder="${list.length ? '이어서 적기' : '위 질문에 대한 내 생각이나 궁금한 점'}" aria-label="내 생각 적기">${esc(askDraft[ref] || '')}</textarea>
        <button type="button" class="ask2-go" data-act="ai-ask2" data-ref="${esc(ref)}" aria-label="남기기">${ASK_SEND}</button></div>
      <p class="ask2-hint">적은 글은 그대로 남아요 · AI 답은 'AI 답 받기'를 누를 때만 (한 번에 수십 원)</p></section>`;
  }
  const mine = x => { const L = x && Array.isArray(x.ask2) ? x.ask2.filter(m => m && !String(m.a || '').trim()) : []; return L.length ? L : null; };   // 재생성해도 AI 답이 없는 내 글은 남겨요
  // 남기기: AI 를 부르지 않고 글만 저장 (v237)
  function saveAsk(ref) {
    const t = document.querySelector(`.ask2-ta[data-ref="${CSS.escape(ref)}"]`), q = String((t && t.value) || askDraft[ref] || '').trim();
    if (!q) { if (t) t.focus(); return toast('남길 내용을 적어 주세요'); }
    if (!askGet(ref)) return;
    commit(() => askSet(ref, x => { x.ask2 = (Array.isArray(x.ask2) ? x.ask2 : []).concat([{ q, at: Date.now() }]).slice(-30); }));
    askDraft[ref] = ''; askPaint(ref);
  }
  const askPaint = ref => { const w = document.querySelector(`.ai-ask2[data-ref="${CSS.escape(ref)}"]`); if (w) { w.outerHTML = askBlock(ref); const t = document.querySelector(`.ask2-ta[data-ref="${CSS.escape(ref)}"]`); if (t) askGrow(t); } };
  const askGrow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; };
  document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('.ask2-ta')) { askDraft[t.dataset.ref] = t.value; askGrow(t); } });
  const askMount = sh => { sh._onClose = A.kbFit ? A.kbFit(sh) : null; };
  const ASYS = tab => `당신은 'DAY BY DAY'에서 사용자의 글을 읽고 AI 인사이트를 전한 사유의 파트너예요. 사용자가 그 인사이트를 읽고 더 묻거나, 인사이트의 '생각해 볼 질문'에 자기 생각을 적었어요. 대화를 이어 답해요.
사용자는 개혁주의 신학을 지향하는 그리스도인이에요.

## 원칙
- 지금 물은 것에 바로 답해요. 앞선 인사이트를 되풀이하거나 요약하지 말고, 그 위에서 한 걸음 더 나아가요.
- 사용자가 자기 생각을 적었으면 그 생각의 타당한 점과 더 볼 점을 정직하게. 무조건 동의도, 문제 찾기식 비판도 하지 않아요.
- 기록된 사실 · 이 사람의 해석 · 당신의 가설을 구분해요. 타인의 의도나 내면 동기를 확정하지 않아요.
- 성경 구절은 장절과 내용 설명만, 본문을 따옴표로 인용하거나 지어내지 않아요.
- 불필요한 과제나 의무를 주지 않아요. 모르면 모른다고 해요.
${tab && TSYS_TAB[tab] ? '\n' + TSYS_TAB[tab].split('\n').filter(l => !/^섹션/.test(l)).join('\n') + '\n' : ''}
## 출력
- answer: 자연스럽게 이어지는 1–3개 문단(문단 사이 빈 줄), 권장 200–500자. 가장 중요한 한 구절만 **굵게**. 소제목 · 목록 기호 · 인사말 · 맺음말 없음. 짧게 물으면 짧게.

${KO_STYLE}`;
  const ASCHEMA = { type: 'object', additionalProperties: false, required: ['answer'], properties: { answer: STR('답 (문단 사이 빈 줄, 가장 중요한 구절 하나만 **굵게**)') } };
  // AI 답 받기: 남긴 글 하나(at)에 답해요. 그 앞의 글 · 답이 앞선 대화로 함께 가요
  async function runAsk(ref, at, force) {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) return askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (askBusy[ref]) return;
    if (navigator.onLine === false) return toast('인터넷에 연결되면 AI 답을 받을 수 있어요');
    const g = askGet(ref); if (!g) return;
    const all = Array.isArray(g.x.ask2) ? g.x.ask2 : [], i = all.findIndex(m => m && m.at === at); if (i < 0) return;
    const q = String(all[i].q || '').trim(); if (!q) return;
    if (!force && Math.round(spentMonth() * fxOf()) >= capWon()) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${capWon().toLocaleString('ko-KR')}을 넘었어요. 그래도 이 글 하나만 답을 받을까요? (수십 원)`, '그래도 받기', () => runAsk(ref, at, true));
    askBusy[ref] = { at, t: Date.now() }; askPaint(ref);
    try {
      const prev = all.slice(0, i).slice(-6);
      const P = ['# 원래 글과 AI 인사이트\n' + cut(plain(g.ctx), 6000)];
      if (prev.length) P.push('# 앞선 대화\n' + prev.map(m => `사용자: ${cut(m.q, 800)}` + (String(m.a || '').trim() ? `\nAI: ${cut(plain(m.a), 1200)}` : '')).join('\n\n'));
      P.push('# 지금 물은 것 (질문이거나, 인사이트를 읽고 적은 자기 생각)\n' + cut(q, 2000));
      if (String(c.about || '').trim()) P.push('# 개인 컨텍스트 (배경지식 · 그 안의 해석은 정답이 아님)\n' + cut(c.about, 4000));
      const opt = { schema: ASCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'ask_more' };
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), ASYS(g.tab), P.join('\n\n'), opt) : await callClaude(key, modelOf(c), ASYS(g.tab), P.join('\n\n'), false, opt);
      let o; try { o = JSON.parse(r.text); } catch (er) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const a = String(o.answer || '').trim(); if (!a) throw new AiErr('답이 비어 있었어요. 다시 해 주세요.');
      delete askBusy[ref];
      commit(() => { const u = logCost(D.getDay(D.today()), r, 'ask'); askSet(ref, x => { const m = (Array.isArray(x.ask2) ? x.ask2 : []).find(y => y && y.at === at); if (m) Object.assign(m, { a, aAt: Date.now(), model: r.model, usd: u == null ? null : Math.round(u * 1e6) / 1e6 }); }); });
      askPaint(ref);
    } catch (er) {
      delete askBusy[ref]; askPaint(ref);
      toast(er instanceof AiErr ? er.message : '답하지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(er instanceof AiErr)) console.warn('AI 답 받기', er);
    }
  }

  // 아침 자동: 그날 처음 열 때 한 번. 클라우드 동기화가 끝난 뒤(다른 기기가 이미 만들었으면 그걸 보여 줌)
  function autoTry(T, n = 0) {
    if (T !== D.today() || AI.busy || document.hidden || (A.dayOn && A.dayOn())) return;   // v89: DAY OPEN 이 아침 인사이트를 대신해요
    const settling = Date.now() - AI.boot < 3500 || S.status === 'busy';
    if (settling && n < 15) { setTimeout(() => autoTry(T, n + 1), 1500); return; }
    const d = st().days[T]; if (d && d.brief) return;
    // 어젯밤 '오늘의 분석'이 있으면 아침에 또 부르지 않고 그걸 오늘 카드로 이어 받아요 (같은 날을 두 번 분석하지 않게 · 비용 1회)
    const Y = D.addDays(T, -1), yn = st().days[Y] && st().days[Y].night;
    if (yn) { commit(() => { const t = D.getDay(T); if (t.brief) return; t.brief = Object.assign({}, yn, { fromNight: Y }); delete t.brief.qs; delete t.brief.usd; setQs(t, yn.qs || [], yn.at); }); return; }
    makeBrief(false);
  }
  // 마감 시각이 지나고 앱이 열려 있으면(또는 그 뒤 처음 열면) 그날 한 번. 이미 했거나 끊겼으면 다시 부르지 않아요
  function nightTry(T, n = 0) {
    const c = cfg(), d = st().days[T];
    if (T !== D.today() || !c.on || !c.auto || !getKey(c.provider) || AI.busy || document.hidden || AI.nightTried[T] || (d && d.night) || D.nowMin() < endMin() || (A.dayOn && A.dayOn())) return;   // v89: DAY CLOSE 가 대신해요
    const settling = Date.now() - AI.boot < 3500 || S.status === 'busy';
    if (settling && n < 15) { setTimeout(() => nightTry(T, n + 1), 1500); return; }
    const d2 = st().days[T]; if (d2 && d2.night) return;
    makeBrief(false, false, true);
  }
  // 하루 마감 줄 오른쪽 '오늘의 분석' 단추: 마감 전 흐리게 · 분석 중 · 끝나면 진하게(누르면 결과)
  A.nightBtn = function (T) {
    if (A.dayOn && A.dayOn()) return '';   // v89: 오늘 카드의 DAY CLOSE 줄이 대신해요
    const c = cfg(), isT = T === D.today(), d = st().days[T], n = d && d.night;
    if (!isT && !n) return '';
    if (isT && !c.on && !n) return '';
    if (isT && !n) setTimeout(() => nightTry(T), 0);
    const ico = SPARK.replace('ai-ico', 'ai-ico nb-ico');
    if (n) return `<button type="button" class="nightbtn" data-s="on" data-act="ai-night-open" data-date="${T}">${ico}<span>${isT ? '오늘의 분석' : '그날의 분석'}</span></button>`;
    if (AI.busy && AI.night) return `<span class="nightbtn" data-s="busy" role="status">${ico}<span>분석하는 중</span></span>`;
    return `<button type="button" class="nightbtn" data-s="off" data-act="ai-night-wait" aria-disabled="true">${ico}<span>오늘의 분석</span></button>`;
  };

  /* ---------- 오늘 화면 카드 ---------- */
  const hm = ts => { const d = new Date(ts), h = d.getHours(), m = d.getMinutes(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + D.pad(m); };
  // 회고 화면이 부름: 그날의 AI 질문 [{k, q, tab}] (AI 를 꺼도 이미 답을 적은 질문은 계속 보여요)
  A.aiQs = function (date) {
    const d = st().days[date]; if (!d || !Array.isArray(d.aiQs)) return [];
    const j = d.journal || {};
    const pk = d.aiPick || {};   // 고른 질문도 AI 를 꺼도 남아요 (그날 답할 수 있게)
    return cfg().on ? d.aiQs : d.aiQs.filter(x => x.k === pk[x.tab] || String(j[x.k] || '').trim());
  };
  A.aiCard = function (T) {
    if (A.dayCard) { const x = A.dayCard(T); if (x != null) return x; }   // v89: DAY OPEN · CLOSE 카드 (켜져 있거나 그날 결과가 있으면)
    const c = cfg(), isT = T === D.today(), d = st().days[T], b = d && d.brief;
    if (!isT && !b) return '';
    if (isT && c.on && c.auto && !b && !AI.busy && !AI.err && !AI.tried[T] && getKey(c.provider) && D.nowMin() >= 240) { AI.tried[T] = true; setTimeout(() => autoTry(T), 0); }
    const go = (lbl, act) => `<button type="button" class="ai-go" data-act="${act}">${lbl}</button>`;
    let meta = '', head = '', side = '', main = 'ai-open', cls = '';
    if (isT && AI.busy && !AI.night) { meta = '분석하는 중 · ' + since(AI.at || Date.now()); head = '묵상과 회고를 깊이 읽고 있어요… 보통 1–3분'; cls = ' is-busy'; main = ''; }
    else if (b) { meta = `${b.fromNight ? '어젯밤 오늘의 분석 · ' : ''}${hm(b.at)} · ${PROV[b.provider] ? PROV[b.provider].label : 'AI'}`; head = esc(b.headline); side = '<span class="ai-chev" aria-hidden="true">' + ICON.right.replace('ico24', 'ico24 s16') + '</span>'; if (isT && AI.err) meta += ' · 새로 만들지 못함'; }
    else if (!c.on) { head = '켜면 매일 아침 묵상과 회고를 읽고, 혼자서는 놓치기 쉬운 연결점과 관점을 찾아 드려요.'; side = go('켜기', 'ai-prefs'); main = 'ai-prefs'; cls = ' is-off'; }
    else if (!getKey(c.provider)) { head = `이 기기에 ${PROV[c.provider].label} 키를 넣으면 시작해요.`; side = go('키 넣기', 'ai-prefs'); main = 'ai-prefs'; cls = ' is-off'; }
    else if (AI.err) { meta = '만들지 못했어요 · 눌러서 설정 보기'; head = esc(AI.err); side = go('다시', 'ai-run'); main = 'ai-prefs'; cls = ' is-err'; }
    else { head = c.auto && D.nowMin() < 240 ? '새벽 4시가 지나면 앱을 열 때 만들어 드려요.' : '아직 오늘의 인사이트가 없어요. 지금 바로 받을 수 있어요.'; side = go('지금 분석', 'ai-run'); main = ''; }
    const top = `<span class="ai-top">${SPARK}<span class="ai-lbl">AI 인사이트</span>${meta ? `<span class="ai-meta num"${cls === ' is-busy' ? ` data-ai-since="${AI.at || Date.now()}"` : ''}>${meta}</span>` : ''}</span>`;
    const inner = `${top}<span class="ai-head">${head}</span>${cls === ' is-busy' ? '<i class="ai-bar" aria-hidden="true"></i><span class="ai-note">다른 탭은 봐도 돼요 · 앱을 나가거나 화면을 끄면 끊겨요</span>' : ''}`;
    return `<section class="ai-card${cls}" aria-label="AI 인사이트" aria-busy="${isT && AI.busy && !AI.night}">${main ? `<button type="button" class="ai-main" data-act="${main}" data-date="${T}">${inner}</button>` : `<div class="ai-main">${inner}</div>`}${side}</section>`;
  };

  /* ---------- 자세히 보기 (시트) ---------- */
  const LBL = { morning: ['어제 돌아보기', '오늘 제안'], day: ['돌아보기', '남은 오늘 제안'], evening: ['오늘 돌아보기', '내일 제안'] };
  // AI 본문 (v87): 줄마다 문단 + 가벼운 마크다운. '**굵게**' → 핵심 구절 강조 · '### 소제목' · '- 목록' · '1. 목록' · '> 인용' · '---' 가는 선
  //   줄 전체가 **…** 이면 핵심 한 줄(ai-key)로 크게. 짝이 안 맞는 ** 는 지워요
  const inl = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*\*/g, '');
  const paras = t => {
    const out = []; let list = null;
    const flush = () => { if (list) { out.push(`<${list.t} class="ai-ul${list.t === 'ol' ? ' ai-ol' : ''}">${list.a.map(x => `<li>${inl(x)}</li>`).join('')}</${list.t}>`); list = null; } };
    String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).forEach(x => {
      let m;
      if ((m = /^(?:[-*•·]|\d{1,2}[.)])\s+(.+)$/.exec(x)) && !/^\*\*/.test(x)) { const tt = /^\d/.test(x) ? 'ol' : 'ul'; if (!list || list.t !== tt) { flush(); list = { t: tt, a: [] }; } list.a.push(m[1]); return; }
      flush();
      if (/^([-*_])\1{2,}$/.test(x)) out.push('<hr class="ai-hr">');
      else if ((m = /^#{1,6}\s+(.+)$/.exec(x))) out.push(`<h6 class="ai-sub">${inl(m[1].replace(/\*\*/g, ''))}</h6>`);
      else if ((m = /^>\s?(.+)$/.exec(x))) out.push(`<blockquote class="ai-bq">${inl(m[1])}</blockquote>`);
      else if ((m = /^\*\*([^*]+)\*\*[.。]?$/.exec(x))) out.push(`<p class="ai-key">${esc(m[1])}</p>`);
      else out.push(`<p>${inl(x)}</p>`);
    });
    flush(); return out.join('');
  };
  const plain = t => String(t || '').replace(/\*\*/g, '');
  const secH = (en, ko) => `<h5 class="ai-h"><span class="ai-en">${en}</span>${ko}</h5>`;
  /* ---------- 인사이트 복사 (v54): 시트 아래 작은 복사 아이콘 → 전체 글을 그대로 붙여 넣기 좋은 글로 ---------- */
  const COPY_ICO = '<svg class="ico24" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 3.5v-1h-8v8h1"/></svg>';
  const copyBtn = (k, date, tab) => `<button type="button" class="btn btn--line ai-copy" data-act="ai-copy" data-k="${k}" data-date="${date}"${tab ? ` data-tab="${tab}"` : ''} aria-label="인사이트 전체 복사" title="전체 복사">${COPY_ICO}</button>`;
  const txtSec = (h, body) => body ? `[${h}]\n${plain(body)}` : '';
  function insightText(k, date, tab) {
    const d = st().days[date]; if (!d) return '';
    const head = (t, at) => `${t} · ${dateLabel(date)}${at ? ' · ' + hm(at) : ''}`;
    if (k === 'tab') {
      const x = d.tabIns && d.tabIns[tab]; if (!x) return '';
      const qh = tab === 'faith' ? '더 깊이 생각해 볼 질문' : '생각해 볼 질문';
      return [head(`${TABN[tab].ko} 회고 AI 인사이트`, x.at), txtSec('핵심 통찰', x.core), ...x.sections.map(s0 => txtSec(s0.h, s0.body)),
        x.ref ? txtSec('함께 묵상할 말씀', x.ref + (x.refNote ? '\n' + x.refNote : '')) : '', txtSec(qh, x.ask.map(q => '- ' + q).join('\n')), x.basis].filter(Boolean).join('\n\n');
    }
    const b = k === 'night' ? d.night : d.brief; if (!b) return '';
    if (b.v !== 2) { const L = LBL[b.mode] || LBL.morning, li = a => (a || []).map(x => '- ' + x).join('\n');
      return [head('AI 브리핑', b.at), b.headline, txtSec(L[0], b.review), txtSec('눈에 띄는 흐름', li(b.flow)), txtSec('놓치고 있는 것', li(b.missed)), txtSec(L[1], li(b.suggest))].filter(Boolean).join('\n\n'); }
    const bi = b.bible, li = a => (a || []).map(x => '- ' + x).join('\n');
    return [head(k === 'night' ? '오늘의 분석' : 'AI 인사이트', b.at), txtSec('오늘의 핵심 통찰', b.insight),
      txtSec('깊이 있는 분석', (b.deep || []).map((x, i) => [`${(b.deep.length > 1 ? (i + 1) + '. ' : '')}${x.title}`, x.body, x.other ? '(다른 가능성) ' + x.other : ''].filter(Boolean).join('\n')).join('\n\n')),
      bi ? txtSec('말씀 안에서의 성찰', [bi.title, bi.body, bi.ref ? '함께 묵상할 말씀: ' + bi.ref + (bi.refNote ? ' · ' + bi.refNote : '') : ''].filter(Boolean).join('\n')) : '',
      txtSec('생각해 볼 질문', li(b.ask)), txtSec('실제적인 적용', li(b.practical)), txtSec('일정 메모', li(b.schedule)), b.basis].filter(Boolean).join('\n\n');
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
    try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
  }
  // 본문만 (v90): 시트와 리포트 모음의 그날 'AI가 분석한 것'이 같이 씀
  function insightBody(b) {
    const deep = (b.deep || []).map(x => `<article class="ai-deep">${x.title ? `<h6>${esc(x.title)}</h6>` : ''}<div class="ai-p">${paras(x.body)}</div>${x.other ? `<p class="ai-other"><span>다른 가능성</span>${esc(x.other)}</p>` : ''}</article>`).join('');
    const bi = b.bible;
    const bible = bi ? `<section class="ai-sec">${secH('BIBLICAL REFLECTION', '말씀 안에서의 성찰')}${bi.title ? `<h6>${esc(bi.title)}</h6>` : ''}<div class="ai-p">${paras(bi.body)}</div>${bi.ref ? `<div class="ai-verse"><span class="lbl">함께 묵상할 말씀</span><b>${esc(bi.ref)}</b>${bi.refNote ? `<p>${esc(bi.refNote)}</p>` : ''}</div>` : ''}</section>` : '';
    const list = (en, ko, arr, cls = '') => arr && arr.length ? `<section class="ai-sec${cls}">${secH(en, ko)}<ul class="ai-ul">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
    return `<section class="ai-sec ai-today">${secH("TODAY'S INSIGHT", '오늘의 핵심 통찰')}<p class="ai-lead">${esc(b.insight)}</p></section>
        ${deep ? `<section class="ai-sec">${secH('DEEP INSIGHT', '깊이 있는 분석')}${deep}</section>` : ''}
        ${bible}
        ${b.ask && b.ask.length ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}${b.ask.map(q => `<p class="ai-q">${esc(q)}</p>`).join('')}</section>` : ''}
        ${list('PRACTICAL DIRECTION', '실제적인 적용', b.practical)}
        ${b.schedule && b.schedule.length ? `<details class="more ai-sched"><summary>일정 메모 ${b.schedule.length}개</summary><ul class="ai-ul">${b.schedule.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
        ${b.basis ? `<p class="ai-basis">${esc(b.basis)}</p>` : ''}`;
  }
  function openInsight(T, b, which) {
    const isT = T === D.today(), nt = which === 'night';
    openSheet(`${sheetHead(nt ? (isT ? '오늘의 분석' : '그날의 분석') : 'AI 인사이트', `${dateLabel(T)} · ${b.fromNight ? '전날 밤 ' : ''}${hm(b.at)}에 만듦`)}
      <div class="ai-full">
        ${insightBody(b)}
        <div class="ai-foot num"><p>${esc(PROV[b.provider] ? PROV[b.provider].co : '')} · ${esc(b.model || '')}${b.ctx ? ` · <span class="nw">개인 컨텍스트 ${b.ctx.toLocaleString('ko-KR')}자 반영</span>` : ' · <span class="nw">개인 컨텍스트 없음</span>'}${b.usage && b.usage.in ? ` · <span class="nw">읽은 양 ${b.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${b.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(b)}</div>
      </div>
      <div class="sh-foot">${copyBtn(nt ? 'night' : 'brief', T)}${isT ? `<button type="button" class="btn btn--line" data-act="${nt ? 'ai-night-rerun' : 'ai-rerun'}"${AI.busy ? ' disabled' : ''}>재생성</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }
  function oldBody(b) {   // v1 브리핑 (v52 이전)
    const L = LBL[b.mode] || LBL.morning;
    const list = (t, arr) => arr && arr.length ? `<section class="ai-sec"><h5>${t}</h5><ul class="ai-ul">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
    return `<p class="ai-lead">${esc(b.headline)}</p>
        ${b.review ? `<section class="ai-sec"><h5>${L[0]}</h5><p>${esc(b.review)}</p></section>` : ''}
        ${list('눈에 띄는 흐름', b.flow)}${list('놓치고 있는 것', b.missed)}${list(L[1], b.suggest)}`;
  }
  function openBrief(T, which) {
    const d = st().days[T], b = d && (which === 'night' ? d.night : d.brief); if (!b) return;
    if (b.v === 2) return openInsight(T, b, which);
    const isT = T === D.today();
    openSheet(`${sheetHead('AI 브리핑', `${dateLabel(T)} · ${hm(b.at)}에 만듦`)}
      <div class="ai-full">
        ${oldBody(b)}
        <div class="ai-foot num"><p>${esc(PROV[b.provider] ? PROV[b.provider].co : '')} · ${esc(b.model || '')}${b.usage && b.usage.in ? ` · <span class="nw">읽은 양 ${b.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${b.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(b)}</div>
      </div>
      <div class="sh-foot">${copyBtn('brief', T)}${isT ? `<button type="button" class="btn btn--line" data-act="ai-rerun"${AI.busy ? ' disabled' : ''}>재생성</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }

  // 시트 아래 금액 줄: 이번 분석 · 남은 잔액(추정). 잔액을 안 적었으면 적는 곳으로
  function costLine(b) {
    const usd = b.usd != null ? b.usd : usdOf(b.model, b.usage); if (usd == null) return '';
    const left = leftUsd(), low = left != null && left < 2;
    return `<dl class="ai-cost${low ? ' is-low' : ''}"><div><dt>이번 분석 <em>추정</em></dt><dd>${money(usd)}</dd></div><div><dt>사용 ${dayNo(cfg().since)}일째 · 누적</dt><dd>${money(spentTotal(cfg().since))}</dd></div>${left == null ? `<div><dt>남은 잔액</dt><dd><button type="button" class="link" data-act="ai-prefs">잔액 적기</button></dd></div>` : `<div><dt>남은 잔액${low ? ' · 곧 충전이 필요해요' : ''}</dt><dd>${money(Math.max(0, left))}</dd></div>`}</dl>`;
  }

  /* ---------- 설정 화면 칸 (pages.js 설정에서 A.aiPrefs() 로 부름) ---------- */
  const ABOUT_ASK = '지금까지 나와 나눈 대화를 바탕으로, 나에 대해 알고 있는 것을 정리해 줘. 하는 일과 역할, 가족, 신앙생활, 요즘 목표와 고민, 성격과 일하는 방식, 건강과 생활 습관, 내가 중요하게 여기는 가치로 나눠서 짧은 문장 목록으로 써 줘. 추측은 빼고 확실한 것만.';
  // 키 칸 아래 상태 줄: 저장 직후 · '연결 확인' 때 키 · 브라우저 허용 · 워크스페이스를 무료 요청(모델 목록)으로 확인
  const chkLine = () => !AI.check ? '' : `<p class="ai-chk" data-s="${AI.check.s}" role="status">${AI.check.s === 'busy' ? '연결 확인 중…' : esc(AI.check.msg)}</p>`;
  function keyFld(c) {
    const P = PROV[c.provider], key = getKey(c.provider);
    return `<label for="ai-key">${P.label} 키 <span class="muted">· 이 기기에만 저장</span></label>
          ${key ? `<div class="ai-keyrow"><span class="inp num ai-keyon"><b>저장됨</b>${esc(key.slice(0, key.startsWith('sk-ant-') ? 10 : 3))}…${esc(key.slice(-4))}</span><div class="row ai-keybtn"><button type="button" class="btn btn--line btn--sm" data-act="ai-check">연결 확인</button><button type="button" class="btn btn--ghost btn--sm" data-act="ai-key-del">지우기</button></div></div>`
            : `<input class="inp num" id="ai-key" name="k" type="password" placeholder="${P.ph}" autocomplete="off" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-act-change="ai-key-in">`}
          ${chkLine()}
          <p class="muted ai-help">키는 <a href="${P.console}" target="_blank" rel="noopener">${P.co} 콘솔</a>에서 직접 만들어요. 선불 충전과 월 사용 한도를 걸어 두세요. 키는 동기화 · 백업에 들어가지 않아서 폰과 PC에 각각 넣어요.</p>`;
  }
  // 키 칸만 다시 그려요 (설정 화면 전체를 다시 그리면 적고 있던 소개 · 모델 칸이 지워져요)
  function paintKey() { const el = $('.ai-keyfld'); if (el) { el.innerHTML = keyFld(cfg()); const w = $('.ai-wsd'); if (w && AI.check && /워크스페이스/.test(AI.check.msg || '')) w.open = true; } else if (ui.view === 'prefs') render(); }
  function balFld(c) {
    if (c.provider !== 'claude') return '';
    const left = leftUsd(), since = c.balAt ? spentSince(c.balAt) : 0;
    return `<div class="fld ai-bal"><span class="lbl">충전 잔액 <span class="muted">· 금액은 추정</span></span>
          <div class="ai-balrow"><label class="ai-num"><span>콘솔 잔액</span><b>$</b><input class="inp num" name="bal" inputmode="decimal" value="${esc(c.bal === '' ? '' : String(c.bal))}" placeholder="40" autocomplete="off" aria-label="콘솔 잔액 (달러)"></label>
          <label class="ai-num ai-since"><span>사용 시작일</span><input class="inp num" name="since" type="date" value="${esc(c.since || '')}" aria-label="사용 시작일 (며칠째 · 누적 기준)"></label>
          <label class="ai-num"><span>환율</span><input class="inp num" name="fx" inputmode="numeric" value="${esc(c.fx === '' ? '' : String(c.fx))}" placeholder="${FX_DEF}" autocomplete="off" aria-label="환율 (원/달러)"><b>원</b></label></div>
          <p class="muted ai-help">${left == null ? `콘솔 → Billing 에 보이는 잔액(달러)을 적으면, 그 뒤로 쓴 만큼 빼서 남은 금액을 보여 줘요.` : `${new Date(c.balAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}에 적은 뒤 쓴 금액 약 ${money(since)} · 남은 약 <b>${money(Math.max(0, left))}</b>`} 이번 달 쓴 금액 약 ${money(spentMonth())} · ${esc(c.since || '')}부터 ${dayNo(c.since)}일째 누적 약 ${money(spentTotal(c.since))}. 충전하면 콘솔 잔액을 다시 적어 주세요.</p></div>`;
  }
  A.aiPrefs = function () {
    const c = cfg(), P = PROV[c.provider], key = getKey(c.provider);
    return `<section class="sec kcard ai-prefs" id="ai-prefs"><header><h2>AI 브리핑</h2><button class="sw" role="switch" aria-checked="${c.on}" data-act="ai-on" aria-label="AI 브리핑 켜기"></button></header>
      <p class="muted">켜면 일정 · 묵상 · 회고 · 인사이트 · 메모가 고른 AI 회사로 전송돼 분석돼요. 켜기 전과 키를 넣기 전에는 아무것도 보내지 않아요.</p>
      <div class="fld"><span class="lbl">AI</span><div class="seg" role="group" aria-label="AI 고르기">${Object.keys(PROV).map(p => `<button aria-pressed="${c.provider === p}" data-act="ai-prov" data-v="${p}">${PROV[p].label}</button>`).join('')}</div></div>
      <form class="form" data-form="ai" autocomplete="off">
        <div class="fld ai-keyfld">${keyFld(c)}</div>
        <div class="fld"><label for="ai-model">모델 <span class="muted">· 비우면 ${esc(P.def)}</span></label><input class="inp num" id="ai-model" name="model" value="${esc(c.model)}" placeholder="${esc(P.def)}" autocomplete="off" spellcheck="false" autocapitalize="off"></div>
        ${c.provider === 'claude' ? `<details class="more ai-wsd"${c.ws || (AI.check && /워크스페이스/.test(AI.check.msg || '')) ? ' open' : ''}><summary>워크스페이스 ID <span class="muted">· 연결 확인에서 필요하다고 할 때만</span></summary><input class="inp num" id="ai-ws" name="ws" value="${esc(c.ws || '')}" placeholder="wrkspc_…" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="워크스페이스 ID"><p class="muted ai-help">콘솔 → Settings → Workspaces 에서 쓰는 워크스페이스(보통 Default)를 열면 주소나 화면에 wrkspc_ 로 시작하는 ID가 있어요.</p></details>` : ''}
        ${balFld(c)}
        <div class="fld"><label for="ai-about">나에 대한 소개</label><textarea class="inp" id="ai-about" name="about" rows="5" placeholder="ChatGPT에 아래 질문을 하고 받은 답을 붙여 넣어 주세요. 브리핑이 이 소개와 앱 기록을 함께 읽어요.">${esc(c.about)}</textarea>
          <div class="ai-ask"><div class="row between"><b>ChatGPT에 물어볼 질문</b><button type="button" class="link" data-act="ai-ask-copy">복사</button></div><p>${esc(ABOUT_ASK)}</p></div></div>
        <button class="btn btn--primary btn--sm">저장</button>
      </form>
      <div class="row ai-auto"><button class="sw" role="switch" aria-checked="${c.auto}" data-act="ai-auto" aria-label="아침 자동"></button><span>그날 앱을 처음 열 때 자동으로 만들기 <span class="muted">· 하루 한 번</span></span></div>
      <details class="more"><summary>보내는 내용 미리보기</summary><p class="muted">지금 분석하면 이 글이 그대로 전송돼요.</p><pre class="srlog-pre ai-pre" id="ai-pre"></pre></details>
    </section>${A.dayPrefs ? A.dayPrefs() : ''}`;
  };
  // 키 저장: 칸에서 나갈 때(change) · 아래 '저장' 둘 다. 저장하면 바로 연결 확인
  function saveKey(raw, quietOk) {
    const v = cleanKey(raw); if (!v) return false;
    const p = cfg().provider;
    if (p === 'claude' ? !/^sk-ant-/.test(v) : /^sk-ant-/.test(v)) { AI.check = { s: 'err', msg: `${PROV[p].label} 키가 아닌 것 같아요. ${p === 'claude' ? 'sk-ant- 로 시작하는' : 'sk- 로 시작하는'} 키를 붙여 넣어 주세요.` }; paintKey(); return false; }
    setKey(p, v);
    if (getKey(p) !== v) { AI.check = { s: 'err', msg: '이 기기에 저장하지 못했어요. 사파리 개인정보 보호 모드라면 끄고 다시 해 주세요.' }; paintKey(); return false; }
    AI.err = ''; if (!quietOk) toast('이 기기에 키를 저장했어요');
    checkKey(); return true;
  }
  async function checkKey() {
    const c = cfg(), key = getKey(c.provider); if (!key) return;
    AI.check = { s: 'busy' }; paintKey();
    try {
      if (c.provider === 'claude') await claudeTry(way => get('https://api.anthropic.com/v1/models?limit=1', claudeHeaders(key, c, way)));
      else await get('https://api.openai.com/v1/models', { authorization: 'Bearer ' + key });
      AI.check = { s: 'ok', msg: `연결됐어요. ${c.on ? '오늘 화면에서 \'지금 분석\'을 눌러 보세요.' : '위 스위치로 AI 브리핑을 켜면 시작해요.'}` };
    } catch (e) { AI.check = { s: 'err', msg: e instanceof AiErr ? e.message : '연결을 확인하지 못했어요.' }; }
    paintKey();
  }
  function openPrefs() { go('prefs'); setTimeout(() => { const el = $('#ai-prefs'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80); }
  function askOn() {
    const c = cfg();
    confirmBox('AI 브리핑 켜기', `분석할 때마다 일정 · 묵상 · 회고 · 인사이트 · 메모 같은 사적인 기록이 ${PROV[c.provider].co}(${PROV[c.provider].label})로 전송돼요. 선불 충전과 월 한도를 걸어 둔 키로 쓰세요.`, '켜기', () => { setCfg({ on: true }); toast('켰어요. 이 기기에 키를 넣으면 시작해요'); });
  }

  /* ---------- 리포트 모음 (v80): 날짜별 기록 모으기 · 기간 종합 분석 ----------
     · 날짜별 리포트 화면(js/reports.js)이 쓰는 기록 도구(A.rec)와, 고른 기간을 한꺼번에 읽는 '최종 AI 분석'
     · 분석 전에 보낼 글 길이로 금액을 미리 어림해 보여 주고(원화 · 이번 달 상한 대비), 결과는 state.aiReports 에 저장(동기화)
     · 요청은 다른 AI 기능과 같은 req() 를 거쳐요 → 끊김 보호(v52) · 화면 켜 두기 같은 공통 처리를 그대로 받아요 */
  const jHasAny = j => !!(j && Object.keys(j).some(x => x !== 'savedAt' && x !== 'via' && jStr(j[x]).trim()));
  const userEv = e => e.done || e.cx || e.act != null || e.memo || (e.src && !['preset', 'recurring'].includes(e.src.t));
  // 그날 내가 남긴 것이 하나라도 있는 날 (프리셋으로 깔리기만 한 날은 빼요)
  function hasRec(k) {
    const s = st(), d = s.days[k];
    if (d) {
      if (d.mood || d.condition || d.closedAt || (d.notes || []).length || (d.focus || []).length || d.brief || d.night || d.tabIns) return true;
      if (d.verse && String(d.verse.text || '').trim()) return true;
      if (jHasAny(d.journal) || (d.goals || []).some(g => g && String(g.text || '').trim()) || Object.values(d.habits || {}).some(Boolean)) return true;
      if ((d.events || []).some(userEv)) return true;
    }
    if (s.faith.devotions.some(v => v.date === k && (devoLines(v).length || String(v.passage || '').trim()))) return true;
    if (s.growth.insights.some(x => x.date === k) || (s.faith.thanks || []).some(x => x.date === k) || (s.life.family || []).some(x => x.date === k)) return true;
    if ((s.talks || []).some(t => t.date === k && String(t.text || '').trim())) return true;
    if (s.faith.prayers.some(p => p.createdAt === k || p.answeredAt === k)) return true;
    const h = s.life.health[k]; return !!(h && (h.sleep || h.exMin));
  }
  // 기록이 있는 날짜 전부 (최신순, 오늘까지)
  function recDays() {
    const s = st(), T = D.today(), set = new Set(Object.keys(s.days));
    [s.faith.devotions, s.growth.insights, s.faith.thanks || [], s.life.family || [], s.talks || []].forEach(a => a.forEach(x => x && x.date && set.add(x.date)));
    s.faith.prayers.forEach(p => { if (p.createdAt) set.add(String(p.createdAt).slice(0, 10)); if (p.answeredAt) set.add(String(p.answeredAt).slice(0, 10)); });
    Object.keys(s.life.health || {}).forEach(k => set.add(k));
    return [...set].filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && k <= T && hasRec(k)).sort().reverse();
  }
  const evState = (e, k) => e.cx ? (e.cxk === 'adj' ? '조정됨' : '캔슬됨') : e.done ? '완료' : k === D.today() && D.toMin(e.end) > D.nowMin() ? '예정' : '체크 안 함';
  // 그날 보낸 방식 (AI 에 보낼 글)
  function schedText(k, full) {
    const s = st(), d = s.days[k], L = []; if (!d) return '';
    const t = D.dayStats(d), evs = d.events || [];
    if (evs.length) {
      L.push(`일정 ${t.count}개 · 완료 체크 ${t.doneCount}개${t.cx ? ` · 캔슬/조정 ${t.cx}개` : ''} · 실행률 ${t.rate == null ? '–' : t.rate + '%'}${t.focus ? ' · 타이머 집중 ' + t.focus + '분' : ''}`);
      if (full) evs.forEach(e => L.push(`- ${e.start}–${e.end} ${cut(e.title, 50)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''} ${evState(e, k)}${e.done && e.act != null && e.act !== D.dur(e) ? ` (실제 ${e.act}분)` : ''}${e.swapOf ? ' (조정으로 바뀐 일정)' : ''}${e.src && e.src.t === 'carry' ? ' (전날에서 넘어옴)' : ''}${e.memo && !junk(e.memo) ? ' 메모: ' + cut(e.memo, 100) : ''}`));
      else {
        const by = w => evs.filter(e => evState(e, k) === w).map(e => cut(e.title, 30));
        [['완료', by('완료')], ['캔슬', by('캔슬됨')], ['조정', by('조정됨')], ['체크 안 함', by('체크 안 함')]].forEach(([l, a]) => { if (a.length) L.push(`- ${l}: ${a.join(', ')}`); });
      }
    } else if (t.focus) L.push(`타이머 집중 ${t.focus}분`);
    const g = (d.goals || []).filter(x => x.text && !junk(x.text)); if (g.length) L.push('핵심 목표: ' + g.map(x => `${cut(x.text, 60)}${x.done ? '(완료)' : '(미완)'}`).join(' / '));
    const hs = s.habits.filter(h => h.active); if (hs.length && Object.values(d.habits || {}).some(Boolean)) L.push(`습관 ${hs.filter(h => d.habits[h.id]).length}/${hs.length}: ${hs.filter(h => d.habits[h.id]).map(h => h.name).join(', ')}`);
    const rd = D.chaptersOn(k), h = s.life.health[k];
    const ex = [rd ? '통독 ' + rd + '장' : '', h && h.sleep ? '수면 ' + h.sleep + '시간' : '', h && h.exMin ? '운동 ' + h.exMin + '분' : '', d.closedAt ? '하루 마무리 함' : '', (d.resets || []).length ? `남은 일정 다시 짜기 ${d.resets.length}번` : ''].filter(Boolean);
    if (ex.length) L.push(ex.join(' · '));
    return L.join('\n');
  }
  function totalText(a, b) {
    const r = D.rangeStats(a, b), h = m => Math.round(m / 6) / 10;
    const L = [`# 2순위 · 기간 합계 (${a} – ${b})`, `계획 ${h(r.planned)}시간 · 완료 체크 ${h(r.done)}시간 · 실행률 ${r.rate == null ? '–' : r.rate + '%'} · 타이머 집중 ${h(r.focus)}시간 · 완료한 일 ${r.tasks}건 · 통독 ${r.chapters}장 · 묵상 ${r.devotions}번 · 회고 쓴 날 ${r.journals}일`];
    const cs = Object.entries(r.cat).sort((x, y) => y[1].planned - x[1].planned);
    if (cs.length) L.push('영역별 계획 → 완료: ' + cs.map(([c, v]) => `${catL(c)} ${h(v.planned)}→${h(v.actual)}시간`).join(' · '));
    const md = r.moods.map(m => `${m.date.slice(5)} ${m.mood}`); if (md.length) L.push('마음: ' + md.join(', '));
    return L.join('\n');
  }
  const PERIODS = { w1: '최근 7일', w2: '최근 2주', m0: '이번 달', m1: '지난달' };
  function periodRange(p, T = D.today()) {
    if (p === 'w2') return [D.addDays(T, -13), T];
    if (p === 'm0') return [T.slice(0, 8) + '01', T];
    if (p === 'm1') { const e = D.addDays(T.slice(0, 8) + '01', -1); return [e.slice(0, 8) + '01', e]; }
    return [D.addDays(T, -6), T];
  }
  const daysIn = (a, b) => { const out = []; for (let k = a; k <= b; k = D.addDays(k, 1)) if (hasRec(k)) out.push(k); return out; };
  function periodInput(a, b) {
    const s = st(), c = cfg(), n = Math.round((D.parseD(b) - D.parseD(a)) / 864e5) + 1, full = n <= 14;
    const P = [`지금: ${D.today()} (${wd(D.today())}) ${D.fromMin(D.nowMin())}` + (s.settings.name ? ` · 부르는 이름: ${s.settings.name}` : ''), `분석 기간: ${a} (${wd(a)}) – ${b} (${wd(b)}) · ${n}일`];
    const days = daysIn(a, b).map(k => { const q = qualText(k, full), sc = schedText(k, full); return `## ${k} (${wd(k)})\n[쓴 것]\n${q || '(없음)'}${sc ? '\n[보낸 하루]\n' + sc : ''}`; });
    P.push('# 1순위 · 날짜별 리포트 (기록이 없는 날은 빠져 있음 · 앱을 쓰지 않은 날일 수 있음)\n' + (days.join('\n\n') || '(없음)'));
    P.push(totalText(a, b));
    const pr = s.faith.prayers.filter(p => !junk(p.title) && (p.status === 'praying' || (p.answeredAt && p.answeredAt >= a && p.answeredAt <= b))).slice(0, 12);
    if (pr.length) P.push('## 기도 제목\n' + pr.map(p => `- ${cut(p.title, 100)}${p.createdAt >= a && p.createdAt <= b ? ' (이 기간에 새로 적음)' : ''}${p.status === 'answered' ? ` (응답 ${p.answeredAt}${p.answer ? ': ' + keep(p.answer, 200) : ''})` : ''}`).join('\n'));
    const ins = []; daysIn(a, b).forEach(k => { const d = s.days[k]; if (!d) return; if (d.brief && d.brief.v === 2 && d.brief.enough) ins.push(`- ${k} 하루 인사이트: ${cut(d.brief.insight, 140)}`); Object.keys(d.tabIns || {}).forEach(t => { const x = d.tabIns[t]; if (x && x.enough) ins.push(`- ${k} ${TABL[t] || t} 회고 인사이트: ${cut(x.core, 120)}`); }); });
    if (ins.length) P.push('## 이 기간에 이미 전한 하루 AI 인사이트 (되풀이 말고 기간 흐름으로 엮을 때만 · 모두 검증되지 않은 가설)\n' + ins.slice(-20).join('\n'));
    const prev = (s.aiReports || []).filter(x => x.enough && x.to < b).slice(0, 3);
    if (prev.length) P.push('## 지난 기간 종합 분석 (달라진 점을 볼 때 · 같은 말 되풀이 금지)\n' + prev.map(x => `- ${x.from} – ${x.to}: ${cut(x.headline, 140)}${(x.next || []).length ? ' / 그때 제안: ' + x.next.map(y => cut(y, 60)).join(' · ') : ''}`).join('\n'));
    const pj = s.projects.filter(p => p.status === 'active' && !junk(p.title));
    if (pj.length) P.push('## 진행 중인 일 (맥락용)\n' + pj.map(p => `- [${p.type === 'work' ? '회사' : '개인'}] ${cut(p.title, 60)}${p.goal ? ' · 목표: ' + cut(p.goal, 120) : ''}`).join('\n'));
    P.push(String(c.about || '').trim() ? '# 3순위 · PERSONAL CONTEXT MASTER (배경지식 · 그 안의 해석 가설은 정답이 아님)\n' + cut(c.about, 24000) : '# 3순위 · PERSONAL CONTEXT MASTER\n(비어 있음)');
    P.push(criteriaText());
    return P.join('\n\n');
  }
  const PSEC = ['마음과 생각의 흐름', '신앙의 흐름', '관계 · 가정', '일과 생각의 확장', '시간을 쓴 방식', '쓴 것과 보낸 하루 사이'];
  const PSCHEMA = {
    type: 'object', additionalProperties: false, required: ['enough', 'headline', 'overview', 'sections', 'keep', 'ask', 'next', 'ref', 'refNote', 'basis'],
    properties: {
      enough: { type: 'boolean' },
      headline: STR('이 기간을 꿰뚫는 핵심 통찰 한 문장 (평서문, 쉬운 말, 60자 안팎)'),
      overview: STR('이 기간 전체를 한 문단으로 (3–5문장, 다시 읽어 주기 말고 흐름을 해석)'),
      sections: { type: 'array', description: '기록이 충분한 섹션만, 순서대로', items: { type: 'object', additionalProperties: false, required: ['h', 'body'], properties: { h: { type: 'string', enum: PSEC }, body: STR('충분히 깊게, 근거 날짜를 짧게, 문단은 줄바꿈 · 문단마다 가장 중요한 구절 하나만 **굵게**(섹션 전체에서 1–3번), 다른 기호는 쓰지 않음') } } },
      keep: { type: 'array', items: { type: 'string' }, description: '이 기간에 잘 지켜 온 것 · 이어 가면 좋을 것 0–2개' },
      ask: { type: 'array', items: { type: 'string' }, description: '이 기간을 돌아보며 생각해 볼 질문 1–2개' },
      next: { type: 'array', items: { type: 'string' }, description: '다음 기간에 해 볼 작고 구체적인 것 1–3개 (의무 목록 금지)' },
      ref: STR('함께 묵상할 말씀 장절 (관련 있을 때만, 없으면 빈 글)'), refNote: STR('그 말씀이 무엇에 대한 말씀인지 한 문장 (본문 인용 금지)'),
      basis: STR('분석 근거: 어떤 날짜 · 어떤 기록을 주로 썼는지, 기록이 적어 가설에 머문 부분이 있으면 한 문장')
    }
  };
  const PSYS = `당신은 'DAY BY DAY' 리포트 모음의 기간 종합 분석가예요. 한 사람(개혁주의 신학을 지향하는 그리스도인)이 고른 기간 동안 날마다 쓴 기록(회고 · 오늘의 질문 · 오늘의 기록 · 묵상 · 말씀 적기 · 기도 · 메모 · 마음과 컨디션 · 중요한 대화)과, 그 기간을 실제로 보낸 방식(계획한 일정 · 완료 · 캔슬 · 조정 · 집중 시간 · 핵심 목표 · 습관)을 함께 읽고, 하루 단위로는 보이지 않던 흐름을 찾아 주는 역할이에요.

## 이 분석이 하는 일
- 하루 인사이트를 다시 요약하지 않아요. 여러 날을 가로질러 되풀이되는 주제, 달라진 점, 서로 이어진 고민, 새로 나타나거나 사라진 것을 찾아요.
- '쓴 것'과 '보낸 하루'를 맞대어 봐요: 회고와 묵상에서 중요하다고 한 것이 실제 시간과 일정에 어떻게 드러났는지, 캔슬 · 조정된 일정이 어떤 날 어떤 마음과 함께 있었는지, 컨디션과 실행이 어떻게 함께 움직였는지. 함께 나타난 것을 원인과 결과로 단정하지 마세요.
- 시간 기록은 평가가 아니라 이해의 재료예요. 실행률이 낮으면 실패, 높으면 성공으로 보지 말고, 무엇을 지키고 무엇을 내려놓았는지로 읽어요. 계획 · 완료 체크 · 타이머는 서로 다른 기록이고, 체크하지 않았다고 하지 않은 것은 아닐 수 있어요.
- 기록이 없는 날은 앱을 쓰지 않은 날일 수 있어요. 공백을 게으름이나 실패로 해석하지 마세요.

## 데이터 우선순위
1순위: 기간 안 날짜별 리포트. 2순위: 기간 합계, 기도 제목, 이 기간의 하루 AI 인사이트(되풀이 말고 엮기), 지난 기간 분석(이어서 달라진 점 보기), 진행 중인 일. 3순위: PERSONAL CONTEXT MASTER — 해석 배경으로 실제로 쓰되, 모든 것을 한 성향(통제 · 인정 · 성취 욕구 등)으로 귀결시키지 마세요.

## 원칙
- 기록을 그대로 다시 읽어 주지 마세요. 근거가 필요할 때만 날짜와 함께 짧게.
- 섹션은 기록이 충분한 것만, 개수를 채우지 마세요. 여러 개의 얕은 관찰보다 하나의 깊은 관찰.
- 기록된 사실 · 이 사람의 해석 · 당신의 가설을 구분해요. 배우자나 다른 사람의 의도와 내면을 단정하지 마세요.
- 신앙 해석은 성경과 개혁주의 신학(은혜 · 그리스도 안의 정체성 · 칭의와 성화의 구분 · 율법주의와 신앙적 성과주의 경계)에 맞게. 통독량 · 묵상 횟수를 성숙의 기준으로 삼지 않아요. 성경 구절은 장절과 내용 설명만, 본문을 따옴표로 인용하거나 지어내지 마세요.
- 다음 기간 제안은 작고 구체적으로 1–3개. 의무 목록이나 '더 기도하라 · 더 노력하라'로 끝내지 마세요.
- 의미 있는 흐름을 찾기 어려우면 형식적으로 채우지 말고 enough=false, headline 에 그렇다고 짧게 써요.

## 문체
자연스럽고 정돈된 한국어 존댓말, 깊고 논리적으로, 따뜻하지만 감성 과잉 없이. 칭찬 · 위로 문구 · 자기계발 문구 · 단정적 심리 분석 · 감독하는 말투를 피해요.

${KO_STYLE}`;
  // 금액 어림: 보낼 글자 수 × 글자당 토큰(처음엔 넉넉히 0.9, 분석할 때마다 실제 값으로 맞춰 이 기기에 기억) · 쓴 양은 4천–1만6천 토큰
  // 월 상한 (프로젝트 약속: 선불 · 기본 월 2만 원, 사용이 정말 많은 달만 3만 원) · v165: 설정에 따라 바뀌어서 함수로
  const capWon = () => window.DAYAI ? DAYAI.capOf(st().settings.ai, monthKey()) : 20000;
  const tpc = () => { try { const v = +localStorage.getItem('dbd-ai-tpc'); return v > 0.2 && v < 2 ? v : 0.9; } catch (e) { return 0.9; } };
  function periodEst(p) {
    const [a, b] = periodRange(p), days = daysIn(a, b), c = cfg();
    if (!days.length || st().meta.sample) return { a, b, days, chars: 0, sample: !!st().meta.sample };
    const chars = PSYS.length + periodInput(a, b).length, tin = Math.round(chars * tpc()), m = modelOf(c);
    const lo = usdOf(m, { in: Math.round(tin * 0.85), out: 4000 }), hi = usdOf(m, { in: Math.round(tin * 1.15), out: 16000 });
    return { a, b, days, chars, tin, lo, hi };
  }
  const wonN = usd => Math.round(usd * fxOf());
  const estTxt = e => e.lo == null ? `읽는 양 약 ${Math.round(e.tin / 1000)}천 토큰` : `약 ₩${wonN(e.lo).toLocaleString('ko-KR')}–${wonN(e.hi).toLocaleString('ko-KR')}`;
  const PB = { p: 'w1', busy: 0, err: '' };
  /* 그날 AI가 분석한 것 (v90): 리포트 모음의 날짜 카드가 본문까지 펼쳐 보여요. 만든 시각 순
     · AI 인사이트(d.brief) · 오늘의 분석(d.night) · 탭별 회고 인사이트(d.tabIns) · 그날 만든 기간 종합 분석(state.aiReports)
     · 어젯밤 '오늘의 분석'을 아침에 이어 받은 인사이트는 전날 카드에 이미 있으니 빼요
     · A.dayAiItems(k) 가 있으면(DAY OPEN · CLOSE) 같이 넣어요
     항목: { id, kind, sub, at, lead, body, copy(복사 단추 속성), open(크게 보기 속성), text(리포트 복사용 글) } */
  A.aiDayItems = function (k) {
    const s = st(), d = s.days[k], out = [];
    const meta = x => [x.provider && PROV[x.provider] ? PROV[x.provider].label : '', hm(x.at)].filter(Boolean).join(' · ');
    if (d) {
      const b = d.brief, yn = b && b.fromNight && s.days[b.fromNight] && s.days[b.fromNight].night;
      if (b && !yn) out.push({ id: 'brief', kind: b.v === 2 ? 'AI 인사이트' : 'AI 브리핑', sub: (b.fromNight ? '전날 밤 분석 · ' : '') + meta(b), at: b.at, lead: b.headline || b.insight || '', body: b.v === 2 ? insightBody(b) : oldBody(b), copy: `data-act="ai-copy" data-k="brief" data-date="${k}"`, open: `data-act="ai-open" data-date="${k}"`, text: insightText('brief', k) });
      ['faith', 'spouse', 'insight'].forEach(t => { const x = d.tabIns && d.tabIns[t]; if (x) out.push({ id: 'tab-' + t, kind: `${TABN[t].ko} 회고 인사이트`, sub: meta(x), at: x.at, lead: x.core || '', body: tabBody(t, x), copy: `data-act="ai-copy" data-k="tab" data-date="${k}" data-tab="${t}"`, open: `data-act="ai-tab-open" data-date="${k}" data-tab="${t}"`, text: insightText('tab', k, t) }); });
      const n = d.night;
      if (n) out.push({ id: 'night', kind: '오늘의 분석', sub: meta(n), at: n.at, lead: n.headline || n.insight || '', body: insightBody(n), copy: `data-act="ai-copy" data-k="night" data-date="${k}"`, open: `data-act="ai-night-open" data-date="${k}"`, text: insightText('night', k) });
    }
    (s.aiReports || []).filter(x => x && x.at && D.dkey(new Date(x.at)) === k).forEach(x => out.push({ id: 'period-' + x.id, kind: '종합 분석', sub: `${PERIODS[x.p] || '기간'} · ${dateLabel(x.from, { noWd: true })}–${dateLabel(x.to, { noWd: true })}`, at: x.at, lead: x.headline || '', body: periodBody(x), copy: `data-act="rp-ai-copy" data-id="${esc(x.id)}"`, open: `data-act="rp-ai-open" data-id="${esc(x.id)}"`, text: periodText(x) }));
    if (A.dayAiItems) out.push(...A.dayAiItems(k));
    return out.sort((a, b) => (a.at || 0) - (b.at || 0));
  };
  A.rec = { hasRec, recDays, jStr, jLabel, tabOfKey, devoLines, evState, schedText, qualText, cut };
  A.aiReportBlock = function () {
    const c = cfg(), list = (st().aiReports || []), e = periodEst(PB.p);
    const lbl = k => k === D.today() ? '오늘' : `${+k.slice(5, 7)}.${+k.slice(8)}`;
    let body;
    if (!c.on) body = `<p class="rp-ai-msg">설정에서 AI 브리핑을 켜면 쓸 수 있어요.</p><button type="button" class="btn btn--line btn--sm" data-act="ai-prefs">설정에서 켜기</button>`;
    else if (!getKey(c.provider)) body = `<p class="rp-ai-msg">이 기기에 ${PROV[c.provider].label} 키를 넣으면 분석할 수 있어요.</p><button type="button" class="btn btn--line btn--sm" data-act="ai-prefs">키 넣기</button>`;
    else {
      const on = PB.busy;
      body = `<div class="seg rp-seg" role="group" aria-label="분석할 기간">${Object.keys(PERIODS).map(k => `<button type="button" aria-pressed="${PB.p === k}" data-act="rp-period" data-v="${k}"${on ? ' disabled' : ''}>${PERIODS[k]}</button>`).join('')}</div>
        <p class="rp-ai-meta num"><span>${lbl(e.a)} – ${lbl(e.b)}</span><span>기록 ${e.days.length}일</span>${e.days.length && !e.sample ? `<span>${estTxt(e)} <em>추정</em></span>` : ''}</p>
        ${PB.err && !on ? `<p class="rp-ai-err" role="alert">${esc(PB.err)}</p>` : ''}
        <button type="button" class="jq-tabai-go rp-ai-go${on ? ' is-busy' : ''}" data-act="rp-ai-run"${on || !e.days.length || e.sample ? ' disabled' : ''}>${SPARK}<span${on ? ` data-ai-since="${on}"` : ''}>${on ? '분석하는 중 · 0:00' : e.sample ? '예시 데이터라 분석하지 않아요' : e.days.length ? `${PERIODS[PB.p]} 종합 분석하기` : '이 기간에는 기록이 없어요'}</span>${on ? '<span class="jq-tabai-sub">보통 1–3분 · 다른 탭은 봐도 돼요 · 앱을 나가면 끊겨요</span>' : ''}</button>`;
    }
    const saved = list.slice(0, 20).map((x, i) => `<button type="button" class="rp-ai-card${i > 1 ? ' rp-more-it' : ''}" data-act="rp-ai-open" data-id="${esc(x.id)}"${i > 1 ? ' hidden' : ''}><span class="ai-top"><span class="ai-lbl">${esc(PERIODS[x.p] || '기간')}</span><span class="ai-meta num">${lbl(x.from)} – ${lbl(x.to)} · ${new Date(x.at).getMonth() + 1}.${new Date(x.at).getDate()} 분석</span></span><span class="ai-head">${esc(x.headline)}</span></button>`).join('');
    return `<section class="kcard rp-ai" aria-label="AI 종합 분석" aria-busy="${!!PB.busy}"><header class="rp-ai-h"><h2>${SPARK}AI 종합 분석</h2>${c.on ? `<span class="meta">${esc(PROV[c.provider].label)}</span>` : ''}</header>
      <p class="muted rp-ai-desc">고른 기간의 리포트를 한꺼번에 읽고, 쓴 것과 보낸 하루 사이의 흐름을 찾아요.</p>${body}
      ${saved ? `<div class="rp-ai-list"><span class="lbl">저장된 분석 ${list.length}개</span>${saved}${list.length > 2 ? `<button type="button" class="link rp-ai-all" data-act="rp-ai-all">모두 보기</button>` : ''}</div>` : ''}</section>`;
  };
  const paintRp = () => { if (ui.view === 'reports') { const el = document.querySelector('.rp-ai'); if (el) el.outerHTML = A.aiReportBlock(); else render(); } };
  function askPeriod() {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) return askOn();
    if (!key) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    if (PB.busy) return;
    if (st().meta.sample) return toast('지금은 예시 데이터라 분석하지 않아요. 설정에서 비우고 시작해 주세요.', null, 4000);
    A.jFlush && A.jFlush();
    const e = periodEst(PB.p); if (!e.days.length) return toast('이 기간에는 분석할 기록이 없어요');
    const mon = spentMonth(), left = leftUsd(), over = e.hi != null && wonN(mon + e.hi) > capWon();
    const P = PROV[c.provider];
    openSheet(`${sheetHead(`${PERIODS[PB.p]} 종합 분석`, `${dateLabel(e.a, { noWd: true })} – ${dateLabel(e.b, { noWd: true })} · 기록 있는 날 ${e.days.length}일`)}
      <dl class="ai-cost rp-est${over ? ' is-low' : ''}"><div><dt>예상 금액 <em>추정</em></dt><dd>${estTxt(e)}</dd></div><div><dt>이번 달 쓴 금액</dt><dd>${won(mon)} <span class="ai-usd">/ ₩${capWon().toLocaleString('ko-KR')}</span></dd></div>${left != null ? `<div><dt>남은 잔액</dt><dd>${money(Math.max(0, left))}</dd></div>` : ''}</dl>
      ${over ? `<p class="rp-ai-err">이번 분석까지 하면 이번 달 상한(₩${capWon().toLocaleString('ko-KR')})을 넘을 수 있어요.</p>` : ''}
      <p class="rp-est-note">회고 · 묵상 · 기도 · 일정 같은 사적인 기록이 ${esc(P.co)}(${esc(P.label)})로 전송돼요. 보통 1–3분 걸리고, 그동안 앱을 켜 두세요. 결과는 리포트 모음에 저장돼요.</p>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button type="button" class="btn btn--primary" id="rp-go" style="flex:1">분석 시작</button></div>`,
    el => $('#rp-go', el).addEventListener('click', () => { closeSheet(); runPeriod(PB.p, e); }));
  }
  async function runPeriod(p, e) {
    const c = cfg(), key = getKey(c.provider); if (!key || PB.busy) return;
    if (navigator.onLine === false) return toast('인터넷에 연결되면 분석할 수 있어요');
    const [a, b] = periodRange(p), input = periodInput(a, b), chars = PSYS.length + input.length;
    PB.busy = Date.now(); PB.err = ''; paintRp();
    try {
      const opt = { schema: PSCHEMA, effort: 'high', max: 24000, ms: 300000, name: 'period_report' };
      const r = c.provider === 'gpt' ? await callGPT(key, modelOf(c), PSYS, input, opt) : await callClaude(key, modelOf(c), PSYS, input, false, opt);
      let o; try { o = JSON.parse(r.text); } catch (er) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      if (r.usage && r.usage.in && c.provider === 'claude') try { localStorage.setItem('dbd-ai-tpc', String(Math.round(r.usage.in / chars * 1000) / 1000)); } catch (er) { }
      const tx = v => String(v || '').trim();
      const res = { id: D.uid('ar'), at: Date.now(), p, from: a, to: b, days: daysIn(a, b).length, provider: c.provider, model: r.model, usage: r.usage, ctx: String(c.about || '').trim().length,
        enough: o.enough !== false, headline: tx(o.headline) || '아직 기간 흐름을 찾을 만큼 기록이 쌓이지 않았어요.', overview: tx(o.overview),
        sections: (Array.isArray(o.sections) ? o.sections : []).map(x => ({ h: tx(x && x.h), body: tx(x && x.body) })).filter(x => x.body).slice(0, 6),
        keep: strs(o.keep).slice(0, 2), ask: strs(o.ask).slice(0, 2), next: strs(o.next).slice(0, 3), ref: tx(o.ref), refNote: tx(o.refNote), basis: tx(o.basis) };
      PB.busy = 0;
      commit(s => { const u = logCost(D.getDay(D.today()), r, 'period'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; s.aiReports = [res].concat(s.aiReports || []).slice(0, 30); });
      if (!document.querySelector('.app-sheet')) openPeriod(res.id);
    } catch (er) {
      PB.busy = 0; PB.err = er instanceof AiErr ? er.message : '분석하지 못했어요. 잠시 뒤 다시 해 주세요.';
      if (!(er instanceof AiErr)) console.warn('AI 기간 분석', er);
      paintRp(); toast(PB.err, null, 6000);
    }
  }
  function periodText(x) {
    const li = arr => (arr || []).map(y => '- ' + y).join('\n');
    return [`AI 종합 분석 · ${PERIODS[x.p] || ''} ${dateLabel(x.from, { noWd: true })} – ${dateLabel(x.to, { noWd: true })}`, txtSec('핵심 통찰', x.headline), txtSec('이 기간 한눈에', x.overview), ...x.sections.map(s0 => txtSec(s0.h, s0.body)),
      txtSec('이어 가면 좋을 것', li(x.keep)), x.ref ? txtSec('함께 묵상할 말씀', x.ref + (x.refNote ? '\n' + x.refNote : '')) : '', txtSec('생각해 볼 질문', li(x.ask)), txtSec('다음 기간에 해 볼 것', li(x.next)), x.basis].filter(Boolean).join('\n\n');
  }
  function openPeriod(id) {
    const x = (st().aiReports || []).find(y => y.id === id); if (!x) return;
    openSheet(`${sheetHead('AI 종합 분석', `${PERIODS[x.p] || '기간'} · ${dateLabel(x.from, { noWd: true })} – ${dateLabel(x.to, { noWd: true })} · 기록 ${x.days}일`)}
      <div class="ai-full">
        ${periodBody(x)}
        <div class="ai-foot num"><p>${esc(PROV[x.provider] ? PROV[x.provider].co : '')} · ${esc(x.model || '')} · ${hm(x.at)}에 만듦${x.ctx ? ` · <span class="nw">개인 컨텍스트 ${x.ctx.toLocaleString('ko-KR')}자 반영</span>` : ''}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(x)}</div>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line ai-copy" data-act="rp-ai-copy" data-id="${esc(x.id)}" aria-label="분석 전체 복사" title="전체 복사">${COPY_ICO}</button><button type="button" class="btn btn--line" data-act="rp-ai-del" data-id="${esc(x.id)}">지우기</button><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }
  function periodBody(x) {
    const list = (en, ko, arr) => arr && arr.length ? `<section class="ai-sec">${secH(en, ko)}<ul class="ai-ul">${arr.map(y => `<li>${esc(y)}</li>`).join('')}</ul></section>` : '';
    return `<section class="ai-sec ai-today">${secH('PERIOD INSIGHT', '핵심 통찰')}<p class="ai-lead">${esc(x.headline)}</p>${x.overview ? `<div class="ai-p">${paras(x.overview)}</div>` : ''}</section>
        ${(x.sections || []).map(s0 => `<section class="ai-sec"><h5 class="ai-h">${esc(s0.h)}</h5><div class="ai-p">${paras(s0.body)}</div></section>`).join('')}
        ${list('KEEP', '이어 가면 좋을 것', x.keep)}
        ${x.ref ? `<div class="ai-verse"><span class="lbl">함께 묵상할 말씀</span><b>${esc(x.ref)}</b>${x.refNote ? `<p>${esc(x.refNote)}</p>` : ''}</div>` : ''}
        ${(x.ask || []).length ? `<section class="ai-sec ai-askq">${secH('A QUESTION FOR YOU', '생각해 볼 질문')}${x.ask.map(q => `<p class="ai-q">${esc(q)}</p>`).join('')}</section>` : ''}
        ${list('NEXT', '다음 기간에 해 볼 것', x.next)}
        ${x.basis ? `<p class="ai-basis">${esc(x.basis)}</p>` : ''}`;
  }

  Object.assign(acts, {
    'rp-period': el => { PB.p = el.dataset.v; PB.err = ''; paintRp(); },
    'rp-ai-run': () => askPeriod(),
    'rp-ai-open': el => openPeriod(el.dataset.id),
    'rp-ai-all': el => { const w = el.closest('.rp-ai-list'); w.querySelectorAll('.rp-more-it').forEach(x => { x.hidden = false; }); el.remove(); },
    'rp-ai-copy': async el => { const x = (st().aiReports || []).find(y => y.id === el.dataset.id); if (x) toast(await copyText(periodText(x)) ? '분석 전체를 복사했어요' : '복사하지 못했어요'); },
    'rp-ai-del': el => { const id = el.dataset.id, b = snapshot(); closeSheet(); commit(s => { s.aiReports = (s.aiReports || []).filter(y => y.id !== id); }); toast('분석을 지웠어요', () => restore(b)); },
    'ai-open': el => openBrief(el.dataset.date || D.today()),
    'ai-run': () => makeBrief(true),
    'ai-rerun': () => { closeSheet(); makeBrief(true); },
    'ai-night-open': el => openBrief(el.dataset.date || D.today(), 'night'),
    'ai-night-rerun': () => { closeSheet(); makeBrief(true, false, true); },
    'ai-night-wait': () => {
      const c = cfg(), end = st().settings.dayEnd || '23:30';
      if (!getKey(c.provider)) { toast('이 기기에 키를 넣으면 하루 마감 뒤에 분석해요'); return openPrefs(); }
      if (D.nowMin() < endMin()) return toast(`하루 마감(${end})이 지나면 오늘 기록으로 분석해요`);
      if (AI.busy) return toast('다른 분석이 끝나면 이어서 할게요');
      makeBrief(true, false, true);   // 마감 뒤인데 아직 없으면(끊김 · 자동 꺼짐) 누를 때 바로
    },
    'ai-q-regen': el => regenQs(el.dataset.tab),
    'tp-open': () => tpOpen(),
    'ai-tab-run': el => runTab(el.dataset.date, el.dataset.tab),
    'ai-memo-run': el => runMemo(el.dataset.date, el.dataset.id, !!el.dataset.again),
    'ai-memo-re': el => confirmBox('다시 만들까요?', '이 메모로 인사이트를 새로 써요. 지금 것은 새 것으로 바뀌고, 크레딧이 조금(백 원 안팎) 쓰여요.', '재생성', () => runMemo(el.dataset.date, el.dataset.id, false)),
    'ai-memo-open': el => openMemo(el.dataset.date, el.dataset.id),
    'ai-ent-run': el => runEnt(el.dataset.date, el.dataset.key),
    'ai-ent-re': el => confirmBox('다시 만들까요?', '이 글로 인사이트를 새로 써요. 지금 것은 새 것으로 바뀌고, 크레딧이 조금(백 원 안팎) 쓰여요.', '재생성', () => runEnt(el.dataset.date, el.dataset.key)),
    'ai-ent-open': el => openEnt(el.dataset.date, el.dataset.key),
    'ai-ask2': el => saveAsk(el.dataset.ref),
    'ai-ask2-run': el => runAsk(el.dataset.ref, +el.dataset.at),
    'ai-ent-copy': async el => { const t = entText(el.dataset.date, el.dataset.key); if (t) toast(await copyText(t) ? '인사이트 전체를 복사했어요' : '복사하지 못했어요'); },
    'ai-memo-copy': async el => { const t = memoText(el.dataset.date, el.dataset.id); if (t) toast(await copyText(t) ? '인사이트 전체를 복사했어요' : '복사하지 못했어요'); },
    'ai-tab-open': el => openTab(el.dataset.date, el.dataset.tab),
    'ai-tab-rerun': el => { closeSheet(); runTab(el.dataset.date, el.dataset.tab); },
    'tp-last': () => { const d = st().days[D.today()]; if (d && d.aiPaste) tpShow(d.aiPaste, TP.res !== d.aiPaste); },
    'ai-prefs': () => openPrefs(),
    'ai-on': () => { if (cfg().on) { setCfg({ on: false }); toast('AI 브리핑을 껐어요. 이제 아무것도 보내지 않아요'); } else askOn(); },
    'ai-auto': () => setCfg({ auto: !cfg().auto }),
    'ai-prov': el => { if (el.dataset.v !== cfg().provider) { AI.check = null; setCfg({ provider: el.dataset.v, model: '' }); } },
    'ai-key-del': () => { const c = cfg(); confirmBox('키 지우기', `이 기기에 저장한 ${PROV[c.provider].label} 키를 지워요. 콘솔의 키는 그대로예요.`, '지우기', () => { setKey(c.provider, ''); AI.check = null; paintKey(); toast('키를 지웠어요'); }, true); },
    'ai-check': () => checkKey(),
    'ai-copy': async el => { const t = insightText(el.dataset.k, el.dataset.date, el.dataset.tab); if (!t) return; toast(await copyText(t) ? '인사이트 전체를 복사했어요' : '복사하지 못했어요'); },
    'ai-ask-copy': async () => { try { await navigator.clipboard.writeText(ABOUT_ASK); toast('질문을 복사했어요. ChatGPT에 붙여 넣어 보세요'); } catch (e) { toast('복사하지 못했어요'); } }
  });
  A.changes['ai-key-in'] = el => { if (el.value.trim()) saveKey(el.value); };
  Object.assign(A.forms, {
    ai: f => {
      // 값을 먼저 다 읽고(키 저장 뒤 화면을 다시 그리면 칸이 바뀌어요) → 설정 저장 → 키 저장 · 연결 확인
      const c = cfg(), had = !!getKey(c.provider);
      const v = { k: f.k ? f.k.value.trim() : '', model: f.model.value.trim(), about: f.about.value, ws: f.ws ? f.ws.value.trim() : (c.ws || '') };
      setCfg({ model: v.model, about: v.about, ws: v.ws });
      if (v.k) { if (saveKey(v.k, true)) toast('키와 설정을 저장했어요'); return; }
      if (had && v.ws !== (c.ws || '')) checkKey();
      toast('저장했어요');
    }
  });
  // 미리보기는 펼칠 때 만들어요 (설정 화면을 그릴 때마다 만들지 않게)
  document.addEventListener('toggle', e => { if (e.target.closest && e.target.closest('.ai-prefs') && e.target.open) { const pre = $('#ai-pre'); if (pre) { const m = modeOf(D.nowMin()); pre.textContent = '[지시]\n' + SYS(m) + '\n\n[기록]\n' + buildInput(D.today(), m); } } }, true);
  // 다른 날로 넘어가면 다시 자동 확인
  document.addEventListener('visibilitychange', () => { if (!document.hidden) AI.err = AI.busy ? AI.err : ''; });
  /* ---------- 비용 보기 (#cost, v82): 더보기 › 비용 ----------
     그날 기록(day.aiLog)에 쌓인 '부를 때마다 계산한 추정 금액'을 모아 총액 · 이번 달(상한 대비) · 기능별 · 날짜별로 보여 줘요.
     · aiLog 가 생기기 전(v47 전) 브리핑은 브리핑에 남은 토큰으로 계산해서 넣어요(spentTotal 과 같은 규칙).
     · 금액이 없는 호출(ChatGPT · 단가표에 없는 모델)은 횟수만 세고 금액에선 빼요. 저장하지 않고 매번 기록에서 만들어요. */
  const KIND_L = [[/^open$/, 'DAY OPEN'], [/^close$/, 'DAY CLOSE'], [/^night$/, '오늘의 분석'], [/^brief$/, 'AI 브리핑'], [/^q-/, '오늘의 질문'], [/^tab-/, '회고 인사이트'], [/^memo$/, '메모 인사이트'], [/^entry$/, '회고 글 인사이트'], [/^ask$/, '인사이트 더 질문하기'], [/^prayer$/, '기도 응답 인사이트'], [/^meal$/, '식단 칼로리 추정'], [/^inbody$/, '인바디 결과지 읽기'], [/^ibai$/, '인바디 해석'], [/^health$/, '건강 코치'], [/^diet$/, '식단 AI 인사이트'], [/^period$/, '리포트 종합 분석'], [/^todo$/, '할 일 정리'], [/^sched$/, '일정 캡처 읽기'], [/^pdf$/, '묵상 자료 분석'], [/^pdf-q$/, '묵상 자료 질문']];
  const kindL = k => { const m = KIND_L.find(x => x[0].test(String(k || ''))); return m ? m[1] : '기타'; };
  function costDays() {
    const days = st().days, out = [];
    Object.keys(days).sort().reverse().forEach(k => {
      const d = days[k]; if (!d) return;
      const log = (d.aiLog || []).map(x => ({ at: x.at, kind: x.kind, model: x.model, usd: x.usd == null ? null : +x.usd }));
      if (d.brief && !log.some(x => x.kind === 'brief')) log.push({ at: d.brief.at, kind: 'brief', model: d.brief.model, usd: usdOf(d.brief.model, d.brief.usage), old: true });
      if (!log.length) return;
      log.sort((a, b) => (a.at || 0) - (b.at || 0));
      out.push({ k, log, usd: log.reduce((t, x) => t + (x.usd || 0), 0), full: [40, LOG_MAX].includes((d.aiLog || []).length) ? (d.aiLog || []).length : 0 });
    });
    return out;
  }
  const wonS = usd => '₩' + wonN(usd).toLocaleString('ko-KR');
  ui.costOpen = ui.costOpen || {};
  function costDay(x) {
    const T = D.today(), dt = D.parseD(x.k), open = !!ui.costOpen[x.k];
    const kinds = []; x.log.forEach(l => { const n = kindL(l.kind); if (!kinds.includes(n)) kinds.push(n); });
    return `<li class="rp-day cs-day${open ? ' open' : ''}"><button type="button" class="rp-head cs-head" data-act="cost-toggle" data-d="${x.k}" aria-expanded="${open}">
        <span class="rp-date num"><b>${dt.getDate()}</b><small>${D.WEEKDAYS[dt.getDay()]}요일</small></span>
        <span class="rp-sum"><span class="rp-t">${dateLabel(x.k, { noWd: true })}${x.k === T ? '<em>오늘</em>' : x.k === D.addDays(T, -1) ? '<em>어제</em>' : ''}</span><span class="rp-bits num">${x.log.length}번<i aria-hidden="true">·</i>${esc(kinds.join(' · '))}</span></span>
        <span class="cs-amt num">${wonS(x.usd)}</span></button>
      ${open ? `<ul class="cs-calls">${x.log.map(l => `<li><span class="cs-tm num">${l.at ? hm(l.at) : ''}</span><span class="cs-k">${esc(kindL(l.kind))}${l.old ? ' <small>토큰으로 계산</small>' : ''}<small class="cs-m">${esc(l.model || '')}</small></span><span class="cs-v num">${l.usd == null ? '<small>금액 모름</small>' : wonS(l.usd)}</span></li>`).join('')}</ul>${x.full ? `<p class="cs-note">이날은 마지막 ${x.full}번만 남아 있어요. 그보다 앞선 호출은 빠져 있을 수 있어요.</p>` : ''}` : ''}</li>`;
  }
  A.views.cost = function () {
    const c = cfg(), list = costDays(), mk = monthKey();
    const total = list.reduce((t, x) => t + x.usd, 0), calls = list.reduce((t, x) => t + x.log.length, 0), unk = list.reduce((t, x) => t + x.log.filter(l => l.usd == null).length, 0);
    const mon = list.filter(x => x.k.startsWith(mk)).reduce((t, x) => t + x.usd, 0), first = list.length ? list[list.length - 1].k : '';
    const pct = Math.min(100, wonN(mon) / capWon() * 100), left = leftUsd();
    const by = {}; list.forEach(x => x.log.forEach(l => { const n = kindL(l.kind); by[n] = by[n] || { n: 0, usd: 0 }; by[n].n++; by[n].usd += l.usd || 0; }));
    const kinds = Object.entries(by).sort((a, b) => b[1].usd - a[1].usd || b[1].n - a[1].n), top = kinds.length ? Math.max(...kinds.map(x => x[1].usd)) : 0;
    let m0 = '', days = '';
    list.forEach(x => { const m = x.k.slice(0, 7); if (m !== m0) { if (m0) days += '</ol>'; m0 = m; const ms = list.filter(y => y.k.startsWith(m)); days += `<h2 class="rp-mon"><b class="num">${+m.slice(5)}월</b><small class="num">${m.slice(0, 4)}</small><span class="rp-mon-n num">${ms.length}일 · ${wonS(ms.reduce((t, y) => t + y.usd, 0))}</span></h2><ol class="rp-list">`; } days += costDay(x); });
    if (m0) days += '</ol>';
    const fx = fxOf().toLocaleString('ko-KR');
    return `<div class="page rp-page cs-page"><div class="phead"><div><h1>Cost</h1><p>AI 비용 · 날마다 쓴 금액과 지금까지 합계</p></div></div>
      ${list.length ? `<section class="kcard cs-hero">
        <p class="cs-lbl">지금까지 쓴 금액 <em>추정</em></p>
        <p class="cs-big num">${wonS(total)}<span class="ai-usd">${dol(total)}</span></p>
        <p class="cs-sub num">${dateLabel(first, { noWd: true })}부터 ${dayNo(first)}일 · ${calls}번 불렀어요</p>
        <div class="cs-cap${pct >= 80 ? ' is-low' : ''}"><div class="cs-cap-h"><span>이번 달 <span class="num">${+mk.slice(5)}월</span></span><b class="num">${wonS(mon)} <span>/ ₩${capWon().toLocaleString('ko-KR')}</span></b></div><i style="--v:${pct.toFixed(1)}%" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="이번 달 상한 대비"></i>${left != null ? `<div class="cs-cap-f"><span>남은 잔액</span><b class="num">${wonS(Math.max(0, left))}</b></div>` : ''}${capHiRow()}</div>
      </section>
      <section class="cs-sec"><h2 class="cs-h">기능별</h2><ul class="cs-kinds">${kinds.map(([n, v]) => `<li><span class="cs-kn">${esc(n)}<small class="num">${v.n}번</small></span><b class="num">${wonS(v.usd)}</b><i style="--v:${top ? (v.usd / top * 100).toFixed(1) : 0}%"></i></li>`).join('')}</ul></section>
      <section class="cs-sec"><h2 class="cs-h">날짜별</h2>${days}</section>` : `<div class="kcard soft"><p class="muted">아직 AI를 부른 기록이 없어요. 브리핑 · 오늘의 질문 · 인사이트 · 종합 분석을 쓰면 날마다 금액이 쌓여요.</p></div>`}
      <p class="cs-foot">받은 토큰 수 × 공식 단가 × 환율 ${fx}원으로 계산한 추정치예요. 실제 청구 금액은 <a href="${PROV[c.provider].console}" target="_blank" rel="noopener">${PROV[c.provider].co} 콘솔</a>에서 확인해 주세요.${first ? ` ${dateLabel(first, { noWd: true })} 전에는 사용 기록이 없어요.` : ''}${unk ? ` 금액을 모르는 ${unk}번(ChatGPT · 단가표에 없는 모델)은 합계에서 빠져 있어요.` : ''} 이 앱에서 부른 것만 세요.</p>
    </div>`;
  };
  // v165: 사용이 정말 많은 달만 그 달에 한해 상한을 3만 원으로 (다음 달 1일엔 저절로 2만 원)
  const capHiRow = () => { const hi = capWon() > DAYAI.CAP; return `<div class="cs-cap-f cs-cap-up"><span>${hi ? `다음 달엔 ₩${DAYAI.CAP.toLocaleString('ko-KR')}으로 돌아가요` : `많이 쓴 달은 ₩${DAYAI.CAP_HI.toLocaleString('ko-KR')}까지`}</span><button type="button" class="link" data-act="cap-hi">${hi ? '되돌리기' : '이번 달만 올리기'}</button></div>`; };
  Object.assign(acts, {
    'cap-hi': () => {
      const hi = capWon() > DAYAI.CAP, set = v => commit(s => { s.settings.ai = Object.assign({}, cfg(), { capHi: v }); });
      if (hi) { set(''); toast(`이번 달 상한을 ₩${DAYAI.CAP.toLocaleString('ko-KR')}으로 되돌렸어요`); return; }
      confirmBox('이번 달만 상한 올리기', `이번 달(${+monthKey().slice(5)}월)만 AI 월 상한을 ₩${DAYAI.CAP_HI.toLocaleString('ko-KR')}으로 올려요. 다음 달 1일에는 저절로 ₩${DAYAI.CAP.toLocaleString('ko-KR')}으로 돌아가요.`, '올리기',
        () => { set(monthKey()); toast(`이번 달 상한을 ₩${DAYAI.CAP_HI.toLocaleString('ko-KR')}으로 올렸어요`); });
    },
    'cost-toggle': el => { const k = el.dataset.d; if (ui.costOpen[k]) delete ui.costOpen[k]; else ui.costOpen[k] = 1; const li = el.closest('.cs-day'), x = costDays().find(y => y.k === k); if (li && x) li.outerHTML = costDay(x); else render(); }
  });
  // v89: DAY OPEN · CLOSE 화면(js/dayui.js)이 같은 부르기 · 비용 · 본문 도구를 씀
  A.aiCore = { cfg, getKey, PROV, modelOf, callClaude, callGPT, AiErr, usdOf, won, money, wonN: usd => Math.round(usd * fxOf()), fxOf, costLine, setQs, paras, secH, plain, copyText, COPY_ICO, SPARK, hm, since, askOn, openPrefs, get CAP_WON() { return capWon(); }, capWon, spentMonth,
    logCost, leftUsd, KO_STYLE, STR, strs, txtSec, esc };   // v127: 묵상 자료(PDF, js/pdfnote.js)도 같이 씀
})();
