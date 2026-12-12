/* DAY BY DAY · DAY OPEN(06:00) · DAY CLOSE(23:00) 자동 생성 — GitHub Actions 예약 실행이 부릅니다 (.github/workflows/dayai.yml)
   하는 일: Firestore 에서 기록을 읽어 → 앱과 같은 엔진(js/dayai.js)으로 보낼 글을 만들고 → Claude 를 부르고 → 결과를 users/<uid>/docs/ai-YYYY-MM 에 저장
   · 같은 날짜 · 같은 종류가 이미 있으면 부르지 않아요 (재시도 실행이 여러 번 돌아도 한 번만 생성). --force 로만 다시 만들어요
   · 앱 설정의 'DAY OPEN · CLOSE' 가 꺼져 있거나, 이번 달 쓴 금액이 상한(기본 2만 원 · 올린 달만 3만 원)에 닿았으면 부르지 않아요
   · 이 저장소는 공개라서 실행 기록(로그)도 공개돼요 → 기록 내용 · 결과 글은 절대 출력하지 않고, 상태 한 줄만 남겨요
   필요한 비밀값(Secrets): ANTHROPIC_API_KEY · FIREBASE_SERVICE_ACCOUNT(서비스 계정 JSON 전체) · DBD_UID(앱 설정에 보이는 내 계정 ID) · (선택) ANTHROPIC_WORKSPACE_ID
   직접 실행: node dayai.mjs --type auto|open|close [--date YYYY-MM-DD] [--force] */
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
const D = globalThis.DBD, X = globalThis.DAYAI;

const argv = process.argv.slice(2), arg = k => { const i = argv.indexOf('--' + k); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : null; };
const FORCE = !!arg('force');
const say = m => console.log(`[dayai] ${m}`);   // 상태만. 기록 · 결과 글은 출력 금지 (공개 로그)

function need(k) { const v = (process.env[k] || '').trim(); if (!v) { say(`비밀값 ${k} 이(가) 없어요. README 의 'DAY OPEN · CLOSE 서버 설정'을 따라 넣어 주세요.`); process.exit(1); } return v; }
const KEY = need('ANTHROPIC_API_KEY'), UID = need('DBD_UID');
let SA; try { SA = JSON.parse(need('FIREBASE_SERVICE_ACCOUNT')); } catch (e) { say('FIREBASE_SERVICE_ACCOUNT 가 JSON 이 아니에요. 서비스 계정 키 파일 내용을 통째로 넣어 주세요.'); process.exit(1); }
initializeApp({ credential: cert(SA) });
const db = getFirestore();
const col = db.collection('users').doc(UID).collection('docs');
const pj = v => { try { return JSON.parse(v); } catch (e) { return null; } };

async function load() {
  const snap = await col.get(), docs = {};
  snap.forEach(d => { docs[d.id] = d.data(); });
  if (!docs.core) throw new Error('core 문서가 없어요 (DBD_UID 가 앱의 계정 ID 와 같은지 확인)');
  const s = pj(docs.core.json); s.days = {}; s.talks = [];
  const ai = {};
  for (const k in docs) {
    const j = typeof docs[k].json === 'string' ? pj(docs[k].json) : null; if (!j) continue;
    if (k.startsWith('m-')) Object.assign(s.days, j);
    else if (k.startsWith('t-')) s.talks.push(...j);
    else if (/^ai-\d{4}-\d{2}$/.test(k) || k === X.FB || k === 'ai-news') ai[k] = j;   // ai-fb: 사용자 평가 (다음 글에 반영) · ai-news: 기사 고르기 비용도 이번 달 상한에
  }
  const state = D.migrate(s); D.Store.state = state;
  return { s: state, ai, mem: docs[X.MEM] ? pj(docs[X.MEM].json) : null, run: docs[X.RUN] ? pj(docs[X.RUN].json) || {} : {} };
}

