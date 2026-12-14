/* DAY BY DAY · 인사이트 탭 (#insight, v134 · v135) — 시장 변화 · 사업 기회 · 투자 판단의 배경지식을 쌓는 기사 모음
   · 기사는 서버(GitHub Actions · server/news.mjs)가 하루 2번(오전 7시 · 오후 6시) 언론사 RSS 와 Google 뉴스 검색 RSS 에서
     제목 · 짧은 요약 · 대표 이미지 주소 · 링크만 받아 와요. 원문은 복제하지 않고, 누르면 그 언론사 페이지로 열어요.
   · v135: 분야 5개(스타트업 · 투자 40 · AI · 기술 · 비즈니스 25 · 경제 · 산업 20 · 브랜딩 · 마케팅 10 · 사회 · 주요 이슈 5)를 '우선순위'로,
     선별 · 감점 기준, 꼭 읽을 기사 TOP 5 의 핵심 내용 · 중요성 · 인사이트 · 관찰 포인트(제목 · 요약만 보므로 사실과 해석을 나눔),
     오전(밤사이 변화 · 오늘 흐름) / 저녁(오전 이후 새 사건 · 후속 전개) 차별화, 이미 보여 준 기사는 다시 넣지 않음.
     API 키가 없거나 이번 달 상한에 닿으면 규칙(키워드 · 최신순)으로만 골라요.
   · 결과는 users/<uid>/docs/ai-news 한 문서 (Store.ai 로 받음 · 화면은 읽기만). 설정(키워드 · AI 고르기)은 state.settings.news 로 동기화.
   · 위쪽(엔진)은 서버도 같이 써요(vm 으로 불러옴). 아래쪽(화면)은 앱에서만. */
