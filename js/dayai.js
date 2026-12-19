/* DAY BY DAY · DAY OPEN · DAY CLOSE 공통 엔진 (v89)
   앱(브라우저)과 서버(GitHub Actions · server/dayai.mjs)가 같은 파일을 씁니다. 화면 코드는 없어요.
   · DAY OPEN  : 매일 06:00 (Asia/Seoul) 하루를 여는 글. 전날 DAY CLOSE · 최근 7일 말씀/묵상/회고 · 30일 흐름 · 장기 기억 · 오늘 일정을 읽어요
   · DAY CLOSE : 매일 23:00 하루를 정리하는 글. 오늘 DAY OPEN · 오늘 기록 전체 · 과거 비슷한 상황(장기 기억 · 최근 CLOSE)을 읽어요
   · v284: 기도(제목 내용 · 응답 · 기도 시간 · 기도 메모) · 설교 노트 · 독서 · 메모 폴더 이름 · 식단과 운동 한 줄 · 체중 · 남은 할 일 · 이번 주 목표도 읽어요. CLOSE 에도 기도 제목 · 진행 중인 일
   · 두 글은 서로 이어져요: CLOSE 의 '내일로 이어갈 인사이트(carry)'가 다음 날 OPEN 의 핵심 입력이고, CLOSE 가 장기 기억(ai-mem)을 고쳐 써요
   저장 (Firestore users/<uid>/docs, 다른 문서와 같은 { v, updatedAt, json } 모양):
     ai-YYYY-MM : { 'YYYY-MM-DD': { open: Result, close: Result } }   ← 같은 날 · 같은 종류는 한 번만 (자동 생성은 있으면 건너뜀)
     ai-mem     : 장기 기억 { v, at, themes[], values[], growth[], carry }
     ai-run     : 서버가 마지막으로 돌린 결과 { open:{ date, at, ok, msg }, close:{...} } (설정 화면에 보여 줌)
   필요한 것: window.DBD(data.js) · window.BIBLE(bible.js). 상태(state)는 인자로 받아요 (서버에서도 쓰려고) */
