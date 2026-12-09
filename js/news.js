/* DAY BY DAY · 인사이트 탭 (#insight, v134) — 스타트업 투자 · 경제 · 한국 핫이슈 기사 모음
   · 기사는 서버(GitHub Actions · server/news.mjs)가 하루 2번(오전 7시 · 오후 6시) 언론사 RSS 와 Google 뉴스 검색 RSS 에서
     제목 · 한두 줄 요약 · 링크만 받아 와요. 원문은 복제하지 않고, 누르면 그 언론사 페이지로 열어요.
   · 모은 기사 제목만 Claude 에 보내 '꼭 읽을 5개'(+ 한 줄 이유)와 비율(투자 6 : 경제 3 : 핫이슈 1)에 맞춘 10개를 골라요.
     API 키가 없거나 이번 달 상한에 닿으면 규칙(키워드 · 최신순)으로만 골라요.
   · 결과는 users/<uid>/docs/ai-news 한 문서 (Store.ai 로 받음 · 화면은 읽기만). 설정(키워드 · AI 고르기)은 state.settings.news 로 동기화.
   · 위쪽(엔진)은 서버도 같이 써요(vm 으로 불러옴). 아래쪽(화면)은 앱에서만. */
(function (G) {
  const DOC = 'ai-news';
  const CATS = [['startup', '스타트업 투자', 6], ['economy', '경제 · 산업', 3], ['hot', '한국 핫이슈', 1]];
  const CAT_L = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
  const MUST = 5;
  const DEF_MODEL = 'claude-sonnet-5-5';
  // 기본 관심 키워드 (Google 뉴스 검색으로 바뀌어요). 인사이트 탭 › 설정에서 고쳐요
  const DEF_KW = [
    { q: '스타트업 투자 유치', c: 'startup' }, { q: '시리즈A', c: 'startup' }, { q: '벤처캐피탈 펀드', c: 'startup' }, { q: '스타트업 인수합병', c: 'startup' },
    { q: '금리 기업', c: 'economy' }, { q: '환율 수출', c: 'economy' }, { q: '산업 규제', c: 'economy' }, { q: '반도체 업황', c: 'economy' }
  ];
  const GN = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:1d')}&hl=ko&gl=KR&ceid=KR:ko`;
  // 언론사 · 매체 RSS (공식 피드만). 하나가 안 되면 그 피드만 건너뛰어요
  const FEEDS = [
    { n: '플래텀', c: 'startup', u: 'https://platum.kr/feed' },
    { n: '벤처스퀘어', c: 'startup', u: 'https://www.venturesquare.net/feed' },
    { n: '스타트업레시피', c: 'startup', u: 'https://startuprecipe.co.kr/feed' },
    { n: '연합뉴스 경제', c: 'economy', u: 'https://www.yna.co.kr/rss/economy.xml' },
    { n: '연합뉴스 산업', c: 'economy', u: 'https://www.yna.co.kr/rss/industry.xml' },
    { n: '한국경제', c: 'economy', u: 'https://www.hankyung.com/feed/economy' },
    { n: '매일경제', c: 'economy', u: 'https://www.mk.co.kr/rss/30100041/' },
    { n: 'Google 뉴스 경제', c: 'economy', u: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko' },
    { n: 'Google 뉴스 주요', c: 'hot', u: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko' },
    { n: '연합뉴스 최신', c: 'hot', u: 'https://www.yna.co.kr/rss/news.xml' }
  ];

  const opts = s => {
    const n = (s && s.settings && s.settings.news) || {};
    return { kw: Array.isArray(n.kw) ? n.kw.filter(x => x && String(x.q || '').trim() && CAT_L[x.c]) : DEF_KW.slice(), ai: n.ai !== false, model: String(n.model || '').trim() || DEF_MODEL };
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
      out.push({ t: cut(t, 140), s: src || feed.n.replace(/ (경제|산업|최신|주요)$/, ''), u: link, d, x, c: feed.c, kw: feed.kw || '', i: gn ? '' : imgOf(m) });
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
  // 보낼 후보: 최근 36시간 · 카테고리별 최신 N개 · 짧은 id
  function pool(items, now) {
    const lim = { startup: 60, economy: 45, hot: 20 }, by = { startup: [], economy: [], hot: [] };
    const fresh = items.filter(x => !x.d || now - x.d < 36 * 36e5).sort((a, b) => (b.d || 0) - (a.d || 0));
    fresh.forEach(x => { const a = by[x.c]; if (a && a.length < lim[x.c]) a.push(x); });
    let n = 0; const all = [];
    CATS.forEach(([c]) => by[c].forEach(x => { x.id = 'n' + (++n); all.push(x); }));
    return all;
  }

  /* ---------- AI 고르기 ---------- */
  const SYS = () => [
    '너는 한국의 스타트업 투자 · 경영에 몸담은 사람을 위한 아침 · 저녁 뉴스 편집자다.',
    '받은 기사 목록(제목 · 매체 · 분류 후보)만 보고, 이 사람이 오늘 꼭 알아야 할 기사를 고른다.',
    '관심 비중: 스타트업 투자(투자 유치 · VC · 펀드 · M&A · 엑시트 · 정책 자금) 60%, 경제(산업과 기업에 직접 영향을 주는 금리 · 환율 · 규제 · 정책 · 업황) 30%, 한국에서 가장 화제인 이슈 10%.',
    '규칙:',
    '- must: 가장 중요한 5개. 비중을 따라 대략 스타트업 3, 경제 1–2, 핫이슈 0–1. 중요한 순서로.',
    '- why: 왜 읽어야 하는지 한 문장(45자 안팎). 제목에 있는 사실만 쓰고 숫자 · 내용을 지어내지 않는다. 존댓말 대신 "~라서 · ~의 신호" 같은 짧은 평서.',
    '- startup 6개, economy 3개, hot 1개를 must 와 겹치지 않게 고른다. 분류 후보가 틀렸으면 바로잡아 넣는다.',
    '- 같은 사건을 다룬 기사는 하나만. 광고성 · 보도자료성 단순 행사 · 연예 · 스포츠 · 사건사고는 hot 이 아니면 제외.',
    '- line: 오늘 기사 흐름을 한 문장으로(60자 안팎).',
    '- 모자라면 있는 만큼만. id 는 받은 목록의 id 그대로.'
  ].join('\n');
  const ID = { type: 'string' };
  const SCHEMA = {
    type: 'object', additionalProperties: false, required: ['line', 'must', 'startup', 'economy', 'hot'],
    properties: {
      line: { type: 'string' },
      must: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'why'], properties: { id: ID, why: { type: 'string' } } } },
      startup: { type: 'array', items: ID }, economy: { type: 'array', items: ID }, hot: { type: 'array', items: ID }
    }
  };
  function buildInput(items, o) {
    const kw = o.kw.map(k => `${k.q}(${CAT_L[k.c]})`).join(', ');
    return `# 관심 키워드\n${kw || '없음'}\n\n# 기사 목록 (id | 분류 후보 | 매체 | 제목 | 요약)\n` +
      items.map(x => [x.id, CAT_L[x.c], x.s, x.t, x.x].filter(Boolean).join(' | ')).join('\n');
  }
  const slim = x => Object.assign({ t: x.t, s: x.s, u: x.u, d: x.d, x: x.x, c: x.c }, x.i ? { i: x.i } : {});
  // AI 답(또는 null) + 후보 → 저장할 결과
  function assemble(items, ai) {
    const byId = Object.fromEntries(items.map(x => [x.id, x])), used = new Set();
    const take = id => { const x = byId[id]; if (!x || used.has(id)) return null; used.add(id); return x; };
    const must = [], g = { startup: [], economy: [], hot: [] };
    if (ai) {
      (ai.must || []).forEach(m => { const x = take(m && m.id); if (x && must.length < MUST) must.push(Object.assign(slim(x), { why: cut(String(m.why || ''), 80) })); });
      CATS.forEach(([c, , n]) => (ai[c] || []).forEach(id => { if (g[c].length >= n) return; const x = take(id); if (x) g[c].push(Object.assign(slim(x), { c })); }));
    }
    // 모자란 칸은 규칙으로: 관심 키워드 검색에서 온 것 → 매체 피드, 최신순
    const rank = c => items.filter(x => x.c === c && !used.has(x.id)).sort((a, b) => (!!b.kw - !!a.kw) || (b.d || 0) - (a.d || 0));
    CATS.forEach(([c, , n]) => { for (const x of rank(c)) { if (g[c].length >= n) break; used.add(x.id); g[c].push(slim(x)); } });
    const more = {}; CATS.forEach(([c]) => { more[c] = rank(c).slice(0, 15).map(slim); });
    return { line: ai ? cut(String(ai.line || ''), 100) : '', must, g, more };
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
  const NEWS = { DOC, CATS, CAT_L, DEF_KW, DEF_MODEL, FEEDS, MUST, opts, feedsOf, parse, dedupe, pool, SYS, SCHEMA, buildInput, assemble, spent, slotOf, cut, ogImage };
  G.NEWS = NEWS;

  /* ================= 화면 (앱에서만) =================
     v135: 썸네일 (꼭 읽을 기사는 옆으로 넘기는 카드, 목록은 오른쪽 작은 이미지 · 없으면 매체 이름 칸) + 기사마다 'AI 인사이트' */
  if (!G.A || !G.document) return;
  const { D, st, ui, views, acts, esc, render, toast, commit, openSheet, closeSheet, sheetHead, confirmBox, $, S } = G.A;
  const READ_KEY = 'daybyday.newsRead', XDOC = 'ai-newsx';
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
  const SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6z"/></svg>';
  // 기사 열쇠: 주소로 만든 짧은 해시 (AI 인사이트 보관용)
  const keyOf = u => { let h = 5381; for (let i = 0; i < u.length; i++) h = ((h << 5) + h + u.charCodeAt(i)) >>> 0; return 'k' + h.toString(36); };
  const xs = () => (S.ai && S.ai[XDOC]) || {};
  const busy = {};
  // 이미지: 언론사 서버에서 바로 · 못 불러오면 매체 이름 칸으로
  const pic = (x, cls) => `<span class="${cls}${x.i ? '' : ' is-none'}" data-s="${esc(x.s || '')}">${x.i ? `<img src="${esc(x.i)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('is-none');this.remove()">` : ''}</span>`;
  const aiBtn = x => { const k = keyOf(x.u), has = !!xs()[k]; return `<button type="button" class="nw-ai${has ? ' is-done' : ''}${busy[k] ? ' is-busy' : ''}" data-act="nw-ai-x" data-k="${k}" aria-label="${esc(x.t)} AI 인사이트${has ? ' 보기' : ''}">${SPARK}<span>${busy[k] ? '읽는 중' : has ? '인사이트 보기' : 'AI 인사이트'}</span></button>`; };
  const meta = x => `<span class="nw-meta"><span>${esc(x.s || '')}</span>${x.d ? `<span class="num">${ago(x.d)}</span>` : ''}</span>`;
  const open = x => `data-act="nw-open" data-u="${esc(x.u)}" role="link" tabindex="0"${readSet.has(x.u) ? ' data-read="1"' : ''}`;
  const row = x => `<li><div class="nw-row" ${open(x)}><span class="nw-b"><b class="nw-t">${esc(x.t)}</b><span class="nw-line2">${meta(x)}${aiBtn(x)}</span></span>${pic(x, 'nw-thumb')}</div></li>`;
  const card = (x, i) => `<article class="nw-card" ${open(x)}>${pic(x, 'nw-img')}<div class="nw-cb"><span class="nw-kick"><b class="num">${String(i + 1).padStart(2, '0')}</b><span>${esc(CAT_L[x.c] || '')}</span></span><h3 class="nw-t">${esc(x.t)}</h3>${x.why ? `<p class="nw-why">${esc(x.why)}</p>` : ''}<span class="nw-line2">${meta(x)}${aiBtn(x)}</span></div></article>`;
  let byKey = {};
  const index = r => { byKey = {}; if (!r) return; [].concat(r.must || [], ...CATS.map(([c]) => (r.g && r.g[c]) || []), ...CATS.map(([c]) => (r.more && r.more[c]) || [])).forEach(x => { byKey[keyOf(x.u)] = x; }); };

  views.insight = function () {
    const r = doc(), o = opts(st()); index(r);
    const head = (stamp = '') => `<div class="phead nw-phead"><div><h1>Insight</h1><p>투자 · 경제 · 핫이슈 · 매일 오전 7시 · 오후 6시</p>${stamp}</div><button type="button" class="ibtn nw-set" data-act="nw-prefs" aria-label="기사 설정">${GEAR}</button></div>`;
    if (!r || !r.g) return `<div class="page nw-page">${head()}<div class="kcard soft nw-empty"><b>아직 모은 기사가 없어요</b><p class="muted">오전 7시 · 오후 6시에 기사를 모아 와요. 첫 기사는 다음 차례에 들어와요.</p></div></div>`;
    const by = r.by === 'ai' ? 'AI가 고름' : '키워드로 고름';
    const src = r.src ? ` · <span class="num">${r.src.n}</span>개 중` : '';
    const sec = ([c, l]) => {
      const list = (r.g[c] || []), more = (r.more && r.more[c]) || [], op = ui.nwMore[c];
      if (!list.length) return '';
      return `<section class="nw-sec" aria-label="${esc(l)}"><h2 class="nw-h"><span>${esc(l)}</span></h2><ul class="nw-list">${list.map(row).join('')}${op ? more.map(row).join('') : ''}</ul>
        ${more.length ? `<button type="button" class="nw-morebtn" data-act="nw-more" data-c="${c}">${op ? '접기' : `더 보기 <span class="num">${more.length}</span>`}</button>` : ''}</section>`;
    };
    return `<div class="page nw-page">${head(`<p class="nw-stamp">${when(r.at)} · ${by}${src}${r.note ? ` · ${esc(r.note)}` : ''}</p>`)}
      ${r.must && r.must.length ? `<section class="nw-must" aria-label="꼭 읽을 기사"><h2 class="nw-h"><span>꼭 읽을 기사</span><small class="num">${r.must.length}</small></h2>${r.line ? `<p class="nw-lead">${esc(r.line)}</p>` : ''}<div class="nw-car">${r.must.map(card).join('')}</div></section>` : ''}
      ${CATS.map(sec).join('')}
      <p class="nw-foot">기사 제목 · 이미지 · 링크만 모아요. 누르면 언론사 페이지에서 열려요.${o.ai ? ' AI에는 기사만 보내고, 내 기록은 보내지 않아요.' : ''}</p>
    </div>`;
  };

  /* ---------- 기사마다 AI 인사이트 (v135) ----------
     누르면 Claude 가 기사 원문을 직접 읽고(web_fetch) 경영자 입장에서 쉽게 풀어 줘요. 원문을 못 읽으면 제목 · 요약만으로, 그렇다고 밝혀요.
     결과는 ai-newsx 문서에 기사별로 보관(다른 기기에서도) · 비용은 그날 aiLog 에 남겨 이번 달 상한에 합산 */
  const XSYS = about => [
    '너는 스타트업 · 중소기업 경영자의 곁에 있는 노련한 전략 참모다. 기사 하나를 바쁜 경영자가 1분 안에 이해하고 바로 써먹게 정리한다.',
    '먼저 web_fetch 로 기사 원문을 읽는다. 읽지 못하면 제목 · 요약만으로 쓰고 read 를 false 로 한다. 기사에 없는 숫자 · 사실은 지어내지 않는다.',
    '쉬운 말로, 전문 용어는 괄호로 풀어 준다. 문장은 짧게, 존댓말(~해요).',
    '- gist: 무슨 일인지 한 문장 (50자 안팎)',
    '- points: 꼭 알아야 할 사실 3개 (각 60자 안팎, 숫자가 있으면 숫자로)',
    '- meaning: 경영자에게 왜 중요한지 — 시장 · 자금 · 경쟁 · 규제 중 무엇이 어떻게 바뀌는지 (2–3문장)',
    '- actions: 이번 주 바로 해볼 수 있는 구체적 행동 2–3개 (누구와 · 무엇을 · 어떻게, 각 60자 안팎)',
    '- question: 내 사업에 비춰 스스로 던질 질문 1개',
    '- read: 원문을 읽었으면 true',
    about ? '\n# 이 사람에 대해 (본인이 적은 소개 · 행동 제안을 이 사람의 상황에 맞게)\n' + about : ''
  ].join('\n');
  const XSCHEMA = { type: 'object', additionalProperties: false, required: ['gist', 'points', 'meaning', 'actions', 'question', 'read'],
    properties: { gist: { type: 'string' }, points: { type: 'array', items: { type: 'string' } }, meaning: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } }, question: { type: 'string' }, read: { type: 'boolean' } } };
  const RESERVE_WON = 80;
  function xSheet(k) {
    const x = byKey[k], r = xs()[k], C = G.A.aiCore;
    if (!x) return;
    const L = a => `<ul class="nw-xl">${(a || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    const body = r ? `<div class="nw-x">
        <p class="ai-key nw-gist">${esc(r.gist)}</p>
        <section class="nw-xs"><h5>핵심</h5>${L(r.points)}</section>
        <section class="nw-xs"><h5>경영자에게 의미</h5><p>${esc(r.meaning)}</p></section>
        <section class="nw-xs"><h5>이번 주 해볼 것</h5><ol class="nw-xl nw-xo">${(r.actions || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>
        ${r.question ? `<section class="nw-xs"><h5>생각해 볼 질문</h5><p class="nw-q">${esc(r.question)}</p></section>` : ''}
        <p class="nw-xnote">${r.read ? 'AI가 기사 원문을 읽고 정리했어요.' : '원문을 읽지 못해 제목 · 요약만으로 정리했어요.'} 투자 판단은 원문과 함께 확인해 주세요.</p>
        ${C && C.costLine ? C.costLine(r) : ''}</div>`
      : `<div class="nw-x nw-xwait"><span class="nw-spin" aria-hidden="true"></span><p>기사를 읽고 경영자 입장에서 정리하고 있어요<br><small>20초쯤 걸려요 · 닫아도 이어서 만들어요</small></p></div>`;
    openSheet(`${sheetHead('AI 인사이트', x.s)}<div class="nw-xhead">${pic(x, 'nw-xthumb')}<b>${esc(x.t)}</b></div>${body}
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="nw-open" data-u="${esc(x.u)}" style="flex:1">원문 보기</button>${r ? `<button type="button" class="btn btn--ghost" data-act="nw-ai-again" data-k="${k}">다시 만들기</button>` : ''}</div>`, el => { el.dataset.nwk = k; });
  }
  async function runX(k, force) {
    const x = byKey[k], C = G.A.aiCore;
    if (!x || !C) return;
    const c = C.cfg(), key = C.getKey(c.provider);
    if (!c.on) return C.askOn();
    if (!key) { toast('설정 › AI 에서 키를 먼저 넣어 주세요'); return C.openPrefs(); }
    if (busy[k]) return xSheet(k);
    if (navigator.onLine === false) return toast('인터넷에 연결되면 만들 수 있어요');
    if (!force && Math.round(C.spentMonth() * C.fxOf()) + RESERVE_WON > C.CAP_WON) return confirmBox('이번 달 상한에 닿았어요', `이번 달 AI에 쓴 금액이 ₩${C.CAP_WON.toLocaleString('ko-KR')}에 닿았어요. 그래도 이 기사 하나만 정리할까요? (약 50원)`, '그래도 만들기', () => runX(k, true));
    busy[k] = Date.now(); xSheet(k); render();
    try {
      const claude = c.provider !== 'gpt', model = claude ? opts(st()).model : C.modelOf(c);
      const input = `# 기사\n제목: ${x.t}\n매체: ${x.s}\n주소: ${x.u}${x.x ? '\n요약: ' + x.x : ''}${x.why ? '\n고른 이유: ' + x.why : ''}`;
      const sys = XSYS(String(c.about || '').trim().slice(0, 1500));
      const opt = { schema: XSCHEMA, effort: 'medium', max: 8000, ms: 180000, name: 'news_insight' };
      if (claude) opt.tools = [{ type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 2, max_content_tokens: 6000 }];
      const r = claude ? await C.callClaude(key, model, sys, input, false, opt) : await C.callGPT(key, model, sys, input + '\n(원문은 읽을 수 없어요. 제목 · 요약만으로 쓰고 read 는 false)', opt);
      let o; try { o = JSON.parse(r.text); } catch (e) { throw new C.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const tx = v => String(v || '').trim(), arr = v => (Array.isArray(v) ? v : []).map(tx).filter(Boolean);
      const res = { at: Date.now(), model: r.model, usage: r.usage, gist: tx(o.gist), points: arr(o.points).slice(0, 4), meaning: tx(o.meaning), actions: arr(o.actions).slice(0, 3), question: tx(o.question), read: !!o.read && claude, t: x.t, u: x.u };
      if (!res.gist) throw new C.AiErr('답이 비어 있었어요. 다시 해 주세요.');
      commit(() => { const u = C.logCost(D.getDay(D.today()), r, 'news'); res.usd = u == null ? null : Math.round(u * 1e6) / 1e6; }, { render: false });
      const all = Object.assign({}, xs(), { [k]: res }), keep = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 80);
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

  function prefsSheet() {
    const o = opts(st());
    const grp = c => `<div class="nw-kg"><span class="nw-kl">${esc(CAT_L[c])}</span><div class="chips">${o.kw.map((k, i) => k.c === c ? `<button type="button" class="chip nw-kw" data-act="nw-kw-del" data-i="${i}" aria-label="${esc(k.q)} 빼기">${esc(k.q)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>` : '').join('')}</div>
      <form class="nw-add" data-c="${c}"><input class="inp" name="q" maxlength="30" placeholder="키워드 더하기" autocomplete="off" enterkeyhint="done"><button class="btn btn--tint btn--sm" type="submit">더하기</button></form></div>`;
    openSheet(`${sheetHead('기사 설정', '관심 키워드는 Google 뉴스 검색으로 모아요')}
      <div class="stack nw-prefs">${['startup', 'economy'].map(grp).join('')}
        <div class="nw-tog"><span><b>AI가 꼭 읽을 기사 고르기</b><small class="muted">기사 제목만 Claude에 보내요 · 한 번에 약 40원 · 하루 2번 · 이번 달 상한 안에서</small></span><button type="button" class="sw" role="switch" aria-checked="${o.ai}" data-act="nw-ai" aria-label="AI가 꼭 읽을 기사 고르기"></button></div>
        <p class="nw-hint"><span>기사마다 'AI 인사이트'는 누를 때만 · 한 번에 약 50원</span></p>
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
    'nw-ai-x': el => { const k = el.dataset.k; if (xs()[k] || busy[k]) xSheet(k); else runX(k); },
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