(function (G) {
  const DOC = 'ai-news';
  // [id, 이름, 우선순위 %, 목록에 보일 최대 개수, 규칙으로 고를 때 개수, 후보 최대]
  const CATS = [
    ['startup', '스타트업 · 투자', 40, 6, 4, 50],
    ['ai', 'AI · 기술 · 비즈니스', 25, 4, 3, 40],
    ['economy', '경제 · 산업', 20, 4, 2, 30],
    ['brand', '브랜딩 · 마케팅', 10, 3, 1, 25],
    ['hot', '사회 · 주요 이슈', 5, 2, 1, 15]
  ];
  const CAT_L = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
  const MUST = 5, TOTAL = 12;
  const DEF_MODEL = 'claude-sonnet-5-5';
  // 이 사람 소개 (기사 고르기 · 기사 AI 인사이트가 같이 씀). 설정에서 고칠 수 있게 settings.news.profile 로
  const DEF_PROFILE = '스타트업 투자유치 컨설팅, 기업 성장전략, 브랜딩, 마케팅, AI 기반 신규 사업 설계를 하는 사람. 뉴스를 많이 읽기보다 시장 변화와 그 이면의 구조를 이해하고, 사업 기회를 발견하고, 투자 판단의 배경지식을 쌓는 것이 목적.';
  // 기본 관심 키워드 (Google 뉴스 검색으로 바뀌어요). 인사이트 탭 › 설정에서 고쳐요
  const DEF_KW = [
    { q: '스타트업 투자 유치', c: 'startup' }, { q: 'VC 펀드 결성', c: 'startup' }, { q: 'TIPS 선정', c: 'startup' }, { q: '스타트업 IPO', c: 'startup' }, { q: '스타트업 인수합병', c: 'startup' }, { q: '창업 지원 정책', c: 'startup' },
    { q: 'AI 에이전트', c: 'ai' }, { q: 'AI 수익화', c: 'ai' }, { q: 'SaaS 비즈니스 모델', c: 'ai' }, { q: '생성형 AI 도입 기업', c: 'ai' },
    { q: '기준금리', c: 'economy' }, { q: '환율 기업 실적', c: 'economy' }, { q: '소비심리', c: 'economy' }, { q: '정부 경제정책', c: 'economy' },
    { q: 'GEO 생성형 검색 최적화', c: 'brand' }, { q: '퍼포먼스 마케팅', c: 'brand' }, { q: 'CRM 마케팅', c: 'brand' }, { q: '브랜드 성장 전략', c: 'brand' }
  ];
  const GN = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:1d')}&hl=ko&gl=KR&ceid=KR:ko`;
  const GN_EN = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:1d')}&hl=en-US&gl=US&ceid=US:en`;
  // 언론사 · 매체 RSS (공식 피드만). 하나가 안 되면 그 피드만 건너뛰어요
  const FEEDS = [
    { n: '플래텀', c: 'startup', u: 'https://platum.kr/feed' },
    { n: '벤처스퀘어', c: 'startup', u: 'https://www.venturesquare.net/feed' },
    { n: '스타트업레시피', c: 'startup', u: 'https://startuprecipe.co.kr/feed' },
    { n: 'TechCrunch', c: 'startup', u: 'https://techcrunch.com/category/venture/feed/' },
    { n: 'Crunchbase News', c: 'startup', u: 'https://news.crunchbase.com/feed/' },
    { n: 'Google News · Startup funding', c: 'startup', u: GN_EN('startup raises funding round') },
    { n: 'AI타임스', c: 'ai', u: 'https://www.aitimes.com/rss/allArticle.xml' },
    { n: '전자신문', c: 'ai', u: 'https://rss.etnews.com/Section901.xml' },
    { n: 'TechCrunch AI', c: 'ai', u: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
    { n: 'Google News · AI business', c: 'ai', u: GN_EN('AI agents business model') },
    { n: '연합뉴스 경제', c: 'economy', u: 'https://www.yna.co.kr/rss/economy.xml' },
    { n: '연합뉴스 산업', c: 'economy', u: 'https://www.yna.co.kr/rss/industry.xml' },
    { n: '한국경제', c: 'economy', u: 'https://www.hankyung.com/feed/economy' },
    { n: '매일경제', c: 'economy', u: 'https://www.mk.co.kr/rss/30100041/' },
    { n: 'Google 뉴스 경제', c: 'economy', u: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko' },
    { n: '매드타임스', c: 'brand', u: 'https://www.madtimes.org/rss/allArticle.xml' },
    { n: '브랜드브리프', c: 'brand', u: 'https://www.brandbrief.co.kr/rss/allArticle.xml' },
    { n: 'Google 뉴스 주요', c: 'hot', u: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko' },
    { n: '연합뉴스 최신', c: 'hot', u: 'https://www.yna.co.kr/rss/news.xml' },
    { n: 'Google News · World', c: 'hot', u: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=ko&gl=KR&ceid=KR:ko' }
  ];

  const opts = s => {
    const n = (s && s.settings && s.settings.news) || {};
    // v134 에 저장한 키워드(투자 · 경제 · 핫이슈 3분야)는 새 분야 이름으로 그대로 읽혀요
    return { kw: Array.isArray(n.kw) ? n.kw.filter(x => x && String(x.q || '').trim() && CAT_L[x.c]) : DEF_KW.slice(), ai: n.ai !== false, model: String(n.model || '').trim() || DEF_MODEL, profile: String(n.profile || '').trim() || DEF_PROFILE };
  };
  const feedsOf = o => FEEDS.concat(o.kw.map(k => ({ n: 'Google 뉴스 · ' + k.q, c: k.c, u: GN(k.q), kw: k.q })));

  /* ---------- RSS 읽기 (정규식 · 의존성 없음) ---------- */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
  const unent = t => String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));
  const strip = t => unent(unent(t).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const tag = (x, n) => { const m = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i').exec(x); return m ? m[1] : ''; };
  const cut = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
  function parse(xml, feed) {
    const out = [], isAtom = !/<item[\s>]/i.test(xml);
    const re = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
    for (const m of String(xml || '').match(re) || []) {
      let t = strip(tag(m, 'title')), link = unent(tag(m, 'link')).trim();
      if (!link) { const a = /<link[^>]*href="([^"]+)"/i.exec(m); link = a ? unent(a[1]) : ''; }
      if (!t || !/^https?:\/\//.test(link)) continue;
      let src = strip(tag(m, 'source')) || '';
      const gn = /news\.google\.com/.test(feed.u);
      if (gn && src && t.endsWith(' - ' + src)) t = t.slice(0, -(src.length + 3)).trim();
      else if (gn) { const k = t.lastIndexOf(' - '); if (k > 8) { src = src || t.slice(k + 3); t = t.slice(0, k).trim(); } }
      const d = Date.parse(strip(tag(m, 'pubDate') || tag(m, 'published') || tag(m, 'updated') || tag(m, 'dc:date'))) || 0;
      const x = gn ? '' : cut(strip(tag(m, 'description') || tag(m, 'summary')).replace(t, '').replace(/The post .* appeared first on .*$/, '').trim(), 110);   // 요약은 피드가 준 한두 줄만
      // Google 뉴스: <source url="…"> 로 실제 언론사 도메인을 알아 둬요 (막히는 매체 거르기용, v138)
      const h = gn ? hostOf(unent((/<source[^>]*url="([^"]+)"/i.exec(m) || [])[1] || '')) : '';
      out.push(Object.assign({ t: cut(t, 140), s: src || feed.n.replace(/ (경제|산업|최신|주요)$/, ''), u: link, d, x, c: feed.c, kw: feed.kw || '', i: gn ? '' : imgOf(m) }, h ? { h } : {}));
    }
    return out;
  }
  // 피드에 실린 대표 이미지 (media:content · media:thumbnail · enclosure · 본문 첫 <img>). 주소만 저장하고 이미지는 언론사 서버에서 그대로 보여 줘요
  const okImg = u => /^https:\/\/[^\s"'<>]+$/i.test(u) && !/\.(svg|gif)(\?|$)/i.test(u) && !/(^|[\/_.-])(logo|icon|favicon|pixel|blank|spacer|1x1)([\/_.-]|$)/i.test(u) ? u : '';
  function imgOf(m) {
    const at = re => { const a = re.exec(m); return a ? okImg(unent(a[1]).trim()) : ''; };
    return at(/<media:content[^>]*url="([^"]+)"[^>]*(?:medium="image"|type="image)/i) || at(/<media:thumbnail[^>]*url="([^"]+)"/i) || at(/<media:content[^>]*url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i)
      || at(/<enclosure[^>]*url="([^"]+)"[^>]*type="image/i) || at(/<enclosure[^>]*type="image[^"]*"[^>]*url="([^"]+)"/i)
      || okImg((/<img[^>]+src=["']([^"']+)["']/i.exec(unent(tag(m, 'content:encoded') + tag(m, 'description'))) || [])[1] || '');
  }
  const norm = t => String(t || '').replace(/\[[^\]]*\]|\([^)]*\)|[^\p{L}\p{N}]/gu, '').toLowerCase().slice(0, 40);
  // 같은 기사(제목이 거의 같음)는 하나만. 카테고리는 먼저 온 쪽(스타트업 > 경제 > 핫이슈 순으로 넣음)
  function dedupe(items) {
    const seen = new Set(), out = [];
    for (const it of items) { const k = norm(it.t); if (!k || seen.has(k) || seen.has(it.u)) continue; seen.add(k); seen.add(it.u); out.push(it); }
    return out;
  }
  /* ---------- 막힌 기사 거르기 (v137) ----------
     열면 '차단됨' · 로봇 확인 · 유료 구독 벽이 뜨는 매체는 아예 후보에서 빼요.
     1) 늘 막히는 매체 목록  2) 수집할 때 서버가 기사 페이지를 열어 보고 막힌 곳을 기억(blk) → 30일 안에 2번 막히면 자동 제외 */
  const WALL_H = ['bizjournals.com', 'wsj.com', 'ft.com', 'bloomberg.com', 'nytimes.com', 'economist.com', 'theinformation.com', 'barrons.com', 'washingtonpost.com', 'businessinsider.com', 'reuters.com', 'seekingalpha.com', 'fortune.com', 'thetimes.co.uk', 'telegraph.co.uk', 'nikkei.com', 'asia.nikkei.com', 'hbr.org', 'newyorker.com', 'theatlantic.com', 'investing.com', 'pitchbook.com', 'statista.com'];
  const WALL_S = /^(the )?(business journals?|.*business journal|wall street journal|wsj|financial times|ft\.com|bloomberg.*|new york times|the economist|the information|barron'?s|washington post|business insider|reuters|seeking alpha|fortune|nikkei.*|harvard business review|the atlantic|the new yorker|investing\.com|pitchbook|statista)$/i;
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const hostIn = (h, list) => !!h && list.some(d => h === d || h.endsWith('.' + d));
  // 최근 30일 안에 2번 이상 막힌 곳
  const learned = (blk, now) => { const f = o => Object.keys(o || {}).filter(k => o[k].n >= 2 && now - o[k].at < 30 * 864e5); return { h: f(blk && blk.h), s: new Set(f(blk && blk.s)) }; };
  function walled(x, L) {
    const h = /news\.google\.com/.test(x.u) ? (x.h || '') : hostOf(x.u), s = String(x.s || '').trim();
    return hostIn(h, WALL_H) || WALL_S.test(s) || !!(L && (hostIn(h, L.h) || L.s.has(s)));
  }
  /* 제목-링크 검증 (v146): 기사 페이지의 제목(og:title · <title>)이 목록의 제목과 같은 기사인지.
     글자 두 개씩 묶어 겹치는 비율(0~1)로 비교 · 페이지 제목에 붙는 '- 매체명'은 겹침 비율에 거의 영향 없음 */
  const big = t => { const s = String(t || '').toLowerCase().replace(/&[a-z#0-9]+;/g, '').replace(/[^0-9a-z가-힣]/g, ''); const o = new Map(); for (let i = 0; i < s.length - 1; i++) { const b = s.slice(i, i + 2); o.set(b, (o.get(b) || 0) + 1); } return o; };
  function titleSim(a, b) {
    const A = big(a), B = big(b); let n = 0, ta = 0, tb = 0;
    A.forEach(v => { ta += v; }); B.forEach(v => { tb += v; });
    if (ta < 8 || tb < 8) return 1;   // 너무 짧으면(매체 이름만 있는 제목 등) 비교할 수 없어 통과
    A.forEach((v, k) => { n += Math.min(v, B.get(k) || 0); });
    return n / Math.min(ta, tb);   // 짧은 쪽 기준: 목록 제목이 페이지 제목 안에 거의 다 있으면 1
  }
  function pageTitle(html) {
    const m = /<meta[^>]+property=["']og:title["'][^>]*content=["']([^"']+)["']/i.exec(html) || /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:title["']/i.exec(html) || /<title[^>]*>([^<]+)/i.exec(html);
    return m ? unent(m[1]).trim() : '';
  }
  // 받은 페이지가 막힌 페이지인지: 상태 코드 또는 <title>
  function isWall(status, html) {
    if ([401, 402, 403, 429, 451].includes(status)) return true;
    const t = (/<title[^>]*>([^<]{0,200})/i.exec(html || '') || [])[1] || '';
    return /(you have been blocked|access denied|attention required|just a moment|are you a robot|captcha|forbidden|subscribe to (read|continue)|구독자 전용|접근이 차단|차단되었습니다)/i.test(t);
  }
  // 막힌 기사 빼기 · 꼭 읽을 기사는 같은 분야 다음 기사로 채움 · 막힌 곳 기억
  function prune(out, now, prevBlk) {
    const bad = x => x.blk, blk = JSON.parse(JSON.stringify(prevBlk || { h: {}, s: {} }));
    const mark = x => { const h = /news\.google\.com/.test(x.u) ? (x.h || '') : hostOf(x.u); [['h', h], ['s', String(x.s || '').trim()]].forEach(([k, v]) => { if (!v || v === 'news.google.com') return; const o = blk[k] = blk[k] || {}, c = o[v] || { n: 0 }; o[v] = { n: (now - (c.at || 0) < 30 * 864e5 ? c.n : 0) + 1, at: now }; }); };
    let n = 0;
    const drop = a => a.filter(x => { if (!bad(x)) return true; mark(x); n++; return false; });
    const want = out.must.length; out.must = drop(out.must);
    CATS.forEach(([c]) => { out.g[c] = drop(out.g[c] || []); out.more[c] = drop(out.more[c] || []); });
    // 꼭 읽을 기사가 줄었으면 같은 분야(없으면 아무 분야) 목록 맨 위에서 올려요
    while (out.must.length < want) {
      const c = CATS.map(([c]) => c).find(c => out.g[c].length > 1);   // 분야 목록이 비지 않게 2개 이상인 분야에서만
      if (!c) break; out.must.push(Object.assign(out.g[c].shift(), { c }));
    }
    ['h', 's'].forEach(k => { const o = blk[k] || {}; Object.keys(o).forEach(v => { if (now - o[v].at > 60 * 864e5) delete o[v]; }); });
    out.blk = blk;
    [].concat(out.must, ...CATS.map(([c]) => out.g[c]), ...CATS.map(([c]) => out.more[c])).forEach(x => { delete x.blk; });
    return n;
  }

  // 보낼 후보: 직전 브리핑 이후(없으면 36시간) · 이미 보여 준 기사는 빼고 · 분야별 최신 N개 · 짧은 id
  function pool(items, now, prev) {
    const since = prev && prev.at && now - prev.at < 20 * 36e5 ? prev.at - 2 * 36e5 : now - 36 * 36e5;
    const seen = new Set((prev && prev.seen) || []), L = learned(prev && prev.blk, now);
    items = items.filter(x => !walled(x, L));   // 막히는 매체는 처음부터 빼요
    const by = Object.fromEntries(CATS.map(c => [c[0], []])), lim = Object.fromEntries(CATS.map(c => [c[0], c[5]]));
    const fresh = items.filter(x => (!x.d || x.d >= since) && !seen.has(norm(x.t)) && !seen.has(x.u)).sort((a, b) => (b.d || 0) - (a.d || 0));
    fresh.forEach(x => { const a = by[x.c]; if (a && a.length < lim[x.c]) a.push(x); });
    let n = 0; const all = [];
    CATS.forEach(([c]) => by[c].forEach(x => { x.id = 'n' + (++n); all.push(x); }));
    return all;
  }

  /* ---------- AI 고르기 ---------- */
  const SYS = (o, ed) => [
    '너는 한 사람을 위한 시장 브리핑 편집자다. 받은 기사 목록(제목 · 매체 · 분야 후보 · 짧은 요약)만 보고 고른다. 기사 본문은 보지 못했다.',
    `\n# 이 사람\n${o.profile}`,
    '\n# 분야와 우선순위 (절대 할당량이 아니라 우선순위. 큰 사건이 있으면 유연하게 조정)',
    ...CATS.map(([id, l, w]) => `- ${id} (${l}) ${w}%`),
    '- startup: 국내외 투자유치, VC 투자 동향 · 투자 논리, 펀드 결성, M&A, IPO, TIPS · LIPS, 정부 창업정책, 자금조달 환경',
    '- ai: AI 에이전트, 새 BM, SaaS, AI 수익화, 개발 생산성, 기존 산업의 구조적 변화, AI 도입으로 달라지는 경쟁',
    '- economy: 금리, 환율, 유동성, 소비심리, 산업별 성장성, 기업 실적, 정부 경제정책',
    '- brand: GEO · SEO, CRM, 퍼포먼스 마케팅, 고객 획득 비용, 소비자 행동 변화, 브랜드 성장 사례',
    '- hot: 국내외 주요 사건, 사회구조 · 정책 변화',
    '\n# 먼저 고를 기사',
    '- 자본이 이동하는 방향이 보이는 기사 / 새 비즈니스 모델 · 시장 기회 / 기존 사업 경쟁력에 영향을 주는 기술 변화',
    '- 매출 · 성장률 · 투자금액 같은 숫자가 있는 기사 / 기업의 성장 · 실패 요인 / 국내 스타트업 · 중소기업에 직접 영향을 주는 정책 · 제도',
    '- 해외에서 먼저 나타나는 산업 · 소비 트렌드 (영문 기사도 좋다)',
    '- 낮출 것: 단순 홍보성 보도자료, 행사 개최, 인사발령, 반복 보도, 근거 없는 전망, 연예 · 스포츠 · 단순 사건사고',
    ed === 'am' ? '\n# 이번은 오전 7시 브리핑: 밤사이 국내외에서 생긴 주요 변화와 오늘 주목할 흐름 중심.' : '\n# 이번은 오후 6시 브리핑: 오전 브리핑 이후 새로 생긴 사건과 기존 이슈의 추가 전개 중심.',
    '- 아래 "직전 브리핑에 나온 기사"와 같은 사건은 다시 넣지 않는다. 의미 있는 새 전개(숫자 · 결정 · 반응)가 있을 때만 후속으로 넣고, follow 에 무엇이 새로운지 적는다.',
    '\n# 쓰는 법',
    `- must: 꼭 읽을 TOP ${MUST}. 중요한 순서로. 각 항목:`,
    '  · fact: 확인된 사실 — 제목 · 요약에 있는 것만 한 문장. 숫자도 거기 있는 것만.',
    '  · why: 중요성 — 왜 주목할 필요가 있는가 (한 문장)',
    '  · insight: 인사이트 — 어떤 시장 변화와 연결되는가 (해석임. "~로 보인다 · ~일 수 있다"처럼 단정하지 않음, 한두 문장)',
    '  · watch: 관찰 포인트 — 앞으로 무엇을 확인하면 좋은가 (한 문장)',
    '  · follow: 직전 브리핑 이슈의 후속이면 무엇이 새로운지, 아니면 빈 글',
    '  · 본문을 읽은 것처럼 쓰지 않는다. 기사에 없는 숫자 · 사실을 지어내지 않는다. 존댓말(~해요)로 짧게.',
    '  · 보고서 말투(~를 시사합니다 · ~가 주목됩니다 · ~의 가속화 같은 명사 늘어놓기) 대신 옆 사람에게 설명하듯 쉬운 말로. 한 문장에 한 가지만.',
    `- lists: must 와 겹치지 않게 분야별로 더 볼 만한 기사. 합쳐서 ${TOTAL}개 안팎, 분야별 최대 ${CATS.map(c => c[0] + ' ' + c[3]).join(' · ')}. 분야 후보가 틀렸으면 맞는 분야에 넣는다.`,
    '- 같은 사건을 다룬 기사는 하나만(더 정량적이고 원출처에 가까운 쪽).',
    '- line: 이번 브리핑의 흐름 한 문장(70자 안팎).',
    '- ko: must · lists 에 넣은 기사 중 제목이 영어(한국어가 아닌)인 것만, 짧은 한국어 제목으로 옮긴다(40자 안팎, 회사 · 제품 이름은 원어 그대로 둬도 됨). 한국어 제목 기사는 넣지 않는다.',
    '- 모자라면 있는 만큼만. id 는 받은 목록의 id 그대로.'
  ].join('\n');
  const ID = { type: 'string' }, STR = { type: 'string' };
  const SCHEMA = {
    type: 'object', additionalProperties: false, required: ['line', 'must', 'lists', 'ko'],
    properties: {
      line: STR,
      must: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'fact', 'why', 'insight', 'watch', 'follow'], properties: { id: ID, fact: STR, why: STR, insight: STR, watch: STR, follow: STR } } },
      lists: { type: 'object', additionalProperties: false, required: CATS.map(c => c[0]), properties: Object.fromEntries(CATS.map(c => [c[0], { type: 'array', items: ID }])) },   // v142: 분야별 브리핑은 비용 때문에 뺌(꼭 읽을 기사만)
      ko: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 't'], properties: { id: ID, t: STR } } }   // 영문 제목 → 짧은 한국어 제목 (v137)
    }
  };
  function buildInput(items, o, prev) {
    const kw = o.kw.map(k => `${k.q}(${k.c})`).join(', ');
    const shown = prev && prev.must ? [].concat(prev.must, ...CATS.map(([c]) => (prev.g && prev.g[c]) || [])).map(x => '- ' + x.t) : [];
    return `# 관심 키워드\n${kw || '없음'}\n\n# 직전 브리핑에 나온 기사 (같은 사건 반복 금지)\n${shown.join('\n') || '없음'}\n\n# 기사 목록 (id | 분야 후보 | 매체 | 제목 | 요약)\n` +
      items.map(x => [x.id, x.c, x.s, x.t, cut(x.x, 70)].filter(Boolean).join(' | ')).join('\n');
  }
  const slim0 = x => Object.assign({ t: x.t, s: x.s, u: x.u, d: x.d, x: x.x, c: x.c }, x.i ? { i: x.i } : {}, x.h ? { h: x.h } : {});
  // AI 답(또는 null) + 후보 → 저장할 결과
  function assemble(items, ai) {
    const byId = Object.fromEntries(items.map(x => [x.id, x])), used = new Set();
    const take = id => { const x = byId[id]; if (!x || used.has(id)) return null; used.add(id); return x; };
    const must = [], g = Object.fromEntries(CATS.map(c => [c[0], []])), T = (v, n) => cut(String(v || ''), n);
    // 영문 기사: 제목은 한국어로, 원제는 o 에 (다음 브리핑 중복 거르기는 원제로)
    const ko = Object.fromEntries(((ai && ai.ko) || []).filter(k => k && k.t && /[가-힣]/.test(k.t)).map(k => [k.id, T(k.t, 60)]));
    const slim = x => { const y = slim0(x); if (ko[x.id] && !/[가-힣]/.test(x.t)) { y.o = x.t; y.t = ko[x.id]; } return y; };
    if (ai) {
      (ai.must || []).forEach(m => { const x = take(m && m.id); if (x && must.length < MUST) must.push(Object.assign(slim(x), { fact: T(m.fact, 120), why: T(m.why, 120), insight: T(m.insight, 200), watch: T(m.watch, 120), follow: T(m.follow, 100) })); });
      const L = ai.lists || {};
      CATS.forEach(([c, , , max]) => (L[c] || []).forEach(e => { if (g[c].length >= max) return; const o = typeof e === 'string' ? { id: e } : (e || {}), x = take(o.id); if (x) g[c].push(Object.assign(slim(x), { c }, o.fact ? { fact: T(o.fact, 90), why: T(o.why, 90) } : {})); }));
    }
    // 규칙으로 고를 때(또는 AI가 비워 둔 분야): 관심 키워드 검색에서 온 것 → 매체 피드, 최신순
    const rank = c => items.filter(x => x.c === c && !used.has(x.id)).sort((a, b) => (!!b.kw - !!a.kw) || (b.d || 0) - (a.d || 0));
    // v166: AI 없이 고를 때도(키 없음 · 상한 · 오류) 꼭 읽을 기사를 비우지 않아요 — 분야 순서대로 가장 위 기사(스타트업은 2개)
    if (!ai) { for (const c of ['startup', 'ai', 'economy', 'startup', 'brand', 'hot']) { if (must.length >= MUST) break; const x = rank(c)[0]; if (x) { used.add(x.id); must.push(Object.assign(slim(x), { c })); } } }
    if (!ai) CATS.forEach(([c, , , , n]) => { for (const x of rank(c)) { if (g[c].length >= n) break; used.add(x.id); g[c].push(slim(x)); } });
    const more = {}; CATS.forEach(([c]) => { more[c] = rank(c).slice(0, 12).map(slim); });
    // 다음 브리핑에서 다시 넣지 않을 기사 (보여 준 것)
    const seen = [].concat(must, ...CATS.map(([c]) => g[c])).map(x => norm(x.o || x.t));
    return { line: ai ? T(ai.line, 110) : '', must, g, more, seen };
  }

  /* ---------- 비용 ---------- */
  const seoulMonth = at => new Date(at + 9 * 36e5).toISOString().slice(0, 7);
  // 이번 달 기사 고르기에 쓴 금액(달러)
  function spent(doc, month) { let t = 0; ((doc && doc.hist) || []).forEach(h => { if (h && h.usd && seoulMonth(h.at) === month) t += h.usd; }); return t; }
  // 지금 차례: 오전(07시 ~ 17:59) · 저녁(18시 ~ 다음날 06:59)
  function slotOf(now) {
    const k = new Date(now + 9 * 36e5), h = k.getUTCHours(), day = k.toISOString().slice(0, 10);
    if (h >= 18) return day + '-pm';
    if (h >= 7) return day + '-am';
    return new Date(now + 9 * 36e5 - 864e5).toISOString().slice(0, 10) + '-pm';
  }

  // 기사 페이지 HTML → 대표 이미지(og:image · twitter:image). 상대 주소는 절대 주소로
  function ogImage(html, base) {
    const m = /<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*content=["']([^"']+)["']/i.exec(html) || /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i.exec(html);
    if (!m) return '';
    try { return okImg(new URL(unent(m[1]).trim(), base).href.replace(/^http:/, 'https:')); } catch (e) { return ''; }
  }
  /* 지난 브리핑 보관 (v147): 날짜마다 문서 하나 'ai-newsd-YYYY-MM-DD' = { am, pm } · 더 보기 목록은 빼고 가볍게 · 60일 보관 */
  const DDOC = d => 'ai-newsd-' + d;
  const archived = r => ({ at: r.at, slot: r.slot, by: r.by, line: r.line || '', note: r.note || '', src: r.src || null, must: r.must || [], g: r.g || {} });
  const NEWS = { DDOC, archived, DOC, CATS, CAT_L, DEF_KW, DEF_MODEL, DEF_PROFILE, FEEDS, MUST, opts, feedsOf, parse, dedupe, pool, SYS, SCHEMA, buildInput, assemble, spent, slotOf, cut, ogImage, walled, isWall, prune, WALL_H, titleSim, pageTitle };
  G.NEWS = NEWS;

  /* ================= 화면 (앱에서만) =================
     v135: 썸네일 (꼭 읽을 기사는 옆으로 넘기는 카드, 목록은 오른쪽 작은 이미지 · 없으면 매체 이름 칸) + 기사마다 'AI 인사이트' */
  if (!G.A || !G.document) return;
  const { D, st, ui, views, acts, esc, render, toast, commit, openSheet, closeSheet, sheetHead, confirmBox, $, S } = G.A;
  const READ_KEY = 'daybyday.newsRead', XDOC = 'ai-newsx', BDOC = 'ai-newsb';   // BDOC: 저장한 기사(북마크) · 기기 사이 동기화
  let readSet; try { readSet = new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch (e) { readSet = new Set(); }
  const markRead = u => { readSet.add(u); try { localStorage.setItem(READ_KEY, JSON.stringify([...readSet].slice(-400))); } catch (e) { } };
  ui.nwMore = ui.nwMore || {};

  const doc = () => (S.ai && S.ai[DOC]) || null;
  const ago = d => {
    if (!d) return '';
    const m = Math.round((Date.now() - d) / 6e4);
    if (m < 1) return '방금'; if (m < 60) return m + '분 전'; if (m < 60 * 24) return Math.round(m / 60) + '시간 전';
    return Math.round(m / 1440) + '일 전';
  };
  const when = at => { const d = new Date(at), h = d.getHours(); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
  const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.6-5 3.6z"/></svg>';
  const SAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
  const SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6z"/></svg>';
  // 기사 열쇠: 주소로 만든 짧은 해시 (AI 인사이트 보관용)
  const keyOf = u => { let h = 5381; for (let i = 0; i < u.length; i++) h = ((h << 5) + h + u.charCodeAt(i)) >>> 0; return 'k' + h.toString(36); };
  const xs = () => (S.ai && S.ai[XDOC]) || {};
  const bm = () => (S.ai && S.ai[BDOC]) || {};
  // 기사 찾기: 이번 브리핑 → 저장한 기사 → AI 인사이트 기록 (지난 기사도 저장 탭에서 열림)
  const art = k => byKey[k] || bm()[k] || (xs()[k] && (r => ({ t: r.t, u: r.u, s: r.s || '', i: r.i || '', c: r.c || '' }))(xs()[k])) || null;
  const busy = {};
  // 이미지: 언론사 서버에서 바로 · 못 불러오면 매체 이름 칸으로
  const pic = (x, cls) => `<span class="${cls}${x.i ? '' : ' is-none'}" data-s="${esc(x.s || '')}">${x.i ? `<img src="${esc(x.i)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('is-none');this.remove()">` : ''}</span>`;
  const aiBtn = x => { const k = keyOf(x.u), has = !!xs()[k]; return `<button type="button" class="nw-ai${has ? ' is-done' : ''}${busy[k] ? ' is-busy' : ''}" data-act="nw-ai-x" data-k="${k}" aria-label="${esc(x.t)} AI 인사이트${has ? ' 보기' : ''}">${SPARK}<span>${busy[k] ? '읽는 중' : has ? '인사이트 보기' : 'AI 인사이트'}</span></button>`; };
  const markBtn = x => { const k = keyOf(x.u), on = !!bm()[k]; return `<button type="button" class="nw-mark${on ? ' is-on' : ''}" data-act="nw-mark" data-k="${k}" aria-pressed="${on}" aria-label="${on ? '저장 취소' : '저장'}">${MARK}</button>`; };
  // 해외 기사: 영문 원제가 있거나 제목에 한글이 없으면 작은 '해외' 표시 (v139)
  const abroad = x => (x.o || !/[가-힣]/.test(x.t || '')) ? '<em class="nw-abroad">해외</em>' : '';
  const meta = x => `<span class="nw-meta">${abroad(x)}<span>${esc(x.s || '')}</span>${x.d ? `<span class="num">${ago(x.d)}</span>` : ''}</span>`;
  const open = x => `data-act="nw-open" data-u="${esc(x.u)}" role="link" tabindex="0"${readSet.has(x.u) ? ' data-read="1"' : ''}`;
  const row = x => `<li><div class="nw-row" ${open(x)}><span class="nw-b"><b class="nw-t">${esc(x.t)}</b><span class="nw-line2">${meta(x)}<span class="nw-acts">${actBtn(x)}${markBtn(x)}</span></span></span>${pic(x, 'nw-thumb')}</div></li>`;
  const briefBtn = x => `<button type="button" class="nw-ai is-brief" data-act="nw-ai-x" data-k="${keyOf(x.u)}" aria-label="${esc(x.t)} AI 브리핑">${SPARK}<span>AI 브리핑</span></button>`;
  const card = (x, i) => `<article class="nw-card" ${open(x)}>${pic(x, 'nw-img')}<div class="nw-cb"><span class="nw-kick"><b class="num">${String(i + 1).padStart(2, '0')}</b><span>${esc(CAT_L[x.c] || '')}</span>${x.follow ? '<em class="nw-fol">후속</em>' : ''}</span><h3 class="nw-t">${esc(x.t)}</h3>${x.why ? `<p class="nw-why">${esc(x.why)}</p>` : ''}<span class="nw-line2">${meta(x)}<span class="nw-acts">${actBtn(x)}${markBtn(x)}</span></span></div></article>`;
  const actBtn = x => x.fact && !xs()[keyOf(x.u)] && !busy[keyOf(x.u)] ? briefBtn(x) : aiBtn(x);   // 브리핑은 꼭 읽을 기사만 · 어느 버튼이든 먼저 무료 화면(과금은 그 안에서)   // 위 · 아래 같은 순서: 무료 브리핑 → 원할 때만 AI 인사이트
  let byKey = {};
  const index = r => { byKey = {}; if (!r) return; [].concat(r.must || [], ...CATS.map(([c]) => (r.g && r.g[c]) || []), ...CATS.map(([c]) => (r.more && r.more[c]) || [])).forEach(x => { byKey[keyOf(x.u)] = x; }); };

  // 저장 탭: 돈 내고 만든 AI 인사이트는 자동으로 모이고, 기사는 저장 버튼으로
  const savedKeys = () => { const x = xs(), b = bm(); return { ai: Object.keys(x).sort((p, q) => x[q].at - x[p].at), bm: Object.keys(b).filter(k => !x[k]).sort((p, q) => b[q].at - b[p].at) }; };
  const savedN = () => { const s = savedKeys(); return s.ai.length + s.bm.length; };
  const day = at => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  function savedView() {
    const s = savedKeys(), x = xs();
    if (!s.ai.length && !s.bm.length) return `<div class="kcard soft nw-empty"><b>저장한 기사가 없어요</b><p class="muted">기사 옆 저장 버튼을 누르면 여기 모여요. 만든 AI 인사이트도 자동으로 여기 보관돼요.</p></div>`;
    const aiRow = k => { const a = art(k), r = x[k]; return `<li><div class="nw-row" ${open(a)}><span class="nw-b"><b class="nw-t">${esc(a.t)}</b>${r.gist ? `<span class="nw-sum">${esc(r.gist)}</span>` : ''}<span class="nw-line2"><span class="nw-meta">${abroad(a)}<span>${esc(a.s || '')}</span><span class="num">${day(r.at)}</span></span><span class="nw-acts">${aiBtn(a)}</span></span></span>${pic(a, 'nw-thumb')}</div></li>`; };
    return `${s.ai.length ? `<section class="nw-sec" aria-label="AI 인사이트"><h2 class="nw-h"><span>AI 인사이트</span><small class="num">${s.ai.length}</small></h2><ul class="nw-list">${s.ai.map(aiRow).join('')}</ul></section>` : ''}
      ${s.bm.length ? `<section class="nw-sec" aria-label="저장한 기사"><h2 class="nw-h"><span>저장한 기사</span><small class="num">${s.bm.length}</small></h2><ul class="nw-list">${s.bm.map(k => row(art(k))).join('')}</ul></section>` : ''}
      <p class="nw-foot">AI 인사이트는 다시 열어도 비용이 들지 않아요. 열어서 이미지로 저장할 수 있어요.</p>`;
  }
  function toggleMark(k) {
    const b = Object.assign({}, bm());
    if (b[k]) { delete b[k]; toast('저장을 취소했어요'); }
    else { const a = art(k); if (!a) return; b[k] = { t: a.t, u: a.u, s: a.s || '', i: a.i || '', c: a.c || '', d: a.d || 0, at: Date.now() }; toast('저장했어요 · 저장 탭에서 모아 봐요'); }
    const keep = Object.keys(b).sort((p, q) => b[q].at - b[p].at).slice(0, 300);
    S.aiSet(BDOC, Object.fromEntries(keep.map(q => [q, b[q]])));
  }

  // 날짜별 브리핑: 오늘은 지금 문서 + 보관본, 지난 날은 보관본 (오전 · 저녁)
  const today = () => D.today();
  function editions(d) {
    const a = Object.assign({}, (S.ai && S.ai[DDOC(d)]) || {}), cur = doc();
    if (cur && cur.slot && cur.slot.slice(0, 10) === d) a[cur.slot.slice(-2)] = cur;
    return a;
  }
  if (G.A.CAL) G.A.CAL.news = { get: () => ui.nwDate || today(), set: k => { ui.nwDate = k === today() ? null : k; ui.nwSlot = null; }, has: k => Object.keys(editions(k)).length > 0, mark: '브리핑이 있는 날', max: () => today() };
  const CALI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/></svg>';
  views.insight = function () {
    const day = ui.nwDate || today(), eds = editions(day), slots = ['am', 'pm'].filter(s => eds[s]);
    const slot = slots.includes(ui.nwSlot) ? ui.nwSlot : slots[slots.length - 1];
    const r0 = slot ? eds[slot] : (day === today() ? doc() : null), o = opts(st()), tab = ui.nwTab === 'saved' ? 'saved' : 'all';
    const dd = D.parseD(day), dayL = `${dd.getMonth() + 1}월 ${dd.getDate()}일 (${D.WEEKDAYS[dd.getDay()]})`;
    const dateRow = tab === 'saved' || (day === today() && slots.length < 2) ? '' : `<div class="nw-dayrow"><span class="nw-day">${day === today() ? '오늘' : dayL}</span>${slots.length > 1 ? `<span class="nw-slots" role="group" aria-label="브리핑 차례">${slots.map(s => `<button type="button" data-act="nw-slot" data-s="${s}" aria-pressed="${s === slot}">${s === 'am' ? '오전' : '저녁'}</button>`).join('')}</span>` : ''}${day !== today() ? '<button type="button" class="nw-today" data-act="nw-today">오늘로</button>' : ''}</div>`;
    // 이미 받은 브리핑에서도 막히는 매체는 숨겨요 (서버가 다음 수집부터 아예 빼요)
    const ok = a => (a || []).filter(x => !walled(x)), r = r0 && r0.g ? Object.assign({}, r0, { must: ok(r0.must), g: Object.fromEntries(CATS.map(([c]) => [c, ok(r0.g[c])])), more: Object.fromEntries(CATS.map(([c]) => [c, ok(r0.more && r0.more[c])])) }) : r0;
    index(r);
    const head = (stamp = '') => `<div class="phead nw-phead"><div><h1>Insight</h1><p>시장 변화 브리핑 · 매일 오전 7시 · 오후 6시</p>${stamp}</div><span class="nw-tools"><button type="button" class="ibtn nw-set" data-act="nw-cal" aria-label="날짜별 브리핑 보기">${CALI}</button><button type="button" class="ibtn nw-set" data-act="nw-prefs" aria-label="기사 설정">${GEAR}</button></span></div>
      <div class="nw-tabs" role="tablist" aria-label="보기">${[['all', '전체', ''], ['saved', '저장', savedN()]].map(([t, l, n]) => `<button type="button" role="tab" data-act="nw-tab" data-t="${t}" aria-selected="${tab === t}">${l}${n ? `<span class="num">${n}</span>` : ''}</button>`).join('')}</div>${dateRow}`;
    if (tab === 'saved') return `<div class="page nw-page">${head()}${savedView()}</div>`;
    if ((!r || !r.g) && day !== today()) return `<div class="page nw-page">${head()}<div class="kcard soft nw-empty"><b>이날은 보관된 브리핑이 없어요</b><p class="muted">지난 브리핑은 12월 10일부터 날짜별로 보관돼요(60일).</p></div></div>`;
    if (!r || !r.g) return `<div class="page nw-page">${head()}<div class="kcard soft nw-empty"><b>아직 모은 기사가 없어요</b><p class="muted">오전 7시 · 오후 6시에 기사를 모아 와요. 첫 기사는 다음 차례에 들어와요.</p></div></div>`;
    const by = r.by === 'ai' ? 'AI가 고름' : '키워드로 고름', ed = /-am$/.test(r.slot || '') ? '오전 브리핑 · ' : /-pm$/.test(r.slot || '') ? '저녁 브리핑 · ' : '';
    const src = r.src ? ` · <span class="num">${r.src.n}</span>개 중` : '';
    const sec = ([c, l]) => {
      const list = (r.g[c] || []), more = (r.more && r.more[c]) || [], op = ui.nwMore[c];
      if (!list.length) return '';
      return `<section class="nw-sec" aria-label="${esc(l)}"><h2 class="nw-h"><span>${esc(l)}</span></h2><ul class="nw-list">${list.map(row).join('')}${op ? more.map(row).join('') : ''}</ul>
        ${more.length ? `<button type="button" class="nw-morebtn" data-act="nw-more" data-c="${c}">${op ? '접기' : `더 보기 <span class="num">${more.length}</span>`}</button>` : ''}</section>`;
    };
    return `<div class="page nw-page">${head(`<p class="nw-stamp">${ed}${when(r.at)} · ${by}${src}${r.note ? ` · ${esc(r.note)}` : ''}</p>`)}
      ${r.must && r.must.length ? `<section class="nw-must" aria-label="꼭 읽을 기사"><h2 class="nw-h"><span>꼭 읽을 기사</span><small class="num">${r.must.length}</small></h2>${r.line ? `<p class="nw-lead">${esc(r.line)}</p>` : ''}<div class="nw-car">${r.must.map(card).join('')}</div></section>` : ''}
      ${CATS.map(sec).join('')}
      <p class="nw-foot">기사 제목 · 이미지 · 링크만 모아요. 누르면 언론사 페이지에서 열려요.${o.ai ? ' AI에는 기사만 보내고, 내 기록은 보내지 않아요.' : ''}</p>
    </div>`;
  };

  /* ---------- 기사마다 AI 인사이트 (v135) ----------
     누르면 Claude 가 기사 원문을 직접 읽고(web_fetch) 경영자 입장에서 쉽게 풀어 줘요. 원문을 못 읽으면 제목 · 요약만으로, 그렇다고 밝혀요.
     결과는 ai-newsx 문서에 기사별로 보관(다른 기기에서도) · 비용은 그날 aiLog 에 남겨 이번 달 상한에 합산 */
  const XSYS = (profile, about) => [
    '너는 이 사람 곁의 노련한 전략 참모다. 기사 하나를 1분 안에 이해하고 일에 바로 써먹게 정리한다.',
    `# 이 사람\n${profile}`,
    '먼저 web_fetch 로 기사 원문을 읽는다. 원문을 읽지 못했거나(오류 · 차단 · 로그인 · 구독 벽 · 빈 페이지) 받은 내용이 이 기사 본문이 아니면 더 시도하지 말고 바로 read=false, 나머지는 빈 글 · 빈 목록으로 답한다(제목만으로 쓰지 않는다). 기사에 없는 숫자 · 사실은 지어내지 않는다.',
    '쉬운 말로, 전문 용어는 괄호로 풀어 준다. 문장은 짧게, 존댓말(~해요).',
    '- gist: 무슨 일인지 한 문장 (50자 안팎)',
    '- points: 꼭 알아야 할 사실 3개 (각 60자 안팎, 숫자가 있으면 숫자로)',
    '- meaning: 어떤 시장 변화와 연결되고, 자본 · 경쟁 · 고객 · 규제 중 무엇이 어떻게 바뀌는지, 이 사람의 일(투자유치 · 성장전략 · 브랜딩 · 마케팅 · AI 신규 사업)에 어떤 의미인지 (2–3문장, 해석은 단정하지 않음)',
    '- actions: 이 사람이 일(고객사 자문 · 제안서 · 콘텐츠 · 신규 사업 설계)에 바로 써먹을 구체적 행동 2–3개 (각 60자 안팎)',
    '- question: 앞으로 확인할 관찰 포인트 또는 스스로 던질 질문 1개',
    '- read: 원문을 읽었으면 true',
    about ? '\n# 본인이 AI 설정에 적은 소개 (행동 제안을 이 상황에 맞게)\n' + about : ''
  ].join('\n');
  const XSCHEMA = { type: 'object', additionalProperties: false, required: ['gist', 'points', 'meaning', 'actions', 'question', 'read'],
    properties: { gist: { type: 'string' }, points: { type: 'array', items: { type: 'string' } }, meaning: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } }, question: { type: 'string' }, read: { type: 'boolean' } } };
  const RESERVE_WON = 80;
  // 꼭 읽을 기사: 고를 때 함께 만든 브리핑(추가 비용 없음) · 제목 · 요약 기준
  const brief = x => !x.fact ? '' : `<div class="nw-x nw-brief">
      ${x.follow ? `<p class="nw-folp"><em class="nw-fol">후속</em>${esc(x.follow)}</p>` : ''}
      <section class="nw-xs"><h5>핵심 내용 <small>확인된 사실</small></h5><p>${esc(x.fact)}</p></section>
      ${x.why ? `<section class="nw-xs"><h5>${x.insight ? '중요성' : '왜 볼 만한가'}</h5><p>${esc(x.why)}</p></section>` : ''}
      ${x.insight ? `<section class="nw-xs"><h5>인사이트 <small>해석</small></h5><p>${esc(x.insight)}</p></section>` : ''}
      ${x.watch ? `<section class="nw-xs"><h5>관찰 포인트</h5><p>${esc(x.watch)}</p></section>` : ''}
      <p class="nw-xnote">기사 제목 · 요약만 보고 정리했어요. 본문 내용은 아래 'AI 인사이트'나 원문에서 확인해 주세요.</p></div>`;
  const noBrief = x => `<div class="nw-x nw-brief">${x.x ? `<section class="nw-xs"><h5>요약 <small>언론사 제공</small></h5><p>${esc(x.x)}</p></section>` : ''}
      <p class="nw-xnote">이 기사는 고를 때 만든 브리핑이 없어요. 원문을 읽고 정리하려면 아래 'AI 인사이트'를 눌러 주세요.</p></div>`;
  // 원문을 읽을 수 없는 이유 (있으면 AI 인사이트를 만들지 않음 · 과금 없음)
  const failed = () => { try { return JSON.parse(localStorage.getItem('daybyday.newsNoRead') || '{}'); } catch (e) { return {}; } };
  function noReadWhy(x, k) {
    const C = G.A.aiCore, c = C && C.cfg();
    if (/news\.google\.com/.test(x.u)) return 'Google 뉴스를 거쳐 온 기사라 AI가 원문을 열 수 없어요. 그래서 유료 AI 인사이트는 만들지 않아요.';
    if (walled(x)) return '로그인 · 구독이 필요한 매체라 AI가 원문을 읽을 수 없어요.';
    if (failed()[k]) return '앞서 원문을 열어 봤지만 읽을 수 없던 기사예요. 다시 시도하지 않아요.';
    if (c && c.provider === 'gpt') return '원문 읽기는 Claude 로 설정했을 때만 돼요(설정 › AI).';
    return '';
  }
  function xSheet(k) {
    const r = xs()[k], C = G.A.aiCore, x = art(k);   // 지난 브리핑 기사도 저장 탭에서 열려요
    if (!x) return;
    const L = a => `<ul class="nw-xl">${(a || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    // v141: 원문을 못 읽을 기사는 유료 버튼을 아예 안 보여 줘요
    const why = !r && !busy[k] ? noReadWhy(x, k) : '';
    if (!r && !busy[k]) {   // v140: 어느 기사든 먼저 무료 화면 → 원할 때만 과금
      openSheet(`${sheetHead('AI 브리핑', x.s)}<div class="nw-xhead">${pic(x, 'nw-xthumb')}<b>${esc(x.t)}${x.o ? `<small class="nw-orig">${esc(x.o)}</small>` : ''}</b></div>${brief(x) || noBrief(x)}
        ${why ? `<p class="nw-xnote nw-noread">${why}</p>` : ''}
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="nw-open" data-u="${esc(x.u)}">원문 보기</button>${why ? '' : `<button type="button" class="btn btn--tint nw-deep" data-act="nw-ai-deep" data-k="${k}" style="flex:1">${SPARK}원문 읽고 AI 인사이트 · 약 50원</button>`}</div>`, el => { el.dataset.nwk = k; });
      return;
    }
    const body = r ? `<div class="nw-x">
        <p class="ai-key nw-gist">${esc(r.gist)}</p>
        <section class="nw-xs"><h5>핵심</h5>${L(r.points)}</section>
        <section class="nw-xs"><h5>시장 변화와 내 일에 주는 의미</h5><p>${esc(r.meaning)}</p></section>
        <section class="nw-xs"><h5>써먹을 것</h5><ol class="nw-xl nw-xo">${(r.actions || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>
        ${r.question ? `<section class="nw-xs"><h5>생각해 볼 질문</h5><p class="nw-q">${esc(r.question)}</p></section>` : ''}
        <p class="nw-xnote">${r.read ? 'AI가 기사 원문을 읽고 정리했어요.' : '원문을 읽지 못해 제목 · 요약만으로 정리했어요.'} 투자 판단은 원문과 함께 확인해 주세요.</p>
        ${C && C.costLine ? C.costLine(r) : ''}</div>`
      : `<div class="nw-x nw-xwait"><span class="nw-spin" aria-hidden="true"></span><p>기사를 읽고 경영자 입장에서 정리하고 있어요<br><small>20초쯤 걸려요 · 닫아도 이어서 만들어요</small></p></div>`;
    openSheet(`${sheetHead('AI 인사이트', x.s)}<div class="nw-xhead">${pic(x, 'nw-xthumb')}<b>${esc(x.t)}${x.o ? `<small class="nw-orig">${esc(x.o)}</small>` : ''}</b></div>${body}${r && x.fact ? `<details class="nw-bd"><summary>고를 때 만든 브리핑</summary>${brief(x)}</details>` : ''}
      <div class="sh-foot nw-xfoot">${r ? `<button type="button" class="btn btn--line nw-save" data-act="nw-save" data-k="${k}" aria-label="이미지로 저장" title="이미지로 저장">${SAVE}</button><button type="button" class="btn btn--line" data-act="nw-ai-again" data-k="${k}">다시 만들기</button>` : ''}<button type="button" class="btn btn--primary" data-act="nw-open" data-u="${esc(x.u)}">원문 보기</button></div>`, el => { el.dataset.nwk = k; if (r) logoImg(); });
  }
  async function runX(k, force) {
    const x = art(k), C = G.A.aiCore;
    if (!x || !C) return;
    const c = C.cfg(), key = C.getKey(c.provider);
    if (!c.on) return C.askOn();
    if (!key) { toast('설정 › AI 에서 키를 먼저 넣어 주세요'); return C.openPrefs(); }
    if (busy[k]) return xSheet(k);
    if (!force && noReadWhy(x, k)) return xSheet(k);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (!force && Math.round(C.spentMonth() * C.fxOf()) + RESERVE_WON > C.CAP_WON) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${C.CAP_WON.toLocaleString('ko-KR')}에 닿았어요. 그래도 이 기사 하나만 정리할까요? (약 50원)`, '그래도 만들기', () => runX(k, true));
    busy[k] = Date.now(); xSheet(k); render();
    try {
      const claude = c.provider !== 'gpt', model = claude ? opts(st()).model : C.modelOf(c);
      const input = `# 기사\n제목: ${x.t}\n매체: ${x.s}\n주소: ${x.u}${x.x ? '\n요약: ' + x.x : ''}${x.why ? '\n고른 이유: ' + x.why : ''}`;
      const sys = XSYS(opts(st()).profile, String(c.about || '').trim().slice(0, 1500));
      const opt = { schema: XSCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'news_insight' };
      if (claude) opt.tools = [{ type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 2, max_content_tokens: 6000 }];
      const r = claude ? await C.callClaude(key, model, sys, input, false, opt) : await C.callGPT(key, model, sys, input + '\n(원문은 읽을 수 없어요. 제목 · 요약만으로 쓰고 read 는 false)', opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new C.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim(), arr = v => (Array.isArray(v) ? v : []).map(tx).filter(Boolean);
      const res = { at: Date.now(), model: r.model, usage: r.usage, gist: tx(o.gist), points: arr(o.points).slice(0, 4), meaning: tx(o.meaning), actions: arr(o.actions).slice(0, 3), question: tx(o.question), read: !!o.read && claude, t: x.t, u: x.u, s: x.s || '', i: x.i || '', c: x.c || '' };
      if (claude && !o.read) {   // 원문을 못 읽음 → 결과는 버리고, 시도에 든 비용만 기록(상한 계산용) · 이 기사는 다시 시도 안 함
        let won = 0; commit(() => { const u = C.logCost(D.getDay(D.today()), r, 'news'); won = u ? Math.max(1, Math.round(u * C.fxOf())) : 0; }, { render: false });
        try { const f = failed(); f[k] = Date.now(); localStorage.setItem('daybyday.newsNoRead', JSON.stringify(f)); } catch (e) { }
        delete busy[k]; render();
        const sh = document.querySelector('.app-sheet'); if (sh && sh.dataset.nwk === k) xSheet(k);
        return toast(`원문을 읽을 수 없어 인사이트를 만들지 않았어요${won ? ` · 확인에 약 ${won}원` : ''}`, null, 6000);
      }
      if (!res.gist) throw new C.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      commit(() => { const u = C.logCost(D.getDay(D.today()), r, 'news'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; }, { render: false });
      const all = Object.assign({}, xs(), { [k]: res }), keep = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 300);   // 돈 내고 만든 결과라 넉넉히 300개까지 보관
      await S.aiSet(XDOC, Object.fromEntries(keep.map(q => [q, all[q]])));
      delete busy[k];
      const sh = document.querySelector('.app-sheet'); if (sh && sh.dataset.nwk === k) xSheet(k); else toast('기사 인사이트가 준비됐어요');
      render();
    } catch (e) {
      delete busy[k]; render();
      const sh = document.querySelector('.app-sheet'); if (sh && sh.dataset.nwk === k) closeSheet();
      toast(e && e.name === 'AiErr' || (C.AiErr && e instanceof C.AiErr) ? e.message : '정리하지 못했어요. 잠시 뒤 다시 해 주세요.', null, 6000);
      if (!(C.AiErr && e instanceof C.AiErr)) console.warn('기사 AI 인사이트', e);
    }
  }

  /* ---------- 이미지로 저장 (v136) ----------
     캔버스에 직접 그려 PNG 로. 아이폰 · 안드로이드는 공유 시트(사진에 저장), 컴퓨터는 파일로 내려받기.
     공유는 누른 순간에만 열리므로 그리기 · 변환을 모두 바로(동기) 해요. 로고는 시트를 열 때 미리 불러 둠 */
  let LOGO = null;
  function logoImg() {
    if (LOGO) return;
    const svg = G.document.querySelector('.topbar .logo'); if (!svg) return;
    const c = svg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('fill', '#111111'); c.setAttribute('width', '552'); c.setAttribute('height', '138');
    const im = new Image(); im.onload = () => { LOGO = im; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.outerHTML);
  }
  function drawCard(x, r) {
    const W = 1080, P = 88, IN = W - P * 2, F = "'Pretendard', -apple-system, 'Apple SD Gothic Neo', sans-serif";
    const C = { ink: '#111418', t2: '#33383F', t4: '#6B7280', t5: '#9AA0A8', line: '#E9EBEF', surf: '#F5F6F8', acc: '#0064D2' };
    const cv = G.document.createElement('canvas'), g = cv.getContext('2d');
    // 줄 나누기: 낱말 단위, 너무 긴 낱말은 글자 단위
    const wrap = (t, font, w) => {
      g.font = font; const out = []; let line = '';
      String(t || '').split(/\s+/).filter(Boolean).forEach(word => {
        const tryL = line ? line + ' ' + word : word;
        if (g.measureText(tryL).width <= w) { line = tryL; return; }
        if (line) out.push(line);
        if (g.measureText(word).width <= w) { line = word; return; }
        line = ''; for (const ch of word) { if (g.measureText(line + ch).width > w) { out.push(line); line = ch; } else line += ch; }
      });
      if (line) out.push(line); return out;
    };
    const ops = []; let y = P;
    const text = (t, font, color, lh, opt = {}) => { const ls = wrap(t, font, opt.w || IN); ls.forEach(l => { const yy = y; ops.push(() => { g.font = font; g.fillStyle = color; g.fillText(l, opt.x || P, yy + lh * .74); }); y += lh; }); return ls.length; };
    const gap = n => { y += n; };
    // 머리: 로고 · 날짜
    const d = new Date(r.at), ds = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`;
    ops.push(() => { if (LOGO) g.drawImage(LOGO, P, P, 176, 44); else { g.font = `700 34px ${F}`; g.fillStyle = C.ink; g.fillText('DAY by DAY', P, P + 34); } g.font = `600 26px ${F}`; g.fillStyle = C.t5; g.textAlign = 'right'; g.fillText('AI 인사이트 · ' + ds, W - P, P + 32); g.textAlign = 'left'; });
    gap(44 + 64);
    if (x.c && CAT_L[x.c]) { text(CAT_L[x.c], `600 26px ${F}`, C.acc, 38); gap(12); }
    text(x.t, `700 46px ${F}`, C.ink, 66);
    gap(14); text([x.s, r.read ? '원문을 읽고 정리' : '제목 · 요약으로 정리'].filter(Boolean).join(' · '), `500 26px ${F}`, C.t5, 38);
    gap(44); const ly = y; ops.push(() => { g.fillStyle = C.line; g.fillRect(P, ly, IN, 2); }); gap(52);
    // 한 줄 요약: 왼쪽 강조선
    const gy = y, gn = text(r.gist, `650 38px ${F}`, C.ink, 58, { x: P + 32, w: IN - 32 });
    ops.push(() => { g.fillStyle = C.acc; g.fillRect(P, gy + 4, 6, gn * 58 - 8); });
    const sec = h => { gap(64); text(h, `700 26px ${F}`, C.t4, 38); gap(18); };
    const list = (a, num) => (a || []).forEach((t, i) => {
      const iy = y; ops.push(() => { if (num) { g.font = `700 32px ${F}`; g.fillStyle = C.acc; g.fillText(String(i + 1), P, iy + 52 * .74); } else { g.fillStyle = C.t5; g.fillRect(P + 4, iy + 22, 8, 8); } });
      text(t, `500 32px ${F}`, C.t2, 52, { x: P + (num ? 44 : 32), w: IN - (num ? 44 : 32) }); gap(14);
    });
    sec('핵심'); list(r.points);
    sec('시장 변화와 내 일에 주는 의미'); text(r.meaning, `500 32px ${F}`, C.t2, 54);
    sec('써먹을 것'); list(r.actions, true);
    if (r.question) {
      sec('생각해 볼 질문');
      const qy = y, ql = wrap(r.question, `650 32px ${F}`, IN - 72), qh = ql.length * 52 + 64;
      ops.push(() => { g.fillStyle = C.surf; if (g.roundRect) { g.beginPath(); g.roundRect(P, qy, IN, qh, 14); g.fill(); } else g.fillRect(P, qy, IN, qh); });
      gap(32); text(r.question, `650 32px ${F}`, C.ink, 52, { x: P + 36, w: IN - 72 }); gap(32);
    }
    // 바닥: 원문 주소
    gap(72); const fy = y; ops.push(() => { g.fillStyle = C.line; g.fillRect(P, fy, IN, 2); }); gap(36);
    let host = ''; try { host = new URL(x.u).hostname.replace(/^www\./, ''); } catch (e) { }
    text(`원문 ${host}`, `500 24px ${F}`, C.t5, 34);
    text('투자 판단은 원문과 함께 확인해 주세요.', `500 24px ${F}`, C.t5, 34);
    y += P - 20;
    cv.width = W; cv.height = Math.ceil(y);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, cv.height); g.textBaseline = 'alphabetic';
    ops.forEach(f => f());
    return cv;
  }
  function saveImage(k) {
    const r = xs()[k]; if (!r) return;
    const x = art(k);
    let cv; try { cv = drawCard(x, r); } catch (e) { console.warn('이미지 만들기', e); return toast('이미지를 만들지 못했어요'); }
    const url = cv.toDataURL('image/png'), bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);   // toBlob 은 비동기라 공유가 막혀서 동기로 변환
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const d = new Date(r.at), name = `daybyday-insight-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${k.slice(1, 7)}.png`;
    const file = new File([u8], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: x.t }).catch(e => { if (e && e.name !== 'AbortError') download(file); });
    } else download(file);
  }
  function download(file) {
    const url = URL.createObjectURL(file), a = G.document.createElement('a'); a.href = url; a.download = file.name; G.document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4e4);
    toast('이미지를 저장했어요');
  }
  G.NEWS.drawCard = drawCard;   // 점검용

  function prefsSheet() {
    const o = opts(st());
    const grp = c => `<div class="nw-kg"><span class="nw-kl">${esc(CAT_L[c])}</span><div class="chips">${o.kw.map((k, i) => k.c === c ? `<button type="button" class="chip nw-kw" data-act="nw-kw-del" data-i="${i}" aria-label="${esc(k.q)} 빼기">${esc(k.q)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>` : '').join('')}</div>
      <form class="nw-add" data-c="${c}"><input class="inp" name="q" maxlength="30" placeholder="키워드 더하기" autocomplete="off" enterkeyhint="done"><button class="btn btn--tint btn--sm" type="submit">더하기</button></form></div>`;
    openSheet(`${sheetHead('기사 설정', '관심 키워드는 Google 뉴스 검색으로 모아요')}
      <div class="stack nw-prefs">${['startup', 'ai', 'economy', 'brand'].map(grp).join('')}
        <div class="nw-tog"><span><b>AI가 꼭 읽을 기사 고르기</b><small class="muted">기사 제목 · 짧은 요약만 Claude에 보내요 · 한 번에 약 50~70원 · 하루 2번 · 이번 달 상한 안에서</small></span><button type="button" class="sw" role="switch" aria-checked="${o.ai}" data-act="nw-ai" aria-label="AI가 꼭 읽을 기사 고르기"></button></div>
        <p class="nw-hint"><span>꼭 읽을 기사의 'AI 브리핑'은 추가 비용 없음 · 기사마다 'AI 인사이트'는 누를 때만 약 50원</span></p>
        <p class="nw-hint"><span>다음 차례(오전 7시 · 오후 6시)부터 반영돼요</span><button type="button" class="link" data-act="nw-kw-reset">키워드 기본값으로</button></p></div>`, el => {
      el.querySelectorAll('.nw-add').forEach(f => f.addEventListener('submit', e => {
        e.preventDefault();
        const q = f.q.value.trim(); if (!q) return;
        const c = f.dataset.c, cur = opts(st()).kw;
        if (cur.some(k => k.q === q)) { toast('이미 있는 키워드예요'); return; }
        if (cur.length >= 16) { toast('키워드는 16개까지예요'); return; }
        save(cur.concat([{ q, c }])); prefsSheet();
      }));
    });
  }
  function save(kw, ai) { commit(s => { const n = s.settings.news || {}; s.settings.news = Object.assign({}, n, kw ? { kw } : {}, ai != null ? { ai } : {}); }, { render: false }); }

  Object.assign(acts, {
    // 기사 열기: 새 창(홈 화면 앱에서는 Safari 보기)
    'nw-open': el => { const u = el.dataset.u; markRead(u); el.setAttribute('data-read', '1'); if (/^https?:\/\//.test(u)) window.open(u, '_blank', 'noopener'); },
    'nw-ai-x': el => xSheet(el.dataset.k),
    'nw-ai-deep': el => runX(el.dataset.k),
    'nw-save': el => saveImage(el.dataset.k),
    'nw-mark': el => toggleMark(el.dataset.k),
    'nw-cal': () => G.A.openCal('news'),
    'nw-slot': el => { ui.nwSlot = el.dataset.s; render(); },
    'nw-today': () => { ui.nwDate = null; ui.nwSlot = null; render(); G.scrollTo && G.scrollTo(0, 0); },
    'nw-tab': el => { ui.nwTab = el.dataset.t; render(); G.scrollTo && G.scrollTo(0, 0); },
    'nw-ai-again': el => confirmBox('다시 만들까요?', '기사를 다시 읽고 새로 정리해요. 약 50원이 더 쓰여요.', '다시 만들기', () => { const k = el.dataset.k; runX(k); }),
    'nw-more': el => { const c = el.dataset.c; ui.nwMore[c] = !ui.nwMore[c]; render(); },
    'nw-prefs': () => prefsSheet(),
    'nw-kw-del': el => { const kw = opts(st()).kw.slice(); kw.splice(+el.dataset.i, 1); save(kw); prefsSheet(); },
    'nw-kw-reset': () => { save(DEF_KW.slice()); prefsSheet(); toast('기본 키워드로 돌렸어요'); },
    'nw-ai': el => { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); save(null, on); toast(on ? 'AI가 꼭 읽을 기사를 골라요' : '키워드 · 최신순으로만 골라요'); }
  });
  // 키보드: 기사 줄에서 Enter
  G.document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.nw-row,.nw-card')) acts['nw-open'](e.target); });
})(typeof window !== 'undefined' ? window : globalThis);
