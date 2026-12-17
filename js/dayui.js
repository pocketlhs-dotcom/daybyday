/* DAY BY DAY · DAY OPEN · DAY CLOSE 화면 (v92)
   · 오늘 화면 맨 위 카드: DAY OPEN(06:00) · DAY CLOSE(23:00) 두 줄. 만든 글은 제목 · 한 줄, 아직이면 언제 만들어지는지 → 누르면 자세히(시트)
   · 자동 생성은 서버(GitHub Actions · server/dayai.mjs)가 해요. 서버 결과가 늦으면(또는 서버를 아직 설정하지 않았으면) 앱을 열 때 이 기기의 키로 대신 만들어요
   · 결과 · 장기 기억은 Store.ai(ai-YYYY-MM · ai-mem)에. 금액은 그날 aiLog 에 한 번만 옮겨 적어 비용 화면 · 이번 달 합계가 그대로 동작해요
   · 엔진(보낼 글 · 지시문 · 답 모양 · 기억)은 js/dayai.js — 서버와 같은 파일 */
(function () {
  const { D, S, st, acts, esc, $, dateLabel, commit, render, openSheet, closeSheet, sheetHead, confirmBox, toast } = A;
  const C = A.aiCore, X = window.DAYAI;
  if (!C || !X) return;
  const DY = A.DY = { busy: null, err: {}, tried: {} };
  const cfg = () => C.cfg();
  const opts = () => X.opts(st());
  A.dayOn = () => { const c = cfg(); return !!(c.on && c.dayai); };
  const res = (date, type) => X.get(S.ai, date, type);
  const mem = () => S.ai[X.MEM] || null;
  const runInfo = () => S.ai[X.RUN] || null;
  // 서버가 최근 3일 안에 돌았으면 '서버 있음' → 정해진 시각 뒤 45분은 서버를 기다렸다가 앱이 대신 만들어요
  const serverLive = () => { const r = runInfo(); return !!r && ['open', 'close'].some(t => r[t] && r[t].at > Date.now() - 3 * 864e5); };
  const GRACE = 45;
  // v145: 서버가 일괄 처리로 만드는 중이면(최대 약 20분) 앱이 같은 글을 또 만들지 않아요 (비용 두 번 방지)
  const srvBusy = (t, dt) => { const r = runInfo(), x = r && r[t]; return !!x && x.code === 'busy' && x.date === dt && x.at > Date.now() - 40 * 60e3; };
  // 서울 시각 → 실제 시각(ms)
  const seoulAt = (date, min) => { const [y, m, d] = date.split('-').map(Number); return Date.UTC(y, m - 1, d, 0, min) - 9 * 3600e3; };
  const dueAt = (date, type) => seoulAt(date, X.AT[type]);
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  // 'DEC 08 · AM 06:00' (서울 시각)
  function stamp(ts, timeOnly) {
    const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h12' }).formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; });
    const tm = `${String(p.dayPeriod || '').toUpperCase()} ${D.pad(+p.hour)}:${p.minute}`;
    return timeOnly ? tm : `${MON[+p.month - 1]} ${p.day} · ${tm}`;
  }
  const ICO = {
    open: '<svg class="dc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 11.5h13M4.5 11.5a3.5 3.5 0 0 1 7 0M8 3v2.5M3.2 5.7l1.5 1.5M12.8 5.7l-1.5 1.5"/></svg>',
    close: '<svg class="dc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6z"/></svg>'
  };
  const WHEN = { open: '오전 6시', close: '오후 11시' };
  // 만들어지기까지 남은 시간: '9시간 57분 12초 남음' · 1시간 안이면 '57분 12초 남음' (1초마다 바뀌고, 0이 되면 카드를 다시 그려요)
  const p2 = n => String(n).padStart(2, '0');
  function left(at) { const s = Math.max(0, Math.ceil((at - Date.now()) / 1000)); const h = Math.floor(s / 3600); return `${h ? h + '시간 ' : ''}${p2(Math.floor(s / 60) % 60)}분 ${p2(s % 60)}초 남음`; }
  setInterval(() => {
    if (document.hidden) return;
    let done = false;
    document.querySelectorAll('[data-dc-due]').forEach(el => { const at = +el.dataset.dcDue; el.textContent = left(at); if (Date.now() >= at) done = true; });
    if (done) { render(); setTimeout(tick, 0); }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) document.querySelectorAll('[data-dc-due]').forEach(el => { el.textContent = left(+el.dataset.dcDue); }); });

  /* ---------- 서버 결과를 앱 기록에 맞추기 ----------
     · 금액: 결과마다 한 번만 그날 aiLog 에 { kind:'open'|'close', ref } 로 → 비용 화면 · 이번 달 합계 · 남은 잔액이 그대로 셈
     · 오늘 DAY OPEN 의 회고 질문 9개를 오늘의 질문으로 (이미 고르거나 답한 탭은 그대로) */
  let absorbing = false;
  function absorb() {
    if (absorbing) return;
    const s = st(), todo = [];
    Object.keys(S.ai).filter(k => /^ai-\d{4}-\d{2}$/.test(k)).forEach(mk => {
      const mj = S.ai[mk] || {};
      Object.keys(mj).forEach(date => ['open', 'close'].forEach(type => {
        const r = mj[date] && mj[date][type]; if (!r || !r.at) return;
        const ref = X.refId(date, type, r), d = s.days[date];
        if (!(d && (d.aiLog || []).some(x => x.ref === ref))) todo.push([date, type, r, ref]);
      }));
    });
    const T = D.today(), o = res(T, 'open'), qref = o && X.refId(T, 'open', o);
    const qsNeed = o && (o.qs || []).length && cfg().on && !(s.days[T] && s.days[T].dayQsRef === qref);
    if (!todo.length && !qsNeed) return;
    absorbing = true;
    setTimeout(() => {
      try {
        commit(() => {
          todo.forEach(([date, type, r, ref]) => { const d = D.getDay(date); if ((d.aiLog || []).some(x => x.ref === ref)) return; d.aiLog = (d.aiLog || []).concat([{ at: r.at, kind: type, model: r.model, in: r.usage && r.usage.in || 0, out: r.usage && r.usage.out || 0, usd: r.usd == null ? null : r.usd, ref }]).slice(-100); });
          if (qsNeed) { const d = D.getDay(T); C.setQs(d, o.qs, o.at); d.dayQsRef = qref; }
        });
      } finally { absorbing = false; }
    }, 0);
  }

  /* ---------- 만들기 (앱에서: 서버가 늦을 때 · 직접 재생성) ---------- */
  const overCap = () => { const o = opts(); return X.spentMonth(st(), S.ai, D.today().slice(0, 7)) * o.fx + X.RESERVE(o.model) > o.cap; };
  function triedKey(k) { try { const o = JSON.parse(localStorage.getItem('dbd-day-tried') || '{}'); return o[k]; } catch (e) { return 0; } }
  function markTried(k) { try { const o = JSON.parse(localStorage.getItem('dbd-day-tried') || '{}'); o[k] = Date.now(); Object.keys(o).forEach(x => { if (o[x] < Date.now() - 4 * 864e5) delete o[x]; }); localStorage.setItem('dbd-day-tried', JSON.stringify(o)); } catch (e) { } }
  // 지금 만들 차례인데 없는 것 (아침엔 어젯밤 CLOSE 가 없으면 먼저)
  function pending() {
    const d = X.due(), o = opts(), list = d.type === 'open' ? [['close', D.addDays(d.date, -1)], ['open', d.date]] : [['close', d.date]];
    return list.filter(([t, dt]) => !res(dt, t) && !(o.since && dt < o.since));
  }
  function tick() {
    if (!A.dayOn() || DY.busy || document.hidden || st().meta.sample) return;
    const c = cfg(); if (!C.getKey(c.provider)) return;
    const settling = Date.now() - (A.AI && A.AI.boot || 0) < 3500 || S.status === 'busy';
    if (settling) { setTimeout(tick, 1500); return; }
    const wait = serverLive() ? GRACE * 60e3 : 0;
    for (const [t, dt] of pending()) {
      if (Date.now() < dueAt(dt, t) + wait) return;
      const k = t + dt; if (DY.tried[k] || triedKey(k) || srvBusy(t, dt)) return;
      if (overCap()) return;
      DY.tried[k] = 1; markTried(k);
      make(t, dt, false); return;
    }
  }
  async function make(type, date, manual, force) {
    const c = cfg(), key = C.getKey(c.provider);
    if (!c.on) { if (manual) C.askOn(); return; }
    if (!key) { if (manual) { toast('이 기기에 키를 먼저 넣어 주세요'); C.openPrefs(); } return; }
    if (DY.busy) { if (manual) toast('다른 글을 만드는 중이에요. 끝난 뒤 다시 눌러 주세요'); return; }
    if (st().meta.sample) { if (manual) toast('지금은 예시 데이터라 만들지 않아요. 설정에서 비우고 시작해 주세요.', null, 4000); return; }
    if (res(date, type) && !force) return manual ? confirmBox(`${X.LABEL[type]} 다시 만들기`, '지금까지의 기록으로 새로 만들어요. 한 번 더 비용이 들어요(보통 ₩350–600).', '다시 만들기', () => make(type, date, true, true)) : undefined;
    if (navigator.onLine === false) { DY.err[type + date] = '인터넷에 연결되면 만들 수 있어요.'; render(); return; }
    const o = opts(), model = c.provider === 'claude' ? o.model : C.modelOf(c);
    DY.busy = { type, date, at: Date.now() }; DY.err[type + date] = ''; render();
    try {
      A.jFlush && A.jFlush();
      const z = X.seoul(), input = X.buildInput(st(), date, type, { ai: S.ai, mem: mem(), now: date === z.date ? z.hm : undefined });
      if (!input) throw new C.AiErr('지금은 예시 데이터라 만들지 않아요.');
      const opt = { schema: X.SCHEMA[type], effort: o.effort, max: 32000, ms: 300000, name: 'day_' + type };
      const r = c.provider === 'gpt' ? await C.callGPT(key, model, X.SYS(type), input, opt) : await C.callClaude(key, model, X.SYS(type), input, false, opt);
      let obj; try { obj = JSON.parse(r.text); } catch (e) { throw new C.AiErr('답을 읽지 못했어요. 다시 해 주세요.'); }
      const usd = C.usdOf(r.model, r.usage);
      let out; try { out = X.normalize(type, obj, { at: Date.now(), provider: c.provider, model: r.model, usage: r.usage, usd: usd == null ? null : Math.round(usd * 1e6) / 1e6, by: 'app', trigger: manual ? 'manual' : 'auto', ctx: String(c.about || '').trim().length }); }
      catch (e) { throw new C.AiErr('답이 비어 있어요. 다시 해 주세요.'); }
      X.fixWord(st(), date, out);   // 말씀 본문: 직접 옮겨 적은 글로 (v123 · OPEN 도 v267)
      const mk = X.monthDoc(date);
      DY.busy = null;
      S.aiSet(mk, X.put(S.ai[mk], date, type, out));
      if (type === 'close') S.aiSet(X.MEM, X.applyMemory(mem(), date, out));
      absorb();
      if (manual && !document.querySelector('.app-sheet')) openDay(date, type);
    } catch (e) {
      DY.busy = null; DY.err[type + date] = e instanceof C.AiErr ? e.message : '알 수 없는 문제로 만들지 못했어요.';
      if (!(e instanceof C.AiErr)) console.warn('DAY ' + type, e);
      render();
    }
  }

  /* ---------- 오늘 화면 카드 ---------- */
  // null = 이 카드를 쓰지 않음(예전 AI 인사이트 카드로). 켜져 있거나 그날 결과가 있으면 씀
  A.dayCard = function (T) {
    const on = A.dayOn(), isT = T === D.today(), o = res(T, 'open'), c = res(T, 'close');
    if (!o && !c && (!on || !isT)) return null;
    absorb();
    if (isT && on) setTimeout(tick, 0);
    const rows = ['open', 'close'].map(t => row(T, t, isT && on)).filter(Boolean).join('');
    return rows ? `<section class="dayc" aria-label="DAY OPEN · DAY CLOSE">${rows}</section>` : null;
  };
  function row(T, type, live) {
    const r = res(T, type), lbl = X.LABEL[type], busy = DY.busy && DY.busy.type === type && DY.busy.date === T, err = DY.err[type + T];
    const top = meta => `<span class="dc-top">${ICO[type]}<span class="dc-lbl">${lbl}</span>${meta ? `<span class="dc-meta num">${meta}</span>` : ''}</span>`;
    if (busy) return `<div class="dc-row is-busy" data-type="${type}" role="status">${top(`<span data-ai-since="${DY.busy.at}">분석하는 중 · ${C.since(DY.busy.at)}</span>`)}<span class="dc-note">기록을 읽고 있어요… 보통 1–3분 · 앱을 켜 둔 채로 기다려 주세요</span><i class="ai-bar" aria-hidden="true"></i></div>`;
    if (r) {
      const sub = type === 'open' ? (r.word && r.word.ref ? `오늘 붙들고 갈 말씀 · ${r.word.ref}` : r.question) : (r.carry && r.carry.insight) || r.opening;
      return `<button type="button" class="dc-row" data-type="${type}" data-act="day-open" data-date="${T}" data-t="${type}">${top(stamp(r.at, true))}<span class="dc-title">${esc(r.title)}</span>${sub ? `<span class="dc-sub">${esc(C.plain(sub))}</span>` : ''}<span class="dc-chev" aria-hidden="true">${A.ICON.right.replace('ico24', 'ico24 s16')}</span></button>`;
    }
    if (!live) return '';
    if (err) return `<div class="dc-row is-wait is-err" data-type="${type}">${top('만들지 못했어요')}<span class="dc-note">${esc(err)}</span><button type="button" class="ai-go dc-go" data-act="day-run" data-date="${T}" data-t="${type}">다시</button></div>`;
    const due = Date.now() >= dueAt(T, type);
    if (!due) { const at = dueAt(T, type); return `<div class="dc-row is-wait" data-type="${type}">${top('')}<span class="dc-note"><span class="dc-when">${WHEN[type]}<i class="dc-dot" aria-hidden="true">·</i></span><span class="dc-left num" data-dc-due="${at}">${left(at)}</span></span></div>`; }
    const waitSrv = srvBusy(type, T) || (serverLive() && Date.now() < dueAt(T, type) + GRACE * 60e3);
    const key = !!C.getKey(cfg().provider);
    return `<div class="dc-row is-wait" data-type="${type}">${top('')}<span class="dc-note">${waitSrv ? '서버에서 곧 만들어져요' : overCap() ? '이번 달 상한에 닿아 자동으로 만들지 않았어요' : '아직 만들지 않았어요'}</span>${key ? `<button type="button" class="ai-go dc-go" data-act="day-run" data-date="${T}" data-t="${type}">지금 만들기</button>` : ''}</div>`;
  }

  /* ---------- 자세히 (시트) ---------- */
  const secH = C.secH, paras = C.paras;
  const li = (a, cls = '') => a && a.length ? `<ul class="ai-ul${cls}">${a.map(x => `<li>${esc(C.plain(x))}</li>`).join('')}</ul>` : '';
  const sec = (en, ko, body, cls = '') => body ? `<section class="ai-sec${cls}">${secH(en, ko)}${body}</section>` : '';
  // 평가하기: [별로 · 보통 · 좋음] + 의견 → ai-fb 에 저장, 다음 OPEN · CLOSE 를 만들 때 보낼 글에 들어가요
  const fbOf = (date, type) => (S.ai[X.FB] || {})[X.fbKey(date, type)] || null;
  const RATE_PH = { good: '무엇이 좋았나요? (예: 실천이 구체적이라 좋았어요)', ok: '무엇이 더 있었으면 하나요?', bad: '무엇이 아쉬웠나요? (예: 너무 길어요, 내 상황과 안 맞아요)' };
  function rateBox(date, type) {
    const f = fbOf(date, type), r = f && f.r;
    return `<section class="day-rate" data-date="${date}" data-t="${type}">
      <div class="day-rate-top"><p class="day-rate-h">이 글은 어땠나요?</p><span class="day-rate-sub">${f && f.at ? '남긴 평가는 다음 글에 반영돼요' : '평가는 다음 글에 반영돼요'}</span></div>
      <div class="seg fill" role="group" aria-label="평가">${['bad', 'ok', 'good'].map(k => `<button type="button" data-act="day-rate" data-r="${k}" aria-pressed="${r === k}">${X.FB_L[k]}</button>`).join('')}</div>
      <div class="day-rate-note"${r ? '' : ' hidden'}><textarea class="inp" rows="2" placeholder="${esc(RATE_PH[r] || RATE_PH.good)}" aria-label="의견">${esc(f && f.note || '')}</textarea><button type="button" class="btn btn--line" data-act="day-rate-save">${f && f.note ? '고치기' : '남기기'}</button></div>
    </section>`;
  }
  function saveFb(date, type, patch) {
    const r = res(date, type), k = X.fbKey(date, type), all = Object.assign({}, S.ai[X.FB] || {});
    all[k] = Object.assign({}, all[k] || {}, patch, { at: Date.now(), title: r ? r.title : '' });
    S.aiSet(X.FB, all);
    return all[k];
  }
  function rateAct(el, withNote) {
    const box = el.closest('.day-rate'); if (!box) return;
    const date = box.dataset.date, type = box.dataset.t, ta = $('textarea', box);
    const cur = fbOf(date, type) || {};
    const r = withNote ? cur.r : el.dataset.r; if (!r) return;
    const f = saveFb(date, type, withNote ? { note: String(ta.value || '').trim().slice(0, 600) } : { r });
    box.querySelectorAll('[data-act=day-rate]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === f.r)));
    const nt = $('.day-rate-note', box); nt.hidden = false; ta.placeholder = RATE_PH[f.r];
    $('.day-rate-sub', box).textContent = '남긴 평가는 다음 글에 반영돼요';
    if (withNote) { $('[data-act=day-rate-save]', box).textContent = f.note ? '고치기' : '남기기'; ta.blur(); toast(f.note ? '의견을 남겼어요 · 다음 글에 반영돼요' : '의견을 지웠어요'); }
    else if (!f.note) setTimeout(() => ta.focus({ preventScroll: true }), 50);
  }
  // 오늘의 실천: 항목마다 권장 시간 · [할일로 만들기] → 그날 일정의 빈 시간에 넣어요 (오늘 · 내일 결과만)
  const todoRef = (date, i) => `${date}#${i}`;
  const todoEv = (date, i) => { const d = D.getDay(date, false); return d && d.events.find(e => e.src && e.src.t === 'day-open' && e.src.ref === todoRef(date, i) && !e.cx); };
  const PLUS = '<svg class="dc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9"/></svg>';
  const CHECK = '<svg class="dc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  function practiceList(r, date) {
    const P = r.practice || []; if (!P.length) return '';
    const todo = X.todoOf(r), canAdd = date >= D.today();
    return `<ol class="ai-ul ai-ol day-ol day-todo">${P.map((p, i) => {
      const x = todo[i], ev = canAdd && todoEv(date, i);
      const act = !canAdd ? '' : ev ? `<span class="dtd-done">${CHECK}<span class="num">${esc(ev.start)}</span> 일정에 넣음</span>` : `<button type="button" class="ai-go dtd-add" data-act="day-todo" data-date="${date}" data-i="${i}">${PLUS}할일로 만들기</button>`;
      return `<li><span class="dtd-text">${esc(C.plain(p))}</span><span class="dtd-row"><span class="dtd-min">권장 시간 <b class="num">${x.min}분</b></span>${act}</span></li>`;
    }).join('')}</ol>`;
  }
  // [할일로 만들기] → 바로 넣지 않고 그 자리에서 이름 · 시작 · 길이를 확인해요. 빈 시간 추천(최대 4개)을 누르면 시작 시각이 바뀌어요
  const LENS = [5, 10, 15, 20, 30, 45, 60];
  const slotsFor = (date, len) => A.freeSlots(date, len), clashAt = A.clashAt;   // 빈 시간 · 겹침 계산은 core.js (핵심 목표 스케줄에 넣기와 같이 써요)
  function pickBox(date, i) {
    const r = res(date, 'open'), x = X.todoOf(r)[+i], sl = slotsFor(date, x.min);
    const st0 = sl.length ? sl[0] : Math.ceil(D.nowMin() / 5) * 5;
    return `<div class="dtd-pick" data-date="${date}" data-i="${i}">
      <label class="dtd-f"><span class="lbl">이름</span><input class="inp" name="title" value="${esc(x.title)}" maxlength="40" enterkeyhint="done"></label>
      <div class="dtd-two">
        <label class="dtd-f"><span class="lbl">시작</span><input class="inp num" type="time" name="start" step="300" value="${D.fromMin(Math.min(st0, 1435))}"></label>
        <label class="dtd-f"><span class="lbl">길이</span><select class="inp num" name="len">${[...new Set([...LENS, x.min])].sort((a, b) => a - b).map(n => `<option value="${n}"${n === x.min ? ' selected' : ''}>${n}분${n === x.min ? ' · 권장' : ''}</option>`).join('')}</select></label>
      </div>
      <div class="dtd-slots"><span class="lbl">빈 시간</span>${sl.length ? sl.map((m, k) => `<button type="button" class="dtd-slot num" data-act="day-todo-slot" data-m="${m}" aria-pressed="${k === 0}">${D.fromMin(m)}</button>`).join('') : '<span class="dtd-none">하루 끝까지 빈 시간이 없어요 · 시작을 직접 골라 주세요</span>'}</div>
      ${A.pickLine ? A.pickLine(date, st0, x.min, x.title) : ''}
      <p class="dtd-warn" hidden></p>
      <div class="dtd-btns"><button type="button" class="btn btn--line" data-act="day-todo-cancel">취소</button><button type="button" class="btn btn--primary" data-act="day-todo-put">일정에 넣기</button></div>
    </div>`;
  }
  function pickCheck(box) {
    const date = box.dataset.date, a = D.toMin($('[name=start]', box).value || '00:00'), len = +$('[name=len]', box).value, c = clashAt(date, a, a + len), w = $('.dtd-warn', box);
    w.hidden = !c; if (c) w.textContent = `'${c.title}'(${c.start}–${c.end})과 겹쳐요. 그래도 넣을 수 있어요`;
    box.querySelectorAll('.dtd-slot').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === a)));
    if (A.syncPickLine) A.syncPickLine(box);
  }
  function openPick(el) {
    const li = el.closest('li'), date = el.dataset.date, i = el.dataset.i; if (!li || !res(date, 'open')) return;
    document.querySelectorAll('.dtd-pick').forEach(b => b.remove());
    document.querySelectorAll('.day-todo li.is-pick').forEach(x => x.classList.remove('is-pick'));
    li.classList.add('is-pick'); li.insertAdjacentHTML('beforeend', pickBox(date, i));
    const box = $('.dtd-pick', li); if (A.bindPickLine) A.bindPickLine(box, () => pickCheck(box)); pickCheck(box);
    box.addEventListener('input', () => pickCheck(box));
    box.addEventListener('change', e => {
      if (e.target.name === 'len') {   // 길이가 바뀌면 그 길이가 들어갈 빈 시간으로 다시 추천
        const sl = slotsFor(date, +e.target.value), wrap = $('.dtd-slots', box);
        wrap.innerHTML = '<span class="lbl">빈 시간</span>' + (sl.length ? sl.map(m => `<button type="button" class="dtd-slot num" data-act="day-todo-slot" data-m="${m}">${D.fromMin(m)}</button>`).join('') : '<span class="dtd-none">하루 끝까지 빈 시간이 없어요 · 시작을 직접 골라 주세요</span>');
      }
      pickCheck(box);
    });
    setTimeout(() => box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
  }
  function closePick(el) { const li = el.closest('li'); if (li) { li.classList.remove('is-pick'); const b = $('.dtd-pick', li); if (b) b.remove(); } }
  function addTodo(box) {
    const date = box.dataset.date, i = box.dataset.i, r = res(date, 'open'); if (!r) return;
    const x = X.todoOf(r)[+i]; if (!x || todoEv(date, i)) return;
    const title = String($('[name=title]', box).value || '').trim() || x.title, v = $('[name=start]', box).value, len = +$('[name=len]', box).value || x.min;
    if (!/^\d{2}:\d{2}$/.test(v)) { toast('시작 시각을 골라 주세요'); return; }
    const m = Math.min(D.toMin(v), 1440 - len), c = clashAt(date, m, m + len);
    const b = A.snapshot();
    commit(() => { const d = D.getDay(date); d.events.push(D.eventFrom({ title, start: D.fromMin(m), end: D.fromMin(m + len), cat: x.cat, pri: 2, memo: C.plain(r.practice[+i] || '') }, { t: 'day-open', ref: todoRef(date, i) })); D.sortEv(d.events); });
    const li = box.closest('li'), ev = todoEv(date, i);
    if (li && ev) { li.classList.remove('is-pick'); box.remove(); const btn = $('[data-act=day-todo]', li); if (btn) btn.outerHTML = `<span class="dtd-done">${CHECK}<span class="num">${esc(ev.start)}</span> 일정에 넣음</span>`; }
    toast(`${D.fromMin(m)}–${D.fromMin(m + len)} '${title}' 넣었어요${c ? ` · '${c.title}'과 겹쳐요` : ''}`, () => { A.restore(b); if (document.querySelector('.day-full')) { closeSheet(true); openDay(date, 'open'); } }, 7000);
  }
  // 말씀 카드 + 본래 문맥 · 적용 (OPEN · CLOSE 같은 모양, v122). save: 저장하기 단추(OPEN 만)
  /* 말씀 본문 고르기 (v268). AI 가 쓴 본문은 쓰지 않아요
     ① 이 결과에 이 사람이 적거나 고치거나 확인한 글 ② 이 사람이 옮겨 적은 말씀(그날 · 지난 30일 · 기억할 구절) ③ 개역한글 데이터(js/krv.js)
     개역한글 본문은 화면에만 보여 주고 결과에 저장하지 않아요 → 원본 데이터는 그대로, AI 입력에도 들어가지 않아요(AI 는 이 사람이 직접 적은 말씀만 읽어요) */
  const ver = () => st().settings.bibleVersion || '개역개정';
  function wordText(w, date) {
    if (w.from === 'record' && String(w.text || '').trim()) return { kind: 'record', text: String(w.text).trim(), source: w.source || ver() };
    if (date) { const f = X.fixWord(st(), date, { word: { ref: w.ref } }).word; if (f.from === 'record') return { kind: 'record', text: f.text, source: f.source }; }
    const p = X.parseRef(w.ref), K = window.KRV;
    if (!p || !p.vs || !K) return { kind: 'none' };
    const k = K.lookup(p.book, p.ch, p.vs);
    if (k === undefined) return { kind: 'wait', book: p.book };
    if (!k) return { kind: 'none' };
    return { kind: k.ok ? 'db' : 'check', text: k.text, source: K.NAME, why: k.why };
  }
  function wordCard(w, date, save, type) {
    const x = wordText(w, date), on = !!(date && type), at = on ? ` data-date="${date}" data-t="${type}"` : '';
    if (x.kind === 'wait') KRV.load(x.book).then(() => document.querySelectorAll(`.day-word[data-wait="${x.book}"]`).forEach(el => { const r = res(el.dataset.date, el.dataset.t); if (r && r.word) el.outerHTML = wordCard(r.word, el.dataset.date, el.dataset.save === '1', el.dataset.t); }));
    const btns = [save && x.text ? `<button type="button" class="v-btn" data-act="day-word-save" data-date="${date || ''}" aria-label="말씀 카드를 이미지로 저장">저장하기</button>` : '', on && x.text ? `<button type="button" class="v-btn" data-act="day-word-text"${at} aria-label="본문 고치기">고치기</button>` : ''].join('');
    const note = (msg, acts) => `<div class="day-word-note"><p>${msg}</p>${acts ? `<span class="v-btns">${acts}</span>` : ''}</div>`;
    const write = on ? `<button type="button" class="v-btn" data-act="day-word-text"${at}>본문 적기</button>` : '';
    const tail = x.kind === 'check' ? note(`정확성이 확인되지 않은 본문이에요. ${esc(x.why)}`, on ? `<button type="button" class="v-btn" data-act="day-word-ok"${at}>확인했어요</button>` : '')
      : x.kind === 'none' ? note('이 장절의 본문을 찾지 못했어요', write)
      : x.kind === 'wait' ? note('본문을 불러오는 중이에요') : '';
    return `<div class="verse day-word"${on ? `${at} data-save="${save ? 1 : 0}"` : ''}${x.kind === 'wait' && on ? ` data-wait="${x.book}"` : ''}><div class="row between"><span class="lbl">${date ? esc(dateLabel(date)) : '오늘 붙들고 갈 말씀'}</span>${btns ? `<span class="v-btns">${btns}</span>` : ''}</div><p class="ref">${esc(w.ref)}</p>${x.text ? `<blockquote>${esc(x.text)}</blockquote>` : ''}${tail}${x.text ? `<p class="src">${esc(x.source)}</p>` : ''}</div>`;
  }
  // 성경 본문(카드)과 AI 의 해석(아래)을 나눠 보여 줘요 (v268)
  function wordBlock(w, date, save, applyLbl, type) {
    if (!w.ref) return '';
    const ai = (w.context ? `<div class="day-pair"><span class="lbl">본래 문맥과 의미</span><div class="ai-p">${paras(w.context)}</div></div>` : '') + (w.apply ? `<div class="day-pair"><span class="lbl">${applyLbl}</span><div class="ai-p">${paras(w.apply)}</div></div>` : '');
    return wordCard(w, date, save, type) + (ai ? `<p class="day-ai-tag">여기부터는 위 말씀을 AI가 풀어 쓴 해설이에요</p>${ai}` : '');
  }
  function openBody(r, date) {
    const w = r.word || {}, t = r.training || {};
    const word = wordBlock(w, date, true, '오늘 삶에 적용할 방향', 'open');
    return [
      r.message ? `<div class="ai-p day-msg">${paras(r.message)}</div>` : '',
      sec("TODAY'S WORD", '오늘 붙들고 갈 말씀', word),
      sec('INNER TRAINING', '오늘의 내면적 훈련', t.title ? `<p class="ai-key">${esc(C.plain(t.title))}</p>${t.body ? `<div class="ai-p">${paras(t.body)}</div>` : ''}` : ''),
      sec('PRACTICE', '오늘의 실천', practiceList(r, date)),
      sec('QUESTION', '오늘 마음에 품을 질문', r.question ? `<p class="ai-q">${esc(C.plain(r.question))}</p>` : '', ' ai-askq'),
      sec('PRAYER', '하루를 시작하는 기도', r.prayer ? `<p class="day-prayer">${esc(C.plain(r.prayer))}</p>` : '')
    ].join('');
  }
  function closeBody(r, date) {
    const h = r.heart || {}, w = r.word || {}, c = r.carry || {};
    const heart = (h.facts ? `<div class="day-pair"><span class="lbl">오늘 드러난 마음</span><div class="ai-p">${paras(h.facts)}</div></div>` : '') + (h.reading ? `<div class="day-pair day-read"><span class="lbl">AI의 해석 · 단정이 아닌 가설</span><div class="ai-p">${paras(h.reading)}</div></div>` : '');
    const carry = c.insight || c.tomorrow ? `${c.insight ? `<p class="ai-key">${esc(C.plain(c.insight))}</p>` : ''}${[['계속 살펴볼 내면의 과제', c.tasks], ['해결되지 않은 고민', c.unresolved], ['의미 있었던 변화', c.changes]].filter(x => (x[1] || []).length).map(([l, a]) => `<div class="day-pair"><span class="lbl">${l}</span>${li(a)}</div>`).join('')}${c.tomorrow ? `<div class="day-pair"><span class="lbl">내일 실천할 방향</span><p>${esc(C.plain(c.tomorrow))}</p></div>` : ''}<p class="day-carry-note">내일 아침 DAY OPEN 이 이 내용을 이어 받아요.</p>` : '';
    return [
      r.opening ? `<div class="ai-p day-msg">${paras(r.opening)}</div>` : '',
      sec('STORY', '오늘 하루의 이야기', r.story ? `<div class="ai-p">${paras(r.story)}</div>` : ''),
      sec('HEART', '오늘 내 마음은 어떠했는가', heart),
      sec('GROWTH', '오늘 발견한 성장과 변화', r.growth ? `<div class="ai-p">${paras(r.growth)}</div>` : ''),
      sec('WORD & LIFE', '말씀과 삶의 연결', w.ref && (w.context || w.apply) ? wordBlock(w, date, false, '오늘 삶과의 연결', 'close') : w.body ? `${w.ref ? `<b class="day-ref day-ref-top">${esc(w.ref)}</b>` : ''}<div class="ai-p">${paras(w.body)}</div>` : ''),   // 예전 결과(body 하나)는 그대로
      sec('GRACE', '오늘 발견한 감사와 은혜', li(r.grace)),
      sec('LET GO', '오늘 내려놓아도 되는 것', li(r.letgo, ' day-letgo')),
      sec('CARRY ON', '내일로 이어갈 인사이트', carry, ' day-carry'),
      sec('PRAYER', '하루를 마무리하는 기도', r.prayer ? `<p class="day-prayer">${esc(C.plain(r.prayer))}</p>` : '')
    ].join('');
  }
  function openDay(date, type) {
    const r = res(date, type); if (!r) return;
    const other = type === 'open' ? 'close' : 'open', ro = res(date, other), isT = date === D.today(), Y = D.addDays(D.today(), -1);
    const canRe = cfg().on && (isT || (type === 'close' && date === Y));
    const by = r.by === 'server' ? '자동 생성' : r.trigger === 'manual' ? '직접 만듦' : '앱에서 만듦';
    openSheet(`${sheetHead(X.LABEL[type], `${dateLabel(date)} · ${C.hm(r.at)} · ${by}`)}
      <div class="ai-full day-full" data-type="${type}">
        <header class="day-hero">${ICO[type]}<p class="day-kick num">${stamp(r.at)}</p><h3 class="day-title">${esc(r.title)}</h3></header>
        ${type === 'open' ? openBody(r, date) : closeBody(r, date)}
        ${r.gaps ? `<p class="day-gaps">${esc(r.gaps)}</p>` : ''}
        ${rateBox(date, type)}
        ${r.basis ? `<p class="ai-basis">${esc(r.basis)}</p>` : ''}
        ${ro ? `<button type="button" class="day-next" data-type="${other}" data-act="day-open" data-date="${date}" data-t="${other}"><span class="dc-top">${ICO[other]}<span class="dc-lbl">${X.LABEL[other]}</span></span><span class="dc-title">${esc(ro.title)}</span><span class="dc-chev" aria-hidden="true">${A.ICON.right.replace('ico24', 'ico24 s16')}</span></button>` : ''}
        <div class="ai-foot num"><p>${esc(C.PROV[r.provider] ? C.PROV[r.provider].co : 'Anthropic')} · ${esc(r.model || '')}${r.ctx ? ` · <span class="nw">개인 컨텍스트 ${r.ctx.toLocaleString('ko-KR')}자 반영</span>` : ''}${r.usage && r.usage.in ? ` · <span class="nw">읽은 양 ${r.usage.in.toLocaleString('ko-KR')}</span> · <span class="nw">쓴 양 ${r.usage.out.toLocaleString('ko-KR')} 토큰</span>` : ''}</p>${C.costLine(r)}</div>
      </div>
      <div class="sh-foot"><button type="button" class="btn btn--line ai-copy" data-act="day-copy" data-date="${date}" data-t="${type}" aria-label="전체 복사" title="전체 복사">${C.COPY_ICO}</button>${canRe ? `<button type="button" class="btn btn--line" data-act="day-rerun" data-date="${date}" data-t="${type}"${DY.busy ? ' disabled' : ''}>재생성</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }
  A.dayOpen = openDay;
  function dayText(date, type) {
    const r = res(date, type); if (!r) return '';
    const T = (h, b) => b ? `[${h}]\n${C.plain(b)}` : '', L = a => (a || []).map(x => '- ' + C.plain(x)).join('\n');
    const head = `${X.LABEL[type]} · ${stamp(r.at)}\n${r.title}`;
    if (type === 'open') { const w = r.word || {}, t = r.training || {};
      return [head, C.plain(r.message), T('오늘 붙들고 갈 말씀', [wordText(w, date).text, w.ref, w.context, w.apply].filter(Boolean).join('\n')), T('오늘의 내면적 훈련', [t.title, t.body].filter(Boolean).join('\n')), T('오늘의 실천', L((r.practice || []).map((p, i) => `${p} (권장 ${X.todoOf(r)[i].min}분)`))), T('오늘 마음에 품을 질문', r.question), T('하루를 시작하는 기도', r.prayer)].filter(Boolean).join('\n\n'); }
    const h = r.heart || {}, w = r.word || {};
    return [head, C.plain(r.opening), T('오늘 하루의 이야기', r.story), T('오늘 내 마음은 어떠했는가', [h.facts, h.reading ? '(AI의 해석) ' + h.reading : ''].filter(Boolean).join('\n')), T('오늘 발견한 성장과 변화', r.growth),
      T('말씀과 삶의 연결', [w.ref ? wordText(w, date).text : '', w.ref, w.context, w.apply, w.body].filter(Boolean).join('\n')), T('오늘 발견한 감사와 은혜', L(r.grace)), T('오늘 내려놓아도 되는 것', L(r.letgo)), T('내일로 이어갈 인사이트', X.carryText(r.carry)), T('하루를 마무리하는 기도', r.prayer)].filter(Boolean).join('\n\n');
  }
  // 리포트 모음 'AI가 분석한 것' 카드 (v90): 본문까지 그 자리에서
  A.dayAiItems = function (date) {
    return ['open', 'close'].map(t => [t, res(date, t)]).filter(x => x[1]).map(([t, r]) => ({
      id: 'day-' + t, cls: 'day-full', type: t, ico: ICO[t], kind: X.LABEL[t], sub: [r.by === 'server' ? '자동 생성' : '', C.hm(r.at)].filter(Boolean).join(' · '), at: r.at,
      lead: r.title || '', body: `<section class="ai-sec ai-today"><p class="ai-lead">${esc(r.title || '')}</p></section>${t === 'open' ? openBody(r, date) : closeBody(r, date)}${r.gaps ? `<p class="day-gaps">${esc(r.gaps)}</p>` : ''}${r.basis ? `<p class="ai-basis">${esc(r.basis)}</p>` : ''}`,
      copy: `data-act="day-copy" data-date="${date}" data-t="${t}"`, open: `data-act="day-open" data-date="${date}" data-t="${t}"`, text: dayText(date, t)
    }));
  };
  A.dayLinks = function (date) {   // 리포트 모음 · 그날 카드에서 이어 보기
    return ['open', 'close'].filter(t => res(date, t)).map(t => `<button type="button" class="rp-ai-link day-link" data-type="${t}" data-act="day-open" data-date="${date}" data-t="${t}">${ICO[t]}<span class="rp-ai-k">${X.LABEL[t]}</span><span class="rp-ai-t">${esc(res(date, t).title)}</span></button>`);
  };

  /* ---------- 설정 ---------- */
  // v143: '한 번에 보통 ₩…' 을 고정 글 대신 최근 14일 실제 금액으로 (서버 로그 기준 OPEN 약 ₩370–450 · CLOSE 약 ₩520–600 이었어요)
  function avgLine(o) {
    const T = D.today(), got = { open: [], close: [] };
    for (let i = 0; i < 14; i++) { const k = D.addDays(T, -i); ['open', 'close'].forEach(t => { const r = res(k, t); if (r && r.usd > 0) got[t].push(r.usd); }); }
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, ao = avg(got.open), ac = avg(got.close);
    if (!ao && !ac) return `<p class="muted ai-help">한 번에 보통 ${o.model.includes('opus') ? '₩350–600' : '₩150–300'} · 하루 두 번.</p>`;
    const mon = Math.round(((ao || ac) + (ac || ao)) * C.fxOf() * 30 / 100) * 100;
    return `<dl class="ai-cost day-est${mon > o.cap ? ' is-low' : ''}"><div><dt>최근 한 번 평균 <em>추정</em></dt><dd class="num">${[ao ? 'OPEN ' + C.won(ao) : '', ac ? 'CLOSE ' + C.won(ac) : ''].filter(Boolean).join(' · ')}</dd></div><div><dt>두 글로 한 달 예상</dt><dd class="num">약 ₩${mon.toLocaleString('ko-KR')}</dd></div></dl>`;
  }
  A.dayPrefs = function () {
    const c = cfg(), o = opts(), on = !!c.dayai, r = runInfo(), uid = S.adapter && S.adapter.kind === 'firebase' ? S.adapter.uid : '';
    const mon = X.spentMonth(st(), S.ai, D.today().slice(0, 7));
    const runL = t => { const x = r && r[t]; if (!x) return ''; const msg = x.ok ? (x.code === 'made' ? '만듦' : x.code === 'busy' ? '만드는 중' : '이미 있어 건너뜀') : (x.msg || '실패'); return `<li><span>${X.LABEL[t]}</span><span class="num">${x.at ? `${dateLabel(D.dkey(new Date(x.at)), { noWd: true })} ${C.hm(x.at)}` : ''}</span><span${x.ok ? '' : ' class="is-bad"'}>${esc(msg)}</span></li>`; };
    const runs = runL('open') + runL('close');
    return `<section class="sec kcard day-prefs" id="day-prefs"><header><h2>DAY OPEN · CLOSE</h2><button class="sw" role="switch" aria-checked="${on}" data-act="day-on" aria-label="DAY OPEN · CLOSE 켜기"${c.on ? '' : ' disabled'}></button></header>
      <p class="muted">매일 오전 6시에 하루를 여는 글, 오후 11시에 하루를 정리하는 글을 만들어요. 두 글은 서로 이어지고, 밤의 정리가 쌓여 장기 기억이 돼요. 켜면 아침 AI 인사이트와 '오늘의 분석' 대신 이 두 글이 만들어져요.${c.on ? '' : ' 먼저 위에서 AI 브리핑을 켜 주세요.'}</p>
      ${on ? `<form class="form" data-form="day" autocomplete="off">
        <div class="day-pf-row">
          <label class="ai-num"><span>모델</span><input class="inp num" name="model" value="${esc(c.dayaiModel || '')}" placeholder="${X.DEF_MODEL}" spellcheck="false" autocapitalize="off"></label>
        </div>
        ${avgLine(o)}
        <p class="muted ai-help">이번 달 쓴 금액(모든 AI 기능 합계) <b class="num">${C.won(mon)}</b> / ₩${o.cap.toLocaleString('ko-KR')} · 한 번 더 만들면 상한을 넘을 때부터 자동 생성을 멈춰요. 많이 쓴 달은 AI 비용 화면에서 그 달만 ₩${X.CAP_HI.toLocaleString('ko-KR')}까지 올릴 수 있어요.</p>
        <button class="btn btn--line btn--sm">저장</button>
      </form>
      <div class="fld day-srv"><span class="lbl">자동 생성 서버</span>
        ${runs ? `<ul class="day-runs">${runs}</ul>` : `<p class="muted ai-help">아직 서버 실행 기록이 없어요. 서버를 설정하기 전에는 시각이 지난 뒤 앱을 열 때 이 기기의 키로 대신 만들어요.</p>`}
        ${uid ? `<div class="day-uid"><span class="lbl">내 계정 ID <span class="muted">· 서버 설정의 DBD_UID</span></span><div class="row"><code class="num">${esc(uid)}</code><button type="button" class="link" data-act="day-uid-copy">복사</button></div></div>` : `<p class="muted ai-help">서버가 기록을 읽으려면 로그인(동기화)이 필요해요.</p>`}
        <details class="more"><summary>서버 설정 방법</summary><ol class="day-steps">
          <li>Firebase 콘솔 › 프로젝트 설정 › 서비스 계정 › <b>새 비공개 키 생성</b> → 받은 JSON 파일을 열어 내용 전체를 복사해요.</li>
          <li>GitHub 저장소 › Settings › Secrets and variables › Actions › <b>New repository secret</b> 으로 셋을 넣어요: <code>FIREBASE_SERVICE_ACCOUNT</code>(위 JSON 전체) · <code>ANTHROPIC_API_KEY</code>(Claude 키) · <code>DBD_UID</code>(위 계정 ID).</li>
          <li>Actions › <b>DAY OPEN · CLOSE</b> › Run workflow 로 한 번 돌려 보면 끝. 그 뒤로 매일 6시 · 23시에 알아서 돌아요.</li>
        </ol></details>
      </div>` : ''}
    </section>`;
  };

  Object.assign(acts, {
    // 오늘 붙들고 갈 말씀 → 이미지 저장 (v95)
    'day-word-save': el => { const card = el.closest('.day-word'); if (!card) return; const date = el.dataset.date; A.saveVerse({ label: $('.lbl', card).textContent, ref: $('.ref', card).textContent, text: ($('blockquote', card) || {}).textContent || '', src: $('.src', card).textContent, date }); },
    'day-open': el => { closeSheet(true); openDay(el.dataset.date, el.dataset.t); },
    // 말씀 본문 적기 · 고치기 (v267 · v268): 적은 글은 이 결과에만 넣고(개역한글 원본 데이터는 그대로), 처음 적는 장절이면 기억할 구절에도 남겨요
    'day-word-text': el => {
      const date = el.dataset.date, t = el.dataset.t, r = res(date, t); if (!r || !r.word || !r.word.ref) return;
      const cur = wordText(r.word, date), back = () => { closeSheet(true); openDay(date, t); };
      openSheet(`${sheetHead(cur.text ? '본문 고치기' : '본문 적기', r.word.ref)}
        <form class="form" id="dwt"><div class="fld"><label for="dwt-t">본문 (성경에서 그대로 옮겨 적기)</label><textarea class="inp" id="dwt-t" name="text" rows="5" required placeholder="${esc(r.word.ref)} 본문">${esc(cur.text || '')}</textarea><span class="hint">이 날 카드에만 내가 적은 본문을 써요. 앱에 담긴 개역한글 원본은 바뀌지 않아요.</span></div>
          <div class="fld"><label for="dwt-s">번역본</label><input class="inp" id="dwt-s" name="source" value="${esc(cur.text ? cur.source : ver())}"></div>
          <div class="sh-foot"><button type="button" class="btn btn--line" id="dwt-x">취소</button><button class="btn btn--primary">저장</button></div></form>`, sh => {
        const f = $('#dwt', sh);
        $('#dwt-x', sh).addEventListener('click', back);
        f.addEventListener('submit', e => {
          e.preventDefault(); const text = f.text.value.trim(), source = f.source.value.trim() || ver(); if (!text) return;
          const out = D.clone(r), mk = X.monthDoc(date); Object.assign(out.word, { text, source, from: 'record' });
          S.aiSet(mk, X.put(S.ai[mk], date, t, out));
          const p = X.parseRef(r.word.ref);
          if (p && p.vs && !(st().faith.verses || []).some(v => v.book === p.book && +v.ch === p.ch && String(v.vs || '').replace(/\s+/g, '').replace(/[–—~]/g, '-') === p.vs)) commit(s => s.faith.verses.unshift({ id: D.uid('s'), date: D.today(), at: new Date().toISOString(), note: '', book: p.book, ch: p.ch, vs: p.vs, text, source }));
          toast('본문을 적어 뒀어요'); back();
        });
      });
    },
    // 확인이 필요한 개역한글 본문을 이 사람이 확인함 (v268): 그 글을 이 결과에 '확인한 본문'으로 넣어요
    'day-word-ok': el => {
      const date = el.dataset.date, t = el.dataset.t, r = res(date, t); if (!r || !r.word) return;
      const x = wordText(r.word, date); if (!x.text) return;
      const out = D.clone(r), mk = X.monthDoc(date); Object.assign(out.word, { text: x.text, source: x.source, from: 'record', checked: true });
      S.aiSet(mk, X.put(S.ai[mk], date, t, out));
      const card = el.closest('.day-word'); if (card) card.outerHTML = wordCard(out.word, date, card.dataset.save === '1', t);
      toast('확인한 본문으로 표시했어요');
    },
    'day-todo': el => { const li = el.closest('li'); if (li && li.classList.contains('is-pick')) closePick(el); else openPick(el); },
    'day-todo-slot': el => { const box = el.closest('.dtd-pick'); $('[name=start]', box).value = D.fromMin(+el.dataset.m); pickCheck(box); },
    'day-todo-cancel': el => closePick(el),
    'day-todo-put': el => addTodo(el.closest('.dtd-pick')),
    'day-rate': el => rateAct(el, false),
    'day-rate-save': el => rateAct(el, true),
    'day-rerun': el => { closeSheet(); make(el.dataset.t, el.dataset.date, true, true); },
    'day-copy': async el => { const t = dayText(el.dataset.date, el.dataset.t); if (!t) return; toast(await C.copyText(t) ? '전체를 복사했어요' : '복사하지 못했어요'); },
    'day-uid-copy': async () => { const u = S.adapter && S.adapter.uid; if (u) toast(await C.copyText(u) ? '계정 ID를 복사했어요' : '복사하지 못했어요'); },
    'day-on': () => {
      const c = cfg(); if (!c.on) return C.askOn();
      if (c.dayai) { commit(s => { s.settings.ai = Object.assign({}, cfg(), { dayai: false }); }); toast('DAY OPEN · CLOSE 를 껐어요. 아침 AI 인사이트로 돌아가요'); return; }
      confirmBox('DAY OPEN · CLOSE 켜기', `매일 두 번(오전 6시 · 오후 11시) 회고 · 묵상 · 감정 · 일정 같은 사적인 기록이 ${C.PROV[c.provider].co}(${C.PROV[c.provider].label})로 전송돼 글을 만들어요. 서버를 설정하면 서버가, 아니면 시각이 지난 뒤 앱을 열 때 이 기기가 만들어요. 이번 달 상한(기본 ₩20,000)에 닿으면 자동 생성을 멈춰요.`, '켜기',
        () => { commit(s => { s.settings.ai = Object.assign({}, cfg(), { dayai: true, dayaiSince: cfg().dayaiSince || D.today() }); }); toast('켰어요. 오늘 화면에서 확인해 보세요'); });
    }
  });
  Object.assign(A.forms, {
    day: f => {
      const m = f.model.value.trim();
      commit(s => { s.settings.ai = Object.assign({}, cfg(), { dayaiModel: m }); });
      toast('저장했어요');
    }
  });
  // 앱을 다시 앞으로 가져오면 차례가 된 글이 있는지 확인 (화면이 그려질 때도 확인)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && A.dayOn()) setTimeout(tick, 1200); });
})();
