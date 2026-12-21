/* DAY BY DAY · Faith · Journal · Projects · Growth · Life · Report · Settings + 시작 */
(function () {
  const { D, S, st, ui, views, acts, changes, binds, forms, esc, $, $$, fmtDur, fmtH, dateLabel, shortDate, catTag, verseRef, ICON,
    commit, quiet, render, go, openSheet, closeSheet, sheetHead, confirmBox, toast, pop, cheer, snapshot, restore, emptyBox, verseFields, bindVerseFields, readVerse, bookOptions, catBars, dateBar } = A;

  const seg = (name, cur, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button aria-pressed="${cur === v}" data-act="${name}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const tabs = (name, cur, items) => `<div class="subtabs"><div class="tabs" role="tablist">${items.map(([v, l, n]) => `<button class="tab" role="tab" aria-selected="${cur === v}" data-act="${name}" data-v="${v}">${l}${n != null ? `<b>${n}</b>` : ''}</button>`).join('')}</div></div>`;
  const foot = (ok, extra = '') => `<div class="sh-foot">${extra}<button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">${ok}</button></div>`;
  const field = (id, label, val = '', o = {}) => o.area
    ? `<div class="fld"><label for="${id}">${label}</label><textarea class="inp" id="${id}" name="${o.name || id}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}">${esc(val)}</textarea></div>`
    : `<div class="fld"><label for="${id}">${label}</label><input class="inp ${o.num ? 'num' : ''}" id="${id}" name="${o.name || id}" type="${o.type || 'text'}" value="${esc(val)}" placeholder="${esc(o.ph || '')}" ${o.req ? 'required' : ''} ${o.af ? 'data-af' : ''} ${o.type === 'number' ? 'inputmode="decimal" min="0" step="any"' : ''}></div>`;
  const formSheet = (title, sub, body, ok, onSubmit, extraFoot) => openSheet(`${sheetHead(title, sub)}<form class="form" id="sf" autocomplete="off">${body}${foot(ok, extraFoot)}</form>`, el => {
    const f = $('#sf', el); f.addEventListener('submit', e => { e.preventDefault(); if (onSubmit(f, el) !== false) closeSheet(); }); return el;
  });
  const T = () => D.today();

  /* =====================================================================
     Faith · Daily Bread
     ===================================================================== */
  views.faith = function () {
    const f = st().faith;
    const praying = f.prayers.filter(p => p.status === 'praying').length;
    const t = ui.faithTab;
    const body = { read: faithRead, devo: faithDevo, prayer: faithPrayer, verse: faithVerse, thanks: faithThanks, sermon: faithSermon }[t] || faithRead;
    return `<div class="page"><div class="phead"><div><h1>Daily Bread</h1><p>말씀 · 묵상 · 기도. 점수 없이, 기록만 차곡차곡.</p></div></div>
      ${tabs('faith-tab', t, [['read', '통독'], ['devo', '묵상', f.devotions.length], ['prayer', '기도', praying], ['verse', '말씀', f.verses.length], ['thanks', '감사'], ['sermon', '설교']])}
      ${body()}</div>`;
  };
  function faithRead() {
    const f = st().faith, read = f.read;
    let tot = 0, ot = 0; BIBLE.books.forEach(b => { const n = D.readCount(b.id); tot += n; if (b.t === 'OT') ot += n; });
    const nt = tot - ot, todayN = D.chaptersOn(T()), todayR = D.readOn(T()), nx = nextRead();
    const cur = BIBLE.byId[f.current] || BIBLE.books.find(b => D.readCount(b.id) < b.ch) || BIBLE.books[0];
    const curN = D.readCount(cur.id), r = read[cur.id] || {}, done = curN === cur.ch;
    // 다 읽은 책 다음: 뒤로 가며 아직 덜 읽은 첫 책 (끝까지 가면 처음부터)
    const nb = done ? [...Array(BIBLE.books.length - 1)].map((_, k) => BIBLE.books[(cur.order + k + 1) % BIBLE.books.length]).find(b => D.readCount(b.id) < b.ch) : null;
    const open = !ui.bookShut;   // 지금 책 장 목록 펼침 (지금 책 카드를 다시 누르면 접힘)
    const bookBtn = b => { const n = D.readCount(b.id), full = n === b.ch, now = b.id === cur.id; return `<button class="book" data-act="book" data-id="${b.id}" data-full="${full}" ${now ? `aria-current="true" aria-expanded="${open}" aria-controls="bk-panel"` : ''}><b>${b.name}</b><span>${n}/${b.ch}${full ? '<i class="sr-only"> 다 읽음</i>' : ''}</span><div class="prog"><i style="--v:${n / b.ch * 100}%"></i></div>${full ? `<i class="bk-ok" aria-hidden="true">${ICON.check}</i>` : ''}</button>`; };
    // 장 목록: 누른 책 카드가 있는 줄 바로 아래에 펼침 (위로 올라갔다 내려오는 왕복 없이). 줄 끝 위치는 그린 뒤 placeBookPanel 이 맞춤
    const panel = () => `<section class="sec bk" id="bk-panel" aria-labelledby="h-cur">
          <header><div class="bk-t"><h2 id="h-cur">${cur.name}</h2>${done ? `<span class="badge ok bk-done">${ICON.check}다 읽음</span>` : ''}</div>
            <div class="bk-tools"><button class="ibtn" data-act="ch-all" data-b="${cur.id}" ${done ? 'disabled' : ''} aria-label="${cur.name} 모두 읽음으로 표시" title="모두 읽음">${ICON.checks}</button><button class="ibtn" data-act="ch-reset" data-b="${cur.id}" ${curN ? '' : 'disabled'} aria-label="${cur.name} 읽음 기록 초기화" title="초기화">${ICON.reset}</button><button class="ibtn" data-act="book" data-id="${cur.id}" aria-label="${cur.name} 장 목록 접기" title="접기">${ICON.close}</button></div></header>
          <p class="bk-meta num">${curN}/${cur.ch}장 · ${done ? '다 읽은 책이에요' : '장을 눌러 읽음 표시'}</p>
          <div class="chs">${[...Array(cur.ch)].map((_, i) => `<button data-act="ch" data-b="${cur.id}" data-c="${i + 1}" aria-pressed="${!!r[i + 1]}" aria-label="${cur.name} ${i + 1}장${r[i + 1] ? ' 읽음' : ''}">${i + 1}</button>`).join('')}</div>
          ${!done ? `<div class="row"><button class="btn btn--line btn--sm" data-act="ch-next" data-b="${cur.id}">다음 장 읽음</button></div>` : nb ? `<div class="row"><button class="btn btn--line btn--sm" data-act="book" data-id="${nb.id}">다음 책 · ${nb.name}</button></div>` : ''}
        </section>`;
    const cards = list => list.map(b => bookBtn(b) + (b.id === cur.id && open ? panel() : '')).join('');
    // 구약 · 신약: 다 읽은 책은 '다 읽은 책 N권' 한 줄로 접어 두고(기본 접힘), 누르면 펼침. 남은 책만 바로 보이게
    // 지금 책은 다 읽어도 접지 않음 (다 읽은 직후 '다음 책' 버튼이 그 자리에 남도록)
    const testament = (t, name, n, total) => {
      const all = BIBLE.books.filter(b => b.t === t), isFull = b => D.readCount(b.id) === b.ch && b.id !== cur.id;
      const full = all.filter(isFull), rest = all.filter(b => !isFull(b));
      const fo = !!ui.bookFold[t], fc = full.reduce((a, b) => a + b.ch, 0);
      const fold = full.length ? `<button class="bk-fold" data-act="book-fold" data-t="${t}" aria-expanded="${fo}" aria-controls="bf-${t}"><i class="bk-fold-ok" aria-hidden="true">${ICON.check}</i><span>다 읽은 책 <b class="num">${full.length}권</b></span><span class="num bk-fold-n">${fc}장</span><i class="bk-fold-chev" aria-hidden="true">${ICON.down}</i></button>
        <div class="books" id="bf-${t}" ${fo ? '' : 'hidden'}>${cards(full)}</div>` : '';
      return `<section class="sec" aria-labelledby="h-${t}"><header><h2 id="h-${t}">${name}</h2><span class="meta num">${n}/${total}장</span></header>
        ${fold}${rest.length ? `<div class="books">${cards(rest)}</div>` : `<p class="note">${name} ${all.length}권을 모두 읽었어요.</p>`}</section>`;
    };
    return `<div class="cols aside-first">
      <div class="flow">
        ${testament('OT', '구약', ot, BIBLE.otTotal)}
        ${testament('NT', '신약', nt, BIBLE.total - BIBLE.otTotal)}
      </div>
      <aside class="aside stack">
        <div class="kcard bible-sum"><span class="lbl">${f.round}독째 통독</span>
          <div class="sum"><span class="big num" style="border:0;padding:0">${(tot / BIBLE.total * 100).toFixed(1)}<u>%</u></span><span>읽은 장<b>${tot}</b></span><span>남은 장<b>${BIBLE.total - tot}</b></span></div>
          <div class="bar" style="--v:${ot / BIBLE.otTotal * 100}%"><div><span>구약</span><b>${ot}/${BIBLE.otTotal}</b></div><i></i></div>
          <div class="bar" style="--v:${nt / (BIBLE.total - BIBLE.otTotal) * 100}%"><div><span>신약</span><b>${nt}/${BIBLE.total - BIBLE.otTotal}</b></div><i></i></div>
          <div class="rd-today">
            <div class="rd-hd"><span>오늘 읽은 장</span><b class="num">${todayN}</b></div>
            ${todayR.length ? `<p class="rd-list">${todayR.map(x => `<span>${esc(x.label)}</span>`).join('')}</p>` : '<p class="rd-none">아직 체크한 장이 없어요</p>'}
            ${nx ? `<button class="rd-next" data-act="rd-next" data-b="${nx.bk.id}" data-c="${nx.c}">${ICON.plus}<span>${esc(nx.label)} 읽음</span></button>` : ''}
          </div>
          <p class="muted">하루 3–4장이면 약 1년에 한 번 통독해요.</p>
          ${tot === BIBLE.total ? '<button class="btn btn--primary btn--sm" data-act="new-round">새 회차 시작</button>' : ''}
        </div>
        ${f.rounds.length ? `<div class="kcard soft"><span class="lbl">지난 통독</span>${f.rounds.map(r => `<p class="muted">${r.n}독 · ${esc(r.finishedAt)} 완료</p>`).join('')}</div>` : ''}
        <p class="note">영적 성숙을 숫자로 재지 않아요. 진도는 읽은 분량을 기억하기 위한 표시예요.</p>
      </aside></div>`;
  }
  /* ---------- 묵상 · Daily Bread ----------
     항목(템플릿)은 내가 정함: 기본 [1] 오늘의 마음에 닿은 구절 · [2] 느낀점 · [3] 삶에 적용할 점 · [4] 실천의 변화 (비전의 기도, 선택).
     이름 바꾸기 · 추가 · 빼기 · 순서 · 선택 표시는 '항목'에서. 기록마다 그때의 항목을 함께 저장(d.items)해서, 나중에 항목을 바꿔도 지난 묵상은 그대로 보입니다.
     예전 다섯 질문(q1–q5)으로 적은 묵상은 그 질문 그대로 열리고 고쳐집니다.
     날짜별 보기(날짜 바 · 달력), 카톡 글 붙여 넣기로 가져오기, 같은 모양의 글로 복사 */
  const DQ = ['오늘 읽은 말씀은 무엇인가?', '본문에서 하나님은 어떤 분으로 드러나는가?', '본문의 중심 메시지는 무엇인가?', '나의 삶에 적용할 부분은 무엇인가?', '오늘 하나님께 드리고 싶은 기도는 무엇인가?'];
  const DQK = DQ.map((q, i) => 'q' + (i + 1));
  const DV_DEF = [['오늘의 마음에 닿은 구절', false], ['느낀점', false], ['삶에 적용할 점', false], ['실천의 변화 (비전의 기도)', true]];
  const dvDefTpl = () => DV_DEF.map(([l, opt], i) => ({ k: 'd' + (i + 1), l, opt }));
  const dvTpl = () => { const t = st().faith.devoTpl; return Array.isArray(t) && t.length ? t : dvDefTpl(); };
  const dvLegacy = d => !!d && !Array.isArray(d.items) && DQK.some(k => k in d);
  const dvItems = d => d && Array.isArray(d.items) && d.items.length ? d.items : dvLegacy(d) ? DQ.map((l, i) => ({ k: DQK[i], l, opt: false })) : dvTpl();
  const dvHasAny = d => dvItems(d).some(x => jHas(d[x.k]));
  const dvOfDate = k => st().faith.devotions.filter(d => d.date === k);
  const dvFirstLine = d => { for (const x of dvItems(d)) { const t = String(d[x.k] || '').split('\n').map(s => s.trim()).find(Boolean); if (t) return t; } return ''; };
  // 카톡에 보내는 글 모양: 본문 줄, 빈 줄, [1] 항목 이름, 내용 … (비운 항목은 뺌)
  function dvText(d) {
    const out = []; if (String(d.passage || '').trim()) out.push(d.passage.trim());
    dvItems(d).forEach((x, i) => { const t = String(d[x.k] || '').trim(); if (t) out.push(`[${i + 1}] ${x.l}\n${t}`); });
    return out.join('\n\n');
  }
  async function dvCopy(d) {
    const t = dvText(d); if (!t) return toast('복사할 내용이 아직 없어요');
    try { await navigator.clipboard.writeText(t); toast('카톡에 붙여 넣을 글로 복사했어요'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } ta.remove(); toast(ok ? '카톡에 붙여 넣을 글로 복사했어요' : '복사가 막혀 있어요. 고치기에서 글을 길게 눌러 복사해 주세요'); }
  }
  const DV_ICO = {
    paste: '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V3.5h6V5M9 11h6M9 14.5h4"/></svg>',
    copy: '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>',
    tpl: '<svg class="ico24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h9M5 12h14M5 17h7M17 5v4M15 7h4"/></svg>'
  };

  function dvRead(d) {
    const it = dvItems(d);
    return `<article class="entry dv-read"><div class="hd"><h3>${esc(d.passage || '본문 미기록')}</h3>
        <div class="row"><button class="ibtn dv-ib" data-act="dv-copy" data-id="${d.id}" aria-label="카톡에 보낼 글로 복사">${DV_ICO.copy}</button><button class="btn btn--line btn--sm" data-act="devo-edit" data-id="${d.id}">고치기</button></div></div>
      <dl class="qa">${it.map((x, i) => jHas(d[x.k]) ? `<dt>[${i + 1}] ${esc(x.l)}</dt><dd>${esc(String(d[x.k]).trim())}</dd>` : '').join('') || '<dd class="muted">아직 적은 내용이 없어요</dd>'}</dl></article>`;
  }
  /* ---------- 모아보기 (v269): 묵상 · 기도 탭 날짜 줄 오른쪽 작은 아이콘 → 날짜 상관없이 쭉. 다시 누르거나 날짜를 고르면 하루 보기로 ---------- */
  // 아이콘 (v270): 쌓인 카드 한 장 + 뒤 카드 한 줄 · 달력 아이콘과 같은 틀(16 × 15 · 모서리 3)이라 옆에 두어도 무게가 같아요
  const FA_ALL = '<svg class="ico24" viewBox="0 0 24 24"><rect x="4" y="8.5" width="16" height="11.5" rx="3"/><path d="M7 5h10M8 13h8M8 16.5h5"/></svg>';
  const FA_BACK = '<svg class="ico24" viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  const FA_PAGE = 30;
  const FA_CHEV = '<svg class="fa-chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.75 2 6.75 5l-3 3"/></svg>';
  const faAllBtn = (k, on) => `<button class="ibtn fa-allb" data-act="fa-all" data-k="${k}" aria-pressed="${on}" aria-label="${on ? '하루 보기로' : '모아보기'}" title="${on ? '하루 보기' : '모아보기'}">${FA_ALL}</button>`;
  A.CAL.devo.tools = () => faAllBtn('devo', false);
  A.CAL.pray.tools = () => faAllBtn('pray', false);
  // 모아보기 머리줄 (v270): 날짜 줄 윗줄과 같은 자리 · 같은 높이. 앞 화살표를 누르면 하루 보기로 돌아가요 · 오른쪽 달력은 그대로
  const faAllBar = (k, n, unit, cal = k) => `<section class="datebar fa-allbar" aria-label="모아보기"><div class="db-top"><button type="button" class="fa-back" data-act="fa-all" data-k="${k}" aria-label="${k === 'memo' ? '오늘 화면으로 돌아가기' : '하루 보기로 돌아가기'}">${FA_BACK}<span class="fa-allt"><b>${k === 'memo' ? '메모 모아보기' : '모아보기'}</b><small class="num">${n}${unit}</small></span></button>
      <div class="db-tools"><button class="ibtn" data-act="cal-open" data-cal="${cal}" aria-label="달력에서 날짜 고르기">${ICON.cal}</button></div></div></section>`;
  const faYM = k => { const d = D.parseD(k); return [d.getFullYear(), d.getMonth() + 1]; };
  const faWd = k => D.WEEKDAYS[D.parseD(k).getDay()];
  // [{ ym, items }] 달마다 묶기 (최신 달이 위)
  const faByMonth = (L, dateOf) => { const out = []; L.forEach(x => { const ym = dateOf(x).slice(0, 7), g = out[out.length - 1]; if (g && g.ym === ym) g.items.push(x); else out.push({ ym, items: [x] }); }); return out; };
  const faMonHead = (ym, right) => { const [y, m] = faYM(ym + '-01'); return `<h3 class="ja-d fa-mh"><b class="num">${m}월</b><small class="num">${y}</small><span class="num">${right}</span></h3>`; };
  const faMore = (k, left) => left > 0 ? `<button type="button" class="btn btn--line ja-more" data-act="fa-more" data-k="${k}">이전 기록 더 보기 <span class="num">${left}</span></button>` : '';
  function devoAll() {
    const L = st().faith.devotions.filter(d => d.date).slice().sort((a, b) => b.date.localeCompare(a.date)), n = ui.devoAllN || FA_PAGE;
    const groups = faByMonth(L.slice(0, n), d => d.date), days = new Set(L.map(d => d.date)).size;
    return `${faAllBar('devo', L.length, '개')}
      ${L.length ? `<div class="ja fa-all">${groups.map(g => `<section class="fa-mon">${faMonHead(g.ym, g.items.length + '개')}
          <div class="dv-recent">${g.items.map(d => `<button class="dv-rc fa-dv" data-act="dv-go" data-d="${d.date}"><time class="num">${shortDate(d.date)}<small>${faWd(d.date)}</small></time><b>${esc(d.passage || '본문 미기록')}</b><span>${esc(dvFirstLine(d).slice(0, 120))}</span></button>`).join('')}</div></section>`).join('')}
        ${faMore('devo', L.length - n)}<p class="muted fa-sum">묵상을 쓴 날 <b class="num">${days}</b>일 · 글을 누르면 그날 묵상으로 가요</p></div>`
        : `<div class="fa-all">${emptyBox('모아 볼 묵상이 아직 없어요', '묵상을 쓰거나 카톡 글을 붙여 넣으면 날짜 상관없이 여기 쭉 모여요.', 'fa-all', '하루 보기로', 'data-k="devo"')}</div>`}`;
  }
  function faithDevo() {
    if (ui.devoAll) return devoAll();
    const day = ui.devoDate, mine = dvOfDate(day);
    const recent = st().faith.devotions.filter(d => d.date !== day).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    return `${dateBar('devo')}
      <section class="sec"><header><h2>${day === T() ? '오늘의 묵상' : esc(dateLabel(day, { noWd: true })) + ' 묵상'}</h2>
        <div class="row"><button class="ibtn dv-ib" data-act="dv-paste" aria-label="카톡 글 붙여 넣기">${DV_ICO.paste}</button><button class="btn btn--primary btn--sm" data-act="devo-new">${mine.length ? '하나 더 쓰기' : '묵상 쓰기'}</button></div></header>
        ${mine.length ? `<div>${mine.map(dvRead).join('')}</div>`
          : `<div class="kcard soft empty"><b>이 날 묵상이 없어요</b><p>여기서 바로 쓰거나, 카톡에 써 둔 글을 붙여 넣어 기록으로 남겨요.</p><div class="row"><button class="btn btn--line btn--sm" data-act="devo-new">이 날 묵상 쓰기</button><button class="btn btn--line btn--sm" data-act="dv-paste">카톡 글 붙여 넣기</button></div></div>`}</section>
      ${A.pdfBlock ? A.pdfBlock() : ''}
      ${recent.length ? `<section class="sec"><header><h2>지난 묵상</h2></header><div class="dv-recent">${recent.map(d => `<button class="dv-rc" data-act="dv-go" data-d="${d.date}"><time class="num">${shortDate(d.date)}</time><b>${esc(d.passage || '본문 미기록')}</b><span>${esc(dvFirstLine(d).slice(0, 60))}</span></button>`).join('')}</div></section>` : ''}`;
  }

  /* ---------- 묵상 쓰기 시트: 회고와 같은 질문 카드 (연필 = 글로 · 소리 막대 = 그 칸에만 받아쓰기). 카드 · 받아쓰기는 회고 코드를 함께 씁니다(jCard · jRec)
     적는 대로 자동 저장. 새 묵상은 처음 적는 순간 기록이 생기고, 하나도 안 적고 닫으면 만들지 않습니다. 진행 표시는 '선택' 항목을 빼고 셉니다 */
  let dvId = null, dvMade = false, dvTouched = false, dvIt = [];
  const dvCur = () => dvId ? st().faith.devotions.find(x => x.id === dvId) : null;
  const dvNeed = () => dvIt.filter(x => !x.opt).map(x => x.k);
  function devoSaved() { const d = dvCur(); return jSavedText(dvNeed(), d || {}, !!(d && jSavedAt)); }
  const dvPh = (x, i) => i === 0 && /구절|말씀/.test(x.l) ? '예: 4절&#10;마음에 닿은 구절을 옮겨 적어요' : x.opt ? '적고 싶은 날에만 적어요' : '';
  function devoSheet(id, date) {
    const f = st().faith, d = id ? f.devotions.find(x => x.id === id) : null;
    const day = date || ui.devoDate || T();
    const base = d || { date: day, passage: (day === T() && nextReadLabel()) || '' };   // 새 묵상(오늘)만 통독 다음 장으로 · 써 둔 묵상의 본문은 그대로
    jRecStop(); jFlush();
    ui.jOpen = null; dvId = d ? d.id : null; dvMade = dvTouched = false; jSavedAt = ''; jQa = 'devo';
    dvIt = (d ? dvItems(d) : dvTpl()).map(x => Object.assign({}, x));
    openSheet(`${sheetHead(d ? '묵상 고치기' : '묵상 쓰기', dateLabel(base.date))}
      <form class="form" data-qa="devo" autocomplete="off" onsubmit="return false">
        <div class="two"><div class="fld"><label for="dv-d">날짜</label><input class="inp" id="dv-d" type="date" max="${T()}" data-bind="devo" data-k="date" value="${esc(base.date)}"></div>
          <div class="fld"><label for="dv-p">본문</label><input class="inp" id="dv-p" data-bind="devo" data-k="passage" value="${esc(base.passage)}" placeholder="예: 호세아 10장" enterkeyhint="done"></div></div>
        <div class="dv-tools"><button type="button" class="btn btn--line btn--sm" data-act="dv-paste" data-from="sheet">${DV_ICO.paste}붙여 넣기</button><button type="button" class="btn btn--line btn--sm" data-act="dv-copy-cur">${DV_ICO.copy}복사</button>${dvLegacy(d) ? '' : `<button type="button" class="btn btn--line btn--sm" data-act="dv-tpl">${DV_ICO.tpl}항목</button>`}</div>
        <div class="jqs">${dvIt.map((x, i) => jCard(x.k, esc(x.l), base[x.k], 'devo', base.via, { opt: x.opt, ph: dvPh(x, i) })).join('')}
          <p class="muted jq-saved">${devoSaved()}</p></div>
        <div class="sh-foot">${d ? `<button type="button" class="ibtn" id="dv-del" aria-label="이 묵상 지우기">${ICON.trash}</button>` : ''}<button type="button" class="btn btn--primary" data-act="close-sheet">다 적었어요</button></div>
      </form>`, el => {
      el._onClose = devoClose;
      if (d) $('#dv-del', el).addEventListener('click', () => { const b = snapshot(); dvTouched = false; closeSheet(); commit(s => { s.faith.devotions = s.faith.devotions.filter(x => x.id !== id); }); toast('묵상을 지웠어요', () => restore(b)); });
    });
  }
  function dvEnsure(fm) {   // 처음 적는 순간 기록을 만듭니다
    let d = dvCur(); if (d) return d;
    d = { id: D.uid('v'), date: $('#dv-d', fm).value || ui.devoDate || T(), passage: $('#dv-p', fm).value.trim(), items: dvIt.map(x => Object.assign({}, x)) };
    dvIt.forEach(x => { d[x.k] = ''; });
    st().faith.devotions.push(d); dvId = d.id; dvMade = true;
    return d;
  }
  binds.devo = el => {
    jQa = 'devo';
    const d = dvEnsure(el.closest('[data-qa]')), k = el.dataset.k;
    d[k] = k === 'date' ? (el.value || d.date) : el.value;
    if (k === 'date') { ui.devoDate = d.date; const sh = el.closest('.app-sheet'), sub = sh && $('.sh-head p', sh); if (sub) sub.textContent = dateLabel(d.date); }
    dvTouched = true;
    jTouched(el, dvIt.some(x => x.k === k) ? jVia(d, k, el.value) : null);
  };
  // 시트를 닫을 때(다 적었어요 · 바깥 누름 · Esc): 받아쓰기 끝 · 앞뒤 빈칸 정리 · 바로 저장 · 목록 다시 그리기
  function devoClose() {
    if (VO.on && VO.qa === 'devo') jRecStop();
    const d = dvCur(), touched = dvTouched;
    let kept = !!d;
    if (d) {
      d.passage = String(d.passage || '').trim(); dvItems(d).forEach(x => { d[x.k] = String(d[x.k] || '').replace(/\s+$/, '').replace(/^\s*\n/, ''); });
      if (dvMade && !dvHasAny(d)) { st().faith.devotions = st().faith.devotions.filter(x => x.id !== d.id); kept = false; }
      else ui.devoDate = d.date;
      if (touched) jDirty = true;
    }
    jFlush();
    dvId = null; dvMade = dvTouched = false; jQa = 'journal'; ui.jOpen = null; jSavedAt = '';
    render();
    if (touched && kept) toast('묵상을 저장했어요');
  }
  // 시트에서 다른 시트(붙여 넣기 · 항목)로 갔다가 돌아올 자리
  const dvBackOf = () => { const d = dvCur(); return d ? { id: d.id } : { date: ($('#dv-d') || {}).value || ui.devoDate }; };
  const dvBack = b => b && setTimeout(() => devoSheet(b.id || null, b.date), 0);

  /* ---------- 카톡 글 붙여 넣기 → 나눠 담기 ----------
     '호세아 9장 완독' 같은 첫 줄 = 본문, '[1] …' '[2] 느낀점' '[3] 적용점' 같은 머리말 = 항목(이름이 달라도 번호로 맞춤).
     첫 머리말 앞의 글('4절' + 구절)은 첫 항목에. 머리말을 하나도 못 찾으면 글을 버리지 않고 첫 항목에 통째로. 줄바꿈은 그대로 */
  const DV_H = /^\s*[\[【［(（]\s*(\d{1,2})\s*[\]】］)）]\s*(.*)$/;
  const dvBookStart = l => Object.values(BIBLE.byId).some(b => l.startsWith(b.name) || l.startsWith(b.abbr + ' '));
  const dvIsPassage = l => { const t = l.trim(); return t.length <= 40 && (dvBookStart(t) || /\d+\s*(장|편)|완독|통독/.test(t)) && !/^\d+\s*절/.test(t); };
  const dvTrim = a => { const x = a.slice(); while (x.length && !x[0].trim()) x.shift(); while (x.length && !x[x.length - 1].trim()) x.pop(); return x.map(s => s.replace(/\s+$/, '')).join('\n'); };
  function dvParse(txt, items) {
    const lines = String(txt || '').replace(/\r\n?/g, '\n').split('\n'), vals = items.map(() => []), pre = [];
    let cur = -1, heads = 0;
    for (const ln of lines) {
      const m = ln.match(DV_H);
      if (m) { heads++; cur = Math.max(0, Math.min(+m[1], items.length) - 1); const rest = m[2].trim(); if (rest.length > 24) vals[cur].push(rest); continue; }   // 머리말 뒤 짧은 글은 항목 이름으로 봄
      (cur < 0 ? pre : vals[cur]).push(ln);
    }
    let passage = '';
    const i0 = pre.findIndex(l => l.trim());
    if (i0 >= 0 && dvIsPassage(pre[i0])) { passage = pre[i0].trim(); pre.splice(0, i0 + 1); }
    if (pre.some(l => l.trim())) vals[0] = pre.concat(vals[0].length ? [''] : [], vals[0]);
    return { passage, heads, vals: vals.map(dvTrim) };
  }
  function dvPaste(back) {
    const bd = back && back.id && st().faith.devotions.find(x => x.id === back.id);
    const date = (bd && bd.date) || (back && back.date) || ui.devoDate || T();
    const items = dvTpl();
    // 제목 옆 붙여 넣기 아이콘: 카톡에서 전체 복사해 둔 글을 누르기만 하면 아래 칸에 (아이폰은 '붙여넣기' 말풍선을 한 번 더 누름)
    openSheet(`<div class="sh-head"><div><div class="dp-ttl"><h4>카톡 글 붙여 넣기</h4><button type="button" class="dp-clip" id="dp-clip" aria-label="복사해 둔 글을 아래 칸에 붙여 넣기" title="복사해 둔 글 붙여 넣기">${DV_ICO.paste}</button></div><p class="muted" style="margin-top:2px">아이콘을 누르면 복사해 둔 글이 아래에 들어가요</p></div><button class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
      <form class="form" id="dp-f" autocomplete="off" onsubmit="return false">
        <div class="fld"><label for="dp-d">날짜</label><input class="inp" id="dp-d" type="date" max="${T()}" value="${esc(date)}"></div>
        <div class="fld"><label for="dp-t">묵상 글</label><textarea class="inp dp-t" id="dp-t" rows="8" placeholder="카톡에서 복사한 묵상 글을 그대로 붙여 넣어 주세요&#10;&#10;예: 호세아 9장 완독&#10;[1] 오늘의 마음에 닿은 구절&#10;4절 …&#10;[2] 느낀점 …"></textarea></div>
        <div class="dp-prev" id="dp-prev" aria-live="polite"></div>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button type="button" class="btn btn--primary" id="dp-ok" disabled>가져오기</button></div>
      </form>`, el => {
      const t = $('#dp-t', el), pv = $('#dp-prev', el), ok = $('#dp-ok', el);
      let done = false;
      const paint = () => {
        const v = t.value, r = dvParse(v, items);
        ok.disabled = !v.trim();
        pv.innerHTML = !v.trim() ? '' : `<span class="lbl">이렇게 나눠 담아요${r.heads ? '' : ' · 머리말([1] [2] …)을 못 찾아 첫 항목에 통째로 담아요'}</span>
          <dl class="qa"><dt>본문</dt><dd>${esc(r.passage) || '<span class="muted">못 찾음 · 가져온 뒤 적어도 돼요</span>'}</dd>${items.map((x, i) => `<dt>[${i + 1}] ${esc(x.l)}</dt><dd>${esc(r.vals[i]) || '<span class="muted">비어 있음</span>'}</dd>`).join('')}</dl>`;
      };
      t.addEventListener('input', paint);
      const hint = msg => { toast(msg, null, 5000); t.focus(); };
      $('#dp-clip', el).addEventListener('click', async () => {
        if (!navigator.clipboard || !navigator.clipboard.readText) return hint('여기서는 바로 붙일 수 없어요. 아래 칸을 길게 눌러 붙여 넣어 주세요');
        let v = '';
        try { v = await navigator.clipboard.readText(); } catch (e) { return hint('붙여 넣기가 막혔어요. 아래 칸을 길게 눌러 붙여 넣어 주세요'); }
        if (!String(v || '').trim()) return hint('복사해 둔 글이 없어요. 카톡에서 글을 복사한 뒤 다시 눌러 주세요');
        const prev = t.value;
        t.value = v.replace(/\r\n?/g, '\n'); paint();
        t.scrollTop = 0; pv.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (prev.trim() && prev !== t.value) toast('붙여 넣은 글로 바꿨어요', () => { t.value = prev; paint(); });
      });
      ok.addEventListener('click', () => {
        const day = $('#dp-d', el).value || T(), r = dvParse(t.value, items);
        const go = () => {
          const b = snapshot(), had = dvOfDate(day).find(dvHasAny) || dvOfDate(day)[0];
          let id = had && had.id;
          commit(s => {
            let d = id && s.faith.devotions.find(x => x.id === id);
            if (!d) { d = { id: D.uid('v'), date: day }; s.faith.devotions.push(d); id = d.id; }
            dvItems(d).forEach(x => { delete d[x.k]; }); delete d.via;
            Object.assign(d, { date: day, passage: r.passage || d.passage || '', items: items.map(x => Object.assign({}, x)) });
            items.forEach((x, i) => { d[x.k] = r.vals[i]; });
          }, { render: false });
          ui.devoDate = day; done = true; closeSheet(); render();
          toast(had ? '붙여 넣은 글로 바꿨어요' : '붙여 넣은 글을 기록했어요', () => restore(b));
          setTimeout(() => devoSheet(id), 0);   // 담긴 모양을 바로 보고 고칠 수 있게
        };
        const had = dvOfDate(day).find(dvHasAny);
        if (had) { done = true; closeSheet(); confirmBox('이 날 묵상이 이미 있어요', `${dateLabel(day)}에 적어 둔 묵상을 붙여 넣은 글로 바꿀까요? 바꾼 뒤에도 알림에서 되돌릴 수 있어요.`, '바꾸기', go); }
        else go();
      });
      el._onClose = () => { if (!done) dvBack(back); };
    });
  }

  /* ---------- 묵상 항목 고치기 (이름 · 선택 · 순서 · 추가 · 빼기) ----------
     새 묵상부터 이 항목으로. 지금 고치던 묵상에도 바로 반영하되, 내용이 있는 항목을 뺐다면 그 내용은 지우지 않고 맨 아래에 남깁니다 */
  function dvTplSheet(back) {
    let rows = dvTpl().map(x => Object.assign({}, x)), saved = false;
    const rowHTML = (x, i) => `<div class="dt-row" data-i="${i}"><span class="dt-n num">[${i + 1}]</span>
      <input class="inp" data-dt="l" value="${esc(x.l)}" placeholder="항목 이름" aria-label="${i + 1}번 항목 이름" maxlength="40" enterkeyhint="done">
      <div class="dt-c"><label class="dt-opt"><input type="checkbox" data-dt="opt" ${x.opt ? 'checked' : ''}><span>선택 항목</span></label>
      <button type="button" class="ibtn" data-dt="up" aria-label="위로" ${i ? '' : 'disabled'}>${ICON.up}</button><button type="button" class="ibtn" data-dt="down" aria-label="아래로" ${i < rows.length - 1 ? '' : 'disabled'}>${ICON.down}</button><button type="button" class="ibtn" data-dt="del" aria-label="빼기" ${rows.length > 1 ? '' : 'disabled'}>${ICON.close}</button></div></div>`;
    openSheet(`${sheetHead('묵상 항목', '새로 쓰는 묵상부터 이 항목으로 적어요')}
      <div class="form"><div class="dt-list" id="dt-list"></div>
        <div class="row between"><button type="button" class="btn btn--line btn--sm dt-add" id="dt-add">${ICON.plus}항목 추가</button><button type="button" class="link" id="dt-reset">기본 항목으로</button></div>
        <p class="muted">'선택'으로 둔 항목은 비워 둬도 '다 못 적음'으로 세지 않아요.</p>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button type="button" class="btn btn--primary" id="dt-ok">저장</button></div></div>`, el => {
      const L = $('#dt-list', el), paint = () => { L.innerHTML = rows.map(rowHTML).join(''); };
      paint();
      L.addEventListener('input', e => { const r = e.target.closest('.dt-row'); if (!r) return; const x = rows[+r.dataset.i]; if (e.target.dataset.dt === 'l') x.l = e.target.value; });
      L.addEventListener('change', e => { const r = e.target.closest('.dt-row'); if (r && e.target.dataset.dt === 'opt') rows[+r.dataset.i].opt = e.target.checked; });
      L.addEventListener('click', e => {
        const b = e.target.closest('button[data-dt]'); if (!b) return; const i = +b.closest('.dt-row').dataset.i, a = b.dataset.dt;
        if (a === 'up' && i) [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]];
        if (a === 'down' && i < rows.length - 1) [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]];
        if (a === 'del' && rows.length > 1) rows.splice(i, 1);
        paint();
      });
      $('#dt-add', el).addEventListener('click', () => { rows.push({ k: D.uid('d'), l: '', opt: false }); paint(); const ins = $$('.dt-row input[data-dt=l]', L); ins[ins.length - 1].focus(); });
      $('#dt-reset', el).addEventListener('click', () => { const def = dvDefTpl(); rows = def; paint(); });
      $('#dt-ok', el).addEventListener('click', () => {
        const tpl = rows.map(x => ({ k: x.k, l: x.l.trim(), opt: !!x.opt })).filter(x => x.l);
        if (!tpl.length) return toast('항목을 하나 이상 남겨 주세요');
        saved = true;
        commit(s => {
          s.faith.devoTpl = tpl;
          const d = back && back.id && s.faith.devotions.find(x => x.id === back.id);
          if (d && !dvLegacy(d)) {   // 고치던 묵상에도 반영 · 내용 있는 뺀 항목은 아래에 남김
            const keep = dvItems(d).filter(x => !tpl.some(t => t.k === x.k) && jHas(d[x.k]));
            dvItems(d).forEach(x => { if (!tpl.some(t => t.k === x.k) && !jHas(d[x.k])) delete d[x.k]; });
            d.items = tpl.map(x => Object.assign({}, x)).concat(keep);
            tpl.forEach(x => { if (!(x.k in d)) d[x.k] = ''; });
          }
        }, { render: false });
        closeSheet(); toast('묵상 항목을 바꿨어요');
        dvBack(back);
      });
      el._onClose = () => { if (!saved) dvBack(back); };
    });
  }
  Object.assign(acts, {
    'dv-go': el => { ui.devoDate = el.dataset.d; ui.devoAll = false; render.keepScroll = false; render(); scrollTo(0, 0); },
    'fa-all': el => { const k = { pray: 'prayAll', memo: 'memoAll' }[el.dataset.k] || 'devoAll'; ui[k] = !ui[k]; render.keepScroll = false; render(); if (k === 'memoAll' && !ui[k]) mfToMemo(); else scrollTo(0, 0); },
    'fa-more': el => { const k = { pray: 'prayAllN', memo: 'memoAllN' }[el.dataset.k] || 'devoAllN'; ui[k] = (ui[k] || FA_PAGE) + FA_PAGE; render(); },
    'fp-go': el => { ui.prayDate = el.dataset.d; ui.prayAll = false; render.keepScroll = false; render(); scrollTo(0, 0); },
    'dv-copy': el => { const d = st().faith.devotions.find(x => x.id === el.dataset.id); if (d) dvCopy(d); },
    'dv-copy-cur': () => { jFlush(); const d = dvCur(); if (d) dvCopy(d); else toast('복사할 내용이 아직 없어요'); },
    'dv-paste': el => { const back = el.dataset.from === 'sheet' ? dvBackOf() : null; if (back) closeSheet(); dvPaste(back); },
    'dv-tpl': () => { const back = dvBackOf(); closeSheet(); dvTplSheet(back); }
  });
  /* 묵상 본문 기본값 (v61): 통독에서 마지막으로 체크한 장의 다음 장. 예) 호세아 9장까지 체크 → '호세아 10장'
     마지막 = 가장 최근 날짜에 체크한 장 중 성경 순서로 가장 뒤의 장. 그 뒤로 아직 안 읽은 첫 장을 고르고,
     책을 다 읽었으면 다음 책으로 넘어가요. 계시록까지 다 읽었거나 통독 기록이 없으면 빈칸 */
  function nextReadLabel() { const n = nextRead(); return n ? n.label : ''; }
  // 다음에 읽을 장 { bk, c, label } · 통독 진도 카드의 '이어서 읽기' 단추도 같은 기준 (v114)
  function nextRead() {
    const r = st().faith.read || {}; let top = null;
    for (const b in r) { const bk = BIBLE.byId[b]; if (!bk) continue; for (const c in r[b]) { const t = r[b][c]; if (!t) continue;
      const k = [t, bk.order, +c]; if (!top || k[0] > top[0] || (k[0] === top[0] && (k[1] > top[1] || (k[1] === top[1] && k[2] > top[2])))) top = k; } }
    if (!top) return null;
    for (let o = top[1], c = top[2] + 1; o < BIBLE.books.length; o++, c = 1) {
      const bk = BIBLE.books[o], rb = r[bk.id] || {};
      for (; c <= bk.ch; c++) if (!rb[c]) return { bk, c, label: bk.name + ' ' + c + (bk.id === 'PSA' ? '편' : '장') };
    }
    return null;
  }
  // 기도 제목 (v63): 눌러서 접고 펼치기 · 펼치면 그 자리에서 바로 고치기(적는 대로 저장). 다시 그리지 않고 클래스만 바꿔 키보드가 그대로
  // v270: 날짜는 짧게(올해는 12.10 · 지난해는 2025.12.10), 분류는 뒤에 · 로
  const prD = k => { if (!k) return ''; const [y, m, d] = String(k).split('-'); return (y === T().slice(0, 4) ? '' : y + '.') + (+m) + '.' + (+d); };
  const prMeta = p => p.status === 'answered' ? `<span class="num">${esc(prD(p.answeredAt))}</span> 응답${p.cat ? ' · ' + esc(p.cat) : ''}` : `<span class="num">${esc(prD(p.createdAt))}</span>부터 기도${p.cat ? ' · ' + esc(p.cat) : ''}`;
  const prPeek = p => (p.status === 'answered' ? p.answer || p.detail : p.detail) || '';
  const prShut = new Set((() => { try { return JSON.parse(localStorage.getItem('dbd-prShut') || '[]'); } catch (e) { return []; } })());
  function prCard(p) {
    const on = !prShut.has(p.id), ans = p.status === 'answered', id = 'pr-' + p.id;
    const ta = (k, v, ph, lbl, rows = 1) => `<textarea class="pr-in pr-${k}" data-bind="prayer" data-id="${p.id}" data-k="${k}" rows="${rows}" placeholder="${ph}" aria-label="${lbl}">${esc(v || '')}</textarea>`;
    return `<article class="pr${on ? ' open' : ''}" data-id="${p.id}">
      <button type="button" class="pr-h" data-act="prayer-fold" data-id="${p.id}" aria-expanded="${on}" aria-controls="${id}">
        <span class="pr-hd"><b class="pr-t">${esc(p.title)}</b><span class="pr-m">${prMeta(p)}</span><span class="pr-pk">${esc(prPeek(p))}</span></span>
        <i class="pr-chev" aria-hidden="true">${ICON.down}</i></button>
      <div class="pr-b" id="${id}"${on ? '' : ' inert'}><div class="pr-bi">
        <div class="pr-top">${ta('title', p.title, '기도 제목', '기도 제목 고치기')}<span class="pr-m">${prMeta(p)}</span></div>
        <label class="pr-l"><span>자세히</span>${ta('detail', p.detail, '누구를 위해, 무엇을 구하는지 적어 보세요', '자세한 기도 내용', 2)}</label>
        ${ans ? `<div class="pr-ans"><div class="pr-ac"><div class="pr-ah"><svg class="pr-ai" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.6 3.6"/></svg><span class="pr-al">응답</span><span class="pr-ad num">${esc(prD(p.answeredAt))}</span></div>${ta('answer', p.answer, '어떻게 응답하셨나요', '응답 내용', 2)}</div></div>` : ''}
        <label class="pr-l"><span>분류</span><input class="pr-in pr-cat" data-bind="prayer" data-id="${p.id}" data-k="cat" value="${esc(p.cat || '')}" placeholder="가정 · 일 · 사람" aria-label="분류" enterkeyhint="done" autocomplete="off"></label>
        <div class="pr-f"><button type="button" class="link pr-del" data-act="prayer-del" data-id="${p.id}">지우기</button>
          ${ans ? `<button type="button" class="btn btn--line btn--sm" data-act="prayer-back" data-id="${p.id}">기도 중으로</button>` : `<button type="button" class="btn btn--tint btn--sm" data-act="prayer-answer" data-id="${p.id}">응답 기록</button>`}</div>
      </div></div></article>`;
  }
  /* 기도 기록 (v269): 오늘 화면에서 드린 기도(타이머 기록 · 적은 내용)가 날짜마다 여기 쌓여요. 위는 날짜 줄 + 그날 기록, 아래는 기도 제목 */
  const paMin = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : m + '분';
  function prayDayBlock() {
    const k = CAL_P(), isT = k === T(), t = st().pray, on = !!(t && t.date === k), blk = A.prayDay ? A.prayDay(k) : '';
    const btn = isT ? `<button class="btn btn--${on ? 'tint' : 'primary'} btn--sm fa-prb" data-act="pray-open" data-date="${k}">${on ? '기도 중' : '기도하기'}</button>` : '';
    return `<section class="sec fa-prd"><header><h2>${isT ? '오늘의 기도' : esc(dateLabel(k, { noWd: true })) + ' 기도'}</h2></header>
      ${A.prayRow ? A.prayRow(k, btn) : ''}
      ${blk || `<p class="muted fa-prn">${isT ? '오늘은 아직 기도 기록이 없어요. 기도하기로 시간을 재고 끝내면 여기 쌓여요.' : '이 날은 기도 기록이 없어요.'}</p>`}</section>`;
  }
  const CAL_P = () => A.CAL.pray.get();
  function prayAll() {
    const L = A.prayDays ? A.prayDays() : [], n = ui.prayAllN || FA_PAGE, ampm = A.prayAmpm || (x => x);
    const groups = faByMonth(L.slice(0, n), g => g.date), tot = L.reduce((a, g) => a + g.min, 0);
    const monOf = ym => L.filter(g => g.date.startsWith(ym)), sum = ym => { const m = monOf(ym); return `${m.length}일 · ${paMin(m.reduce((a, g) => a + g.min, 0))}`; };
    // 기도 모아보기 (v270): 날마다 [날짜 · 요일 ····· n분 · n번 ›] 아래 회색 상자에 [시각 | 적은 내용 | n분] 줄 — 하루 보기 기록 카드와 같은 면
    const rec = x => { const t = String(x.note || '').trim(); return `<li class="fp-r"><time class="fp-at num">${ampm(x.at)}</time><span class="fp-t${t ? '' : ' is-none'}">${t ? esc(t) : '적은 내용 없음'}</span><span class="fp-m num">${x.mode === 'voice' ? `<i class="fp-v" role="img" aria-label="육성 기도">${A.prayMic || ''}</i>` : ''}${x.min}분</span></li>`; };
    const day = g => `<article class="fp-day"><button type="button" class="fp-dh" data-act="fp-go" data-d="${g.date}" aria-label="${dateLabel(g.date)} 기도 ${g.min}분 · 그날 보기"><b class="num">${shortDate(g.date)}</b><small>${faWd(g.date)}요일</small><span class="fp-tot"><b class="num">${paMin(g.min)}</b><i class="pr-bar-sep" aria-hidden="true"></i><span class="num">${g.list.length}번</span></span>${FA_CHEV}</button>
        <ul class="fp-rs">${g.list.slice().reverse().map(rec).join('')}</ul></article>`;
    return `${faAllBar('pray', L.length, '일')}
      ${L.length ? `<div class="ja fa-all">${groups.map(g => `<section class="fa-mon">${faMonHead(g.ym, sum(g.ym))}<div class="fp-days">${g.items.map(day).join('')}</div></section>`).join('')}
        ${faMore('pray', L.length - n)}<p class="muted fa-sum">지금까지 기도한 날 <b class="num">${L.length}</b>일 · 모두 <b class="num">${paMin(tot)}</b></p></div>`
        : `<div class="fa-all">${emptyBox('모아 볼 기도 기록이 아직 없어요', '오늘 화면 기도에서 시간을 재고 끝내면 날짜 상관없이 여기 쭉 모여요.', 'fa-all', '하루 보기로', 'data-k="pray"')}</div>`}`;
  }
  /* ---------- 빠른 메모 모아보기 + 폴더 (v275) ----------
     오늘 화면 '빠른 메모 · 아이디어' 오른쪽 위 작은 아이콘 → 날짜 상관없이 달마다 쭉 (묵상 · 기도 모아보기와 같은 모양)
     · 맨 위 폴더 칩: 전체 · 내 폴더들 · 미분류 · + 폴더 · 연필(폴더 이름 바꾸기 · 지우기)
     · 메모를 누르면 시트: 글 전체 · 폴더 고르기(새 폴더도 바로) · 그날 메모 보기
     · 폴더 = st().memoFolders [{ id, name }] · 메모 = day.notes[].folder (폴더 id). 폴더를 지우면 그 메모들은 미분류로 */
  const MF_ICO = { plus: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2 6h8"/></svg>', edit: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5l2.5 2.5L6 12.5H3.5V10z"/></svg>', fold: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 3.25c0-.4.3-.75.75-.75h2.3l1 1.1h4.2c.4 0 .75.3.75.75v4.9c0 .4-.3.75-.75.75h-7.5a.75.75 0 0 1-.75-.75z"/></svg>' };
  const mfFs = () => st().memoFolders || [];
  const mfName = id => (mfFs().find(x => x.id === id) || {}).name || '';
  const mfOf = n => n.folder && mfFs().some(x => x.id === n.folder) ? n.folder : '';
  const mfHit = (n, f) => f === 'all' || (f === 'none' ? !mfOf(n) : mfOf(n) === f);
  const mfNote = (d, id) => { const day = st().days[d]; return day && (day.notes || []).find(x => x.id === id); };
  function mfDays() {   // [{ date, list }] 최신 날이 위 · 그날 안에서도 최신이 위
    const s = st();
    return Object.keys(s.days).sort().reverse().map(k => ({ date: k, list: (s.days[k].notes || []).filter(n => jHas(n.text)).slice().reverse() })).filter(g => g.list.length);
  }
  const mfF = () => { const f = ui.mfF; return f === 'none' || mfFs().some(x => x.id === f) ? f : 'all'; };
  function memoAll() {
    const fs = mfFs(), f = mfF(), all = mfDays(), ampm = A.prayAmpm || (x => esc(x || ''));
    const tot = all.reduce((a, g) => a + g.list.length, 0);
    const cnt = id => all.reduce((a, g) => a + g.list.filter(n => mfHit(n, id)).length, 0);
    const L = all.map(g => ({ date: g.date, list: g.list.filter(n => mfHit(n, f)) })).filter(g => g.list.length);
    const n = ui.memoAllN || FA_PAGE, groups = faByMonth(L.slice(0, n), g => g.date);
    const opts = [['all', '전체']].concat(fs.map(x => [x.id, x.name]), fs.length ? [['none', '미분류']] : []);
    const chips = `<div class="chips ja-f mf-f" role="group" aria-label="폴더">${opts.map(([id, l]) => `<button class="chip" data-act="mf-f" data-v="${esc(id)}" aria-pressed="${id === f}">${esc(l)}<span class="num">${cnt(id)}</span></button>`).join('')}<button class="chip mf-add" data-act="mf-new">${MF_ICO.plus}폴더</button>${fs.length ? `<button class="chip mf-ed" data-act="mf-manage" aria-label="폴더 이름 바꾸기 · 지우기" title="폴더 정리">${MF_ICO.edit}</button>` : ''}</div>`;
    const row = (x, date) => { const fd = f === 'all' ? mfOf(x) : '', b = x.type === 'insight' || (x.type === 'idea' && !fd) ? JA_BADGE[x.type] : '';   // 아이디어 폴더 표시가 있으면 '아이디어' 꼬리표는 겹쳐서 빼요
      return `<li><button type="button" class="mf-r" data-act="mf-open" data-d="${date}" data-id="${esc(x.id)}" aria-label="메모 보기 · 폴더 고르기"><time class="fp-at num">${ampm(x.at)}</time><span class="mf-c">${b || fd ? `<span class="mf-m">${b}${fd ? `<span class="mf-tag">${MF_ICO.fold}${esc(mfName(fd))}</span>` : ''}</span>` : ''}<span class="fp-t">${x.h && x.text.includes('\n') ? `<b class="mf-tt">${esc(x.text.slice(0, x.text.indexOf('\n')))}</b>${esc(x.text.slice(x.text.indexOf('\n') + 1).trim())}` : esc(x.text.trim())}</span></span></button></li>`; };
    const day = g => `<article class="fp-day"><button type="button" class="fp-dh" data-act="mf-go" data-d="${g.date}" aria-label="${dateLabel(g.date)} 메모 ${g.list.length}개 · 그날 오늘 화면으로"><b class="num">${shortDate(g.date)}</b><small>${faWd(g.date)}요일</small><span class="fp-tot"><span class="num">${g.list.length}개</span></span>${FA_CHEV}</button>
        <ul class="fp-rs mf-rs">${g.list.map(x => row(x, g.date)).join('')}</ul></article>`;
    const sum = ym => { const m = L.filter(g => g.date.startsWith(ym)); return `${m.length}일 · ${m.reduce((a, g) => a + g.list.length, 0)}개`; };
    const none = f === 'none' ? '폴더에 넣지 않은 메모가 없어요.' : '이 폴더에는 아직 메모가 없어요. 전체에서 메모를 눌러 이 폴더로 넣어요.';
    return `<div class="page mf-page">${faAllBar('memo', tot, '개', 'home')}
      ${tot ? `<div class="ja fa-all">${chips}
        ${L.length ? `${groups.map(g => `<section class="fa-mon">${faMonHead(g.ym, sum(g.ym))}<div class="fp-days">${g.items.map(day).join('')}</div></section>`).join('')}
          ${faMore('memo', L.length - n)}<p class="muted fa-sum">${f === 'all' ? `메모를 쓴 날 <b class="num">${L.length}</b>일` : `<b>${esc(f === 'none' ? '미분류' : mfName(f))}</b> 메모 <b class="num">${cnt(f)}</b>개`} · 메모를 누르면 폴더를 골라요</p>` : `<p class="muted ja-none">${none}</p>`}</div>`
        : `<div class="fa-all">${emptyBox('모아 볼 메모가 아직 없어요', '오늘 화면 빠른 메모 · 아이디어에 적은 글이 날짜 상관없이 여기 달마다 모여요.', 'fa-all', '돌아가기', 'data-k="memo"')}</div>`}</div>`;
  }
  A.memoAll = memoAll;
  // 메모 하나: 글 전체 + 폴더 고르기 + 그날 보기
  function mfSheet(date, id) {
    const n = mfNote(date, id); if (!n) return;
    const cur = mfOf(n), b = JA_BADGE[n.type === 'idea' || n.type === 'insight' ? n.type : 'memo'];
    openSheet(`${sheetHead('메모', dateLabel(date) + (n.at ? ' · ' + (A.prayAmpm ? A.prayAmpm(n.at) : n.at) : ''))}
      <div class="mf-sh">${b ? `<span class="mf-m">${b}</span>` : ''}<p class="mf-full">${esc(n.text.trim())}</p>
        <div class="mf-pk"><span class="lbl">폴더</span>
          <div class="chips mf-pick" role="group" aria-label="폴더 고르기">${[['', '미분류']].concat(mfFs().map(x => [x.id, x.name])).map(([v, l]) => `<button class="chip" data-act="mf-put" data-d="${date}" data-id="${esc(id)}" data-v="${esc(v)}" aria-pressed="${v === cur}">${v ? MF_ICO.fold : ''}${esc(l)}</button>`).join('')}</div>
          <form class="mf-nf" data-form="mf-put-new" data-d="${date}" data-id="${esc(id)}" autocomplete="off"><input class="inp" name="t" maxlength="20" placeholder="새 폴더 이름" aria-label="새 폴더 이름"><button class="btn btn--tint btn--sm" type="submit">만들고 넣기</button></form></div></div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="mf-go" data-d="${date}">그날 메모 보기</button><button type="button" class="btn btn--primary" data-act="close-sheet">닫기</button></div>`);
  }
  // 새 폴더 이름 확인: 비었거나 같은 이름이 있으면 알려 주고 null
  function mfNewName(v) {
    const t = String(v || '').trim().slice(0, 20);
    if (!t) { toast('폴더 이름을 적어 주세요'); return null; }
    if (['전체', '미분류'].includes(t) || mfFs().some(x => x.name === t)) { toast(`'${t}' 이름은 이미 있어요`); return null; }
    return t;
  }
  const mfAdd = name => { const id = D.uid('mf'); commit(s => { (s.memoFolders = s.memoFolders || []).push({ id, name }); }); return id; };
  function mfNewSheet() {
    openSheet(`${sheetHead('새 폴더', '빠른 메모를 나눠 담을 폴더')}
      <form class="form" data-form="mf-new" autocomplete="off"><div class="fld"><label for="mf-n">이름</label><input class="inp" id="mf-n" name="t" maxlength="20" placeholder="예: 사업 아이디어 · 설교 메모" data-af></div>
        <div class="sh-foot"><button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">만들기</button></div></form>`);
  }
  function mfManage() {
    const fs = mfFs(), all = mfDays(), cnt = id => all.reduce((a, g) => a + g.list.filter(n => mfOf(n) === id).length, 0);
    openSheet(`${sheetHead('폴더 정리', '이름을 고치면 바로 저장돼요 · 지운 폴더의 메모는 미분류로')}
      <div class="mf-man">${fs.map(x => `<div class="mf-mr"><span class="mf-mi">${MF_ICO.fold}</span><input class="inp" value="${esc(x.name)}" maxlength="20" data-act-change="mf-rename" data-id="${x.id}" aria-label="폴더 이름"><span class="mf-mn num">${cnt(x.id)}개</span><button type="button" class="ibtn mf-mx" data-act="mf-del" data-id="${x.id}" aria-label="${esc(x.name)} 폴더 지우기">${ICON.close.replace('ico24', 'ico24 s16')}</button></div>`).join('')}</div>
      <div class="sh-foot"><button type="button" class="btn btn--line" data-act="mf-new">${ICON.plus.replace('ico24', 'ico24 s16')}새 폴더</button><button type="button" class="btn btn--primary" data-act="close-sheet">다 했어요</button></div>`);
  }
  const mfToMemo = () => requestAnimationFrame(() => { const h = $('#h-memo'); if (h) window.scrollTo(0, Math.max(0, h.getBoundingClientRect().top + window.scrollY - 72)); });
  Object.assign(acts, {
    'mf-f': el => { ui.mfF = el.dataset.v; ui.memoAllN = 0; render(); },
    'mf-open': el => mfSheet(el.dataset.d, el.dataset.id),
    'mf-go': el => { closeSheet(true); ui.homeDate = el.dataset.d === T() ? null : el.dataset.d; ui.memoAll = false; render.keepScroll = false; render(); mfToMemo(); },
    'mf-put': el => {
      const v = el.dataset.v, nm = mfName(v);
      commit(() => { const n = mfNote(el.dataset.d, el.dataset.id); if (!n) return; if (v) n.folder = v; else delete n.folder; });
      closeSheet(); toast(v ? `'${nm}' 폴더에 넣었어요` : '미분류로 뺐어요');
    },
    'mf-new': () => mfNewSheet(),
    'mf-manage': () => mfManage(),
    'mf-del': el => {
      const id = el.dataset.id, nm = mfName(id), before = snapshot();
      commit(s => { s.memoFolders = (s.memoFolders || []).filter(x => x.id !== id); Object.values(s.days).forEach(d => (d.notes || []).forEach(n => { if (n.folder === id) delete n.folder; })); });
      if (ui.mfF === id) ui.mfF = 'all';
      if (mfFs().length) mfManage(); else closeSheet();
      toast(`'${nm}' 폴더를 지웠어요`, () => restore(before));
    }
  });
  Object.assign(changes, {
    'mf-rename': el => {
      const x = mfFs().find(y => y.id === el.dataset.id); if (!x) return;
      const t = el.value.trim().slice(0, 20);
      if (!t || t === x.name) { el.value = x.name; return; }
      if (['전체', '미분류'].includes(t) || mfFs().some(y => y.id !== x.id && y.name === t)) { toast(`'${t}' 이름은 이미 있어요`); el.value = x.name; return; }
      commit(() => { x.name = t; }); toast('폴더 이름을 바꿨어요');
    }
  });
  Object.assign(forms, {
    'mf-new': f => { const t = mfNewName(f.t.value); if (!t) return; ui.mfF = mfAdd(t); ui.memoAllN = 0; closeSheet(); toast(`'${t}' 폴더를 만들었어요 · 메모를 눌러 넣어요`); },
    'mf-put-new': f => {
      const t = mfNewName(f.t.value); if (!t) return;
      const id = mfAdd(t);
      commit(() => { const n = mfNote(f.dataset.d, f.dataset.id); if (n) n.folder = id; });
      closeSheet(); toast(`'${t}' 폴더를 만들어 넣었어요`);
    }
  });

  function faithPrayer() {
    if (ui.prayAll) return prayAll();
    return dateBar('pray') + prayDayBlock() + prayTopics();
  }
  function prayTopics() {
    const all = st().faith.prayers, t = ui.prayerTab;
    // 기본은 펼침. 접은 카드만 기기에 기억 (앱을 다시 열어도 접힌 채로)
    const list = all.filter(p => p.status === t).sort((a, b) => (b.answeredAt || b.createdAt).localeCompare(a.answeredAt || a.createdAt));
    const anyOpen = list.some(p => !prShut.has(p.id));
    requestAnimationFrame(() => $$('.pr.open textarea.pr-in').forEach(prGrow));   // 다시 그린 뒤에도 펼친 칸이 글 길이만큼
    return `<section class="sec fa-prt"><header><h2>기도 제목</h2>${seg('prayer-tab', t, [['praying', '기도 중 ' + all.filter(p => p.status === 'praying').length], ['answered', '응답 ' + all.filter(p => p.status === 'answered').length]])}</header>
      ${t === 'praying' ? `<form class="memo-in" data-form="prayer"><input class="inp" name="t" placeholder="새 기도 제목" aria-label="새 기도 제목" autocomplete="off"><button class="btn btn--tint">추가</button></form>` : ''}
      ${list.length ? `${list.length > 1 ? `<div class="pr-tools"><button type="button" class="link pr-all" data-act="prayer-all" data-on="${anyOpen ? '' : '1'}">${anyOpen ? '모두 접기' : '모두 펼치기'}</button></div>` : ''}<div class="prs">${list.map(prCard).join('')}</div>`
        : emptyBox(t === 'praying' ? '기도 제목을 적어 보세요' : '아직 기록한 응답이 없어요', t === 'praying' ? '가족, 일, 사람을 위해 기도할 것들을 모아 두어요.' : '응답받은 기도를 기록하면 감사의 기억이 쌓여요.')}</section>`;
  }
  // 펼치기 · 접기 (다시 그리지 않음)
  function prFold(card, on) {
    const id = card.dataset.id;
    if (on) prShut.delete(id); else prShut.add(id);
    try { localStorage.setItem('dbd-prShut', JSON.stringify([...prShut])); } catch (e) { /* 저장소 없음 */ }
    card.classList.toggle('open', on);
    $('.pr-h', card).setAttribute('aria-expanded', on);
    const b = $('.pr-b', card); if (on) b.removeAttribute('inert'); else b.setAttribute('inert', '');
    if (on) $$('textarea.pr-in', card).forEach(prGrow);
  }
  function prAllLabel() { const a = $('.pr-all'); if (!a) return; const any = $$('.pr.open').length > 0; a.dataset.on = any ? '' : '1'; a.textContent = any ? '모두 접기' : '모두 펼치기'; }
  function prGrow(t) { if (!t || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  let prDirty = false, prTimer = null;
  const prFlush = () => { clearTimeout(prTimer); prTimer = null; if (prDirty) { prDirty = false; S.save(); } };
  binds.prayer = el => {
    const p = st().faith.prayers.find(x => x.id === el.dataset.id); if (!p) return;
    const k = el.dataset.k, v = el.value;
    if (k === 'title') { if (v.trim()) p.title = v.trim(); } else p[k] = v.trim();
    if (el.tagName === 'TEXTAREA') prGrow(el);
    const card = el.closest('.pr');
    if (card) { $('.pr-t', card).textContent = p.title; $$('.pr-m', card).forEach(m => { m.innerHTML = prMeta(p); }); $('.pr-pk', card).textContent = prPeek(p); }
    prDirty = true; clearTimeout(prTimer); prTimer = setTimeout(prFlush, 500);
  };
  document.addEventListener('focusout', e => {
    const t = e.target; if (!t.matches || !t.matches('.pr-in')) return;
    if (t.dataset.k === 'title' && !t.value.trim()) { const p = st().faith.prayers.find(x => x.id === t.dataset.id); if (p) t.value = p.title; }
    prFlush();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.pr-title,.pr-cat')) { e.preventDefault(); e.target.blur(); } });
  window.addEventListener('pagehide', prFlush);
  function faithVerse() {
    const list = st().faith.verses;
    return `<section class="sec"><header><h2>기억하고 싶은 말씀</h2><button class="btn btn--primary btn--sm" data-act="verse-new">구절 추가</button></header>
      <p class="note">본문은 성경에서 직접 옮겨 적어요. 앱은 성경 문구를 만들어 넣지 않고, 권 · 장 수는 66권 정보로 확인해요.</p>
      ${list.length ? `<div class="vs-list">${list.map(v => `<article class="verse vs-card"><div class="row between"><span class="lbl">${verseAt(v) || '저장한 말씀'}</span><button type="button" class="v-btn" data-act="verse-item" data-id="${v.id}">고치기</button></div>
        <p class="ref">${esc(verseRef(v))}</p>${v.text ? `<blockquote>${esc(v.text)}</blockquote><p class="src">${esc(v.source || st().settings.bibleVersion || '개역개정')}</p>` : '<p class="muted">본문 아직 안 적음</p>'}${v.note ? `<p class="vs-note">${esc(v.note)}</p>` : ''}</article>`).join('')}</div>`
        : emptyBox('아직 저장한 구절이 없어요', '마음에 남은 말씀을 모아 두면 오늘의 말씀으로 다시 꺼낼 수 있어요.', 'verse-new', '구절 추가')}</section>`;
  }
  // 기록한 때: 저장 시각(at)이 있으면 날짜 + 시각, 예전 구절은 날짜만. 올해가 아니면 연도도 붙여요.
  function verseAt(v) {
    const ny = new Date().getFullYear();
    if (v.at) { const d = new Date(v.at); if (!isNaN(d)) { const h = d.getHours(); return `<time class="vs-at">${d.getFullYear() !== ny ? d.getFullYear() + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일 ${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}:${D.pad(d.getMinutes())}</time>`; } }
    if (!v.date) return '';
    return `<time class="vs-at">${dateLabel(v.date, { noWd: true, year: D.parseD(v.date).getFullYear() !== ny })}</time>`;
  }
  function verseSheet(id) {
    const v = id ? st().faith.verses.find(x => x.id === id) : { book: 'PSA', ch: 1, vs: '', text: '', note: '' };
    formSheet(id ? '구절 고치기' : '구절 추가', '', verseFields(v, true), '저장', fm => {
      const o = Object.assign(readVerse(fm), { note: fm.note.value.trim() });
      commit(s => { if (id) Object.assign(v, o); else s.faith.verses.unshift(Object.assign({ id: D.uid('s'), date: T(), at: new Date().toISOString() }, o)); });
    }, id ? `<button type="button" class="btn btn--danger" id="vs-del">삭제</button>` : '');
    bindVerseFields(document.querySelector('.app-sheet'));
    if (id) $('#vs-del').addEventListener('click', () => { const b = snapshot(); closeSheet(); commit(s => { s.faith.verses = s.faith.verses.filter(x => x.id !== id); }); toast('구절을 지웠어요', () => restore(b)); });
  }
  function faithThanks() {
    const list = st().faith.thanks.slice().sort((a, b) => b.date.localeCompare(a.date));
    const by = {}; list.forEach(t => (by[t.date] = by[t.date] || []).push(t));
    return `<section class="sec"><header><h2>감사 제목</h2><span class="meta num">모두 ${list.length}개</span></header>
      <form class="memo-in" data-form="thanks"><input class="inp" name="t" placeholder="오늘 감사한 것 한 가지" aria-label="감사 제목" autocomplete="off"><button class="btn btn--tint">추가</button></form>
      ${list.length ? Object.keys(by).map(k => `<div class="stack-sm" style="margin-top:8px"><span class="lbl">${dateLabel(k)}</span>${by[k].map(t => `<div class="memo" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(t.text)}</span><button class="x" data-act="thanks-del" data-id="${t.id}" aria-label="지우기">${ICON.close.replace('ico24', 'ico24" style="width:16px;height:16px')}</button></div>`).join('')}</div>`).join('')
        : emptyBox('감사한 일을 하나씩 적어 보세요', '작은 감사가 모여 한 해의 기억이 돼요.')}</section>`;
  }
  function faithSermon() {
    const list = st().faith.sermons.slice().sort((a, b) => b.date.localeCompare(a.date));
    return `<section class="sec"><header><h2>주일 설교 기록</h2><button class="btn btn--primary btn--sm" data-act="sermon-new">설교 기록</button></header>
      ${list.length ? `<div>${list.map(m => `<article class="entry"><div class="hd"><h3>${esc(m.title)}</h3><time>${dateLabel(m.date, { noWd: true })}</time></div>
        <span class="muted">${esc(m.passage)}${m.preacher ? ' · ' + esc(m.preacher) : ''}</span>${m.notes ? `<p>${esc(m.notes)}</p>` : ''}${m.apply ? `<p class="note">${esc(m.apply)}</p>` : ''}
        <div class="row"><button class="link" data-act="sermon-edit" data-id="${m.id}">고치기</button></div></article>`).join('')}</div>`
        : emptyBox('설교 기록이 없어요', '주일 설교의 본문과 핵심, 한 주의 적용을 남겨 보세요.', 'sermon-new', '설교 기록')}</section>`;
  }
  function sermonSheet(id) {
    const m = id ? st().faith.sermons.find(x => x.id === id) : { date: T(), title: '', passage: '', preacher: '', notes: '', apply: '' };
    formSheet(id ? '설교 고치기' : '주일 설교 기록', '', `
      <div class="two">${field('sm-d', '날짜', m.date, { type: 'date', name: 'date' })}${field('sm-pr', '설교자', m.preacher, { name: 'preacher' })}</div>
      ${field('sm-t', '제목', m.title, { name: 'title', req: true, af: true })}${field('sm-p', '본문', m.passage, { name: 'passage', ph: '예: 출애굽기 16장' })}
      ${field('sm-n', '핵심 내용', m.notes, { area: true, name: 'notes', rows: 5 })}${field('sm-a', '이번 주 적용', m.apply, { area: true, name: 'apply', rows: 2 })}`, '저장', fm => {
      const o = { date: fm.date.value || T(), title: fm.title.value.trim(), passage: fm.passage.value.trim(), preacher: fm.preacher.value.trim(), notes: fm.notes.value.trim(), apply: fm.apply.value.trim() };
      commit(s => { if (id) Object.assign(m, o); else s.faith.sermons.push(Object.assign({ id: D.uid('m'), church: '' }, o)); });
    }, id ? `<button type="button" class="btn btn--danger" id="sm-del">삭제</button>` : '');
    if (id) $('#sm-del').addEventListener('click', () => { const b = snapshot(); closeSheet(); commit(s => { s.faith.sermons = s.faith.sermons.filter(x => x.id !== id); }); toast('설교 기록을 지웠어요', () => restore(b)); });
  }
  function markHabit(word) { const h = st().habits.find(h => h.active && h.name.includes(word)); if (h) D.getDay(T()).habits[h.id] = true; }

  Object.assign(acts, {
    'faith-tab': el => { ui.faithTab = el.dataset.v; render(); },
    'book-fold': el => { const t = el.dataset.t; ui.bookFold[t] = !ui.bookFold[t]; render(); },
    // 책 누름: 그 책을 지금 책으로 하고 카드 줄 바로 아래에 장 목록을 펼침. 지금 책을 다시 누르면 접힘.
    // 위쪽 펼침이 닫히며 화면이 밀려도, 누른 책 카드가 화면에서 같은 자리에 있도록 스크롤을 맞춤
    book: el => {
      const id = el.dataset.id, same = id === st().faith.current;
      const card = $(`.book[data-id="${id}"]`), top = card ? card.getBoundingClientRect().top : null;
      if (same) ui.bookShut = !ui.bookShut; else { ui.bookShut = false; quiet(s => { s.faith.current = id; }); }
      ui.bookAnchor = top == null ? null : { id, top };
      render();
    },
    ch: el => {
      const b = el.dataset.b, c = +el.dataset.c;
      const r = st().faith.read[b] = st().faith.read[b] || {};
      if (r[c]) { delete r[c]; S.save(); render(); return; }
      r[c] = T(); markHabit('통독'); S.save(); pop(el);
      const bk = BIBLE.byId[b];
      if (Object.keys(r).length === bk.ch) toast(`${bk.name}을(를) 다 읽었어요`);
      setTimeout(render, 300);
    },
    'ch-next': el => { const b = BIBLE.byId[el.dataset.b], r = st().faith.read[b.id] = st().faith.read[b.id] || {}; for (let c = 1; c <= b.ch; c++) if (!r[c]) { r[c] = T(); markHabit('통독'); S.save(); render(); toast(`${b.name} ${c}장 읽음`); return; } const nb = BIBLE.books[b.order + 1]; if (nb) commit(s => { s.faith.current = nb.id; }); },
    // 진도 카드 '이어서 읽기' (v114): 마지막으로 체크한 장의 다음 장을 오늘 날짜로 · 그 책을 지금 책으로 · 되돌리기 가능
    'rd-next': el => {
      const bk = BIBLE.byId[el.dataset.b], c = +el.dataset.c; if (!bk || !c) return;
      const b = snapshot(), r = st().faith.read[bk.id] = st().faith.read[bk.id] || {};
      if (!r[c]) r[c] = T();
      st().faith.current = bk.id; markHabit('통독'); S.save(); render();
      toast(`${bk.name} ${c}${bk.id === 'PSA' ? '편' : '장'} 읽음`, () => restore(b));
    },
    // 책 한 권 모두 읽음 표시 (이미 읽은 장의 날짜는 그대로) · 되돌리기 가능
    'ch-all': el => {
      const bk = BIBLE.byId[el.dataset.b], b = snapshot();
      const r = st().faith.read[bk.id] = st().faith.read[bk.id] || {};
      let n = 0; for (let c = 1; c <= bk.ch; c++) if (!r[c]) { r[c] = T(); n++; }
      if (!n) return;
      markHabit('통독'); S.save(); render();
      toast(`${bk.name} ${n}장을 읽음으로 표시했어요`, () => restore(b), 6000);
    },
    // 책 한 권 읽음 기록 초기화 · 확인 시트(빨간 결정 버튼) + 되돌리기
    'ch-reset': el => {
      const bk = BIBLE.byId[el.dataset.b], n = D.readCount(bk.id);
      if (!n) return;
      confirmBox(`${bk.name} 초기화`, `읽음 표시한 ${n}장을 지워요. 다른 책과 지난 회차 기록은 그대로예요.`, '초기화', () => {
        const b = snapshot();
        commit(s => { delete s.faith.read[bk.id]; });
        toast(`${bk.name} 읽음 기록을 지웠어요`, () => restore(b), 6000);
      }, true);
    },
    'new-round': () => confirmBox('새 회차 시작', '지금까지의 통독 기록은 회차 기록으로 남기고, 진도를 처음부터 다시 시작해요.', '시작하기', () => commit(s => { s.faith.rounds.push({ n: s.faith.round, finishedAt: T() }); s.faith.round++; s.faith.read = {}; s.faith.current = 'GEN'; })),
    'devo-new': () => devoSheet(null), 'devo-edit': el => devoSheet(el.dataset.id),
    'prayer-tab': el => { ui.prayerTab = el.dataset.v; render(); },
    'prayer-answer': el => { prFlush(); const p = st().faith.prayers.find(x => x.id === el.dataset.id); formSheet('응답 기록', p.title, `${field('pa-d', '날짜', T(), { type: 'date', name: 'date' })}${field('pa-n', '어떻게 응답하셨나요', '', { area: true, name: 'note', af: true })}`, '기록', fm => { commit(() => { p.status = 'answered'; p.answeredAt = fm.date.value || T(); p.answer = fm.note.value.trim(); }); toast('응답을 기록했어요. 감사해요.'); }); },
    'prayer-fold': el => { const c = el.closest('.pr'); prFold(c, !c.classList.contains('open')); prAllLabel(); },
    'prayer-all': el => { const on = !!el.dataset.on; $$('.pr').forEach(c => prFold(c, on)); prAllLabel(); },
    'prayer-del': el => { prFlush(); const id = el.dataset.id, b = snapshot(); commit(s => { s.faith.prayers = s.faith.prayers.filter(x => x.id !== id); }); toast('기도 제목을 지웠어요', () => restore(b)); },
    'prayer-back': el => { prFlush(); const p = st().faith.prayers.find(x => x.id === el.dataset.id); commit(() => { p.status = 'praying'; p.answeredAt = null; }); toast('기도 중으로 옮겼어요'); },
    'verse-new': () => verseSheet(null), 'verse-item': el => verseSheet(el.dataset.id),
    'thanks-del': el => { const b = snapshot(); commit(s => { s.faith.thanks = s.faith.thanks.filter(x => x.id !== el.dataset.id); }); toast('지웠어요', () => restore(b)); },
    'sermon-new': () => sermonSheet(null), 'sermon-edit': el => sermonSheet(el.dataset.id)
  });
  forms.prayer = f => { const t = f.t.value.trim(); if (!t) return; commit(s => s.faith.prayers.push({ id: D.uid('r'), title: t, detail: '', cat: '', createdAt: T(), status: 'praying' })); };
  forms.thanks = f => { const t = f.t.value.trim(); if (!t) return; commit(s => s.faith.thanks.push({ id: D.uid('k'), date: T(), text: t })); const i = $('[data-form=thanks] input'); if (i) i.focus(); };

  /* =====================================================================
     질문 편집 시트 (공용 · 회고가 쓰고, 묵상도 같은 모양으로 쓸 수 있게)
     줄마다 [⋮⋮ 끌기 손잡이] [이름] [탭 고르기] [빼기 ×], 묶음 끝에 '질문 추가'.
     끌기는 손잡이로만 시작합니다(화면 스크롤 · 다른 버튼과 부딪히지 않게). 끌어서 순서를 바꾸고, 다른 묶음 위에 놓으면 그 묶음으로 옮겨요.
     끌기가 불편하면 줄의 탭 고르기로 옮길 수 있어요. 고치는 즉시 저장, 빼기는 되돌리기 토스트.
     opt = { title, sub, groups:[{id,label}](없으면 한 묶음), items:[{k,q,group,opt}], optional(줄마다 '선택' 켜기), focus, save(list), remove(x), restore(x), newKey(q), onClose }
     선택(opt) = 비워 둬도 '못 적음'으로 세지 않는 질문
     ===================================================================== */
  const QE_ICON = {
    grip: '<svg viewBox="0 0 10 16" aria-hidden="true"><circle cx="2.5" cy="3" r="1.25"/><circle cx="7.5" cy="3" r="1.25"/><circle cx="2.5" cy="8" r="1.25"/><circle cx="7.5" cy="8" r="1.25"/><circle cx="2.5" cy="13" r="1.25"/><circle cx="7.5" cy="13" r="1.25"/></svg>',
    list: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 2.5h7M1 7h5M1 11.5h7"/><path d="M10.6 5.2 12.8 7l-2.2 1.8M12.8 7H9"/></svg>',
    x: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg>',
    plus: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5v9M1.5 6h9"/></svg>',
    check: '<svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1.5 5.2 4.6 8.2 10.5 1.8"/></svg>'
  };
  function qEdit(opt) {
    let list = opt.items.map(x => Object.assign({}, x));
    const G = opt.groups && opt.groups.length ? opt.groups : [{ id: '', label: '' }], many = G.length > 1;
    let sheet = null, nameTimer = null;
    const save = () => opt.save(list.map(x => Object.assign({}, x)));
    const row = x => `<li class="qe-row" data-k="${esc(x.k)}"><button type="button" class="qe-grip" aria-label="끌어서 옮기기 · ${esc(x.q)}">${QE_ICON.grip}</button>
        <input class="inp qe-name" value="${esc(x.q)}" aria-label="질문 이름" enterkeyhint="done" autocomplete="off">
        <button type="button" class="qe-del" aria-label="빼기 · ${esc(x.q)}">${QE_ICON.x}</button>
        ${many || opt.optional ? `<div class="qe-sub">${many ? `<select class="qe-tab" aria-label="탭 옮기기 · ${esc(x.q)}">${G.map(g => `<option value="${g.id}"${g.id === x.group ? ' selected' : ''}>${g.label}</option>`).join('')}</select>` : ''}
          ${opt.optional ? `<button type="button" class="qe-opt" aria-pressed="${!!x.opt}" title="비워 둬도 못 적음으로 세지 않아요">${QE_ICON.check}<span>선택 질문</span></button>` : ''}</div>` : ''}</li>`;
    const body = () => G.map(g => {
      const its = list.filter(x => x.group === g.id);
      return `<section class="qe-grp" data-g="${g.id}">${many ? `<h5 class="qe-gh">${g.label}<b class="num">${its.length}</b></h5>` : ''}
        <ul class="qe-list" data-g="${g.id}">${its.map(row).join('')}</ul>
        <form class="qe-add" data-g="${g.id}" autocomplete="off"><input class="inp" name="q" placeholder="${many ? g.label + ' 질문 추가' : '질문 추가'}" aria-label="${many ? g.label + ' ' : ''}질문 추가" enterkeyhint="done"><button class="btn btn--line btn--sm" type="submit">${QE_ICON.plus}<span>추가</span></button></form></section>`;
    }).join('');
    const paint = () => { const b = $('.qe-body', sheet), y = sheet.scrollTop; b.innerHTML = body(); sheet.scrollTop = y; };
    const fromDom = () => { const by = Object.fromEntries(list.map(x => [x.k, x])); list = $$('.qe-row', sheet).map(li => Object.assign(by[li.dataset.k], { group: li.closest('.qe-list').dataset.g })); };
    function del(k) {
      const i = list.findIndex(x => x.k === k); if (i < 0) return;
      const x = list[i]; list.splice(i, 1); opt.remove && opt.remove(x); save(); paint();
      toast(`'${x.q}' 질문을 뺐어요. 적어 둔 기록은 그대로예요`, () => {
        list.splice(Math.min(i, list.length), 0, x); opt.restore && opt.restore(x); save();
        if (sheet && sheet.isConnected) paint(); else if (opt.onClose) opt.onClose();
      }, 6000);
    }
    // 끌기: 손잡이를 누른 채 위아래로. 놓을 자리는 선으로 표시하고, 놓을 때 옮깁니다(끄는 동안 목록을 다시 만들지 않음)
    function drag(e, grip) {
      const li = grip.closest('.qe-row'); if (!li) return;
      e.preventDefault();
      const y0 = e.clientY, s0 = sheet.scrollTop; let tgt = null, raf = 0, yNow = y0;
      li.classList.add('qe-drag'); sheet.classList.add('qe-dragging');
      const clear = () => $$('.qe-over,.qe-over-end', sheet).forEach(n => n.classList.remove('qe-over', 'qe-over-end'));
      const find = y => {
        const lists = $$('.qe-list', sheet);
        let ul = lists.find(u => { const g = u.closest('.qe-grp').getBoundingClientRect(); return y >= g.top && y <= g.bottom; });
        if (!ul) ul = y < lists[0].getBoundingClientRect().top ? lists[0] : lists[lists.length - 1];
        const rows = $$('.qe-row', ul).filter(r => r !== li);
        const before = rows.find(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
        return { ul, before };
      };
      const step = () => {
        raf = 0;
        const box = sheet.getBoundingClientRect(), edge = 56;   // 시트 위 · 아래 끝에 가까우면 저절로 스크롤
        if (yNow < box.top + edge) sheet.scrollTop -= 8; else if (yNow > box.bottom - edge) sheet.scrollTop += 8;
        li.style.transform = `translateY(${yNow - y0 + sheet.scrollTop - s0}px)`;
        tgt = find(yNow); clear();
        if (tgt.before) tgt.before.classList.add('qe-over'); else tgt.ul.classList.add('qe-over-end');
        if (yNow < box.top + edge || yNow > box.bottom - edge) raf = requestAnimationFrame(step);
      };
      const move = ev => { yNow = ev.clientY; if (!raf) raf = requestAnimationFrame(step); };
      const up = () => {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        cancelAnimationFrame(raf); clear(); li.classList.remove('qe-drag'); li.style.transform = ''; sheet.classList.remove('qe-dragging');
        if (!tgt) return;
        tgt.ul.insertBefore(li, tgt.before || null);
        fromDom(); save(); paint();

      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    }
    sheet = openSheet(`${sheetHead(opt.title, opt.sub || '')}
      <div class="qe-body">${body()}</div>
      <div class="sh-foot"><button type="button" class="btn btn--primary" data-act="close-sheet">완료</button></div>`, el => {
      el.classList.add('qe-sheet');
      el._onClose = () => { clearTimeout(nameTimer); save(); if (opt.onClose) opt.onClose(); };
      el.addEventListener('pointerdown', e => { const g = e.target.closest('.qe-grip'); if (g) drag(e, g); });
      el.addEventListener('click', e => {
        const d = e.target.closest('.qe-del'); if (d) return del(d.closest('.qe-row').dataset.k);
        const o = e.target.closest('.qe-opt'); if (!o) return;
        const x = list.find(y => y.k === o.closest('.qe-row').dataset.k); if (!x) return;
        x.opt = !x.opt; o.setAttribute('aria-pressed', x.opt); save();
      });
      el.addEventListener('input', e => {
        const t = e.target; if (!t.classList.contains('qe-name')) return;
        const x = list.find(y => y.k === t.closest('.qe-row').dataset.k), v = t.value.trim();
        if (x && v) { x.q = v; clearTimeout(nameTimer); nameTimer = setTimeout(save, 400); }
      });
      el.addEventListener('focusout', e => { const t = e.target; if (t.classList && t.classList.contains('qe-name') && !t.value.trim()) { const x = list.find(y => y.k === t.closest('.qe-row').dataset.k); if (x) t.value = x.q; } });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('qe-name')) { e.preventDefault(); e.target.blur(); } });
      el.addEventListener('change', e => {
        const t = e.target; if (!t.classList.contains('qe-tab')) return;
        const i = list.findIndex(y => y.k === t.closest('.qe-row').dataset.k); if (i < 0) return;
        const [x] = list.splice(i, 1); x.group = t.value; list.push(x); save(); paint();
        const g = G.find(y => y.id === x.group); toast(`'${x.q}'을(를) ${g ? g.label : ''}(으)로 옮겼어요`, null, 2200);
      });
      el.addEventListener('submit', e => {
        const f = e.target.closest('.qe-add'); if (!f) return; e.preventDefault();
        const q = f.q.value.trim(); if (!q) return f.q.focus();
        list.push({ k: opt.newKey(q), q, group: f.dataset.g }); save(); paint();
        const nf = $(`.qe-add[data-g="${f.dataset.g}"] input`, el); if (nf) nf.focus();
      });
      if (opt.focus && many) setTimeout(() => { const g = $(`.qe-grp[data-g="${opt.focus}"]`, el); if (g && opt.focus !== G[0].id) g.scrollIntoView({ block: 'start' }); }, 80);
    });
    return sheet;
  }
  // 회고 질문 편집: 탭 = 묶음. 저장 = settings.journalQs, 뺀 질문 = settings.journalQsGone (지난 기록에서 계속 보이게)
  function jqEditSheet(focusTab) {
    jRecStop(); jFlush();
    const set = st().settings, gone = () => (set.journalQsGone || []).filter(jQOk);
    qEdit({
      title: '회고 질문 편집', sub: '⋮⋮를 끌어 순서를 바꾸거나 다른 탭에 놓아요', groups: JTABS, focus: focusTab,
      optional: true, items: jQs().map(x => ({ k: x.k, q: x.q, group: x.tab, opt: x.opt })),
      save: list => { set.journalQs = list.map(x => Object.assign({ k: x.k, q: x.q, tab: x.group }, x.opt ? { opt: true } : {})); S.save(); },
      remove: x => { set.journalQsGone = gone().filter(y => y.k !== x.k).concat({ k: x.k, q: x.q, tab: x.group }); },
      restore: x => { set.journalQsGone = gone().filter(y => y.k !== x.k); },
      newKey: q => {   // 뺐던 질문과 같은 이름이면 그 칸을 다시 씀 → 지난 기록이 다시 이어짐
        const g = gone().find(y => y.q.trim() === q);
        if (g && !jQs().some(y => y.k === g.k)) { set.journalQsGone = gone().filter(y => y.k !== g.k); return g.k; }
        return D.uid('jq');
      },
      onClose: () => render()
    });
  }

  /* =====================================================================
     Journal · 일간 회고
     질문마다 카드 한 장: [체크 · 질문] [연필 = 글로 쓰기] [소리 막대 = 말로 쓰기]
     연필이나 질문을 누르면 그 카드만 펼쳐 바로 적고, 소리 막대를 누르면 그 칸에만 받아씁니다 (한 번에 한 칸).
     ===================================================================== */
  /* 질문 = 사용자 설정 (설정 › settings.journalQs = [{ k, q, tab }], 기기 간 동기화).
     k = 그날 기록의 칸 이름(day.journal[k]). 이름(q)을 바꿔도 k 는 그대로라 지난 기록이 이어집니다.
     뺀 질문은 settings.journalQsGone 에 남겨, 그 칸에 글이 있는 날에는 계속 보여 줍니다(기록은 지우지 않음).
     설정이 없으면(처음) 아래 기본 배치. 탭은 신앙 · 인사이트 · 배우자 셋으로 고정 */
  const JTABS = [{ id: 'faith', label: '신앙' }, { id: 'spouse', label: '배우자' }, { id: 'insight', label: '인사이트' }];   // v71: 배우자 2번째 · 인사이트 3번째
  const JQ_DEF = [
    ['grateful', '오늘 하나님께 감사한 것은?', 'faith'], ['attitude', '오늘 나의 마음과 태도는 어떠했는가?', 'faith'],
    ['valuable', '오늘 가장 가치 있게 사용한 시간은?', 'insight'], ['learned', '오늘 새롭게 깨달은 것은?', 'insight'], ['improve', '내일 한 가지 개선한다면 무엇인가?', 'insight'],
    ['work', '업무에서의 실질적인 성과', 'insight', 1], ['fix', '개선이 필요한 부분', 'insight', 1], ['concern', '앞으로의 고민과 방향성', 'insight', 1],
    ['spouseThx', '오늘 배우자에게 고마웠던 것은?', 'spouse'], ['spouse', '배우자와의 관계 · 대화', 'spouse', 1]
  ].map(([k, q, tab, opt]) => Object.assign({ k, q, tab }, opt ? { opt: true } : {}));   // opt = 선택 질문 (예전 '조금 더 적기' 칸)
  const jTabOk = t => JTABS.some(x => x.id === t) ? t : JTABS[0].id;
  const jQOk = x => x && typeof x.k === 'string' && x.k && typeof x.q === 'string';
  function jQs() {   // 지금 쓰는 질문 (탭 순서 → 탭 안 순서)
    const v = st().settings.journalQs, list = Array.isArray(v) ? v.filter(jQOk) : JQ_DEF;
    return JTABS.flatMap(t => list.filter(x => jTabOk(x.tab) === t.id).map(x => ({ k: x.k, q: x.q, tab: t.id, opt: !!x.opt })));
  }
  const jGone = () => (st().settings.journalQsGone || []).filter(jQOk);
  // 그날 보여 줄 질문: 지금 질문 + 뺐지만 그날 적어 둔 질문(끝에 '뺀 질문'으로)
  function jDayQs(j) {
    const now = jQs(), ks = new Set(now.map(x => x.k)), seen = new Set();
    const old = jGone().filter(x => !ks.has(x.k) && jHas(j[x.k]) && !seen.has(x.k) && seen.add(x.k)).map(x => ({ k: x.k, q: x.q, tab: jTabOk(x.tab), gone: true }));
    return now.concat(old);
  }
  const jTabOf = k => { const c = $(`[data-journal] .jq[data-k="${k}"]`), p = c && c.closest('.jpane'); return p ? p.dataset.pane : JTABS[0].id; };
  // 진행 = 적은 칸 / (꼭 적을 칸 + 적어 둔 선택 칸). 선택 질문은 비워 둬도 '못 적음'으로 세지 않음
  const jCountOf = (qs, j) => { const n = qs.filter(x => jHas(j[x.k])).length; return [n, qs.filter(x => !x.opt || jHas(j[x.k])).length]; };
  // 탭 숫자 (v78): 적은 것 = 매일 질문에 적은 칸 + 오늘의 질문(AI)에 적은 답 + 오늘의 기록 건수 / 목표 = 매일 질문 수. 목표를 넘으면 빨강(.over)
  const jTabNs = (t, j, date) => {
    const [n, all] = jCountOf(jQs().filter(x => x.tab === t.id), j);
    const ai = (A.aiQs ? A.aiQs(date) : []).filter(x => x.tab === t.id && jHas(j[x.k])).length;
    return [n + ai + jlOf(j, t.id).length, all];
  };
  const jTabCount = (t, j, date) => jTabNs(t, j, date).join('/');
  const jTabOver = (t, j, date) => { const [n, all] = jTabNs(t, j, date); return n > all; };
  // 시안의 아이콘 그대로: 채운 연필(14) · 소리 막대 6개(16 × 14, 막대는 CSS 로 그려 받아쓰는 동안 움직임)
  const J_PEN = '<svg class="jq-i" viewBox="0 0 14 14" aria-hidden="true"><path d="M4.86 12.44H14V14H0v-3.31l7.7-7.71L11 6.29l-6.14 6.15ZM8.8 1.88 10.45.23a.78.78 0 0 1 1.1 0l2.2 2.2a.78.78 0 0 1 0 1.1L12.1 5.19 8.8 1.88Z"/></svg>';
  const J_WAVE = '<span class="jq-w" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  const J_CK = '<svg class="jq-ck" viewBox="0 0 13 10" aria-hidden="true"><path d="M1 5.2 4.9 9 12 1"/></svg>';
  const J_DEL = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 2.5h7M4 2.5V1h2v1.5M2.5 2.5l.5 6.5h4l.5-6.5"/></svg>';   // 지우기 휴지통(10) · 접기 꺾쇠와 같은 선 (v131)
  const jHas = v => !!String(v || '').trim();
  // 접힌 칸에서도 그 답에 AI 인사이트가 있는 걸 알게: 질문 끝에 작은 파란 별 (v179 · .jq.has-ins 일 때만 보임)
  const J_INS = '<svg class="jq-ins" viewBox="0 0 16 16" role="img" aria-label="AI 인사이트 있음"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4z"/></svg>';
  window.A && (A.jInsMark = k => document.querySelectorAll(`[data-journal] .jq[data-k="${CSS.escape(k)}"]`).forEach(c => c.classList.add('has-ins')));
  // 펼친 칸 위쪽 상태 한 줄 (키보드가 올라와도 보이는 자리): 듣는 중 · 멈춤 / 받아쓰기가 막힌 곳(아이폰 홈 화면 앱)은 키보드 🎤 안내를 늘 고정
  const J_KB = '키보드의 🎤를 눌러 말해 주세요. 말하는 대로 바로 적혀요';
  const jStKey = rec => rec ? VO.st : !SR || A.srKbOnly() ? 'nosr' : A.srOff() ? 'kb' : '';
  const jStMsg = rec => rec ? voMsg() : (!SR || A.srOff()) ? J_KB : '';
  function jCard(k, q, v, bind = 'journal', via, o = {}) {   // o.opt = 선택 항목 표시 · o.ph = 칸 안내 글
    // bind = 카드 묶음 (회고 'journal' · 묵상 'devo') · 입력은 binds[bind] 로 저장
    const how = jHas(v) ? (via && via[k]) || 't' : '';   // 어떻게 적었는지: t 글 · v 말 · tv 둘 다 (예전 기록은 글로)
    const open = ui.jOpen === bind + ':' + k, rec = VO.on && VO.qa === bind && VO.k === k;
    const id = bind === 'journal' ? 'jq-' + k : `jq-${bind}-${k}`;   // 회고 칸 id 는 예전 그대로
    const ai = bind === 'journal' && o.date && window.A && A.aiEntry;   // v179: 회고 글마다 AI 인사이트 (js/ai.js)
    return `<div class="jq${jHas(v) ? ' has' : ''}${ai && A.aiEntryHas(o.date, k) ? ' has-ins' : ''}${open || rec ? ' open' : ''}${rec ? ' rec' : ''}" data-k="${k}" data-st="${jStKey(rec)}" data-how="${how}">
      <div class="jq-h">${o.qEdit ? '<div class="jq-qw">' : ''}<button type="button" class="jq-q" data-act="jq-open" data-k="${k}" aria-expanded="${open || rec}" aria-controls="${id}">${J_CK}<span>${q}${o.opt ? ' <em class="jq-opt">선택</em>' : ''}${o.tag ? ` <em class="jq-opt jq-gone">${o.tag}</em>` : ''}${ai ? J_INS : ''}</span></button>${o.qEdit ? `<textarea class="jq-qin" data-bind="aiq" data-k="${k}" rows="1" enterkeyhint="done" aria-label="질문 고치기">${q}</textarea></div>` : ''}
        <button type="button" class="jq-b jq-pen" data-act="jq-write" data-k="${k}" aria-label="글로 쓰기 · ${q}">${J_PEN}</button>
        ${`<button type="button" class="jq-b jq-mic" data-act="jq-rec" data-k="${k}" aria-pressed="${rec}" aria-label="${rec ? '받아쓰기 멈추기' : '말로 쓰기'} · ${q}">${J_WAVE}</button>`}</div>
      <div class="jq-a"><p class="jq-st" aria-live="polite"><span>${esc(jStMsg(rec))}</span><button type="button" class="jq-retry" data-act="jq-retry" data-k="${k}">다시 시도</button></p>
        <textarea class="jq-ta" id="${id}" data-bind="${bind}" data-k="${k}" rows="6" data-ph="${o.ph || ''}" placeholder="${rec ? '말하면 여기에 바로 적혀요' : o.ph || '입력해주세요'}" aria-label="${q}"${rec ? ' readonly' : ''}>${esc(v || '')}</textarea>
        <div class="jq-ft">${ai ? A.aiEntry(o.date, k) : ''}<button type="button" class="jq-fold jq-del" data-act="jq-del" data-k="${k}" aria-label="답변 지우기 · ${q}">${J_DEL}지우기</button><button type="button" class="jq-fold" data-act="jq-fold" data-k="${k}" aria-label="접기 · ${q}">접기<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 6.5 5 3.5l3 3"/></svg></button></div></div></div>`;
  }
  function jSavedText(keys, o, saved, pre = '') {
    const n = keys.filter(k => jHas(o[k])).length;
    return `${pre}${keys.length}개 중 <b class="num">${n}</b>개 적음 · ${saved ? '자동 저장됨' + (jSavedAt ? ' ' + jSavedAt : '') : '적는 대로 자동 저장돼요'}`;
  }
  // AI 오늘의 질문 (v71): ai.js 가 탭마다 후보 3개를 만들어요 → 하나를 고르면 그 질문 하나만 카드로 남아요 (고른 것 = day.aiPick[탭])
  // 고르자마자 칸을 열지 않고, 고른 상태가 그날 저장돼서 나중에 와도 그 질문에 답할 수 있어요. 답을 적기 전에는 '다시 고르기'로 후보 3개로 돌아가요
  // 같은 카드 · 같은 저장(day.journal[k]) · 질문 문구는 day.aiQs 에 함께 남음. 예전처럼 여러 질문에 답해 둔 날은 답한 질문을 모두 보여요
  const AI_ICO = '<svg class="ai-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4z"/></svg>';
  const jPickOf = (date, tab) => { const d = st().days[date]; return (d && d.aiPick && d.aiPick[tab]) || ''; };
  function jAiBlock(list, j, date, tab) {
    if (!list.length) return '';
    const pk = jPickOf(date, tab), shown = list.filter(x => x.k === pk || jHas(j[x.k]));
    if (shown.length) {
      const re = list.length > 1 && !shown.some(x => jHas(j[x.k]));
      return `<div class="jq-aiq"><p class="jq-ailbl">${AI_ICO}오늘의 질문${re ? `<button type="button" class="jq-repick" data-act="jq-repick" data-tab="${tab}">다시 고르기</button>` : ''}</p>${shown.map(x => jCard(x.k, esc(x.q), j[x.k], 'journal', j.via, { ph: '생각나는 만큼만 적어도 돼요', qEdit: true, date })).join('')}</div><p class="jq-ailbl jq-daily">매일 질문</p>`;
    }
    return `<div class="jq-aiq"><p class="jq-ailbl">${AI_ICO}오늘의 질문 <span>하나를 골라 주세요</span>${A.aiQBtn ? A.aiQBtn(date, tab) : ''}</p>
      <div class="jq-picks" role="group" aria-label="오늘의 질문 후보">${list.map(x => `<button type="button" class="jq-pick" data-act="jq-pick" data-tab="${tab}" data-k="${esc(x.k)}"><i aria-hidden="true"></i><span>${esc(x.q)}</span></button>`).join('')}</div></div><p class="jq-ailbl jq-daily">매일 질문</p>`;
  }
  // 고른 질문 고치기 (v75): 카드를 펼치면 질문 글자가 그 자리에서 바로 고칠 수 있는 칸이 돼요 (기도 제목처럼 · 적는 대로 저장)
  // day.aiQs[k].q 를 바꾸고 처음 문구는 q0 에 남겨요 → 회고 저장 · AI 인사이트 · 고른 기록 모두 고친 문구로. 다 지우면 처음 문구로 돌아가요
  const jQinGrow = t => { if (!t || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  binds.aiq = el => {
    const v = el.value.replace(/\s*\n+\s*/g, ' '); if (v !== el.value) el.value = v;
    jQinGrow(el);
    const date = el.closest('[data-journal]').dataset.journal, k = el.dataset.k;
    quiet(s => { const d = s.days[date], x = d && Array.isArray(d.aiQs) && d.aiQs.find(y => y.k === k); if (!x) return; if (x.q0 == null) x.q0 = x.q; x.q = v.trim() || x.q0; });
    const sp = el.parentNode.querySelector('.jq-q span'); if (sp) sp.textContent = v.trim() || el.defaultValue;
  };
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.jq-qin')) { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('focusout', e => {
    const t = e.target; if (!t.matches || !t.matches('.jq-qin')) return;
    const date = t.closest('[data-journal]').dataset.journal, d = st().days[date], x = d && (d.aiQs || []).find(y => y.k === t.dataset.k);
    if (x && t.value.trim() !== x.q) { t.value = x.q; jQinGrow(t); const sp = t.parentNode.querySelector('.jq-q span'); if (sp) sp.textContent = x.q; }
    const c = t.closest('.jq'); if (c && x) { $('.jq-pen', c) && $('.jq-pen', c).setAttribute('aria-label', '글로 쓰기 · ' + x.q); $('.jq-ta', c) && $('.jq-ta', c).setAttribute('aria-label', x.q); }
  });
  function jPick(el, k) {
    jRecStop(); jFlush();
    const date = el.closest('[data-journal]').dataset.journal, tab = el.dataset.tab;
    commit(() => { const d = D.getDay(date); d.aiPick = Object.assign({}, d.aiPick); if (k) d.aiPick[tab] = k; else delete d.aiPick[tab]; });
  }
  // 오늘의 기록 (v59): 정해진 항목 없이, 생각날 때마다 바로 한 건씩 쌓는 기록. 탭마다 · 하루에 여러 건 · 적은 시각을 작은 회색 글씨로
  // 저장 = day.journal['log-<탭>'] = [{ id, t, at, via }] (예전 한 칸 'free-<탭>'은 data.js 가 첫 기록으로 옮김)
  // 탭 숫자 · 'n개 중 n개 적음'에는 세지 않아요 (안 적어도 빠진 것이 아니게). AI 인사이트는 정성 기록으로 읽어요
  // 쓰는 칸은 회고 카드와 같은 받아쓰기(소리 막대)를 써요. 칸 이름 'logd-<탭>' · 적는 중인 글은 이 기기 메모리에만, 등록하면 기록으로
  const JL_PH = { faith: '떠오르는 생각, 느낀 것을 바로 적어요', insight: '떠오르는 생각, 깨달은 것을 바로 적어요', spouse: '떠오르는 생각, 느낀 것을 바로 적어요' };
  const JL_UP = '<svg class="jl-up" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 12.5V2M2.5 6.5 7 2l4.5 4.5"/></svg>';
  const jlDraft = {}, jlVia = {};   // '날짜:탭' → 적는 중인 글 · 쓴 방법(t 글 · v 말)
  const jlOf = (j, tab) => (Array.isArray(j['log-' + tab]) ? j['log-' + tab] : []).filter(x => x && jHas(x.t));
  const jlAt = ts => { if (!ts) return ''; const d = new Date(ts); if (isNaN(d)) return ''; const h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}:${D.pad(d.getMinutes())}`; };
  // 제목 · 내용 (v65): 첫 줄은 제목(굵게), 줄을 바꿔 적은 나머지는 내용(가볍게). 한 줄만 적으면 제목만. 저장 모양은 그대로(t 글 하나)
  const jlSplit = t => { const s = String(t).trim(), i = s.indexOf('\n'); return i < 0 ? [s, ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
  // v72 시안: 카드 없이 글처럼 · 큰 제목 → '탭 · 12월7일 오후 8:01' → 내용 전부. 기록을 누르면 수정 시트(지우기도 거기서)
  const jlDay = k => { const d = D.parseD(k); return `${d.getMonth() + 1}월${d.getDate()}일`; };
  const jlMeta = (x, tab, date) => `${JTABS.find(y => y.id === tab).label} · ${jlDay(date)}${x.at ? ' ' + jlAt(x.at) : ''}`;
  // 별 (v82 · v300): 오른쪽 위 노란 별 = 맨 위 고정(x.pin = 순서 값 · 큰 것이 위, 새로 켠 별이 맨 위). 모아보기 '고정' 묶음에서 순서를 바꿀 수 있어요
  //   v298엔 별(x.star)과 핀(x.pin)이 따로였어요 → 그때 켠 별(x.star)도 고정으로 쳐요
  const JL_STAR_D = 'M8.47 .63c.34-.83 1.52-.83 1.86 0l1.83 4.51c.14.36.47.6.86.62l4.86.35c.9.06 1.26 1.18.57 1.76l-3.73 3.13c-.29.25-.42.64-.33 1.01l1.18 4.73c.22.87-.74 1.57-1.5 1.09l-4.13-2.58a1 1 0 0 0-1.06 0l-4.13 2.58c-.76.48-1.72-.22-1.5-1.09l1.18-4.73c.09-.37-.04-.76-.33-1.01L.36 7.87c-.69-.58-.33-1.7.57-1.76l4.86-.35c.39-.02.72-.26.86-.62z';
  let jlStarN = 0;   // 사용자가 준 별(Star 5 회색 · Star 6 노랑 그라데이션) · 그라데이션 id 는 별마다 따로(같은 id 가 숨은 탭에 있으면 안 보일 수 있어서)
  const JL_STAR = () => { const g = 'jlsg' + (++jlStarN); return `<svg viewBox="0 0 19 18" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="-.09" x2="0" y2="1.18"><stop offset="0" stop-color="#FFEFB6"/><stop offset="1" stop-color="#FFD000"/></linearGradient></defs><path style="--g:url(#${g})" d="${JL_STAR_D}"/></svg>`; };
  const jlPk = x => x.pin || x.star || 0, jlStarOn = x => !!jlPk(x);
  // 순서 (v82): 별 고정(순서 값이 큰 것이 위) → 나머지는 최신 글이 위
  const jlSorted = list => list.filter(jlStarOn).sort((a, b) => jlPk(b) - jlPk(a)).concat(list.map((x, i) => [x, i]).filter(([x]) => !jlStarOn(x)).sort((a, b) => ((b[0].at || 0) - (a[0].at || 0)) || (b[1] - a[1])).map(([x]) => x));
  function jlPin(el) {   // 하루 화면이든 모아보기든 data-d 로 그날을 찾아요
    jRecStop(); jFlush();
    const box = el.closest('[data-journal]'), date = el.dataset.d || (box && box.dataset.journal), tab = el.dataset.tab, id = el.dataset.id;
    const j = (st().days[date] || {}).journal || {}, x = jlOf(j, tab).find(y => y.id === id); if (!x) return;
    const on = !jlStarOn(x);
    commit(() => { delete x.star; if (on) x.pin = Date.now(); else delete x.pin; j.savedAt = Date.now(); });
    if (!on || !box) return;
    // 위로 올라간 기록이 화면 위로 가려지면 보이게
    const it = $(`#jp-${tab} .jl-star[data-id="${CSS.escape(id)}"]`); if (it) { const li = it.closest('.jl-it'), top = li.getBoundingClientRect().top; if (top < 140) window.scrollBy({ top: top - 200, behavior: 'smooth' }); }
  }
  const jlMarks = (x, tab, d) => { const so = jlStarOn(x), dd = d ? ` data-d="${d}"` : '';
    return `<button type="button" class="jl-star" data-act="jl-pin" data-tab="${tab}" data-id="${esc(x.id)}"${dd} aria-pressed="${so}" aria-label="${so ? '맨 위 고정 풀기' : '맨 위에 고정'}">${JL_STAR()}</button>`; };
  // v272: 별 옆 연필(고치기 시트) · 글 아래 줄 'AI 인사이트 …… 지우기' (옮기기는 v274부터 고치기 시트 머리의 탭 단추) (질문 답 카드의 '지우기 · 접기'와 같은 모양)
  const JL_PEN = '<svg viewBox="292.5 17.5 10 10" aria-hidden="true"><path d="M296.122 25.9985H302V27H293V24.8739L297.95 19.9167L300.071 22.0428L296.122 25.9985ZM298.657 19.2087L299.717 18.1466C299.811 18.0527 299.938 18 300.071 18C300.204 18 300.331 18.0527 300.425 18.1466L301.839 19.5627C301.933 19.6566 301.985 19.7839 301.985 19.9167C301.985 20.0495 301.933 20.1768 301.839 20.2707L300.778 21.3332L298.657 19.2087Z"/></svg>';   // v300: 사용자가 준 시안(main.svg)의 연필 · 기도 카드와 같은 것
  const jlItem = (x, tab, date) => { const [h, b] = jlSplit(x.t); return `<li class="jl-it${jlStarOn(x) ? ' pin' : ''}">${jlMarks(x, tab)}<button type="button" class="jl-tx" data-act="jl-item" data-tab="${tab}" data-id="${esc(x.id)}" aria-label="기록 수정"><span class="jl-t">${esc(jlMdT(h))}</span><time class="jl-at">${esc(jlMeta(x, tab, date))}${String(x.via || '').includes('v') ? ' · 말로' : ''}</time>${b ? `<span class="jl-b rt-v">${jlMd(jlRich(x, b) || rtFromPlain(b))}</span>` : ''}</button><button type="button" class="jl-ed" data-act="jl-item" data-tab="${tab}" data-id="${esc(x.id)}" aria-label="기록 고치기">${JL_PEN}</button>
    <div class="jq-ft jl-ft">${window.A && A.aiEntry ? A.aiEntry(date, 'L:' + x.id) : ''}<button type="button" class="jq-fold jq-del" data-act="jl-del" data-tab="${tab}" data-id="${esc(x.id)}" aria-label="기록 지우기">${J_DEL}지우기</button></div></li>`; };
  function jLogBlock(t, j, date) {
    const list = jlOf(j, t.id), k = 'logd-' + t.id, v = jlDraft[date + ':' + t.id] || '', rec = VO.on && VO.qa === 'journal' && VO.k === k;
    return `<p class="jq-ailbl jq-daily jq-freelbl">오늘의 기록 <span class="jl-n">${list.length || ''}</span></p>
      <section class="jl${list.length ? ' has-list' : ''}" data-tab="${t.id}" aria-label="오늘의 기록 · ${t.label}">
        <div class="jq jl-new${jHas(v) ? ' has' : ''}${rec ? ' open rec' : ''}" data-k="${k}" data-st="${jStKey(rec)}">
          <button type="button" class="jq-q" hidden aria-expanded="${rec}"><span>오늘의 기록</span></button>
          <p class="jq-st" aria-live="polite"><span>${esc(jStMsg(rec))}</span><button type="button" class="jq-retry" data-act="jq-retry" data-k="${k}">다시 시도</button></p>
          <div class="jl-row"><textarea class="jq-ta jl-ta" id="jq-${k}" data-bind="jlog" data-k="${k}" data-tab="${t.id}" rows="1" data-ph="${JL_PH[t.id]}" placeholder="${rec ? '말하면 여기에 바로 적혀요' : JL_PH[t.id]}" aria-label="오늘의 기록 쓰기 · ${t.label}"${rec ? ' readonly' : ''}>${esc(v)}</textarea>
            <button type="button" class="jq-b jq-mic" data-act="jq-rec" data-k="${k}" aria-pressed="${rec}" aria-label="말로 쓰기 · 오늘의 기록">${J_WAVE}</button>
            <button type="button" class="jq-b jl-send" data-act="jl-add" data-k="${k}" aria-label="기록 등록">${JL_UP}</button></div>
        </div>
        <ol class="jl-list">${jlSorted(list).map(x => jlItem(x, t.id, date)).join('')}</ol></section>`;
  }
  // 지난 회고 (v132): 실제로 적은 날만 · 한 줄 미리보기(질문 답 → AI 질문 답 → 오늘의 기록 순) · 적은 개수 · 꺾쇠. 회색 상자 대신 선 하나로 나눈 목록
  function jPast(k) {
    const j = (st().days[k] && st().days[k].journal) || {};
    const qs = jDayQs(j).concat(A.aiQs ? A.aiQs(k) : []).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i);
    // 미리보기로 보인 글이 어디 있는지(탭 · 질문 칸 또는 기록 id)도 함께 → 누르면 그 자리로 가서 잠깐 표시 (v133)
    const all = qs.filter(x => jHas(j[x.k])).map(x => ({ t: j[x.k], tab: jTabOk(x.tab), k: x.k }))
      .concat(JTABS.flatMap(t => jlSorted(jlOf(j, t.id)).map(x => ({ t: x.t, tab: t.id, id: x.id }))));
    const f = all[0] || {};
    return { t: String(f.t || '').replace(/\s+/g, ' ').trim(), n: all.length, tab: f.tab || '', k: f.k || '', id: f.id || '' };
  }
  const J_CHEV = '<svg class="jpast-c" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 2 6.5 5l-3 3"/></svg>';
  function jPastBlock(date) {
    const rows = Object.keys(st().days).filter(k => k !== date && st().days[k].journal).sort().reverse()
      .map(k => [k, jPast(k)]).filter(([, p]) => p.n).slice(0, 6);
    if (!rows.length) return '';
    return `<section class="kcard jpast"><span class="lbl">지난 회고</span><ol class="jpast-list">${rows.map(([k, p]) => `<li><button type="button" class="jpast-it" data-act="j-go" data-d="${k}" data-tab="${p.tab}" data-k="${esc(p.k)}" data-id="${esc(p.id)}" aria-label="${dateLabel(k)} 회고 보기 · ${p.n}개 적음"><span class="jpast-d num">${shortDate(k)}<small>${D.WEEKDAYS[D.parseD(k).getDay()]}</small></span><span class="jpast-t">${esc(p.t)}</span>${p.n > 1 ? `<span class="jpast-n num">+${p.n - 1}</span>` : ''}${J_CHEV}</button></li>`).join('')}</ol></section>`;
  }
  /* 모아보기 (v246): 인사이트 탭 맨 위 '하루 | 모아보기'. 날짜에 상관없이 갈래마다 쭉 모아 보는 읽기 화면
     · 메모 = 오늘 화면 '빠른 메모 · 아이디어'(day.notes) + 성장 › 통찰(growth.insights, 메모에서 온 같은 글은 한 번만)
     · 신앙 · 배우자 · 인사이트 = 그 갈래의 매일 질문 답 · 오늘의 질문(AI) 답 · 오늘의 기록
     기록은 옮기거나 바꾸지 않고 그대로 읽어서 보여 주기만 해요. 회고 글을 누르면 그날 '하루' 화면의 그 자리로, 메모를 누르면 그날 오늘 화면으로 */
  const JA_ARR = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5"/></svg>';
  const JA_TABS = [{ id: 'memo', label: '메모' }].concat(JTABS);
  const JA_F = { memo: [['all', '전체'], ['memo', '메모'], ['idea', '아이디어'], ['insight', '인사이트']], qa: [['all', '전체'], ['q', '질문 답'], ['log', '오늘의 기록']] };
  const JA_PAGE = 20;   // 한 번에 보여 줄 날 수 · '더 보기'로 20일씩
  const jaTab = () => JA_TABS.some(t => t.id === ui.jaTab) ? ui.jaTab : 'memo';
  const jaWd = k => D.WEEKDAYS[D.parseD(k).getDay()];
  function jaItems(tab) {   // [{ date, items: [...] }] 최신 날이 위
    const s = st(), out = {};
    const add = (k, x) => (out[k] = out[k] || []).push(x);
    if (tab === 'memo') {
      Object.keys(s.days).forEach(k => (s.days[k].notes || []).forEach(n => { if (jHas(n.text)) add(k, { f: n.type === 'idea' || n.type === 'insight' ? n.type : 'memo', at: n.at || '', t: n.text, id: n.id }); }));
      (s.growth.insights || []).forEach(x => { if (!x || !x.date || !jHas(x.text)) return; if ((out[x.date] || []).some(y => y.f === 'insight' && y.t.trim() === x.text.trim())) return; add(x.date, { f: 'insight', at: '', t: x.text, g: true }); });
      Object.values(out).forEach(a => a.sort((a, b) => String(b.at).localeCompare(String(a.at))));
    } else {
      Object.keys(s.days).forEach(k => {
        const d = s.days[k], j = d.journal; if (!j) return;
        const qs = jDayQs(j).concat(A.aiQs ? A.aiQs(k) : []).filter((x, i, a) => jTabOk(x.tab) === tab && a.findIndex(y => y.k === x.k) === i);
        const logs = jlSorted(jlOf(j, tab)).map(x => ({ f: 'log', x, t: x.t }));
        const ans = qs.filter(x => typeof j[x.k] === 'string' && jHas(j[x.k])).map(x => ({ f: 'q', k: x.k, q: x.q, t: j[x.k] }));
        logs.concat(ans).forEach(x => add(k, x));
      });
    }
    return Object.keys(out).sort().reverse().map(k => ({ date: k, items: out[k] }));
  }
  const JA_BADGE = { memo: '', idea: '<span class="badge info">아이디어</span>', insight: '<span class="badge" data-pt="3">인사이트</span>' };
  // 글이 6줄을 넘어 '…'으로 잘리면 그 아래 줄에 '더보기 +' (v250 · 잘렸는지는 그린 뒤 재서 .clamped). 누르면 그날 그 자리로
  // v299: '더보기 +'는 글 단추 밖의 따로 단추 → 누르면 그 자리에서 펼쳐 끝까지 읽고 '접기 −'로 다시 접어요 (하루 화면으로 넘어가지 않게).
  //       글 자체를 누르면 지금처럼 그날 하루 화면의 그 자리로. 펼친 글은 ui.jaOpen 에 기억해 다시 그려도 펼친 채로
  const jaKey = (d, x) => d + '|' + (x || '');
  const JA_MORE = key => `<button type="button" class="ja-more-l" data-act="ja-open" data-key="${esc(key)}" aria-expanded="${!!(ui.jaOpen && ui.jaOpen[key])}"><span class="ja-mo">더보기<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.5v7M1.5 5h7"/></svg></span><span class="ja-mc">접기<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 5h7"/></svg></span></button>`;
  const jaOpenCls = key => ui.jaOpen && ui.jaOpen[key] ? ' open' : '';
  function jaClampPaint() { $$('.ja-it').forEach(li => { if (li.classList.contains('open')) return; const t = $('.ja-t', li); li.classList.toggle('clamped', !!t && t.scrollHeight > t.clientHeight + 1); }); }
  window.addEventListener('resize', () => { if (ui.view === 'journal') jaClampPaint(); });
  /* 돌아가기 (v250): 모아보기에서 글을 눌러 그날 화면으로 가면, 위 줄 로고 자리에 '← 모아보기'. 누르면 같은 갈래 · 같은 칩 · 눌렀던 글이 화면의 같은 높이에 오게 돌아와요.
     다른 탭으로 가거나 '하루 | 모아보기'를 직접 바꾸면 사라져요 */
  const JA_BACK_ICO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>';
  function jaRemember(el, to) {
    const b = el.closest('.ja-b'); if (!b) return;
    ui.jaBack = { to, tab: jaTab(), f: ui.jaF || 'all', n: ui.jaN || 0, home: ui.homeDate || null, y: window.scrollY, top: b.getBoundingClientRect().top, d: b.dataset.d, k: b.dataset.k || '', id: b.dataset.id || '' };
  }
  function jaBackPaint() {
    const b = ui.jaBack, on = !!b && ui.view === b.to && !(b.to === 'journal' && jaMode() === 'all');
    document.body.classList.toggle('ja-backing', on);
    const bar = $('.topbar'), btn = $('#ja-back');
    if (on && !btn && bar) bar.insertAdjacentHTML('afterbegin', `<button type="button" id="ja-back" class="ja-back" data-act="ja-back" aria-label="모아보기로 돌아가기">${JA_BACK_ICO}<span>모아보기</span></button>`);
    if (!on && btn) btn.remove();
  }
  function jaRestore() {
    const r = ui.jaScroll; if (!r || ui.view !== 'journal' || jaMode() !== 'all') return;
    ui.jaScroll = null;
    const sel = `.ja-b[data-d="${r.d}"]` + (r.k ? `[data-k="${CSS.escape(r.k)}"]` : r.id ? `[data-id="${CSS.escape(r.id)}"]` : '');
    requestAnimationFrame(() => {
      const el = $(sel);
      if (el) { window.scrollBy(0, el.getBoundingClientRect().top - r.top); const li = el.closest('.ja-it'); li.classList.remove('jhl'); void li.offsetWidth; li.classList.add('jhl'); }
      else window.scrollTo(0, r.y);
    });
  }
  function jaAfter() { jaBackPaint(); if (ui.view === 'journal' && jaMode() === 'all') { jaClampPaint(); jaRestore(); } }   // render.after 끝에서 (아래 placeBookPanel 옆)
  function jaItem(x, date, tab) {
    if (tab === 'memo') { const key = jaKey(date, x.id || x.t.slice(0, 40)); return `<li class="ja-it${jaOpenCls(key)}"><button type="button" class="ja-b" data-act="ja-memo" data-d="${date}" data-id="${esc(x.id || '')}" aria-label="${dateLabel(date)} 오늘 화면에서 보기"><span class="ja-m">${JA_BADGE[x.f]}${x.at ? `<time class="num">${esc(x.at)}</time>` : ''}${x.g ? '<span>성장 › 통찰</span>' : ''}</span><span class="ja-t">${esc(x.t)}</span></button>${JA_MORE(key)}</li>`; }
    if (x.f === 'log') { const [h, b] = jlSplit(x.t), key = jaKey(date, x.x.id); return `<li class="ja-it ja-log${jlStarOn(x.x) ? ' pin' : ''}${b ? jaOpenCls(key) : ''}"><button type="button" class="ja-b" data-act="j-go" data-d="${date}" data-tab="${tab}" data-id="${esc(x.x.id)}" aria-label="${dateLabel(date)} 회고에서 보기"><span class="ja-m"><span>오늘의 기록</span>${x.x.at ? `<time class="num">${esc(jlAt(x.x.at))}</time>` : ''}${x.pinTop ? `<span class="ja-pd num">${esc(dateLabel(date, { noWd: true }))}</span>` : ''}</span><span class="ja-h">${esc(jlMdT(h))}</span>${b ? `<span class="ja-t rt-v">${jlMd(jlRich(x.x, b) || rtFromPlain(b))}</span>` : ''}</button>${b ? JA_MORE(key) : ''}${jlMarks(x.x, tab, date)}</li>`; }
    const key = jaKey(date, x.k);
    return `<li class="ja-it${jaOpenCls(key)}"><button type="button" class="ja-b" data-act="j-go" data-d="${date}" data-tab="${tab}" data-k="${esc(x.k)}" aria-label="${dateLabel(date)} 회고에서 보기"><span class="ja-q">${esc(x.q)}</span><span class="ja-t">${JL_MDQ.test(esc(x.t)) ? jlMd(rtFromPlain(x.t.trim())) : esc(x.t.trim())}</span></button>${JA_MORE(key)}</li>`;
  }
  function jaView() {
    const tab = jaTab(), fl = JA_F[tab === 'memo' ? 'memo' : 'qa'], f = fl.some(x => x[0] === ui.jaF) ? ui.jaF : 'all';
    const all = jaItems(tab), cnt = id => all.reduce((n, g) => n + g.items.filter(x => id === 'all' || x.f === id).length, 0);
    const ok = x => f === 'all' || x.f === f;
    // 고정 (v298 · v300): 별 켠 오늘의 기록은 날짜 묶음에서 빼서 맨 위 '고정' 묶음으로. '순서 바꾸기'를 누르면 제목만 남기고 ↑ ↓ 로 옮겨요
    const pins = all.flatMap(g => g.items.filter(x => ok(x) && x.f === 'log' && jlStarOn(x.x)).map(x => ({ date: g.date, x }))).sort((a, b) => jlPk(b.x.x) - jlPk(a.x.x));
    const groups = all.map(g => ({ date: g.date, items: g.items.filter(x => ok(x) && !(x.f === 'log' && jlStarOn(x.x))) })).filter(g => g.items.length);
    const ord = !!ui.jaOrd && pins.length > 1;
    const ordIt = (p, i) => `<li class="ja-it ja-ord-it"><span class="ja-ord-t"><b>${esc(jlMdT(jlSplit(p.x.t)[0]))}</b><small class="num">${esc(dateLabel(p.date, { noWd: true }))}</small></span><span class="ja-ord-b"><button type="button" data-act="ja-ord-mv" data-i="${i}" data-v="-1" aria-label="위로"${i ? '' : ' disabled'}>${JA_ARR}</button><button type="button" class="dn" data-act="ja-ord-mv" data-i="${i}" data-v="1" aria-label="아래로"${i < pins.length - 1 ? '' : ' disabled'}>${JA_ARR}</button></span></li>`;
    jaView.pins = pins;
    const pinBox = pins.length ? `<section class="ja-day ja-pins${ord ? ' ordering' : ''}" aria-label="고정한 기록"><h3 class="ja-d"><b>고정</b>${pins.length > 1 ? `<button type="button" class="ja-ord" data-act="ja-ord" aria-pressed="${ord}">${ord ? '완료' : '순서 바꾸기'}</button>` : ''}<span class="num">${pins.length}</span></h3><ol class="ja-list">${pins.map((p, i) => ord ? ordIt(p, i) : jaItem(Object.assign({}, p.x, { pinTop: true }), p.date, tab)).join('')}</ol></section>` : '';
    const n = ui.jaN || JA_PAGE, shown = groups.slice(0, n);
    const tabN = t => t.id === tab ? cnt('all') : jaItems(t.id).reduce((a, g) => a + g.items.length, 0);
    const empty = tab === 'memo' ? emptyBox('모아 볼 메모가 아직 없어요', '오늘 화면 빠른 메모 · 아이디어에 적은 글이 날짜 상관없이 여기 쭉 모여요.') : emptyBox(`${JTABS.find(t => t.id === tab).label} 기록이 아직 없어요`, '하루 화면에서 답하거나 오늘의 기록을 남기면 여기 쭉 모여요.');
    return `<div class="subtabs jtabs ja-tabs"><div class="tabs" role="tablist" aria-label="모아보기 갈래">${JA_TABS.map(t => `<button class="tab" role="tab" aria-selected="${t.id === tab}" data-act="ja-tab" data-v="${t.id}">${t.label}<b class="num">${tabN(t)}</b></button>`).join('')}</div></div>
      <div class="ja">
        <div class="chips ja-f" role="group" aria-label="종류">${fl.map(([id, l]) => `<button class="chip" data-act="ja-f" data-v="${id}" aria-pressed="${id === f}">${l}<span class="num">${cnt(id)}</span></button>`).join('')}</div>
        ${shown.length || pinBox ? `<div class="ja-days">${pinBox}${shown.map(g => `<section class="ja-day" aria-label="${dateLabel(g.date)}"><h3 class="ja-d"><b class="num">${dateLabel(g.date, { noWd: true })}</b><small>${jaWd(g.date)}</small><span class="num">${g.items.length}</span></h3><ol class="ja-list">${g.items.map(x => jaItem(x, g.date, tab)).join('')}</ol></section>`).join('')}</div>
          ${groups.length > n ? `<button type="button" class="btn btn--line ja-more" data-act="ja-more">이전 기록 더 보기 <span class="num">${groups.length - n}일</span></button>` : ''}` : (f === 'all' ? empty : `<p class="muted ja-none">이 종류의 기록은 아직 없어요.</p>`)}
      </div>`;
  }
  const jaSeg = v => `<div class="seg ja-seg" role="group" aria-label="보는 방식"><button type="button" data-act="ja-view" data-v="day" aria-pressed="${v === 'day'}">하루</button><button type="button" data-act="ja-view" data-v="all" aria-pressed="${v === 'all'}">모아보기</button></div>`;
  const jaMode = () => { if (ui.jView == null) { try { ui.jView = localStorage.getItem('dbd-jview') === 'all' ? 'all' : 'day'; } catch (e) { ui.jView = 'day'; } } return ui.jView; };
  Object.assign(acts, {
    'ja-view': el => { const v = el.dataset.v === 'all' ? 'all' : 'day'; if (v === jaMode()) return; jRecStop(); jFlush(); ui.jView = v; ui.jaBack = null; try { localStorage.setItem('dbd-jview', v); } catch (e) { } render.keepScroll = false; render(); },
    'ja-tab': el => { ui.jaTab = el.dataset.v; ui.jaF = 'all'; ui.jaN = 0; render(); },
    'ja-f': el => { ui.jaF = el.dataset.v; ui.jaN = 0; render(); },
    'ja-ord': () => { ui.jaOrd = !ui.jaOrd; render(); },
    'ja-ord-mv': el => {   // 이웃과 자리 바꾸고, 고정 묶음 전체에 순서 값을 다시 매겨요(위가 큰 값 · 새로 켠 별은 여전히 맨 위)
      const L = (jaView.pins || []).slice(), i = +el.dataset.i, k = i + (+el.dataset.v); if (!L[i] || !L[k]) return;
      [L[i], L[k]] = [L[k], L[i]];
      const now = Date.now(), tab = jaTab();
      commit(() => L.forEach((p, n) => { const x = p.x.x; delete x.star; x.pin = now - n; const j = (st().days[p.date] || {}).journal; if (j) j.savedAt = now; }));
      requestAnimationFrame(() => { const b = $(`.ja-pins [data-act="ja-ord-mv"][data-i="${k}"][data-v="${el.dataset.v}"]`) || $(`.ja-pins [data-act="ja-ord-mv"][data-i="${k}"]:not([disabled])`); if (b) b.focus({ preventScroll: true }); });
    },
    'ja-more': () => { ui.jaN = (ui.jaN || JA_PAGE) + JA_PAGE; render(); },
    // 더보기 + / 접기 − (v299): 다시 그리지 않고 그 자리에서. 접을 때 글 머리가 화면 위로 지나가 있으면 글 머리로 돌아와 읽던 흐름이 이어지게
    'ja-open': el => {
      const li = el.closest('.ja-it'), key = el.dataset.key, on = !li.classList.contains('open');
      ui.jaOpen = ui.jaOpen || {}; if (on) ui.jaOpen[key] = 1; else delete ui.jaOpen[key];
      li.classList.toggle('open', on); el.setAttribute('aria-expanded', on);
      if (on) { li.classList.remove('clamped'); return; }
      jaClampPaint();
      const top = li.getBoundingClientRect().top, lim = jStickyBottom();
      if (top < lim) window.scrollBy(0, top - lim - 8);
    },
    'ja-back': () => {
      const b = ui.jaBack; if (!b) return;
      jRecStop(); jFlush();
      Object.assign(ui, { jaBack: null, jView: 'all', jaTab: b.tab, jaF: b.f, jaN: b.n, jaScroll: b });
      if (b.to === 'today') { ui.homeDate = b.home; go('journal'); } else { render.keepScroll = false; render(); }
    },
    'ja-memo': el => { jaRemember(el, 'today'); ui.homeDate = el.dataset.d === D.today() ? null : el.dataset.d; go('today'); }
  });
  views.journal = function () {
    if (jaMode() === 'all') return `<div class="page"><div class="phead"><div><h1>Insight</h1><p>모아보기 · 날짜 상관없이 쭉</p></div>${jaSeg('all')}</div>${jaView()}</div>`;
    const date = ui.journalDate, day = D.getDay(date, date <= T()) || D.emptyDay(date), j = day.journal || {};
    const stt = D.dayStats(day);
    const cond = ['', '많이 지침', '조금 피곤', '보통', '좋음', '아주 좋음'];
    const jt = jTabOk(ui.journalTab), qs = jDayQs(j), aq = A.aiQs ? A.aiQs(date) : [];
    // 탭을 눌러도 다시 그리지 않고 보이는 칸만 바꿉니다 → 적던 글 · 펼친 칸이 그대로 (탭 숫자 = 그 탭 질문 중 적은 수 / 그 탭 질문 수)
    return `<div class="page"><div class="phead"><div><h1>Insight</h1><p>일간 회고 · ${dateLabel(date, { year: true })}</p></div>${jaSeg('day')}</div>
      ${dateBar('journal')}
      <div class="subtabs jtabs"><div class="tabs" role="tablist" aria-label="회고 나눔">${JTABS.map(t => `<button class="tab" role="tab" id="jt-${t.id}" aria-selected="${t.id === jt}" aria-controls="jp-${t.id}" data-act="j-tab" data-v="${t.id}">${t.label}<b class="num${jTabOver(t, j, date) ? ' over' : ''}" data-jt-n="${t.id}">${jTabCount(t, j, date)}</b></button>`).join('')}</div>
        <button type="button" class="jt-edit" data-act="jq-edit" aria-label="질문 편집 · 추가 · 옮기기">${QE_ICON.list}</button></div>
      <div class="cols">
        <form class="jqs" data-journal="${date}" data-qa="journal" onsubmit="return false">
          ${JTABS.map(t => `<div class="jqs jpane" id="jp-${t.id}" role="tabpanel" aria-labelledby="jt-${t.id}" data-pane="${t.id}"${t.id === jt ? '' : ' hidden'}>
            ${jAiBlock(aq.filter(x => x.tab === t.id), j, date, t.id)}${qs.filter(x => x.tab === t.id).map(x => jCard(x.k, esc(x.q), j[x.k], 'journal', j.via, { tag: x.gone ? '뺀 질문' : '', opt: x.opt, date })).join('') || `<p class="muted jq-none">아직 질문이 없어요. <button type="button" class="link" data-act="jq-edit" data-tab="${t.id}">질문 추가</button></p>`}${jLogBlock(t, j, date)}${A.aiTabBtn ? A.aiTabBtn(date, t.id) : ''}</div>`).join('')}
          <p class="muted jq-saved" id="j-saved">${jJournalSaved(j)}</p>
        </form>
        <aside class="aside stack">
          <div class="kcard stack-sm"><span class="lbl">이날의 기록</span>
            <div class="kpis"><div class="kpi"><span>실행률</span><b class="num">${stt.rate == null ? '–' : stt.rate}<small>%</small></b></div><div class="kpi"><span>집중</span><b class="num">${stt.focus}<small>분</small></b></div></div>
            <p class="muted">마음 <b style="color:var(--color-text-2)">${esc(day.mood || '기록 없음')}</b> · 컨디션 <b style="color:var(--color-text-2)">${day.condition ? cond[day.condition] : '기록 없음'}</b></p>
            ${day.goals.some(g => g.text) ? `<div class="stack-sm">${day.goals.filter(g => g.text).map(g => `<span style="font-size:14px;color:${g.done ? 'var(--color-text-2)' : 'var(--color-text-5)'}">${g.done ? '✓' : '○'} ${esc(g.text)}</span>`).join('')}</div>` : ''}
            ${day.notes.length ? `<details class="more"><summary>메모 ${day.notes.length}개</summary>${day.notes.map(n => `<p class="muted">${esc(n.at)} ${esc(n.text)}</p>`).join('')}</details>` : ''}
          </div>
          ${jPastBlock(date)}
        </aside></div></div>`;
  };
  let jTimer = null, jDirty = false, jSavedAt = '', jKbVoice = null;   // jKbVoice: 막대로 열어 키보드 🎤로 받아쓰는 칸 ('묶음:칸')
  let jQa = 'journal';   // 지금 다루는 카드 묶음: 회고 'journal' · 오늘의 묵상 'devo' (같은 카드 · 받아쓰기 코드를 함께 씀)
  const jSc = (qa = jQa) => `[data-qa="${qa}"]`;
  const jAt = el => { const f = el.closest('[data-qa]'); if (f) jQa = f.dataset.qa; return el.dataset.k; };
  const jDayJ = f => { const d = st().days[f.dataset.journal]; return (d && d.journal) || {}; };
  const QA_SAVED = { journal: f => jJournalSaved(jDayJ(f)), devo: () => devoSaved() };
  function jJournalSaved(j) { const [n, all] = jCountOf(jQs(), j); return `오늘 회고 ${all}개 중 <b class="num">${n}</b>개 적음 · ${j.savedAt ? '자동 저장됨' + (jSavedAt ? ' ' + jSavedAt : '') : '적는 대로 자동 저장돼요'}`; }
  const jPaintSaved = () => {
    const f = $(jSc()), s = f && $('.jq-saved', f); if (s) s.innerHTML = QA_SAVED[jQa](f);
    if (f && jQa === 'journal') { const j = jDayJ(f), dt = f.dataset.journal; JTABS.forEach(t => { const b = $(`[data-jt-n="${t.id}"]`); if (b) { b.textContent = jTabCount(t, j, dt); b.classList.toggle('over', jTabOver(t, j, dt)); } }); }
    if (f && jQa === 'journal') $$('.jq-aiq', f).forEach(g => { const n = $('.jq-ailbl span', g); if (n) n.textContent = $$('.jq.has', g).length + '/' + $$('.jq', g).length; });
  };
  // 회고 탭 바꾸기: 다시 그리지 않고 보이는 칸만 바꿈. 받아쓰던 칸이 가려지면 받아쓰기만 멈춥니다(적힌 글은 그대로 저장)
  function jTabGo(id) {
    if (!JTABS.some(t => t.id === id)) return;
    ui.journalTab = id;
    if (VO.on && VO.qa === 'journal' && jTabOf(VO.k) !== id) jRecStop();
    jFlush();
    $$('[data-act="j-tab"]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === id));
    $$('[data-journal] .jpane').forEach(p => { p.hidden = p.dataset.pane !== id; });
    $$(`[data-journal] .jpane[data-pane="${id}"] .jq.open .jq-ta`).forEach(jGrow);
  }
  A.jFlush = () => jFlush();
  function jFlush() {   // 기다리는 저장을 바로 (카드 접기 · 받아쓰기 끝 · 앱 닫기)
    clearTimeout(jTimer); jTimer = null;
    if (!jDirty) return;
    jDirty = false; S.save(); jSavedAt = D.fromMin(D.nowMin()); jPaintSaved();
  }
  binds.journal = el => {
    jQa = 'journal';
    const date = el.closest('[data-journal]').dataset.journal;
    const day = D.getDay(date);
    const k = el.dataset.k, j = day.journal = Object.assign(day.journal || {}, { [k]: el.value, savedAt: Date.now() });
    jTouched(el, jVia(j, k, el.value));
  };
  // 오늘의 기록 쓰는 칸: 등록 전 글은 메모리에만 (다시 그려도 그대로)
  binds.jlog = el => {
    jQa = 'journal';
    const k = el.dataset.k, dk = el.closest('[data-journal]').dataset.journal + ':' + el.dataset.tab;
    jlDraft[dk] = el.value;
    if (jHas(el.value)) (jlVia[dk] = jlVia[dk] || new Set()).add((VO.on && VO.qa === 'journal' && VO.k === k) || jKbVoice === 'journal:' + k ? 'v' : 't'); else delete jlVia[dk];
    el.closest('.jq').classList.toggle('has', jHas(el.value));
    jGrow(el);
  };
  // 등록: 한 건으로 쌓고 칸을 비움. 다시 그리지 않고 목록에 붙여야 키보드가 그대로 남아 이어 적을 수 있어요
  function jlAdd(el) {
    jQa = 'journal';
    const k = el.dataset.k, t = jTa(k, 'journal'); if (!t) return;
    const wasRec = VO.on && VO.qa === 'journal' && VO.k === k; if (wasRec) jRecStop('등록');
    const txt = t.value.trim(); if (!txt) { if (!wasRec) t.focus({ preventScroll: true }); return; }
    const tab = t.dataset.tab, date = t.closest('[data-journal]').dataset.journal, dk = date + ':' + tab;
    const day = D.getDay(date), j = day.journal = day.journal || {}, lk = 'log-' + tab;
    const x = { id: D.uid('jl'), t: txt, at: Date.now(), via: [...(jlVia[dk] || ['t'])].sort().join('') };
    j[lk] = (Array.isArray(j[lk]) ? j[lk] : []).concat(x); j.savedAt = Date.now();
    delete jlDraft[dk]; delete jlVia[dk]; if (jKbVoice === 'journal:' + k) jKbVoice = null;
    t.value = ''; t.closest('.jq').classList.remove('has'); jGrow(t);
    const sec = t.closest('.jl'), ol = $('.jl-list', sec);
    (r => r ? r.insertAdjacentHTML('beforebegin', jlItem(x, tab, date)) : ol.insertAdjacentHTML('beforeend', jlItem(x, tab, date)))($('.jl-it:not(.pin)', ol));   // 최신 글은 별 고정 바로 아래 맨 위로
    sec.classList.add('has-list');   // v272: 이 줄이 위 주석 안에 들어가 있어서(v224) 첫 기록이 화면을 다시 그릴 때까지 안 보였어요
    // 등록 확인 (v272): 방금 올린 글을 잠깐 파랗게 표시 · 안내 한 줄(되돌리기). 키보드는 그대로라 화면은 옮기지 않아요
    const li = $(`.jl-tx[data-id="${CSS.escape(x.id)}"]`, ol); if (li) { const box = li.closest('.jl-it'); box.classList.remove('jhl'); void box.offsetWidth; box.classList.add('jhl'); setTimeout(() => box.classList.remove('jhl'), 2600); }
    toast('오늘의 기록에 등록했어요', () => jlDrop(date, tab, x.id));
    const n = sec.previousElementSibling && $('.jl-n', sec.previousElementSibling); if (n) n.textContent = jlOf(j, tab).length;
    jDirty = true; jFlush();
    if (!wasRec) t.focus({ preventScroll: true });
  }
  // 글자 꾸미기: 기록 수정 시트의 내용 칸을 서식 칸으로 · 굵게 · 기울이기 · 밑줄 · 크기 · 글자색 · 형광펜
  // 저장 = x.t(서식 없는 글, 그대로) + x.h(꾸민 내용 HTML, 꾸몄을 때만). AI · 숫자 · 복사는 전부 x.t 만 읽어요
  // x.h 는 저장할 때 · 그릴 때 · 시트에 넣을 때 매번 허용 목록으로 다시 만듭니다(b i u · font color/size · span 형광 · div br 만, 속성은 정해진 값만)
  // 색은 진짜 색 대신 표시값(#0101NN 글자 · #0202NN 형광)을 넣고 CSS 가 테마 색으로 바꿔 그려요 → 다크 모드에서도 읽혀요
  // 내용 글(x.t)과 x.h 의 글이 다르면(다른 곳에서 글만 바뀐 경우) x.h 는 버리고 글 그대로 보여 줘요
  const RT_TC = [['기본', 0], ['빨강', 1], ['주황', 2], ['초록', 3], ['파랑', 4], ['보라', 5], ['회색', 6]];
  const RT_HL = [['없음', 0], ['노랑', 1], ['연두', 2], ['분홍', 3], ['하늘', 4]];
  const RT_SZ = [['작게', 2], ['보통', 3], ['크게', 5], ['아주 크게', 6]];
  const rtHex = (a, n) => '#' + [a, a, n].map(v => D.pad(v.toString(16))).join('');
  const RT_DROP = /^(script|style|iframe|frame|object|embed|template|svg|math|img|picture|video|audio|canvas|head|title|meta|link|base|noscript|textarea|input|button|select|option|form)$/;
  const RT_BLOCK = /^(div|p|li|h[1-6]|blockquote|pre|section|article|header|footer|tr)$/;
  const rtRgb = v => { v = String(v || '').trim().toLowerCase(); let m = /^#([0-9a-f]{6})$/.exec(v); if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)); m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v); return m ? [+m[1], +m[2], +m[3]] : null; };
  const rtIdx = (v, a, max) => { const c = rtRgb(v); return c && c[0] === a && c[1] === a && c[2] <= max ? c[2] : -1; };
  const rtSize = v => { const n = parseInt(v, 10); return n >= 1 && n <= 7 ? (n <= 2 ? 2 : n === 3 ? 3 : n <= 5 ? 5 : 6) : 0; };
  function rtParse(html) { const tp = document.createElement('template'); tp.innerHTML = String(html || ''); return tp.content; }   // template 안은 실행 · 이미지 읽기가 일어나지 않아요
  function rtWalk(n) {
    if (n.nodeType === 3) return esc(n.nodeValue);
    if (n.nodeType !== 1 && n.nodeType !== 11) return '';
    const tag = n.nodeType === 1 ? n.tagName.toLowerCase() : '#';
    if (RT_DROP.test(tag)) return '';
    if (tag === 'br') return '<br>';
    const kids = [...n.childNodes].map(rtWalk).join('');
    if (tag === '#') return kids;
    if (RT_BLOCK.test(tag)) return `<div>${kids || '<br>'}</div>`;
    if (!kids) return '';
    const s = n.style || {}, fw = s.fontWeight || '';
    const b = tag === 'b' || tag === 'strong' || fw === 'bold' || +fw >= 600;
    const i = tag === 'i' || tag === 'em' || s.fontStyle === 'italic';
    const u = tag === 'u' || /underline/.test(s.textDecoration || s.textDecorationLine || '');
    const tc = rtIdx(tag === 'font' ? n.getAttribute('color') : s.color, 1, 6);
    const hl = rtIdx(s.backgroundColor, 2, 4);
    const sz = tag === 'font' ? rtSize(n.getAttribute('size')) : 0;
    let o = kids;
    if (u) o = `<u>${o}</u>`; if (i) o = `<i>${o}</i>`; if (b) o = `<b>${o}</b>`;
    if (hl >= 0) o = `<span style="background-color: rgb(2, 2, ${hl});">${o}</span>`;
    if (sz) o = `<font size="${sz}">${o}</font>`;
    if (tc >= 0) o = `<font color="${rtHex(1, tc)}">${o}</font>`;
    return o;
  }
  const rtClean = html => rtWalk(rtParse(html));
  const rtRich = html => /<(b|i|u|font|span)\b/.test(html);
  function rtText(html) {   // 서식 칸 → 서식 없는 글 (줄 = div · br)
    let out = '';
    const nl = () => { if (out && !out.endsWith('\n')) out += '\n'; };
    (function go(n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/ /g, ' '); return; }
      if (n.nodeType !== 1 && n.nodeType !== 11) return;
      const tag = n.nodeType === 1 ? n.tagName.toLowerCase() : '#';
      if (RT_DROP.test(tag)) return;
      if (tag === 'br') { out += '\n'; return; }
      const blk = RT_BLOCK.test(tag); if (blk) nl();
      n.childNodes.forEach(go);
      if (blk) nl();
    })(typeof html === 'string' ? rtParse(html) : html);
    return out;
  }
  const rtFromPlain = t => String(t || '').split('\n').map(l => `<div>${l ? esc(l) : '<br>'}</div>`).join('');
  const jlRich = (x, body) => x && typeof x.h === 'string' && x.h && body && rtText(x.h).trim() === body ? rtClean(x.h) : '';
  // 붙여 넣은 마크다운 (v82 · v302): 보기에서만 기호를 숨겨요(글은 그대로). '# 제목' → 굵은 소제목 · '**굵게**' → 굵게 · '---' → 가는 선
  //   v302: GPT 등에서 복사한 글의 표(| 칸 |) → 표 · '> 인용' → 왼쪽 선 · '- 목록' → 점 목록. 이미 저장한 기록도 그릴 때 바뀌어요
  const JL_MDQ = /#|\*\*|---|\*\*\*|___|\||&gt;|(^|>|\n)\s*[-*+]\s|\t|```|~~~|↓|⬇|⇩|⇓|→|➡|⟶|➜/;
  const jlMdIn = h => h.replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>').replace(/__([^_\n]+?)__/g, '<b>$1</b>');
  const JL_ROW = /^\s*\|.*\|\s*$/, JL_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  const jlCells = t => { let v = t.trim(); if (v.startsWith('|')) v = v.slice(1); if (v.endsWith('|')) v = v.slice(0, -1); return v.split('|').map(c => c.trim()); };
  // 제목 줄(첫 줄)은 글자만 보여요: '# ' · '> ' · '**' 를 떼요
  const jlMdT = t => String(t || '').replace(/^\s*#{1,6}\s+/, '').replace(/^\s*>\s?/, '').replace(/\*\*([^*\n]+?)\*\*/g, '$1').replace(/^\*\*|\*\*$/g, '').trim();
  // 흐름도 (v307): GPT 답의 '항목 / ↓ / 항목' 세로 흐름 → 가운데 정렬 카드. 이름 줄이 붙은 흐름 두 개가 이어지면 좌우로 나란히(기존 / 새로운)
  //   화살표만 있는 줄 · 'A ↓ B ↓ C' 한 줄 · 표 칸 안 'A<br>↓<br>B' 모두. ``` 코드 울타리 줄은 숨겨요
  const JL_AR = /^\s*(?:↓|⬇️?|⇩|⇓|→|➡️?|⟶|➜)\s*$/, JL_ARS = /\s+(?:↓|⬇️?|⇩|⇓)\s+/, JL_FENCE = /^\s*(?:```|~~~)[\w+-]*\s*$/;
  const JL_ARW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5v8.5M2.75 6.75 6 10l3.25-3.25"/></svg>';
  const jlFlow = items => `<div class="jl-fl" role="list">${items.map(h => `<div class="jl-fl-i" role="listitem">${h}</div>`).join(`<div class="jl-fl-a">${JL_ARW}</div>`)}</div>`;
  const jlCell = raw => {   // 표 칸: '<br>' 은 줄바꿈, 화살표가 있으면 작은 흐름도
    const ps = String(raw || '').split(/\s*<br\s*\/?>\s*/i);
    if (/↓|⬇|⇩|⇓/.test(raw)) { const it = ps.flatMap(p => p.split(/\s*(?:↓|⬇️?|⇩|⇓)\s*/)).map(s => s.trim()).filter(Boolean); if (it.length > 1) return jlFlow(it.map(s => jlMdIn(esc(s)))); }
    return ps.map(p => jlMdIn(esc(p))).join('<br>');
  };
  function jlMd(html) {
    if (!JL_MDQ.test(html)) return html;
    const fr = rtParse(html);
    { let run = null; [...fr.childNodes].forEach(n => { if (n.nodeType === 1 && n.tagName === 'DIV') { run = null; return; } if (n.nodeType === 1 && n.tagName === 'BR') { run = null; n.remove(); return; } if (!run) { run = document.createElement('div'); n.before(run); } run.append(n); }); }   // 첫 줄처럼 div 없이 붙은 글도 한 줄로
    const texts = d => { const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), a = []; while (w.nextNode()) a.push(w.currentNode); return a; };
    const cut = (d, n) => { for (const t of texts(d)) { const k = Math.min(n, t.nodeValue.length); t.nodeValue = t.nodeValue.slice(k); n -= k; if (!n) break; } };   // 줄 앞 기호 떼기(서식이 섞여도)
    const bold = d => {   // 줄 안 **굵게** · 줄 전체 굵게
      texts(d).forEach(t => { if (!/\*\*[^*\n]+?\*\*|__[^_\n]+?__/.test(t.nodeValue)) return; const sp = document.createElement('span'); sp.innerHTML = jlMdIn(esc(t.nodeValue)); t.replaceWith(...sp.childNodes); });
      const all = d.textContent.trim();
      if (all.length > 4 && all.startsWith('**') && all.endsWith('**')) {   // 서식이 섞여 글 조각이 나뉜 경우
        const ts = texts(d).filter(t => t.nodeValue.trim());
        ts[0].nodeValue = ts[0].nodeValue.replace(/^(\s*)\*\*/, '$1'); const l = ts[ts.length - 1]; l.nodeValue = l.nodeValue.replace(/\*\*(\s*)$/, '$1');
        const b = document.createElement('b'); b.append(...d.childNodes); d.append(b);
      }
    };
    const kids = [...fr.childNodes].filter(n => n.nodeType === 1);
    const blank = n => !n.textContent.trim();
    const nb = k => { while (k < kids.length && blank(kids[k])) k++; return k; };   // 빈 줄 건너 다음 줄
    const mk = h => { const w = document.createElement('div'); w.innerHTML = h; return w.firstChild; };
    const table = (rows, head) => {   // rows: 칸 배열들
      const n = Math.max(...rows.map(r => r.length));
      const tw = document.createElement('div'); tw.className = 'jl-tw';
      const tb = document.createElement('table'); tb.className = 'jl-tbl'; tw.append(tb);
      rows.forEach((cs, ri) => { const th = head && !ri, tr = (th ? tb.createTHead() : (tb.tBodies[0] || tb.createTBody())).insertRow(); for (let c = 0; c < n; c++) { const td = document.createElement(th ? 'th' : 'td'); td.innerHTML = jlCell(cs[c]); if (td.querySelector('.jl-fl')) td.className = 'fl'; tr.append(td); } });
      return tw;
    };
    const drop = (a, b) => kids.slice(a, b + 1).forEach(r => r.remove());
    for (let i = 0; i < kids.length; i++) {
      const d = kids[i], tx = d.textContent;
      if (!d.isConnected && !d.parentNode) continue;
      if (JL_FENCE.test(tx)) { d.remove(); continue; }   // ``` 줄은 숨기고 안의 글은 그대로
      // 표: '| 칸 | 칸 |' 다음 줄(빈 줄 건너)이 '|---|---|' 이면 표로. 바깥 | 가 없어도, 줄 사이에 빈 줄이 끼어도 돼요
      const s1 = nb(i + 1);
      if (tx.includes('|') && kids[s1] && JL_SEP.test(kids[s1].textContent) && kids[s1].textContent.includes('|')) {
        const rows = [jlCells(tx)]; let end = s1, k = nb(s1 + 1);
        while (k < kids.length && kids[k].textContent.includes('|') && !JL_SEP.test(kids[k].textContent)) { rows.push(jlCells(kids[k].textContent)); end = k; k = nb(k + 1); }
        d.replaceWith(table(rows, true)); drop(i + 1, end); i = end; continue;
      }
      // 탭으로 나뉜 표: 화면에서 표를 골라 복사하면 칸이 탭으로 와요. 탭 줄이 두 줄 넘게 이어지면 표로(첫 줄 = 머리)
      if (tx.includes('\t') && tx.split('\t').filter(c => c.trim()).length > 1) {
        const rows = [tx.split('\t')]; let end = i, k = i + 1;
        while (k < kids.length && kids[k].textContent.includes('\t')) { rows.push(kids[k].textContent.split('\t')); end = k; k++; }
        if (rows.length > 1) { d.replaceWith(table(rows.map(r => r.map(c => c.trim())), true)); drop(i + 1, end); i = end; continue; }
      }
      // 흐름도: 항목 줄과 화살표만 있는 줄이 번갈아(빈 줄은 건너요). 항목 두 개부터
      if (!blank(d) && !JL_AR.test(tx)) {
        const its = [d]; let end = i;
        for (;;) { const a = nb(end + 1); if (!kids[a] || !JL_AR.test(kids[a].textContent)) break; const b = nb(a + 1); if (!kids[b] || JL_AR.test(kids[b].textContent) || JL_FENCE.test(kids[b].textContent)) break; its.push(kids[b]); end = b; }
        if (its.length > 1) { its.forEach(bold); const fl = mk(jlFlow(its.map(n => n.innerHTML))); d.replaceWith(fl); drop(i + 1, end); i = end; continue; }
        if (JL_ARS.test(tx) && tx.split(JL_ARS).length > 2 && tx.split(JL_ARS).every(s => s.trim().length <= 30) && !/[|\t]/.test(tx)) { d.replaceWith(mk(jlFlow(tx.split(JL_ARS).map(s => jlMdIn(esc(s.trim())))))); continue; }   // 'A ↓ B ↓ C' 한 줄
      }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(tx)) { const hr = document.createElement('div'); hr.className = 'jl-hr'; d.replaceWith(hr); continue; }
      let m = /^\s*(#{1,6})\s+/.exec(tx);
      if (m) { cut(d, m[0].length); d.classList.add('jl-h'); }
      else if ((m = /^\s*>\s?/.exec(tx))) { cut(d, m[0].length); d.classList.add('jl-q'); }
      else if ((m = /^\s*[-*+]\s+/.exec(tx))) { cut(d, m[0].length); d.classList.add('jl-li'); }
      bold(d);
    }
    // 좌우 비교: [이름 줄][흐름도][이름 줄][흐름도] 가 이어지면 두 칸으로 나란히. 이름 줄은 짧은 한 줄(30자까지)
    const els = () => [...fr.childNodes].filter(n => n.nodeType === 1 && !blank(n) || n.nodeType === 1 && n.classList.contains('jl-fl'));
    const lbl = n => n && !n.classList.contains('jl-fl') && !n.classList.contains('jl-tw') && !n.classList.contains('jl-hr') && n.textContent.trim().length <= 30;
    for (let e = els(), i = 0; i + 3 < e.length; i++) {
      if (!(lbl(e[i]) && e[i + 1].classList.contains('jl-fl') && lbl(e[i + 2]) && e[i + 3].classList.contains('jl-fl'))) continue;
      const g = document.createElement('div'); g.className = 'jl-fl2'; e[i].before(g);
      [[e[i], e[i + 1]], [e[i + 2], e[i + 3]]].forEach(([l, f]) => { const c = document.createElement('div'); c.className = 'jl-fl-c'; l.className = 'jl-fl-l'; c.append(l, f); g.append(c); });
      let s = g.nextSibling; while (s && s.nodeType === 1 && blank(s) && !s.classList.length && s !== e[i + 4]) { const x = s.nextSibling; s.remove(); s = x; }   // 사이 빈 줄 정리
      e = els(); i = e.indexOf(g);
    }
    const box = document.createElement('div'); box.append(fr); return box.innerHTML;
  }
  const RT_I = {
    b: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5h4.25a2.75 2.75 0 0 1 0 5.5H4.5zM4.5 8h5a2.75 2.75 0 0 1 0 5.5h-5z"/></svg>',
    i: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 2.5h6M3.5 13.5h6M9.5 2.5l-3 11"/></svg>',
    u: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2v5.5a3.5 3.5 0 0 0 7 0V2M3 14.5h10"/></svg>',
    sz: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 13.5 5.5 3l4 10.5M3 9.5h5M10.5 13.5l2.5-6.5 2.5 6.5M11.4 11.2h3.2"/></svg>',
    tc: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 11 8 1.5 12 11M5.6 7.2h4.8"/></svg>',
    hl: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 1.5l4 4-5.5 5.5H4V7zM4 11l-1.5 1.5"/></svg>',
    dn: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>',
    bk: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>'
  };
  const rtBar = () => `<div class="rt-wrap"><div class="rt-bar" role="toolbar" aria-label="글자 꾸미기">
      <div class="rt-row rt-main">
        <button type="button" class="rt-b" data-rt="bold" aria-pressed="false" aria-label="굵게">${RT_I.b}</button>
        <button type="button" class="rt-b" data-rt="italic" aria-pressed="false" aria-label="기울이기">${RT_I.i}</button>
        <button type="button" class="rt-b" data-rt="underline" aria-pressed="false" aria-label="밑줄">${RT_I.u}</button>
        <i class="rt-sep" aria-hidden="true"></i>
        <button type="button" class="rt-b" data-rt-pane="sz" aria-label="글자 크기">${RT_I.sz}</button>
        <button type="button" class="rt-b rt-has-bar" data-rt-pane="tc" aria-label="글자색">${RT_I.tc}<i class="rt-cur rt-tc1" data-rt-cur="tc"></i></button>
        <button type="button" class="rt-b rt-has-bar" data-rt-pane="hl" aria-label="형광펜">${RT_I.hl}<i class="rt-cur rt-hl1" data-rt-cur="hl"></i></button>
        <button type="button" class="rt-b rt-dn" data-rt="done" aria-label="키보드 내리기">${RT_I.dn}</button>
      </div>
      <div class="rt-row rt-pane" data-pane="sz" hidden><button type="button" class="rt-b rt-bk" data-rt-pane="" aria-label="뒤로">${RT_I.bk}</button>${RT_SZ.map(([l, n]) => `<button type="button" class="rt-sz rt-sz${n}" data-rt="fontSize" data-v="${n}" aria-label="${l}">가</button>`).join('')}</div>
      <div class="rt-row rt-pane" data-pane="tc" hidden><button type="button" class="rt-b rt-bk" data-rt-pane="" aria-label="뒤로">${RT_I.bk}</button>${RT_TC.map(([l, n]) => `<button type="button" class="rt-sw rt-tc${n}" data-rt="foreColor" data-v="${n}" aria-label="글자색 ${l}"><b>가</b></button>`).join('')}</div>
      <div class="rt-row rt-pane" data-pane="hl" hidden><button type="button" class="rt-b rt-bk" data-rt-pane="" aria-label="뒤로">${RT_I.bk}</button>${RT_HL.map(([l, n]) => `<button type="button" class="rt-sw rt-hl rt-hl${n}" data-rt="hiliteColor" data-v="${n}" aria-label="형광펜 ${l}"><b>가</b></button>`).join('')}</div>
    </div></div>`;
  // 서식 칸 붙이기: 붙여 넣기는 글만 · 끌어 놓기 막기 · 도구 막대를 눌러도 키보드 · 고른 글자가 그대로 · 키보드가 올라오면 막대가 키보드 바로 위로
  function rtMount(sh, ed) {
    const bar = $('.rt-bar', sh), vv = window.visualViewport;
    let saved = null;
    const inEd = n => n && (n === ed || ed.contains(n));
    const empty = () => ed.classList.toggle('is-empty', !ed.textContent.replace(/​/g, ''));
    const states = () => ['bold', 'italic', 'underline'].forEach(c => { const b = $(`[data-rt="${c}"]`, bar); let on = false; try { on = document.queryCommandState(c); } catch (e) { } b.setAttribute('aria-pressed', !!on); });
    const onSel = () => { const s = getSelection(); if (s.rangeCount && inEd(s.anchorNode)) { saved = s.getRangeAt(0).cloneRange(); states(); } };
    const place = () => {
      const kb = vv && document.activeElement === ed && window.innerHeight - vv.height > 120;
      bar.classList.toggle('kb', !!kb);
      bar.style.top = kb ? (vv.offsetTop + vv.height - bar.offsetHeight) + 'px' : '';
    };
    const pane = id => { $$('.rt-row', bar).forEach(r => { r.hidden = r.classList.contains('rt-main') ? !!id : r.dataset.pane !== id; }); };
    const refocus = () => {
      if (document.activeElement !== ed) ed.focus({ preventScroll: true });
      const s = getSelection();
      if (saved && !(s.rangeCount && inEd(s.anchorNode))) { s.removeAllRanges(); s.addRange(saved); }
    };
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-rt-pane')) { pane(b.dataset.rtPane); return; }
      const c = b.dataset.rt;
      if (c === 'done') { pane(''); ed.blur(); return; }
      refocus();
      try { document.execCommand('styleWithCSS', false, false); } catch (x) { }
      const n = +b.dataset.v;
      if (c === 'foreColor') { document.execCommand(c, false, rtHex(1, n)); $('[data-rt-cur="tc"]', bar).className = 'rt-cur rt-tc' + (n || 1); }
      else if (c === 'hiliteColor') { if (!document.execCommand(c, false, rtHex(2, n))) document.execCommand('backColor', false, rtHex(2, n)); $('[data-rt-cur="hl"]', bar).className = 'rt-cur rt-hl' + (n || 1); }
      else if (c === 'fontSize') document.execCommand(c, false, String(n));
      else document.execCommand(c);
      if (b.dataset.v) pane('');
      onSel(); empty();
    });
    ed.addEventListener('paste', e => {   // 붙여 넣기: 다른 앱의 글자 모양 · 링크 · 스크립트 없이 글만
      e.preventDefault();
      const t = ((e.clipboardData || window.clipboardData).getData('text/plain') || '').replace(/\r\n?/g, '\n');
      if (t) document.execCommand('insertText', false, t);
    });
    ed.addEventListener('drop', e => e.preventDefault());
    ed.addEventListener('input', empty);
    ed.addEventListener('focus', () => setTimeout(place, 60));
    ed.addEventListener('blur', () => { setTimeout(place, 0); });
    document.addEventListener('selectionchange', onSel);
    if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); }
    empty();
    return () => { document.removeEventListener('selectionchange', onSel); if (vv) { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place); } };
  }
  // 기록 수정 · 지우기 (시트, v72 시안): 머리 한 줄 '기록 수정 | 탭 · 12월7일 오후 8:01' · 제목 칸(밑줄) · 내용 칸(테두리 없이 시트를 채움)
  // 저장 모양은 그대로 t 글 하나: 제목 + 줄바꿈 + 내용 (제목을 비우면 내용의 첫 줄이 제목으로 보여요)
  function jlSheet(el) {
    jRecStop(); jFlush();
    const date = el.closest('[data-journal]').dataset.journal, tab = el.dataset.tab, id = el.dataset.id;
    const j = (st().days[date] || {}).journal || {}, x = jlOf(j, tab).find(y => y.id === id); if (!x) return;
    const [h, bd] = jlSplit(x.t);
    openSheet(`<div class="sh-head"><div class="jls-hd"><h4>기록 수정</h4><i class="jls-bar" aria-hidden="true"></i><button type="button" class="jls-tab" aria-expanded="false" aria-controls="jls-mv" aria-label="탭 옮기기 · 지금 ${JTABS.find(t => t.id === tab).label}"><span>${JTABS.find(t => t.id === tab).label}</span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5l3-3"/></svg></button><span class="jls-at">· ${esc(jlMeta(x, tab, date).split(' · ').slice(1).join(' · '))}</span></div><button type="button" class="ibtn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
      <form class="form jls" id="sf" autocomplete="off">
        <div class="jls-mv" id="jls-mv" hidden><span class="jls-mv-l">옮길 탭</span>${JTABS.map(t => `<button type="button" class="jls-mv-b" data-to="${t.id}" aria-pressed="${t.id === tab}">${t.label}</button>`).join('')}</div>
        <label class="jls-lbl" for="jl-h">오늘의 기록</label>
        <input class="jls-h" id="jl-h" name="h" value="${esc(jlMdT(h))}" placeholder="타이틀을 기록 해주세요" aria-label="제목" enterkeyhint="next">
        <div class="jls-b rt-ed" id="jl-b" contenteditable="true" role="textbox" aria-multiline="true" aria-label="내용" data-ph="내용을 기록해주세요">${jlRich(x, bd) || rtFromPlain(bd)}</div>
        ${rtBar()}
        ${foot('저장', `<button type="button" class="btn btn--danger" id="jl-del">지우기</button>`)}
      </form>`, sh => {
      sh.classList.add('jl-sheet');
      const f = $('#sf', sh), ed = $('#jl-b', sh);
      sh._onClose = rtMount(sh, ed);
      // 탭 옮기기 (v274): 머리의 '신앙 ▾'를 누르면 탭 셋이 펼쳐지고, 고른 탭은 저장할 때 같은 날 그 탭으로 옮겨요
      let to = tab;
      const tb = $('.jls-tab', sh), mv = $('#jls-mv', sh);
      tb.addEventListener('click', () => { const on = mv.hidden; mv.hidden = !on; tb.setAttribute('aria-expanded', on); });
      mv.addEventListener('click', e => {
        const b = e.target.closest('.jls-mv-b'); if (!b) return;
        to = b.dataset.to; const lb = JTABS.find(t => t.id === to).label;
        mv.querySelectorAll('.jls-mv-b').forEach(y => y.setAttribute('aria-pressed', y === b));
        $('span', tb).textContent = lb; tb.classList.toggle('moved', to !== tab); tb.setAttribute('aria-label', `탭 옮기기 · ${lb}`);
        mv.hidden = true; tb.setAttribute('aria-expanded', 'false');
      });
      $('#jl-h', sh).addEventListener('keydown', e => {   // 제목에서 엔터 → 내용 끝으로
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault(); ed.focus({ preventScroll: true });
        try { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (x) { }
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const html = rtClean(ed.innerHTML), t1 = f.h.value.replace(/\s*\n\s*/g, ' ').trim(), t2 = rtText(html).trim(), v = t1 && t2 ? t1 + '\n' + t2 : t1 || t2;
        if (!v) { f.h.focus(); return; }
        const bk = to !== tab ? snapshot() : null;
        commit(() => {
          x.t = v; if (t1 && t2 && rtRich(html)) x.h = html; else delete x.h;   // 꾸민 게 없으면 x.h 를 두지 않아요
          if (to !== tab) { j['log-' + tab] = j['log-' + tab].filter(y => y.id !== id); j['log-' + to] = (Array.isArray(j['log-' + to]) ? j['log-' + to] : []).concat(x); }
          j.savedAt = Date.now();
        });
        closeSheet();
        if (bk) toast(`${JTABS.find(t => t.id === to).label} 탭으로 옮겼어요`, () => restore(bk));
      });
      $('#jl-del', sh).addEventListener('click', () => { const b = snapshot(); closeSheet(); commit(() => { j['log-' + tab] = j['log-' + tab].filter(y => y.id !== id); j.savedAt = Date.now(); }); toast('기록을 지웠어요', () => restore(b)); });
    });
  }
  // 지우기 · 되돌리기 (v272): 글 아래 줄 '지우기'와 등록 직후 '되돌리기'가 함께 써요
  function jlDrop(date, tab, id) {
    const j = (st().days[date] || {}).journal; if (!j || !Array.isArray(j['log-' + tab])) return;
    commit(() => { j['log-' + tab] = j['log-' + tab].filter(y => y && y.id !== id); j.savedAt = Date.now(); });
  }
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.jl-send')) e.preventDefault(); });   // 등록을 눌러도 키보드가 내려가지 않게
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.matches && e.target.matches('.jl-ta')) { e.preventDefault(); jlAdd(e.target); } });   // 컴퓨터: ⌘/Ctrl + Enter 로 등록
  // 글로 적었는지 말로 적었는지 칸마다 기억(o.via) → 연필 · 소리 막대 중 쓴 쪽이 파랗게. 막대로 시작한 키보드 🎤 받아쓰기도 말로 칩니다 (회고 · 묵상)
  function jVia(o, k, val) {
    const via = o.via = Object.assign({}, o.via), m = (VO.on && VO.qa === jQa && VO.k === k) || jKbVoice === jQa + ':' + k ? 'v' : 't';
    if (!jHas(val)) delete via[k]; else if (!(via[k] || '').includes(m)) via[k] = ((via[k] || '') + m).split('').sort().join('');
    return via[k] || '';
  }
  // 적은 뒤 공통: 체크 표시 · 칸 높이 · 'N개 중 M개 적음' · 0.5초 뒤 저장 (회고 · 묵상)
  function jTouched(el, how) {
    const c = el.closest('.jq'); if (c) { c.classList.toggle('has', jHas(el.value)); if (how != null) c.dataset.how = how; }
    if (el.classList.contains('jq-ta')) jGrow(el);
    jPaintSaved();
    jDirty = true; clearTimeout(jTimer); jTimer = setTimeout(jFlush, 500);
  }
  // 위에 붙어 있는 머리줄 · 탭 줄이 끝나는 높이 (그 아래부터가 글이 보이는 자리)
  function jStickyBottom() { const h = $('.topbar'), t = $('.subtabs'); return Math.max(h ? h.getBoundingClientRect().height : 56, 0) + (t ? t.getBoundingClientRect().height : 0); }
  // v299: 보이는 칸에 다 들어가는 글은 가운데로, 그보다 긴 글은 가운데로 맞추면 글 중간 어딘가가 나와 '어디로 간 건지' 모르게 되니 글 머리를 탭 줄 바로 아래에
  function jReveal(box) {
    const r = box.getBoundingClientRect(), top = jStickyBottom(), tb = $('.tabbar'), bot = window.innerHeight - (tb ? tb.getBoundingClientRect().height : 0);
    const room = bot - top, dy = r.height + 24 <= room ? r.top - top - (room - r.height) / 2 : r.top - top - 16;
    window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: 'smooth' });
  }
  // 지난 회고에서 온 글: 화면 가운데로 옮기고 파란 테두리 · 옅은 바탕으로 잠깐 표시했다가 사라짐 (v133)
  function jFlash(el) {
    if (!el) return;
    const box = el.closest('.jl-it') || el;
    requestAnimationFrame(() => {
      jReveal(box);
      box.classList.remove('jhl'); void box.offsetWidth; box.classList.add('jhl');
      setTimeout(() => box.classList.remove('jhl'), 2600);
    });
  }
  const jCardEl = (k, qa) => $(`${jSc(qa)} .jq[data-k="${k}"]`);
  const jTa = (k, qa) => $(`${jSc(qa)} textarea.jq-ta[data-k="${k}"]`);
  // 글이 길어지면 칸이 따라 늘어납니다 (안에서 따로 스크롤하지 않게)
  function jGrow(t) { if (!t || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 0) + 'px'; }
  // 카드 펼치기 · 접기. 한 번에 한 장만 펼칩니다. 다시 그리지 않고 클래스만 바꿔야 아이폰에서 누름 안에서 키보드가 올라옵니다
  function jOpen(k, on, focus) {
    const pn = (jCardEl(k) || document.body).closest('.jpane');   // 회고 탭: 한 탭 안에서 한 장만 (다른 탭의 펼친 칸은 그대로)
    $$(jSc() + ' .jq').filter(c => !pn || pn.contains(c)).forEach(c => {
      const me = c.dataset.k === k, o = me ? on : false;
      if (c.classList.contains('open') && !o && VO.on && VO.qa === jQa && VO.k === c.dataset.k) jRecStop();
      c.classList.toggle('open', o);
      $('.jq-q', c).setAttribute('aria-expanded', o);
    });
    if (jKbVoice && !(on && jKbVoice === jQa + ':' + k)) jKbVoice = null;
    ui.jOpen = on ? jQa + ':' + k : null;
    if (!on) { jFlush(); return; }
    const c = jCardEl(k), t = jTa(k); if (!c || !t) return;
    const pane = c.closest('.jpane'); if (pane && pane.hidden) jTabGo(pane.dataset.pane);   // 다른 탭의 칸(받아쓰기 '다음')이면 그 탭으로
    const det = c.closest('details'); if (det && !det.open) det.open = true;
    jGrow(t); jQinGrow($('.jq-qin', c));
    if (focus) { t.focus({ preventScroll: true }); const n = t.value.length; try { t.setSelectionRange(n, n); } catch (e) { } }
    setTimeout(() => c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), focus ? 260 : 0);   // 키보드가 올라온 뒤 카드가 가려지지 않게
  }
  Object.assign(acts, {
    'j-tab': el => jTabGo(el.dataset.v),
    'jl-add': el => jlAdd(el),
    'jl-item': el => jlSheet(el),
    'jl-pin': el => jlPin(el),
    'jl-del': el => { jRecStop(); jFlush(); const date = el.closest('[data-journal]').dataset.journal, b = snapshot(); jlDrop(date, el.dataset.tab, el.dataset.id); toast('기록을 지웠어요', () => restore(b)); },
    'jq-edit': el => jqEditSheet(el.dataset.tab || jTabOk(ui.journalTab)),
    'jq-pick': el => jPick(el, el.dataset.k),
    'jq-repick': el => jPick(el, ''),
    'j-go': el => {
      jRecStop(); jFlush(); if (el.closest('.ja')) jaRemember(el, 'journal'); ui.journalDate = el.dataset.d; ui.jView = 'day';   // 모아보기에서 누르면 그날 하루 화면으로 (v246 · 보는 방식은 기억하지 않고 이번만)
      const { tab, k, id } = el.dataset; if (tab) ui.journalTab = tab;
      ui.jOpen = k ? 'journal:' + k : null;   // 질문 답이면 그 칸을 펼친 채로 그려서 글이 바로 보이게
      render.keepScroll = false; render();
      if (k || id) jFlash(k ? jCardEl(k, 'journal') : $(`[data-journal] .jl-tx[data-id="${CSS.escape(id)}"]`));
      if (k) jGrow(jTa(k, 'journal'));
    },
    'jq-fold': el => { const k = jAt(el), t = jTa(k); if (t && document.activeElement === t) t.blur(); jOpen(k, false); },   // 펼친 칸 오른쪽 아래 작은 '접기' (v79)
    // 펼친 칸 '접기' 옆 '지우기' (v131): 답을 비우고 접음 → 체크 · 탭 숫자도 풀림. 토스트 '되돌리기'로 그대로 복원
    'jq-del': el => {
      const k = jAt(el), t = jTa(k); if (!t || !binds[t.dataset.bind]) return;
      if (VO.on && VO.qa === jQa && VO.k === k) jRecStop();
      jFlush(); if (!jHas(t.value)) return;
      const b = snapshot();
      if (document.activeElement === t) t.blur();
      if (jKbVoice === jQa + ':' + k) jKbVoice = null;
      t.value = ''; binds[t.dataset.bind](t); jFlush(); jOpen(k, false);
      toast('답변을 지웠어요', () => restore(b));
    },
    'jq-open': el => { const k = jAt(el), c = jCardEl(k); jOpen(k, !(c && c.classList.contains('open')), true); },
    'jq-write': el => { const k = jAt(el); jKbVoice = null; if (VO.on && VO.qa === jQa && VO.k === k) jRecStop(); jOpen(k, true, true); },
    'jq-retry': el => { A.srRetry(); jRec(jAt(el)); },
    // 듣는 중이면 멈춤. 멈춘 상태('막대를 누르면 다시 들어요')에서 누르면 그 칸을 다시 듣습니다
    'jq-rec': el => { const k = jAt(el); if (VO.on && VO.qa === jQa && VO.k === k && VO.st !== 'paused') return jRecStop('막대'); jRec(k); }
  });

  /* ---------- 칸마다 말로 쓰기 (무료 · 기기 받아쓰기) ----------
     소리 막대를 누르면 그 카드를 펼치고 그 칸에만 받아씁니다. 다시 누르면 멈춤. 다른 칸의 막대를 누르면 그 칸으로 옮겨 갑니다.
     말끝에 "다음"이라고 하면 다음 질문 칸으로 넘어가 이어 듣고, "그만"이면 멈춥니다 (명령으로 한 말은 적지 않음).
     받아쓰는 중에 칸을 누르면 받아쓰기를 멈추고 바로 손으로 고칠 수 있게 커서를 둡니다.
     소리 파일은 만들지도 저장하지도 않습니다. 글자로 바꾸는 일은 기기 받아쓰기(아이폰 Apple · 크롬 Google)가 합니다. */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const VO = { on: false, qa: '', date: '', k: '', st: 'idle', rec: null, base: '', text: '', done: '', prev: '', mark: 0, lastAt: 0, started: 0, at: 0, heard: false, fails: 0, retried: false, abortAt: 0, t: {} };
  const VO_GAP = 450;   // 키보드 내려감 · 앞 받아쓰기가 마이크를 놓는 데 기다리는 시간(ms)
  const VO_MSG = { start: '마이크 켜는 중…', listen: '듣는 중 · 말하는 대로 아래에 적혀요 · "다음"이면 다음 질문', paused: '멈췄어요 · 막대를 누르면 다시 들어요' };
  const VO_WHY = { 'audio-capture': '마이크를 잡지 못했어요', network: '인터넷 연결이 필요해요', 'no-answer': '마이크가 대답이 없어요', 'start-throw': '받아쓰기를 켜지 못했어요', 'ended': '받아쓰기가 자꾸 끊겨요', 'language-not-supported': '한국어 받아쓰기를 지원하지 않아요', 'bad-grammar': '받아쓰기 오류' };
  const voMsg = () => VO.st === 'paused' && VO.err ? `멈췄어요 · ${VO_WHY[VO.err] || '받아쓰기 오류'} (${VO.err}) · 막대를 누르면 다시 들어요` : VO_MSG[VO.st] || '';
  const VO_NEXT = /^(다음(\s*질문)?(으로)?|넘어가(자|줘|기|요)?|넘어갈게요?|패스|건너뛰(기|자|어)|스킵)[\s.!?。…]*$/;
  const VO_END = /^(그만(할게요?|하자|해)?|종료|끝(내자|내기|낼게요?|이에요|이야)?|마칠게요?|마치자|이상(입니다|이에요)?|회고\s*끝)[\s.!?。…]*$/;
  const jKeys = () => $$(jSc() + ' textarea.jq-ta').filter(t => !t.closest('details:not([open])')).map(t => t.dataset.k);

  function jRec(k) {
    if (window.TK && TK.on) return toast('대화 녹음을 먼저 끝내 주세요');
    if (!SR || A.srOff()) return jRecNo(k);
    if (VO.on) jRecStop('다른 칸으로');
    // 누른 그 순간(탭 안)에 바로 켭니다. 아이폰은 누름과 떨어져 켜면 막을 수 있어서 기다리지 않음.
    // 대신 켜자마자 실패하면(마이크를 아직 못 잡음 · 신호 없이 끝남) 잠깐 뒤 한 번 더 시도하고, 그래도 안 되면 그 칸에 이유를 남깁니다
    const ae = document.activeElement, typing = !!(ae && ae.matches && ae.matches('input,textarea,select'));
    A.srLog('누름', `${jQa}:${k}${typing ? ' 키보드 열림' : ''}${Date.now() - VO.abortAt < 1000 ? ' 방금 끔' : ''}`);
    Object.assign(VO, { on: true, qa: jQa, date: ui.journalDate, k, heard: false, at: Date.now(), fails: 0, retried: false, err: '' });
    document.body.classList.add('jq-voicing');   // 대화 녹음(talk.js)이 겹쳐 켜지지 않게 보는 표시
    jOpen(k, true, false);
    if (ae && ae.blur) ae.blur();   // 키보드를 내려 칸이 보이게
    jRecPaint();
    voListen();
  }
  // 켜자마자 실패했을 때 한 번만 다시 (누른 뒤 4초 안 · 아직 아무 말도 못 받았을 때)
  function voRetryOnce(why) {
    if (VO.retried || VO.heard || Date.now() - VO.at > 4000) return false;
    VO.retried = true; voAbort(); voState('start');
    A.srLog('다시 시도', why);
    const { qa, k } = VO;
    VO.t.wait = setTimeout(() => { if (VO.on && VO.qa === qa && VO.k === k && !VO.rec) voListen(); }, VO_GAP);
    return true;
  }
  // 못 켰거나 멈췄을 때: 조용히 꺼지지 않고 그 칸에 '멈췄어요 · 이유'를 남깁니다(막대를 누르면 다시 들음)
  function voFail(why) { voAbort(); VO.err = why; voState('paused'); A.srLog('멈춤', why); }
  // 받아쓰기가 없는 브라우저: 그 칸을 펼치고 커서 → 키보드의 받아쓰기(🎤)로 안내
  // 받아쓰기를 쓸 수 없는 곳(받아쓰기 없는 브라우저 · 아이폰 홈 화면 앱처럼 막힌 곳): 그 칸을 펼치고 커서 → 키보드의 🎤 받아쓰기
  // 누름 안에서 바로 focus 해야 키보드가 올라옵니다. 안내는 칸 아래 한 줄로, 알림은 처음 한 번만
  let jNoTold = false;
  function jRecNo(k) {
    if (VO.on) jRecStop();
    jOpen(k, true, true); jKbVoice = jQa + ':' + k; jHint(k);
    A.srLog('키보드 받아쓰기', jQa + ':' + k);
    if (!jNoTold && !A.srKbOnly()) { jNoTold = true; toast('키보드의 🎤를 누르고 말하면 이 칸에 적혀요', null, 5000); }   // 아이폰은 칸 위 안내로 충분
  }
  function jHint() { jRecPaint(); }
  // 지금 받아쓰는 칸 표시 (다시 그린 뒤에도 같은 모습으로)
  function jRecPaint() {
    $$('[data-qa] .jq').forEach(c => {
      const me = VO.on && c.closest('[data-qa]').dataset.qa === VO.qa && c.dataset.k === VO.k, b = $('.jq-mic', c), t = $('.jq-ta', c), s = $('.jq-st', c), q = $('.jq-q span', c).textContent;
      c.classList.toggle('rec', me);
      b.setAttribute('aria-pressed', me); b.setAttribute('aria-label', (me ? '받아쓰기 멈추기' : /kb|nosr/.test(jStKey(false)) ? '키보드 🎤로 말하기' : '말로 쓰기') + ' · ' + q);
      t.readOnly = me;   // 말하는 동안 키보드가 올라오지 않게
      t.placeholder = me ? '말하면 여기에 바로 적혀요' : t.dataset.ph || '입력해주세요';
      $('span', s).textContent = jStMsg(me);
      c.dataset.st = jStKey(me);
    });
  }
  function voState(s) { VO.st = s; jRecPaint(); }
  function voListen(keep) {
    voAbort();
    const el = jTa(VO.k, VO.qa); if (!el) return jRecStop();
    if (!keep) Object.assign(VO, { base: el.value.replace(/\s+$/, '') });
    else VO.base = el.value.replace(/\s+$/, '');   // 기기가 듣기를 끊었다 다시 켤 때: 지금까지 적힌 글 뒤에 이어 적기
    Object.assign(VO, { text: '', done: '', prev: '', mark: 0, lastAt: 0, started: 0 });
    const r = new SR(), mine = f => e => { if (VO.rec === r) f(e); };
    VO.rec = r;
    r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    let got = false;
    r.onstart = mine(() => { clearTimeout(VO.t.dog); VO.started = Date.now(); A.srLog('켜짐', keep ? '이어 듣기' : ''); voState('listen'); });
    r.onresult = mine(e => { if (!got) { got = true; A.srLog('받음'); } voResult(e); });
    r.onerror = mine(e => voErr(e.error));
    r.onend = mine(() => { A.srLog('끝', VO.started ? Math.round((Date.now() - VO.started) / 100) / 10 + '초' : '켜지기 전'); voEnd(); });
    if (!keep) voState('start');
    // 아이폰 홈 화면 앱에서 켜지기만 하고 아무 신호가 없을 때를 대비해 5초 지켜봅니다
    VO.t.dog = setTimeout(() => { if (VO.rec === r && !VO.started) { A.srLog('신호 없음', '5초'); if (!voRetryOnce('신호 없음')) voFail('no-answer'); } }, 5000);
    try { r.start(); A.srLog('start()', keep ? '이어 듣기' : ''); } catch (e) { A.srLog('start() 실패', (e && (e.name || e.message)) || ''); if (!voRetryOnce('start 실패')) voFail('start-throw'); }
  }
  function voAbort() {
    const r = VO.rec; VO.rec = null;
    ['dog', 'sil', 'wait'].forEach(k => clearTimeout(VO.t[k]));
    if (r) VO.abortAt = Date.now();
    if (r) { r.onstart = r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch (e) { } }
  }
  // 결과 목록 → 한 줄. 앞 결과를 되풀이해 보내는 기기(안드로이드 크롬)는 이어 붙이지 않고 바꿉니다
  function voJoin(res) {
    let acc = '';
    for (let i = 0; i < res.length; i++) {
      const t = ((res[i][0] || {}).transcript || '').replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const a = acc.replace(/\s/g, '');
      acc = a && t.replace(/\s/g, '').startsWith(a) ? t : acc ? acc + ' ' + t : t;
    }
    return acc;
  }
  function voResult(e) {
    const raw = voJoin(e.results), p = VO.prev;
    // 아이폰: 잠깐 쉬면 앞에 들은 말을 버리고 새로 받아쓰기 시작할 때가 있어 앞 말을 굳혀 둡니다
    if (p.length >= 8 && raw.length < p.length / 2 && raw.slice(0, 3) !== p.slice(0, 3)) VO.done = (VO.done + ' ' + p).trim();
    VO.prev = raw;
    const text = (VO.done + ' ' + raw).trim();
    if (text === VO.text) return;
    const now = Date.now();
    if (now - VO.lastAt > 900) VO.mark = VO.text.length;   // 쉬었다가 새로 말하기 시작한 자리 · 말로 하는 명령은 여기부터 봅니다
    VO.lastAt = now; VO.text = text; VO.heard = true;
    if (VO.st !== 'listen') voState('listen');
    voWrite(); voTalk();
    clearTimeout(VO.t.sil); VO.t.sil = setTimeout(() => { const c = voCmd(); if (c) voDo(c); }, 700);
  }
  function voWrite() {
    const el = jTa(VO.k, VO.qa); if (!el) return;
    el.value = VO.base && VO.text ? VO.base + ' ' + VO.text : VO.base + VO.text;
    el.dispatchEvent(new Event('input', { bubbles: true }));   // 자동 저장(binds.journal)으로 그대로
  }
  function voCmd() { const u = VO.text.slice(VO.mark).trim(); return !u ? '' : VO_NEXT.test(u) ? 'next' : VO_END.test(u) ? 'end' : ''; }
  function voDo(cmd) {   // 명령으로 한 말은 기록에서 뺍니다
    VO.text = VO.text.slice(0, VO.mark).trim(); voWrite();
    if (cmd === 'end') return jRecStop();
    jQa = VO.qa;
    const ks = jKeys(), n = ks[ks.indexOf(VO.k) + 1];
    if (!n) { jRecStop(); return toast('마지막 질문까지 적었어요'); }
    jRec(n);
  }
  function voTalk() { document.body.classList.add('vo-talk'); clearTimeout(VO.t.talk); VO.t.talk = setTimeout(() => document.body.classList.remove('vo-talk'), 700); }
  function voEnd() {
    VO.rec = null; clearTimeout(VO.t.dog);
    if (!VO.on || VO.st === 'paused') return;
    const cmd = voCmd(); if (cmd) return voDo(cmd);
    if (!VO.started && voRetryOnce('켜지기 전에 끝남')) return;
    VO.fails = !VO.started || Date.now() - VO.started < 1500 ? VO.fails + 1 : 0;
    if (VO.fails >= 3) return voFail('ended');
    if (!VO.heard && Date.now() - VO.at > 60000) { VO.err = ''; A.srLog('멈춤', '1분 동안 말 없음'); return voState('paused'); }
    voListen(true);   // 기기가 듣기를 스스로 끝내면(크롬은 몇 초 조용하면 끝냄) 같은 칸을 이어서 듣습니다
  }
  function voErr(err) {
    if (err === 'aborted' || err === 'no-speech') return;   // 끝(onend)에서 이어 듣습니다
    const msg = A.srFail(err);   // 기록도 여기서 남김
    // 켜자마자 마이크를 못 잡은 경우(앞 받아쓰기 · 키보드가 아직 마이크를 쥐고 있음)는 잠깐 뒤 한 번 더
    if (err === 'audio-capture' && voRetryOnce(err)) return;
    const k = VO.k;
    if (err === 'not-allowed' || err === 'service-not-allowed') {   // 막힘: 칸 위쪽에 키보드 🎤 안내를 고정, 이어서 키보드 🎤로 적는 글은 말로
      jRecStop('막힘 ' + err);
      jKbVoice = VO.qa + ':' + k; jHint(k);
      return toast(msg, null, 7000);
    }
    voFail(err);   // 그 밖의 오류: 칸에 이유를 남기고 멈춤. 막대를 누르면 다시
  }
  function jRecStop(why) {
    if (!VO.on) return;
    A.srLog('끄기', why || '');
    voAbort(); clearTimeout(VO.t.talk);
    VO.on = false; VO.st = 'idle';
    document.body.classList.remove('vo-talk', 'jq-voicing');
    jRecPaint();
    jFlush();
  }
  // 다시 그려도(동기화 · 화면 복귀) 이어지게. 다른 화면 · 다른 날짜로 가면 끝냅니다
  render.after = () => {
    if (ui.view === 'journal') $$('[data-journal] .jq.open .jq-ta').forEach(jGrow);
    if (!VO.on) return;
    if (!jTa(VO.k, VO.qa) || (VO.qa === 'journal' && (ui.view !== 'journal' || ui.journalDate !== VO.date))) return jRecStop('화면 바뀜');
    jRecPaint();
  };
  // 통독 장 목록을 누른 책 카드가 있는 줄의 끝으로 옮김 (책 칸 수는 화면 폭마다 달라서 그린 뒤 위치로 판단)
  const voAfter = render.after;
  render.after = () => { voAfter(); placeBookPanel(); jaAfter(); };
  function placeBookPanel() {
    const p = $('#bk-panel'); if (!p) return;
    const card = p.previousElementSibling; p.style.display = 'none';   // 패널을 뺀 상태에서 같은 줄 카드를 찾음
    const y = card.offsetTop; let last = card;
    for (let n = p.nextElementSibling; n && n.offsetTop === y; n = n.nextElementSibling) last = n;
    last.after(p); p.style.display = '';
    const a = ui.bookAnchor; ui.bookAnchor = null;
    if (a) { const c = $(`.book[data-id="${a.id}"]`); if (c) window.scrollBy(0, c.getBoundingClientRect().top - a.top); }
    // 펼친 장 목록이 아래 탭 막대에 가리면 올려 보여 줌. 단 누른 책 카드가 위로 사라지지 않을 만큼만
    if (a) { const tb = $('#tabbar'), ct = p.previousElementSibling && $(`.book[data-id="${a.id}"]`);
      const low = innerHeight - (tb ? tb.getBoundingClientRect().height : 0) - 8, d = Math.min(p.getBoundingClientRect().bottom - low, (ct ? ct.getBoundingClientRect().top : 0) - 96);
      if (d > 0) window.scrollBy(0, d); }
  }
  // 받아쓰는 중 그 칸을 누르면: 받아쓰기를 멈추고 손으로 고치게 커서를 둡니다 (누름 안에서 바로 focus 해야 키보드가 올라옴)
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-qa] .jq.rec .jq-ta'); if (!t || !VO.on) return;
    jRecStop(); t.focus();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (VO.on) { voAbort(); voState('paused'); } jFlush(); } });
  window.addEventListener('pagehide', () => { jRecStop(); jFlush(); });

  /* =====================================================================
     Projects
     ===================================================================== */
  const STATUS = { active: '진행 중', planned: '준비', hold: '보류', done: '완료' };
  views.projects = function () {
    if (ui.projectId) { const p = st().projects.find(x => x.id === ui.projectId); if (p) return projectDetail(p); ui.projectId = null; }
    const all = st().projects, f = ui.projFilter;
    const list = all.filter(p => f === 'all' || p.type === f).sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.end || '').localeCompare(b.end || ''));
    return `<div class="page"><div class="phead"><div><h1>Projects</h1><p>회사 업무와 개인 프로젝트를 나눠서</p></div><button class="btn btn--primary btn--sm" data-act="proj-new">새 프로젝트</button></div>
      ${seg('proj-filter', f, [['all', '전체 ' + all.length], ['work', '회사 ' + all.filter(p => p.type === 'work').length], ['personal', '개인 ' + all.filter(p => p.type === 'personal').length]])}
      ${list.length ? `<div class="pgrid">${list.map(p => { const pr = D.projectProgress(p), nm = p.milestones.find(m => !m.done); const dd = p.end ? Math.round((D.parseD(p.end) - D.parseD(T())) / 864e5) : null;
        return `<button class="pcard cat" data-cat="${p.cat || (p.type === 'work' ? 'work' : 'biz')}" data-act="proj-open" data-id="${p.id}">
          <div class="row between"><span class="badge ${p.type === 'work' ? '' : 'info'}">${p.type === 'work' ? '회사' : '개인'}</span><span class="badge ${p.status === 'done' ? 'ok' : p.status === 'hold' ? 'warn' : ''}">${STATUS[p.status]}</span></div>
          <h3>${esc(p.title)}</h3><p>${esc(p.goal)}</p>
          <div class="bar" style="--v:${pr}%"><div><span>진행률</span><b>${pr}%</b></div><i></i></div>
          <p class="muted">${nm ? `다음 마일스톤 · ${esc(nm.title)} (${shortDate(nm.due)})` : '마일스톤을 모두 지났어요'}${dd != null && p.status !== 'done' ? ` · D${dd >= 0 ? '-' + dd : '+' + (-dd)}` : ''}</p></button>`; }).join('')}</div>`
        : emptyBox('프로젝트가 없어요', '목표 · 기간 · 마일스톤을 정하고 태스크를 오늘 시간표로 바로 옮겨 보세요.', 'proj-new', '새 프로젝트')}</div>`;
  };
  function projectDetail(p) {
    const pr = D.projectProgress(p);
    return `<div class="page"><div class="back"><button class="link" data-act="proj-back">← 프로젝트 목록</button></div>
      <div class="phead"><div><span class="badge ${p.type === 'work' ? '' : 'info'}">${p.type === 'work' ? '회사' : '개인'}</span><h1 style="margin-top:8px">${esc(p.title)}</h1><p>${esc(p.goal)}</p></div><button class="btn btn--line btn--sm" data-act="proj-edit" data-id="${p.id}">정보 고치기</button></div>
      <div class="cols"><div class="flow">
        <section class="sec"><header><h2>세부 태스크</h2><span class="meta num">${p.tasks.filter(t => t.done).length}/${p.tasks.length}</span></header>
          <form class="memo-in" data-form="task" data-p="${p.id}"><input class="inp" name="t" placeholder="새 태스크" aria-label="새 태스크" autocomplete="off"><button class="btn btn--tint">추가</button></form>
          <div>${p.tasks.map(t => `<div class="ms" data-done="${t.done}"><button class="chk" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.title)} 완료" data-act="task-toggle" data-p="${p.id}" data-id="${t.id}"></button><div><b>${esc(t.title)}</b><br><small>${t.est ? '예상 ' + fmtDur(t.est) : ''}${t.doneAt ? ' · ' + esc(t.doneAt) + ' 완료' : ''}</small></div>
            <div class="row">${t.done ? '' : `<button class="btn btn--line btn--sm" data-act="task-today" data-p="${p.id}" data-id="${t.id}">오늘 시간표에</button>`}<button class="ibtn" data-act="task-del" data-p="${p.id}" data-id="${t.id}" aria-label="태스크 지우기">${ICON.close}</button></div></div>`).join('') || '<p class="muted">태스크를 더해 보세요.</p>'}</div></section>
        <section class="sec"><header><h2>마일스톤</h2><button class="link" data-act="ms-new" data-p="${p.id}">추가</button></header>
          <div>${p.milestones.slice().sort((a, b) => a.due.localeCompare(b.due)).map(m => `<div class="ms" data-done="${m.done}"><button class="chk" role="checkbox" aria-checked="${m.done}" aria-label="${esc(m.title)} 달성" data-act="ms-toggle" data-p="${p.id}" data-id="${m.id}"></button><div><b>${esc(m.title)}</b><br><small>${esc(m.due)}${m.done ? ' · 달성' : ''}</small></div><button class="ibtn" data-act="ms-del" data-p="${p.id}" data-id="${m.id}" aria-label="마일스톤 지우기">${ICON.close}</button></div>`).join('') || '<p class="muted">중요한 지점을 마일스톤으로 정해 두세요.</p>'}</div></section>
        <section class="sec"><header><h2>기록</h2></header>
          <form class="memo-in" data-form="plog" data-p="${p.id}"><input class="inp" name="t" placeholder="진행 상황, 결정, 배운 점" aria-label="프로젝트 기록" autocomplete="off"><button class="btn btn--tint">기록</button></form>
          <div>${p.logs.slice().reverse().map(l => `<div class="memo"><time>${shortDate(l.date)}</time><span>${esc(l.text)}</span><span></span></div>`).join('')}</div></section>
      </div>
      <aside class="aside stack">
        <div class="kcard stack-sm"><span class="lbl">진행</span><div class="sum"><span class="big num" style="border:0;padding:0">${pr}<u>%</u></span><span>상태<b style="font-family:var(--font-kr)">${STATUS[p.status]}</b></span></div>
          <p class="muted num">${esc(p.start || '')} – ${esc(p.end || '')}</p><p class="muted">태스크와 마일스톤 완료 비율로 계산해요.</p></div>
        <div class="kcard stack-sm"><div class="row between"><span class="lbl">핵심 성과 지표</span><button class="link" data-act="kpi-new" data-p="${p.id}">추가</button></div>
          ${p.kpis.map(k => `<div class="stack-sm" style="gap:6px"><div class="bar" style="--v:${Math.min(100, k.current / (k.target || 1) * 100)}%"><div><span>${esc(k.name)}</span><b>${k.current.toLocaleString('ko-KR')} / ${k.target.toLocaleString('ko-KR')}${esc(k.unit)}</b></div><i></i></div>
            <div class="row"><button class="btn btn--line btn--sm" data-act="kpi-step" data-p="${p.id}" data-id="${k.id}" data-n="-1" aria-label="${esc(k.name)} 1 줄이기">−1</button><button class="btn btn--line btn--sm" data-act="kpi-step" data-p="${p.id}" data-id="${k.id}" data-n="1" aria-label="${esc(k.name)} 1 늘리기">+1</button><button class="btn btn--ghost btn--sm" data-act="kpi-edit" data-p="${p.id}" data-id="${k.id}">고치기</button></div></div>`).join('') || '<p class="muted">숫자로 확인할 성과를 정해 두세요.</p>'}</div>
      </aside></div></div>`;
  }
  function projSheet(id) {
    const p = id ? st().projects.find(x => x.id === id) : { type: 'work', title: '', goal: '', start: T(), end: D.addDays(T(), 60), status: 'active' };
    formSheet(id ? '프로젝트 정보' : '새 프로젝트', '', `
      <div class="fld"><span class="lbl">구분</span><div class="seg" id="pj-type">${[['work', '회사 업무'], ['personal', '개인 프로젝트']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${p.type === v}">${l}</button>`).join('')}</div></div>
      ${field('pj-t', '이름', p.title, { name: 'title', req: true, af: true })}${field('pj-g', '목표', p.goal, { area: true, name: 'goal', rows: 2 })}
      <div class="two">${field('pj-s', '시작', p.start, { type: 'date', name: 'start' })}${field('pj-e', '마감', p.end, { type: 'date', name: 'end' })}</div>
      <div class="fld"><label for="pj-st">진행 상태</label><select class="inp" id="pj-st" name="status">${Object.entries(STATUS).map(([v, l]) => `<option value="${v}" ${p.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`, '저장', (fm, el) => {
      const type = $('#pj-type [aria-pressed=true]', el).dataset.v;
      const o = { type, title: fm.title.value.trim(), goal: fm.goal.value.trim(), start: fm.start.value, end: fm.end.value, status: fm.status.value, cat: type === 'work' ? 'work' : 'biz' };
      commit(s => { if (id) Object.assign(p, o); else { const np = Object.assign({ id: D.uid('p'), milestones: [], tasks: [], kpis: [], logs: [] }, o); s.projects.push(np); ui.projectId = np.id; } });
    }, id ? `<button type="button" class="btn btn--danger" id="pj-del">삭제</button>` : '');
    $$('#pj-type button').forEach(b => b.addEventListener('click', () => $$('#pj-type button').forEach(x => x.setAttribute('aria-pressed', x === b))));
    if (id) $('#pj-del').addEventListener('click', () => { closeSheet(); confirmBox('프로젝트 삭제', `'${p.title}'와 태스크 · 기록을 모두 지워요.`, '삭제', () => { const b = snapshot(); ui.projectId = null; commit(s => { s.projects = s.projects.filter(x => x.id !== id); }); toast('프로젝트를 지웠어요', () => restore(b)); }, true); });
  }
  const proj = el => st().projects.find(p => p.id === el.dataset.p);
  function freeSlot(day, len) {
    const s = st().settings; let m = Math.max(D.toMin(s.dayStart), Math.ceil(D.nowMin() / 15) * 15);
    const evs = day.events.filter(e => !e.cx).sort((a, b) => D.toMin(a.start) - D.toMin(b.start));
    for (const e of evs) { if (D.toMin(e.start) - m >= len) break; m = Math.max(m, D.toMin(e.end)); }
    return Math.min(m, 1440 - len);
  }
  Object.assign(acts, {
    'proj-filter': el => { ui.projFilter = el.dataset.v; render(); },
    'proj-new': () => projSheet(null), 'proj-edit': el => projSheet(el.dataset.id),
    'proj-open': el => { ui.projectId = el.dataset.id; render.keepScroll = false; render(); },
    'proj-back': () => { ui.projectId = null; render.keepScroll = false; render(); },
    'task-toggle': el => { const p = proj(el), t = p.tasks.find(x => x.id === el.dataset.id); t.done = !t.done; t.doneAt = t.done ? T() : null; S.save(); if (t.done) { pop(el); toast(cheer()); setTimeout(render, 360); } else render(); },
    'task-del': el => { const b = snapshot(); commit(() => { const p = proj(el); p.tasks = p.tasks.filter(x => x.id !== el.dataset.id); }); toast('태스크를 지웠어요', () => restore(b)); },
    'task-today': el => {
      const p = proj(el), t = p.tasks.find(x => x.id === el.dataset.id), day = D.getDay(T()), len = t.est || 30;
      const m = freeSlot(day, len);
      const before = snapshot();
      commit(() => { day.events.push(D.eventFrom({ title: t.title, start: D.fromMin(m), end: D.fromMin(m + len), cat: p.cat || (p.type === 'work' ? 'work' : 'biz'), pri: 1, memo: p.title }, { t: 'project', ref: p.id, task: t.id })); D.sortEv(day.events); });
      toast(`오늘 ${D.fromMin(m)}에 넣었어요`, () => restore(before));
    },
    'ms-new': el => { const p = proj(el); formSheet('마일스톤 추가', p.title, `${field('ms-t', '이름', '', { name: 'title', req: true, af: true })}${field('ms-d', '목표 날짜', D.addDays(T(), 14), { type: 'date', name: 'due' })}`, '추가', fm => commit(() => p.milestones.push({ id: D.uid('m'), title: fm.title.value.trim(), due: fm.due.value || T(), done: false, doneAt: null }))); },
    'ms-toggle': el => { const p = proj(el), m = p.milestones.find(x => x.id === el.dataset.id); m.done = !m.done; m.doneAt = m.done ? T() : null; S.save(); if (m.done) { pop(el); toast(`마일스톤 달성 · ${m.title}`); setTimeout(render, 360); } else render(); },
    'ms-del': el => { const b = snapshot(); commit(() => { const p = proj(el); p.milestones = p.milestones.filter(x => x.id !== el.dataset.id); }); toast('마일스톤을 지웠어요', () => restore(b)); },
    'kpi-new': el => kpiSheet(proj(el), null), 'kpi-edit': el => kpiSheet(proj(el), el.dataset.id),
    'kpi-step': el => commit(() => { const k = proj(el).kpis.find(x => x.id === el.dataset.id); k.current = Math.max(0, k.current + +el.dataset.n); })
  });
  function kpiSheet(p, id) {
    const k = id ? p.kpis.find(x => x.id === id) : { name: '', unit: '', target: 10, current: 0 };
    formSheet(id ? '지표 고치기' : '지표 추가', p.title, `${field('kp-n', '이름', k.name, { name: 'name', req: true, af: true })}<div class="three">${field('kp-c', '현재', k.current, { type: 'number', name: 'current', num: true })}${field('kp-t', '목표', k.target, { type: 'number', name: 'target', num: true })}${field('kp-u', '단위', k.unit, { name: 'unit', ph: '건' })}</div>`, '저장', fm => {
      const o = { name: fm.name.value.trim(), current: +fm.current.value || 0, target: +fm.target.value || 1, unit: fm.unit.value.trim() };
      commit(() => { if (id) Object.assign(k, o); else p.kpis.push(Object.assign({ id: D.uid('k') }, o)); });
    }, id ? `<button type="button" class="btn btn--danger" id="kp-del">삭제</button>` : '');
    if (id) $('#kp-del').addEventListener('click', () => { closeSheet(); commit(() => { p.kpis = p.kpis.filter(x => x.id !== id); }); });
  }
  forms.task = f => { const t = f.t.value.trim(); if (!t) return; const p = st().projects.find(x => x.id === f.dataset.p); commit(() => p.tasks.push({ id: D.uid('t'), title: t, est: 30, done: false, doneAt: null })); const i = $('[data-form=task] input'); if (i) i.focus(); };
  forms.plog = f => { const t = f.t.value.trim(); if (!t) return; const p = st().projects.find(x => x.id === f.dataset.p); commit(() => p.logs.push({ id: D.uid('l'), date: T(), text: t })); };

  /* =====================================================================
     Growth · 독서 · 통찰
     ===================================================================== */
  views.growth = function () {
    const g = st().growth, t = ui.growthTab;
    const totMin = g.books.reduce((a, b) => a + (b.log || []).reduce((x, l) => x + (l.min || 0), 0), 0);
    const totPages = g.books.reduce((a, b) => a + (b.read || 0), 0);
    return `<div class="page"><div class="phead"><div><h1>Growth</h1><p>독서 · 학습 · 통찰. 조금씩 쌓이는 생각들</p></div></div>
      <div class="kpis k4"><div class="kpi"><span>누적 독서 시간</span><b class="num">${fmtH(totMin)}<small>시간</small></b></div><div class="kpi"><span>누적 읽은 쪽</span><b class="num">${totPages.toLocaleString('ko-KR')}<small>쪽</small></b></div><div class="kpi"><span>다 읽은 책</span><b class="num">${g.books.filter(b => b.status === 'done').length}<small>권</small></b></div><div class="kpi"><span>통찰 기록</span><b class="num">${g.insights.length}<small>개</small></b></div></div>
      ${tabs('growth-tab', t, [['books', '독서', g.books.length], ['insights', '통찰', g.insights.length]])}
      ${t === 'books' ? `<section class="sec"><header><h2>책</h2><button class="btn btn--primary btn--sm" data-act="book-new">책 추가</button></header>
        ${g.books.length ? `<div class="pgrid">${g.books.slice().sort((a, b) => (a.status === 'done') - (b.status === 'done')).map(b => { const pct = b.pages ? Math.round(b.read / b.pages * 100) : 0; const mins = (b.log || []).reduce((x, l) => x + (l.min || 0), 0);
          return `<div class="pcard cat" data-cat="growth" style="cursor:default"><div class="row between"><span class="badge ${b.status === 'done' ? 'ok' : 'info'}">${b.status === 'done' ? '다 읽음' : '읽는 중'}</span><button class="link" data-act="book-edit" data-id="${b.id}">고치기</button></div>
            <h3>${esc(b.title)}</h3><p>${esc(b.author)}</p><div class="bar" style="--v:${pct}%"><div><span>${b.read}/${b.pages}쪽</span><b>${pct}%</b></div><i></i></div>
            <p class="muted">누적 ${fmtDur(mins)}</p>${b.status === 'done' ? '' : `<button class="btn btn--tint btn--sm" data-act="book-log" data-id="${b.id}">오늘 읽은 만큼 기록</button>`}</div>`; }).join('')}</div>`
          : emptyBox('읽고 있는 책을 더해 보세요', '쪽수와 시간을 기록하면 누적 독서량이 쌓여요.', 'book-new', '책 추가')}</section>`
      : `<section class="sec"><header><h2>오늘 얻은 통찰</h2></header>
        <form class="memo-in" data-form="insight"><input class="inp" name="t" placeholder="새롭게 깨달은 것" aria-label="통찰" autocomplete="off"><button class="btn btn--tint">기록</button></form>
        ${g.insights.length ? `<div>${g.insights.map(i => `<article class="entry"><div class="hd"><time>${dateLabel(i.date)}</time><button class="x link" data-act="insight-del" data-id="${i.id}">지우기</button></div><p style="color:var(--color-text-1);font-size:16px">${esc(i.text)}</p>${i.tag ? `<span class="badge" data-pt="3">${esc(i.tag)}</span>` : ''}</article>`).join('')}</div>`
          : emptyBox('아직 통찰 기록이 없어요', '회의 · 독서 · 대화에서 얻은 생각을 한 줄로 남겨 보세요.')}</section>`}</div>`;
  };
  function bookSheet(id) {
    const b = id ? st().growth.books.find(x => x.id === id) : { title: '', author: '', pages: 300, read: 0, status: 'reading' };
    formSheet(id ? '책 정보' : '책 추가', '', `${field('bk-t', '제목', b.title, { name: 'title', req: true, af: true })}${field('bk-a', '지은이', b.author, { name: 'author' })}
      <div class="two">${field('bk-p', '전체 쪽수', b.pages, { type: 'number', name: 'pages', num: true })}${field('bk-r', '읽은 쪽', b.read, { type: 'number', name: 'read', num: true })}</div>`, '저장', fm => {
      const o = { title: fm.title.value.trim(), author: fm.author.value.trim(), pages: +fm.pages.value || 0, read: Math.min(+fm.read.value || 0, +fm.pages.value || 1e9) };
      o.status = o.pages && o.read >= o.pages ? 'done' : 'reading';
      commit(s => { if (id) { Object.assign(b, o); if (o.status === 'done' && !b.finishedAt) b.finishedAt = T(); } else s.growth.books.push(Object.assign({ id: D.uid('b'), startedAt: T(), log: [] }, o)); });
    }, id ? `<button type="button" class="btn btn--danger" id="bk-del">삭제</button>` : '');
    if (id) $('#bk-del').addEventListener('click', () => { const s0 = snapshot(); closeSheet(); commit(s => { s.growth.books = s.growth.books.filter(x => x.id !== id); }); toast('책을 지웠어요', () => restore(s0)); });
  }
  Object.assign(acts, {
    'growth-tab': el => { ui.growthTab = el.dataset.v; render(); },
    'book-new': () => bookSheet(null), 'book-edit': el => bookSheet(el.dataset.id),
    'book-log': el => {
      const b = st().growth.books.find(x => x.id === el.dataset.id);
      formSheet('독서 기록', b.title, `<div class="two">${field('bl-m', '읽은 시간(분)', 30, { type: 'number', name: 'min', num: true })}${field('bl-p', '읽은 쪽 수', 20, { type: 'number', name: 'pages', num: true })}</div><p class="muted">지금 ${b.read}/${b.pages}쪽. 기록하면 '독서' 습관도 함께 체크돼요.</p>`, '기록', fm => {
        const min = +fm.min.value || 0, pages = +fm.pages.value || 0;
        commit(() => { (b.log = b.log || []).push({ date: T(), min, pages }); b.read = Math.min(b.pages || 1e9, b.read + pages); if (b.pages && b.read >= b.pages) { b.status = 'done'; b.finishedAt = T(); } markHabit('독서'); });
        toast(b.status === 'done' ? `'${b.title}'을(를) 다 읽었어요` : `${min}분 · ${pages}쪽 쌓였어요`);
      });
    },
    'insight-del': el => { const s0 = snapshot(); commit(s => { s.growth.insights = s.growth.insights.filter(x => x.id !== el.dataset.id); }); toast('지웠어요', () => restore(s0)); }
  });
  forms.insight = f => { const t = f.t.value.trim(); if (!t) return; commit(s => s.growth.insights.unshift({ id: D.uid('i'), date: T(), text: t, tag: '' })); };

  /* =====================================================================
     Life · 습관 · 건강 · 가정
     ===================================================================== */
  function streak(hid) { let n = 0, k = T(); const days = st().days; if (!(days[k] && days[k].habits[hid])) k = D.addDays(k, -1); while (days[k] && days[k].habits[hid]) { n++; k = D.addDays(k, -1); } return n; }
  views.life = function () {
    const t = ui.lifeTab;
    return `<div class="page"><div class="phead"><div><h1>Life</h1><p>습관 · 건강 · 가정생활</p></div></div>
      ${tabs('life-tab', t, [['habits', '습관'], ['health', '건강'], ['family', '가정']])}
      ${t === 'habits' ? lifeHabits() : t === 'health' ? lifeHealth() : lifeFamily()}</div>`;
  };
  function lifeHabits() {
    const s = st(), hs = s.habits, days = s.days, today = D.getDay(T());
    const last14 = [...Array(14)].map((_, i) => D.addDays(T(), i - 13));
    // 12주 히트맵: 그날 지킨 습관 비율
    const ws = D.weekStart(D.addDays(T(), -77));
    const cells = [...Array(84)].map((_, i) => { const k = D.addDays(ws, i); const d = days[k]; const act = hs.filter(h => h.active); const n = d ? act.filter(h => d.habits[h.id]).length : 0; const r = act.length ? n / act.length : 0; return { k, l: k > T() ? -1 : r === 0 ? 0 : r < 0.4 ? 1 : r < 0.75 ? 2 : 3 }; });
    return `<div class="cols"><section class="sec"><header><h2>습관</h2><button class="btn btn--primary btn--sm" data-act="habit-new">습관 추가</button></header>
      ${hs.length ? `<div>${hs.map(h => `<div class="hrow cat" data-cat="${h.cat}"><div><b>${esc(h.name)}</b><br><span class="muted">${streak(h.id) ? streak(h.id) + '일째 이어 가는 중' : '오늘부터 다시'}</span></div>
        <div class="hstrip" aria-label="최근 14일">${last14.map(k => `<i data-on="${!!(days[k] && days[k].habits[h.id])}" title="${k}"></i>`).join('')}</div>
        <div class="row" style="flex-wrap:nowrap"><button class="chk" role="checkbox" aria-checked="${!!today.habits[h.id]}" aria-label="오늘 ${esc(h.name)}" data-act="habit" data-id="${h.id}"></button><button class="ibtn" data-act="habit-edit" data-id="${h.id}" aria-label="고치기">${ICON.more}</button></div></div>`).join('')}</div>`
        : emptyBox('습관을 더해 보세요', '성경 통독 · 운동 · 독서처럼 매일 지키고 싶은 것들.', 'habit-new', '습관 추가')}
      </section>
      <aside class="aside stack"><div class="kcard stack-sm"><span class="lbl">습관 실천 캘린더 · 12주</span>
        <div class="heat-h">${['월', '화', '수', '목', '금', '토', '일'].map(w => `<span>${w}</span>`).join('')}</div>
        <div class="heat" style="grid-auto-flow:row">${cells.map(c => `<i data-l="${Math.max(0, c.l)}" ${c.l < 0 ? 'data-out="true"' : ''} title="${c.k}"></i>`).join('')}</div>
        <p class="muted">진할수록 그날 더 많은 습관을 지켰어요. 빈 날은 비워 둘 뿐, 점수를 깎지 않아요.</p></div></aside></div>`;
  }
  function habitSheet(id) {
    const h = id ? st().habits.find(x => x.id === id) : { name: '', cat: 'health', active: true };
    formSheet(id ? '습관 고치기' : '습관 추가', '', `${field('hb-n', '이름', h.name, { name: 'name', req: true, af: true, ph: '예: 물 2리터' })}
      <div class="fld"><span class="lbl">영역</span><div class="catpick" id="hb-cat">${D.CATS.map(c => `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${h.cat === c.id}"><i class="dot"></i>${c.label}</button>`).join('')}</div></div>
      ${id ? `<div class="row"><button type="button" class="sw" role="switch" id="hb-on" aria-checked="${h.active}" aria-label="오늘 화면에 보이기"></button><span class="muted">Today에 보이기</span></div>` : ''}`, '저장', (fm, el) => {
      const cat = $('#hb-cat [aria-pressed=true]', el).dataset.cat;
      const on = $('#hb-on', el);
      commit(s => { if (id) Object.assign(h, { name: fm.name.value.trim(), cat, active: on.getAttribute('aria-checked') === 'true' }); else s.habits.push({ id: D.uid('h'), name: fm.name.value.trim(), cat, active: true, createdAt: T() }); });
    }, id ? `<button type="button" class="btn btn--danger" id="hb-del">삭제</button>` : '');
    $$('#hb-cat button').forEach(b => b.addEventListener('click', () => $$('#hb-cat button').forEach(x => x.setAttribute('aria-pressed', x === b))));
    const on = $('#hb-on'); if (on) on.addEventListener('click', () => on.setAttribute('aria-checked', on.getAttribute('aria-checked') !== 'true'));
    if (id) $('#hb-del').addEventListener('click', () => { const s0 = snapshot(); closeSheet(); commit(s => { s.habits = s.habits.filter(x => x.id !== id); }); toast('습관을 지웠어요', () => restore(s0)); });
  }
  function lifeHealth() {
    const hl = st().life.health, h = hl[T()] || {};
    const last = [...Array(14)].map((_, i) => D.addDays(T(), i - 13));
    const maxEx = Math.max(60, ...last.map(k => (hl[k] || {}).exMin || 0));
    const sl = last.map(k => (hl[k] || {}).sleep).filter(Boolean);
    const exDays = last.filter(k => (hl[k] || {}).exMin).length;
    return `<div class="cols"><div class="flow">
      <section class="sec"><header><h2>오늘 기록</h2><span class="meta">${dateLabel(T())}</span></header>
        <form class="kcard form" data-form="health"><div class="three">${field('he-s', '수면(시간)', h.sleep || '', { type: 'number', name: 'sleep', num: true, ph: '7' })}${field('he-m', '운동(분)', h.exMin || '', { type: 'number', name: 'exMin', num: true, ph: '30' })}${field('he-t', '운동 종류', h.exType || '', { name: 'exType', ph: '러닝' })}</div>
          <button class="btn btn--primary">저장</button></form></section>
      <section class="sec"><header><h2>운동 · 최근 14일</h2><span class="meta">${exDays}일 운동</span></header>
        <div class="vbars" style="--n:14">${last.map(k => { const v = (hl[k] || {}).exMin || 0; return `<div><b>${v || ''}</b><span class="col"><i data-z="${!v}" style="height:${Math.max(2, v / maxEx * 100)}%;background:${v ? 'var(--cat-health)' : ''}"></i></span><span class="l">${D.parseD(k).getDate()}</span></div>`; }).join('')}</div></section>
      <section class="sec"><header><h2>수면 · 최근 14일</h2><span class="meta">평균 ${sl.length ? (sl.reduce((a, b) => a + b, 0) / sl.length).toFixed(1) : '–'}시간</span></header>
        <div class="vbars" style="--n:14">${last.map(k => { const v = (hl[k] || {}).sleep || 0; return `<div><b>${v || ''}</b><span class="col"><i data-z="${!v}" style="height:${Math.max(2, v / 10 * 100)}%;background:${v ? 'var(--cat-rest)' : ''}"></i></span><span class="l">${D.parseD(k).getDate()}</span></div>`; }).join('')}</div></section>
      </div><aside class="aside"><p class="note">운동 분을 저장하면 '운동' 습관이 함께 체크돼요. 숫자는 흐름을 보려는 것이지 평가하려는 것이 아니에요.</p></aside></div>`;
  }
  function lifeFamily() {
    const list = st().life.family.slice().sort((a, b) => b.date.localeCompare(a.date));
    const kinds = ['대화', '데이트', '가족', '섬김', '기념일'];
    return `<section class="sec"><header><h2>가정 · 배우자와의 시간</h2><span class="meta">이번 달 ${list.filter(f => f.date.slice(0, 7) === T().slice(0, 7)).length}번</span></header>
      <form class="stack-sm" data-form="family"><div class="chips" id="fam-kind" role="group" aria-label="기록 종류">${kinds.map((k, i) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${i === 0}">${k}</button>`).join('')}</div>
        <div class="memo-in"><input class="inp" name="t" placeholder="함께한 시간, 나눈 이야기" aria-label="가정 기록" autocomplete="off"><button class="btn btn--tint">기록</button></div></form>
      ${list.length ? `<div>${list.map(f => `<div class="memo"><time>${shortDate(f.date)}</time><span><span class="badge" data-pt="5" style="margin-right:6px">${esc(f.kind)}</span>${esc(f.text)}</span><button class="x" data-act="fam-del" data-id="${f.id}" aria-label="지우기">${ICON.close.replace('ico24', 'ico24" style="width:16px;height:16px')}</button></div>`).join('')}</div>` : emptyBox('함께한 시간을 남겨 보세요', '배우자와의 대화 · 데이트 · 가족 행사를 짧게 기록해요.')}
    </section>`;
  }
  Object.assign(acts, {
    'life-tab': el => { ui.lifeTab = el.dataset.v; render(); },
    'habit-new': () => habitSheet(null), 'habit-edit': el => habitSheet(el.dataset.id),
    'fam-del': el => { const s0 = snapshot(); commit(s => { s.life.family = s.life.family.filter(x => x.id !== el.dataset.id); }); toast('지웠어요', () => restore(s0)); }
  });
  document.addEventListener('click', e => { const b = e.target.closest('#fam-kind button'); if (b) $$('#fam-kind button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  forms.family = f => { const t = f.t.value.trim(); if (!t) return; const k = $('#fam-kind [aria-pressed=true]').dataset.k; commit(s => s.life.family.push({ id: D.uid('f'), date: T(), kind: k, text: t })); };
  forms.health = f => { const o = { sleep: +f.sleep.value || null, exMin: +f.exMin.value || 0, exType: f.exType.value.trim() }; commit(s => { s.life.health[T()] = Object.assign({}, s.life.health[T()] || {}, o); if (o.exMin) markHabit('운동'); }); toast('오늘 건강 기록을 저장했어요'); };

  /* =====================================================================
     Report · 주간 · 월간 · 연간
     ===================================================================== */
  function range(mode, anchor) {
    if (mode === 'week') { const a = D.weekStart(anchor); return [a, D.addDays(a, 6)]; }
    const d = D.parseD(anchor);
    if (mode === 'month') { const a = new Date(d.getFullYear(), d.getMonth(), 1), b = new Date(d.getFullYear(), d.getMonth() + 1, 0); return [D.dkey(a), D.dkey(b)]; }
    return [d.getFullYear() + '-01-01', d.getFullYear() + '-12-31'];
  }
  function shift(mode, anchor, n) { if (mode === 'week') return D.addDays(anchor, 7 * n); const d = D.parseD(anchor); if (mode === 'month') return D.dkey(new Date(d.getFullYear(), d.getMonth() + n, 1)); return D.dkey(new Date(d.getFullYear() + n, 0, 1)); }
  views.report = function () {
    const mode = ui.reportMode, anchor = ui.reportAnchor;
    const [a, b0] = range(mode, anchor), b = b0 > T() ? T() : b0;
    const [pa, pb] = range(mode, shift(mode, anchor, -1));
    const r = D.rangeStats(a, b), p = D.rangeStats(pa, pb > T() ? T() : pb);
    const label = mode === 'week' ? `${shortDate(a)} – ${shortDate(b0)}` : mode === 'month' ? `${D.parseD(a).getFullYear()}년 ${D.parseD(a).getMonth() + 1}월` : `${D.parseD(a).getFullYear()}년`;
    const diff = (x, y, unit = '') => x == null || y == null ? '' : `<em>지난 기간 ${x - y >= 0 ? '+' : ''}${(Math.round((x - y) * 10) / 10).toLocaleString('ko-KR')}${unit}</em>`;
    const sleepAvg = arr => arr.length ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length * 10) / 10 : null;
    // 막대: 주간 = 날짜별, 월간 = 날짜별, 연간 = 월별
    let bars;
    if (mode === 'year') bars = [...Array(12)].map((_, m) => { const ds = r.days.filter(d => +d.date.slice(5, 7) === m + 1); const pl = ds.reduce((x, d) => x + d.planned, 0), dn = ds.reduce((x, d) => x + d.done, 0); return { l: (m + 1) + '월', v: pl ? Math.round(dn / pl * 100) : null }; });
    else bars = r.days.map(d => ({ l: mode === 'week' ? D.WEEKDAYS[D.parseD(d.date).getDay()] : String(D.parseD(d.date).getDate()), v: d.rate }));
    const hs = st().habits.filter(h => h.active), nDays = r.days.length;
    const wk = mode === 'week' ? (st().weeks[D.addDays(a, 7)] || st().weeks[D.weekStart(D.addDays(a, 7))] || { nextGoals: [] }) : null;
    const mk = a.slice(0, 7);
    const projs = st().projects.filter(p => p.status !== 'done');
    const summary = ruleSummary(r, p, mode);
    return `<div class="page"><div class="phead"><div><h1>Report</h1><p>기록에서 자동으로 만들어진 리포트</p></div>${seg('rep-mode', mode, [['week', '주간'], ['month', '월간'], ['year', '연간']])}</div>
      <div class="row between pnav"><button class="ibtn" data-act="rep-shift" data-n="-1" aria-label="이전">${ICON.left}</button><b style="font-size:17px">${label}</b><button class="ibtn" data-act="rep-shift" data-n="1" ${b0 >= T() ? 'disabled' : ''} aria-label="다음">${ICON.right}</button></div>
      <div class="kpis k4">
        <div class="kpi"><span>계획 실행률</span><b class="num">${r.rate == null ? '–' : r.rate}<small>%</small></b>${diff(r.rate, p.rate, '%p')}</div>
        <div class="kpi"><span>실행 시간</span><b class="num">${fmtH(r.done)}<small>시간</small></b><em>계획 ${fmtH(r.planned)}시간</em></div>
        <div class="kpi"><span>완료한 일</span><b class="num">${r.tasks}<small>건</small></b>${diff(r.tasks, p.tasks, '건')}</div>
        <div class="kpi"><span>집중 시간</span><b class="num">${fmtH(r.focus)}<small>시간</small></b>${diff(Math.round(r.focus / 6) / 10, Math.round(p.focus / 6) / 10, '시간')}</div>
        <div class="kpi"><span>성경 통독</span><b class="num">${r.chapters}<small>장</small></b><em>묵상 ${r.devotions}번</em></div>
        <div class="kpi"><span>독서</span><b class="num">${fmtH(r.readMin)}<small>시간</small></b><em>${r.readPages}쪽</em></div>
        <div class="kpi"><span>운동</span><b class="num">${r.exCount}<small>회</small></b><em>${fmtDur(r.exMin)}</em></div>
        <div class="kpi"><span>평균 수면</span><b class="num">${sleepAvg(r.sleep) ?? '–'}<small>시간</small></b>${diff(sleepAvg(r.sleep), sleepAvg(p.sleep), '시간')}</div>
      </div>
      <div class="mcard"><div class="row between"><h3>이 기간 한눈에</h3><span class="badge">규칙 기반 요약</span></div>${summary.map(t => `<p style="font-size:15px;color:var(--color-text-2);line-height:1.6">${t}</p>`).join('')}<p class="muted">AI 분석이 아니라 기록된 숫자로 만든 문장이에요. AI 회고 분석은 Phase 3에서 연결해요.</p></div>
      <div class="grid2">
        <section class="sec kcard"><header><h2>영역별 시간 · 계획 대비 실제</h2></header><div class="legend"><span><i class="p"></i>계획</span><span><i class="a"></i>실제</span></div><div class="hbars">${catBars(r.cat, r.planned)}</div></section>
        <section class="sec kcard"><header><h2>${mode === 'year' ? '월별' : '날짜별'} 실행률</h2><span class="meta">%</span></header>
          <div class="vbars" style="--n:${bars.length};${bars.length > 14 ? 'gap:2px' : ''}">${bars.map(x => `<div><b>${bars.length <= 14 && x.v != null ? x.v : ''}</b><span class="col"><i data-z="${x.v == null}" style="height:${Math.max(2, x.v || 0)}%"></i></span><span class="l">${bars.length > 14 && +x.l % 5 !== 1 && mode !== 'year' ? '' : x.l}</span></div>`).join('')}</div></section>
      </div>
      <div class="grid2">
        <section class="sec kcard"><header><h2>마음 상태의 흐름</h2></header>${r.moods.length ? `<div class="moods">${r.moods.slice(-21).map(m => `<span class="badge" title="${m.date}">${shortDate(m.date)} ${esc(m.mood)}</span>`).join('')}</div><p class="muted">${moodTop(r.moods)}</p>` : '<p class="muted">마음 기록이 없어요.</p>'}</section>
        <section class="sec kcard"><header><h2>습관 실천</h2><span class="meta">${nDays}일 중</span></header>${hs.length ? hs.map(h => `<div class="bar cat" data-cat="${h.cat}" style="--v:${(r.habits[h.id] || 0) / nDays * 100}%"><div><span>${esc(h.name)}</span><b>${r.habits[h.id] || 0}일</b></div><i></i></div>`).join('') : '<p class="muted">습관이 없어요.</p>'}</section>
      </div>
      <div class="grid2">
        <section class="sec kcard"><header><h2>프로젝트 진척도</h2></header>${projs.map(p => `<div class="bar" style="--v:${D.projectProgress(p)}%"><div><span>${esc(p.title)}</span><b>${D.projectProgress(p)}%</b></div><i></i></div>`).join('') || '<p class="muted">진행 중인 프로젝트가 없어요.</p>'}
          ${r.milestones.length ? `<div class="stack-sm" style="margin-top:8px"><span class="lbl">달성한 마일스톤</span>${r.milestones.map(m => `<p class="muted"><span class="num">${shortDate(m.date)}</span> ${esc(m.m)} · ${esc(m.p)}</p>`).join('')}</div>` : ''}</section>
        <section class="sec kcard"><header><h2>주요 성과 · 깨달음</h2></header>${highlights(a, b)}</section>
      </div>
      ${mode === 'week' ? `<section class="sec kcard"><header><h2>다음 주의 핵심 목표</h2><span class="meta">${shortDate(D.addDays(a, 7))} 주</span></header>
        <div class="goals">${[0, 1, 2].map(i => `<div class="goal"><span class="n" style="justify-self:center">${i + 1}</span><input data-bind="nextgoal" data-w="${D.addDays(a, 7)}" data-i="${i}" value="${esc((wk.nextGoals || [])[i] || '')}" placeholder="다음 주에 꼭 이룰 것" aria-label="다음 주 목표 ${i + 1}"></div>`).join('')}</div></section>` : ''}
      ${mode === 'month' ? `<section class="mcard"><h3>월별 회고 카드 · ${D.parseD(a).getMonth() + 1}월</h3>
        <p class="muted">실행률 ${r.rate ?? '–'}% · 통독 ${r.chapters}장 · 독서 ${fmtH(r.readMin)}시간 · 운동 ${r.exCount}회 · 회고 ${r.journals}번 · 감사 ${r.thanks}개</p>
        <textarea class="inp" data-bind="monthnote" data-m="${mk}" rows="4" placeholder="이번 달을 한 문단으로 돌아보면" aria-label="월간 회고">${esc((st().months[mk] || {}).note || '')}</textarea></section>` : ''}
    </div>`;
  };
  function moodTop(ms) { const c = {}; ms.forEach(m => c[m.mood] = (c[m.mood] || 0) + 1); const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2); return '가장 많았던 마음 · ' + top.map(([m, n]) => `${m} ${n}번`).join(', '); }
  function highlights(a, b) {
    const s = st(), out = [];
    for (let k = a; k <= b; k = D.addDays(k, 1)) { const j = s.days[k] && s.days[k].journal; if (j && (j.valuable || j.work)) out.push(`<p class="muted"><span class="num">${shortDate(k)}</span> ${esc(j.work || j.valuable)}</p>`); }
    s.growth.insights.filter(i => i.date >= a && i.date <= b).forEach(i => out.push(`<p class="muted"><span class="badge" data-pt="3">통찰</span> ${esc(i.text)}</p>`));
    return out.slice(0, 8).join('') || '<p class="muted">회고에 적은 성과와 통찰이 여기에 모여요.</p>';
  }
  function ruleSummary(r, p, mode) {
    const out = [], unit = { week: '지난주', month: '지난달', year: '지난해' }[mode];
    const top = Object.entries(r.cat).sort((a, b) => b[1].actual - a[1].actual)[0];
    if (top) out.push(`가장 많은 시간을 쓴 영역은 <b>${D.CAT[top[0]].label}</b>(${fmtH(top[1].actual)}시간)이에요.`);
    if (r.rate != null && p.rate != null) out.push(r.rate >= p.rate ? `계획 실행률이 ${unit}보다 ${r.rate - p.rate}%p 올랐어요. 좋은 흐름이에요.` : `실행률이 ${unit}보다 ${p.rate - r.rate}%p 낮아요. 계획을 조금 가볍게 잡아 보는 것도 방법이에요.`);
    const fam = r.cat.family ? r.cat.family.actual : 0, rest = r.cat.rest ? r.cat.rest.actual : 0;
    if (fam) out.push(`가정에 ${fmtH(fam)}시간, 쉼에 ${fmtH(rest)}시간을 썼어요.`);
    if (r.chapters) out.push(`성경을 ${r.chapters}장 읽었어요.`);
    const under = Object.entries(r.cat).filter(([, v]) => v.planned > 60 && v.actual / v.planned < 0.5).map(([c]) => D.CAT[c].label);
    if (under.length) out.push(`${under.join(' · ')}은(는) 계획의 절반이 안 됐어요. 시간을 다시 배치해 볼까요?`);
    return out.length ? out : ['아직 기록이 많지 않아요. 며칠만 쌓이면 흐름이 보여요.'];
  }
  Object.assign(acts, {
    'rep-mode': el => { ui.reportMode = el.dataset.v; ui.reportAnchor = T(); render(); },
    'rep-shift': el => { const n = shift(ui.reportMode, ui.reportAnchor, +el.dataset.n); ui.reportAnchor = n > T() ? T() : n; render(); }
  });
  binds.nextgoal = el => quiet(s => { const w = s.weeks[el.dataset.w] = s.weeks[el.dataset.w] || { nextGoals: [], note: '' }; w.nextGoals[+el.dataset.i] = el.value; });
  binds.monthnote = el => quiet(s => { (s.months[el.dataset.m] = s.months[el.dataset.m] || {}).note = el.value; });

  /* =====================================================================
     Settings (#prefs)
     ===================================================================== */
  // 앱 버전 = 서비스 워커가 쓰는 저장본 이름 (dbd-v3 → v3). 홈 화면 앱 · 브라우저에서만
  const SW_ON = 'serviceWorker' in navigator && !window.claude && (location.protocol === 'https:' || location.hostname === 'localhost');
  let appVer = '';
  function readAppVer(again) {
    if (!SW_ON || !window.caches) return;
    caches.keys().then(keys => {
      const k = keys.filter(x => /^dbd-v\d/.test(x)).pop();   // v236: 음식 DB · 글꼴 저장본(dbd-data)은 버전이 아니에요
      if (!k) { if (!again) navigator.serviceWorker.ready.then(() => readAppVer(true)); return; }   // 처음 설치 중이면 끝난 뒤 다시
      appVer = k.replace('dbd-', ''); const el = $('#app-ver'); if (el) el.textContent = '앱 버전 ' + appVer;
      const top = $('#top-ver'); if (top) { top.textContent = appVer; top.hidden = false; }   // 상단 '동기화됨 | v12'
    }).catch(() => { });
  }
  views.prefs = function () {
    const s = st(), set = s.settings;
    setTimeout(() => readAppVer());
    return `<div class="page"><div class="phead"><div><h1>Settings</h1><p>개인 설정 · 시간표 프리셋 · 데이터</p></div></div>
      <div class="grid2" style="align-items:start">
        <section class="sec kcard"><header><h2>기본</h2></header>
          <form class="form" data-form="prefs">
            ${field('pf-name', '부르는 이름', set.name, { name: 'name', ph: '이름' })}
            <div class="fld"><span class="lbl">화면 모드</span>${seg('theme', set.theme, [['system', '기기 따라'], ['light', '라이트'], ['dark', '다크']])}</div>
            <div class="two">${field('pf-ds', '하루 시작', set.dayStart, { type: 'time', name: 'dayStart' })}${field('pf-de', '하루 마감', set.dayEnd, { type: 'time', name: 'dayEnd' })}</div>
            <div class="fld"><span class="lbl">시간표 끌기 단위</span>${seg('snap', set.snap, [[5, '5분'], [10, '10분'], [15, '15분'], [30, '30분']])}</div>
            ${field('pf-bv', '성경 번역본 표기', set.bibleVersion, { name: 'bibleVersion' })}
            <button class="btn btn--primary">저장</button>
          </form></section>
        <section class="sec kcard"><header><h2>요일별 기본 프리셋</h2></header>
          <div class="row"><button class="sw" role="switch" aria-checked="${set.autoApplyPreset}" data-act="auto-preset" aria-label="새 날에 자동 적용"></button><span style="font-size:14px">새 날을 열면 요일 프리셋을 자동으로 채우기</span></div>
          ${[1, 2, 3, 4, 5, 6, 0].map(w => `<div class="row" style="flex-wrap:nowrap"><span class="lbl" style="width:44px">${D.WEEKDAYS[w]}요일</span><select class="inp" data-act-change="wd-preset" data-w="${w}" aria-label="${D.WEEKDAYS[w]}요일 프리셋"><option value="">비워 두기</option>${s.presets.map(p => `<option value="${p.id}" ${set.weekdayPreset[w] === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>`).join('')}
        </section>
      </div>
      <section class="sec"><header><h2>시간표 프리셋</h2><button class="btn btn--tint btn--sm" data-act="preset-new">새 프리셋</button></header>
        <div class="pgrid">${s.presets.map(p => { const tot = p.blocks.reduce((a, b) => a + D.toMin(b.end) - D.toMin(b.start), 0); const cats = {}; p.blocks.forEach(b => cats[b.cat] = (cats[b.cat] || 0) + D.toMin(b.end) - D.toMin(b.start));
          return `<button class="pcard" data-act="preset-edit" data-id="${p.id}"><div class="row between"><h3>${esc(p.name)}</h3>${p.builtin ? '<span class="badge">기본</span>' : '<span class="badge info">내 프리셋</span>'}</div>
            <p>${p.blocks.length}개 일정 · ${fmtH(tot)}시간 · ${esc(p.blocks[0] ? p.blocks[0].start : '')}–${esc(p.blocks.length ? p.blocks[p.blocks.length - 1].end : '')}</p>
            <div style="display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px">${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<i class="cat" data-cat="${c}" style="flex:${v};background:var(--c)"></i>`).join('')}</div></button>`; }).join('')}</div></section>
      <section class="sec"><header><h2>반복 일정</h2></header>${s.recurring.length ? `<div>${s.recurring.map(r => `<div class="lrow" style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div><b>${esc(r.title)}</b><p class="num">${r.start}–${r.end} · ${repText(r)}${r.until ? ' · ' + esc(r.until) + '까지' : ''}</p></div><button class="btn btn--danger btn--sm" data-act="rec-del" data-id="${r.id}">삭제</button></div>`).join('')}</div>` : '<p class="muted">일정을 만들 때 반복을 고르면 여기에 모여요.</p>'}</section>
      ${A.aiPrefs ? A.aiPrefs() : ''}
      <div class="grid2" style="align-items:start">
        <section class="sec kcard"><header><h2>동기화 · 백업</h2><span class="sync" id="sync2" data-s="local"></span></header>
          ${accountHTML()}
          <div class="row"><button class="btn btn--line btn--sm" data-act="export">JSON 백업 받기</button><button class="btn btn--line btn--sm" data-act="export-copy">백업 복사</button><label class="btn btn--line btn--sm" for="imp">파일에서 복원</label><input type="file" id="imp" accept="application/json,.json" class="sr-only" data-act-change="import-file"></div>
          <details class="more"><summary>붙여 넣어 복원하기</summary><div class="stack-sm"><textarea class="inp code" id="imp-text" placeholder="백업 JSON 을 붙여 넣으세요" aria-label="백업 JSON"></textarea><button class="btn btn--line btn--sm" data-act="import-text">이 내용으로 복원</button></div></details>
          <div class="row" style="margin-top:8px"><button class="btn btn--line btn--sm" data-act="data-dummy">오늘 외 예시 지우기</button>${hasBeforeClean() ? '<button class="btn btn--line btn--sm" data-act="data-dummy-undo">지우기 전으로</button>' : ''}<button class="btn btn--line btn--sm" data-act="data-sample">예시 데이터 다시 넣기</button><button class="btn btn--danger btn--sm" data-act="data-clear">모두 지우고 새로 시작</button></div>
          <p class="muted num">스키마 v${D.SCHEMA} · 날짜 기록 ${Object.keys(s.days).length}일 · 약 ${Math.round(JSON.stringify(s).length / 1024)}KB</p>
          ${SW_ON ? `<div class="row between"><span class="muted num" id="app-ver">앱 버전 ${appVer || '확인 중'}</span><button class="btn btn--line btn--sm" data-act="app-refresh">최신 버전 받기</button></div>` : ''}
          <details class="more srlog"><summary>받아쓰기 기록 <span class="muted num">${A.srLogGet().length}줄</span></summary>
            <p class="muted">막대를 눌렀는데 받아쓰기가 안 될 때, 이 기록을 복사해 보내 주시면 원인을 찾을 수 있어요. 적은 글은 남기지 않아요.</p>
            <pre class="srlog-pre num" id="srlog">${esc([A.srEnv()].concat(A.srLogGet().slice().reverse()).join('\n'))}</pre>
            <div class="row"><button class="btn btn--line btn--sm" data-act="srlog-copy">복사</button><button class="btn btn--line btn--sm" data-act="srlog-clear">지우기</button></div></details></section>
        <section class="sec kcard"><header><h2>연동</h2><span class="badge">Phase 3</span></header>
          <div class="lrow" style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div><b>Google Calendar</b><p>일정마다 연동용 자리(ext)를 이미 두었어요. 연결 기능은 다음 단계에서 붙여요.</p></div><button class="btn btn--line btn--sm" data-act="gcal">연결</button></div>
          <div class="lrow" style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div><b>AI 일정 제안 · 대화형 회고</b><p>AI 브리핑은 위 'AI 브리핑'에서 켜요. 일정 제안 · 회고에 답하기는 다음 단계예요.</p></div><span class="badge">다음 단계</span></div>
        </section>
      </div></div>`;
  };
  const GICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  function accountHTML() {
    if (window.claude && typeof window.claude.use === 'function') return '<p class="muted">Claude 안에서 열면 기록이 이 기기와 내 Claude 계정 저장소에 함께 저장돼요. 홈 화면 앱에서는 Google 로그인으로 폰 · PC가 실시간 동기화돼요.</p>';
    if (!window.DBDFire) return `<div class="acct"><div class="who"><b>동기화 준비 중</b><p>${navigator.onLine === false ? '인터넷에 연결되면 로그인할 수 있어요. 기록은 이 기기에 저장되고 있어요.' : '잠시만요, 동기화 모듈을 불러오고 있어요.'}</p></div></div>`;
    if (!S.user) return `<div class="acct"><div class="who"><b>Google로 로그인하고 동기화</b><p>폰과 PC에서 같은 계정으로 로그인하면, 한쪽에서 고친 내용이 몇 초 안에 다른 쪽에도 보여요.</p></div><button class="btn btn--line btn--sm gbtn" data-act="signin">${GICON}Google로 로그인</button></div>`;
    return `<div class="acct"><div class="who"><b>${esc(S.user.email || S.user.name)}</b><p>실시간 동기화 켜짐 · 인터넷이 끊겨도 이 기기에 먼저 저장해요</p></div><button class="btn btn--line btn--sm" data-act="signout">로그아웃</button></div>`;
  }
  function freshState() {
    const e = D.emptyState(); e.settings.name = st().settings.name;
    e.habits = [['성경 통독', 'faith'], ['기도 10분', 'faith'], ['운동 30분', 'health'], ['독서 30분', 'growth']].map(([n, c]) => ({ id: D.uid('h'), name: n, cat: c, active: true, createdAt: T() }));
    return e;
  }
  const repText = r => r.rule.freq === 'daily' ? '매일' : r.rule.freq === 'weekdays' ? '평일' : r.rule.freq === 'weekend' ? '주말' : '매주 ' + (r.rule.days || []).map(d => D.WEEKDAYS[d]).join('·');
  function presetSheet(id) {
    const p = id ? st().presets.find(x => x.id === id) : { name: '', blocks: [{ start: '09:00', end: '10:00', title: '', cat: 'work', pri: 2, fixed: false }] };
    const blocks = D.clone(p.blocks);
    const rowHTML = (b, i) => `<div class="kcard tight stack-sm" data-row="${i}"><div class="row" style="flex-wrap:nowrap"><input class="inp" data-f="title" value="${esc(b.title)}" placeholder="일정 이름" aria-label="일정 이름"><button type="button" class="ibtn" data-del="${i}" aria-label="이 줄 지우기">${ICON.close}</button></div>
      <div class="three"><input class="inp num" type="time" data-f="start" value="${b.start}" aria-label="시작"><input class="inp num" type="time" data-f="end" value="${b.end}" aria-label="종료"><select class="inp" data-f="cat" aria-label="카테고리">${D.CATS.map(c => `<option value="${c.id}" ${b.cat === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
      <div class="row"><label class="row" style="font-size:13px;color:var(--color-text-4);gap:6px"><input type="checkbox" data-f="fixed" ${b.fixed ? 'checked' : ''} style="width:20px;height:20px">고정</label><label class="row" style="font-size:13px;color:var(--color-text-4);gap:6px"><input type="checkbox" data-f="pri" ${b.pri === 1 ? 'checked' : ''} style="width:20px;height:20px">중요</label></div></div>`;
    const el = openSheet(`${sheetHead(id ? '프리셋 편집' : '새 프리셋', p.builtin ? '기본 프리셋도 고칠 수 있어요' : '')}
      <form class="form" id="psf">${field('ps-n', '프리셋 이름', p.name, { name: 'name', req: true })}
        <div class="stack-sm" id="ps-rows">${blocks.map(rowHTML).join('')}</div>
        <button type="button" class="btn btn--line btn--sm" id="ps-add">${ICON.plus.replace('ico24', 'ico24" style="width:18px;height:18px')}일정 줄 추가</button>
        <div class="sh-foot">${id ? `<button type="button" class="btn btn--danger" id="ps-del">삭제</button><button type="button" class="btn btn--line" id="ps-dup">복제</button>` : ''}<button type="button" class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--primary">저장</button></div></form>`);
    const rows = $('#ps-rows', el);
    const read = () => $$('[data-row]', rows).map(r => ({ title: $('[data-f=title]', r).value.trim(), start: $('[data-f=start]', r).value, end: $('[data-f=end]', r).value, cat: $('[data-f=cat]', r).value, fixed: $('[data-f=fixed]', r).checked, pri: $('[data-f=pri]', r).checked ? 1 : 2 }));
    $('#ps-add', el).addEventListener('click', () => { const cur = read(); const last = cur[cur.length - 1]; const s0 = last ? last.end : '09:00'; cur.push({ title: '', start: s0, end: D.fromMin(Math.min(1440, D.toMin(s0) + 30)), cat: 'work', pri: 2, fixed: false }); rows.innerHTML = cur.map(rowHTML).join(''); $$('[data-f=title]', rows).pop().focus(); });
    rows.addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (!d) return; const cur = read(); cur.splice(+d.dataset.del, 1); rows.innerHTML = cur.map(rowHTML).join(''); });
    $('#psf', el).addEventListener('submit', e => {
      e.preventDefault();
      const bl = read().filter(b => b.title && b.start && b.end && D.toMin(b.end) > D.toMin(b.start)).sort((a, b) => D.toMin(a.start) - D.toMin(b.start));
      const name = $('#ps-n', el).value.trim();
      closeSheet();
      commit(s => { if (id) { p.name = name; p.blocks = bl; } else s.presets.push({ id: D.uid('ps'), name, builtin: false, blocks: bl }); });
      toast('프리셋을 저장했어요');
    });
    if (id) {
      $('#ps-dup', el).addEventListener('click', () => { closeSheet(); commit(s => s.presets.push({ id: D.uid('ps'), name: p.name + ' 복사본', builtin: false, blocks: D.clone(p.blocks) })); });
      $('#ps-del', el).addEventListener('click', () => { const s0 = snapshot(); closeSheet(); commit(s => { s.presets = s.presets.filter(x => x.id !== id); for (const w in s.settings.weekdayPreset) if (s.settings.weekdayPreset[w] === id) s.settings.weekdayPreset[w] = null; }); toast('프리셋을 지웠어요', () => restore(s0)); });
    }
  }
  /* 오늘 외 예시 지우기: 무엇이 몇 개 지워지는지 먼저 보여 주고, 지우기 전 상태를 이 기기에 한 부 남겨 둠 */
  const BEFORE_CLEAN = 'daybyday.beforeClean';
  function hasBeforeClean() { try { return !!localStorage.getItem(BEFORE_CLEAN); } catch (e) { return false; } }
  function dummySheet() {
    const T = D.today(), s1 = D.clone(st()), r = D.cleanDummy(s1, T);
    const rows = [];
    if (r.past) rows.push(['지난 날 · 일정만 채워진 날', r.past + '일']);
    if (r.future) rows.push(['앞날 · 프리셋 그대로인 날', r.future + '일']);
    if (r.sampleDays) rows.push(['예시로 넣은 지난 날 기록', r.sampleDays + '일']);
    for (const k in r.items) rows.push(['예시 ' + k, r.items[k] + '개']);
    if (!rows.length) { toast('지울 예시 데이터가 없어요. 오늘 외에는 직접 쓴 기록만 남아 있어요.'); return; }
    const el = openSheet(`${sheetHead('오늘 외 예시 지우기', D.parseD(T).getMonth() + 1 + '월 ' + D.parseD(T).getDate() + '일(오늘)은 그대로 둬요')}
      <dl class="clean-list">${rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="num">${esc(b)}</dd></div>`).join('')}</dl>
      <p class="clean-note">직접 쓴 회고 · 묵상 · 메모 · 완료 표시가 있는 날은 남겨요.${r.kept.length ? ` 예시와 섞인 ${r.kept.length}일은 예시 목표 · 메모만 빼고 남겨요.` : ''} 지우기 전 상태는 이 기기에 남겨 두어, 설정에서 언제든 되돌릴 수 있어요.</p>
      <div class="sh-foot"><button class="btn btn--line" data-act="close-sheet">취소</button><button class="btn btn--danger" id="dm-ok" style="flex:1">지우기</button></div>`);
    $('#dm-ok', el).addEventListener('click', () => {
      const s0 = snapshot();
      try { localStorage.setItem(BEFORE_CLEAN, s0); } catch (e) { }
      closeSheet(); const s2 = D.clone(st()); D.cleanDummy(s2, D.today()); S.replace(s2);
      render(); toast('오늘 외 예시를 지웠어요', () => { restore(s0); }, 8000);
    });
  }
  function markBackup(quietly) { commit(s => { s.meta.lastBackupAt = Date.now(); s.meta.backupSnooze = 0; }); if (!quietly) toast('백업 파일을 받았어요. 다음 알림은 일주일 뒤에요.'); }
  function backupJSON() { return JSON.stringify(Object.assign({}, st(), { timer: null, exportedAt: new Date().toString(), app: 'DAY BY DAY' }), null, 1); }
  function doImport(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { toast('JSON 형식이 아니에요'); return; }
    if (!data || !data.meta || !data.days || !data.settings) { toast('DAY BY DAY 백업 파일이 아니에요'); return; }
    confirmBox('백업으로 복원', `지금 데이터를 백업 내용(${Object.keys(data.days).length}일 기록)으로 바꿔요.`, '복원하기', () => { const s0 = snapshot(); delete data.exportedAt; delete data.app; data.meta.sample = false; S.replace(data); toast('복원했어요', () => restore(s0), 8000); });
  }
  Object.assign(acts, {
    theme: el => commit(s => { s.settings.theme = el.dataset.v; }),
    snap: el => commit(s => { s.settings.snap = +el.dataset.v; }),
    'auto-preset': el => commit(s => { s.settings.autoApplyPreset = !s.settings.autoApplyPreset; }),
    'preset-new': () => acts['pe-new'](), 'preset-list': el => presetSheet(el.dataset.id),
    'rec-del': el => { const s0 = snapshot(); commit(s => { const r = s.recurring.find(x => x.id === el.dataset.id); s.recurring = s.recurring.filter(x => x.id !== el.dataset.id); for (const k in s.days) if (k > T()) s.days[k].events = s.days[k].events.filter(e => !(e.src && e.src.ref === r.id && !e.done)); }); toast('반복 일정을 지웠어요', () => restore(s0)); },
    export: async () => {
      const name = 'daybyday-backup-' + T() + '.json', data = backupJSON();
      try { const dl = window.claude && await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data }); markBackup(); return; } } catch (e) { if (e && e.code) { toast('저장이 취소됐어요. 백업 복사를 써도 돼요.'); return; } }
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); markBackup(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      catch (e) { toast('이 화면에서는 파일로 받을 수 없어요. 백업 복사를 써 주세요.'); }
    },
    'export-copy': async () => { try { await navigator.clipboard.writeText(backupJSON()); markBackup(true); toast('백업 JSON 을 복사했어요. 메모 앱 등에 붙여 두세요.'); } catch (e) { const t = $('#imp-text'); if (t) { t.closest('details').open = true; t.value = backupJSON(); t.select(); } toast('복사가 막혀 있어 아래 칸에 내용을 펼쳐 두었어요'); } },
    'import-text': () => doImport($('#imp-text').value),
    'data-dummy': () => dummySheet(),
    'data-dummy-undo': () => { let j = null; try { j = localStorage.getItem(BEFORE_CLEAN); } catch (e) { } if (!j) return; confirmBox('지우기 전으로 되돌리기', '예시를 지우기 전 상태로 돌아가요. 그 뒤에 쓴 기록도 함께 사라지니, 필요하면 먼저 백업을 받아 두세요.', '되돌리기', () => { restore(j); try { localStorage.removeItem(BEFORE_CLEAN); } catch (e) { } render(); toast('지우기 전으로 되돌렸어요'); }, true); },
    'data-sample': () => confirmBox('예시 데이터 넣기', '지금 기록을 지우고 예시 데이터로 바꿔요. 먼저 백업을 받아 두면 안전해요.', '예시로 바꾸기', () => { const s0 = snapshot(); S.replace(D.sampleState()); toast('예시 데이터를 넣었어요', () => restore(s0), 8000); }, true),
    'data-clear': () => confirmBox('모두 지우고 새로 시작', '모든 일정 · 기록 · 통독 진도가 지워져요. 프리셋 7종은 남아요. 먼저 백업을 받아 두세요.', '모두 지우기', () => { const s0 = snapshot(); S.replace(freshState()); toast('새로 시작해요. 오늘부터 한 칸씩.', () => restore(s0), 8000); }, true),
    'srlog-copy': async () => { const t = [A.srEnv()].concat(A.srLogGet()).join('\n'); try { await navigator.clipboard.writeText(t); toast('받아쓰기 기록을 복사했어요'); } catch (e) { const p = $('#srlog'); if (p) { const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } toast('기록을 골라 두었어요. 길게 눌러 복사해 주세요'); } },
    'srlog-clear': () => { A.srLogClear(); const p = $('#srlog'); if (p) p.textContent = A.srEnv(); toast('받아쓰기 기록을 지웠어요'); },
    'app-refresh': async () => {
      if (navigator.onLine === false) { toast('인터넷에 연결된 뒤 다시 눌러 주세요'); return; }
      const ok = await fetch('sw.js', { cache: 'no-store' }).then(r => r.ok, () => false);
      if (!ok) { toast('지금은 새 버전을 받을 수 없어요. 잠시 뒤 다시 눌러 주세요'); return; }
      toast('최신 버전을 받는 중이에요');
      try {   // 기록(이 기기 저장 · 클라우드)은 건드리지 않고, 앱 파일 저장본만 비워요
        const files = ['./', 'index.html'].concat($$('link[rel=stylesheet][href], script[src]').map(e => e.getAttribute('href') || e.getAttribute('src')));
        await Promise.all(files.map(u => fetch(u, { cache: 'reload' }).catch(() => null)));
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.startsWith('dbd-') && k !== 'dbd-data').map(k => caches.delete(k)));   // v236: 음식 DB(약 17MB) · 글꼴은 남겨요
        sessionStorage.setItem('dbd-updated', 'manual');
      } catch (e) { }
      location.reload();
    },
    'backup-later': () => commit(s => { s.meta.backupSnooze = Date.now() + 7 * 864e5; }),
    'sync-chip': () => { if (S.status === 'signin') acts.signin(); else go('prefs'); },
    signin: async () => {
      if (!window.DBDFire) { toast('동기화 모듈을 아직 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
      try { await window.DBDFire.signIn(); }
      catch (e) {
        const c = e && e.code || '';
        if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
        toast(c === 'auth/popup-blocked' ? '팝업이 막혔어요. 브라우저에서 팝업을 허용해 주세요.' : c === 'auth/unauthorized-domain' ? '이 주소가 Firebase 승인 도메인에 아직 없어요.' : c === 'auth/network-request-failed' ? '인터넷 연결을 확인해 주세요.' : '로그인하지 못했어요 (' + (c || '알 수 없는 오류') + ')', null, 6000);
      }
    },
    signout: () => confirmBox('로그아웃', '이 기기의 기록은 그대로 남고 동기화만 멈춰요. 다시 로그인하면 이어서 동기화돼요.', '로그아웃', () => window.DBDFire && window.DBDFire.signOut()),
    gcal: () => toast('Google Calendar 연결은 Phase 3에서 붙여요. 데이터 구조는 준비돼 있어요.')
  });
  changes['wd-preset'] = el => commit(s => { s.settings.weekdayPreset[el.dataset.w] = el.value || null; });
  changes['import-file'] = el => { const f = el.files && el.files[0]; if (!f) return; f.text().then(doImport); el.value = ''; };
  forms.prefs = f => { commit(s => Object.assign(s.settings, { name: f.name.value.trim(), dayStart: f.dayStart.value || '06:00', dayEnd: f.dayEnd.value || '23:30', bibleVersion: f.bibleVersion.value.trim() || '개역개정' })); toast('설정을 저장했어요'); };

  /* =====================================================================
     시작 · 이벤트 연결 · 주소(#) 이동
     ===================================================================== */
  S.load();
  S.on(() => render());
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = acts[el.dataset.act];
    if (fn) { if (el.tagName === 'A' && el.dataset.act !== 'close-sheet') e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', e => { const el = e.target.closest('[data-act-change]'); if (el && changes[el.dataset.actChange]) changes[el.dataset.actChange](el, e); });
  document.addEventListener('input', e => { const el = e.target.closest('[data-bind]'); if (el && binds[el.dataset.bind]) binds[el.dataset.bind](el, e); });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f, e); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.app-sheet')) closeSheet(); if (e.key === 'Enter' && !e.isComposing && e.target.matches('[data-bind=goal],[data-bind=goalmin]')) {   // 빠르게 적기: 목표 → 걸릴 시간 → 다음 목표
    e.preventDefault(); const i = +e.target.dataset.i, nx = e.target.dataset.bind === 'goal' ? $(`[data-bind=goalmin][data-i="${i}"]`) : $(`[data-bind=goal][data-i="${i + 1}"]`);
    if (nx) nx.focus(); else e.target.blur();
  } });
  document.addEventListener('focusout', e => { if (e.target.matches('[data-bind=goal],[data-bind=goalmin]') && ui.view === 'today') setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input,textarea')) render(); }, 120); });
  const fromHash = () => { const h = (location.hash || '').replace('#', ''); if (h === 'more') return; if (A.views[h]) { if (h !== 'projects') ui.projectId = null; A.go(h); } else go('today'); };
  window.addEventListener('hashchange', () => { A.closeSheet(true); fromHash(); });
  new MutationObserver(() => A.applyMode()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (A.mq && A.mq.addEventListener) A.mq.addEventListener('change', () => A.applyMode());
  // 1초: 시계 · 타이머 / 1분: 지금 일정 갱신 (입력 중이거나 시트가 열려 있으면 미룸)
  let lastMin = D.nowMin(), lastDay = D.today();
  setInterval(() => {
    A.tickClock(); A.tickTimer();
    const m = D.nowMin();
    if (m !== lastMin) { lastMin = m; const busy = document.querySelector('.app-sheet') || (document.activeElement && document.activeElement.matches('input,textarea,select')) || document.querySelector('.blk[data-drag=true]');
      if (!busy && (ui.view === 'today' || ui.view === 'planner')) { if (D.today() !== lastDay) { lastDay = D.today(); ui.date = lastDay; ui.journalDate = lastDay; ui.devoDate = lastDay; } render(); } }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (D.today() !== lastDay) { lastDay = D.today(); ui.date = lastDay; ui.journalDate = lastDay; ui.devoDate = lastDay; } render(); } });
  fromHash();
  startSync();
  readAppVer();
  try {   // 새 버전으로 스스로 새로고침했거나 '최신 버전 받기'를 눌렀을 때
    const up = sessionStorage.getItem('dbd-updated');
    if (up) { sessionStorage.removeItem('dbd-updated'); setTimeout(() => toast(up === 'manual' ? '최신 버전으로 다시 받았어요' : '새 버전으로 바꿨어요'), 300); }
  } catch (e) { }

  /* ---------- 동기화 시작: Claude 안이면 Claude 저장소, 아니면 Firebase(Google 로그인) ---------- */
  function startSync() {
    // 입력 중 · 시트 열림 · 끌기 중에는 다른 기기의 변경 반영을 잠시 미룹니다
    S.holdFn = () => !!(VO.on || document.body.classList.contains('voicing') || document.querySelector('.app-sheet') || document.querySelector('.blk[data-drag=true]') || (document.activeElement && document.activeElement.matches('input,textarea,select')));
    setInterval(() => S.flushPending(), 1500);
    window.addEventListener('online', () => S.push());
    window.addEventListener('offline', () => { if (S.adapter) S.setStatus('offline'); });
    if (window.claude && typeof window.claude.use === 'function') { claudeSync(); return; }
    S.setStatus('local');
    const boot = () => {
      if (boot.done || !window.DBDFire) return; boot.done = true;
      window.DBDFire.onUser(u => {
        S.user = u;
        if (u) S.connect(window.DBDFire.adapter(u.uid), firstCloud);
        else { S.disconnect(); S.setStatus('signin'); }
        if (ui.view === 'prefs' && !document.querySelector('.app-sheet')) render();
      });
    };
    window.addEventListener('dbdfire', boot); boot();
  }
  // 클라우드가 비어 있고 지금 기기엔 예시 데이터만 있을 때: 어떻게 시작할지 묻기
  function firstCloud(go) {
    openSheet(`${sheetHead('동기화를 시작해요', '클라우드에 아직 기록이 없어요')}<p style="font-size:15px;color:var(--color-text-3);line-height:1.6">지금 이 기기에는 예시 데이터가 들어 있어요. 실제 기록을 쌓으려면 빈 상태로 시작하는 걸 권해요.</p>
      <div class="sh-foot"><button class="btn btn--line" id="fc-keep">예시 데이터 올리기</button><button class="btn btn--primary" id="fc-new" style="flex:1">빈 상태로 시작</button></div>`, el => {
      $('#fc-new', el).addEventListener('click', () => { closeSheet(); S.state = D.migrate(freshState()); S.writeLocal(); go(); render(); toast('새로 시작해요. 오늘부터 한 칸씩.'); });
      $('#fc-keep', el).addEventListener('click', () => { closeSheet(); go(); });
    });
  }
  async function claudeSync() {
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id(); if (!id) return;
      const col = db.collection('data/users/' + id);
      S.connect({
        kind: 'claude', uid: id,
        watch(onDocs, onErr) {
          let stop = false;
          const pull = async () => { try { const snap = await col.get(); const o = {}; snap.docs.forEach(d => { if (d.exists) o[d.id] = d.data(); }); if (!stop) onDocs(o); } catch (e) { onErr(e); } };
          const vis = () => { if (!document.hidden) pull(); };
          pull(); document.addEventListener('visibilitychange', vis);
          return () => { stop = true; document.removeEventListener('visibilitychange', vis); };
        },
        set: (k, v) => col.doc(k).set(v)
      });
    } catch (e) { console.warn('클라우드 연결 안 됨', e); S.setStatus('local'); }
  }
})();
