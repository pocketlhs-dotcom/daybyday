/* DAY BY DAY · 플래너 > 할 일 탭 (v260)
   · 플래너 위 탭: 스케줄 | 할 일 | 식단&운동. 한 줄 = 제목(굵게) + 아래 한 줄 메모(선택). 하루 3–7개 정도를 생각한 짧은 목록
   · 날짜에 묶지 않는 이어지는 목록이에요. 못 끝낸 일은 다음 날에도 그대로 남고, 끝낸 일은 그날까지 아래에 보이다가 '끝낸 일'로 접혀요
   · 저장: state.todos = [{ id, t 제목, m 메모, done, doneDay 'YYYY-MM-DD', doneAt, at 만든 때 }] (동기화 core 문서). 배열 순서 = 보이는 순서
   · 스케줄에 넣기: 일정 추가 시트를 제목 · 메모를 채워 열어요. 만든 일정은 src { t: 'todo', ref: 할 일 id } 로 이어져 줄에 시각이 보이고,
     그 일정을 마치면 할 일도 끝낸 것으로 따라가요
   · v261: 위에 주간 날짜 바(지난 날 = 그날 끝낸 기록) · 줄마다 예상 시간(분) min · 손잡이는 줄 가운데
   · v262: 빠른 메모 칸의 '할 일' 태그로 저장하면 여기로 (아래 '빠른 메모의 할 일 태그')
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

  // 한 줄: 체크 · 제목 + 메모(+ 넣은 일정 시각) · 예상 시간(분) · 손잡이. 시간 · 손잡이는 줄 높이 가운데 (v261)
  function row(x, m, opt = {}) {
    const r = m[x.id], ed = opt.edit !== false;
    return `<li class="tdo-it" data-id="${x.id}" data-done="${!!x.done}">
      <button type="button" class="chk" role="checkbox" aria-checked="${!!x.done}" data-act="tdo-toggle" data-id="${x.id}" aria-label="${esc(x.t)}${x.done ? ' · 끝냄 · 눌러서 되돌리기' : ' · 끝내기'}"></button>
      <button type="button" class="tdo-body" data-act="tdo-edit" data-id="${x.id}" aria-label="${esc(x.t)} 고치기"><b class="tdo-t">${esc(x.t)}</b>${x.m ? `<span class="tdo-m">${SUB}<span>${esc(x.m)}</span></span>` : ''}${r && !x.done ? `<span class="tdo-at num">${CLOCK}${esc(atLabel(r))} 일정</span>` : ''}</button>
      ${ed && !x.done ? `<label class="tdo-min" title="예상 시간(분)"><input class="num" data-bind="tdo-min" data-id="${x.id}" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${+x.min || ''}" placeholder="–" aria-label="${esc(x.t)} 예상 시간(분)" enterkeyhint="done"><span>분</span></label>`
        : x.min ? `<span class="tdo-min-v num">${fmtMin(x.min)}</span>` : '<span></span>'}
      ${opt.grip ? `<button type="button" class="tdo-grip" data-id="${x.id}" aria-label="${esc(x.t)} 순서 바꾸기 · 위아래 화살표">${GRIP}</button>` : '<span></span>'}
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
          <span class="tdo-add-ic" aria-hidden="true">${PLUS}</span>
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

  A.CAL.todo = { get: () => ui.date || T(), set: k => { ui.date = k; }, has: k => list().some(x => x.done && x.doneDay === k), mark: '할 일을 끝낸 날', max: () => null };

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

  /* ---------- 고치기 시트 ---------- */
  function editSheet(id) {
    const x = list().find(z => z.id === id); if (!x) return;
    const r = evMap()[id];
    openSheet(`${sheetHead('할 일', x.done ? `${md(x.doneDay || T())}에 끝냄` : '제목 · 메모 · 예상 시간')}
      <form class="form" id="tdf" autocomplete="off">
        <div class="fld"><label for="tdf-t">제목</label><input class="inp" id="tdf-t" name="t" value="${esc(x.t)}" maxlength="60" required enterkeyhint="next"></div>
        <div class="fld"><label for="tdf-m">메모</label><input class="inp" id="tdf-m" name="m" value="${esc(x.m || '')}" maxlength="80" placeholder="예: 일정 확인 필요" enterkeyhint="done"></div>
        <div class="fld"><label for="tdf-n">예상 시간(분)</label><input class="inp num tdf-n" id="tdf-n" name="n" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${+x.min || ''}" placeholder="예: 30" enterkeyhint="done"></div>
        <div class="row tdo-sh-acts">${x.done ? '' : `<button type="button" class="btn btn--line btn--sm" id="tdf-sched">${CLOCK}${r ? '일정 다시 넣기' : '스케줄에 넣기'}</button>`}<button type="button" class="btn btn--danger btn--sm" id="tdf-del">삭제</button></div>
        ${r && !x.done ? `<p class="muted">${esc(atLabel(r))} 일정에 넣어 두었어요. 그 일정을 마치면 이 할 일도 끝낸 것으로 바뀌어요.</p>` : ''}
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary" type="submit">저장</button></div>
      </form>`, el => {
      const f = $('#tdf', el);
      const save = () => { const t = f.t.value.trim(); if (!t) { f.t.classList.add('is-err'); return false; } commit(() => { x.t = t; x.m = f.m.value.trim(); x.min = Math.min(999, +f.n.value.replace(/[^0-9]/g, '') || 0); }); return true; };
      f.t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); f.m.focus(); } });
      f.addEventListener('submit', e => { e.preventDefault(); if (save()) closeSheet(); });
      $('#tdf-del', el).addEventListener('click', () => { const b = snapshot(); closeSheet(); commit(s => { s.todos = list().filter(z => z.id !== id); }); toast(`'${x.t}'을 지웠어요`, () => restore(b)); });
      const sc = $('#tdf-sched', el);
      if (sc) sc.addEventListener('click', () => { if (!save()) return; closeSheet(); setTimeout(() => toSched(id), 0); });
    });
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
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-bind=tdo-min]')) { e.preventDefault(); e.target.blur(); return; }
    // 빠르게 적기: 제목 엔터 → 메모, 메모 엔터 → 추가 (메모는 비워 둬도 돼요)
    if (e.key === 'Enter' && !e.isComposing && e.target.id === 'tdo-t') { e.preventDefault(); if (!e.target.value.trim()) return; const mm = $('#tdo-m'); mm.parentNode.hidden = false; mm.focus(); }
  });
  // 예상 시간을 다 적고 나가면 머리의 '남은 예상'을 새로
  document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-bind=tdo-min]')) setTimeout(() => { const a = document.activeElement; if (!a || !a.matches('input,textarea')) render(); }, 120); });
  // 적던 것은 다시 그려도 남게 (동기화로 화면이 새로 그려질 때)
  document.addEventListener('input', e => {
    if (e.target.id === 'tdo-t') { ui.tdDraftT = e.target.value; const on = !!e.target.value.trim(); const f = e.target.form; $('.tdo-add-m', f).hidden = !on && !$('#tdo-m', f).value; $('.tdo-add-go', f).hidden = !on; }
    if (e.target.id === 'tdo-m') ui.tdDraftM = e.target.value;
  });

  // 예상 시간(분): 적는 대로 저장 (다시 그리지 않아 칸을 놓치지 않게). 숫자만 · 최대 999
  A.binds['tdo-min'] = el => {
    const v = el.value.replace(/[^0-9]/g, '').slice(0, 3); if (v !== el.value) el.value = v;
    const x = list().find(z => z.id === el.dataset.id); if (!x) return;
    x.min = +v || 0; S.save();
  };
  forms['tdo-add'] = f => {
    const t = f.t.value.trim(); if (!t) { f.t.focus(); return; }
    const m = f.m.value.trim(); ui.tdDraftT = ''; ui.tdDraftM = '';
    commit(() => { list().push({ id: D.uid('td'), t, m, done: false, doneDay: null, doneAt: null, at: Date.now() }); });
    const n = $('#tdo-t'); if (n) n.focus();
  };

  Object.assign(acts, {
    'tdo-toggle': el => {
      const x = list().find(z => z.id === el.dataset.id); if (!x) return;
      x.done = !x.done; x.doneDay = x.done ? T() : null; x.doneAt = x.done ? Date.now() : null;
      S.save();
      if (x.done) { pop(el); const left = openOf().length; toast(left ? cheer() : '오늘 할 일을 모두 끝냈어요'); setTimeout(render, 380); } else render();
    },
    'tdo-edit': el => editSheet(el.dataset.id),
    'tdo-focus': () => { const n = $('#tdo-t'); if (n) { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.focus(); } },
    'tdo-go': () => { ui.planTab = 'todo'; ui.date = D.today(); go('planner'); scrollTo(0, 0); }
  });

  /* ---------- 빠른 메모의 '할 일' 태그 (v262) ----------
     오늘 화면 '빠른 메모 · 아이디어' 칸과 빠른 바 연필 시트에서 '할 일'을 고르고 저장하면 메모 대신 할 일 목록 맨 아래로.
     첫 줄 = 제목, 다음 줄부터 = 메모. 한 줄이면 '제목 > 메모' · '제목 / 메모'도 나눠요 */
  const TODO_PH = '할 일 제목 · 다음 줄에 메모';
  function splitTodo(text) {
    const ls = text.split(/\n+/).map(x => x.trim()).filter(Boolean);
    if (ls.length > 1) return { t: ls[0].replace(/^[-•·*]\s*/, ''), m: ls.slice(1).map(x => x.replace(/^[>↳ㄴ└-]\s*/, '')).join(' · ') };
    const k = ls[0].search(/\s[>\/]\s/);
    return k > 0 ? { t: ls[0].slice(0, k).trim(), m: ls[0].slice(k + 3).trim() } : { t: ls[0], m: '' };
  }
  function addFromMemo(text) {
    const r = splitTodo(text); if (!r.t) return;
    commit(() => { list().push({ id: D.uid('td'), t: r.t.slice(0, 60), m: r.m.slice(0, 80), done: false, doneDay: null, doneAt: null, at: Date.now() }); });
    toast(`할 일에 넣었어요 · ${openOf().length}개 남음`);
  }
  // 빠른 바 시트(qmemo)는 pray.js 가 뒤에 만들어서, 스크립트를 다 읽은 뒤에 감싸요
  document.addEventListener('DOMContentLoaded', () => ['memo', 'qmemo'].forEach(k => {
    const base = forms[k]; if (!base) return;
    forms[k] = (f, e) => {
      if ((ui.memoType || 'memo') !== 'todo') return base(f, e);
      const text = f.t.value.trim(); if (!text) { f.t.focus(); return; }
      if (k === 'qmemo') closeSheet();
      addFromMemo(text);
      if (k === 'memo') { const inp = $('[data-form=memo] textarea'); if (inp) { inp.value = ''; inp.focus(); } }
    };
  }));
  // 태그를 바꾸면 안내 글도 바로 (할 일: 첫 줄 제목 · 다음 줄 메모)
  const baseType = acts['memo-type'];
  acts['memo-type'] = (el, e) => { baseType(el, e); $$('.memo-ta, .qm-ta').forEach(t => { if (!t.dataset.ph0) t.dataset.ph0 = t.placeholder === TODO_PH ? (t.classList.contains('qm-ta') ? '떠오른 생각 · 깨달은 것' : '떠오른 생각을 바로 적어요') : t.placeholder; t.placeholder = el.dataset.t === 'todo' ? TODO_PH : t.dataset.ph0; }); };

  A.todoView = todoView;
  A.todos = { list, openOf, toSched };
})();
