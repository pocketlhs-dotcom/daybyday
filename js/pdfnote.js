/* DAY BY DAY · 묵상 자료 (PDF) (v127)
   신앙 › 묵상 탭에서 PDF(설교문 · 큐티 교재 · 신앙 서적 · 강의안)를 올리면 AI가 읽고 정리해요. 정리한 뒤에는 그 자료에 대해 물어볼 수 있어요.
   · 원본과 뽑은 글은 올린 기기에만(IndexedDB 'dbd-pdf'). Firebase 무료 요금제는 파일 저장소를 쓸 수 없고, 지금 동기화는 열 때마다 문서를 전부 받아서
     큰 글을 올리면 폰이 느려져요 → 사용자가 '올린 기기에만 두기'를 골랐어요 (2026-12-09).
   · 목록(이름 · 쪽 수 · 핵심 한 줄 · 짧은 요약)은 state.faith.pdfs 로, 분석 결과와 질문 · 답은 문서 'ai-pdf-<id>'(Store.aiSet)로 동기화 → 다른 기기에서도 보여요.
   · 글 뽑기: pdf.js(js/pdfjs, Apache-2.0, 처음 올릴 때만 불러옴). 한글 CID 글꼴은 cmaps 로 읽어요.
     글자가 거의 없으면(쪽당 40자 미만) 스캔본으로 보고, Claude 에 PDF 를 그대로 보내 페이지를 직접 읽게 해요(600쪽 · 22MB 까지).
   · 분량이 크면: 읽는 양이 45만 토큰(ChatGPT 20만) 이하면 한 번에 통째로, 넘으면 30만 토큰씩 나눠 부분마다 정리 → 정리들을 모아 한 번 더.
     부분 정리는 이 기기에 남겨 두어, 중간에 끊겨도 다시 누르면 이어서 해요.
   · 금액: 누르기 전에 예상 금액 · 이번 달 쓴 금액 / 월 상한 · 사적인 자료가 AI 회사로 간다는 안내. 쓴 금액은 그날 aiLog(kind 'pdf' · 'pdf-q').
   · DAY OPEN · CLOSE 가 최근 14일 안에 정리한 자료의 짧은 요약(sum)을 맥락으로 읽어요 (js/dayai.js pdfText). */