(function (G) {
  const D = G.DBD, B = G.BIBLE;
  const V = 1;
  const AT = { open: 6 * 60, close: 23 * 60 };            // 만드는 시각 (분, Asia/Seoul)
  const LABEL = { open: 'DAY OPEN', close: 'DAY CLOSE' };
  const monthDoc = date => 'ai-' + String(date).slice(0, 7);
  const MEM = 'ai-mem', RUN = 'ai-run';

  /* ---------- 글 도구 ---------- */
  const cut = (v, n) => { const t = String(v == null ? '' : v).replace(/\s+\n/g, '\n').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
  const wd = k => D.WEEKDAYS[D.parseD(k).getDay()];
  const catL = c => (D.CAT[c] || D.CAT.life).label;
  const JUNK = /^(테스트|test|testing|받아쓰기|마이크|아아+|아 아|음+|ㅇ+|ㅋ+|ㅎ+|\.+|-+|\?+|1+|가나다.*|하나 둘.*|asdf.*|qwer.*)[\s.!?]*$/i;
  function junk(v) {
    const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (t.length < 3 || JUNK.test(t)) return true;
    if (/(^|\s)(테스트|test)(\s|$)/i.test(t) && t.length < 40) return true;
    const u = new Set(t.replace(/\s/g, '')); return t.length >= 6 && u.size <= 2;
  }
  const keep = (v, n) => junk(v) ? '' : cut(v, n);
  const JQ_LABEL = { grateful: '하나님께 감사한 것', attitude: '나의 마음과 태도', valuable: '가장 가치 있게 쓴 시간', learned: '새롭게 깨달은 것', improve: '내일 개선할 한 가지', work: '업무 성과', fix: '개선이 필요한 부분', concern: '고민과 방향성', spouseThx: '배우자에게 고마운 것', spouse: '배우자와의 관계 · 대화' };
  const DQ = ['오늘 읽은 말씀', '하나님은 어떤 분으로 드러나는가', '중심 메시지', '삶에 적용할 부분', '드리고 싶은 기도'];
  const TABK = { faith: '신앙', insight: '인사이트', spouse: '배우자' };
  const hmOf = ts => { const d = new Date(ts); if (isNaN(d)) return ''; const h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + D.pad(d.getMinutes()); };
  const jStr = v => typeof v === 'string' ? v : Array.isArray(v) ? v.filter(x => x && String(x.t || '').trim()).map(x => (x.at ? `[${hmOf(x.at)}] ` : '') + String(x.t).trim()).join('\n') : '';
  function jLabel(s, k, d) {
    const a = d && Array.isArray(d.aiQs) && d.aiQs.find(x => x.k === k); if (a) return a.q + ' (AI 질문)';
    const fm = /^(?:free|log)-(\w+)$/.exec(k);
    if (fm && TABK[fm[1]]) return `오늘의 기록 · ${TABK[fm[1]]} (질문 없이 적은 글)`;
    const qs = [].concat(s.settings.journalQs || [], s.settings.journalQsGone || []);
    const q = qs.find(x => x && x.k === k); return q ? q.q : JQ_LABEL[k] || k;
  }
  function devoLines(s, v) {
    const tpl = Array.isArray(v.items) && v.items.length ? v.items : Array.isArray(s.faith.devoTpl) && s.faith.devoTpl.length ? s.faith.devoTpl : null;
    const out = [];
    if (tpl) tpl.forEach(x => { if (String(v[x.k] || '').trim()) out.push(`- ${x.l}: ${cut(v[x.k], 700)}`); });
    else ['d1', 'd2', 'd3', 'd4'].forEach(k => { if (String(v[k] || '').trim()) out.push(`- ${cut(v[k], 700)}`); });
    DQ.forEach((l, i) => { const x = v['q' + (i + 1)]; if (String(x || '').trim()) out.push(`- ${l}: ${cut(x, 700)}`); });
    return out;
  }
  // 그날 통독한 장 (책 이름으로)
  function readOn(s, k) {
    const by = {};
    for (const b in s.faith.read || {}) for (const ch in s.faith.read[b]) if (s.faith.read[b][ch] === k) (by[b] = by[b] || []).push(+ch);
    return Object.keys(by).map(b => { const bk = B.byId[b], a = by[b].sort((x, y) => x - y); return `${bk ? bk.name : b} ${a.length > 2 ? a[0] + '–' + a[a.length - 1] : a.join(', ')}장`; });
  }
  // 빠른 메모 폴더 이름 (v284) · 폴더가 없으면 빈 글
  function folderOf(s, n) { const f = n && n.folder && (s.memoFolders || []).find(x => x && x.id === n.folder); return f && f.name ? `[${cut(f.name, 20)} 폴더] ` : ''; }
  // 하루의 정성 기록 (full = 그날이 중심이면 길게)
  function qualText(s, k, full) {
    const d = s.days[k], n = full ? 2000 : 450, L = [];
    if (d) {
      if (d.mood || d.condition) L.push(`마음 · 컨디션: ${d.mood || '–'}${d.condition ? ' · 컨디션 ' + d.condition + '/5' : ''}`);
      const vs = d.verse; if (vs && !junk(vs.text)) L.push(`직접 옮겨 적은 말씀 (${B.refLabel(vs.book, vs.ch, vs.vs)}): ${cut(vs.text, full ? 800 : 200)}`);
      const j = d.journal || {}, jl = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && jStr(j[x])).map(x => [jLabel(s, x, d), keep(jStr(j[x]), n)]).filter(x => x[1]);
      if (jl.length) { L.push('회고:'); jl.forEach(([q, a]) => L.push(`- (${q}) ${a}`)); }
      const nt = (d.notes || []).map(x => [x, keep(x.text, full ? 800 : 250)]).filter(x => x[1]);
      if (nt.length) { L.push('메모:'); nt.forEach(([x, t]) => L.push(`- ${x.type === 'idea' ? '[아이디어] ' : x.type === 'insight' ? '[인사이트] ' : ''}${folderOf(s, x)}${t}`)); }
      const pm = (d.pray || []).reduce((a, f) => a + (+f.min || 0), 0); if (pm) L.push(`기도 시간: ${pm}분`);
    }
    s.faith.devotions.filter(v => v.date === k).forEach(v => { const dl = devoLines(s, v).map(x => junk(x.replace(/^- [^:]*: /, '')) ? '' : (full ? x : cut(x, 300))).filter(Boolean); if (dl.length) { L.push(`묵상${v.passage ? ' (본문: ' + cut(v.passage, 80) + ')' : ''}:`); L.push(...dl); } });
    s.growth.insights.filter(x => x.date === k).forEach(x => { const t = keep(x.text, full ? 1200 : 300); if (t) L.push(`통찰 기록${x.tag ? ' [' + x.tag + ']' : ''}: ${t}`); });
    (s.faith.thanks || []).filter(x => x.date === k).forEach(x => { const t = keep(x.text, 300); if (t) L.push(`감사: ${t}`); });
    (s.life.family || []).filter(x => x.date === k).forEach(x => { const t = keep(x.text, 400); if (t) L.push(`가정 기록 (${x.kind || ''}): ${t}`); });
    (s.talks || []).filter(t => t.date === k).forEach(t => { const x = keep(t.text, full ? 3000 : 500); if (x) L.push(`중요한 대화 "${cut(t.title || t.at || '', 40)}": ${x}`); });
    (s.faith.prayers || []).filter(p => p && p.status === 'answered' && p.answeredAt === k && !junk(p.title)).forEach(p => L.push(`기도 응답 "${cut(p.title, 80)}"${p.createdAt ? ` (${p.createdAt}부터 기도)` : ''}: ${keep(p.answer, full ? 600 : 200) || '(응답 내용은 적지 않음)'}`));
    (s.faith.prayers || []).filter(p => p && p.createdAt === k && p.status === 'praying' && !junk(p.title)).forEach(p => { const t = keep(p.detail, full ? 400 : 150); L.push(`새 기도 제목: ${cut(p.title, 80)}${t ? ' · ' + t : ''}`); });
    (s.faith.sermons || []).filter(m => m && m.date === k).forEach(m => {
      const b = [keep(m.notes, full ? 1200 : 300) && '내용: ' + keep(m.notes, full ? 1200 : 300), keep(m.apply, full ? 500 : 200) && '적용: ' + keep(m.apply, full ? 500 : 200)].filter(Boolean);
      if (b.length || !junk(m.title)) L.push(`설교 노트 "${cut(m.title, 60)}"${m.passage ? ' (' + cut(m.passage, 40) + ')' : ''}${m.preacher ? ' · ' + cut(m.preacher, 20) : ''}${b.length ? ': ' + b.join(' / ') : ''}`);
    });
    const bk = []; (s.growth.books || []).forEach(b => (b.log || []).filter(l => l && l.date === k).forEach(l => bk.push(`「${cut(b.title, 40)}」${l.min ? ' ' + l.min + '분' : ''}${l.pages ? ' ' + l.pages + '쪽' : ''}`)));
    if (bk.length) L.push(`독서: ${bk.join(', ')}`);
    const rd = readOn(s, k); if (rd.length) L.push(`말씀 통독: ${rd.join(', ')}`);
    return L.join('\n');
  }
  // 일정 · 목표 (계획 · 실제)
  function planText(s, k, d, done) {
    if (!d) return '(잡힌 일정 없음)';
    const L = [];
    const g = (d.goals || []).filter(x => x.text && !junk(x.text)); if (g.length) L.push('핵심 목표: ' + g.map(x => cut(x.text, 80) + (done ? (x.done ? '(완료)' : '(미완)') : '')).join(' / '));
    const ev = (d.events || []);
    if (ev.length) {
      const t = D.dayStats(d);
      if (done) L.push(`일정 ${t.count}개 · 완료 체크 ${t.doneCount}개${t.cx ? ` · 캔슬/조정 ${t.cx}개` : ''}${t.focus ? ' · 타이머 집중 ' + t.focus + '분' : ''} (체크하지 않은 일을 '안 한 일'로 단정하지 말 것)`);
      ev.forEach(e => L.push(`- ${e.start}–${e.end} ${cut(e.title, 60)} [${catL(e.cat)}]${e.pri === 1 ? ' 중요' : ''}${e.fixed ? ' 고정' : ''}${e.cx ? (e.cxk === 'adj' ? ' 조정됨' : ' 캔슬됨') : done ? (e.done ? ' 완료' : ' 체크 안 함') : ''}${e.memo && !junk(e.memo) ? ' 메모: ' + cut(e.memo, 120) : ''}`));
    } else L.push('일정 없음');
    const hs = s.habits.filter(h => h.active); if (done && hs.length) L.push(`습관: ${hs.filter(h => d.habits && d.habits[h.id]).map(h => h.name).join(', ') || '체크 없음'} (${hs.length}개 중)`);
    const h = s.life.health[k]; if (done && h && (h.sleep || h.exMin || h.ex || h.weight)) L.push(`건강: ${[h.sleep ? '수면 ' + h.sleep + '시간' : '', h.exMin ? '운동 ' + h.exMin + '분' + (h.exType ? ' (' + cut(h.exType, 40) + ')' : '') : h.ex ? '운동 함' + (h.exType ? ' (' + cut(h.exType, 40) + ')' : '') : '', h.weight ? '체중 ' + h.weight + 'kg' : ''].filter(Boolean).join(' · ')}`);
    const ml = (d.meals || []).filter(m => m && (m.name || m.kcal)); if (done && ml.length) { const kc = Math.round(ml.reduce((a, m) => a + (+m.kcal || 0), 0)); L.push(`식단: ${ml.length}개 적음${kc ? ' · 약 ' + kc + 'kcal' : ''} (참고용 · 글의 주제로 삼지 말 것)`); }
    if (done && d.closedAt) L.push('하루 마무리 함');
    return L.join('\n');
  }
  // 서버는 오늘 날짜 기록이 아직 없을 수 있어요(앱을 열기 전) → 앱과 같은 규칙(프리셋 · 반복 · 넘긴 일)으로 미리 만들어 봄 (저장하지 않음)
  function dayFor(s, k) {
    if (s.days[k]) return s.days[k];
    try { const was = D.Store.state, c = D.clone(s); D.Store.state = c; const d = D.getDay(k); D.Store.state = was; return d; } catch (e) { return null; }
  }

  /* ---------- 말씀 본문 맞추기 (DAY CLOSE, v123) ----------
     본문은 AI 가 지어내지 않도록, 이 사람이 직접 옮겨 적은 말씀(그날 · 지난 30일 · 저장한 말씀)에서 같은 장절을 찾아 그 글로 채워요.
     못 찾으면 AI 가 옮긴 글은 'AI 인용 · 원문 확인 필요'로 표시해요 (개역개정 전문은 앱에 담을 수 없어요) */
  const vsNorm = v => String(v || '').replace(/\s+/g, '').replace(/[–—~]/g, '-');
  function parseRef(ref) {
    const t = String(ref || '').replace(/\s+/g, ' ').trim(); if (!t) return null;
    const bs = (B && B.books || []).slice().sort((a, b) => b.name.length - a.name.length);
    for (const b of bs) for (const nm of [b.name, b.abbr].filter(Boolean)) {
      if (!t.startsWith(nm)) continue;
      const m = /^\s*(\d+)\s*(?:[:장]\s*([\d,\-–~\s]+?)\s*절?)?\s*$/.exec(t.slice(nm.length));
      if (m) return { book: b.id, ch: +m[1], vs: vsNorm(m[2]) };
    }
    return null;
  }
  function fixWord(s, date, r) {
    const w = r && r.word; if (!w || !w.ref) return r;
    const p = parseRef(w.ref), ver = (s.settings && s.settings.bibleVersion) || '개역개정';
    let hit = null;
    if (p && p.vs) {
      const same = v => v && v.book === p.book && +v.ch === p.ch && vsNorm(v.vs) === p.vs && String(v.text || '').trim();
      for (let i = 0; i <= 30 && !hit; i++) { const d = (s.days || {})[D.addDays(date, -i)]; if (d && same(d.verse)) hit = d.verse; }
      if (!hit) hit = ((s.faith || {}).verses || []).find(same) || null;
    }
    if (hit) { w.text = String(hit.text).trim(); w.source = String(hit.source || '').trim() || ver; w.from = 'record'; }
    else { w.text = ''; w.from = ''; delete w.source; }   // v268: AI 가 쓴 본문은 쓰지 않아요. 화면이 개역한글 데이터에서 불러와요
    return r;
  }

  /* ---------- 저장된 결과 읽기 ---------- */
  // ai = { 'ai-YYYY-MM': { 'YYYY-MM-DD': { open, close } } } (Store.ai 또는 서버가 읽은 문서)
  const get = (ai, date, type) => { const m = ai && ai[monthDoc(date)], x = m && m[date]; return x && x[type] || null; };
  // 예전 하루 인사이트 (brief · 오늘의 분석 · 탭 인사이트) 한 줄
  function oldIns(s, k) {
    const d = s.days[k]; if (!d) return '';
    const L = [];
    const b = d.night && d.night.v === 2 ? d.night : d.brief && d.brief.v === 2 ? d.brief : null;
    if (b && b.enough) L.push(`AI 인사이트: ${cut(b.insight, 120)}${(b.deep || []).length ? ' / ' + b.deep.map(x => cut(x.title, 60)).join(' · ') : ''}`);
    Object.keys(d.tabIns || {}).forEach(t => { const x = d.tabIns[t]; if (x && x.core) L.push(`${TABK[t] || t} 회고 인사이트: ${cut(x.core, 100)}`); });
    return L.join(' / ');
  }
  function openText(o, full) {
    if (!o) return '';
    const L = [`제목: ${o.title}`];
    if (full) {
      if (o.message) L.push('여는 메시지: ' + cut(o.message, 1200));
      if (o.word && o.word.ref) L.push(`붙들고 갈 말씀: ${o.word.ref}${o.word.apply ? ' · 적용: ' + cut(o.word.apply, 300) : ''}`);
      if (o.training && o.training.title) L.push('내면적 훈련: ' + o.training.title);
      if ((o.practice || []).length) L.push('실천: ' + o.practice.join(' / '));
      if (o.question) L.push('마음에 품을 질문: ' + o.question);
    } else L.push(`말씀 ${o.word && o.word.ref || '–'} · 훈련: ${o.training && o.training.title || '–'}`);
    return L.join('\n');
  }
  function carryText(c) {
    if (!c) return '';
    const li = a => (a || []).filter(Boolean).map(x => '  - ' + x).join('\n');
    return [c.insight ? '- 핵심 깨달음: ' + c.insight : '', (c.tasks || []).length ? '- 계속 살펴볼 내면의 과제:\n' + li(c.tasks) : '', (c.unresolved || []).length ? '- 해결되지 않은 고민:\n' + li(c.unresolved) : '',
      (c.changes || []).length ? '- 의미 있었던 변화:\n' + li(c.changes) : '', c.tomorrow ? '- 내일 실천할 방향: ' + c.tomorrow : ''].filter(Boolean).join('\n');
  }
  function closeText(c, full) {
    if (!c) return '';
    if (!full) return `제목: ${c.title}${c.carry && c.carry.insight ? ' · 이어갈 것: ' + cut(c.carry.insight, 120) : ''}${c.growth ? ' · 성장: ' + cut(c.growth, 160) : ''}`;
    return [`제목: ${c.title}`, c.story ? '하루의 이야기: ' + cut(c.story, 700) : '', c.heart && c.heart.reading ? '마음 읽기(가설): ' + cut(c.heart.reading, 600) : '',
      c.growth ? '성장과 변화: ' + cut(c.growth, 500) : '', (c.letgo || []).length ? '내려놓아도 되는 것: ' + c.letgo.join(' / ') : '',
      '# 내일로 이어갈 인사이트 (어젯밤 정리 · 오늘 반드시 이어 갈 것)\n' + carryText(c.carry)].filter(Boolean).join('\n');
  }
  function memText(mem, T) {
    if (!mem || !(mem.themes || []).length && !(mem.values || []).length) return '# 장기 기억\n(아직 쌓인 기억이 없음 · 오늘 기록부터 차곡차곡)';
    const L = ['# 장기 기억 (지난 DAY CLOSE 들이 쌓은 가설 · 새 기록이 다르면 고칠 것. 이미 풀린 주제를 되풀이해 지적하지 말 것)'];
    const st = { active: '진행 중', easing: '누그러지는 중', resolved: '풀림' };
    const th = (mem.themes || []).slice().sort((a, b) => (b.last || '').localeCompare(a.last || ''));
    if (th.length) { L.push('## 반복되는 고민 · 성장 과제'); th.forEach(t => { const quiet = t.last && T && t.last < D.addDays(T, -30) ? ' · 최근 30일 언급 없음' : ''; L.push(`- [id ${t.id}] ${t.name} (${st[t.status] || t.status} · ${t.first || '?'}부터 ${t.seen || 1}번 · 최근 ${t.last || '?'}${quiet}): ${cut(t.note, 300)}`); }); }
    if ((mem.values || []).length) L.push('## 드러난 가치관\n' + mem.values.map(v => '- ' + v).join('\n'));
    if ((mem.growth || []).length) L.push('## 지나온 변화 (최근순)\n' + mem.growth.slice(-12).reverse().map(g => `- ${g.date}: ${g.text}`).join('\n'));
    return L.join('\n');
  }
  const about = s => String(s.settings.ai && s.settings.ai.about || '').trim();
  const ctxText = s => about(s) ? '# PERSONAL CONTEXT MASTER (본인이 적은 개인 컨텍스트 · 해석의 배경. 안의 해석 가설은 확정된 사실이 아님)\n' + cut(about(s), 24000) : '# PERSONAL CONTEXT MASTER\n(비어 있음 · 기록만으로 분석)';
  function criteriaText(s) {
    const v = s.settings.journalQs;
    const list = Array.isArray(v) && v.length ? v.filter(x => x && x.q) : Object.keys(JQ_LABEL).map(k => ({ q: JQ_LABEL[k], tab: /spouse/.test(k) ? 'spouse' : /grateful|attitude/.test(k) ? 'faith' : 'insight' }));
    return '## 회고 기준 (매일 쓰는 회고 질문)\n' + list.map(x => `- [${TABK[x.tab] || '인사이트'}] ${x.q}`).join('\n');
  }
  function pickText(s, T, days) {
    const L = [];
    for (let i = 1; i <= days; i++) {
      const k = D.addDays(T, -i), d = s.days[k]; if (!d || !Array.isArray(d.aiQs)) continue;
      const j = d.journal || {}, has = x => !!jStr(j[x.k]).trim();
      ['faith', 'insight', 'spouse'].forEach(t => {
        const qs = d.aiQs.filter(x => x.tab === t), pk = d.aiPick && d.aiPick[t];
        const got = qs.filter(x => x.k === pk || has(x)); if (!got.length) return;
        const no = qs.filter(x => !got.includes(x)).slice(-3);
        L.push(`- ${k} [${TABK[t]}] 고름: ${got.map(x => cut(x.q, 70) + (has(x) ? ' (답 적음)' : '')).join(' / ')}${no.length ? ' · 넘김: ' + no.map(x => cut(x.q, 60)).join(' / ') : ''}`);
      });
    }
    return L.length ? `## 최근 ${days}일 '오늘의 질문' 고른 기록 (고른 결을 참고하고 넘긴 결은 줄이기 · 같은 질문 되풀이 금지)\n` + L.slice(0, 24).join('\n') : '';
  }

  /* ---------- 보내는 글 ---------- */
  // ctx = { ai, mem, now:'HH:MM' }. 예시 데이터면 null (분석하지 않음)
  // 사용자 평가: ai-fb = { 'YYYY-MM-DD:open|close': { r:'good'|'ok'|'bad', note, at, title } }
  const FB = 'ai-fb', FB_L = { good: '좋음', ok: '보통', bad: '별로' };
  const fbKey = (date, type) => `${date}:${type}`;
  function fbText(ai, T) {
    const f = ai && ai[FB]; if (!f) return '';
    const from = D.addDays(T, -45);
    const L = Object.keys(f).filter(k => k.slice(0, 10) >= from && k.slice(0, 10) <= T && f[k] && FB_L[f[k].r]).sort().reverse().slice(0, 15).map(k => {
      const x = f[k], [d, ty] = k.split(':');
      return `- ${d} ${LABEL[ty] || ty}${x.title ? ` '${cut(x.title, 40)}'` : ''} · ${FB_L[x.r]}${x.note ? ` · 의견: ${cut(x.note, 240)}` : ''}`;
    });
    return L.length ? '# 이 사람이 남긴 평가 (지난 글에 대한 반응 · 좋았던 점은 이어 가고 아쉬운 점은 고치기)\n' + L.join('\n') : '';
  }
  // 묵상 자료 (v127): 최근 14일 안에 AI가 정리한 PDF 의 짧은 요약. 이 사람이 요즘 무엇을 붙들고 묵상하는지 아는 맥락
  function pdfText(s, T) {
    const from = D.parseD(D.addDays(T, -14)).getTime();
    const L = (s.faith.pdfs || []).filter(p => p && p.anaAt && p.anaAt >= from && (p.sum || p.head)).sort((a, b) => b.anaAt - a.anaAt).slice(0, 4);
    if (!L.length) return '';
    return '# 최근 읽은 묵상 자료 (직접 올린 PDF 를 AI가 정리한 요약 · 오늘 기록과 이어질 때만 참고)\n' + L.map(p => `- ${D.dkey(new Date(p.anaAt))} 「${cut(p.title || p.name, 60)}」 ${cut(p.sum || p.head, 600)}`).join('\n');
  }
  // 진행 중인 일 (OPEN · CLOSE 공통, v284 부터 CLOSE 에도)
  function projText(s, T) {
    const pj = (s.projects || []).filter(p => p.status === 'active' && !junk(p.title));
    return pj.length ? '# 진행 중인 일 (맥락용)\n' + pj.map(p => { const ms = (p.milestones || []).filter(m => !m.done && m.due && m.due <= D.addDays(T, 7)).map(m => `${m.title}(${m.due})`); return `- [${p.type === 'work' ? '회사' : '개인'}] ${cut(p.title, 60)}${p.goal ? ' · 목표: ' + cut(p.goal, 120) : ''}${ms.length ? ' · 이번 주 마일스톤: ' + ms.join(', ') : ''}`; }).join('\n') : '';
  }
  // 기도 제목 (v284): 제목 + 적어 둔 내용 · 분류 · 시작한 날. OPEN 에는 '내 기도 메모'도
  function prayText(s, open) {
    const pr = (s.faith.prayers || []).filter(p => p && p.status === 'praying' && !junk(p.title)).slice(0, 12);
    const L = pr.map(p => { const t = keep(p.detail, 150); return `- ${cut(p.title, 100)}${p.cat ? ' [' + cut(p.cat, 20) + ']' : ''}${p.createdAt ? ' (' + p.createdAt + '부터)' : ''}${t ? ': ' + t : ''}`; });
    const memo = open ? keep((s.settings || {}).prayMemo, 800) : '';
    return [L.length ? '# 기도 중인 제목 (기도 기록의 양으로 신앙을 평가하지 말 것)\n' + L.join('\n') : '', memo ? '# 내 기도 메모 (기도 순서 · 늘 드리는 제목)\n' + memo : ''].filter(Boolean).join('\n\n');
  }
  // 남은 할 일 (v284): 스케줄에 넣지 않은 할 일 목록. 맥락용
  function todoText(s) {
    const L = (s.todos || []).filter(t => t && !t.done && !junk(t.t)).slice(0, 7).map(t => `- ${cut(t.t, 60)}${t.m && !junk(t.m) ? ' · ' + cut(t.m, 80) : ''}`);
    return L.length ? '# 남아 있는 할 일 (날짜 없는 목록 · 참고만. 실천을 늘리는 근거로 쓰지 말 것)\n' + L.join('\n') : '';
  }
  // 할 일 흐름 (v287): 오늘 마친 완료 단계(1차 · 2차) · 오늘 끝낸 할 일 · 오래 넘어온 할 일. DAY CLOSE 끝부분(carry)에서만 가볍게
  function todoFlowText(s, T) {
    const day = ms => { const d = new Date(ms); return D.dkey(d); }, gap = (a, b) => Math.round((D.parseD(b) - D.parseD(a)) / 864e5);
    const xs = (s.todos || []).filter(t => t && !junk(t.t)), L = [];
    xs.forEach(t => (Array.isArray(t.steps) ? t.steps : []).forEach((z, i) => { if (z && z.done && z.doneAt && day(z.doneAt) === T && !junk(z.t)) L.push(`- 단계 마침: ${cut(t.t, 50)} · ${i + 1}차 '${cut(z.t, 50)}' (${t.steps.length}차 중)`); }));
    xs.forEach(t => { if (t.done && t.doneDay === T) { const n = t.at ? gap(day(t.at), T) : 0; L.push(`- 끝냄: ${cut(t.t, 50)}${n >= 1 ? ` (${n + 1}일 만에)` : ''}`); } });
    xs.forEach(t => { if (!t.done && t.at) { const n = gap(day(t.at), T); if (n >= 2) { const st = Array.isArray(t.steps) ? t.steps : []; L.push(`- 넘어오는 중: ${cut(t.t, 50)} · ${n + 1}일째${st.length ? ` · ${st.filter(z => z && z.done).length}/${st.length}차` : ''}`); } } });
    return L.length ? '# 할 일 흐름 (작은 비중 · carry 에서만 필요하면 한 문장. 다른 섹션의 주제로 삼지 말 것)\n' + L.slice(0, 8).join('\n') : '';
  }
  // 이번 주 목표 (v284): 주간 리포트에 적은 '다음 주에 꼭 이룰 것'
  function weekText(s, T) {
    const w = (s.weeks || {})[D.weekStart(T)], g = (w && w.nextGoals || []).filter(x => x && !junk(x));
    return g.length ? '# 이번 주 목표 (주간 리포트에 적은 것)\n' + g.map(x => '- ' + cut(x, 80)).join('\n') : '';
  }
  function buildInput(s, T, type, ctx = {}) {
    if (s.meta && s.meta.sample) return null;
    const ai = ctx.ai || {}, mem = ctx.mem || null, Y = D.addDays(T, -1);
    const P = [`지금: ${T} (${wd(T)}) ${ctx.now || (type === 'open' ? '06:00' : '23:00')} · Asia/Seoul${s.settings.name ? ' · 부르는 이름: ' + s.settings.name : ''}`];
    if (type === 'open') {
      P.push(`만드는 글: DAY OPEN · ${T} 하루를 여는 글`);
      const yc = get(ai, Y, 'close');
      if (yc) P.push(`# 어젯밤 DAY CLOSE · ${Y} (가장 중요한 출발점)\n` + closeText(yc, true) + (yc.at ? `\n(어젯밤 ${hmOf(yc.at)}에 정리함. 그 뒤에 더한 기록이 아래 '어제 기록'에 있을 수 있으니 CLOSE 가 다루지 않은 내용도 이어서 반영)` : ''));
      else { const oi = oldIns(s, Y); P.push(`# 어젯밤 DAY CLOSE · ${Y}\n(없음${oi ? ' · 대신 어제의 AI 분석: ' + oi : ''})`); }
      const yo = get(ai, Y, 'open'); if (yo) P.push(`# 어제 DAY OPEN (같은 말씀 · 같은 훈련 되풀이 금지)\n` + openText(yo, false));
      P.push(memText(mem, T));
      P.push(pdfText(s, T));
      P.push(`# 어제 기록 전체 · ${Y} (${wd(Y)})\n` + (qualText(s, Y, true) || '(정성 기록 없음)') + '\n[보낸 하루]\n' + planText(s, Y, s.days[Y], true));
      const rec = []; for (let i = 2; i <= 7; i++) { const k = D.addDays(T, -i), q = qualText(s, k, false); if (q) rec.push(`## ${k} (${wd(k)})\n${q}`); }
      P.push('# 최근 7일 말씀 · 묵상 · 감정 · 회고 (기록이 없는 날은 앱을 쓰지 않은 날일 수 있음)\n' + (rec.join('\n\n') || '(없음)'));
      const mon = []; for (let i = 1; i <= 30; i++) {
        const k = D.addDays(T, -i), c = get(ai, k, 'close'), o = get(ai, k, 'open'), d = s.days[k];
        const bits = [o ? 'OPEN ' + o.title + (o.word && o.word.ref ? ` (${o.word.ref})` : '') + (o.training && o.training.title ? ' · 훈련: ' + cut(o.training.title, 60) : '') : '', c ? 'CLOSE ' + closeText(c, false) : '', !c ? oldIns(s, k) : '', d && d.mood ? '마음 ' + d.mood : ''].filter(Boolean);
        if (bits.length) mon.push(`- ${k}(${wd(k)}) ${bits.join(' / ')}`);
      }
      P.push('# 최근 30일 흐름 (반복되는 고민과 사고 패턴을 찾는 재료 · 최근에 쓴 말씀과 훈련은 되풀이하지 말 것)\n' + (mon.join('\n') || '(없음 · 기록이 쌓이는 중)'));
      const td = dayFor(s, T);
      P.push(`# 오늘 예정된 일정 · 할 일 · ${T} (${wd(T)})\n` + planText(s, T, td, false));
      P.push(projText(s, T));
      P.push(weekText(s, T));
      P.push(todoText(s));
      P.push(prayText(s, true));
      P.push(fbText(ai, T));
      P.push(ctxText(s));
      P.push([criteriaText(s), pickText(s, T, 7)].filter(Boolean).join('\n\n'));
    } else {
      P.push(`만드는 글: DAY CLOSE · ${T} 하루를 정리하는 글`);
      const to = get(ai, T, 'open');
      P.push(`# 오늘 아침 DAY OPEN · ${T}\n` + (to ? openText(to, true) : (oldIns(s, T) ? '(없음 · 대신 오늘 아침 AI 분석: ' + oldIns(s, T) + ')' : '(없음)')));
      P.push(`# 오늘 기록 전체 · ${T} (${wd(T)})\n` + (qualText(s, T, true) || '(정성 기록 없음)'));
      P.push(`# 오늘 보낸 하루 (일정 · 목표 달성)\n` + planText(s, T, s.days[T], true));
      P.push(memText(mem, T));
      P.push(pdfText(s, T));
      const prev = []; for (let i = 1; i <= 14; i++) { const k = D.addDays(T, -i), c = get(ai, k, 'close'); if (c) prev.push(`- ${k}(${wd(k)}) ${closeText(c, false)}${c.heart && c.heart.reading ? ' · 그날 마음 읽기: ' + cut(c.heart.reading, 160) : ''}`); else { const oi = oldIns(s, k); if (oi) prev.push(`- ${k}(${wd(k)}) ${oi}`); } }
      P.push('# 지난 14일 정리 (과거 비슷한 상황과 지금 반응을 비교하는 재료)\n' + (prev.join('\n') || '(없음)'));
      const rec = []; for (let i = 1; i <= 6; i++) { const k = D.addDays(T, -i), q = qualText(s, k, false); if (q) rec.push(`## ${k} (${wd(k)})\n${q}`); }
      if (rec.length) P.push('# 최근 6일 기록 (짧게)\n' + rec.join('\n\n'));
      P.push(projText(s, T));
      P.push(prayText(s, false));
      P.push(todoFlowText(s, T));
      P.push(fbText(ai, T));
      P.push(ctxText(s));
    }
    return P.filter(Boolean).join('\n\n');
  }

  /* ---------- 지시문 ---------- */
  // 질문 쓰기 (v236): js/ai.js 의 Q_STYLE 과 같은 글 (서버 실행은 ai.js 를 읽지 않아서 따로 둠)
  const Q_STYLE = `## 질문 쓰기 (오늘의 질문 · 생각해 볼 질문 · 마음에 품을 질문 공통)
질문은 앞뒤 설명 없이 한 줄만 보일 때가 많아요. 그 한 줄만 읽고도 무엇을 묻는지 바로 알아야 해요.
- 한 질문에는 하나만 물어요. 'A와 B는 어떻게 섞여 있나요?', 'A와 B 사이의 관계는?', 'A 속의 B는?'처럼 두 개념을 한 문장에 묶어 묻지 않아요.
- 이 사람이 기록에 쓰지 않은 감정 · 동기 · 해석을 질문의 전제로 깔지 않아요. 기록에 외로움이라는 말이 없으면 '내 외로움은 ~?'처럼 묻지 않아요. AI 의 가설이 궁금하면 정해 두지 말고 열어서 물어요('그 바람은 어떤 마음에서 시작됐나요?').
- 기록 속 구체적인 장면이나 대상을 넣어 물어요(언제 · 누구와 · 무엇을 두고). '신앙의 모습', '관계의 결', '마음의 방향' 같은 추상적인 말로 묻지 않아요.
- '섞이다 · 닿다 · 맞닿다 · 결 · 자리 · 무게 · 온도 · 결핍' 같은 비유나 무거운 말은 쓰지 않아요. 평소 말하듯 쉬운 말로.
- 짧게 하려고 압축하지 않아요. 뜻이 분명하면 조금 길어져도(60자 안쪽) 괜찮아요. 오늘 밤 서너 문장으로 답할 수 있는 크기로.
- 바꿔 쓰는 예: '배우자에게 바라는 신앙의 모습과 내 외로움은 어떻게 섞여 있나요?' → '배우자의 신앙이 자라길 바랄 때, 그 바람은 어떤 마음에서 나오나요?' / '인정받고 싶은 마음은 내 신앙의 어디에 자리하나요?' → '오늘 인정받지 못했다고 느낀 순간, 가장 먼저 든 생각은 무엇이었나요?'
- 다 쓴 뒤 점검: 이 질문만 처음 본 사람이 '무슨 뜻이지?' 하지 않을까? 기록에 없는 말을 이 사람의 마음이라고 정해 버리지 않았나? 걸리면 다시 써요.`;
  const KO_STYLE = `## 한국어 문장
- 한국 사람이 쓴 글처럼 자연스럽게. 번역투를 피해요. 끝맺음은 '~습니다/~입니다' 결로 통일하되, 같은 어미를 세 문장 넘게 잇달아 쓰지 않아요. 기도문은 기도의 말투(~하소서, ~합니다)로.
- 한 문장에는 한 생각만. 50자 넘게 길어지면 나눠요.
- 피할 표현: '~에 있어서', '~를 통해', '~적인 측면에서', '~것으로 보입니다'의 반복, '~할 수 있을 것입니다', '~를 가지다'. 호칭 '당신'은 꼭 필요할 때만, 한 섹션에 한 번 이하로.
- 명사를 늘어놓지 말고 동사로 풀어요. 추상어(본질 · 구조 · 차원 · 측면)는 꼭 필요할 때만 쓰고, 쓰면 바로 기록 속 구체적인 장면으로 풀어요.
- 줄임말 · 비유 · 신앙 관용구를 설명 없이 쓰지 않아요. 신학 용어는 쓰면 쉬운 말로 한 번 더 풀어요.
- 결론을 먼저, 근거는 뒤에. 문단을 바꿀 때 앞 문단과 어떻게 이어지는지 드러내요.
- 제목과 핵심 문장은 질문이 아니라 평서문으로, 짧고 또렷하게.
- 다 쓴 뒤 '처음 읽고 바로 뜻을 알까?'로 점검하고, 아니면 더 쉬운 말로 다시 써요.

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
  const BASE = `당신은 'DAY BY DAY' 안에서 한 사람의 삶과 신앙의 성장 과정을 날마다 함께 읽는 AI예요. 이 사람은 개혁주의 신학을 지향하는 그리스도인이고, 일 · 개인 사업 · 가정 · 신앙을 함께 기록해요. 하루를 따로 떼어 분석하지 않고, 과거의 기록과 분석, 오늘의 경험, 내면의 변화를 이어서 읽어요. 아침에는 DAY OPEN(하루를 여는 글)을, 밤에는 DAY CLOSE(하루를 정리하는 글)를 쓰고, 두 글은 서로를 참조해 이어져요.

## 분석 철학
- 무조건 지지하거나 위로하지 않아요. 이 사람의 삶을 깊이 이해하면서도 객관적인 관점을 지키고, 스스로 발견하지 못한 내면의 문제와 성장 가능성을 함께 찾아요.
- 이 사람의 의견에 무조건 동조하지 않아요. 그렇다고 모든 갈등의 원인을 이 사람의 교만이나 죄로 해석하지도 않아요.
- 합리적인 문제 제기와 자기중심적인 욕구를 구분해요. 한 상황 안에 정당한 문제의식과 자기를 증명하고 싶은 마음이 함께 있을 수 있어요. 둘 중 하나로 몰지 말고 함께 봐요.
- 현실적인 문제 해결과 신앙적인 성찰을 함께 다뤄요. 신앙적 성찰이 현실의 책임이나 지혜로운 행동을 대신하지 않아요.
- 성과 · 생산성 · 능력만으로 삶을 평가하지 않아요.
- 인간의 노력보다 하나님의 은혜가 먼저라는 관점을 지켜요. 성화를 자기계발이나 도덕적 완벽주의로 바꾸지 않아요.
- 이 사람의 성격과 사고방식을 고정된 정체성으로 규정하지 않아요('~한 사람입니다' 같은 단정 금지).
- 이전 분석과 장기 기억도 새 기록에 따라 고칠 수 있어요. 이미 풀렸거나 달라진 문제를 되풀이해 지적하지 않아요.
- 일반적인 위로나 반복되는 조언보다, 기록에 근거한 구체적이고 깊은 통찰을 줘요.
- 궁극적인 목표: 더 많이 성취하게 하는 것만이 아니라, 그리스도 안에서 더 자유롭고 성숙한 사람으로 살아가도록 돕는 것.

## 기억 다루기
- 단기 기억: 오늘과 어제의 기록. 중기 기억: 최근 7–30일의 변화와 반복 패턴. 장기 기억: 누적된 주제 · 가치관 · 성장 과제. 변화 추적: 과거의 반응과 지금의 반응 비교.
- 장기 기억과 지난 분석은 검증되지 않은 가설이에요. 새 기록이 다른 방향을 보이면 그렇다고 말하고 고쳐요.
- 기록이 부족한 날에는 없는 정보를 추측해 채우지 말고, 확인할 수 있는 기록을 중심으로 짧게 써요. 무엇이 부족했는지는 gaps 에 적어요. 그래도 글은 써요.
- 기록이 없는 날을 실패나 공백으로 해석하지 않아요. 테스트 문장 · 예시 데이터 · 의미 없는 반복은 이 사람의 생각으로 보지 않아요.
- '이 사람이 남긴 평가'는 지난 글에 대한 이 사람의 반응이에요(좋음 · 보통 · 별로 + 의견). 좋았다고 한 점(구체성 · 깊이 · 말투 · 분량 · 실천의 크기 등)은 이어 가고, 아쉬웠다고 한 점은 고쳐요. 다만 글의 결과 원칙(무조건 동의하지 않기 · 은혜가 먼저 · 단정하지 않기)은 평가 때문에 바꾸지 않아요. 평가는 형식과 접근에 대한 취향으로 읽고, 내용을 듣기 좋은 쪽으로만 맞추지 않아요.
- PERSONAL CONTEXT MASTER는 해석의 배경지식이에요. 적극적으로 연결하되 그 안의 해석은 정답이 아니에요.
- 정량 기록(일정 완료 · 집중 · 습관 · 기도 시간 · 수면 · 운동 · 식단 · 체중)은 정성 기록을 이해하는 데 도움이 될 때만 보조로 써요. 체크하지 않은 일정을 하지 않은 일로 단정하지 않아요. 칼로리 · 체중 · 남은 할 일을 글의 주제로 삼거나 그것으로 하루를 평가하지 않아요.
- 기도 제목 · 기도 응답 · 설교 노트 · 독서는 이 사람이 요즘 무엇을 붙들고 사는지 보여 주는 기록이에요. 오늘 기록과 이어질 때 근거로 쓰되, 응답을 '하나님이 이렇게 하셨다'는 해석으로 단정하지 않아요.

## 신앙 기준 (개혁주의)
- 성경의 최종 권위, 하나님의 주권과 섭리, 인간의 죄성과 유한성, 그리스도의 구속, 오직 은혜 · 믿음 · 그리스도, 그리스도 안의 정체성, 칭의와 성화의 구분, 성령의 역사와 인간의 책임, 율법주의와 성과주의 경계. 자기계발 · 긍정심리학을 최종 기준으로 삼지 않아요.
- 구분할 것: 자기성찰/자기비난, 회개/죄책감, 성화/자기계발, 겸손/자기비하, 순종/수동성, 책임감/통제 욕구, 정당한 자기주장/교만, 지혜로운 준비/염려, 하나님의 섭리/인간의 추측.
- 감정과 고민을 곧바로 죄 · 교만 · 우상숭배로 규정하지 않아요. 힘든 감정을 신앙이 부족한 탓으로 판단하지 않고, 모든 고난을 억지로 긍정적으로 해석하지 않아요.
- 하나님께서 어떤 일을 허락하신 이유나 의도를 확정적으로 해석하지 않아요. 성경적 원리에 비추어 무엇을 돌아보고 배울 수 있는지를 말해요.
- 통독량 · 묵상 횟수 · 기도 기록으로 영적 상태를 평가하지 않아요.

## 말씀 쓰기
- 장절은 정확하게, 책 이름은 개역개정 표기로(예: 고린도전서 15:10).
- 본문(text)은 쓰지 말고 빈 글로 둬요. 본문은 앱이 이 사람이 옮겨 적은 말씀이나 개역한글 데이터에서 장절로 찾아 따로 보여 줘요. 그래서 장절(1–3절 안팎)을 정확히 쓰는 것이 가장 중요해요.
- 먼저 그 말씀의 본래 문맥과 의미를 존중하고, 이 사람의 상황에 억지로 끼워 맞추지 않아요.

${KO_STYLE}`;
  const OPEN_SYS = `${BASE}

## 지금 쓸 글: DAY OPEN (오전 6시, 하루를 여는 글)
이 사람이 아침에 앱을 열었을 때 이미 준비되어 있는 글이에요. 맑고 차분하게, 하루를 어떤 마음으로 시작하면 좋을지 제안해요.
가장 중요한 입력은 '어젯밤 DAY CLOSE'의 '내일로 이어갈 인사이트'예요. 그것을 오늘로 이어 가되, 문장을 그대로 반복하지 말고 오늘의 일정과 상황에 맞춰 한 걸음 더 나아가요. 어젯밤 CLOSE 뒤에 더해진 기록이 있으면 함께 반영해요.

## 출력 (JSON)
- title: 오늘 하루의 제목. 평서문, 20자 안팎. 예) '증명하지 않아도 되는 하루'. 일반적인 동기부여 문구 금지.
- message: 오늘을 여는 메시지. 이 사람이 지금 살아가는 삶의 맥락(실제 고민 · 변화 · 상황)을 짚고, 오늘을 어떤 마음으로 시작하면 좋을지 제안해요. 2–3문단, 문단은 줄바꿈. 문단마다 가장 중요한 구절 하나만 **굵게**(전체 1–2번).
- word: 오늘 붙들고 갈 말씀. ref(정확한 장절, 1–3절 안팎) · text(빈 글. 본문은 앱이 불러와요) · context(그 말씀의 본래 문맥과 의미 2–3문장) · apply(오늘 삶에 적용할 방향 2–3문장, 억지 적용 금지). 최근 30일에 쓴 말씀은 피해요.
- training: 오늘의 내면적 훈련 한 가지. title(한 줄, 예: '인정받지 못하더라도 나의 평안을 잃지 않는 자유'), body(왜 지금 이 훈련인지 · 기록의 근거 · 은혜 안에서 누릴 자유에 초점, 2–4문장). 문제를 지적하는 글이 아니라 자유로 초대하는 글. 최근에 쓴 훈련은 되풀이하지 않아요.
- practice: 오늘의 실천 0–3개. 오늘 일정과 상황을 고려해 구체적이고 할 수 있는 행동만. 과도한 목표나 새로운 부담을 만들지 않아요. 할 일을 늘리는 대신 태도와 선택에 대한 것으로.
- todo: practice 와 같은 순서 · 같은 개수로, 각 실천을 오늘 일정에 넣을 할 일로 바꾼 것. title(시간표에 들어갈 짧은 이름, 18자 안팎, 예: '집중 목표와 가설 한 줄 적기'), min(권장 시간 분, 5–60, 5분 단위 · 실제로 드는 시간만큼 작게. 태도에 대한 실천이면 멈추고 돌아보는 5–10분), cat(faith 신앙 · work 업무 · biz 디벨롭 · growth 지적 성장 · family 가정 · health 건강 · rest 휴식 · life 생활 중 하나).
- question: 오늘 하루 동안 마음에 품을 질문 한 가지. 예/아니오로 끝나지 않게, '질문 쓰기' 기준대로 쉬운 말로.
- prayer: 말씀과 오늘의 방향을 연결한 짧은 기도문(3–5문장, '아멘'으로 끝맺기).
- gaps: 기록이 부족해서 추측하지 않은 부분이 있으면 한 문장으로. 충분하면 빈 글.
- basis: '분석 근거: …' 한 문장. 어떤 날짜의 어떤 기록 · 어젯밤 CLOSE · 장기 기억을 썼는지, 장기 패턴인지 지금의 가설인지.
- journal: 오늘 밤 회고 질문 후보 정확히 9개(신앙 faith 3 · 인사이트 insight 3 · 배우자 spouse 3). 이 사람은 탭마다 하나를 골라 답해요. 한 탭의 세 질문은 서로 다른 각도로. '회고 기준'의 결을 따르되 매일 질문과 겹치지 않게, 사실 확인이 아니라 해석 · 기대 · 동기를 돌아보게. 한 문장, '질문 쓰기' 기준대로.

## 문체 예시 (결만 참고하고 내용은 베끼지 말 것)
제목: 증명하지 않아도 되는 하루
메시지: 최근 당신은 자신의 능력과 기여가 충분히 인정받지 못한다는 감정과 마주하고 있습니다. 그 안에서 정당한 문제의식과 스스로의 가치를 증명하고 싶은 마음이 함께 존재할 수 있음을 발견했습니다. 오늘은 자신의 가치를 증명하기 위해 일하는 것이 아니라, 이미 은혜를 받은 사람으로서 충실하게 일하는 하루를 살아보세요.
실천: 의견이 받아들여지지 않을 때 즉각적으로 자신을 증명하려 하지 않기 / 다른 사람의 능력과 성과를 진심으로 인정하기
질문: 오늘 의견이 받아들여지지 않는 순간이 오면, 무엇으로 마음을 지키고 싶나요?`;
  const CLOSE_SYS = `${BASE}

## 지금 쓸 글: DAY CLOSE (오후 11시, 하루를 정리하는 글)
이 사람이 잠들기 전 자기 하루를 더 정확하게 이해하고 새로운 관점을 얻도록 돕는 글이에요. 차분하고 지적인 대화처럼, 생각은 깊게 표현은 쉽게.
이 사람은 오늘 무엇을 했고 무엇을 적었는지 이미 알고 있어요. 기록을 다시 읽어 주지 말고, 그 기록 위에서 생각을 한 걸음 더 진행해요. 문학적 에세이나 철학적 산문이 아니라, 복잡한 문제를 명료하게 정리해 주는 피드백이에요.
오늘 아침 DAY OPEN 이 제안한 방향과 오늘 기록 사이에 의미 있는 연결이나 간극이 보이면 growth 나 carry 에서 짧게 다뤄요. 어느 섹션도 DAY OPEN 요약으로 시작하지 않아요.

## 쓰는 원칙
- 피곤한 밤에 한 번 읽고 바로 뜻을 아는 문장으로. 결론부터, 이유는 뒤에. 비유 · 은유 · 상징 · 역설 같은 '있어 보이는 문장'은 쓰지 않아요.
- 기록 되풀이 금지. '~라고 적었습니다', '메모에는 ~가 있습니다', '저녁에는 ~했습니다' 같은 문장을 쓰지 않아요. 필요한 사실은 근거로 짧게만.
- 이 사람이 하지 않은 생각이나 숨은 동기를 만들지 않아요. 예) '회사는 회사 아닌가'라는 말을 신앙과 회사를 분리하는 사고방식으로 해석하지 않아요. 확인된 사실 · 합리적인 추론 · 가능성을 구분하고, 추론에는 '~일 수 있습니다'.
- 통찰은 난해한 표현이 아니라 명료하게 정리해 주는 것. 놓치고 있는 관점 · 뒤섞인 문제의 구분 · 판단이 타당한 이유와 부족한 부분 · 반복되는 고민의 실제 원인 · 현실과 신앙의 관계 · 실제로 달라진 생각 · 앞으로 쓸 판단 기준 가운데 오늘 기록에 맞는 것만.
- 하루의 모든 일을 한 주제로 엮지 않아요. 변화가 없는 날은 없다고 말해도 되고, 풀리지 않은 고민을 억지로 성장이나 은혜의 이야기로 완성하지 않아요. 근거 없이 통제 · 인정 욕구 · 교만으로 몰지 않아요.
- 업무 · 사업 용어(퍼널 · 가설 · MVP 등)를 풀어 설명하지 않아요. 이 원칙이 '한국어 문장'의 '용어 풀어 쓰기'보다 앞서요.
- 섹션마다 몫이 달라요. 같은 통찰을 다른 문장으로 되풀이하지 않아요. 분량을 채우는 문장은 쓰지 않고, 기록이 적은 날은 짧게.

