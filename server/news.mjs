/* DAY BY DAY · 인사이트 탭 기사 모으기 — GitHub Actions 예약 실행이 부릅니다 (.github/workflows/news.yml · 매일 07:00 · 18:00 KST)
   하는 일: 언론사 RSS + Google 뉴스 검색 RSS 에서 제목 · 요약 한두 줄 · 링크만 받아 → (켜져 있으면) 제목 목록만 Claude 에 보내
            '꼭 읽을 5개' + 비율(투자 6 : 경제 3 : 핫이슈 1) 10개를 고르고 → users/<uid>/docs/ai-news 에 저장
   · 같은 차례(오전 · 저녁)에 이미 만들었으면 건너뛰어요 (재시도 실행이 여러 번 돌아도 한 번만). --force 로만 다시
   · API 키가 없거나, 앱에서 AI 고르기를 껐거나, 이번 달 상한(DAY OPEN · CLOSE 와 같은 상한)에 닿으면 규칙(키워드 · 최신순)으로만 골라요
   · 공개 저장소라 실행 로그도 공개 → 상태 한 줄만 출력 (기사 제목 · 키워드는 출력하지 않음)
   필요한 비밀값: FIREBASE_SERVICE_ACCOUNT · DBD_UID · (AI 고르기) ANTHROPIC_API_KEY · (선택) ANTHROPIC_WORKSPACE_ID
   직접 실행: node news.mjs [--force] [--dry] (--dry: 저장하지 않고 개수만 출력) */
process.env.TZ = 'Asia/Seoul';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const here = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
for (const f of ['bible.js', 'data.js', 'dayai.js', 'news.js']) vm.runInThisContext(fs.readFileSync(path.join(here, '..', 'js', f), 'utf8'), { filename: f });
const D = globalThis.DBD, X = globalThis.DAYAI, N = globalThis.NEWS;

const argv = process.argv.slice(2), FORCE = argv.includes('--force'), DRY = argv.includes('--dry');
const say = m => console.log(`[news] ${m}`);
const env = k => (process.env[k] || '').trim();
const pj = v => { try { return JSON.parse(v); } catch (e) { return null; } };

/* ---------- 피드 받기 ---------- */
async function fetchFeed(f) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch(f.u, { signal: ac.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; DayByDayReader/1.0; personal RSS reader)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const items = N.parse(await r.text(), f);
    if (!items.length) throw new Error('기사 없음');
    return items;
  } finally { clearTimeout(to); }
}

