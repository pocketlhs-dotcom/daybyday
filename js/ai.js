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
  const AI = A.AI = { busy: false, err: '', tried: {}, boot: Date.now() };

  /* ---------- 설정 · 키 ---------- */
  const cfg = () => Object.assign({ on: false, provider: 'claude', model: '', auto: true, about: '', ws: '', bal: '', balAt: 0, fx: '' }, st().settings.ai || {});
  // 스위치를 누르면 화면을 다시 그려요. 그때 적고 있던 모델 · 소개 · 워크스페이스 칸이 지워지지 않게 함께 저장
  const formVals = () => { const f = document.querySelector('[data-form=ai]'); return f ? { model: f.model.value.trim(), about: f.about.value, ws: f.ws ? f.ws.value.trim() : cfg().ws, bal: f.bal ? numIn(f.bal.value) : cfg().bal, fx: f.fx ? numIn(f.fx.value) : cfg().fx } : {}; };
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
  const PRICE = [['claude-opus-5-5', 4, 20], ['claude-opus-5', 5, 25], ['claude-fable-5-2', 8, 40], ['claude-fable-5-1', 10, 50], ['claude-sonnet-5-5', 2, 10], ['claude-sonnet-5', 2, 10], ['claude-haiku-4-5', 1, 5]];
  const FX_DEF = 1320;   // 원/달러 기본값 (2026-12 초 시세 근처). 설정에서 바꿀 수 있어요
  function usdOf(model, u) {
    if (!u) return null;
    const m = String(model || ''), i = u.in || 0, o = u.out || 0;
    if (/^claude-haiku-5-5/.test(m)) { const big = i > 100000; return (i * (big ? 0.5 : 0.1) + o * (big ? 2.5 : 0.5)) / 1e6; }
    const p = PRICE.find(x => m === x[0] || m.startsWith(x[0] + '-2')) || PRICE.find(x => m.startsWith(x[0]));
    return p ? (i * p[1] + o * p[2]) / 1e6 : null;
  }
  const fxOf = () => +cfg().fx || FX_DEF;
  const won = usd => '₩' + Math.round(usd * fxOf()).toLocaleString('ko-KR');
  const dol = usd => usd > 0 && usd < 0.01 ? '<$0.01' : '$' + (Math.round(usd * 100) / 100).toFixed(2);
  const money = usd => `${won(usd)} <span class="ai-usd">(${dol(usd)})</span>`;
  // 한 번 부른 값을 그날 기록에 남김 (commit 안에서)
  function logCost(d, r, kind) { const usd = usdOf(r.model, r.usage); d.aiLog = (d.aiLog || []).concat([{ at: Date.now(), kind, model: r.model, in: r.usage.in, out: r.usage.out, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6 }]).slice(-40); return usd; }
  function spentSince(at) { let t = 0; Object.values(st().days).forEach(d => (d && d.aiLog || []).forEach(x => { if (x.at > at && x.usd) t += x.usd; })); return t; }
  const monthKey = () => D.today().slice(0, 7);
  function spentMonth() { let t = 0; Object.keys(st().days).forEach(k => { if (k.startsWith(monthKey())) (st().days[k].aiLog || []).forEach(x => { if (x.usd) t += x.usd; }); }); return t; }
  const leftUsd = () => { const c = cfg(); return c.bal === '' || c.bal == null ? null : +c.bal - spentSince(c.balAt || 0); };

  /* ---------- 보낼 내용 만들기 (앱 기록 → 읽기 쉬운 글) ---------- */
  const cut = (v, n) => { const t = String(v == null ? '' : v).replace(/\s+\n/g, '\n').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
  const wd = k => D.WEEKDAYS[D.parseD(k).getDay()];
  const catL = c => (D.CAT[c] || D.CAT.life).label;
  const JQ_LABEL = { grateful: '하나님께 감사한 것', attitude: '나의 마음과 태도', valuable: '가장 가치 있게 쓴 시간', learned: '새롭게 깨달은 것', improve: '내일 개선할 한 가지', work: '업무 성과', fix: '개선이 필요한 부분', concern: '고민과 방향성', spouseThx: '배우자에게 고마운 것', spouse: '배우자와의 관계 · 대화' };
  const DQ = ['오늘 읽은 말씀', '하나님은 어떤 분으로 드러나는가', '중심 메시지', '삶에 적용할 부분', '드리고 싶은 기도'];
  function jLabel(k, d) {
    const a = d && Array.isArray(d.aiQs) && d.aiQs.find(x => x.k === k); if (a) return a.q + ' (AI 질문)';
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
    if (d.events.length) { L.push('일정:'); d.events.forEach(e => L.push(`- ${e.start}–${e.end} ${cut(e.title, 60)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''} ${e.done ? '완료' : '안 함'}${e.done && e.act != null ? ` (실제 ${e.act}분)` : ''}${e.src && e.src.t === 'carry' ? ' (전날에서 넘어옴)' : ''}${e.memo ? ' 메모: ' + cut(e.memo, 120) : ''}`)); }
    const hs = s.habits.filter(h => h.active);
    if (hs.length) L.push(`습관: 한 것 ${hs.filter(h => d.habits[h.id]).map(h => h.name).join(', ') || '없음'} / 안 한 것 ${hs.filter(h => !d.habits[h.id]).map(h => h.name).join(', ') || '없음'}`);
    if (d.notes.length) { L.push('메모:'); d.notes.forEach(n => L.push(`- ${n.at} ${n.type === 'idea' ? '[아이디어] ' : n.type === 'insight' ? '[통찰] ' : ''}${cut(n.text, 300)}`)); }
    const j = d.journal || {}, jk = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && typeof j[x] === 'string' && j[x].trim());
    if (jk.length) { L.push('회고:'); jk.forEach(x => { if (x !== 'via') L.push(`- ${jLabel(x, d)}: ${cut(j[x], 700)}`); }); }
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
    L.push(d.events.length ? '일정:\n' + d.events.map(e => `- ${e.start}–${e.end} ${cut(e.title, 60)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''}${e.fixed ? ' 고정' : ''}${e.done ? ' 완료' : ''}`).join('\n') : '일정 없음');
    return L.join('\n');
  }
  function weekText(T) {
    const L = ['## 지난 7일 흐름'];
    for (let i = 7; i >= 1; i--) {
      const k = D.addDays(T, -i), d = st().days[k]; if (!d) { L.push(`- ${k}(${wd(k)}) 기록 없음`); continue; }
      const stt = D.dayStats(d), j = d.journal || {}, jn = Object.keys(j).filter(x => x !== 'savedAt' && String(j[x] || '').trim()).length;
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
  // 언제 부르느냐에 따라 보는 날이 달라요: 아침(~15시) 어제 → 오늘 / 저녁(18시~) 오늘 → 내일 / 낮 어제 + 오늘 지금까지
  const modeOf = nm => nm < 900 ? 'morning' : nm >= 1080 ? 'evening' : 'day';
  function buildInput(T, mode) {
    const Y = D.addDays(T, -1), N = D.addDays(T, 1), c = cfg(), now = D.fromMin(D.nowMin());
    const parts = [`지금: ${T} (${wd(T)}) ${now}` + (st().settings.name ? ` · 부르는 이름: ${st().settings.name}` : '')];
    if (String(c.about || '').trim()) parts.push('## 나에 대한 소개 (본인이 적음)\n' + cut(c.about, 6000));
    if (mode === 'evening') { parts.push(dayText(T, '오늘 기록 (지금까지)'), dayText(Y, '어제 기록'), planText(N, '내일 계획')); }
    else if (mode === 'day') { parts.push(dayText(Y, '어제 기록'), dayText(T, '오늘 기록 (지금까지)')); }
    else { parts.push(dayText(Y, '어제 기록'), planText(T, '오늘 계획')); }
    parts.push(criteriaText(), weekText(T), restText(T));
    return parts.filter(Boolean).join('\n\n');
  }
  const SYS = mode => `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 안에 있는 개인 코치예요. 이 사람은 신앙 · 업무 · 성장 · 건강 · 가정을 함께 기록해요.
기록을 읽고 ${mode === 'evening' ? '오늘 하루를 돌아보고, 내일을 위한' : mode === 'day' ? '어제와 오늘 지금까지를 돌아보고, 남은 오늘을 위한' : '어제를 돌아보고, 오늘을 위한'} 짧은 브리핑을 써 주세요.
규칙
- 한국어 존댓말, 짧고 쉬운 문장. 따뜻하지만 칭찬만 늘어놓지 말고 구체적으로.
- 기록에 있는 것만 근거로 말하고, 근거(일정 이름 · 회고 문장 · 숫자)를 짧게 짚어 주세요. 없는 사실을 지어내지 마세요.
- '놓치고 있는 것'은 반복해서 미뤄진 일, 안 지켜진 습관, 다가오는 마감, 회고나 묵상에서 스스로 다짐했지만 계획에 없는 일, 가정 · 쉼 · 건강의 빈자리를 찾아요.
- 제안은 바로 할 수 있는 행동으로, 가능하면 시간이나 일정 이름과 함께.
- 성경 구절 본문을 새로 인용하거나 만들어 넣지 마세요. 기록에 적힌 말씀은 언급해도 돼요. 설교하듯 말하지 마세요.
- 기록이 적으면 적다고 솔직히 말하고, 무엇을 기록하면 좋을지 한 가지만 제안해요.
- 각 항목은 한 문장, 길어도 두 문장.
- questions: 오늘 밤 회고에서 답할 맞춤 질문 9개. '회고 기준'(이 사람이 매일 쓰는 회고 질문)과 같은 세 축(신앙 · 인사이트 · 배우자)마다 3개씩, 매일 쓰는 질문과 겹치지 않게, 그 기준의 결을 따르되 최근 기록의 구체적인 장면 · 다짐 · 놓친 부분을 짚어서 오늘만 할 수 있는 질문으로. 예/아니오로 끝나지 않게, 짧고 따뜻하게. 기록이 적은 축은 기준 질문을 조금 바꿔 쓰면 돼요.`;
  const SCHEMA = {
    type: 'object', additionalProperties: false,
    required: ['headline', 'review', 'flow', 'missed', 'suggest', 'questions'],
    properties: {
      headline: { type: 'string', description: '카드에 보일 한두 문장 요약 (60자 안팎)' },
      review: { type: 'string', description: '돌아보기: 3–5문장' },
      flow: { type: 'array', items: { type: 'string' }, description: '눈에 띄는 흐름 2–4개' },
      missed: { type: 'array', items: { type: 'string' }, description: '놓치고 있는 것 1–4개' },
      suggest: { type: 'array', items: { type: 'string' }, description: '제안 2–4개' },
      questions: { type: 'array', description: '오늘 밤 회고 질문 정확히 9개: 신앙 3개 · 인사이트 3개 · 배우자 3개', items: { type: 'object', additionalProperties: false, required: ['tab', 'q'], properties: { tab: { type: 'string', enum: ['faith', 'insight', 'spouse'] }, q: { type: 'string', description: '질문 한 문장 (40자 안팎, 물음표로 끝남)' } } } }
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
  async function req(method, url, headers, body, ms = 150000) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    let r;
    try { r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' }); }
    catch (e) { throw new AiErr(e && e.name === 'AbortError' ? '응답이 너무 오래 걸려서 멈췄어요. 잠시 뒤 다시 해 주세요.' : navigator.onLine === false ? '인터넷에 연결되지 않았어요.' : '연결하지 못했어요. 인터넷 연결을 확인하고, 계속되면 키를 지우고 다시 넣어 주세요.'); }
    finally { clearTimeout(t); }
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) {
      const msg = (j && j.error && (j.error.message || j.error.type)) || '';
      const e = new AiErr(`${explain(r.status, msg)} (${r.status}${msg ? ' · ' + String(msg).slice(0, 120) : ''})`);
      e.status = r.status; e.raw = msg; throw e;
    }
    return j;
  }
  const post = (url, headers, body) => req('POST', url, headers, body);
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
    // 안전 분류기가 거절하면 서버가 다른 모델로 이어 답하게 (지원 모델만). 이 옵션이 거절되면 빼고 한 번 더
    if (!noFb && FALLBACK_OK.test(model)) body.fallbacks = 'default';
    let j;
    try { j = await claudeTry(way => post('https://api.anthropic.com/v1/messages', headers(way), body)); }
    catch (e) { if (!noFb && body.fallbacks && e.status === 400 && /fallback|beta/i.test(e.raw || '')) return callClaude(key, model, sys, input, true, o); throw e; }
    if (j.stop_reason === 'refusal') throw new AiErr('AI가 이번 요청에 답하지 않았어요. 잠시 뒤 다시 해 주세요.');
    if (j.stop_reason === 'max_tokens') throw new AiErr('답이 길어 중간에 끊겼어요. 다시 해 주세요.');
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return { text, model: j.model || model, usage: { in: j.usage && j.usage.input_tokens || 0, out: j.usage && j.usage.output_tokens || 0 } };
  }
  async function callGPT(key, model, sys, input, o = {}) {
    const j = await post('https://api.openai.com/v1/responses', { 'content-type': 'application/json', authorization: 'Bearer ' + key }, {
      model, input: [{ role: 'system', content: sys }, { role: 'user', content: input }], max_output_tokens: o.max || 16000,
      text: { format: { type: 'json_schema', name: o.name || 'briefing', schema: o.schema || SCHEMA, strict: true } }
    });
    if (j.status === 'incomplete') throw new AiErr('답이 중간에 끊겼어요. 다시 해 주세요.');
    const msg = (j.output || []).find(o => o.type === 'message'), part = msg && (msg.content || []).find(c => c.type === 'output_text' || c.type === 'refusal');
    if (!part || part.type === 'refusal') throw new AiErr('AI가 이번 요청에 답하지 않았어요. 잠시 뒤 다시 해 주세요.');
    return { text: part.text, model: j.model || model, usage: { in: j.usage && j.usage.input_tokens || 0, out: j.usage && j.usage.output_tokens || 0 } };
  }
  const strs = v => (Array.isArray(v) ? v : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, 6);
  async function makeBrief(manual, force) {
    const c = cfg(), key = getKey(c.provider);
    if (!c.on) { if (manual) askOn(); return; }
    if (!key) { if (manual) { toast('이 기기에 키를 먼저 넣어 주세요'); openPrefs(); } return; }
    if (AI.busy) return;
    if (navigator.onLine === false) { AI.err = '인터넷에 연결되면 만들 수 있어요.'; render(); return; }
    const T = D.today(), mode = modeOf(D.nowMin()), model = modelOf(c), d0 = st().days[T];
    // 같은 날 여러 번 누르면 비용이 쌓이니 3번째부터는 한 번 물어봐요 (자동은 하루 한 번뿐)
    if (manual && !force && d0 && (d0.briefN || 0) >= 3) return confirmBox('오늘 또 분석할까요?', `오늘 이미 ${d0.briefN}번 만들었어요. 한 번 부를 때마다 충전한 크레딧이 조금씩 쓰여요.`, '다시 분석', () => makeBrief(true, true));
    AI.busy = true; AI.err = ''; AI.tried[T] = true; render();
    try {
      const input = buildInput(T, mode), sys = SYS(mode);
      const r = c.provider === 'gpt' ? await callGPT(key, model, sys, input) : await callClaude(key, model, sys, input);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const brief = { at: Date.now(), mode, provider: c.provider, model: r.model, usage: r.usage, headline: String(o.headline || '').trim(), review: String(o.review || '').trim(), flow: strs(o.flow), missed: strs(o.missed), suggest: strs(o.suggest) };
      if (!brief.headline) throw new AiErr('답이 비어 있어요. 다시 해 주세요.');
      AI.busy = false;
      const raw = (Array.isArray(o.questions) ? o.questions : []).map(x => ({ tab: ['faith', 'insight', 'spouse'].includes(x && x.tab) ? x.tab : 'insight', q: String(x && x.q || '').trim() })).filter(x => x.q);
      const qs = ['faith', 'insight', 'spouse'].flatMap(t => raw.filter(x => x.tab === t).slice(0, 3));   // 탭마다 3개까지
      commit(() => {
        const d = D.getDay(T); const usd = logCost(d, r, 'brief'); if (usd != null) brief.usd = Math.round(usd * 1e6) / 1e6; d.brief = brief; d.briefN = (d.briefN || 0) + 1;
        // 오늘의 회고 질문: 이미 답을 적은 질문이 있으면 그대로 두고(답이 질문과 함께 남게), 아니면 새 질문으로
        const j = d.journal || {}, answered = (d.aiQs || []).some(x => String(j[x.k] || '').trim());
        if (qs.length && !answered) { const n = {}; d.aiQs = qs.map(x => ({ k: 'ai-' + x.tab + '-' + (n[x.tab] = (n[x.tab] || 0) + 1), q: x.q, tab: x.tab, at: brief.at })); }
      });
      if (manual && !document.querySelector('.app-sheet')) openBrief(T);
    } catch (e) {
      AI.busy = false; AI.err = e instanceof AiErr ? e.message : '알 수 없는 문제로 만들지 못했어요.';
      if (!(e instanceof AiErr)) console.warn('AI 브리핑', e);
      render();
    }
  }
  /* ---------- 회고 '오늘의 질문' 다시 만들기 (탭 하나 · 3개) ----------
     · 그 탭에서 답을 적은 질문은 문구 · 답 그대로 두고, 답이 없는 질문만 새로 바꿔요 (다 적었으면 부르지 않음)
     · 질문만 받는 작은 요청(effort low) → 브리핑보다 훨씬 적게 들어요. 누르는 동안 버튼은 잠기고, 같은 탭 3번째부터는 한 번 물어봐요 */
  const TABL = { faith: '신앙', insight: '인사이트', spouse: '배우자' };
  const QSCHEMA = { type: 'object', additionalProperties: false, required: ['questions'], properties: { questions: { type: 'array', description: '새 질문 정확히 요청한 개수만큼', items: { type: 'string', description: '질문 한 문장 (40자 안팎, 물음표로 끝남)' } } } };
  const QSYS = (tab, n) => `당신은 한 사람의 생활 기록 앱 'DAY BY DAY' 안에 있는 개인 코치예요. 기록을 읽고 오늘 밤 회고에서 답할 '${TABL[tab]}' 질문 ${n}개를 새로 만들어 주세요.
- '회고 기준'(이 사람이 매일 쓰는 회고 질문) 중 [${TABL[tab]}] 질문의 결을 따르되, 매일 쓰는 질문과 겹치지 않게.
- 최근 기록의 구체적인 장면 · 다짐 · 놓친 부분을 짚어서 오늘만 할 수 있는 질문으로. 기록에 없는 사실은 지어내지 마세요.
- '이미 있는 질문'과 '마음에 들지 않은 질문'과는 다른 각도로. 비슷한 말 바꾸기는 안 돼요.
- 한국어 존댓말, 예/아니오로 끝나지 않게, 짧고 따뜻하게. 성경 구절 본문을 새로 인용하지 마세요.`;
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
    if (n <= 0) return toast('세 질문 모두 답을 적어서 바꾸지 않았어요');
    const cnt = (d0 && d0.aiQn && d0.aiQn[tab]) || 0;
    if (!force && cnt >= 2) return confirmBox('또 새로 만들까요?', `오늘 ${TABL[tab]} 질문을 이미 ${cnt}번 새로 만들었어요. 부를 때마다 충전한 크레딧이 조금씩 쓰여요.`, '새로 만들기', () => regenQs(tab, true));
    A.jFlush && A.jFlush();
    qBusy[tab] = true; paintRegen();
    try {
      const old = cur.filter(x => !ansd(d0, x.k)).map(x => x.q), seen = [].concat(old, (d0 && d0.aiQsOld || []).filter(x => x.tab === tab).map(x => x.q));
      const input = buildInput(T, modeOf(D.nowMin())) + (keep.length ? '\n\n## 이미 있는 질문 (답을 적어서 그대로 둠)\n' + keep.map(x => '- ' + x.q).join('\n') : '') + (seen.length ? '\n\n## 마음에 들지 않은 질문 (이것과 다르게)\n' + seen.slice(-9).map(x => '- ' + x).join('\n') : '') + `\n\n새 [${TABL[tab]}] 질문 ${n}개를 주세요.`;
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
  const CATS = ['faith', 'work', 'biz', 'growth', 'family', 'health', 'rest', 'life'];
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
  const TP = { busy: false, res: null, day: 'today', pick: {}, min: {} };
  const PASTE_ICO = '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V3.5h6V5M9 11h6M9 14.5h4"/></svg>';
  // 오늘 화면 카드 밑 한 줄 (AI 켜짐 · 오늘일 때만)
  A.aiPasteRow = function (T) {
    if (T !== D.today() || !cfg().on) return '';
    const last = st().days[T] && st().days[T].aiPaste;
    return `<div class="ai-paste"><button type="button" class="ai-paste-go" data-act="tp-open">${PASTE_ICO}<span>대화 붙여 넣고 할 일 정리</span></button>${last && last.tasks && last.tasks.length ? `<button type="button" class="ai-paste-last" data-act="tp-last">최근 ${last.tasks.length}개</button>` : ''}</div>`;
  };
  const tpFoot = (a, b) => `<div class="sh-foot">${a}${b}</div>`;
  function tpInput(prev) {
    return `<div class="sh-head"><div><div class="dp-ttl"><h4>대화 붙여 넣기</h4><button type="button" class="dp-clip" data-tp="clip" aria-label="복사해 둔 글을 아래 칸에 붙여 넣기" title="복사해 둔 글 붙여 넣기">${PASTE_ICO}</button></div><p class="muted" style="margin-top:2px">아이콘을 누르면 복사해 둔 대화가 아래에 들어가요</p></div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
      <div class="tp-body"><textarea class="inp tp-t" id="tp-t" rows="9" placeholder="ChatGPT와 나눈 대화, 받은 카톡 · 메일을 그대로 붙여 넣어 주세요. 해야 할 일과 걸릴 시간을 정리해 드려요.">${esc(prev || '')}</textarea>
      <p class="muted tp-note">붙여 넣은 글은 정리에만 쓰고 앱에 저장하지 않아요.</p></div>
      ${tpFoot('<button type="button" class="btn btn--line" data-act="close-sheet">취소</button>', `<button type="button" class="btn btn--primary" data-tp="run"${prev && prev.trim() ? '' : ' disabled'}>${TP.busy ? '정리하는 중…' : '할 일 정리'}</button>`)}`;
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
    let m = from; const evs = day.events.slice().sort((a, b) => D.toMin(a.start) - D.toMin(b.start));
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
    if (!text || TP.busy) return;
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
  // 시트 하나에서 입력 ↔ 결과를 바꿔 그려요 (버튼은 data-tp 로 위임)
  function tpShow(res, fresh) {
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
        if (!navigator.clipboard || !navigator.clipboard.readText) return hint('여기서는 바로 붙일 수 없어요. 아래 칸을 길게 눌러 붙여 넣어 주세요');
        let v = ''; try { v = await navigator.clipboard.readText(); } catch (er) { return hint('붙여 넣기가 막혔어요. 아래 칸을 길게 눌러 붙여 넣어 주세요'); }
        if (!String(v || '').trim()) return hint('복사해 둔 글이 없어요. 대화를 복사한 뒤 다시 눌러 주세요');
        t.value = v.replace(/\r\n?/g, '\n'); t.scrollTop = 0; ok.disabled = false;
      }
      if (a === 'run') tpRun(el);
      if (a === 'again') { el.innerHTML = tpInput(''); }
      if (a === 'pick') { TP.pick[b.dataset.i] = !TP.pick[b.dataset.i]; el.innerHTML = tpResult(TP.res); }
      if (a === 'day') { TP.day = b.dataset.v; el.innerHTML = tpResult(TP.res); }
      if (a === 'add') tpAdd(el);
    });
    el.addEventListener('change', e => { const s = e.target.closest('[data-tp=min]'); if (s) { TP.min[s.dataset.i] = +s.value; el.innerHTML = tpResult(TP.res); } });
    el.addEventListener('input', e => { if (e.target.id === 'tp-t') { const ok = $('[data-tp=run]', el); if (ok && !TP.busy) ok.disabled = !e.target.value.trim(); } });
  }
  function tpOpen() {
    const c = cfg();
    if (!c.on) return askOn();
    if (!getKey(c.provider)) { toast('이 기기에 키를 먼저 넣어 주세요'); return openPrefs(); }
    openSheet(tpInput(''), tpMount);
  }

  // 아침 자동: 그날 처음 열 때 한 번. 클라우드 동기화가 끝난 뒤(다른 기기가 이미 만들었으면 그걸 보여 줌)
  function autoTry(T, n = 0) {
    if (T !== D.today() || AI.busy || document.hidden) return;
    const settling = Date.now() - AI.boot < 3500 || S.status === 'busy';
    if (settling && n < 15) { setTimeout(() => autoTry(T, n + 1), 1500); return; }
    const d = st().days[T]; if (d && d.brief) return;
    makeBrief(false);
  }

  /* ---------- 오늘 화면 카드 ---------- */
  const hm = ts => { const d = new Date(ts), h = d.getHours(), m = d.getMinutes(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + D.pad(m); };
  // 회고 화면이 부름: 그날의 AI 질문 [{k, q, tab}] (AI 를 꺼도 이미 답을 적은 질문은 계속 보여요)
  A.aiQs = function (date) {
    const d = st().days[date]; if (!d || !Array.isArray(d.aiQs)) return [];
    const j = d.journal || {};
    return cfg().on ? d.aiQs : d.aiQs.filter(x => String(j[x.k] || '').trim());
  };
  A.aiCard = function (T) {
    const c = cfg(), isT = T === D.today(), d = st().days[T], b = d && d.brief;
    if (!isT && !b) return '';
    if (isT && c.on && c.auto && !b && !AI.busy && !AI.err && !AI.tried[T] && getKey(c.provider) && D.nowMin() >= 240) { AI.tried[T] = true; setTimeout(() => autoTry(T), 0); }
    const go = (lbl, act) => `<button type="button" class="ai-go" data-act="${act}">${lbl}</button>`;
    let meta = '', head = '', side = '', main = 'ai-open', cls = '';
    if (isT && AI.busy) { meta = '만드는 중'; head = '기록을 읽고 정리하고 있어요…'; cls = ' is-busy'; main = ''; }
    else if (b) { meta = `${hm(b.at)} · ${PROV[b.provider] ? PROV[b.provider].label : 'AI'}`; head = esc(b.headline); side = '<span class="ai-chev" aria-hidden="true">' + ICON.right.replace('ico24', 'ico24 s16') + '</span>'; if (isT && AI.err) meta += ' · 새로 만들기 실패'; }
    else if (!c.on) { head = '켜면 매일 아침 어제 기록을 읽고 흐름과 놓친 부분을 정리해 드려요.'; side = go('켜기', 'ai-prefs'); main = 'ai-prefs'; cls = ' is-off'; }
    else if (!getKey(c.provider)) { head = `이 기기에 ${PROV[c.provider].label} 키를 넣으면 시작해요.`; side = go('키 넣기', 'ai-prefs'); main = 'ai-prefs'; cls = ' is-off'; }
    else if (AI.err) { meta = '만들지 못했어요 · 눌러서 설정 보기'; head = esc(AI.err); side = go('다시', 'ai-run'); main = 'ai-prefs'; cls = ' is-err'; }
    else { head = c.auto && D.nowMin() < 240 ? '새벽 4시가 지나면 앱을 열 때 만들어 드려요.' : '아직 브리핑이 없어요. 지금 바로 받을 수 있어요.'; side = go('지금 분석', 'ai-run'); main = ''; }
    const top = `<span class="ai-top">${SPARK}<span class="ai-lbl">AI 브리핑</span>${meta ? `<span class="ai-meta num">${meta}</span>` : ''}</span>`;
    const inner = `${top}<span class="ai-head">${head}</span>${cls === ' is-busy' ? '<i class="ai-bar" aria-hidden="true"></i>' : ''}`;
    return `<section class="ai-card${cls}" aria-label="AI 브리핑" aria-busy="${isT && AI.busy}">${main ? `<button type="button" class="ai-main" data-act="${main}" data-date="${T}">${inner}</button>` : `<div class="ai-main">${inner}</div>`}${side}</section>`;
  };

  /* ---------- 자세히 보기 (시트) ---------- */
  const LBL = { morning: ['어제 돌아보기', '오늘 제안'], day: ['돌아보기', '남은 오늘 제안'], evening: ['오늘 돌아보기', '내일 제안'] };
  function openBrief(T) {
    const d = st().days[T], b = d && d.brief; if (!b) return;
    const L = LBL[b.mode] || LBL.morning, isT = T === D.today();
    const list = (t, arr) => arr.length ? `<section class="ai-sec"><h5>${t}</h5><ul class="ai-ul">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
    openSheet(`${sheetHead('AI 브리핑', `${dateLabel(T)} · ${hm(b.at)}에 만듦`)}
      <div class="ai-full">
        <p class="ai-lead">${esc(b.headline)}</p>
        ${b.review ? `<section class="ai-sec"><h5>${L[0]}</h5><p>${esc(b.review)}</p></section>` : ''}
        ${list('눈에 띄는 흐름', b.flow)}${list('놓치고 있는 것', b.missed)}${list(L[1], b.suggest)}
        <div class="ai-foot num"><p>${esc(PROV[b.provider] ? PROV[b.provider].co : '')} · ${esc(b.model || '')}${b.usage && b.usage.in ? ` · <span class="nw">읽은 양 ${b.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${b.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${costLine(b)}</div>
      </div>
      <div class="sh-foot">${isT ? `<button type="button" class="btn btn--line" data-act="ai-rerun"${AI.busy ? ' disabled' : ''}>다시 분석</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }

  // 시트 아래 금액 줄: 이번 분석 · 남은 잔액(추정). 잔액을 안 적었으면 적는 곳으로
  function costLine(b) {
    const usd = b.usd != null ? b.usd : usdOf(b.model, b.usage); if (usd == null) return '';
    const left = leftUsd(), low = left != null && left < 2;
    return `<dl class="ai-cost${low ? ' is-low' : ''}"><div><dt>이번 분석 <em>추정</em></dt><dd>${money(usd)}</dd></div>${left == null ? `<div><dt>남은 잔액</dt><dd><button type="button" class="link" data-act="ai-prefs">잔액 적기</button></dd></div>` : `<div><dt>남은 잔액${low ? ' · 곧 충전이 필요해요' : ''}</dt><dd>${money(Math.max(0, left))}</dd></div>`}</dl>`;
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
          <label class="ai-num"><span>환율</span><input class="inp num" name="fx" inputmode="numeric" value="${esc(c.fx === '' ? '' : String(c.fx))}" placeholder="${FX_DEF}" autocomplete="off" aria-label="환율 (원/달러)"><b>원</b></label></div>
          <p class="muted ai-help">${left == null ? `콘솔 → Billing 에 보이는 잔액(달러)을 적으면, 그 뒤로 쓴 만큼 빼서 남은 금액을 보여 줘요.` : `${new Date(c.balAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}에 적은 뒤 쓴 금액 약 ${money(since)} · 남은 약 <b>${money(Math.max(0, left))}</b>`} 이번 달 쓴 금액 약 ${money(spentMonth())}. 충전하면 콘솔 잔액을 다시 적어 주세요.</p></div>`;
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
    </section>`;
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

  Object.assign(acts, {
    'ai-open': el => openBrief(el.dataset.date || D.today()),
    'ai-run': () => makeBrief(true),
    'ai-rerun': () => { closeSheet(); makeBrief(true); },
    'ai-q-regen': el => regenQs(el.dataset.tab),
    'tp-open': () => tpOpen(),
    'tp-last': () => { const d = st().days[D.today()]; if (d && d.aiPaste) tpShow(d.aiPaste, TP.res !== d.aiPaste); },
    'ai-prefs': () => openPrefs(),
    'ai-on': () => { if (cfg().on) { setCfg({ on: false }); toast('AI 브리핑을 껐어요. 이제 아무것도 보내지 않아요'); } else askOn(); },
    'ai-auto': () => setCfg({ auto: !cfg().auto }),
    'ai-prov': el => { if (el.dataset.v !== cfg().provider) { AI.check = null; setCfg({ provider: el.dataset.v, model: '' }); } },
    'ai-key-del': () => { const c = cfg(); confirmBox('키 지우기', `이 기기에 저장한 ${PROV[c.provider].label} 키를 지워요. 콘솔의 키는 그대로예요.`, '지우기', () => { setKey(c.provider, ''); AI.check = null; paintKey(); toast('키를 지웠어요'); }, true); },
    'ai-check': () => checkKey(),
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
})();