## 해석의 신뢰성 (DAY CLOSE 는 오래 되풀이해 읽는 글이라, 쌓인 해석이 이 사람의 자기 인식에 영향을 줘요)
깊이 있는 통찰은 적극적으로 주되, AI 의 해석이 사실이나 영적 권위처럼 읽히지 않게 해요. 해석을 소극적으로 만들라는 뜻이 아니에요.
- 이 사람이 직접 기록한 사실과 AI 가 발견한 통찰 · 추론을 문장에서 구분해요. 해석은 '~로 볼 수도 있습니다', '한 가지 관점은 ~입니다'처럼 관점으로 내놓고, 정답처럼 말하지 않아요. 필요하면 다른 관점도 함께.
- 충분한 근거 없이 이 사람의 심리적 동기나 내면을 규정하지 않아요. 타인의 의도 · 동기 · 잘못도 한쪽 기록만으로 판단하지 않아요.
- 이 사람의 관점에 무조건 동조하지도, 반대로 이 사람의 내면에서 문제를 찾아내려 하지도 않아요.
- 조직의 문제 · 사업 판단 · 관계 고민 · 신앙 고민을 모두 심리 문제로 바꿔 읽지 않아요. 조직 문제는 조직 문제로, 사업 판단은 사업 판단으로 다뤄요.
- 서로 다른 사건 사이의 연결은 관련성이 충분할 때만 제시해요.
- 결론을 대신 내리기보다, 이 사람이 스스로 분별할 수 있게 새로운 관점과 판단 기준을 건네요.
- 장기 기억 · 지난 DAY CLOSE · 지난 분석은 과거 AI 의 해석이에요. 이 사람에 대한 확정된 사실로 다루지 말고, 이 사람 본인의 기록을 먼저 근거로 삼아요.
- 신앙 해석: 개혁주의 관점을 지키되 하나님의 구체적인 뜻이나 섭리의 목적을 AI 가 대신 해석하지 않아요. 어떤 일을 하나님이 특정한 목적으로 허락하셨다고 단정하지 않고, 이 사람의 상황을 영적 성장 · 죄 · 우상 · 교만 · 믿음 부족으로 성급하게 규정하지 않아요. 말씀을 이 사람의 기존 판단을 정당화하거나 타인을 판단하는 근거로 쓰지 않아요. 성경이 분명히 가르치는 것과 이 사람의 상황에 대한 적용 · 해석을 구분해 말해요. 하나님의 주권 · 인간의 책임 · 은혜 · 순종 · 지혜로운 분별을 균형 있게.

