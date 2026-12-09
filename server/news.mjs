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

/* ---------- Claude 로 고르기 (dayai.mjs 와 같은 방식) ---------- */
const FALLBACK_OK = /^claude-(opus-5-5|opus-5|fable-5-2|fable-5-1|sonnet-5-5)$/;
async function ask(key, model, input) {
  const ws = env('ANTHROPIC_WORKSPACE_ID');
  const mk = bearer => new Anthropic(Object.assign(bearer ? { authToken: key, apiKey: null } : { apiKey: key }, { maxRetries: 3, timeout: 5 * 60 * 1000 }, ws ? { defaultHeaders: { 'anthropic-workspace-id': ws } } : {}));
  const params = { model, max_tokens: 8000, system: N.SYS(), messages: [{ role: 'user', content: input }], output_config: { effort: 'low', format: { type: 'json_schema', schema: N.SCHEMA } } };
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
  const feeds = N.feedsOf(o), order = { startup: 0, economy: 1, hot: 2 };
  feeds.sort((a, b) => order[a.c] - order[b.c] || (!!b.kw - !!a.kw));
  const res = await Promise.allSettled(feeds.map(fetchFeed));
  let raw = [], ok = 0; const fail = [];
  res.forEach((r, i) => { if (r.status === 'fulfilled') { ok++; raw = raw.concat(r.value); } else fail.push(feeds[i].kw ? 'Google 뉴스 검색' : feeds[i].n); });
  const items = N.pool(N.dedupe(raw), now);
  say(`${slot}: 피드 ${ok}/${feeds.length} · 기사 ${items.length}개${fail.length ? ' · 안 된 곳 ' + [...new Set(fail)].join(', ') : ''}`);
  if (!items.length) { say('모은 기사가 없어 저장하지 않음'); return 1; }

  // 2) 고르기
  let pick = null, meta = { by: 'rule' }, note = '';
  const month = slot.slice(0, 7), co = X.opts(state);
  const spentWon = X.spentMonth(state, ai, month) * co.fx;
  if (o.ai && !KEY) note = 'API 키가 없어 키워드로';
  else if (o.ai && spentWon + 60 > co.cap) note = '이번 달 상한이라 키워드로';
  else if (o.ai) {
    try {
      const t0 = Date.now(), r = await ask(KEY, o.model, N.buildInput(items, o));
      const usd = X.usdOf(r.model, r.usage);
      pick = r.obj; meta = { by: 'ai', model: r.model, usage: r.usage, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6 };
      say(`AI 고름 · ${r.model} · 읽은 양 ${r.usage.in} · 쓴 양 ${r.usage.out} 토큰 · ${Math.round((Date.now() - t0) / 1000)}초`);
    } catch (e) {
      note = 'AI가 잠시 안 돼 키워드로';
      say(`AI 실패 · ${e && e.status ? e.status + ' · ' : ''}${String(e && (e.message || e) || '').replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 200)}`);
    }
  }
  const out = Object.assign(N.assemble(items, pick), meta, { v: 1, at: now, slot, note, src: { ok, all: feeds.length, n: items.length } });
  // 비용 기록: 최근 120번(약 두 달)만
  out.hist = ((prev && prev.hist) || []).concat(meta.usd ? [{ at: now, usd: meta.usd }] : []).slice(-120);
  if (DRY) { say(`dry: 꼭 읽을 ${out.must.length} · 투자 ${out.g.startup.length} · 경제 ${out.g.economy.length} · 핫이슈 ${out.g.hot.length}`); return 0; }
  await col.doc(N.DOC).set({ v: 1, updatedAt: now, json: JSON.stringify(out) });
  say(`저장 · 꼭 읽을 ${out.must.length} · 투자 ${out.g.startup.length} · 경제 ${out.g.economy.length} · 핫이슈 ${out.g.hot.length}`);
  return 0;
}
main().then(c => process.exit(c), e => { say('실패 · ' + String(e && (e.message || e) || '').slice(0, 200)); process.exit(1); });
