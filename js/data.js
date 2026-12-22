/* DAY BY DAY · 데이터 층 (모델 · 예시 데이터 · 저장소)
   화면 코드(app.js)는 이 파일의 DB 객체만 씁니다. 저장소를 바꿀 때(서버 DB · Google Calendar)는
   아래 Store 의 어댑터만 바꾸면 됩니다. 스키마 문서: README.md 4장 */
window.DBD = (function () {
  const SCHEMA = 1;
  const LS_KEY = 'daybyday.v1';

  /* ---------- 날짜 · 시간 (항상 기기 현지 시간. toISOString 쓰지 않음) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseD = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseD(k); d.setDate(d.getDate() + n); return dkey(d); };
  const today = () => dkey(new Date());
  const toMin = t => { if (!t) return 0; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
  const fromMin = m => { m = Math.max(0, Math.min(1440, Math.round(m))); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const weekStart = k => { const d = parseD(k); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return dkey(d); }; // 월요일 시작
  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- 고정 목록 ---------- */
  const CATS = [
    { id: 'faith', label: '신앙' }, { id: 'work', label: '업무' }, { id: 'meet', label: '미팅' }, { id: 'biz', label: '디벨롭' },
    { id: 'growth', label: '지적 성장' }, { id: 'family', label: '가정' }, { id: 'health', label: '건강' },
    { id: 'rest', label: '휴식' }, { id: 'life', label: '생활' }
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const MOODS = ['평안', '감사', '기쁨', '설렘', '소망', '보통', '분주', '피곤', '지침', '불안', '슬픔', '무거움'];   // 저장값은 이름 그대로 (v226 '슬픔' · v308 '피곤' 추가)
  const PRI = { 1: '높음', 2: '보통', 3: '낮음' };
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  /* ---------- 시간표 프리셋 (기본 7개 · 사용자가 고치고 더할 수 있음) ---------- */
  const B = (start, end, title, cat, pri = 2, fixed = false) => ({ start, end, title, cat, pri, fixed });
  const MORNING = [B('06:00', '06:30', '말씀 읽기', 'faith', 1), B('06:30', '07:00', '기도 · 묵상', 'faith', 1)];
  const BUILTIN_PRESETS = [
    { id: 'workday', name: '일반 업무일', builtin: true, blocks: [
      ...MORNING, B('07:00', '07:30', '스트레칭 · 가벼운 운동', 'health'), B('07:30', '08:30', '출근 준비 · 이동', 'life', 2, true),
      B('08:30', '09:00', '하루 계획 정리', 'work', 1), B('09:00', '11:00', '핵심 업무 집중', 'work', 1),
      B('11:00', '12:00', '주간 팀 미팅', 'work', 2, true), B('12:00', '13:00', '점심', 'rest', 2, true),
      B('13:00', '15:00', '고객사 미팅 · 영업', 'work', 1, true), B('15:00', '16:30', '전략 · 기획 문서', 'work'),
      B('16:30', '17:30', '메일 · 후속 처리', 'work', 3), B('17:30', '18:30', '퇴근 이동', 'life', 2, true),
      B('18:30', '19:30', '저녁 · 배우자와 대화', 'family', 1),
      B('20:30', '21:30', '독서', 'growth'), B('21:30', '22:00', '하루 회고 · 감사', 'faith'), B('22:00', '23:00', '쉼', 'rest', 3)] },
    { id: 'focus', name: '집중 업무일', builtin: true, blocks: [
      ...MORNING, B('07:00', '07:40', '러닝', 'health', 1), B('07:40', '08:40', '출근 준비 · 이동', 'life', 2, true),
      B('08:40', '09:00', '집중 목표 3가지 정하기', 'work', 1), B('09:00', '12:00', '딥워크 1 · 투자 검토 보고서', 'work', 1),
      B('12:00', '13:00', '점심 · 산책', 'rest', 2, true), B('13:00', '13:30', '메일 · 메신저 한 번에', 'work', 3),
      B('13:30', '16:30', '딥워크 2 · 전략 정리', 'work', 1), B('16:30', '17:30', '팀 피드백 · 1:1', 'work'),
      B('17:30', '18:30', '퇴근 이동', 'life', 2, true), B('18:30', '19:30', '저녁 · 배우자와 대화', 'family', 1),
      B('19:30', '21:00', '독서 · 학습', 'growth'), B('21:00', '21:30', '하루 회고 · 감사', 'faith'), B('21:30', '23:00', '쉼', 'rest', 3)] },
    { id: 'meeting', name: '외부 미팅 중심 업무일', builtin: true, blocks: [
      ...MORNING, B('07:00', '08:00', '출근 준비 · 이동', 'life', 2, true), B('08:00', '08:30', '미팅 자료 최종 확인', 'work', 1),
      B('09:00', '10:30', '포트폴리오사 미팅', 'work', 1, true), B('10:30', '11:00', '이동', 'life', 2, true),
      B('11:00', '12:00', '신규 고객 상담', 'work', 1, true), B('12:00', '13:30', '점심 미팅', 'work', 2, true),
      B('14:00', '15:30', 'IR 자문 미팅', 'work', 1, true), B('15:30', '16:00', '이동 · 메모 정리', 'life'),
      B('16:00', '17:30', '미팅 후속 · 제안서 보완', 'work'), B('17:30', '18:30', '퇴근 이동', 'life', 2, true),
      B('18:30', '19:30', '저녁 · 배우자와 대화', 'family', 1), B('19:30', '20:00', '산책', 'health'),
      B('20:00', '21:00', '독서', 'growth'), B('21:00', '21:30', '하루 회고 · 감사', 'faith'), B('21:30', '23:00', '쉼', 'rest', 3)] },
    { id: 'weekend', name: '주말 · 가정 중심일', builtin: true, blocks: [
      B('07:30', '08:00', '말씀 읽기', 'faith', 1), B('08:00', '08:30', '기도 · 묵상', 'faith'),
      B('08:30', '09:30', '함께 아침 · 산책', 'family', 1), B('09:30', '11:00', '집안 정리 · 장보기', 'life'),
      B('11:00', '12:00', '운동', 'health'), B('12:00', '13:30', '점심', 'family'),
      B('13:30', '17:30', '배우자와 데이트 · 나들이', 'family', 1), B('17:30', '18:30', '독서', 'growth'),
      B('18:30', '20:00', '저녁', 'family'), B('20:00', '21:00', '다음 주 미리 보기', 'work', 3),
      B('21:00', '21:30', '하루 회고 · 감사', 'faith'), B('21:30', '23:00', '쉼', 'rest', 3)] },
    { id: 'sunday', name: '주일', builtin: true, blocks: [
      B('07:30', '08:00', '말씀 읽기', 'faith', 1), B('08:00', '08:30', '기도 · 예배 준비', 'faith', 1),
      B('08:30', '09:30', '아침 · 준비', 'life'), B('10:00', '11:30', '주일 예배', 'faith', 1, true),
      B('11:30', '13:00', '교회 공동체 · 점심', 'faith'), B('13:00', '13:30', '설교 기록', 'faith', 1),
      B('14:00', '17:00', '배우자와 쉼 · 산책', 'family', 1), B('17:00', '18:00', '낮잠 · 휴식', 'rest'),
      B('18:00', '19:30', '가족 저녁', 'family'), B('19:30', '20:30', '독서', 'growth'),
      B('20:30', '21:00', '한 주 돌아보기', 'faith'), B('21:00', '21:30', '다음 주 핵심 목표', 'work'), B('21:30', '23:00', '쉼', 'rest', 3)] },
    { id: 'recovery', name: '휴식 및 회복일', builtin: true, blocks: [
      B('08:00', '08:30', '천천히 말씀 읽기', 'faith'), B('08:30', '09:30', '느긋한 아침', 'rest'),
      B('09:30', '10:30', '가벼운 산책', 'health'), B('10:30', '12:00', '자유 시간', 'rest'),
      B('12:00', '13:00', '점심', 'family'), B('13:00', '15:00', '낮잠 · 음악', 'rest'),
      B('15:00', '16:30', '좋아하는 책', 'growth'), B('16:30', '18:00', '배우자와 시간', 'family', 1),
      B('18:00', '19:30', '저녁', 'family'), B('19:30', '20:00', '감사 기록', 'faith'), B('20:00', '22:30', '쉼', 'rest')] }
  ];

  const BASE_PRESET = 'workday';
  const OLD_WEEKDAY = { 0: 'sunday', 1: 'workday', 2: 'focus', 3: 'meeting', 4: 'workday', 5: 'workday', 6: 'weekend' };

  /* ---------- 빈 상태 ---------- */
  function emptyState() {
    return {
      meta: { schema: SCHEMA, createdAt: Date.now(), updatedAt: Date.now(), device: uid('d') },
      settings: {
        name: '', theme: 'system', dayStart: '06:00', dayEnd: '23:30', snap: 30,
        weekdayPreset: { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },   // 처음엔 비워 둠 (v124) · 설정에서 요일마다 고름
        bibleVersion: '개역개정', autoApplyPreset: false
      },
      presets: clone(BUILTIN_PRESETS.filter(p => p.id === BASE_PRESET)),   // 기본 프리셋은 하나만 (v124)
      recurring: [],      // {id,title,start,end,cat,pri,fixed,rule:{freq:'daily'|'weekdays'|'weekly',days:[0-6]},from,until}
      habits: [],         // {id,name,cat,active,createdAt}
      days: {},           // 'YYYY-MM-DD' → Day
      weeks: {},          // 월요일 키 → {nextGoals:[], note}
      months: {},         // 'YYYY-MM' → {note, highlight}
      faith: { round: 1, read: {}, rounds: [], devotions: [], verses: [], prayers: [], thanks: [], sermons: [], pdfs: [] },
      projects: [],
      growth: { books: [], insights: [] },
      life: { health: {}, family: [] }, // health: 날짜 → {sleep, exMin, exType, weight}
      timer: null,
      memoFolders: [],    // 빠른 메모 폴더 {id,name} (v275) · 메모엔 day.notes[].folder = 폴더 id
      talks: [],          // 중요한 대화 {id,date,at,title,startedAt,dur(초),text,sent:[할 일 문장],ai:null} · 클라우드엔 달별 문서(t-YYYY-MM)로 따로
      integrations: { gcal: { connected: false, calendarId: null, lastSync: null } }
    };
  }
  function emptyDay(date) {
    return {
      date, presetId: null, verse: null, mood: null, condition: null,
      goals: [{ id: uid('g'), text: '', done: false }, { id: uid('g'), text: '', done: false }, { id: uid('g'), text: '', done: false }],
      events: [], habits: {}, notes: [], focus: [], journal: null, closedAt: null, resets: []
    };
  }
  function eventFrom(b, src) {
    const dur = toMin(b.end) - toMin(b.start);
    return {
      id: uid('e'), start: b.start, end: b.end, title: b.title, cat: b.cat || 'life', pri: b.pri || 2, fixed: !!b.fixed,
      est: b.est || dur, act: null, done: false, doneAt: null, memo: b.memo || '', src: src || { t: 'manual' }, ext: null
    };
  }
  const sortEv = evs => evs.sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
  function ruleHits(r, date) {
    if (r.from && date < r.from) return false;
    if (r.until && date > r.until) return false;
    const w = parseD(date).getDay();
    if (r.rule.freq === 'daily') return true;
    if (r.rule.freq === 'weekdays') return w >= 1 && w <= 5;
    if (r.rule.freq === 'weekend') return w === 0 || w === 6;
    return (r.rule.days || []).includes(w);
  }

  /* ---------- 마이그레이션 (스키마가 바뀌면 여기서 올림) ---------- */
  function migrate(s) {
    const base = emptyState();
    if (!s || typeof s !== 'object') return base;
    const out = Object.assign(base, s);
    out.settings = Object.assign(base.settings, s.settings || {});
    out.faith = Object.assign(emptyState().faith, s.faith || {});
    out.growth = Object.assign({ books: [], insights: [] }, s.growth || {});
    out.life = Object.assign({ health: {}, family: [] }, s.life || {});
    if (!Array.isArray(out.talks)) out.talks = [];
    if (!Array.isArray(out.memoFolders)) out.memoFolders = [];
    out.integrations = Object.assign(emptyState().integrations, s.integrations || {});
    out.meta = Object.assign(base.meta, s.meta || {}, { schema: SCHEMA });
    for (const k in out.days) { out.days[k] = Object.assign(emptyDay(k), out.days[k]); freeToLog(out.days[k]); }
    if (!out.settings.presetAutoOff) unAutoPreset(out);
    if (!out.settings.noPersonalProj) noPersonalProj(out);
    if (!out.settings.ideaFolderMoved) ideaToFolder(out);
    return out;
  }
  /* 아이디어 → '아이디어' 폴더 (v283)
     빠른 메모에서 '아이디어'로 적은 글은 메모 모아보기의 '아이디어' 폴더로 들어가요. 폴더가 없으면 만들어요
     (같은 이름 폴더가 있으면 그걸 쓰고, 없으면 고정 id 'mf-idea' → 두 기기에서 따로 만들어도 하나로 합쳐져요) */
  function ideaFolder(s) {
    const fs = s.memoFolders = Array.isArray(s.memoFolders) ? s.memoFolders : [];
    let f = fs.find(x => x && x.id === 'mf-idea') || fs.find(x => x && String(x.name || '').trim() === '아이디어');
    if (!f) { f = { id: 'mf-idea', name: '아이디어' }; fs.push(f); }
    return f.id;
  }
  // 한 번만: 예전에 적은 아이디어 메모 중 폴더에 안 넣은 것을 '아이디어' 폴더로. 이미 다른 폴더에 넣은 건 그대로
  function ideaToFolder(s) {
    s.settings.ideaFolderMoved = true;
    const fs = s.memoFolders || [], ok = id => fs.some(x => x && x.id === id);
    const notes = [];
    for (const k in s.days) (s.days[k].notes || []).forEach(n => { if (n && n.type === 'idea' && !(n.folder && ok(n.folder))) notes.push(n); });
    if (!notes.length) return;
    const id = ideaFolder(s);
    notes.forEach(n => { n.folder = id; });
  }
  /* 플래너에서 '개인 프로젝트' 빼기 (v125, 한 번만)
     프리셋의 '개인 프로젝트' 블록 · '개인 프로젝트 중심일' 프리셋, 오늘부터 앞날에 프리셋으로 깔린 뒤 손대지 않은 '개인 프로젝트' 일정을 지워요. 지난 기록은 그대로. */
  const PP = t => /개인\s*프로젝트/.test(t || '');
  function noPersonalProj(s) {
    s.settings.noPersonalProj = true;
    s.presets = (s.presets || []).filter(p => !(p.id === 'project' && PP(p.name)));
    s.presets.forEach(p => { p.blocks = (p.blocks || []).filter(b => !PP(b.title)); });
    for (const w in s.settings.weekdayPreset) if (s.settings.weekdayPreset[w] && !s.presets.some(p => p.id === s.settings.weekdayPreset[w])) s.settings.weekdayPreset[w] = null;
    const T = today();
    for (const k of Object.keys(s.days)) {
      if (k < T) continue;
      const d = s.days[k];
      d.events = (d.events || []).filter(e => !(PP(e.title) && e.src && e.src.t === 'preset' && !userEvent(e)));
    }
  }
  /* 요일 프리셋 자동 채우기 끄기 (v124, 한 번만)
     예전엔 기본으로 켜져 있어서 오늘 · 앞날을 열기만 해도 요일 프리셋이 깔렸어요. 설정을 끄고,
     오늘부터 앞날에 자동으로 깔린 뒤 손대지 않은 프리셋 일정만 걷어 내요. 직접 넣은 일정 · 완료 · 메모 · 반복 일정은 그대로. */
  function unAutoPreset(s) {
    s.settings.presetAutoOff = true;
    s.settings.autoApplyPreset = false;
    const T = today();
    for (const k of Object.keys(s.days)) {
      if (k < T) continue;
      const d = s.days[k];
      const pid = s.settings.weekdayPreset[parseD(k).getDay()];
      const p = pid && d.presetId === pid && s.presets.find(x => x.id === pid);
      if (!p) continue;
      const blocks = new Set(p.blocks.map(sig));
      d.events = (d.events || []).filter(e => userEvent(e) || !(e.src && e.src.t === 'preset' && e.src.ref === pid && blocks.has(sig(e))));
      if (!d.events.some(e => e.src && e.src.t === 'preset')) d.presetId = null;
      if (k !== T && blankDay(d) && !d.events.length) delete s.days[k];
    }
    // 요일 프리셋은 비우고, 기본 프리셋은 '일반 업무일' 하나만. 직접 만들거나 고친 프리셋은 남김
    for (const w in s.settings.weekdayPreset) s.settings.weekdayPreset[w] = null;
    const same = (p, b) => p.name === b.name && p.blocks.length === b.blocks.length && p.blocks.map(sig).join('\n') === b.blocks.map(sig).join('\n');
    s.presets = (s.presets || []).filter(p => { const b = BUILTIN_PRESETS.find(x => x.id === p.id); return !b || p.id === BASE_PRESET || !same(p, b); });
    if (!s.presets.some(p => p.id === BASE_PRESET)) s.presets.unshift(clone(BUILTIN_PRESETS.find(p => p.id === BASE_PRESET)));
  }
  // 오늘의 기록 (v59): 예전 한 칸(journal['free-<탭>'] 글)을 그때그때 쌓는 목록(journal['log-<탭>'] = [{ id, t, at, via }])의 첫 기록으로 옮겨요
  function freeToLog(day) {
    const j = day.journal; if (!j || typeof j !== 'object') return;
    ['faith', 'insight', 'spouse'].forEach(tab => {
      const fk = 'free-' + tab, lk = 'log-' + tab, v = j[fk];
      if (typeof v !== 'string') return;
      const t = v.trim(), list = Array.isArray(j[lk]) ? j[lk] : [];
      if (t && !list.some(x => x && String(x.t || '').trim() === t)) list.unshift({ id: 'jl-' + fk, t, at: j.savedAt || null, via: (j.via && j.via[fk]) || 't' });
      if (list.length) j[lk] = list;
      delete j[fk]; if (j.via) delete j.via[fk];
    });
  }

  /* ---------- 예시 데이터 (실제 쓰는 느낌. 이름 · 회사는 모두 가상) ---------- */
  function sampleState() {
    const s = emptyState();
    s.presets = clone(BUILTIN_PRESETS); s.settings.weekdayPreset = Object.assign({}, OLD_WEEKDAY); s.settings.presetAutoOff = true; s.settings.noPersonalProj = true;   // 예시는 예전 프리셋 그대로
    s.settings.name = '현성';
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const T = today();
    s.habits = [
      ['성경 통독', 'faith'], ['기도 10분', 'faith'], ['운동 30분', 'health'],
      ['독서 30분', 'growth'], ['배우자와 대화', 'family'], ['23시 전 취침', 'health']
    ].map(([name, cat]) => ({ id: uid('h'), name, cat, active: true, createdAt: addDays(T, -40) }));

    // 프로젝트
    const P = (o) => Object.assign({ id: uid('p'), status: 'active', milestones: [], tasks: [], kpis: [], logs: [], color: null }, o);
    const t = (title, est, done, cat) => ({ id: uid('t'), title, est, done: !!done, doneAt: done ? addDays(T, -Math.ceil(rnd() * 10)) : null, cat });
    const m = (title, due, done) => ({ id: uid('m'), title, due, done: !!done, doneAt: done ? due : null });
    s.projects = [
      P({ type: 'work', title: '나비랩 시리즈 A 투자유치 자문', goal: '1월 말까지 리드 투자사 확정, 40억 라운드 클로징', start: addDays(T, -35), end: addDays(T, 55), cat: 'work',
        milestones: [m('IR 덱 최종본', addDays(T, -14), true), m('투자사 1차 미팅 10곳', addDays(T, -2), true), m('텀시트 수령', addDays(T, 20)), m('클로징', addDays(T, 55))],
        tasks: [t('밸류에이션 근거표 업데이트', 90, true, 'work'), t('투자사 Q&A 답변서 정리', 60, false, 'work'), t('2차 미팅 일정 조율', 30, false, 'work'), t('재무 모델 시나리오 3안', 120, false, 'work')],
        kpis: [{ id: uid('k'), name: '투자사 미팅', unit: '곳', target: 15, current: 11 }, { id: uid('k'), name: '관심 표명(LOI)', unit: '곳', target: 3, current: 1 }],
        logs: [{ id: uid('l'), date: addDays(T, -3), text: '그린벤처스 심사역 긍정적. 시장 규모 근거 보완 요청.' }] }),
      P({ type: 'work', title: '2027 회사 브랜딩 리뉴얼', goal: '회사 소개서 · 웹사이트 · 뉴스레터 톤을 하나로', start: addDays(T, -20), end: addDays(T, 70), cat: 'work',
        milestones: [m('브랜드 키워드 확정', addDays(T, -6), true), m('소개서 v1', addDays(T, 12)), m('웹사이트 오픈', addDays(T, 70))],
        tasks: [t('경쟁사 소개서 10개 분석', 90, true, 'work'), t('소개서 목차 초안', 60, false, 'work'), t('디자인 파트너 미팅', 60, false, 'work')],
        kpis: [{ id: uid('k'), name: '완성 산출물', unit: '개', target: 4, current: 1 }] }),
      P({ type: 'personal', title: 'DAY BY DAY 앱 다듬기', goal: '매일 쓰는 나만의 삶 관리 도구 완성', start: addDays(T, -10), end: addDays(T, 50), cat: 'biz',
        milestones: [m('Phase 1 사용 시작', addDays(T, 0), true), m('2주 연속 사용', addDays(T, 14)), m('Phase 2 기능 정리', addDays(T, 30))],
        tasks: [t('쓰면서 불편한 점 메모', 15, false, 'biz'), t('주간 리포트 항목 다시 보기', 30, false, 'biz')],
        kpis: [{ id: uid('k'), name: '연속 사용일', unit: '일', target: 30, current: 14 }] }),
      P({ type: 'personal', title: '뉴스레터 「스타트업 노트」', goal: '격주 발행, 구독자 1,000명', start: addDays(T, -60), end: addDays(T, 120), cat: 'biz',
        milestones: [m('5호 발행', addDays(T, -9), true), m('6호 발행', addDays(T, 5)), m('구독자 500명', addDays(T, 40))],
        tasks: [t('6호 주제: 시드 투자 체크리스트', 90, false, 'biz'), t('구독 페이지 문구 다듬기', 30, true, 'biz')],
        kpis: [{ id: uid('k'), name: '구독자', unit: '명', target: 1000, current: 342 }] })
    ];

    // 지난 14일 + 오늘
    const moods = ['평안', '감사', '분주', '보통', '기쁨', '지침', '평안', '감사', '분주', '설렘', '보통', '평안', '감사', '분주'];
    const goalsBank = [['투자사 Q&A 답변서 마무리', '팀 1:1 두 명', '6호 뉴스레터 개요'], ['IR 덱 피드백 반영', '운동 빠지지 않기', '배우자와 산책'],
      ['신규 고객 제안서', '독서 40쪽', '일찍 자기'], ['밸류에이션 표 업데이트', '사업 아이디어 인터뷰 1건', '감사 3가지']];
    for (let i = 14; i >= 0; i--) {
      const date = addDays(T, -i);
      const w = parseD(date).getDay();
      const pid = s.settings.weekdayPreset[w];
      const day = emptyDay(date);
      day.presetId = pid;
      const preset = s.presets.find(p => p.id === pid);
      day.events = sortEv(preset.blocks.map(b => eventFrom(b, { t: 'preset', ref: pid })));
      const r = BIBLE.rotation[(dayOfYear(date)) % BIBLE.rotation.length];
      day.verse = { book: r[0], ch: r[1], vs: r[2], text: '', source: '' };
      if (i > 0) {
        const keep = 0.62 + rnd() * 0.33;
        day.events.forEach(e => { if (rnd() < keep) { e.done = true; e.act = Math.round(e.est * (0.8 + rnd() * 0.4)); e.doneAt = Date.now(); } });
        day.mood = moods[i % moods.length];
        day.condition = 2 + Math.floor(rnd() * 3.2);
        const gb = goalsBank[i % goalsBank.length];
        day.goals = gb.map(text => ({ id: uid('g'), text, done: rnd() < 0.7 }));
        s.habits.forEach(h => { if (rnd() < 0.68) day.habits[h.id] = true; });
        const fm = [25, 50, 50, 90][Math.floor(rnd() * 4)];
        if (w >= 1 && w <= 5) day.focus.push({ id: uid('f'), at: '09:10', min: fm, label: '핵심 업무 집중' });
        if (i % 3 === 1) day.notes.push({ id: uid('n'), at: '14:20', type: 'idea', text: '투자사별 관심 섹터를 한 장으로 정리해 두면 매칭이 빨라질 듯' });
        if (i % 4 === 0) day.notes.push({ id: uid('n'), at: '19:05', type: 'memo', text: '주말에 부모님 댁 방문 일정 아내와 맞추기' });
        if (i <= 6 || i % 2 === 0) {
          const J = [
            { g: '아침에 말씀으로 하루를 시작할 수 있어서 감사했다.', v: '오전 딥워크 2시간. 보고서의 핵심 논리가 정리됐다.', l: '좋은 질문 하나가 미팅 전체의 방향을 바꾼다.', a: '조급했지만 오후에는 차분해졌다.', i: '메일은 정해진 두 번만 확인하기.' },
            { g: '아내와 저녁을 먹으며 오래 이야기했다.', v: '고객 미팅 준비. 상대의 고민을 먼저 묻는 것이 효과적이었다.', l: '숫자보다 이야기가 먼저 설득한다.', a: '감사가 많았던 하루.', i: '운동을 아침으로 옮기기.' },
            { g: '건강하게 하루를 마칠 수 있어 감사.', v: '개인 프로젝트에 1시간 집중.', l: '작게 시작해도 매일 하면 쌓인다.', a: '피곤했지만 마음은 평안했다.', i: '23시 전에 휴대폰 내려놓기.' }
          ][i % 3];
          day.journal = { grateful: J.g, valuable: J.v, learned: J.l, attitude: J.a, improve: J.i, work: '', spouse: i % 2 ? '주말 계획과 부모님 방문 일정을 이야기함' : '', concern: '', savedAt: Date.now() };
          day.closedAt = Date.now();
        }
        s.life.health[date] = { sleep: Math.round((6 + rnd() * 2) * 2) / 2, exMin: rnd() < 0.6 ? [20, 30, 40, 50][Math.floor(rnd() * 4)] : 0, exType: ['러닝', '근력', '스트레칭', '걷기'][Math.floor(rnd() * 4)] };
      } else {
        day.mood = '평안'; day.condition = 4;
        day.goals = [{ id: uid('g'), text: '예배에 마음 다해 집중하기', done: false }, { id: uid('g'), text: '설교 기록과 적용 한 줄', done: false }, { id: uid('g'), text: '아내와 다음 주 일정 나누기', done: false }];
        day.notes.push({ id: uid('n'), at: '07:40', type: 'idea', text: '뉴스레터 6호 첫 문단: "좋은 투자자는 질문으로 기억된다"' });
        const nm = nowMin();
        day.events.forEach(e => { if (toMin(e.end) <= nm - 30 && rnd() < 0.8) { e.done = true; e.act = e.est; e.doneAt = Date.now(); } });
        s.habits.slice(0, 2).forEach(h => { day.habits[h.id] = true; });
      }
      s.days[date] = day;
    }

    // 성경 통독: 창세기 · 출애굽기 1-24 · 마태복음 1-12 (최근 날짜에 나눠 기록)
    const readList = [];
    for (let c = 1; c <= 50; c++) readList.push(['GEN', c]);
    for (let c = 1; c <= 24; c++) readList.push(['EXO', c]);
    for (let c = 1; c <= 12; c++) readList.push(['MAT', c]);
    readList.forEach(([b, c], idx) => {
      const back = Math.max(0, 40 - Math.floor(idx / 2.2));
      (s.faith.read[b] = s.faith.read[b] || {})[c] = addDays(T, -back);
    });
    s.faith.current = 'EXO';
    s.faith.devotions = [
      { id: uid('v'), date: addDays(T, -1), passage: '출애굽기 24장', q1: '시내산 언약 체결, 모세가 언약서를 낭독하고 백성이 응답하는 장면', q2: '먼저 부르시고 언약을 맺으시는 하나님', q3: '말씀을 듣고 "준행하리이다"로 응답하는 백성', q4: '들은 것을 미루지 않고 오늘 한 가지라도 행하기', q5: '말씀에 순종으로 응답하는 하루가 되게 해 주세요.' },
      { id: uid('v'), date: addDays(T, -3), passage: '마태복음 11장', q1: '수고하고 무거운 짐 진 자들을 부르시는 예수님', q2: '쉼을 주시는 온유하고 겸손한 분', q3: '나의 멍에를 메고 배우라', q4: '일정이 꽉 찬 주간, 쉼도 순종으로 받기', q5: '내 힘으로 버티려 하지 않게 해 주세요.' },
      { id: uid('v'), date: addDays(T, -6), passage: '출애굽기 16장', q1: '광야에서 만나를 주시는 장면', q2: '매일 필요한 만큼 공급하시는 하나님', q3: '하루치 은혜를 신뢰하는 훈련', q4: '내일 걱정보다 오늘 맡겨진 일에 충실하기', q5: '오늘의 일용할 양식에 감사합니다.' }
    ];
    s.faith.verses = [
      { id: uid('s'), book: 'PSA', ch: 90, vs: '12', text: '', note: '시간 관리의 출발점. 본문은 성경 앱에서 옮겨 적기', date: addDays(T, -20) },
      { id: uid('s'), book: 'PRO', ch: 16, vs: '9', text: '', note: '계획과 인도하심', date: addDays(T, -12) },
      { id: uid('s'), book: 'MAT', ch: 6, vs: '33', text: '', note: '우선순위', date: addDays(T, -4) }
    ];
    s.faith.prayers = [
      { id: uid('r'), title: '나비랩 투자유치가 정직하게 잘 마무리되도록', detail: '', cat: '일', createdAt: addDays(T, -30), status: 'praying' },
      { id: uid('r'), title: '아내의 건강과 새 직장 적응', detail: '', cat: '가정', createdAt: addDays(T, -25), status: 'praying' },
      { id: uid('r'), title: '부모님 건강검진 결과', detail: '', cat: '가정', createdAt: addDays(T, -40), status: 'answered', answeredAt: addDays(T, -8), answer: '모두 정상. 감사!' },
      { id: uid('r'), title: '팀원 민지 님 진로 고민', detail: '좋은 방향을 찾도록', cat: '사람', createdAt: addDays(T, -18), status: 'praying' },
      { id: uid('r'), title: '뉴스레터가 누군가에게 실제 도움이 되기를', detail: '', cat: '일', createdAt: addDays(T, -15), status: 'praying' },
      { id: uid('r'), title: '이사 갈 집 계약', detail: '', cat: '가정', createdAt: addDays(T, -60), status: 'answered', answeredAt: addDays(T, -21), answer: '좋은 조건으로 계약 완료' }
    ];
    s.faith.thanks = [
      { id: uid('k'), date: addDays(T, -1), text: '아내와 오랜만에 긴 산책' },
      { id: uid('k'), date: addDays(T, -1), text: '그린벤처스 미팅이 순조로웠다' },
      { id: uid('k'), date: addDays(T, -2), text: '아침 말씀 읽기를 2주째 이어 가고 있다' },
      { id: uid('k'), date: addDays(T, -4), text: '부모님과 영상 통화' }
    ];
    s.faith.sermons = [
      { id: uid('m'), date: addDays(T, -7), title: '광야에서 배우는 신뢰', passage: '출애굽기 16장', preacher: '담임목사', church: '', notes: '만나는 저장할 수 없다. 매일 공급받는 은혜.\n하나님은 필요를 아시고 때를 아신다.', apply: '이번 주는 계획보다 신뢰로 시작하기' },
      { id: uid('m'), date: addDays(T, -14), title: '쉼으로의 초대', passage: '마태복음 11장 28-30절', preacher: '부목사', church: '', notes: '쉼은 일을 멈추는 것이 아니라 주인을 바꾸는 것.', apply: '주일 오후는 휴대폰 없이 배우자와 산책' }
    ];
    s.growth.books = [
      { id: uid('b'), title: '하루의 설계', author: '김도윤', pages: 320, read: 214, status: 'reading', startedAt: addDays(T, -18), log: [] },
      { id: uid('b'), title: '투자자의 질문', author: '이서준', pages: 280, read: 280, status: 'done', startedAt: addDays(T, -45), finishedAt: addDays(T, -20), log: [] },
      { id: uid('b'), title: '브랜드는 약속이다', author: '박하린', pages: 240, read: 60, status: 'reading', startedAt: addDays(T, -6), log: [] }
    ];
    for (let i = 13; i >= 1; i--) if (rnd() < 0.7) s.growth.books[0].log.push({ date: addDays(T, -i), min: [20, 30, 40][Math.floor(rnd() * 3)], pages: 10 + Math.floor(rnd() * 15) });
    s.growth.insights = [
      { id: uid('i'), date: addDays(T, -1), text: '좋은 질문 하나가 미팅 전체의 방향을 바꾼다.', tag: '업무' },
      { id: uid('i'), date: addDays(T, -2), text: '숫자보다 이야기가 먼저 설득한다. 숫자는 이야기를 확인해 줄 뿐.', tag: '영업' },
      { id: uid('i'), date: addDays(T, -5), text: '작게 시작해도 매일 하면 쌓인다.', tag: '삶' }
    ];
    s.life.family = [
      { id: uid('f'), date: addDays(T, -1), kind: '대화', text: '부모님 방문 일정, 연말 계획' },
      { id: uid('f'), date: addDays(T, -6), kind: '데이트', text: '한강 산책 후 저녁' }
    ];
    s.recurring = [{ id: uid('r'), title: '주간 팀 미팅', start: '11:00', end: '12:00', cat: 'work', pri: 2, fixed: true, rule: { freq: 'weekly', days: [1] }, from: addDays(T, -30), until: null, viaPreset: true }];
    s.weeks[weekStart(addDays(T, -7))] = { nextGoals: ['나비랩 Q&A 답변서 전달', '6호 뉴스레터 초안', '주 3회 운동'], note: '' };
    s.weeks[weekStart(T)] = { nextGoals: ['텀시트 협상 준비', '브랜딩 소개서 목차 확정', '아내와 평일 저녁 3번'], note: '' };
    s.meta.sample = true;
    return s;
  }
  function dayOfYear(k) { const d = parseD(k); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); }

  /* ---------- 저장소: 이 기기(localStorage) + 클라우드(어댑터가 있을 때) ----------
     클라우드 문서 2종: core (날짜 기록 외 전부) · m-YYYY-MM (그 달의 날짜 기록)
     어댑터: { kind, uid, watch(onDocs, onErr) → unsubscribe, set(key, doc) }
       - firebase : js/fire.js (GitHub Pages 등 일반 웹에서 Google 로그인 후) → users/<uid>/docs/<key>
       - claude   : Claude 아티팩트 안에서 열었을 때 → data/users/<id>/<key>
     병합 규칙(문서 단위): 마지막 동기화 내용(base)과 비교해 바뀐 쪽을 택하고, 양쪽 다 바뀌면 updatedAt 이 늦은 쪽. */
  const SYNC_KEY = 'daybyday.sync.';
  const Store = {
    state: null, listeners: [], adapter: null, unwatch: null, base: {}, timer: null, cloudTimer: null, status: 'local', writing: {}, user: null, pending: null, holdFn: null,
    /* DAY OPEN · CLOSE (v89): 'ai-' 로 시작하는 문서(ai-YYYY-MM · ai-mem · ai-run)는 상태(state)와 따로 들고 있어요.
       서버(GitHub Actions)도 쓰는 문서라 state 병합 규칙에 섞지 않고, 받은 그대로 보관 → 화면이 읽기만. 앱이 만든 결과만 aiSet 으로 올려요 */
    ai: {}, aiAt: {},
    aiLoad() { try { const o = JSON.parse(localStorage.getItem(LS_KEY + '.ai') || '{}'); this.ai = o.ai || {}; this.aiAt = o.at || {}; } catch (e) { this.ai = {}; this.aiAt = {}; } },
    aiSave() { try { localStorage.setItem(LS_KEY + '.ai', JSON.stringify({ ai: this.ai, at: this.aiAt })); } catch (e) { } },
    // 받은 문서 묶음에서 ai- 문서를 떼어 보관. 바뀐 게 있으면 true
    aiTake(remote) {
      let ch = false;
      for (const k of Object.keys(remote)) {
        if (!k.startsWith('ai-')) continue;
        const r = remote[k]; delete remote[k];
        if (!r || typeof r.json !== 'string' || (r.updatedAt || 0) < (this.aiAt[k] || 0)) continue;
        try { this.ai[k] = JSON.parse(r.json); this.aiAt[k] = r.updatedAt || Date.now(); ch = true; } catch (e) { }
      }
      if (ch) this.aiSave();
      return ch;
    },
    aiSet(k, v) {
      const at = Date.now(); this.ai[k] = v; this.aiAt[k] = at; this.aiSave(); this.emit();
      const ad = this.adapter; if (!ad || !this.online()) return Promise.resolve(false);
      return Promise.resolve(ad.set(k, { v: SCHEMA, updatedAt: at, json: JSON.stringify(v) })).then(() => true, e => { console.warn('AI 결과 올리기 실패', e); return false; });
    },
    load() {
      this.aiLoad();
      let raw = null;
      try { raw = localStorage.getItem(LS_KEY); } catch (e) { /* 저장소 없음 */ }
      if (raw) { try { this.state = migrate(JSON.parse(raw)); } catch (e) { this.state = null; } }
      if (!this.state) { this.state = emptyState(); this.state.meta.blank = true; }   // 처음 여는 기기: 예시 없이 빈 상태 (로그인하면 클라우드 기록을 그대로 받음)
      return this.state;
    },
    replace(s) { this.state = migrate(s); this.save(true); this.emit(); },
    on(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach(f => f()); },
    // 열어 보기만 한 날(프리셋 그대로 · 손댄 것 없음)은 저장하지 않음. 다시 열면 똑같이 만들어짐
    keepDays(s) { const T = today(), o = {}; for (const k in s.days) if (k === T || !autoDay(s.days[k], s)) o[k] = s.days[k]; return o; },
    writeLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, this.state, { days: this.keepDays(this.state) }))); } catch (e) { console.warn('로컬 저장 실패', e); } },
    save(now) {
      this.state.meta.updatedAt = Date.now();
      clearTimeout(this.timer);
      if (now) this.writeLocal(); else this.timer = setTimeout(() => this.writeLocal(), 250);
      if (this.adapter) { clearTimeout(this.cloudTimer); this.cloudTimer = setTimeout(() => this.push(), now ? 300 : 1500); }
    },
    split(s) {
      const docs = {};
      const core = Object.assign({}, s); delete core.days; delete core.talks;
      docs.core = { v: SCHEMA, updatedAt: s.meta.updatedAt, json: JSON.stringify(core) };
      // 대화 기록은 길어서 core(문서당 1MiB 한도)에 넣지 않고 달별 문서로. 다 지운 달도 빈 목록으로 보내야 다른 기기에서 되살아나지 않습니다
      const talks = {};
      (s.talks || []).forEach(t => { const m = String(t.date || '').slice(0, 7) || 'none'; (talks[m] = talks[m] || []).push(t); });
      for (const k in this.base || {}) if (k.startsWith('t-') && !talks[k.slice(2)]) talks[k.slice(2)] = [];
      for (const m in talks) docs['t-' + m] = { v: SCHEMA, updatedAt: s.meta.updatedAt, json: JSON.stringify(talks[m]) };
      const months = {};
      const days = this.keepDays(s);
      for (const k in days) { const m = k.slice(0, 7); (months[m] = months[m] || {})[k] = days[k]; }
      for (const k in this.base || {}) if (k.startsWith('m-') && !months[k.slice(2)]) months[k.slice(2)] = {};   // 다 비운 달도 빈 문서로 보내야 다른 기기에서 되살아나지 않음
      for (const m in months) docs['m-' + m] = { v: SCHEMA, updatedAt: s.meta.updatedAt, json: JSON.stringify(months[m]) };
      return docs;
    },
    loadBase() { try { this.base = JSON.parse(localStorage.getItem(SYNC_KEY + this.adapter.uid) || '{}'); } catch (e) { this.base = {}; } },
    saveBase() { try { localStorage.setItem(SYNC_KEY + this.adapter.uid, JSON.stringify(this.base)); } catch (e) { } },
    // 클라우드 문서 묶음을 지금 상태에 합칩니다. 바뀐 게 있으면 true
    merge(remote, first) {
      const local = this.split(this.state);
      const sample = !!(this.state.meta.sample || this.state.meta.blank);
      if (first && sample && remote.core) {           // 예시 데이터는 버리고 클라우드를 그대로
        this.state = this.assemble(remote, {}); this.base = {}; for (const k in remote) this.base[k] = remote[k].json; return true;
      }
      const take = {};
      for (const k in remote) {
        const r = remote[k], l = local[k], b = this.base[k];
        if (!r || typeof r.json !== 'string') continue;
        if (!/^(core|m-|t-)/.test(k)) continue;                          // 'work'(업무 버전) 등 다른 문서는 건드리지 않음
        if (l && r.json === l.json) { this.base[k] = r.json; continue; }
        if (b !== undefined && r.json === b) continue;                    // 클라우드는 그대로, 내 변경만 있음
        if (!l || (b !== undefined && l.json === b) || (r.updatedAt || 0) >= (this.state.meta.updatedAt || 0)) take[k] = r;
      }
      if (!Object.keys(take).length) return false;
      this.state = this.assemble(take, local);
      for (const k in take) this.base[k] = take[k].json;
      return true;
    },
    assemble(take, local) {
      const pick = k => take[k] ? take[k].json : local[k] ? local[k].json : null;
      const core = JSON.parse(pick('core') || JSON.stringify(Object.assign({}, this.state, { days: undefined })));
      core.days = {}; core.talks = [];
      const keys = new Set([...Object.keys(local), ...Object.keys(take)]);
      keys.forEach(k => { if (k.startsWith('m-')) { const j = pick(k); if (j) Object.assign(core.days, JSON.parse(j)); } });
      keys.forEach(k => { if (k.startsWith('t-')) { const j = pick(k); if (j) core.talks.push(...JSON.parse(j)); } });
      core.talks.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
      const at = Math.max(core.meta && core.meta.updatedAt || 0, ...Object.values(take).map(d => d.updatedAt || 0));
      const s = migrate(core); s.meta.updatedAt = at; return s;
    },
    // 입력 중이면 화면을 덮지 않도록 반영을 미룹니다 (holdFn 은 화면 쪽에서 넣어 줌)
    applyRemote(remote, first) {
      if (!first && this.holdFn && this.holdFn()) { this.pending = Object.assign(this.pending || {}, remote); return; }
      remote = Object.assign({}, remote);
      const aiCh = this.aiTake(remote);
      const ch = Object.keys(remote).length ? this.merge(remote, first) : false;
      if (ch) { this.writeLocal(); this.saveBase(); }
      if (ch || aiCh) this.emit();
    },
    flushPending() { if (this.pending && !(this.holdFn && this.holdFn())) { const p = this.pending; this.pending = null; this.applyRemote(p, false); } },
    connect(adapter, onFirst) {
      this.disconnect();
      this.adapter = adapter; this.loadBase(); this.setStatus('busy');
      let first = true;
      return new Promise(resolve => {
        this.unwatch = adapter.watch((docs, fromCache) => {
          if (first) {
            first = false;
            const empty = !Object.keys(docs).length;
            const go = () => { this.applyRemote(docs, true); delete this.state.meta.blank; this.push().then(() => { this.setStatus(this.online() ? 'cloud' : 'offline'); resolve(); }); };
            if (empty && this.state.meta.sample && onFirst) onFirst(go); else go();
            return;
          }
          if (Object.keys(docs).length) this.applyRemote(docs, false);
        }, e => { console.warn('클라우드 연결 안 됨', e); this.setStatus(e && e.code === 'permission-denied' ? 'denied' : 'local'); resolve(); });
      });
    },
    disconnect() {
      if (this.unwatch) try { this.unwatch(); } catch (e) { }
      this.unwatch = null; this.adapter = null; this.base = {}; this.pending = null; clearTimeout(this.cloudTimer);
      this.setStatus('local');
    },
    online() { return typeof navigator === 'undefined' || navigator.onLine !== false; },
    async push() {
      const ad = this.adapter; if (!ad) return;
      const docs = this.split(this.state);
      const todo = Object.keys(docs).filter(k => this.base[k] !== docs[k].json && !this.writing[k]);
      if (!todo.length) { this.setStatus(this.online() ? 'cloud' : 'offline'); return; }
      if (!this.online()) { this.setStatus('offline'); return; }
      this.setStatus('busy');
      try {
        for (const k of todo) {
          this.writing[k] = true;
          try { await ad.set(k, docs[k]); this.base[k] = docs[k].json; } finally { this.writing[k] = false; }
        }
        if (this.adapter === ad) { this.saveBase(); this.setStatus('cloud'); }
      } catch (e) {
        console.warn('클라우드 저장 실패', e);
        this.setStatus(e && e.code === 'quota_exceeded' ? 'full' : e && e.code === 'permission-denied' ? 'denied' : 'offline');
      }
    },
    setStatus(s) { this.status = s; ['sync', 'sync2'].forEach(id => { const el = document.getElementById(id); if (el) updateSync(el, s); }); }
  };
  const SYNC_LABEL = { busy: '저장 중', cloud: '동기화됨', offline: '오프라인 · 기기에 저장', full: '클라우드 용량 가득', denied: '권한 없음', signin: '로그인하면 동기화', local: '이 기기에 저장' };
  function updateSync(el, s) {
    el.dataset.s = s === 'busy' ? 'busy' : s === 'cloud' ? 'cloud' : s === 'signin' ? 'signin' : 'local';
    el.textContent = SYNC_LABEL[s] || SYNC_LABEL.local;
  }

  /* ---------- 날짜 기록 가져오기 (없으면 프리셋 + 반복 일정으로 만듦) ---------- */
  function getDay(date, create = true) {
    const s = Store.state;
    if (s.days[date]) return s.days[date];
    if (!create) return null;
    const day = emptyDay(date);
    const w = parseD(date).getDay();
    const ahead = date >= today();   // 지난 날은 프리셋 · 반복 일정으로 채우지 않음 (하지 않은 일정이 기록처럼 보이지 않게)
    const pid = ahead && s.settings.autoApplyPreset ? s.settings.weekdayPreset[w] : null;
    const preset = s.presets.find(p => p.id === pid);
    if (preset) { day.presetId = pid; day.events = preset.blocks.map(b => eventFrom(b, { t: 'preset', ref: pid })); }
    if (ahead) s.recurring.forEach(r => {
      if (!ruleHits(r, date)) return;
      if (day.events.some(e => e.title === r.title && e.start === r.start)) return;
      day.events.push(eventFrom(r, { t: 'recurring', ref: r.id }));
    });
    // 어제 "내일로" 보낸 일
    const carry = (s.carry || []).filter(c => c.to === date);
    carry.forEach(c => day.events.push(Object.assign(eventFrom(c.ev, { t: 'carry', ref: c.from }), { title: c.ev.title })));
    s.carry = (s.carry || []).filter(c => c.to !== date);
    const r = BIBLE.rotation[dayOfYear(date) % BIBLE.rotation.length];
    day.verse = { book: r[0], ch: r[1], vs: r[2], text: '', source: '' };
    sortEv(day.events);
    s.days[date] = day;
    return day;
  }

  /* ---------- 집계 (리포트 · 오늘 실행률이 같이 씀) ---------- */
  function dur(e) { return Math.max(0, toMin(e.end) - toMin(e.start)); }
  function dayStats(day) {
    const o = { planned: 0, done: 0, count: 0, doneCount: 0, cx: 0, focus: 0, pray: 0, cat: {}, rate: null };
    if (!day) return o;
    day.events.forEach(e => {
      if (e.cx) { o.cx++; return; }   // 취소된 일정은 계획 · 실행 어느 쪽에도 넣지 않아요
      const d = dur(e);
      o.planned += d; o.count++;
      const c = o.cat[e.cat] = o.cat[e.cat] || { planned: 0, actual: 0 };
      c.planned += d;
      if (e.done) { o.done += d; o.doneCount++; c.actual += (e.act != null ? e.act : d); }
    });
    o.focus = (day.focus || []).reduce((a, f) => a + (f.min || 0), 0);
    o.pray = (day.pray || []).reduce((a, f) => a + (f.min || 0), 0);   // 기도 타이머 기록 (v247 · js/pray.js)
    o.rate = o.planned ? Math.round(o.done / o.planned * 100) : null;
    return o;
  }
  function chaptersOn(date) {
    let n = 0; const r = Store.state.faith.read;
    for (const b in r) for (const c in r[b]) if (r[b][c] === date) n++;
    return n;
  }
  /* 그날 통독한 장 (v114): 성경 순서로 책마다 묶고, 이어진 장은 범위로. 예) [{ id:'HOS', name:'호세아', chs:[11,12], label:'호세아 11–12장' }]
     장마다 체크한 날짜가 저장돼 있어(faith.read[책][장] = 'YYYY-MM-DD') 따로 옮길 것 없이 그대로 읽어요 */
  function chRanges(a) {
    const out = []; a.forEach(c => { const l = out[out.length - 1]; if (l && c === l[1] + 1) l[1] = c; else out.push([c, c]); });
    return out.map(([x, y]) => x === y ? '' + x : x + '–' + y).join(', ');
  }
  function readOn(date) {
    const r = Store.state.faith.read || {}, out = [];
    for (const b in r) { const chs = Object.keys(r[b]).filter(c => r[b][c] === date).map(Number).sort((x, y) => x - y); if (!chs.length) continue;
      const bk = BIBLE.byId[b]; out.push({ id: b, name: bk ? bk.name : b, order: bk ? bk.order : 999, chs, label: `${bk ? bk.name : b} ${chRanges(chs)}${b === 'PSA' ? '편' : '장'}` }); }
    return out.sort((x, y) => x.order - y.order);
  }
  function readCount(bookId) { const r = Store.state.faith.read[bookId]; return r ? Object.keys(r).length : 0; }
  function rangeStats(from, to) {
    const s = Store.state;
    const out = { days: [], planned: 0, done: 0, focus: 0, tasks: 0, cat: {}, chapters: 0, devotions: 0, readMin: 0, readPages: 0, exCount: 0, exMin: 0, sleep: [], moods: [], habits: {}, journals: 0, thanks: 0, insights: 0, milestones: [] };
    for (let k = from; k <= to; k = addDays(k, 1)) {
      const day = s.days[k];
      const st = dayStats(day);
      out.days.push({ date: k, rate: st.rate, planned: st.planned, done: st.done, focus: st.focus, mood: day && day.mood, cond: day && day.condition });
      out.planned += st.planned; out.done += st.done; out.focus += st.focus; out.tasks += st.doneCount;
      for (const c in st.cat) { const t = out.cat[c] = out.cat[c] || { planned: 0, actual: 0 }; t.planned += st.cat[c].planned; t.actual += st.cat[c].actual; }
      out.chapters += chaptersOn(k);
      const h = s.life.health[k];
      if (h) { if (h.exMin) { out.exCount++; out.exMin += h.exMin; } if (h.sleep) out.sleep.push(h.sleep); }
      if (day && day.mood) out.moods.push({ date: k, mood: day.mood });
      if (day) for (const hid in day.habits) if (day.habits[hid]) out.habits[hid] = (out.habits[hid] || 0) + 1;
      if (day && day.journal) out.journals++;
    }
    out.devotions = s.faith.devotions.filter(d => d.date >= from && d.date <= to).length;
    out.thanks = s.faith.thanks.filter(d => d.date >= from && d.date <= to).length;
    out.insights = s.growth.insights.filter(d => d.date >= from && d.date <= to).length;
    s.growth.books.forEach(b => (b.log || []).forEach(l => { if (l.date >= from && l.date <= to) { out.readMin += l.min || 0; out.readPages += l.pages || 0; } }));
    s.projects.forEach(p => p.milestones.forEach(m => { if (m.done && m.doneAt >= from && m.doneAt <= to) out.milestones.push({ p: p.title, m: m.title, date: m.doneAt }); }));
    out.rate = out.planned ? Math.round(out.done / out.planned * 100) : null;
    return out;
  }
  function projectProgress(p) {
    const n = p.tasks.length + p.milestones.length;
    if (!n) return 0;
    return Math.round((p.tasks.filter(t => t.done).length + p.milestones.filter(m => m.done).length) / n * 100);
  }

  /* ---------- 오늘 외 더미 정리 ----------
     더미 2종: ① 처음 열 때 넣는 예시 데이터(sampleState) ② 날짜를 열기만 해도 프리셋으로 채워진 날(손댄 것 없음)
     직접 쓴 기록(회고 · 묵상 · 메모 · 완료 표시 · 직접 고친 일정)은 남깁니다. 오늘은 건드리지 않습니다. */
  const sig = e => [e.start, e.end, e.title, e.cat, e.pri, !!e.fixed].join('|');
  const userEvent = e => !(e.src && (e.src.t === 'preset' || e.src.t === 'recurring')) || e.done || e.cx || e.act != null || e.memo || e.ext;
  const DAY_KEYS = new Set(['date', 'presetId', 'verse', 'mood', 'condition', 'goals', 'events', 'habits', 'notes', 'focus', 'journal', 'closedAt', 'resets']);
  // 일정 말고는 아무것도 적거나 표시하지 않은 날
  function blankDay(d) {
    if (d.journal || d.mood || d.condition != null || d.closedAt) return false;
    if ((d.notes || []).length || (d.focus || []).length || (d.resets || []).length) return false;
    if (Object.values(d.habits || {}).some(Boolean)) return false;
    if ((d.goals || []).some(g => g && (g.text || '').trim())) return false;
    for (const k in d) if (!DAY_KEYS.has(k) && d[k] && !(Array.isArray(d[k]) && !d[k].length)) return false;
    return !(d.events || []).some(userEvent);
  }
  // 지금 열면 똑같이 다시 만들어지는 날 (저장할 필요 없음)
  function autoDay(d, s) {
    if (!blankDay(d)) return false;
    const w = parseD(d.date).getDay();
    const pid = s.settings.autoApplyPreset ? s.settings.weekdayPreset[w] : null;
    const preset = d.date >= today() ? s.presets.find(p => p.id === pid) : null;
    if ((d.presetId || null) !== (preset ? pid : null)) return false;
    const want = (preset ? preset.blocks : []).map(sig);
    if (d.date >= today()) s.recurring.forEach(r => { if (ruleHits(r, d.date) && !(preset && preset.blocks.some(b => b.title === r.title && b.start === r.start))) want.push(sig(r)); });
    const have = (d.events || []).map(sig);
    if (want.length !== have.length || want.sort().join('\n') !== have.sort().join('\n')) return false;
    const r = BIBLE.rotation[dayOfYear(d.date) % BIBLE.rotation.length];
    return !d.verse || (d.verse.book === r[0] && d.verse.ch === r[1] && !d.verse.text);
  }
  // 예시 데이터의 글을 모아 둔 지문 (sampleState 를 한 번 만들어 그 글과 똑같은 것만 예시로 봄)
  let FP = null;
  function fingerprint() {
    if (FP) return FP;
    const x = sampleState(), set = a => new Set(a.filter(Boolean));
    const days = Object.values(x.days);
    FP = {
      goals: set(days.flatMap(d => d.goals.map(g => g.text))),
      notes: set(days.flatMap(d => d.notes.map(n => n.text))),
      journal: set(days.flatMap(d => d.journal ? Object.values(d.journal).filter(v => typeof v === 'string') : [])),
      projects: set(x.projects.map(p => p.title)), devotions: set(x.faith.devotions.map(v => v.passage + '|' + v.q1)),
      verses: set(x.faith.verses.map(v => v.book + v.ch + ':' + v.vs + '|' + v.note)), prayers: set(x.faith.prayers.map(p => p.title)),
      thanks: set(x.faith.thanks.map(t => t.text)), sermons: set(x.faith.sermons.map(m => m.title + '|' + m.passage)),
      books: set(x.growth.books.map(b => b.title + '|' + b.author)), insights: set(x.growth.insights.map(i => i.text)),
      family: set(x.life.family.map(f => f.text)), weeks: set(Object.values(x.weeks).map(w => w.nextGoals.join('|'))),
      recurring: set(x.recurring.map(r => r.title + '|' + r.start + '|' + (r.rule.days || []).join(',')))
    };
    return FP;
  }
  const sampleDay = (d, F) => { const g = (d.goals || []).map(x => (x.text || '').trim()).filter(Boolean); return g.length > 0 && g.every(t => F.goals.has(t)); };
  const sampleOnly = (d, F) => (!d.journal || Object.values(d.journal).every(v => Array.isArray(v) ? !v.length : typeof v !== 'string' || !v || F.journal.has(v)))
    && (d.notes || []).every(n => F.notes.has(n.text)) && (d.events || []).every(e => e.src && (e.src.t === 'preset' || e.src.t === 'recurring') && !e.memo && !e.ext);
  // 지울 목록을 만들고(dry) 상태를 고쳐 돌려줍니다. s 는 복사본을 넘기세요
  function cleanDummy(s, T = today()) {
    const F = fingerprint(), out = { past: 0, future: 0, sampleDays: 0, kept: [], items: {} };
    const add = (k, n = 1) => { if (n) out.items[k] = (out.items[k] || 0) + n; };
    const sampleDates = [];
    for (const k of Object.keys(s.days)) {
      if (k === T) continue;
      const d = s.days[k];
      if (sampleDay(d, F)) {
        sampleDates.push(k);
        if (sampleOnly(d, F)) { delete s.days[k]; out.sampleDays++; if (s.life.health[k]) delete s.life.health[k]; continue; }
        d.goals = emptyDay(k).goals; d.notes = d.notes.filter(n => !F.notes.has(n.text)); out.kept.push(k); continue;
      }
      if (blankDay(d) && (k < T || autoDay(d, s))) { delete s.days[k]; k < T ? out.past++ : out.future++; }
    }
    const drop = (arr, key, name) => { if (!Array.isArray(arr)) return arr; const keep = arr.filter(x => !(x.date !== T && key(x))); add(name, arr.length - keep.length); return keep; };
    s.projects = drop(s.projects, p => F.projects.has(p.title), '프로젝트');
    s.faith.devotions = drop(s.faith.devotions, v => F.devotions.has(v.passage + '|' + v.q1), '묵상');
    s.faith.verses = drop(s.faith.verses, v => F.verses.has(v.book + v.ch + ':' + v.vs + '|' + v.note), '말씀 카드');
    s.faith.prayers = drop(s.faith.prayers, p => F.prayers.has(p.title), '기도 제목');
    s.faith.thanks = drop(s.faith.thanks, t => F.thanks.has(t.text), '감사');
    s.faith.sermons = drop(s.faith.sermons, m => F.sermons.has(m.title + '|' + m.passage), '설교 기록');
    s.growth.books = drop(s.growth.books, b => F.books.has(b.title + '|' + b.author), '책');
    s.growth.insights = drop(s.growth.insights, i => F.insights.has(i.text), '인사이트');
    s.life.family = drop(s.life.family, f => F.family.has(f.text), '가정 기록');
    s.recurring = drop(s.recurring, r => r.viaPreset && F.recurring.has(r.title + '|' + r.start + '|' + (r.rule.days || []).join(',')), '반복 일정');
    for (const k in s.weeks) if (F.weeks.has((s.weeks[k].nextGoals || []).join('|')) && !(s.weeks[k].note || '').trim()) { delete s.weeks[k]; add('주간 목표'); }
    // 예시 통독 진도: 예시를 만든 날(G)을 찾아, 그 공식대로 찍힌 날짜와 똑같은 장만 지움
    const G = sampleDates.length ? sampleDates.sort().slice(-1)[0] : null;
    if (G) {
      const bases = new Set([G, addDays(G, 1)]);   // 예시의 마지막 날(그때의 오늘)을 고쳐 썼다면 하루 뒤가 기준
      if (s.meta.createdAt) bases.add(dkey(new Date(s.meta.createdAt)));
      const list = [];
      for (let c = 1; c <= 50; c++) list.push(['GEN', c]);
      for (let c = 1; c <= 24; c++) list.push(['EXO', c]);
      for (let c = 1; c <= 12; c++) list.push(['MAT', c]);
      let n = 0;
      [...bases].forEach(base => list.forEach(([b, c], idx) => {
        const at = addDays(base, -Math.max(0, 40 - Math.floor(idx / 2.2)));
        if (s.faith.read[b] && s.faith.read[b][c] === at && at !== T) { delete s.faith.read[b][c]; n++; }
      }));
      add('통독 표시', n);
    }
    s.meta.sample = false; delete s.meta.blank;
    out.total = out.past + out.future + out.sampleDays + Object.values(out.items).reduce((a, b) => a + b, 0);
    return out;
  }

  return {
    SCHEMA, LS_KEY, CATS, CAT, MOODS, PRI, WEEKDAYS, BUILTIN_PRESETS,
    pad, dkey, parseD, addDays, today, toMin, fromMin, nowMin, weekStart, uid, clone, dayOfYear,
    emptyState, emptyDay, ideaFolder, eventFrom, sortEv, ruleHits, migrate, sampleState, cleanDummy, autoDay,
    Store, updateSync, getDay, dur, dayStats, chaptersOn, readOn, readCount, rangeStats, projectProgress
  };
})();