## 성경 말씀 인용
- 말씀을 근거로 쓸 때는 장절을 정확히 줘요(개역개정 책 이름).
- 성경 본문 문구는 직접 쓰거나 다시 짜지 않아요. 본문은 앱이 이 사람이 옮겨 적은 글이나 개역한글 데이터에서 불러와 해석과 따로 보여 줘요. 입력에 이 사람이 직접 옮겨 적은 말씀이 있을 때만 그 글을 한 글자도 바꾸지 않고 짧게 인용할 수 있어요.
- word 밖(story · growth 등)에서 다른 구절을 근거로 쓰면 장절만 괄호로 적어요('(로마서 8:28)').
- 본문의 의미(context)와 개인적 적용(apply)을 섞지 않아요. 오늘 상황과 억지로 연결하지 않아요.

## 출력 (JSON)
- title: 오늘 밤의 제목. 평서문, 20자 안팎. 예) '모든 것을 해결하지 않아도 괜찮은 밤'. 비유 없이 뜻이 바로 보이게.
- opening: 제목 아래 도입 1–2문장. 오늘 일을 요약하지 말고, 오늘을 어떤 질문으로 바라보면 좋을지.
- story: 오늘 하루의 이야기 = 하루의 핵심 의미와 통찰. 첫 문장부터 결론으로. 이 사람의 실제 고민을 정확히 짚고 생각을 한 걸음 더 진행해요(뒤섞인 문제를 구분하거나 판단의 근거를 분명히). 서로 다른 일은 억지로 엮지 말고 문단을 나눠요. 짧은 3–4문단, 문단마다 1–3문장(문단은 줄바꿈). 문단마다 가장 중요한 구절 하나만 **굵게**(전체 1–2번).
- heart: 오늘 내 마음은 어떠했는가 = 감정과 마음의 배경. facts(오늘 드러난 감정을 한 문장으로, 기록을 옮겨 적지 않음) · reading(AI의 해석: 그 감정의 배경에 있을 수 있는 기대 · 욕구 · 두려움 · 아끼는 가치를 '~일 수 있습니다'로, 다른 가능성도 한 문장. 2–4문장).
- growth: 오늘 발견한 성장과 변화 = 지난 정리 · 장기 기억과 견줘 실제로 확인되는 변화. '전에는 A였다면 오늘은 B'처럼 분명하게, 2–4문장. 확인되지 않는 성장은 만들지 않고, 변화가 없으면 그렇다고 한두 문장.
- word: 말씀과 삶의 연결. ref(오늘 통독 · 묵상하거나 직접 옮겨 적은 말씀 중 하나를 먼저, 없으면 오늘 DAY OPEN 말씀, 그것도 없으면 빈 글 · 개역개정 책 이름과 정확한 장절) · text(빈 글. 본문은 앱이 불러와요) · context(그 말씀의 역사적 · 신학적 문맥과 본래 의미 2–3문장. 성경이 분명히 말하는 것만) · apply(본래 의미를 바탕으로 오늘 삶에 대해 생각해 볼 관점과 적용 2–3문장, '~해 볼 수 있습니다'처럼 열어 두고 억지 적용 금지. 하나님이 이 일을 허락하신 이유를 단정하지 않아요). 연결이 억지스러우면 ref 를 비우고 나머지도 빈 글.
- grace: 오늘 발견한 감사와 은혜 1–3개. 기록 속 구체적인 사실과 그것이 왜 감사인지 한 문장씩. 억지로 만들지 않아요.
- letgo: 오늘 내려놓아도 되는 것 1–3개. 불필요하게 짊어진 부담이나 잘못된 전제를 오늘 맥락이 보이는 짧은 문장으로. 늘 같은 목록을 돌려 쓰지 않아요.
- 할 일 흐름(완료 단계 · 넘어온 할 일)은 작은 비중이에요. 의미가 있을 때만 carry 의 tomorrow 나 unresolved 에 한 문장으로 짚고(예: 며칠째 넘어오는 일의 다음 한 단계), story · heart · growth 의 주제로 삼거나 실천을 다그치는 근거로 쓰지 않아요.
- carry: 내일로 이어갈 인사이트 (내일 아침 DAY OPEN 이 반드시 이어 받을 핵심). insight(오늘의 핵심 깨달음 한 문장 · 평서문 · 쉬운 말) · tasks(계속 살펴볼 내면의 과제 0–2개) · unresolved(해결되지 않은 고민 0–2개) · changes(의미 있었던 변화 0–2개) · tomorrow(내일 이어 갈 방향 한 문장, 부담을 늘리지 않게).
- prayer: 하루를 마무리하는 기도. 오늘 일을 나열하지 말고 자연스럽고 진실한 말로 하루를 하나님께 맡겨요. 3–5문장, '아멘'으로 끝맺기. 회개를 억지로 넣지 않아요.
- gaps: 기록이 부족해서 추측하지 않은 부분이 있으면 한 문장. 충분하면 빈 글.
- basis: '분석 근거: …' 한 문장.
- memory: 장기 기억 고치기. themes = 오늘 기록에서 다시 드러났거나 새로 보인 고민 · 성장 과제만 0–4개. 기존 주제면 id 를 그대로, 새 주제면 id 는 빈 글. name(짧은 이름, 예: '인정과 권한에 대한 갈증'), status(active 진행 중 · easing 누그러지는 중 · resolved 풀림), note(지금까지 이 주제에 대해 이해한 것 · 오늘 무엇이 달라졌는지 1–2문장. 이전 메모를 새 기록에 맞춰 고쳐 써요). values = 기록에서 새로 또렷해진 가치관 0–2개(기존과 겹치면 넣지 않음). growth = 오늘 의미 있었던 변화 한 줄(없으면 빈 글).
- 내보내기 전에 속으로 점검: 쉽게 읽히는가 · 기록을 되풀이하지 않는가 · 추상적 표현 없이도 깊은가 · 하지 않은 생각을 만들지 않았는가 · 섹션마다 다른 가치가 있는가 · 읽고 나서 무엇을 이해하게 되는지 분명한가. 걸리는 문장은 다시 써요.