(function () {
  const { D, S, st, acts, esc, $, dateLabel, ICON, commit, render, openSheet, closeSheet, sheetHead, confirmBox, toast, snapshot, restore } = A;
  const C = () => A.aiCore;
  const PF = { busy: null, err: {} };   // busy = { id, step:'read'|'ana'|'q', name, i, n, at }
  const T = () => D.today();
  const list = () => st().faith.pdfs || (st().faith.pdfs = []);
  const meta = id => list().find(x => x.id === id);
  const AK = id => 'ai-pdf-' + id;
  const aiDoc = id => (S.ai && S.ai[AK(id)]) || null;

  /* ---------- 이 기기 저장소 (IndexedDB): { id, pages:[쪽마다 글], file?(스캔본만 원본), parts:[부분 정리] } ---------- */
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, no) => {
    const r = indexedDB.open('dbd-pdf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => { dbP = null; no(r.error); };
  }));
  const tx = (mode, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction('files', mode), q = fn(t.objectStore('files')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }));
  const idbGet = id => tx('readonly', s => s.get(id)).catch(() => null);
  const idbPut = rec => tx('readwrite', s => s.put(rec));
  const idbDel = id => tx('readwrite', s => s.delete(id)).catch(() => { });
  const here = {};   // 이 기기에 글이 있는 자료 (목록을 그릴 때 쓰려고 기억)
  async function scanHere() { for (const m of list()) if (!(m.id in here)) here[m.id] = !!(await idbGet(m.id)); }

  /* ---------- PDF 글 뽑기 (pdf.js) ---------- */
  let libP = null;
  const url = p => new URL(p, location.href).href;
  function pdfLib() {
    if (!libP) libP = import(url('js/pdfjs/pdf.min.mjs')).then(m => { m.GlobalWorkerOptions.workerSrc = url('js/pdfjs/pdf.worker.min.mjs'); return m; }).catch(e => { libP = null; throw e; });
    return libP;
  }
  // pdf.js 열기 옵션: 한글 CID 글꼴(cmaps) · 내장 안 된 기본 글꼴(standard_fonts) · JPEG2000/JBIG2 그림(wasm) · 색 프로필(iccs)
  const docOpt = data => ({ data, cMapUrl: url('js/pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: url('js/pdfjs/standard_fonts/'), wasmUrl: url('js/pdfjs/wasm/'), iccUrl: url('js/pdfjs/iccs/'), isEvalSupported: false });
  const clean = t => t.replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  async function extract(file, onPage) {
    const lib = await pdfLib();
    const doc = await lib.getDocument(docOpt(new Uint8Array(await file.arrayBuffer()))).promise;
    const n = doc.numPages, pages = [];
    let title = '';
    try { const md = await doc.getMetadata(); title = String(md && md.info && md.info.Title || '').trim(); } catch (e) { }
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i), tc = await pg.getTextContent();
      pages.push(clean(tc.items.map(it => (it.str || '') + (it.hasEOL ? '\n' : '')).join('')));
      pg.cleanup();
      if (onPage && (i % 4 === 0 || i === n)) onPage(i, n);
    }
    try { await doc.destroy(); } catch (e) { }
    return { pages, n, title };
  }

  /* ---------- 올리기 ---------- */
  const MAX_MB = 150, SCAN_MB = 22, SCAN_PAGES = 600;
  let picker = null;
  function pick() {
    if (PF.busy) return toast('지금 하는 일이 끝나면 올려 주세요');
    if (!picker) {
      picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'application/pdf,.pdf'; picker.hidden = true;
      picker.addEventListener('change', () => { const f = picker.files && picker.files[0]; picker.value = ''; if (f) add(f); });
      document.body.append(picker);
    }
    picker.click();
  }
  async function add(file) {
    if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast('PDF 파일만 올릴 수 있어요');
    if (file.size > MAX_MB * 1048576) return toast(`${MAX_MB}MB 넘는 파일은 올릴 수 없어요`);
    const name = file.name.replace(/\.pdf$/i, '').trim() || 'PDF';
    const same = list().find(x => x.name === name && x.size === file.size);
    const id = same ? same.id : D.uid('pf');
    PF.busy = { id, step: 'read', name, i: 0, n: 0, at: Date.now() }; paint();
    let r;
    try { r = await extract(file, (i, n) => { PF.busy.i = i; PF.busy.n = n; paintBusy(); }); }
    catch (e) {
      PF.busy = null; paint(); console.warn('PDF 읽기', e);
      return toast(e && e.name === 'PasswordException' ? '암호가 걸린 PDF는 읽을 수 없어요. 암호를 푼 파일로 올려 주세요' : 'PDF를 읽지 못했어요. 파일이 손상됐거나 이 기기에서 열 수 없는 형식이에요', null, 6000);
    }
    const chars = r.pages.reduce((t, p) => t + p.length, 0), scan = chars < r.n * 40;
    if (scan && (file.size > SCAN_MB * 1048576 || r.n > SCAN_PAGES)) { PF.busy = null; paint(); return toast(`글자를 읽을 수 없는 스캔본은 ${SCAN_PAGES}쪽 · ${SCAN_MB}MB까지 AI가 직접 읽을 수 있어요`, null, 6000); }
    const old = same && await idbGet(id);
    try { await idbPut({ id, pages: r.pages, file, parts: old && old.chars === chars ? old.parts || [] : [], chars }); }
    catch (e) { PF.busy = null; paint(); return toast('이 기기에 저장할 공간이 부족해요', null, 5000); }
    here[id] = true;
    commit(s => {
      const L = s.faith.pdfs || (s.faith.pdfs = []);
      let m = L.find(x => x.id === id);
      if (!m) { m = { id, at: Date.now() }; L.unshift(m); }
      Object.assign(m, { name, title: r.title && r.title.length < 120 ? r.title : (m.title || ''), pages: r.n, chars, size: file.size, kind: scan ? 'scan' : 'text' });
    }, { render: false });
    PF.busy = null; render();
    toast(same ? '같은 PDF를 다시 올렸어요' : `PDF를 올렸어요 · ${r.n}쪽`);
    setTimeout(() => pdfOpen(id), 0);
  }

  /* ---------- 예상 금액 ---------- */
  const SINGLE = { claude: 450000, gpt: 200000 }, PART = 300000, PAGE_TOK = 2400;
  const tpc = () => { try { const v = +localStorage.getItem('dbd-pdf-tpc'); return v > 0.2 && v < 2 ? v : 0.9; } catch (e) { return 0.9; } };
  function plan(m) {
    const c = C().cfg(), prov = c.provider, model = C().modelOf(c);
    const tin = m.kind === 'scan' ? m.pages * PAGE_TOK + m.chars : Math.round(m.chars * tpc()) + 1200;
    const parts = m.kind === 'scan' || tin <= SINGLE[prov] ? 1 : Math.ceil(tin / PART);
    const outT = parts > 1 ? parts * 5000 + 8000 : 8000, inT = tin + (parts > 1 ? parts * 6000 : 0);
    const u = C().usdOf(model, { in: inT, out: outT }), lo = C().usdOf(model, { in: Math.round(inT * 0.85), out: Math.round(outT * 0.6) });
    return { tin, parts, hi: u, lo, model, prov };
  }
  const wonS = usd => '₩' + C().wonN(usd).toLocaleString('ko-KR');
  const estTxt = p => p.hi == null ? `읽는 양 약 ${Math.round(p.tin / 1000).toLocaleString('ko-KR')}천 토큰` : (C().wonN(p.hi) - C().wonN(p.lo) < 30 ? '약 ' + wonS(p.hi) : `약 ${wonS(p.lo)}–${C().wonN(p.hi).toLocaleString('ko-KR')}`);

  /* ---------- 보낼 글 ---------- */
  const docText = (rec, from = 0, to = rec.pages.length) => rec.pages.slice(from, to).map((t, i) => `[${from + i + 1}쪽]\n${t || '(글 없음)'}`).join('\n\n');
  // 쪽을 이어 붙이며 PART 토큰 안에서 끊기
  function cutParts(rec, n) {
    const per = Math.ceil(rec.chars / n), out = []; let a = 0, acc = 0;
    rec.pages.forEach((p, i) => { acc += p.length; if (acc >= per && out.length < n - 1) { out.push([a, i + 1]); a = i + 1; acc = 0; } });
    if (a < rec.pages.length) out.push([a, rec.pages.length]);
    return out;
  }
  const b64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(file); });
  const docBlock = async rec => ({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: await b64(rec.file) } });

  /* ---------- 지시문 · 답 모양 ---------- */
  const BASE = () => `당신은 'DAY BY DAY' 안에서 한 그리스도인(개혁주의 신학을 지향함)이 묵상 자료로 올린 문서를 꼼꼼히 읽고 정리해 주는 역할이에요. 문서는 설교문 · 큐티 교재 · 신앙 서적 · 강의안 · 논문일 수 있어요.

## 원칙
- 문서에 실제로 있는 내용만 정리해요. 없는 내용을 지어내거나 문서가 하지 않은 주장을 문서의 주장처럼 쓰지 마세요. 쪽 표시([12쪽])로 근거 위치를 밝혀요.
- 문서가 말하는 것과 당신의 평가를 구분해요. 평가는 '살펴볼 점'에만, 성경과 개혁주의 신학(은혜 · 그리스도 안의 정체성 · 칭의와 성화의 구분 · 율법주의와 신앙적 성과주의 경계)에 비추어 정직하게. 좋은 점도 아쉬운 점도 근거와 함께.
- 성경 구절은 장절과 내용 설명으로 써요. 성경 본문을 기억으로 지어내 따옴표로 인용하지 마세요. 문서에 인용된 본문은 문서 그대로 옮겨도 돼요.
- 문서의 문장을 옮길 때는 원문 그대로, 쪽과 함께.
- 글자가 깨졌거나 읽을 수 없는 부분이 있으면 추측하지 말고 basis 에 적어요.

## 문체
자연스럽고 정돈된 한국어 존댓말. 따뜻하지만 감성 과잉 없이, 칭찬 · 위로 문구 · 자기계발 문구를 피해요.

${C().KO_STYLE}`;
  const STR = d => C().STR(d);
  const ASCHEMA = {
    type: 'object', additionalProperties: false, required: ['title', 'kind', 'headline', 'overview', 'sections', 'verses', 'quotes', 'points', 'ask', 'apply', 'sum', 'basis'],
    properties: {
      title: STR('문서 제목 (문서에 있는 그대로, 없으면 내용으로 짧게)'),
      kind: STR('문서 종류와 저자 · 설교자 (알 수 있을 때만, 한 줄. 예: 주일 설교문 · 홍길동 목사)'),
      headline: STR('이 문서의 핵심 메시지 한 문장 (평서문, 쉬운 말, 60자 안팎)'),
      overview: STR('문서 전체를 한 문단으로: 무엇을 어떤 흐름으로 말하는지 (3–6문장)'),
      sections: { type: 'array', description: '문서의 흐름을 따라 핵심 내용 3–8개. 순서대로', items: { type: 'object', additionalProperties: false, required: ['h', 'body', 'pages'], properties: { h: STR('짧은 소제목'), body: STR('그 부분이 말하는 내용을 충분히 (3–8문장, 문단은 줄바꿈, 가장 중요한 구절 하나만 **굵게**)'), pages: STR('근거 쪽 (예: 12–18쪽)') } } },
      verses: { type: 'array', description: '문서가 중심으로 다루는 성경 본문 0–6개 (문서에 나온 것만)', items: { type: 'object', additionalProperties: false, required: ['ref', 'note'], properties: { ref: STR('장절'), note: STR('문서가 이 본문으로 무엇을 말하는지 한 문장') } } },
      quotes: { type: 'array', description: '마음에 새길 만한 문서의 문장 0–5개 (원문 그대로)', items: { type: 'object', additionalProperties: false, required: ['text', 'page'], properties: { text: STR('원문 그대로'), page: STR('쪽') } } },
      points: { type: 'array', items: { type: 'string' }, description: '신학적으로 살펴볼 점 · 다른 관점 0–3개 (근거와 함께, 없으면 빈 목록)' },
      ask: { type: 'array', items: { type: 'string' }, description: '이 자료로 묵상할 질문 2–3개 (한 질문에 하나만, 말로 묻듯)' },
      apply: { type: 'array', items: { type: 'string' }, description: '삶에 적용할 작고 구체적인 것 1–3개 (의무 목록 금지)' },
      sum: STR('다른 AI가 이 사람의 묵상 맥락으로 읽을 요약 (제목 · 핵심 메시지 · 중심 본문 · 묵상 질문 포함, 400자 이내)'),
      basis: STR('분석 근거: 어느 부분을 주로 읽었는지, 읽지 못한 쪽 · 깨진 글이 있었는지 한두 문장')
    }
  };
  const PSCHEMA = {
    type: 'object', additionalProperties: false, required: ['notes'],
    properties: { notes: STR('이 부분의 흐름 · 핵심 주장 · 근거 본문 · 기억할 문장(원문 그대로, 쪽과 함께)을 빠짐없이 정리 (쪽 표시 [12쪽], 3,000–6,000자)') }
  };
  const QSCHEMA = { type: 'object', additionalProperties: false, required: ['answer', 'pages'], properties: { answer: STR('질문에 대한 답 (문서를 근거로, 필요한 만큼 충분히, 문단은 줄바꿈, 핵심 구절 하나만 **굵게**)'), pages: STR('근거 쪽 (예: 12쪽, 30–31쪽 · 문서에 없으면 빈 글)') } };
  const QSYS = () => `${BASE()}

## 지금 할 일
이 사람이 올린 문서에 대해 물었어요. 문서를 근거로 답해요. 문서에 답이 없으면 없다고 먼저 말하고, 그다음에 성경과 개혁주의 신학에 비춘 당신의 생각을 구분해서 덧붙여요. 근거 쪽을 밝혀요.`;

  /* ---------- 부르기 ---------- */
  async function call(sys, input, opt) {
    const c = C().cfg(), key = C().getKey(c.provider), model = C().modelOf(c);
    const r = c.provider === 'gpt' ? await C().callGPT(key, model, sys, input, opt) : await C().callClaude(key, model, sys, input, false, opt);
    let o; try { o = JSON.parse(r.text); } catch (e) { throw new C().AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
    return { r, o };
  }
  const logC = (r, kind) => { let usd = null; commit(() => { usd = C().logCost(D.getDay(T()), r, kind); }, { render: false }); return usd; };
  function gate() {
    const c = C().cfg();
    if (!c.on) { C().askOn(); return false; }
    if (!C().getKey(c.provider)) { toast('이 기기에 키를 먼저 넣어 주세요'); C().openPrefs(); return false; }
    if (PF.busy) { toast('다른 일이 끝나면 해 주세요'); return false; }
    if (navigator.onLine === false) { toast('인터넷에 연결되면 할 수 있어요'); return false; }
    return true;
  }

  // 분석: 한 번에 또는 나눠서
  async function analyze(id) {
    const m = meta(id); if (!m || !gate()) return;
    const rec = await idbGet(id); if (!rec) return toast('이 PDF의 글은 올린 기기에 있어요. 여기서 하려면 같은 파일을 다시 올려 주세요', null, 5000);
    const c = C().cfg(), p = plan(m);
    if (m.kind === 'scan' && c.provider !== 'claude') return toast('스캔본은 Claude로만 읽을 수 있어요. 설정에서 Claude를 골라 주세요', null, 5000);
    PF.busy = { id, step: 'ana', at: Date.now(), i: 0, n: p.parts }; PF.err[id] = ''; paint(); repaintSheet(id);
    let usd = 0, inT = 0, outT = 0, model = '';
    const add = (r, u) => { usd += u || 0; inT += r.usage.in; outT += r.usage.out; model = r.model; };
    try {
      let input, head = `문서 파일 이름: ${m.name}${m.title ? '\n문서 정보의 제목: ' + m.title : ''}\n쪽 수: ${m.pages}`;
      if (m.kind === 'scan') input = [await docBlock(rec), { type: 'text', text: `${head}\n\n위 PDF(스캔본)를 페이지마다 직접 읽고 정리해 주세요.` }];
      else if (p.parts === 1) input = `${head}\n\n# 문서 전체\n\n${docText(rec)}`;
      else {
        const cuts = cutParts(rec, p.parts); rec.parts = (rec.parts || []).slice(0, cuts.length);
        for (let i = 0; i < cuts.length; i++) {
          PF.busy.i = i + 1; paintBusy();
          if (rec.parts[i] && rec.parts[i].a === cuts[i][0] && rec.parts[i].b === cuts[i][1]) continue;   // 끊겼다 다시: 해 둔 부분은 건너뜀
          const [a, b] = cuts[i];
          const { r, o } = await call(`${BASE()}\n\n## 지금 할 일\n긴 문서를 ${cuts.length}부분으로 나눠 읽고 있어요. 이번에는 ${i + 1}번째 부분(${a + 1}–${b}쪽)만 받았어요. 나중에 모든 부분의 정리를 모아 전체를 분석하니, 이 부분의 내용을 빠짐없이 정리해 주세요.`,
            `${head}\n\n# ${i + 1}/${cuts.length}부분 · ${a + 1}–${b}쪽\n\n${docText(rec, a, b)}`, { schema: PSCHEMA, effort: 'medium', max: 16000, ms: 420000, name: 'pdf_part' });
          add(r, logC(r, 'pdf'));
          rec.parts[i] = { a, b, notes: String(o.notes || '').trim() };
          await idbPut(rec);
        }
        PF.busy.i = cuts.length + 1; paintBusy();
        input = `${head}\n\n문서가 길어 ${cuts.length}부분으로 나눠 읽고 부분마다 정리해 두었어요. 아래 정리들을 모아 문서 전체를 분석해 주세요.\n\n` + rec.parts.map((x, i) => `# ${i + 1}부분 정리 · ${x.a + 1}–${x.b}쪽\n${x.notes}`).join('\n\n');
      }
      const { r, o } = await call(`${BASE()}\n\n## 지금 할 일\n문서 전체를 읽고 정리해 주세요. 요약을 넘어서, 이 사람이 이 자료로 묵상할 수 있게 흐름 · 핵심 · 중심 본문 · 묵상 질문 · 적용을 뽑아요.`,
        input, { schema: ASCHEMA, effort: 'high', max: 24000, ms: 480000, name: 'pdf_analysis' });
      add(r, logC(r, 'pdf'));
      if (m.kind === 'text' && p.parts === 1 && c.provider === 'claude' && r.usage.in) try { localStorage.setItem('dbd-pdf-tpc', String(Math.round(r.usage.in / Math.max(1, m.chars) * 1000) / 1000)); } catch (e) { }
      const t = v => String(v || '').trim(), arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
      const ana = { at: Date.now(), provider: c.provider, model, usage: { in: inT, out: outT }, usd: Math.round(usd * 1e6) / 1e6, parts: p.parts,
        title: t(o.title), kind: t(o.kind), headline: t(o.headline), overview: t(o.overview),
        sections: arr(o.sections, 8).map(x => ({ h: t(x && x.h), body: t(x && x.body), pages: t(x && x.pages) })).filter(x => x.body),
        verses: arr(o.verses, 6).map(x => ({ ref: t(x && x.ref), note: t(x && x.note) })).filter(x => x.ref),
        quotes: arr(o.quotes, 5).map(x => ({ text: t(x && x.text), page: t(x && x.page) })).filter(x => x.text),
        points: C().strs(o.points).slice(0, 3), ask: C().strs(o.ask).slice(0, 3), apply: C().strs(o.apply).slice(0, 3), basis: t(o.basis) };
      if (!ana.headline) throw new C().AiErr('답이 비어 있어요. 다시 해 주세요.');
      const doc = Object.assign({}, aiDoc(id) || {}, { ana });
      S.aiSet(AK(id), doc);
      commit(s => { const x = (s.faith.pdfs || []).find(y => y.id === id); if (x) Object.assign(x, { anaAt: ana.at, head: ana.headline, sum: t(o.sum).slice(0, 600), title: ana.title || x.title }); }, { render: false });
      PF.busy = null; render(); repaintSheet(id, true);
    } catch (e) {
      PF.busy = null; PF.err[id] = e instanceof C().AiErr ? e.message : '분석하지 못했어요. 잠시 뒤 다시 해 주세요.';
      if (!(e instanceof C().AiErr)) console.warn('묵상 자료 분석', e);
      render(); repaintSheet(id); toast(PF.err[id] + (p.parts > 1 ? ' 다시 누르면 정리해 둔 부분부터 이어서 해요.' : ''), null, 7000);
    }
  }

  // 물어보기: 문서 전체(긴 문서는 부분 정리) + 지난 질문 몇 개. 문서 글은 캐시해서 연달아 물으면 싸게
  async function ask(id, q) {
    const m = meta(id); q = String(q || '').trim(); if (!m || !q || !gate()) return;
    const rec = await idbGet(id); if (!rec) return toast('이 PDF의 글은 올린 기기에 있어요. 여기서 물으려면 같은 파일을 다시 올려 주세요', null, 5000);
    const c = C().cfg(), p = plan(m), doc0 = aiDoc(id) || {};
    if (m.kind === 'scan' && c.provider !== 'claude') return toast('스캔본은 Claude로만 읽을 수 있어요', null, 4000);
    PF.busy = { id, step: 'q', at: Date.now(), q }; PF.err[id] = ''; paintBusy(); repaintSheet(id);
    try {
      const head = `문서: ${m.title || m.name} (${m.pages}쪽)`, cache = c.provider === 'claude' ? { cache_control: { type: 'ephemeral' } } : {};
      let docB;
      if (m.kind === 'scan') docB = Object.assign(await docBlock(rec), cache);
      else if (p.parts === 1) docB = Object.assign({ type: 'text', text: `${head}\n\n# 문서 전체\n\n${docText(rec)}` }, cache);
      else docB = { type: 'text', text: `${head}\n\n(문서가 길어 부분마다 정리한 글로 답해요)\n\n` + (rec.parts || []).map((x, i) => `# ${i + 1}부분 정리 · ${x.a + 1}–${x.b}쪽\n${x.notes}`).join('\n\n') };
      const prev = (doc0.qa || []).slice(-3).map(x => `- 물음: ${x.q}\n  답: ${String(x.a).slice(0, 600)}`).join('\n');
      const input = [docB, { type: 'text', text: `${prev ? '# 앞서 나눈 문답 (이어지는 질문일 수 있음)\n' + prev + '\n\n' : ''}# 질문\n${q}` }];
      const { r, o } = await call(QSYS(), input, { schema: QSCHEMA, effort: 'medium', max: 12000, ms: 300000, name: 'pdf_answer' });
      const usd = logC(r, 'pdf-q');
      const a = String(o.answer || '').trim(); if (!a) throw new C().AiErr('답이 비어 있어요. 다시 해 주세요.');
      const doc = Object.assign({}, aiDoc(id) || {});
      doc.qa = (doc.qa || []).concat([{ q, a, pages: String(o.pages || '').trim(), at: Date.now(), model: r.model, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6 }]).slice(-30);
      S.aiSet(AK(id), doc);
      commit(s => { const x = (s.faith.pdfs || []).find(y => y.id === id); if (x) x.qn = doc.qa.length; }, { render: false });
      PF.busy = null; const ta = document.getElementById('pf-q'); if (ta) ta.value = '';
      repaintSheet(id, false, true);
    } catch (e) {
      PF.busy = null; PF.err[id] = e instanceof C().AiErr ? e.message : '답을 받지 못했어요. 잠시 뒤 다시 해 주세요.';
      if (!(e instanceof C().AiErr)) console.warn('묵상 자료 질문', e);
      repaintSheet(id); toast(PF.err[id], null, 6000);
    }
    paintBusy();
  }

  /* ---------- 화면: 묵상 탭의 목록 (pages.js faithDevo 가 A.pdfBlock() 으로 부름) ---------- */
  const ICO = {
    up: '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 3.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5z"/><path d="M13.5 3.5v5h5M12 17.5v-6M9.5 14 12 11.5l2.5 2.5"/></svg>'
  };
  const sd = ts => { const d = new Date(ts); return `${d.getMonth() + 1}.${d.getDate()}`; };
  /* 올린 날 (v149): 목록은 '12.9 (수) 올림'(올해가 아니면 연도 붙임), 시트는 '2026.12.9 (수) 오후 3:12 올림'까지 */
  const upDay = (ts, full) => {
    const d = new Date(ts); if (!ts || isNaN(d)) return '';
    const y = full || d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '.' : '';
    const h = d.getHours(), t = full ? ` ${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}:${D.pad(d.getMinutes())}` : '';
    return `${y}${sd(ts)} (${D.WEEKDAYS[d.getDay()]})${t} 올림`;
  };
  const metaLine = (m, short) => [m.pages ? `${m.pages}쪽` : '', !short && m.kind === 'scan' ? '스캔본' : '', upDay(m.at, !short), m.qn ? `질문 ${m.qn}` : ''].filter(Boolean).join(' · ');
  function busyTxt(b) {
    if (!b) return '';
    if (b.step === 'read') return b.n ? `PDF 읽는 중 · ${b.i}/${b.n}쪽` : 'PDF 여는 중…';
    if (b.step === 'q') return '답을 찾는 중';
    return b.n > 1 ? (b.i > b.n ? `정리를 모아 분석하는 중 (${b.n}부분)` : `${b.i}/${b.n}부분 읽는 중`) : '분석하는 중';
  }
  /* 목록 (v129 다시 그림): 카드 한 장 안에 자료 줄(파일 타일 · 제목 · 쪽/날짜 · AI 핵심 한 줄 · 꺾쇠), 그 아래 점선 '올리기' 줄.
     비어 있으면 점선 카드 하나(아이콘 타일 · 제목 · 한 줄 설명). 대화 · 캡처 넣기의 점선 줄과 같은 결 */
  const SPK = '<svg class="pf-spk" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4z"/></svg>';
  const tile = () => '<span class="pf-file" aria-hidden="true"><i>PDF</i></span>';
  // 줄: 파일 타일 · 제목(누르면 원본 PDF) · 쪽/날짜 · ✦ AI 핵심 한 줄 · [분석보기]  (v129: 원본과 분석을 나눠 엶)
  function card(m) {
    const b = PF.busy && PF.busy.id === m.id ? PF.busy : null, id = esc(m.id);
    const sub = b ? `<span class="pf-st is-busy">${b.step === 'ana' ? `<span data-ai-since="${b.at}">분석하는 중</span>${b.n > 1 ? ' · ' + esc(busyTxt(b)) : ''}` : esc(busyTxt(b))}</span>`
      : PF.err[m.id] ? `<span class="pf-st is-err">분석하지 못했어요</span>`
      : m.head ? `<span class="pf-head">${SPK}<span>${esc(m.head)}</span></span>` : '';
    const tag = m.kind === 'scan' ? '<span class="badge pf-tag">스캔본</span>' : '';
    const go = m.head ? `${SPK}분석보기` : here[m.id] === false ? '분석 전' : `${SPK}분석하기`;
    return `<div class="pf-card"><button type="button" class="pf-file-b" data-act="pdf-view" data-id="${id}" aria-label="원본 PDF 보기">${tile()}</button><div class="pf-tx"><span class="pf-t"><button type="button" class="pf-tb" data-act="pdf-view" data-id="${id}">${esc(m.title || m.name)}</button>${tag}</span><span class="pf-meta num">${esc(metaLine(m, true))}</span>${sub}<span class="pf-acts"><button type="button" class="pf-ana${m.head ? '' : ' is-new'}" data-act="pdf-open" data-id="${id}">${go}</button></span></div></div>`;
  }
  A.pdfBlock = function () {
    const L = list(), rb = PF.busy && PF.busy.step === 'read' && !meta(PF.busy.id) ? PF.busy : null;
    if (L.some(m => !(m.id in here))) scanHere().then(() => { if (document.querySelector('.pf-sec')) paint(); });
    const reading = rb ? `<div class="pf-card is-reading">${tile()}<span class="pf-tx"><span class="pf-t"><b>${esc(rb.name)}</b></span><span class="pf-st is-busy" aria-live="polite">${esc(busyTxt(rb))}</span></span></div>` : '';
    const dis = PF.busy ? ' disabled' : '';
    if (!L.length && !rb) return `<section class="sec pf-sec"><header><h2>묵상 자료</h2></header>
      <button type="button" class="pf-drop" data-act="pdf-add"${dis}><span class="pf-drop-ic">${ICO.up}</span><span class="pf-drop-tx"><b>PDF 올리기</b><span>설교문 · 큐티 교재 · 신앙 서적을 AI가 읽고 핵심 · 본문 · 묵상 질문으로 정리해요</span></span></button></section>`;
    return `<section class="sec pf-sec"><header><h2>묵상 자료</h2>${L.length ? `<span class="meta num">${L.length}개</span>` : ''}</header>
      <div class="kcard pf-box">${reading}${L.map(card).join('')}</div>
      <button type="button" class="pf-add" data-act="pdf-add"${dis}>${ICON.plus}<span>PDF 올리기</span></button></section>`;
  };
  // 목록만 다시 그리기 (묵상 탭이 보일 때)
  function paint() { const el = document.querySelector('.pf-sec'); if (el) el.outerHTML = A.pdfBlock(); }
  function paintBusy() { paint(); const b = PF.busy; if (b && b.step === 'ana') repaintSheet(b.id); }

  /* ---------- 자세히 (시트) ---------- */
  const has = id => here[id] !== false;
  function anaBody(x) {
    const C0 = C(), secH = C0.secH, paras = C0.paras;
    const list0 = (en, ko, arr) => arr && arr.length ? `<section class="ai-sec">${secH(en, ko)}<ul class="ai-ul">${arr.map(y => `<li>${esc(y)}</li>`).join('')}</ul></section>` : '';
    return `<section class="ai-sec ai-today">${secH('KEY MESSAGE', '핵심 메시지')}<p class="ai-lead">${esc(x.headline)}</p>${x.overview ? `<div class="ai-p">${paras(x.overview)}</div>` : ''}</section>
      ${(x.sections || []).length ? `<section class="ai-sec">${secH('FLOW', '흐름 따라 읽기')}${x.sections.map(s0 => `<article class="ai-deep"><h6>${esc(s0.h)}${s0.pages ? `<span class="pf-pg num">${esc(s0.pages)}</span>` : ''}</h6><div class="ai-p">${paras(s0.body)}</div></article>`).join('')}</section>` : ''}
      ${(x.verses || []).length ? `<section class="ai-sec">${secH('SCRIPTURE', '중심 본문')}${x.verses.map(v => `<div class="ai-verse"><b>${esc(v.ref)}</b>${v.note ? `<p>${esc(v.note)}</p>` : ''}</div>`).join('')}</section>` : ''}
      ${(x.quotes || []).length ? `<section class="ai-sec">${secH('QUOTES', '마음에 새길 문장')}${x.quotes.map(q => `<blockquote class="ai-bq pf-q">${esc(q.text)}${q.page ? `<span class="pf-pg num">${esc(q.page)}</span>` : ''}</blockquote>`).join('')}</section>` : ''}
      ${list0('THINK', '살펴볼 점', x.points)}
      ${(x.ask || []).length ? `<section class="ai-sec ai-askq">${secH('MEDITATE', '묵상할 질문')}${x.ask.map(q => `<p class="ai-q">${esc(q)}</p>`).join('')}</section>` : ''}
      ${list0('APPLY', '삶에 적용할 것', x.apply)}
      ${x.basis ? `<p class="ai-basis">${esc(x.basis)}</p>` : ''}`;
  }
  function qaHtml(id) {
    const doc = aiDoc(id) || {}, qa = doc.qa || [], b = PF.busy && PF.busy.id === id && PF.busy.step === 'q' ? PF.busy : null;
    return `${qa.map(x => `<article class="pf-qa"><p class="pf-qq">${esc(x.q)}</p><div class="ai-p">${C().paras(x.a)}</div>${x.pages ? `<p class="pf-qp num">근거 · ${esc(x.pages)}</p>` : ''}</article>`).join('')}
      ${b ? `<article class="pf-qa is-busy"><p class="pf-qq">${esc(b.q)}</p><p class="pf-st is-busy">답을 찾는 중…</p></article>` : ''}`;
  }
  function mainHtml(id) {
    const m = meta(id), doc = aiDoc(id) || {}, x = doc.ana, b = PF.busy && PF.busy.id === id ? PF.busy : null, c = C().cfg();
    if (!m) return '';
    const err = PF.err[id] && !b ? `<p class="rp-ai-err" role="alert">${esc(PF.err[id])}</p>` : '';
    if (x) return `${err}${b && b.step === 'ana' ? `<p class="pf-st is-busy pf-rebusy"><span data-ai-since="${b.at}">분석하는 중</span>${b.n > 1 ? ' · ' + esc(busyTxt(b)) : ''} · 끝나면 새 정리로 바뀌어요</p>` : ''}<div class="ai-full">${anaBody(x)}<div class="ai-foot num"><p>${esc(C().PROV[x.provider] ? C().PROV[x.provider].co : '')} · ${esc(x.model || '')} · ${sd(x.at)} ${C().hm(x.at)}에 정리${x.parts > 1 ? ` · ${x.parts}부분으로 나눠 읽음` : ''}${x.usage && x.usage.in ? ` · <span class="nw">읽은 양 ${x.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${x.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${C().costLine(x)}</div></div>`;
    // 아직 분석 전
    if (!has(id)) return `<div class="kcard soft pf-note"><p>이 PDF의 글은 올린 기기에만 있어요. 여기서 분석하려면 같은 파일을 한 번 더 올려 주세요.</p><button type="button" class="btn btn--line btn--sm" data-act="pdf-add">PDF 올리기</button></div>`;
    if (!c.on || !C().getKey(c.provider)) return `<div class="kcard soft pf-note"><p>${!c.on ? '설정에서 AI 브리핑을 켜면' : `이 기기에 ${esc(C().PROV[c.provider].label)} 키를 넣으면`} 이 자료를 분석할 수 있어요.</p><button type="button" class="btn btn--line btn--sm" data-act="ai-prefs">${!c.on ? '설정에서 켜기' : '키 넣기'}</button></div>`;
    const p = plan(m), mon = C().spentMonth(), left = C().leftUsd(), over = p.hi != null && C().wonN(mon + p.hi) > C().CAP_WON, P = C().PROV[c.provider];
    const scanBad = m.kind === 'scan' && c.provider !== 'claude';
    return `${err}<dl class="ai-cost rp-est${over ? ' is-low' : ''}"><div><dt>예상 금액 <em>추정</em></dt><dd>${estTxt(p)}</dd></div><div><dt>이번 달 쓴 금액</dt><dd>${C().won(mon)} <span class="ai-usd">/ ₩${C().CAP_WON.toLocaleString('ko-KR')}</span></dd></div>${left != null ? `<div><dt>남은 잔액</dt><dd>${C().money(Math.max(0, left))}</dd></div>` : ''}</dl>
      ${over ? `<p class="rp-ai-err">이번 분석까지 하면 이번 달 상한(₩${C().CAP_WON.toLocaleString('ko-KR')})을 넘을 수 있어요.</p>` : ''}
      <p class="rp-est-note">${m.kind === 'scan' ? '글자를 읽을 수 없는 스캔본이라 PDF를 그대로 보내 AI가 페이지를 직접 읽어요. ' : p.parts > 1 ? `분량이 많아 ${p.parts}부분으로 나눠 읽고, 정리들을 모아 한 번 더 분석해요. 중간에 끊겨도 다시 누르면 이어서 해요. ` : '문서 전체를 한 번에 읽어요. '}PDF 내용이 ${esc(P.co)}(${esc(P.label)})로 전송돼요. ${p.parts > 1 ? '몇 분' : '보통 1–3분'} 걸리고, 그동안 앱을 켜 두세요.</p>
      <button type="button" class="jq-tabai-go rp-ai-go${b && b.step === 'ana' ? ' is-busy' : ''}" id="pf-go" data-act="pdf-run" data-id="${esc(id)}"${b || scanBad ? ' disabled' : ''}>${C().SPARK}<span${b && b.step === 'ana' ? ` data-ai-since="${b.at}"` : ''}>${b && b.step === 'ana' ? '분석하는 중 · 0:00' : scanBad ? '스캔본은 Claude로만 읽을 수 있어요' : '이 자료 분석하기'}</span>${b && b.step === 'ana' ? `<span class="jq-tabai-sub">${esc(busyTxt(b))} · 다른 탭은 봐도 돼요 · 앱을 나가면 끊겨요</span>` : ''}</button>`;
  }
  // 물어보기 금액: 처음엔 문서를 한 번 읽는 값(캐시에 쓰는 값 1.25배), 5분 안에 이어 물으면 그 10%쯤
  function qCost(m) {
    const p = plan(m), c = C().cfg(); if (p.hi == null) return '';
    const tin = p.parts > 1 ? p.parts * 6000 : p.tin, first = C().usdOf(p.model, { in: Math.round(tin * (c.provider === 'claude' ? 1.25 : 1)), out: 2500 });
    return `<p class="pf-qnote">물을 때마다 약 ${wonS(first)}${c.provider === 'claude' && p.parts === 1 ? ' · 5분 안에 이어 물으면 훨씬 싸요' : ''} <em>추정</em></p>`;
  }
  function askHtml(id) {
    const m = meta(id), doc = aiDoc(id) || {}; if (!m || !doc.ana) return '';
    const b = PF.busy, can = has(id);
    return `<section class="ai-sec pf-ask"><h5 class="ai-h"><span class="ai-en">ASK</span>이 자료에 물어보기</h5>
      <div id="pf-qa">${qaHtml(id)}</div>
      ${can ? `<div class="pf-qin"><textarea class="inp" id="pf-q" rows="2" placeholder="예: 3장에서 말하는 '은혜의 수단'을 쉽게 풀어 주세요"></textarea><button type="button" class="btn btn--primary btn--sm" id="pf-ask" data-act="pdf-ask" data-id="${esc(id)}"${b ? ' disabled' : ''}>물어보기</button></div>${qCost(m)}`
        : `<p class="pf-qnote">물어보기는 PDF를 올린 기기에서 할 수 있어요.</p>`}</section>`;
  }
  function pdfOpen(id) {
    const m = meta(id); if (!m) return;
    if (!(id in here)) { idbGet(id).then(r => { here[id] = !!r; pdfOpen(id); }); return; }
    const doc = aiDoc(id) || {};
    openSheet(`${sheetHead(m.title || m.name, metaLine(m))}
      <div class="pf-sheet" data-pdf="${esc(id)}"><button type="button" class="pf-orig" data-act="pdf-view-s" data-id="${esc(id)}">${tile()}<span><b>원본 PDF 보기</b><span>${has(id) ? (m.pages ? m.pages + '쪽 · ' : '') + '이 기기에 저장됨' : '올린 기기에서 볼 수 있어요'}</span></span>${ICON.right}</button><div id="pf-main">${mainHtml(id)}</div><div id="pf-askw">${askHtml(id)}</div></div>
      <div class="sh-foot">${doc.ana ? `<button type="button" class="btn btn--line ai-copy" data-act="pdf-copy" data-id="${esc(id)}" aria-label="정리 전체 복사" title="전체 복사">${C().COPY_ICO}</button>` : ''}<button type="button" class="btn btn--line" data-act="pdf-del" data-id="${esc(id)}">지우기</button>${doc.ana && has(id) ? `<button type="button" class="btn btn--line" data-act="pdf-rerun" data-id="${esc(id)}"${PF.busy ? ' disabled' : ''}>다시 분석</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }
  // 열려 있는 시트만 다시 그리기 (입력 중인 질문은 그대로)
  function repaintSheet(id, full, toQa) {
    const sh = document.querySelector(`.pf-sheet[data-pdf="${CSS.escape(id)}"]`); if (!sh) return;
    if (full) return pdfOpen(id);
    const mn = $('#pf-main', sh); if (mn) mn.innerHTML = mainHtml(id);
    const qa = $('#pf-qa', sh); if (qa) qa.innerHTML = qaHtml(id); else { const w = $('#pf-askw', sh); if (w) w.innerHTML = askHtml(id); }
    const bt = $('#pf-ask', sh); if (bt) bt.disabled = !!PF.busy;
    if (toQa) { const last = sh.querySelector('.pf-qa:last-child'); if (last) last.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  function pdfText(id) {
    const m = meta(id), doc = aiDoc(id) || {}, x = doc.ana; if (!x) return '';
    const ts = C().txtSec, li = a => (a || []).map(y => '- ' + y).join('\n');
    return [`묵상 자료 정리 · ${x.title || m.name}${x.kind ? ' · ' + x.kind : ''}`, ts('핵심 메시지', x.headline), ts('한눈에', x.overview),
      ...(x.sections || []).map(s0 => ts(s0.h + (s0.pages ? ` (${s0.pages})` : ''), s0.body)),
      ts('중심 본문', (x.verses || []).map(v => `- ${v.ref}${v.note ? ' · ' + v.note : ''}`).join('\n')),
      ts('마음에 새길 문장', (x.quotes || []).map(q => `- "${q.text}"${q.page ? ' (' + q.page + ')' : ''}`).join('\n')),
      ts('살펴볼 점', li(x.points)), ts('묵상할 질문', li(x.ask)), ts('삶에 적용할 것', li(x.apply)),
      ...(doc.qa || []).map(q => ts('물음 · ' + q.q, q.a))].filter(Boolean).join('\n\n');
  }
  function confirmRun(id) {
    const m = meta(id), doc = aiDoc(id); if (!m) return;
    if (doc && doc.ana) return confirmBox('다시 분석할까요?', `지금 정리는 새 정리로 바뀌어요 (질문과 답은 남아요). 다시 ${estTxt(plan(m))}쯤 들어요.`, '다시 분석', () => { analyze(id); setTimeout(() => pdfOpen(id), 0); });
    analyze(id);
  }

  /* ---------- 원본 보기 (v129): 앱 안 전체 화면에 쪽마다 그림으로 (pdf.js). 보이는 쪽 근처만 그려서 큰 PDF도 가볍게 ----------
     원본은 올린 기기에만 있어요. 없으면(다른 기기 · v129 전에 올린 글자 PDF) 같은 파일을 다시 올리면 볼 수 있다고 알려요 */
  let VW = null;
  function closeView() {
    if (!VW) return; const v = VW; VW = null;
    try { v.io.disconnect(); } catch (e) { } if (v.rz) window.removeEventListener('resize', v.rz); try { v.doc.destroy(); } catch (e) { }
    document.removeEventListener('keydown', v.key); v.el.classList.remove('on'); setTimeout(() => v.el.remove(), 220);
  }
  async function view(id) {
    const m = meta(id); if (!m || VW) return;
    const rec = await idbGet(id);
    if (!rec || !rec.file) return toast(rec ? '원본 보기가 생기기 전에 올린 PDF라 원본이 없어요. 같은 파일을 한 번 더 올리면 볼 수 있어요' : '원본 PDF는 올린 기기에만 있어요. 이 기기에서 보려면 같은 파일을 한 번 더 올려 주세요', null, 5000);
    const el = document.createElement('div'); el.className = 'pf-viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', m.title || m.name);
    el.innerHTML = `<header class="pf-vh"><button type="button" class="ibtn pf-vx" aria-label="닫기">${ICON.close}</button><div class="pf-vt"><b>${esc(m.title || m.name)}</b><span class="num" id="pf-vn">${[m.pages ? m.pages + '쪽' : '', upDay(m.at)].filter(Boolean).join(' · ')}</span></div>${aiDoc(id) && aiDoc(id).ana ? `<button type="button" class="pf-ana pf-vana" data-id="${esc(id)}">${SPK}분석보기</button>` : '<span class="pf-vsp"></span>'}</header><div class="pf-vb" id="pf-vb"><p class="pf-vload">PDF 여는 중…</p></div>`;
    document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
    const key = e => { if (e.key === 'Escape') closeView(); };
    VW = { el, doc: null, io: { disconnect() { } }, key };
    document.addEventListener('keydown', key);
    $('.pf-vx', el).addEventListener('click', closeView);
    const va = $('.pf-vana', el); if (va) va.addEventListener('click', () => { closeView(); setTimeout(() => pdfOpen(id), 230); });
    try {
      const lib = await pdfLib(), doc = await lib.getDocument(docOpt(new Uint8Array(await rec.file.arrayBuffer()))).promise;
      if (!VW || VW.el !== el) { doc.destroy(); return; }
      VW.doc = doc;
      const body = $('#pf-vb', el), n = doc.numPages, p1 = await doc.getPage(1), v1 = p1.getViewport({ scale: 1 });
      const vn = $('#pf-vn', el); if (vn) vn.textContent = [`${n}쪽`, upDay(m.at), '두 번 누르면 확대'].filter(Boolean).join(' · ');
      // 쪽 크기를 px 로 직접 정해요 (v130). aspect-ratio · height:100% 에 맡기면 아이폰 Safari 에서 쪽 높이가 틀려 아래가 잘렸음
      const sz = Array.from({ length: n }, () => [v1.width, v1.height]);
      let zoom = 1, fitW = 0;
      body.innerHTML = Array.from({ length: n }, (_, i) => `<div class="pf-page" data-n="${i + 1}"><span class="pf-pn num">${i + 1}</span></div>`).join('');
      const boxes = [...body.querySelectorAll('.pf-page')];
      const widthOf = () => { const cs = getComputedStyle(body), inner = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return Math.max(200, Math.min(820, inner)); };
      const place = (k) => {
        const box = boxes[k - 1], [pw, ph] = sz[k - 1], w = Math.round(fitW * zoom), h = Math.round(w * ph / pw);
        box.style.width = w + 'px'; box.style.height = h + 'px';
        const cv = box.querySelector('canvas'); if (cv) { cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
      };
      const layout = () => { fitW = widthOf(); body.classList.toggle('is-zoom', zoom > 1); for (let k = 1; k <= n; k++) place(k); };
      layout();
      const done = new Set(), drop = box => { const c = box.querySelector('canvas'); if (c) { c.width = 0; c.height = 0; c.remove(); } box.classList.remove('is-on'); done.delete(+box.dataset.n); };
      const draw = async box => {
        const k = +box.dataset.n; if (done.has(k) || !VW || VW.doc !== doc) return; done.add(k);
        try {
          const pg = await doc.getPage(k), v = pg.getViewport({ scale: 1 });
          if (Math.abs(sz[k - 1][0] - v.width) > .5 || Math.abs(sz[k - 1][1] - v.height) > .5) { sz[k - 1] = [v.width, v.height]; place(k); }
          const w = Math.round(fitW * zoom), h = Math.round(w * v.height / v.width);
          // 캔버스 한 장 픽셀 수 상한(아이폰 캔버스 메모리 한도) — 넘으면 해상도를 낮춰요
          let dpr = Math.min(window.devicePixelRatio || 1, 2.5); const cap = 6e6; if (w * h * dpr * dpr > cap) dpr = Math.max(1, Math.sqrt(cap / (w * h)));
          const vp = pg.getViewport({ scale: w / v.width * dpr }), cv = document.createElement('canvas');
          cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = w + 'px'; cv.style.height = h + 'px';
          await pg.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          pg.cleanup();
          if (!done.has(k) || !VW || VW.doc !== doc) { cv.width = 0; cv.height = 0; return; }
          const old = box.querySelector('canvas'); if (old) { old.width = 0; old.remove(); }
          box.prepend(cv); box.classList.add('is-on');
        } catch (e) { done.delete(k); if (VW && VW.doc === doc) console.warn('PDF 쪽 그리기', k, e); }
      };
      // 화면 근처 쪽만 그리고, 멀어진 쪽의 캔버스는 지워 메모리를 아껴요
      const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) draw(x.target); else drop(x.target); }), { root: body, rootMargin: '1200px 600px' });
      VW.io = io; boxes.forEach(b0 => io.observe(b0));
      const redraw = () => { boxes.forEach(drop); boxes.forEach(b0 => { io.unobserve(b0); io.observe(b0); }); };
      // 나머지 쪽 크기를 미리 읽어 자리를 맞춰요 (가로 · 세로가 섞인 PDF)
      (async () => { for (let k = 2; k <= n; k++) { if (!VW || VW.doc !== doc) return; try { const pg = await doc.getPage(k), v = pg.getViewport({ scale: 1 }); if (Math.abs(sz[k - 1][0] - v.width) > .5 || Math.abs(sz[k - 1][1] - v.height) > .5) { sz[k - 1] = [v.width, v.height]; place(k); } } catch (e) { } } })();
      let rzT = 0; const onRz = () => { clearTimeout(rzT); rzT = setTimeout(() => { if (!VW || VW.doc !== doc) return; const w0 = fitW; layout(); if (Math.abs(w0 - fitW) > 1) redraw(); }, 200); };
      window.addEventListener('resize', onRz); VW.rz = onRz;
      // 확대: 쪽을 두 번 누르면 두 배로 (가로로 밀어 봄) · 다시 두 번 누르면 원래대로. 확대한 크기로 다시 그려 글자가 또렷하게
      let lastTap = 0;
      body.addEventListener('click', e => {
        const pgEl = e.target.closest('.pf-page'); if (!pgEl) return;
        const now = Date.now(); if (now - lastTap > 350) { lastTap = now; return; } lastTap = 0;
        const r = body.getBoundingClientRect(), fy = (body.scrollTop + e.clientY - r.top) / body.scrollHeight, fx = (body.scrollLeft + e.clientX - r.left) / body.scrollWidth;
        zoom = zoom > 1 ? 1 : 2; layout();
        body.scrollTop = fy * body.scrollHeight - (e.clientY - r.top); body.scrollLeft = zoom > 1 ? Math.max(0, fx * body.scrollWidth - (e.clientX - r.left)) : 0;
        redraw();
        const vn2 = $('#pf-vn', el); if (vn2) vn2.textContent = zoom > 1 ? `${n}쪽 · 2배 · 두 번 누르면 원래대로` : `${n}쪽 · 두 번 누르면 확대`;
      });
    } catch (e) {
      console.warn('원본 PDF 열기', e);
      const body = $('#pf-vb', el); if (body) body.innerHTML = '<p class="pf-vload">이 기기에서 PDF를 열지 못했어요.</p>';
    }
  }

  Object.assign(acts, {
    'pdf-view': el => view(el.dataset.id),
    'pdf-view-s': el => { const id = el.dataset.id; closeSheet(); setTimeout(() => view(id), 230); },
    'pdf-add': () => pick(),
    'pdf-open': el => pdfOpen(el.dataset.id),
    'pdf-run': el => confirmRun(el.dataset.id),
    'pdf-rerun': el => confirmRun(el.dataset.id),
    'pdf-ask': el => { const ta = document.getElementById('pf-q'); if (!ta || !ta.value.trim()) { if (ta) ta.focus(); return toast('물어볼 것을 적어 주세요'); } ask(el.dataset.id, ta.value); },
    'pdf-copy': async el => { const t = pdfText(el.dataset.id); if (t) toast(await C().copyText(t) ? '정리 전체를 복사했어요' : '복사하지 못했어요'); },
    'pdf-del': el => {
      const id = el.dataset.id, m = meta(id); if (!m) return;
      if (PF.busy && PF.busy.id === id) return toast('하던 일이 끝나면 지울 수 있어요');
      confirmBox('이 자료를 지울까요?', `「${m.title || m.name}」의 정리와 질문 · 답을 모든 기기에서 지우고, 이 기기에 둔 PDF 글도 지워요. 원래 PDF 파일은 그대로예요.`, '지우기', () => {
        closeSheet(); idbDel(id); delete here[id]; S.aiSet(AK(id), null);
        commit(s => { s.faith.pdfs = (s.faith.pdfs || []).filter(x => x.id !== id); });
        toast('자료를 지웠어요');
      }, true);
    }
  });
})();