const FALLBACK_OK = /^claude-(opus-5-5|opus-5|fable-5-2|fable-5-1|sonnet-5-5)$/;
// v145: 먼저 일괄 처리(Message Batches · 같은 모델 · 같은 지시문 · 금액 절반)로 보내고, BATCH_WAIT 분 안에 끝나지 않으면
// 취소한 뒤 그사이 끝난 결과가 있으면 그걸 쓰고(두 번 내지 않게), 없으면 예전처럼 바로 부르기로 만들어요. 품질은 같아요.
const BATCH_WAIT = 18;   // 분. 작업 제한 시간(dayai.yml timeout-minutes)보다 넉넉히 짧게
const sleep = ms => new Promise(r => setTimeout(r, ms));
const usageOf = msg => {
  const u = msg.usage || {}, usage = { in: u.input_tokens || 0, out: u.output_tokens || 0 };
  if (u.cache_creation_input_tokens) usage.cw = u.cache_creation_input_tokens; if (u.cache_read_input_tokens) usage.cr = u.cache_read_input_tokens;   // v143: 캐시 입력도 금액에
  return usage;
};
function client(bearer) {
  const ws = (process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
  return new Anthropic(Object.assign(bearer ? { authToken: KEY, apiKey: null } : { apiKey: KEY }, { maxRetries: 3, timeout: 15 * 60 * 1000 }, ws ? { defaultHeaders: { 'anthropic-workspace-id': ws } } : {}));
}
function finish(msg, model, batch) {
  if (msg.stop_reason === 'refusal') throw Object.assign(new Error('AI가 이번 요청에 답하지 않았어요(refusal)'), { refusal: true });
  if (msg.stop_reason === 'max_tokens') throw new Error('답이 길어 끊겼어요(max_tokens)');
  const text = (msg.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  const usage = usageOf(msg); if (batch) usage.batch = 1;   // 일괄 처리 = 단가 절반 (X.usdOf 가 반영)
  return { obj: JSON.parse(text), model: msg.model || model, usage };
}
async function viaBatch(c, params, onWait) {
  const t0 = Date.now();
  const b = await c.messages.batches.create({ requests: [{ custom_id: 'day', params }] });
  await onWait(b.id);
  let st = b, cut = false;
  while (st.processing_status !== 'ended') {
    if (!cut && Date.now() - t0 > BATCH_WAIT * 60e3) { cut = true; try { await c.messages.batches.cancel(b.id); } catch (e) { } }   // 취소 중에도 끝난 건 결과로 와요
    await sleep(15000);
    st = await c.messages.batches.retrieve(b.id);
  }
  for await (const r of await c.messages.batches.results(b.id)) {
    if (r.custom_id !== 'day') continue;
    say(`일괄 처리 ${r.result.type} · ${Math.round((Date.now() - t0) / 1000)}초`);
    if (r.result.type === 'succeeded') return r.result.message;
  }
  return null;
}
async function ask(model, effort, type, input, onWait) {
  const params = { model, max_tokens: 32000, system: X.SYS(type), messages: [{ role: 'user', content: input }], output_config: { effort, format: { type: 'json_schema', schema: X.SCHEMA[type] } } };
  let c = client(false);
  if (process.env.DBD_NO_BATCH !== '1') {
    try {
      let msg;
      try { msg = await viaBatch(c, params, onWait); }
      catch (e) { if (e && e.status === 401) { c = client(true); msg = await viaBatch(c, params, onWait); } else throw e; }
      if (msg) return finish(msg, model, true);
    } catch (e) {
      if (!e.refusal && !(e instanceof SyntaxError) && !/max_tokens/.test(e.message || '')) say(`일괄 처리 안 됨 · 바로 부르기로 · ${e && e.status ? e.status + ' · ' : ''}${String(e && e.message || '').replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 120)}`);
      else say('일괄 처리 결과를 못 써서 바로 부르기로');
    }
  }
  const run = cl => FALLBACK_OK.test(model) ? cl.beta.messages.stream(Object.assign({}, params, { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })).finalMessage() : cl.messages.stream(params).finalMessage();
  let msg;
  try { msg = await run(client(false)); }
  catch (e) { if (e && e.status === 401) msg = await run(client(true)); else throw e; }   // 콘솔 개인 키는 Bearer 로만 받는 경우가 있어요 (앱도 같은 순서)
  return finish(msg, model, false);
}

async function status(type, o) {
  const ref = col.doc(X.RUN);
  await db.runTransaction(async tr => {
    const cur = await tr.get(ref), j = (cur.exists && pj(cur.data().json)) || {};
    j[type] = Object.assign({ at: Date.now() }, o);
    tr.set(ref, { v: 1, updatedAt: Date.now(), json: JSON.stringify(j) });
  });
}

// 한 건 만들기. 반환: 'made' | 'exists' | 'skip'
async function make(type, date, why) {
  const { s, ai, mem } = await load(), o = X.opts(s), z = X.seoul();
  if (!o.on && !FORCE) { say(`${type} ${date}: 앱 설정에서 꺼져 있어 건너뜀`); await status(type, { date, ok: false, code: 'off', msg: '앱 설정에서 꺼져 있음' }); return 'skip'; }
  if (s.meta.sample) { say(`${type} ${date}: 예시 데이터라 건너뜀`); return 'skip'; }
  if (o.since && date < o.since && !FORCE) { say(`${type} ${date}: 켜기 전 날짜라 건너뜀`); return 'skip'; }
  if (X.get(ai, date, type) && !FORCE) { say(`${type} ${date}: 이미 있음`); return 'exists'; }
  const spent = X.spentMonth(s, ai, date.slice(0, 7)) * o.fx;
  if (spent + X.RESERVE(o.model) > o.cap && !FORCE) { say(`${type} ${date}: 이번 달 상한(₩${o.cap}) 도달 · 건너뜀`); await status(type, { date, ok: false, code: 'cap', msg: `이번 달 쓴 금액이 상한 ₩${o.cap.toLocaleString('ko-KR')}에 닿아 멈췄어요` }); return 'skip'; }
  const input = X.buildInput(s, date, type, { ai, mem, now: date === z.date ? z.hm : (type === 'open' ? '06:00' : '23:00') });
  if (!input) return 'skip';
  const t0 = Date.now();
  // 일괄 처리를 기다리는 동안 앱이 같은 글을 또 만들지 않게(비용 두 번) 'busy' 로 표시해 둬요
  const r = await ask(o.model, o.effort, type, input, id => status(type, { date, ok: true, code: 'busy', msg: '일괄 처리로 만드는 중' }));
  const usd = X.usdOf(r.model, r.usage);
  const res = X.normalize(type, r.obj, { at: Date.now(), provider: 'claude', model: r.model, usage: r.usage, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6, by: 'server', trigger: why, ctx: String(s.settings.ai && s.settings.ai.about || '').trim().length });
  if (type === 'close') X.fixWord(s, date, res);   // 말씀 본문: 직접 옮겨 적은 글로 (v123)
  const mref = col.doc(X.monthDoc(date)), memRef = col.doc(X.MEM);
  let wrote = true;
  await db.runTransaction(async tr => {
    const cur = await tr.get(mref), mj = (cur.exists && pj(cur.data().json)) || {};
    const memDoc = type === 'close' ? await tr.get(memRef) : null;
    if (mj[date] && mj[date][type] && !FORCE) { wrote = false; return; }   // 그새 앱이 만들었으면 그대로 둠
    tr.set(mref, { v: 1, updatedAt: Date.now(), json: JSON.stringify(X.put(mj, date, type, res)) });
    if (type === 'close') { const m0 = (memDoc && memDoc.exists && pj(memDoc.data().json)) || null; tr.set(memRef, { v: 1, updatedAt: Date.now(), json: JSON.stringify(X.applyMemory(m0, date, res)) }); }
  });
  const sec = Math.round((Date.now() - t0) / 1000);
  say(`${type} ${date}: ${wrote ? '만듦' : '그새 앱에서 만들어져 버림'} · ${r.model} · 읽은 양 ${r.usage.in} · 쓴 양 ${r.usage.out} 토큰 · ${sec}초`);
  await status(type, { date, ok: true, code: wrote ? 'made' : 'exists', model: r.model, usd: res.usd, sec });
  return wrote ? 'made' : 'exists';
}

async function main() {
  let type = arg('type') || 'auto', date = arg('date');
  if (type === true) type = 'auto';
  const plan = [];
  if (type === 'auto') {
    const d = X.due();
    // 아침 차례인데 어젯밤 CLOSE 가 없으면 (어젯밤 실행이 실패했을 때) 먼저 만들어 OPEN 이 이어 받게
    if (d.type === 'open') plan.push(['close', D.addDays(d.date, -1), 'catch-up']);
    plan.push([d.type, d.date, 'auto']);
  } else plan.push([type, date && date !== true ? date : X.due().date, 'manual']);
  let fail = 0;
  for (const [t, dt, why] of plan) {
    try { await make(t, dt, why); }
    catch (e) {
      fail++;
      const msg = String(e && (e.message || e) || '').replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 300);
      say(`${t} ${dt}: 실패 · ${e && e.status ? e.status + ' · ' : ''}${msg}`);
      try { await status(t, { date: dt, ok: false, code: 'error', msg: (e && e.status ? e.status + ' · ' : '') + msg }); } catch (e2) { }
    }
  }
  process.exit(fail ? 1 : 0);
}
main();