/* ---------- 썸네일: 보여 줄 기사만 대표 이미지(og:image)를 찾아요 ----------
   · Google 뉴스 링크는 원래 기사 주소로 풀어서(열 때도 언론사로 바로) 그 페이지의 og:image 를 읽어요
   · 이미지 파일은 받지 않고 주소만 저장 (화면은 언론사 서버의 이미지를 그대로 보여 줌). 못 찾으면 앱이 매체 이름 칸으로 대신해요 */
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
async function getText(u, opt = {}, ms = 7000, max = 400000) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(u, Object.assign({ signal: ac.signal, redirect: 'follow', headers: Object.assign({ 'user-agent': UA, 'accept-language': 'ko-KR,ko;q=0.9' }, opt.headers || {}) }, opt));
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.code = r.status; throw e; }
    // 머리(head)만 있으면 돼서 앞부분만 읽어요
    const rd = r.body.getReader(), dec = new TextDecoder(); let s = '';
    while (s.length < max) { const { done, value } = await rd.read(); if (done) break; s += dec.decode(value, { stream: true }); if (/<\/head>/i.test(s) && !opt.full) break; }
    try { await rd.cancel(); } catch (e) { }
    return { text: s, url: r.url };
  } finally { clearTimeout(to); }
}
async function gnDecode(u) {
  const id = (/news\.google\.com\/(?:rss\/)?articles\/([^?/#]+)/.exec(u) || [])[1];
  if (!id) return '';
  try {   // 예전 형식: id 안에 주소가 들어 있음 (v146: 길이 표시를 읽어 정확히 그 길이만 · 글자 패턴으로 잘라 내다 다른 기사 주소가 되던 문제)
    const buf = Buffer.from(id.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    for (let i = 0; i < buf.length - 2; i++) {
      if (buf[i] !== 0x22) continue;   // 문자열 칸(필드 4)
      let len = 0, sh = 0, j = i + 1;
      while (j < buf.length && sh < 21) { const b = buf[j++]; len |= (b & 0x7f) << sh; sh += 7; if (!(b & 0x80)) break; }
      if (!len || j + len > buf.length) continue;
      const u = buf.subarray(j, j + len).toString('utf8');
      if (/^https?:\/\/[^\s]+$/.test(u) && !/^https?:\/\/news\.google/.test(u) && !u.includes('\uFFFD')) return u;
    }
  } catch (e) { }
  const pg = await getText(`https://news.google.com/rss/articles/${id}`, { full: true }, 7000, 300000);
  const sg = (/data-n-a-sg="([^"]+)"/.exec(pg.text) || [])[1], ts = (/data-n-a-ts="([^"]+)"/.exec(pg.text) || [])[1];
  if (!sg || !ts) return '';
  const req = [[['Fbv4je', JSON.stringify(['garturlreq', [['X', 'X', ['X', 'X'], null, null, 1, 1, 'US:en', null, 1, null, null, null, null, null, 0, 1], 'X', 'X', 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0], id, +ts, sg]), null, 'generic']]];
  const r = await getText('https://news.google.com/_/DotsSplashUi/data/batchexecute', { method: 'POST', full: true, headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'f.req=' + encodeURIComponent(JSON.stringify(req)) }, 7000, 200000);
  const part = r.text.split('\n\n')[1]; if (!part) return '';
  const url = JSON.parse(JSON.parse(part)[0][2])[1];
  return /^https?:\/\//.test(url) ? url : '';
}
// 왜 못 찾았는지 세어 로그에 남겨요 (gn: Google 뉴스 주소 풀기 실패 · page: 기사 페이지 못 받음 · meta: og:image 없음)
const why = { gn: 0, page: 0, meta: 0, http: {}, wall: 0, mis: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let gnGate = Promise.resolve();
// Google 은 한꺼번에 부르면 막아요 → Google 뉴스 주소 풀기는 한 번에 하나씩, 0.4초 간격 · 한 번 더 시도
const gnOne = u => { const p = gnGate.then(async () => { for (let t = 0; t < 2; t++) { try { const r = await gnDecode(u); if (r) return r; } catch (e) { } await sleep(800); } return ''; }); gnGate = p.then(() => sleep(400)); return p; };
async function enrich(x) {
  const gnU = /news\.google\.com/.test(x.u) ? x.u : '';
  if (gnU) { const real = await gnOne(x.u); if (!real) { why.gn++; return false; } x.u = real; }
  // 이미지가 있어도 페이지는 열어 봐요: 막힌 기사(차단 · 로봇 확인 · 구독 벽) 거르기
  if (N.walled(x)) { x.blk = true; why.wall++; return false; }
  let pg;
  try { pg = await getText(x.u); } catch (e) {
    if (N.isWall(e && e.code, '')) { x.blk = true; why.wall++; return false; }
    why.page++; const k = String(e && e.message || e).slice(0, 12); why.http[k] = (why.http[k] || 0) + 1; return !!x.i;
  }
  if (N.isWall(200, pg.text)) { x.blk = true; why.wall++; return false; }
  // 제목-링크 검증 (v146): 열린 페이지가 다른 기사면 Google 뉴스 링크로 되돌리고(브라우저에서 바르게 열림) 그 페이지 이미지는 쓰지 않아요
  const pt = N.pageTitle(pg.text), sim = pt ? N.titleSim(x.o || x.t, pt) : 1;
  if (sim < 0.45) {
    why.mis++;
    if (gnU) { x.u = gnU; return !!x.i; }
    x.bad = true; return false;   // 매체 피드인데 다른 기사로 열림 → 목록에서 빼요
  }
  if (x.i) return true;
  const i = N.ogImage(pg.text, pg.url);
  if (i) x.i = i; else why.meta++;
  return !!i;
}
async function thumbs(out) {
  const list = out.must.concat(...N.CATS.map(([c]) => out.g[c]), ...N.CATS.map(([c]) => (out.more[c] || []).slice(0, 8)));
  let k = 0, got = 0;
  const work = async () => { while (k < list.length) { const x = list[k++]; if (await enrich(x)) got++; } };
  await Promise.all(Array.from({ length: 8 }, work));
  return { got, n: list.length, has: list.filter(x => x.i).length, why };
}

/* ---------- Claude 로 고르기 (dayai.mjs 와 같은 방식) ---------- */
const FALLBACK_OK = /^claude-(opus-5-5|opus-5|fable-5-2|fable-5-1|sonnet-5-5)$/;
async function ask(key, model, input, system) {
  const ws = env('ANTHROPIC_WORKSPACE_ID');
  const mk = bearer => new Anthropic(Object.assign(bearer ? { authToken: key, apiKey: null } : { apiKey: key }, { maxRetries: 3, timeout: 5 * 60 * 1000 }, ws ? { defaultHeaders: { 'anthropic-workspace-id': ws } } : {}));
  const params = { model, max_tokens: 8000, system, messages: [{ role: 'user', content: input }], output_config: { effort: 'low', format: { type: 'json_schema', schema: N.SCHEMA } } };
  const run = c => FALLBACK_OK.test(model) ? c.beta.messages.stream(Object.assign({}, params, { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })).finalMessage() : c.messages.stream(params).finalMessage();
  let msg;
  try { msg = await run(mk(false)); }
  catch (e) { if (e && e.status === 401) msg = await run(mk(true)); else throw e; }
  if (msg.stop_reason === 'refusal') throw new Error('AI가 답하지 않았어요(refusal)');
  if (msg.stop_reason === 'max_tokens') throw new Error('답이 길어 끊겼어요(max_tokens)');
  const text = (msg.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  return { obj: JSON.parse(text), model: msg.model || model, usage: { in: (msg.usage && msg.usage.input_tokens) || 0, out: (msg.usage && msg.usage.output_tokens) || 0 } };
}

async function main() {
  const SA = pj(env('FIREBASE_SERVICE_ACCOUNT')), UID = env('DBD_UID'), KEY = env('ANTHROPIC_API_KEY');
  if (!SA || !UID) { say('FIREBASE_SERVICE_ACCOUNT · DBD_UID 비밀값이 없어 건너뜀'); return 0; }
  initializeApp({ credential: cert(SA) });
  const db = getFirestore(), col = db.collection('users').doc(UID).collection('docs');

  // 기록 · 설정 읽기 (키워드 · AI 켜짐 · 이번 달 상한 계산용)
  const snap = await col.get(), docs = {};
  snap.forEach(d => { docs[d.id] = d.data(); });
  if (!docs.core) { say('core 문서가 없어요 (DBD_UID 확인)'); return 1; }
  const s = pj(docs.core.json); s.days = {};
  const ai = {};
  for (const k in docs) {
    const j = typeof docs[k].json === 'string' ? pj(docs[k].json) : null; if (!j) continue;
    if (k.startsWith('m-')) Object.assign(s.days, j);
    else if (/^ai-\d{4}-\d{2}$/.test(k) || k === N.DOC) ai[k] = j;
  }
  const state = D.migrate(s); D.Store.state = state;
  const o = N.opts(state), prev = ai[N.DOC] || null, now = Date.now(), slot = N.slotOf(now);
  if (prev && prev.slot === slot && !FORCE) { say(`${slot}: 이미 있음`); return 0; }

  // 1) 기사 모으기 — 스타트업 → 경제 → 핫이슈 순으로 넣어 겹치면 앞 분류로
  const feeds = N.feedsOf(o), order = Object.fromEntries(N.CATS.map((c, i) => [c[0], i]));
  feeds.sort((a, b) => order[a.c] - order[b.c] || (!!b.kw - !!a.kw));
  // Google 뉴스 피드는 한꺼번에 부르면 막혀서 0.3초 간격으로 차례로 · 실패하면 한 번 더
  const retry = async f => { try { return await fetchFeed(f); } catch (e) { await sleep(1500); return fetchFeed(f); } };
  let gate = Promise.resolve();
  const res = await Promise.allSettled(feeds.map(f => { if (!/news\.google\.com/.test(f.u)) return retry(f); const p = gate.then(() => retry(f)); gate = p.catch(() => { }).then(() => sleep(300)); return p; }));
  let raw = [], ok = 0; const fail = [];
  res.forEach((r, i) => { if (r.status === 'fulfilled') { ok++; raw = raw.concat(r.value); } else fail.push(feeds[i].kw ? 'Google 뉴스 검색' : feeds[i].n); });
  const items = N.pool(N.dedupe(raw), now, prev);
  say(`${slot}: 피드 ${ok}/${feeds.length} · 기사 ${items.length}개${fail.length ? ' · 안 된 곳 ' + [...new Set(fail)].join(', ') : ''}`);
  if (!items.length) { say('모은 기사가 없어 저장하지 않음'); return 1; }

  // 2) 고르기
  let pick = null, meta = { by: 'rule' }, note = '';
  const month = slot.slice(0, 7), co = X.opts(state);
  const spentWon = X.spentMonth(state, ai, month) * co.fx;
  if (o.ai && !KEY) note = 'API 키가 없어 키워드로';
  else if (o.ai && spentWon + 90 > co.cap) note = '이번 달 상한이라 키워드로';
  else if (o.ai) {
    try {
      const t0 = Date.now(), r = await ask(KEY, o.model, N.buildInput(items, o, prev), N.SYS(o, slot.slice(-2)));
      const usd = X.usdOf(r.model, r.usage);
      pick = r.obj; meta = { by: 'ai', model: r.model, usage: r.usage, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6 };
      say(`AI 고름 · ${r.model} · 읽은 양 ${r.usage.in} · 쓴 양 ${r.usage.out} 토큰 · ${Math.round((Date.now() - t0) / 1000)}초`);
    } catch (e) {
      note = 'AI가 잠시 안 돼 키워드로';
      say(`AI 실패 · ${e && e.status ? e.status + ' · ' : ''}${String(e && (e.message || e) || '').replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 200)}`);
    }
  }
  if (note) say(`AI 건너뜀 · ${note}${/상한/.test(note) ? ` (이번 달 ${Math.round(spentWon).toLocaleString('ko-KR')}원 / 상한 ${co.cap.toLocaleString('ko-KR')}원)` : ''}`);
  const out = Object.assign(N.assemble(items, pick), meta, { v: 1, at: now, slot, note, src: { ok, all: feeds.length, n: items.length } });
  out.seen = [...new Set(out.seen.concat((prev && prev.seen) || []))].slice(0, 240);   // 최근 몇 번 브리핑에 나온 기사는 다시 넣지 않아요
  const th = await thumbs(out);
  // 다른 기사로 열리는 매체 피드 기사는 빼요(막힌 기사처럼 처리하되 막힌 곳으로 기억하진 않음)
  const dropBad = a => (a || []).filter(x => !x.bad);
  out.must = dropBad(out.must); N.CATS.forEach(([c]) => { out.g[c] = dropBad(out.g[c]); out.more[c] = dropBad(out.more[c]); });
  const cut = N.prune(out, now, prev && prev.blk);
  say(`막힌 기사 ${cut}개 뺌 · 기억한 막힌 곳 ${Object.keys((out.blk && out.blk.h) || {}).length}`);
  say(`썸네일 ${th.has}/${th.n} · 못 찾은 이유 Google주소 ${why.gn} · 페이지 ${why.page} ${JSON.stringify(why.http)} · og없음 ${why.meta} · 제목 안 맞는 링크 ${why.mis}`);
  // 비용 기록: 최근 120번(약 두 달)만
  out.hist = ((prev && prev.hist) || []).concat(meta.usd ? [{ at: now, usd: meta.usd }] : []).slice(-120);
  if (DRY) { say(`dry: 꼭 읽을 ${out.must.length} · ` + N.CATS.map(([c]) => c + ' ' + out.g[c].length).join(' · ')); return 0; }
  await col.doc(N.DOC).set({ v: 1, updatedAt: now, json: JSON.stringify(out) });
  // 날짜별 보관 (v147): 이번 것 + (아직 없으면) 직전 것. 60일 지난 보관본은 지워요
  const arc = {}, put = r => { if (!r || !r.slot || !r.g) return; const d = r.slot.slice(0, 10), id = N.DDOC(d); arc[id] = arc[id] || (docs[id] && pj(docs[id].json)) || {}; if (r !== out && arc[id][r.slot.slice(-2)]) return; arc[id][r.slot.slice(-2)] = N.archived(r); };
  put(prev); put(out);
  for (const id in arc) await col.doc(id).set({ v: 1, updatedAt: Date.now(), json: JSON.stringify(arc[id]) });
  const old = new Date(now + 9 * 36e5 - 60 * 864e5).toISOString().slice(0, 10);
  for (const id in docs) if (id.startsWith('ai-newsd-') && id.slice(9) < old) await col.doc(id).delete();
  say(`저장 · 꼭 읽을 ${out.must.length} · ` + N.CATS.map(([c]) => c + ' ' + out.g[c].length).join(' · '));
  return 0;
}
main().then(c => process.exit(c), e => { say('실패 · ' + String(e && (e.message || e) || '').slice(0, 200)); process.exit(1); });
