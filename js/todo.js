/* DAY BY DAY · 플래너 > 할 일 탭 (v260)
   · 플래너 위 탭: 스케줄 | 할 일 | 식단&운동. 한 줄 = 제목(굵게) + 아래 한 줄 메모(선택). 하루 3–7개 정도를 생각한 짧은 목록
   · 날짜에 묶지 않는 이어지는 목록이에요. 못 끝낸 일은 다음 날에도 그대로 남고, 끝낸 일은 그날까지 아래에 보이다가 '끝낸 일'로 접혀요
   · 저장: state.todos = [{ id, t 제목, m 메모, done, doneDay 'YYYY-MM-DD', doneAt, at 만든 때 }] (동기화 core 문서). 배열 순서 = 보이는 순서
   · 스케줄에 넣기: 일정 추가 시트를 제목 · 메모를 채워 열어요. 만든 일정은 src { t: 'todo', ref: 할 일 id } 로 이어져 줄에 시각이 보이고,
     그 일정을 마치면 할 일도 끝낸 것으로 따라가요
   · v261: 위에 주간 날짜 바(지난 날 = 그날 끝낸 기록) · 줄마다 예상 시간(분) min · 손잡이는 줄 가운데
   · v262: 빠른 메모 칸의 '할 일' 태그로 저장하면 여기로 (아래 '빠른 메모의 할 일 태그')
   · v264: 예상 시간은 타임피커 · 줄을 왼쪽으로 밀면 [삭제]
   · 오늘 화면: '오늘 일정' 위에 남은 할 일 세 개와 남은 개수만 작게. 누르면 플래너 할 일 탭으로 */