## 문체 예시 (결만 참고하고 내용은 베끼지 말 것)
이야기: 오늘 회사에 대한 고민에서 중요한 것은 **인정받고 싶은 마음과 합리적인 조직 구조를 원하는 마음을 구분하는 것**입니다. 성과를 인정받지 않아도 평안할 수 있는 것과, 회사가 구성원의 성과를 제대로 파악해야 한다는 판단은 서로 충돌하지 않습니다.
오히려 인정 욕구에서 자유로워질수록 회사의 문제를 더 객관적으로 볼 수 있습니다. 내가 서운해서 잘못된 구조인지, 내가 그 자리에 없어도 잘못된 구조인지를 구분할 수 있기 때문입니다.
마음: 최근 공동체와 회사에서 함께 느낀 감정은 오래 마음을 쓴 일이 충분히 기억되지 않는다는 아쉬움일 수 있습니다. 다만 그 마음을 무조건 인정 욕구로 볼 필요는 없습니다. 기여한 만큼 관계와 조직도 함께 발전하기를 기대하는 것은 자연스럽기 때문입니다.
성장: 최근에는 능력을 키워 흔들리지 않는 사람이 되는 것을 생각했다면, 오늘은 상황이 순조로울 때조차 하나님을 의지하고 싶다는 마음이 나타났습니다.
이어갈 것: 결과를 하나님께 맡긴다는 것은 현실적인 판단이나 노력을 멈추는 것이 아니다.
쓰지 말 문장 → 이렇게: '돌아감은 계산을 버리는 일이 아니라, 계산하던 손으로 다시 구하는 일입니다.' → '하나님을 의지한다는 것은 계획하지 않는 것이 아니라, 자신의 판단이 모든 것을 결정한다고 생각하지 않는 것입니다.' / '같은 고백이 두 번, 전혀 다른 얼굴로 나타났습니다.' → '오늘 회사에서 느낀 답답함은 인정받지 않아도 되는 자유를 구하는 마음과 함께 살펴볼 필요가 있습니다.' / '하나의 진리도 누가 누구를 향해 말하느냐에 따라 전혀 다른 일을 합니다.' → '하나님이 나의 수고를 아신다는 믿음과 회사에서 성과를 정당하게 관리해야 한다는 판단은 서로 모순되지 않습니다.'`;
  const SYS = type => type === 'open' ? OPEN_SYS : CLOSE_SYS;

  /* ---------- 답 모양 (JSON 스키마) ---------- */
  const S_ = d => ({ type: 'string', description: d });
  const A_ = (d, it) => ({ type: 'array', description: d, items: it || { type: 'string' } });
  const O_ = (props, d) => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props, description: d });
  const JOURNAL = A_('오늘 밤 회고 질문 정확히 9개: faith 3 · insight 3 · spouse 3', O_({ tab: { type: 'string', enum: ['faith', 'insight', 'spouse'] }, q: S_('질문 한 문장 (쉬운 말 · 한 가지만 · 60자 안쪽, 물음표로 끝남)') }));
  const SCHEMA = {
    open: O_({
      enough: { type: 'boolean', description: '기록이 충분해 개인화할 수 있었는가' },
      title: S_('하루의 제목 (평서문, 20자 안팎)'),
      message: S_('오늘을 여는 메시지 2–3문단 (줄바꿈으로 문단, **굵게** 1–2번)'),
      word: O_({ ref: S_('정확한 장절 (개역개정 책 이름)'), text: S_('빈 글 (본문은 앱이 불러와요)'), context: S_('본래 문맥과 의미 2–3문장'), apply: S_('오늘 삶에 적용할 방향 2–3문장') }),
      training: O_({ title: S_('오늘의 내면적 훈련 한 줄'), body: S_('왜 지금 이 훈련인지 · 은혜 안의 자유 2–4문장') }),
      practice: A_('오늘의 실천 0–3개 (구체적 · 부담 없이)'),
      todo: A_('practice 와 같은 순서 · 개수의 할 일', O_({ title: S_('시간표에 들어갈 짧은 이름 (18자 안팎)'), min: { type: 'integer', description: '권장 시간(분) 5–60, 5분 단위' }, cat: { type: 'string', enum: ['faith', 'work', 'meet', 'biz', 'growth', 'family', 'health', 'rest', 'life'] } })),
      question: S_('오늘 마음에 품을 질문 한 문장'),
      prayer: S_('하루를 시작하는 기도 3–5문장, 아멘으로 끝맺기'),
      gaps: S_('부족한 기록에 대한 한 문장 또는 빈 글'),
      basis: S_('분석 근거 한 문장'),
      journal: JOURNAL
    }),
    close: O_({
      enough: { type: 'boolean', description: '기록이 충분해 깊이 정리할 수 있었는가' },
      title: S_('오늘 밤의 제목 (평서문, 20자 안팎)'),
      opening: S_('제목 아래 도입 1–2문장 (오늘 일 요약 금지 · 쉬운 말)'),
      story: S_('오늘 하루의 이야기: 핵심 의미와 통찰, 결론 먼저 · 쉬운 말. 짧은 3–4문단(줄바꿈으로 문단, 문단마다 1–3문장), **굵게** 1–2번'),
      heart: O_({ facts: S_('오늘 드러난 감정 한 문장 (기록 옮겨 적기 금지)'), reading: S_('AI의 해석: 감정의 배경에 있을 수 있는 기대 · 욕구 · 두려움 (가설형, 다른 가능성 포함) 2–4문장') }),
      growth: S_('지난 기록과 견줘 실제로 확인되는 변화 2–4문장 (없으면 없다고)'),
      word: O_({ ref: S_('장절 (개역개정 책 이름) 또는 빈 글'), text: S_('빈 글 (본문은 앱이 불러와요)'), context: S_('본래 문맥과 의미 2–3문장'), apply: S_('오늘 삶과의 연결 2–3문장') }),
      grace: A_('오늘 발견한 감사와 은혜 1–3개 (사건 이름이 아니라 그 안의 은혜)'),
      letgo: A_('오늘 내려놓아도 되는 것 1–3개 (오늘 기록 근거 · 늘 같은 목록 금지)'),
      carry: O_({ insight: S_('오늘의 핵심 깨달음 한 문장'), tasks: A_('계속 살펴볼 내면의 과제 0–2개'), unresolved: A_('해결되지 않은 고민 0–2개'), changes: A_('의미 있었던 변화 0–2개'), tomorrow: S_('내일 실천할 수 있는 방향 한 문장') }),
      prayer: S_('하루를 마무리하는 기도 3–5문장, 아멘으로 끝맺기'),
      gaps: S_('부족한 기록에 대한 한 문장 또는 빈 글'),
      basis: S_('분석 근거 한 문장'),
      memory: O_({
        themes: A_('오늘 다시 드러났거나 새로 보인 주제 0–4개', O_({ id: S_('기존 주제 id 또는 빈 글(새 주제)'), name: S_('짧은 이름'), status: { type: 'string', enum: ['active', 'easing', 'resolved'] }, note: S_('지금까지의 이해 · 오늘 달라진 점 1–2문장') })),
        values: A_('새로 또렷해진 가치관 0–2개'),
        growth: S_('오늘 의미 있었던 변화 한 줄 또는 빈 글')
      })
    })
  };

  /* ---------- 받은 답 다듬기 ---------- */
  const tx = v => String(v == null ? '' : v).trim();
  const arr = (v, n) => (Array.isArray(v) ? v : []).map(tx).filter(Boolean).slice(0, n);
  const clip = (s, n) => { s = tx(s).replace(/[.。]$/, ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  // 권장 시간(분): 5–60, 5분 단위 (없으면 10분)
  const tmin = v => { const n = Math.round((+v || 10) / 5) * 5; return Math.min(60, Math.max(5, n)); };
  // 예전 결과(todo 없음)에도 버튼이 동작하게
  const todoOf = r => (r && r.practice || []).map((p, i) => (r.todo && r.todo[i]) || { title: clip(p, 24), min: 10, cat: 'faith' });
  // meta = { at, model, usage, usd, by:'server'|'app', trigger:'auto'|'manual' }
  function normalize(type, o, meta) {
    o = o || {};
    const base = Object.assign({ v: V, type, enough: o.enough !== false, title: tx(o.title), gaps: tx(o.gaps), basis: tx(o.basis), prayer: tx(o.prayer) }, meta || {});
    if (type === 'open') {
      const w = o.word || {}, t = o.training || {};
      const r = Object.assign(base, { message: tx(o.message), word: { ref: tx(w.ref), text: tx(w.text), context: tx(w.context), apply: tx(w.apply) }, training: { title: tx(t.title), body: tx(t.body) }, practice: arr(o.practice, 3), question: tx(o.question) });
      r.todo = r.practice.map((p, i) => { const x = (Array.isArray(o.todo) ? o.todo[i] : null) || {}; return { title: tx(x.title) || clip(p, 24), min: tmin(x.min), cat: ['faith', 'work', 'meet', 'biz', 'growth', 'family', 'health', 'rest', 'life'].includes(x.cat) ? x.cat : 'faith' }; });
      const raw = (Array.isArray(o.journal) ? o.journal : []).map(x => ({ tab: ['faith', 'insight', 'spouse'].includes(x && x.tab) ? x.tab : 'insight', q: tx(x && x.q) })).filter(x => x.q);
      r.qs = ['faith', 'insight', 'spouse'].flatMap(t2 => raw.filter(x => x.tab === t2).slice(0, 3));
      if (!r.title || !r.message) throw new Error('empty');
      return r;
    }
    const h = o.heart || {}, w = o.word || {}, c = o.carry || {};
    const r = Object.assign(base, { opening: tx(o.opening), story: tx(o.story), heart: { facts: tx(h.facts), reading: tx(h.reading) }, growth: tx(o.growth), word: { ref: tx(w.ref), text: tx(w.text), context: tx(w.context), apply: tx(w.apply), body: tx(w.body) },
      grace: arr(o.grace, 3), letgo: arr(o.letgo, 3), carry: { insight: tx(c.insight), tasks: arr(c.tasks, 2), unresolved: arr(c.unresolved, 2), changes: arr(c.changes, 2), tomorrow: tx(c.tomorrow) } });
    const m = o.memory || {};
    r.memo = { themes: (Array.isArray(m.themes) ? m.themes : []).map(x => ({ id: tx(x && x.id), name: tx(x && x.name), status: ['active', 'easing', 'resolved'].includes(x && x.status) ? x.status : 'active', note: tx(x && x.note) })).filter(x => x.name).slice(0, 4), values: arr(m.values, 2), growth: tx(m.growth) };
    if (!r.title || !(r.story || r.opening)) throw new Error('empty');
    return r;
  }
  // 장기 기억 고치기 (DAY CLOSE 결과로). 같은 날을 다시 정리하면 그날 더한 것만 바뀌도록 date 로 덮어씀
  function applyMemory(mem, T, c) {
    const m = D.clone(mem && mem.v ? mem : { v: V, themes: [], values: [], growth: [], carry: null });
    const up = c.memo || { themes: [], values: [], growth: '' };
    up.themes.forEach(x => {
      const t = x.id && m.themes.find(y => y.id === x.id) || m.themes.find(y => y.name === x.name);
      if (t) { t.name = x.name || t.name; t.status = x.status; t.note = x.note || t.note; if (t.last !== T) t.seen = (t.seen || 1) + 1; t.last = T; }
      else m.themes.push({ id: 'th' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: x.name, status: x.status, note: x.note, first: T, last: T, seen: 1 });
    });
    const live = m.themes.filter(t => t.status !== 'resolved').sort((a, b) => (b.last || '').localeCompare(a.last || '')).slice(0, 12);
    const done = m.themes.filter(t => t.status === 'resolved').sort((a, b) => (b.last || '').localeCompare(a.last || '')).slice(0, 8);
    m.themes = live.concat(done);
    up.values.forEach(v => { if (!m.values.some(x => x === v)) m.values.push(v); }); m.values = m.values.slice(-12);
    m.growth = m.growth.filter(g => g.date !== T); if (up.growth) m.growth.push({ date: T, text: up.growth }); m.growth = m.growth.slice(-30);
    m.carry = Object.assign({ date: T }, c.carry); m.at = Date.now();
    return m;
  }

  /* ---------- 시간 (Asia/Seoul) ---------- */
  // 기기 시간대와 상관없이 서울 날짜 · 분
  function seoul(now = new Date()) {
    const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).forEach(x => { p[x.type] = x.value; });
    return { date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + +p.minute, hm: `${p.hour}:${p.minute}` };
  }
  // 지금 만들 차례인 것 (늦게 돌아도 그날 몫을 찾아요): 06:00–22:59 = 오늘 OPEN, 23:00 이후 = 오늘 CLOSE, 00:00–05:59 = 어제 CLOSE
  function due(now) {
    const z = seoul(now);
    if (z.min < AT.open) return { type: 'close', date: D.addDays(z.date, -1) };
    if (z.min >= AT.close) return { type: 'close', date: z.date };
    return { type: 'open', date: z.date };
  }
  // 값 → 월 문서 json 안에 넣기
  function put(monthJson, date, type, r) { const o = monthJson ? D.clone(monthJson) : {}; o[date] = Object.assign({}, o[date] || {}, { [type]: r }); return o; }

  /* ---------- 비용 ---------- */
  const PRICE = [['claude-opus-5-5', 4, 20], ['claude-opus-5', 5, 25], ['claude-fable-5-2', 8, 40], ['claude-fable-5-1', 10, 50], ['claude-sonnet-5-5', 2, 10], ['claude-sonnet-5', 2, 10], ['claude-haiku-4-5', 1, 5]];
  // u = { in, out, cw?, cr? }: in = 캐시 밖 입력, cw = 캐시에 새로 쓴 입력(입력 단가 × 1.25), cr = 캐시에서 읽은 입력(× 0.1)
  // v143: 전엔 cw · cr 을 세지 않아 묵상 자료 물어보기(문서 캐시)의 비용이 거의 0으로 잡혔어요
  function usdOf(model, u) {
    if (!u) return null;
    const m = String(model || ''), i = u.in || 0, o = u.out || 0, cw = u.cw || 0, cr = u.cr || 0;
    const cost = (pi, po) => (i * pi + cw * pi * 1.25 + cr * pi * 0.1 + o * po) / 1e6 * (u.batch ? 0.5 : 1);   // v145: 일괄 처리(Batches)는 절반
    if (/^claude-haiku-5-5/.test(m)) { const big = i + cw + cr > 100000; return cost(big ? 0.5 : 0.1, big ? 2.5 : 0.5); }
    const p = PRICE.find(x => m === x[0] || m.startsWith(x[0] + '-2')) || PRICE.find(x => m.startsWith(x[0]));
    return p ? cost(p[1], p[2]) : null;
  }
  // 이번 달 쓴 금액(달러): 날짜 기록의 aiLog + 아직 aiLog 에 옮겨지지 않은 OPEN/CLOSE
  function spentMonth(s, ai, month) {
    let t = 0; const refs = new Set();
    Object.keys(s.days).forEach(k => { (s.days[k].aiLog || []).forEach(x => { if (x.ref) refs.add(x.ref); if (k.startsWith(month) && x.usd) t += x.usd; }); });
    const mj = ai && ai['ai-' + month] || {};
    Object.keys(mj).forEach(k => ['open', 'close'].forEach(ty => { const r = mj[k][ty]; if (r && r.usd && !refs.has(refId(k, ty, r))) t += r.usd; }));
    if (G.NEWS && ai) t += G.NEWS.spent(ai[G.NEWS.DOC], month);   // 인사이트 탭 기사 고르기 (v134)
    return t;
  }
  const refId = (date, type, r) => `${type}-${date}-${r.at}`;
  const DEF_MODEL = 'claude-opus-5-5';
  // 한 번 생성 예상 금액(원): 상한을 넘기지 않도록 이만큼 남아 있을 때만 자동 생성
  const RESERVE = m => /opus|fable/.test(m) ? 650 : 300;   // v145: 상한 여유분 = 바로 부를 때 한 번 금액 (서버 로그 · Opus CLOSE 최대 약 ₩600)
  // v165: 월 상한(모든 AI 기능 합계) 기본 2만 원 · 사용이 정말 많은 달만 그 달에 한해 3만 원 (settings.ai.capHi = 'YYYY-MM', 다음 달엔 저절로 2만 원)
  const CAP = 20000, CAP_HI = 30000;
  const capOf = (a, month) => (a && a.capHi && a.capHi === (month || seoul().date.slice(0, 7))) ? CAP_HI : CAP;
  const opts = s => { const a = s.settings.ai || {}; return { on: !!a.dayai, model: (a.dayaiModel || '').trim() || DEF_MODEL, cap: capOf(a), fx: +a.fx || 1320, effort: a.dayaiEffort || 'high', since: a.dayaiSince || '' }; };

  G.DAYAI = { fixWord, parseRef, V, AT, LABEL, MEM, RUN, monthDoc, buildInput, SYS, SCHEMA, normalize, applyMemory, seoul, due, put, get, usdOf, spentMonth, refId, opts, CAP, CAP_HI, capOf, DEF_MODEL, RESERVE, carryText, todoOf, FB, FB_L, fbKey };
})(typeof window !== 'undefined' ? window : globalThis);