(function () {
  const { D, S, st, ui, views, acts, forms, esc, $, $$, commit, render, go, openSheet, closeSheet, sheetHead, toast, snapshot, restore, confirmBox, pop, cheer, openEvent, homeDate } = A;

  const list = () => { const s = st(); if (!Array.isArray(s.todos)) s.todos = []; return s.todos; };
  const T = () => D.today();
  const openOf = () => list().filter(x => !x.done);
  const doneToday = () => list().filter(x => x.done && x.doneDay === T()).sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));
  const doneOn = k => list().filter(x => x.done && x.doneDay === k).sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));

  const SUB = '<svg class="tdo-sub" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1.5v4.5h6M6 4l2 2-2 2"/></svg>';
  const CLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 5.2v3l1.8 1.1"/></svg>';
  const GRIP = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5h10M3 8h10M3 10.5h10"/></svg>';
  const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';
  const TRASH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/></svg>';
  const CHEV = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>';

  // 할 일로 만든 일정 (가장 최근 날짜의 것). 일정을 마치면 할 일도 끝낸 것으로
  function evMap() {
    const m = {}, days = st().days;
    for (const k in days) (days[k].events || []).forEach(e => { if (e.src && e.src.t === 'todo' && !e.cx && (!m[e.src.ref] || m[e.src.ref].date < k)) m[e.src.ref] = { date: k, e }; });
    return m;
  }
  function syncDone(m) {
    let fix = false;
    list().forEach(x => { const r = m[x.id]; if (r && r.e.done && !x.done) { x.done = true; x.doneDay = r.date > T() ? T() : r.date; x.doneAt = r.e.doneAt || Date.now(); fix = true; } });
    if (fix) S.save();
  }
  const md = k => { const d = D.parseD(k); return `${d.getMonth() + 1}.${d.getDate()}`; };
  const atLabel = r => r.date === T() ? r.e.start : `${md(r.date)} ${r.e.start}`;

  // 예상 시간(분) → '30분' · '1시간 30분'
  const fmtMin = n => { n = +n || 0; if (!n) return ''; const h = Math.floor(n / 60), r = n % 60; return h ? `${h}시간${r ? ` ${r}분` : ''}` : `${r}분`; };
  const sumMin = xs => xs.reduce((t, x) => t + (+x.min || 0), 0);

  /* ---------- 완료 단계 · 넘어온 날 (v287) ----------
     · 할 일 아래에 1차 · 2차처럼 '무엇까지 하면 끝인지' 단계를 쌓아요. x.steps = [{ id, t, done, doneAt, at }] (배열 순서 = 차수)
     · 메모 끝의 파란 + 를 누르면 그 자리에 다음 차수 칸이 열려요. 엔터 = 넣고 다음 차수, 빈 칸에서 엔터 · Esc = 닫기
     · 단계를 마치면 그 시각이 붙어요(오늘이면 11:20, 지난 날이면 12.18)
     · v297: 제목 일은 x.hd(큰 체크), 차수는 z.done(작은 체크). 둘 다 다 마치면 할 일이 끝나요
     · 넘어온 날: 만든 날(x.at)보다 오늘이 뒤면 제목 옆에 '어제부터' · 'N일째'. 7일째부터는 조금 더 눈에 띄게 */
  const steps = x => Array.isArray(x.steps) ? x.steps : [];
  const dayOf = ms => D.dkey(new Date(ms));
  const gap = (a, b) => Math.round((D.parseD(b) - D.parseD(a)) / 864e5);
  const hm = ms => { const d = new Date(ms); return `${D.pad(d.getHours())}:${D.pad(d.getMinutes())}`; };
  const stamp = ms => dayOf(ms) === T() ? hm(ms) : md(dayOf(ms));
  function ageTag(x) {
    if (!x.at) return '';
    if (x.done) { const n = x.doneDay ? gap(dayOf(x.at), x.doneDay) : 0; return n >= 1 ? `<span class="tdo-age num" data-k="done">${n + 1}일 만에</span>` : ''; }
    const n = gap(dayOf(x.at), T()); if (n < 1) return '';
    return `<span class="tdo-age num"${n >= 6 ? ' data-k="long"' : ''} title="${md(dayOf(x.at))}에 적은 할 일">${n === 1 ? '어제부터' : `${n + 1}일째`}</span>`;
  }
  const CHK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 6.2 2 2 4-4.4"/></svg>';
  // ed 가 아니면(오늘 화면 요약) 지금 할 차수 한 줄만 보여요
  function stepsHTML(x, ed) {
    const L = steps(x), adding = ed && ui.tdStep === x.id; if (!L.length && !adding) return '';
    const cur = L.findIndex(z => !z.done); if (!ed && (cur < 0 || x.done)) return '';
    // v292: 단계가 있으면 + 는 마지막 차수 줄 끝에 (다음 차수가 늘어나는 자리). 적는 칸이 열려 있으면 숨겨요
    const plusAt = ed && !x.done && !adding ? L.length - 1 : -1;
    return `<ol class="tdo-steps"${ed && !x.done ? ' data-ed' : ''}>${L.map((z, i) => !ed && i !== cur ? '' : stepLi(x, z, i, ed, i === cur, i === plusAt)).join('')}
      ${adding ? `<li class="tdo-sadd"><span class="tdo-sc" aria-hidden="true"></span><span class="tdo-sn num">${L.length + 1}차</span><form data-form="tdo-step-add" data-id="${x.id}" autocomplete="off"><input id="tdo-sin" name="s" maxlength="60" enterkeyhint="done" placeholder="${L.length ? '다음엔 어디까지?' : '어디까지 하면 1차 완료?'}" aria-label="${L.length + 1}차 완료 기준" value="${esc(ui.tdStepDraft || '')}"></form></li>` : ''}</ol>`;
  }
  // 단계 한 줄. 글을 누르면 고치기 시트 (v291: 목록 전체가 아니라 줄마다 · 적는 칸을 눌러도 시트가 열리던 문제)
  function stepLi(x, z, i, ed, isCur, plus) {
    return `<li data-done="${!!z.done}"${isCur ? ' data-cur' : ''} data-act="tdo-edit" data-id="${x.id}">
        ${ed && !x.done ? `<button type="button" class="tdo-sc" role="checkbox" aria-checked="${!!z.done}" data-act="tdo-step" data-id="${x.id}" data-sid="${z.id}" aria-label="${i + 1}차 ${esc(z.t)}${z.done ? ' · 마침 · 눌러서 되돌리기' : ' · 마치기'}">${CHK}</button>` : `<span class="tdo-sc" data-on="${!!z.done}" aria-hidden="true">${CHK}</span>`}
        <span class="tdo-sn num">${i + 1}차</span><span class="tdo-st">${esc(z.t)}${plus ? plusBtn(x) : ''}</span>${stepMin(x, z, i, ed)}${ed && !x.done ? `<button type="button" class="tdo-sx" data-act="tdo-step-del" data-id="${x.id}" data-sid="${z.id}" aria-label="${i + 1}차 ${esc(z.t)} 지우기">${XS}</button>` : ''}</li>`;
  }
  // 단계 예상 시간 (v289): 본 시간 칸보다 한 단계 작은 칩. 끝낸 단계 · 오늘 화면에서는 글자만
  function stepMin(x, z, i, ed) {
    if (ed && !x.done && !z.done) return `<button type="button" class="tdo-smin num" data-act="tdo-min" data-id="${x.id}" data-sid="${z.id}" data-on="${!!+z.min}" aria-label="${i + 1}차 예상 시간 ${+z.min ? fmtMin(z.min) : '정하기'}">${+z.min ? fmtMin(z.min) : '–분'}</button>`;
    // 끝낸 단계: '1시간 30분 · 11:20' 한 덩어리로 오른쪽 끝에 (줄마다 오른쪽 끝이 맞게)
    const t = [+z.min ? fmtMin(z.min) : '', z.done && z.doneAt ? stamp(z.doneAt) : ''].filter(Boolean).join(' · ');
    return t ? `<span class="tdo-smin-v num">${t}</span>` : '';
  }
  const PLUS_S = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5v9M1.5 6h9"/></svg>';
  const plusBtn = x => `<button type="button" class="tdo-plus" data-act="tdo-step-new" data-id="${x.id}" aria-label="${esc(x.t)} · ${steps(x).length + 1}차 완료 기준 더하기">${PLUS_S}</button>`;

  // 큰 체크 (v297): 제목 일 · 1차 · 2차를 서로 다른 일로 봐요. 큰 체크 = 제목 일만 끝내기, 차수는 각자 작은 체크
  // 원 아래 '1/3' = 제목 일까지 센 마친/전체. 제목 일과 모든 차수를 마치면 할 일이 끝나요. 길게 누르면 남은 일까지 모두
  function chkHTML(x, L, ed) {
    if (!L.length || x.done) return `<button type="button" class="chk" role="checkbox" aria-checked="${!!x.done}" data-act="tdo-toggle" data-id="${x.id}" aria-label="${esc(x.t)}${x.done ? ' · 끝냄 · 눌러서 되돌리기' : ' · 끝내기'}"></button>`;
    const hd = !!x.hd, tot = L.length + 1, n = L.filter(z => z.done).length + (hd ? 1 : 0);
    return `<button type="button" class="chk" role="checkbox" aria-checked="${hd}" data-prog data-act="tdo-toggle" data-id="${x.id}" style="--p:${n / tot}" aria-label="${esc(x.t)}${hd ? ' · 끝냄 · 눌러서 되돌리기' : ' · 끝내기'} · ${tot}개 중 ${n}개 마침${ed ? ' · 길게 누르면 차수까지 모두 끝내기' : ''}"><span class="tdo-cp num"><b>${n}</b>/${tot}</span></button>`;
  }
  // 한 줄: 체크 · 제목 + 메모(+ 넣은 일정 시각) · 예상 시간(분) · 손잡이. 시간 · 손잡이는 줄 높이 가운데 (v261)
  // v288: 단계는 본문 아래 둘째 줄에 줄 너비 그대로(시간 칸 밑까지) 펼쳐요. 좁은 화면에서 글자가 한 줄에 몇 자씩 끊기지 않게
  // v287: 본문은 줄 전체를 덮는 '고치기' 단추 위에 + · 단계 체크를 얹은 모양 (단추 안에 단추를 넣지 않으려고)
  function row(x, m, opt = {}) {
    const r = m[x.id], ed = opt.edit !== false, L = steps(x), canAdd = ed && !x.done && !L.length && ui.tdStep !== x.id;   // 단계가 있으면 + 는 마지막 차수 줄로
    return `<li class="tdo-it" data-id="${x.id}" data-done="${!!x.done}"${x.hd && !x.done && L.length ? ' data-hd' : ''}>
      <button type="button" class="tdo-del" data-act="tdo-del" data-id="${x.id}" tabindex="-1" aria-label="${esc(x.t)} 지우기">${TRASH}<span>삭제</span></button>
      <div class="tdo-in">
      ${chkHTML(x, L, ed)}
      <div class="tdo-body"><button type="button" class="tdo-hit" data-act="tdo-edit" data-id="${x.id}" aria-label="${esc(x.t)} 고치기"></button>
        <span class="tdo-tl"><b class="tdo-t">${esc(x.t)}</b>${ageTag(x)}${!x.m && canAdd ? plusBtn(x) : ''}</span>
        ${x.m ? `<span class="tdo-m">${SUB}<span>${esc(x.m)}${canAdd ? plusBtn(x) : ''}</span></span>` : ''}
        ${r && !x.done ? `<span class="tdo-at num">${CLOCK}${esc(atLabel(r))} 일정</span>` : ''}</div>
      ${ed && !x.done ? `<button type="button" class="tdo-min num" data-act="tdo-min" data-id="${x.id}" data-on="${!!+x.min}" aria-label="${esc(x.t)} 예상 시간 ${+x.min ? fmtMin(x.min) : '정하기'}">${+x.min ? fmtMin(x.min) : '–분'}</button>`
        : x.min ? `<span class="tdo-min-v num">${fmtMin(x.min)}</span>` : '<span></span>'}
      ${opt.grip ? `<button type="button" class="tdo-grip" data-id="${x.id}" aria-label="${esc(x.t)} 순서 바꾸기 · 위아래 화살표">${GRIP}</button>` : '<span></span>'}
      ${stepsHTML(x, ed)}
      </div>
    </li>`;
  }

  /* ---------- 플래너 > 할 일 탭 ----------
     위 주간 날짜 바(v261): 오늘 · 앞날 = 지금 목록(남은 일 + 그날 끝낸 일), 지난 날 = 그날 끝낸 기록. 끝낸 일이 있는 날에 점 */
  function todoView(head, tabs) {
    const m = evMap(); syncDone(m);
    const date = ui.date || T(), past = date < T();
    const h = head.replace(/<button[^>]*data-act="ev-new"[^>]*>[^<]*<\/button>/, past ? '' : '<button class="btn btn--primary btn--sm" data-act="tdo-focus">할 일 추가</button>');
    const bar = A.dateBar('todo');
    if (past) {
      const done = doneOn(date);
      return `${h}${tabs}${bar}
      <section class="sec td" aria-labelledby="h-td">
        <header><h2 id="h-td">이날 끝낸 일</h2>${done.length ? `<span class="meta num">${done.length}개${sumMin(done) ? ` · ${fmtMin(sumMin(done))}` : ''}</span>` : ''}</header>
        ${done.length ? `<ul class="tdo-list">${done.map(x => row(x, m, { edit: false })).join('')}</ul>` : '<p class="muted tdo-empty">이날 끝낸 할 일이 없어요.</p>'}
      </section></div>`;
    }
    const open = openOf(), today = date === T() ? doneToday() : [], n = open.length + today.length, left = sumMin(open);
    return `${h}${tabs}${bar}
      <section class="sec td" aria-labelledby="h-td">
        <header><h2 id="h-td">할 일</h2>${n ? `<span class="meta num">${left ? `남은 예상 ${fmtMin(left)} · ` : ''}${today.length}/${n}</span>` : ''}</header>
        ${n ? `<ul class="tdo-list" id="tdo-list">${open.map(x => row(x, m, { grip: open.length > 1 })).join('')}${today.map(x => row(x, m)).join('')}</ul>` : ''}
        <form class="tdo-add" data-form="tdo-add" autocomplete="off">
          <label class="tdo-add-ic" for="tdo-t" aria-hidden="true">${PLUS}</label>
          <div class="tdo-add-f">
            <input class="tdo-add-t" id="tdo-t" name="t" placeholder="할 일 추가" aria-label="할 일 제목" maxlength="60" enterkeyhint="next" value="${esc(ui.tdDraftT || '')}">
            <span class="tdo-add-m"${ui.tdDraftT ? '' : ' hidden'}>${SUB}<input id="tdo-m" name="m" placeholder="메모 (없으면 비워 두기)" aria-label="메모" maxlength="80" enterkeyhint="done" value="${esc(ui.tdDraftM || '')}"></span>
          </div>
          <button type="submit" class="tdo-add-go" aria-label="추가"${ui.tdDraftT ? '' : ' hidden'}>추가</button>
        </form>
        ${!n ? '<p class="muted tdo-empty">제목을 적고 엔터, 아래 한 줄 메모를 적고 엔터로 추가해요. 오른쪽 칸에 걸릴 시간(분)도 적을 수 있어요.</p>' : ''}
      </section>
    </div>`;
  }

  /* 달력 칸 숫자 (v303): 그날 끝낸 일 / 그날 할 일(끝낸 일 + 그날 끝에 남아 있던 일)
     · 지난 날: 그날까지 적어 둔 일 중 그날 끝에 안 끝난 일(x.at ≤ 그날, 끝낸 날이 그 뒤) = 남은 일
     · 오늘: 지금 남은 일. 앞날 · 끝낸 일 없는 지난 날은 숫자 없이 비워 둬요(달력이 숫자로 빽빽해지지 않게) */
  function dayCnt(k) {
    const t = T(); if (k > t) return null;
    let d = 0, left = 0;
    list().forEach(x => {
      if (x.done && x.doneDay === k) d++;
      else if (k === t ? !x.done : x.at && dayOf(x.at) <= k && (!x.done || (x.doneDay && x.doneDay > k))) left++;
    });
    return d || (k === t && left) ? { d, n: d + left } : null;
  }
  function calLeg(ym, m) {
    const ds = list().filter(x => x.done && x.doneDay && x.doneDay.slice(0, 7) === ym), days = new Set(ds.map(x => x.doneDay)).size;
    return `<p><span>${m}월 끝낸 할 일 <b class="num">${ds.length}</b>개 · <b class="num">${days}</b>일</span></p>
      <p class="cal-ct-key"><span class="cal-ct num" aria-hidden="true"><em>3</em>/5</span><span>끝낸 일 / 그날 할 일</span></p>`;
  }
  A.CAL.todo = { get: () => ui.date || T(), set: k => { ui.date = k; }, has: k => list().some(x => x.done && x.doneDay === k), cnt: dayCnt, leg: calLeg, mark: '할 일을 끝낸 날', max: () => null };

  /* ---------- 오늘 화면 요약 ---------- */
  const TODAY_N = 3;
  function todayCard() {
    const open = openOf(); if (!open.length) return '';
    const m = evMap(), more = open.length - TODAY_N;
    return `<section class="sec tdo-home" aria-labelledby="h-tdh"><header><h2 id="h-tdh">할 일</h2><button type="button" class="tdo-home-all" data-act="tdo-go">${open.length}개 남음${CHEV}</button></header>
      <ul class="tdo-list">${open.slice(0, TODAY_N).map(x => row(x, m, { edit: false })).join('')}</ul>
      ${more > 0 ? `<button type="button" class="tdo-more" data-act="tdo-go">${more}개 더 보기</button>` : ''}
    </section>`;
  }
  const baseToday = views.today;
  views.today = function () {
    const html = baseToday.apply(this, arguments);
    if (homeDate() !== T()) return html;
    const c = todayCard(); if (!c) return html;
    const k = html.indexOf('<section class="sec" aria-labelledby="h-sched">');
    return k < 0 ? html : html.slice(0, k) + c + html.slice(k);
  };

  /* ---------- 예상 시간 타임피커 (v264) ----------
     기도 목표와 같은 돌려 고르기: 시간 0–8 · 분 0–55(5분 단위) + 자주 쓰는 길이 칩. 줄의 '–분'을 누르면 작은 시트로 */
  const PK_H = 36, QUICK = [15, 30, 45, 60, 90];
  function pickerHTML(v) {
    v = Math.round(v / 5) * 5;
    const col = (k, n, step, sel) => `<div class="pk-col" data-k="${k}" tabindex="0" aria-label="${k === 'h' ? '시간' : '분'}">${Array.from({ length: n }, (_, i) => `<span data-v="${i * step}"${i * step === sel ? ' data-sel' : ''}>${i * step}</span>`).join('')}</div>`;
    return `<div class="pr-pick tdo-pick" role="group" aria-label="예상 시간 고르기"><div class="pk-cols">${col('h', 9, 1, Math.min(8, Math.floor(v / 60)))}<span class="pk-u">시간</span>${col('m', 12, 5, v % 60)}<span class="pk-u">분</span></div>
      <div class="chips tdo-q" role="group" aria-label="자주 쓰는 길이">${QUICK.map(m => `<button type="button" class="chip" data-q="${m}">${fmtMin(m)}</button>`).join('')}</div></div>`;
  }
  function pickSet(root, v) {
    $$('.pk-col', root).forEach(c => { const n = c.dataset.k === 'h' ? Math.floor(v / 60) : v % 60; const i = [...c.children].findIndex(x => +x.dataset.v === n); if (i >= 0) c.scrollTo({ top: i * PK_H, behavior: 'smooth' }); });
  }
  function pickInit(root) {
    $$('.pk-col', root).forEach(c => {
      const s0 = $('[data-sel]', c); if (s0) c.scrollTop = [...c.children].indexOf(s0) * PK_H;
      c.addEventListener('scroll', () => { const i = Math.round(c.scrollTop / PK_H); [...c.children].forEach((x, j) => x.toggleAttribute('data-sel', j === i)); }, { passive: true });
      c.addEventListener('click', e => { const x = e.target.closest('[data-v]'); if (x) c.scrollTo({ top: [...c.children].indexOf(x) * PK_H, behavior: 'smooth' }); });
      c.addEventListener('keydown', e => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); c.scrollBy({ top: e.key === 'ArrowUp' ? -PK_H : PK_H, behavior: 'smooth' }); });
    });
    $$('.tdo-q [data-q]', root).forEach(b => b.addEventListener('click', () => pickSet(root, +b.dataset.q)));
  }
  const pickVal = root => $$('.pk-col', root).reduce((a, c) => { const x = c.children[Math.round(c.scrollTop / PK_H)]; return a + (x ? +x.dataset.v * (c.dataset.k === 'h' ? 60 : 1) : 0); }, 0);
  // v289: sid 가 있으면 그 완료 단계의 예상 시간 (z.min)
  function minSheet(id, sid) {
    const t0 = list().find(z => z.id === id); if (!t0) return;
    const k = sid ? steps(t0).findIndex(z => z.id === sid) : -1, x = sid ? steps(t0)[k] : t0; if (!x) return;
    openSheet(`${sheetHead('예상 시간', sid ? `${k + 1}차 · ${x.t}` : x.t)}
      ${pickerHTML(+x.min || 0)}
      <div class="sh-foot"><button type="button" class="btn btn--line" id="tdm-clear"${+x.min ? '' : ' disabled'}>비우기</button><button type="button" class="btn btn--primary" id="tdm-ok">정하기</button></div>`, el => {
      const pk = $('.tdo-pick', el); pickInit(pk);
      $('#tdm-ok', el).addEventListener('click', () => { const v = pickVal(pk); closeSheet(); commit(() => { x.min = v; }); });
      $('#tdm-clear', el).addEventListener('click', () => { closeSheet(); commit(() => { x.min = 0; }); });
    });
  }

  /* ---------- 고치기 시트 ---------- */
  function editSheet(id) {
    const x = list().find(z => z.id === id); if (!x) return;
    const r = evMap()[id];
    openSheet(`${sheetHead('할 일', x.done ? `${md(x.doneDay || T())}에 끝냄` : '제목 · 메모 · 완료 단계 · 예상 시간')}
      <form class="form" id="tdf" autocomplete="off">
        <div class="fld"><label for="tdf-t">제목</label><input class="inp" id="tdf-t" name="t" value="${esc(x.t)}" maxlength="60" required enterkeyhint="next"></div>
        <div class="fld"><label for="tdf-m">메모</label><input class="inp" id="tdf-m" name="m" value="${esc(x.m || '')}" maxlength="80" placeholder="예: 일정 확인 필요" enterkeyhint="done"></div>
        <div class="fld"><span class="lbl">완료 단계</span><ol class="tdo-ssh" id="tdf-steps">${steps(x).map(stepRowSh).join('')}</ol>
          <button type="button" class="tdo-ssh-add" id="tdf-sadd">${PLUS_S}<span>${steps(x).length + 1}차 더하기</span></button></div>
        ${x.done ? '' : `<div class="fld"><span class="lbl tdo-mlbl" id="tdf-mlbl">예상 시간</span>${pickerHTML(+x.min || 0)}</div>`}
        <div class="row tdo-sh-acts">${x.done ? '' : `<button type="button" class="btn btn--line btn--sm" id="tdf-sched">${CLOCK}${r ? '일정 다시 넣기' : '스케줄에 넣기'}</button>`}<button type="button" class="btn btn--danger btn--sm" id="tdf-del">삭제</button></div>
        ${r && !x.done ? `<p class="muted">${esc(atLabel(r))} 일정에 넣어 두었어요. 그 일정을 마치면 이 할 일도 끝낸 것으로 바뀌어요.</p>` : ''}
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary" type="submit">저장</button></div>
      </form>`, el => {
      const f = $('#tdf', el), pk = $('.tdo-pick', el); if (pk) pickInit(pk);
      // 완료 단계: 지우면 번호를 다시 매기고, 저장할 때 빈 칸은 빼요. 이미 마친 단계는 마친 시각을 그대로
      const ol = $('#tdf-steps', el), renum = () => { $$('li', ol).forEach((li, i) => { $('.tdo-sn', li).textContent = `${i + 1}차`; $('input', li).setAttribute('aria-label', `${i + 1}차 완료 기준`); }); $('#tdf-sadd span', el).textContent = `${$$('li', ol).length + 1}차 더하기`; };
      ol.addEventListener('click', e => { const b = e.target.closest('.tdo-ssh-x'); if (!b) return; const li = b.closest('li'); if (li.dataset.k === tgt) target(''); li.remove(); renum(); const lb = tgt && $(`li[data-k="${tgt}"] .tdo-sn`, ol); if (lb) $('#tdf-mlbl b', el).textContent = lb.textContent; });
      ol.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault(); });
      $('#tdf-sadd', el).addEventListener('click', () => { ol.insertAdjacentHTML('beforeend', stepRowSh({ id: '', t: '' }, $$('li', ol).length)); const li = $('li:last-child', ol); li.dataset.k = `n${nk++}`; renum(); $('input', li).focus(); });
      /* v292: 예상 시간 칸 하나가 지금 적는 칸을 따라가요. 차수 칸을 적는 동안은 '2차 예상 시간'으로 바뀌고 그 차수의 시간이 들어가요.
         제목 · 메모 칸으로 돌아가면 할 일 전체 시간. 고른 값은 칸을 옮길 때마다 붙잡아 두었다가 저장할 때 한 번에 써요 */
      let nk = 0; $$('li', ol).forEach(li => { li.dataset.k = li.dataset.sid || `n${nk++}`; });
      const mins = { '': +x.min || 0 }; steps(x).forEach(z => { mins[z.id] = +z.min || 0; });
      let tgt = '';
      const setPick = v => { v = Math.round(v / 5) * 5; $$('.pk-col', pk).forEach(c => { const n = c.dataset.k === 'h' ? Math.min(8, Math.floor(v / 60)) : v % 60, i = [...c.children].findIndex(z => +z.dataset.v === n); if (i >= 0) c.scrollTop = i * PK_H; }); };
      const minTag = li => { const sd = $('.tdo-sm', li), v = mins[li.dataset.k]; if (sd) sd.textContent = v ? fmtMin(v) : ''; };
      const target = k => {
        if (!pk || k === tgt) return;
        mins[tgt] = pickVal(pk); const was = tgt ? $(`li[data-k="${tgt}"]`, ol) : null; if (was) { was.classList.remove('on'); minTag(was); }
        tgt = k; const li = k ? $(`li[data-k="${k}"]`, ol) : null; if (li) li.classList.add('on');
        const lb = $('#tdf-mlbl', el); lb.innerHTML = li ? `<b>${esc($('.tdo-sn', li).textContent)}</b> 예상 시간` : '예상 시간';
        setPick(mins[k] || 0);
      };
      if (pk) {
        f.addEventListener('focusin', e => { const li = e.target.closest('#tdf-steps li'); if (li) target(li.dataset.k); else if (e.target === f.t || e.target === f.m) target(''); });
      }
      const save = () => { const t = f.t.value.trim(); if (!t) { f.t.classList.add('is-err'); return false; } if (pk) mins[tgt] = pickVal(pk);
        const old = steps(x), ns = $$('li', ol).map(li => { const tt = $('input', li).value.trim(), o = old.find(z => z.id && z.id === li.dataset.sid); if (!tt) return null; const z = Object.assign({}, o || { id: D.uid('ts'), done: false, doneAt: null, at: Date.now() }, { t: tt }); if (pk) { if (mins[li.dataset.k]) z.min = mins[li.dataset.k]; else delete z.min; } return z; }).filter(Boolean);
        commit(() => { x.t = t; x.m = f.m.value.trim(); if (pk) x.min = mins['']; if (ns.length) x.steps = ns; else delete x.steps; }); return true; };
      f.t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); f.m.focus(); } });
      f.addEventListener('submit', e => { e.preventDefault(); if (save()) closeSheet(); });
      $('#tdf-del', el).addEventListener('click', () => { closeSheet(); delTodo(id); });
      const sc = $('#tdf-sched', el);
      if (sc) sc.addEventListener('click', () => { if (!save()) return; closeSheet(); setTimeout(() => toSched(id), 0); });
    });
  }
  const XS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3.2 3.2 5.6 5.6M8.8 3.2 3.2 8.8"/></svg>';
  function stepRowSh(z, i) {
    return `<li data-sid="${z.id || ''}" data-done="${!!z.done}"><span class="tdo-sn num">${i + 1}차</span><input class="tdo-ssh-in" value="${esc(z.t)}" maxlength="60" placeholder="어디까지 하면 완료?" aria-label="${i + 1}차 완료 기준"><span class="tdo-sd num"><span class="tdo-sm">${+z.min ? fmtMin(z.min) : ''}</span>${z.done && z.doneAt ? `<span class="tdo-sdone">${stamp(z.doneAt)} 마침</span>` : ''}</span><button type="button" class="tdo-ssh-x" aria-label="${i + 1}차 지우기">${XS}</button></li>`;
  }
  // 스케줄에 넣기: 오늘(없으면 내일) 다음 빈 칸에서 시작하는 일정(예상 시간 · 없으면 1시간)으로 시트를 열어요. 시각 · 길이는 시트에서 고쳐요
  function toSched(id) {
    const x = list().find(z => z.id === id); if (!x) return;
    const len = +x.min || 60;   // 예상 시간이 있으면 그 길이로 (v261)
    let date = T(), sl = A.freeSlots(date, len, 1);
    if (!sl.length) { date = D.addDays(date, 1); sl = A.freeSlots(date, len, 1); }
    const a = Math.min(sl.length ? Math.ceil(sl[0] / 5) * 5 : 9 * 60, 1440 - len);
    openEvent(date, null, { title: x.t, memo: x.m || '', start: D.fromMin(a), end: D.fromMin(Math.min(a + len, 1440)), cat: 'work', src: { t: 'todo', ref: id } });
  }

  /* ---------- 왼쪽으로 밀어 지우기 (v264) ----------
     줄을 오른쪽에서 왼쪽으로 밀면 뒤의 빨간 [삭제]가 드러나요. 반 넘게 밀면 열린 채로, 덜 밀면 제자리로.
     한 번에 한 줄만 열리고, 다른 곳을 누르면 닫혀요. 지운 뒤에는 알림에서 되돌릴 수 있어요 */
  const DEL_W = 76;
  let sw = null, swOpen = null;
  const swSet = (li, x) => { const n = $('.tdo-in', li); if (n) n.style.transform = x ? `translateX(${x}px)` : ''; };
  // 삭제 칸은 밀 때 · 열려 있을 때만 보여요 (닫힌 줄 모서리에 빨강이 비치지 않게). 닫히는 움직임이 끝난 뒤 숨겨요
  const swHide = li => setTimeout(() => { if (li !== swOpen && !li.classList.contains('swiping')) li.classList.remove('sw-on'); }, 240);
  const swClose = () => { const li = swOpen; swOpen = null; if (li && li.isConnected) { swSet(li, 0); swHide(li); } };
  function delTodo(id) {
    const x = list().find(z => z.id === id); if (!x) return;
    const b = snapshot(); swOpen = null;
    commit(s => { s.todos = list().filter(z => z.id !== id); });
    toast(`'${x.t}'을 지웠어요`, () => restore(b));
  }
  document.addEventListener('pointerdown', e => {
    const n = e.target.closest && e.target.closest('.tdo-in');
    if (swOpen && !(e.target.closest && e.target.closest('.tdo-del'))) { const was = swOpen; swClose(); if (n && was.contains(n)) { sw = { cancel: true }; return; } }
    if (!n || e.target.closest('.tdo-grip, .tdo-min, .tdo-plus, .tdo-sc, .tdo-sadd') || e.button > 0) return;
    sw = { li: n.parentNode, x0: e.clientX, y0: e.clientY, dx: 0, on: false };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!sw || sw.cancel || drag) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (dx > -8) return; sw.on = true; sw.li.classList.add('swiping', 'sw-on'); }
    sw.dx = Math.max(-DEL_W - 24, Math.min(0, dx)); swSet(sw.li, sw.dx);
  });
  const swEnd = () => {
    if (!sw) return; const d = sw; sw = null; if (!d.cancel && !d.on) return;
    if (d.on) { d.li.classList.remove('swiping'); if (d.dx < -DEL_W / 2) { swSet(d.li, -DEL_W); swOpen = d.li; } else { swSet(d.li, 0); swHide(d.li); } }
    // 민 뒤 · 열린 줄을 눌러 닫은 뒤에 따라오는 클릭(고치기 시트 열기 · 체크)은 막아요
    const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 350);
  };
  document.addEventListener('pointerup', swEnd); document.addEventListener('pointercancel', swEnd);

  /* ---------- 순서 바꾸기 (손잡이를 끌기 · 키보드 위아래) ---------- */
  function moveTo(id, to) {
    const all = list(), from = all.findIndex(z => z.id === id); if (from < 0) return;
    const [x] = all.splice(from, 1); all.splice(Math.max(0, Math.min(all.length, to)), 0, x);
  }
  // 보이는 순서(끝내지 않은 것)에서 k 번째 앞 · 뒤로 → 전체 배열 자리로 바꿔서
  function moveOpen(id, dir) {
    const open = openOf(), i = open.findIndex(z => z.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= open.length) return false;
    const all = list(), ti = all.indexOf(open[j]);
    moveTo(id, ti); return true;
  }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const g = e.target.closest && e.target.closest('.tdo-grip'); if (!g) return;
    const li = g.closest('.tdo-it'), ul = li.parentNode;
    const its = $$('.tdo-it', ul).filter(x => x.dataset.done !== 'true');
    e.preventDefault();
    drag = { id: li.dataset.id, li, its, y0: e.clientY, tops: its.map(x => x.offsetTop), h: li.offsetHeight + parseFloat(getComputedStyle(ul).rowGap || 0), i0: its.indexOf(li), i: its.indexOf(li) };
    li.classList.add('drag'); ul.classList.add('dragging');
    try { g.setPointerCapture(e.pointerId); } catch (x) { }
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y0, n = drag.its.length;
    drag.li.style.transform = `translateY(${dy}px)`;
    const i = Math.max(0, Math.min(n - 1, drag.i0 + Math.round(dy / drag.h)));
    drag.i = i;
    drag.its.forEach((x, k) => { if (x === drag.li) return; let s = 0; if (drag.i0 < k && k <= i) s = -drag.h; if (i <= k && k < drag.i0) s = drag.h; x.style.transform = s ? `translateY(${s}px)` : ''; });
  });
  const endDrag = () => {
    if (!drag) return; const d = drag; drag = null;
    d.its.forEach(x => { x.style.transform = ''; }); d.li.classList.remove('drag'); d.li.parentNode.classList.remove('dragging');
    if (d.i === d.i0) return;
    const target = d.its[d.i].dataset.id;
    commit(() => { const all = list(); moveTo(d.id, all.findIndex(z => z.id === target)); });
  };
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('.tdo-grip');
    if (g && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault(); const id = g.dataset.id;
      if (moveOpen(id, e.key === 'ArrowUp' ? -1 : 1)) { commit(); const b = $(`.tdo-grip[data-id="${id}"]`); if (b) b.focus(); }
      return;
    }
    // 빠르게 적기: 제목 엔터 → 메모, 메모 엔터 → 추가 (메모는 비워 둬도 돼요)
    if (e.key === 'Enter' && !e.isComposing && e.target.id === 'tdo-t') { e.preventDefault(); if (!e.target.value.trim()) return; const mm = $('#tdo-m'); mm.parentNode.hidden = false; mm.focus(); }
  });
  // 적던 것은 다시 그려도 남게 (동기화로 화면이 새로 그려질 때)
  document.addEventListener('input', e => {
    if (e.target.id === 'tdo-t') { ui.tdDraftT = e.target.value; const on = !!e.target.value.trim(); const f = e.target.form; $('.tdo-add-m', f).hidden = !on && !$('#tdo-m', f).value; $('.tdo-add-go', f).hidden = !on; }
    if (e.target.id === 'tdo-m') ui.tdDraftM = e.target.value;
    if (e.target.id === 'tdo-sin') ui.tdStepDraft = e.target.value;
  });

  // 단계 칸 (v287): 엔터 = 넣고 다음 차수 칸 그대로, 빈 칸 엔터 · Esc · 칸 밖으로 나가면(비어 있을 때) 닫기
  // iOS 는 누른 그 순간(같은 이벤트 안)에 포커스해야 키보드가 올라와요. 그래서 바로 하고, 혹시 몰라 다음 프레임에 한 번 더
  const stepFocus = () => { const f = () => { const n = $('#tdo-sin'); if (n && document.activeElement !== n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }; f(); requestAnimationFrame(f); };
  const stepClose = () => { if (!ui.tdStep) return; ui.tdStep = null; ui.tdStepDraft = ''; render(); };
  forms['tdo-step-add'] = f => {
    const t = f.s.value.trim(); if (!t) { stepClose(); return; }
    const x = list().find(z => z.id === f.dataset.id); if (!x) { stepClose(); return; }
    ui.tdStepDraft = '';
    if (!Array.isArray(x.steps)) x.steps = [];
    const z = { id: D.uid('ts'), t, done: false, doneAt: null, at: Date.now() }; x.steps.push(z); S.save();
    // 다시 그리지 않고 새 줄만 끼워 넣어요. 적는 칸이 그대로 남아야 iOS 키보드가 내려가지 않고 바로 다음 차수를 적을 수 있어요
    const li = f.closest('.tdo-sadd'), n = x.steps.length, cur = x.steps.findIndex(y => !y.done);
    if (!li) { render(); stepFocus(); return; }
    li.insertAdjacentHTML('beforebegin', stepLi(x, z, n - 1, true, cur === n - 1));
    $('.tdo-sn', li).textContent = `${n + 1}차`; f.s.value = ''; f.s.placeholder = '다음엔 어디까지?'; f.s.setAttribute('aria-label', `${n + 1}차 완료 기준`);
    const chk = $(`.tdo-it[data-id="${x.id}"] .tdo-in>.chk`); if (chk) chk.outerHTML = chkHTML(x, steps(x), true);
    const pl = $(`.tdo-it[data-id="${x.id}"] .tdo-plus`); if (pl) pl.setAttribute('aria-label', `${esc(x.t)} · ${n + 1}차 완료 기준 더하기`);
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.id === 'tdo-sin') { e.preventDefault(); e.stopPropagation(); stepClose(); } }, true);
  document.addEventListener('focusout', e => {
    if (e.target.id !== 'tdo-sin') return;
    setTimeout(() => { const a = document.activeElement; if (a && a.id === 'tdo-sin') return; if (!ui.tdStepDraft || !ui.tdStepDraft.trim()) stepClose(); }, 150);
  });

  // 단계 끝내기 (v297): 제목 일(큰 체크)까지 끝나 있고 이게 마지막 차수면 할 일도 함께 끝나요
  const finish = (x, now = Date.now()) => { x.done = true; x.doneDay = T(); x.doneAt = now; };
  const allIn = x => !!x.hd && steps(x).every(z => z.done);
  function stepDone(x, z) {
    z.done = true; z.doneAt = Date.now();
    if (allIn(x)) finish(x, z.doneAt);
  }
  function stepToast(x, z, undo) {
    const L = steps(x), n = L.indexOf(z) + 1, left = L.filter(y => !y.done).length + (x.hd ? 0 : 1);
    if (x.done) return toast(`${n}차까지 마쳐서 '${x.t}'을 끝냈어요`, undo);
    toast(!x.hd && left === 1 ? `${n}차 완료 · 큰 체크로 '${x.t}'만 남았어요` : `${n}차 완료 · 남은 일 ${left}개`, undo);
  }
  /* 큰 체크를 길게 누르기 (v290): 단계가 남은 할 일을 남은 단계까지 한 번에 끝내요 */
  let lp = null, lpDone = false;
  const LP_MS = 550;
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest('.tdo-in>.chk[data-prog]'); if (!c || e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY; lpDone = false;
    c.classList.add('lp');
    lp = { c, x0, y0, t: setTimeout(() => {
      lp = null; c.classList.remove('lp');
      const x = list().find(z => z.id === c.dataset.id); if (!x || x.done) return;
      const b = snapshot(), now = Date.now();
      steps(x).forEach(z => { if (!z.done) { z.done = true; z.doneAt = now; } });
      x.hd = true; x.hdAt = x.hdAt || now; finish(x, now); lpDone = true; S.save();
      if (navigator.vibrate) navigator.vibrate(12);
      pop(c); toast(`차수까지 모두 끝냈어요 · '${x.t}'`, () => restore(b)); setTimeout(render, 380);
      setTimeout(() => { lpDone = false; }, 800);
    }, LP_MS) };
  });
  const lpCancel = () => { if (!lp) return; clearTimeout(lp.t); lp.c.classList.remove('lp'); lp = null; };
  document.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x0, e.clientY - lp.y0) > 10) lpCancel(); });
  document.addEventListener('pointerup', lpCancel); document.addEventListener('pointercancel', lpCancel);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.tdo-in>.chk[data-prog]')) e.preventDefault(); });

  forms['tdo-add'] = f => {
    const t = f.t.value.trim(); if (!t) { f.t.focus(); return; }
    const m = f.m.value.trim(); ui.tdDraftT = ''; ui.tdDraftM = '';
    commit(() => { list().push({ id: D.uid('td'), t, m, done: false, doneDay: null, doneAt: null, at: Date.now() }); });
    const n = $('#tdo-t'); if (n) n.focus();
  };

  Object.assign(acts, {
    'tdo-toggle': el => {
      const x = list().find(z => z.id === el.dataset.id); if (!x) return;
      if (lpDone) { lpDone = false; return; }   // 길게 눌러 모두 끝낸 뒤 따라오는 클릭
      // v297: 차수가 있는 할 일은 큰 체크 = 제목 일만 끝내기(차수는 각자 작은 체크). 차수까지 다 마쳤으면 할 일도 끝나요
      const L = steps(x);
      if (L.length && !x.done) {
        const b = snapshot(); x.hd = !x.hd; x.hdAt = x.hd ? Date.now() : null;
        if (!x.hd) { S.save(); render(); return; }
        if (allIn(x)) finish(x, x.hdAt);
        S.save(); pop(el);
        const left = L.filter(z => !z.done).length;
        toast(x.done ? (openOf().length ? cheer() : '오늘 할 일을 모두 끝냈어요') : `'${x.t}' 끝냄 · 남은 차수 ${left}개`, () => restore(b));
        setTimeout(render, 380); return;
      }
      x.done = !x.done; x.doneDay = x.done ? T() : null; x.doneAt = x.done ? Date.now() : null;
      if (!x.done && L.length) { x.hd = false; x.hdAt = null; }   // 끝낸 할 일을 되돌리면 제목 일부터 다시
      S.save();
      if (x.done) { pop(el); const left = openOf().length; toast(left ? cheer() : '오늘 할 일을 모두 끝냈어요'); setTimeout(render, 380); } else render();
    },
    'tdo-edit': el => editSheet(el.dataset.id),
    // v287: 메모 끝 + → 그 자리에 다음 차수 칸. 이미 열려 있으면 칸으로 포커스만
    // v292: 단계 줄 오른쪽 x (손잡이 아래 칸) → 그 차수를 바로 지우기. 알림에서 되돌리기
    'tdo-step-del': el => {
      const x = list().find(z => z.id === el.dataset.id); if (!x) return;
      const L = steps(x), i = L.findIndex(z => z.id === el.dataset.sid); if (i < 0) return;
      const b = snapshot(), t = L[i].t;
      commit(() => { L.splice(i, 1); if (!L.length) delete x.steps; });
      toast(`${i + 1}차 '${t}'를 지웠어요`, () => restore(b));
    },
    'tdo-step-new': el => { const id = el.dataset.id; if (ui.tdStep !== id) { ui.tdStep = id; ui.tdStepDraft = ''; render(); } stepFocus(); },
    'tdo-step': el => {
      const x = list().find(z => z.id === el.dataset.id), z = x && steps(x).find(y => y.id === el.dataset.sid); if (!z) return;
      if (!z.done) { const b = snapshot(); stepDone(x, z); S.save(); pop(el); stepToast(x, z, () => restore(b)); setTimeout(render, 300); return; }
      z.done = false; z.doneAt = null; S.save(); render();
    },
    'tdo-min': el => minSheet(el.dataset.id, el.dataset.sid),
    'tdo-del': el => delTodo(el.dataset.id),
    'tdo-focus': () => { const n = $('#tdo-t'); if (n) { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.focus(); } },
    'tdo-go': () => { ui.planTab = 'todo'; ui.date = D.today(); go('planner'); scrollTo(0, 0); }
  });

  /* ---------- 빠른 메모의 '할 일' 태그 (v262 · v264) ----------
     오늘 화면 '빠른 메모 · 아이디어' 칸과 빠른 바 연필 시트에서 '할 일'(메모 옆)을 고르면, 글 칸이 그 자리에서
     플래너 할 일 추가와 같은 '제목 + ↳ 메모' 두 칸으로 바뀌어요. 제목 엔터 → 메모, 메모 엔터 → 저장(할 일 목록 맨 아래로) */
  A.todoFields = () => `<div class="mt-todo"><input class="mt-t" name="tt" placeholder="할 일 제목" aria-label="할 일 제목" maxlength="60" enterkeyhint="next" autocomplete="off">
    <span class="mt-m">${SUB}<input name="tm" placeholder="메모 (없으면 비워 두기)" aria-label="할 일 메모" maxlength="80" enterkeyhint="done" autocomplete="off"></span></div>`;
  document.addEventListener('DOMContentLoaded', () => ['memo', 'qmemo'].forEach(k => {
    const base = forms[k]; if (!base) return;
    forms[k] = (f, e) => {
      if ((ui.memoType || 'memo') !== 'todo' || !f.tt) return base(f, e);
      const t = f.tt.value.trim(); if (!t) { f.tt.focus(); return; }
      const m = f.tm.value.trim();
      if (k === 'qmemo') closeSheet();
      commit(() => { list().push({ id: D.uid('td'), t, m, done: false, doneDay: null, doneAt: null, at: Date.now() }); });
      toast(`할 일에 넣었어요 · ${openOf().length}개 남음`);
      if (k === 'memo') { const n = $('[data-form=memo] [name=tt]'); if (n) n.focus(); }
    };
  }));
  // 제목에서 엔터는 메모 칸으로 (제목이 비면 그대로)
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches || !e.target.matches('.mt-t')) return;
    e.preventDefault(); if (e.target.value.trim()) e.target.form.tm.focus();
  });
  // 태그를 바꾸면 그 자리에서 칸만 바꿔요 (다시 그리지 않음). 적던 글은 서로 옮겨 줘요
  const baseType = acts['memo-type'];
  acts['memo-type'] = (el, e) => {
    baseType(el, e);
    const on = el.dataset.t === 'todo';
    $$('form[data-form=memo], form[data-form=qmemo]').forEach(f => {
      if (!f.tt || on === f.hasAttribute('data-todo')) return;
      const ta = f.t, bd = f.b;   // 오늘 화면 칸은 제목(t) + 본문(b) 두 칸 (v277), 빠른 바 시트는 글 칸(t) 하나
      if (bd) {
        if (on) { if ((ta.value.trim() || bd.value.trim()) && !f.tt.value) { f.tt.value = ta.value.trim() || bd.value.trim().split(/\n+/)[0]; f.tm.value = (ta.value.trim() ? bd.value : bd.value.split(/\n+/).slice(1).join('\n')).split(/\n+/).map(x => x.trim()).filter(Boolean).join(' · '); ta.value = ''; bd.value = ''; } }
        else if (f.tt.value.trim() && !ta.value.trim() && !bd.value.trim()) { ta.value = f.tt.value.trim(); bd.value = f.tm.value.trim(); f.tt.value = ''; f.tm.value = ''; if (bd.value) f.setAttribute('data-step2', ''); }
      } else {
      if (on) { const ls = ta.value.split(/\n+/).map(x => x.trim()).filter(Boolean); if (ls.length && !f.tt.value) { f.tt.value = ls[0]; f.tm.value = ls.slice(1).join(' · '); ta.value = ''; } }
      else if (f.tt.value.trim() && !ta.value.trim()) { ta.value = [f.tt.value.trim(), f.tm.value.trim()].filter(Boolean).join('\n'); f.tt.value = ''; f.tm.value = ''; }
      }
      f.toggleAttribute('data-todo', on);
      (on ? f.tt : ta).focus();
    });
  };

  A.todoView = todoView;
  A.todos = { list, openOf, toSched };
})();
