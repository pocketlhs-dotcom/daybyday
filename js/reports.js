/* DAY BY DAY · 리포트 모음 (#reports, v80)
   더보기 › 리포트 모음 · 오늘 화면 날짜 줄의 서류 아이콘.
   · 기록이 있는 날을 최신순으로 한 장씩: 누르면 그 자리에서 펼쳐져 '내가 쓴 것'(마음 · 말씀 · 묵상 · 회고 · 오늘의 기록 · 기도 · 메모 …)과
     '보낸 하루'(실행률 · 핵심 목표 · 일정 완료/캔슬/조정 · 집중 · 습관 …)를 보여 줘요. 저장하지 않고 매번 기록에서 만들어요.
   · 맨 위 'AI 종합 분석'은 ai.js(A.aiReportBlock)가 그려요.
   · v90: 그날 카드에 'AI가 분석한 것'(인사이트 · 오늘의 분석 · 회고 인사이트 · 그날 만든 종합 분석)을 본문까지 펼쳐 보여요. 새로 부르지 않고 저장된 결과만. */
(function () {
  const { D, st, ui, views, acts, esc, dateLabel, ICON, render, toast, catTag, fmtDur, verseRef } = A;
  const R = () => A.rec;
  const COND = ['', '많이 지침', '조금 피곤', '보통', '좋음', '아주 좋음'];
  const TABS = [['faith', '신앙'], ['spouse', '배우자'], ['insight', '인사이트']];
  const PAGE = 14;
  const has = v => !!String(v == null ? '' : v).trim();
  const hm = ts => { const d = new Date(ts); if (isNaN(d)) return ''; const h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + D.pad(d.getMinutes()); };
  const paras = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  ui.rpOpen = ui.rpOpen || {}; ui.rpN = ui.rpN || PAGE;

  /* ---------- 하루 기록 모으기 (화면 · 복사 같이 씀) ---------- */
  function written(k) {
    const s = st(), d = s.days[k], r = R(), out = [];   // [{ h, items:[{ l, t, sub }] }]
    const push = (h, items) => { items = items.filter(x => has(x.t)); if (items.length) out.push({ h, items }); };
    if (d) {
      if (d.mood || d.condition) push('마음과 컨디션', [{ t: [d.mood, d.condition ? '컨디션 ' + COND[d.condition] : ''].filter(Boolean).join(' · ') }]);
      if (d.verse && has(d.verse.text)) push('말씀 적기', [{ l: verseRef(d.verse), t: d.verse.text }]);
    }
    s.faith.devotions.filter(v => v.date === k).forEach(v => {
      const items = r.devoLines(v).map(x => { const m = /^- ([^:]*): ([\s\S]*)$/.exec(x); return m ? { l: m[1], t: m[2] } : { t: x.replace(/^- /, '') }; });
      if (has(v.passage)) items.unshift({ l: '본문', t: v.passage });
      push('묵상', items);
    });
    if (d && d.journal) {
      const j = d.journal, keys = Object.keys(j).filter(x => x !== 'savedAt' && x !== 'via' && !/^log-/.test(x) && has(r.jStr(j[x])));
      TABS.forEach(([t, l]) => {
        const ai = (d.aiQs || []).filter(x => x.tab === t && keys.includes(x.k)).map(x => ({ l: x.q, t: r.jStr(j[x.k]), sub: '오늘의 질문' }));
        const daily = keys.filter(x => !/^ai-/.test(x) && r.tabOfKey(x, d) === t).map(x => ({ l: r.jLabel(x, d), t: r.jStr(j[x]) }));
        const log = (Array.isArray(j['log-' + t]) ? j['log-' + t] : []).filter(x => x && has(x.t)).map(x => { const s0 = String(x.t).trim(), i = s0.indexOf('\n'); return { l: i < 0 ? s0 : s0.slice(0, i), t: i < 0 ? '' : s0.slice(i + 1), sub: '오늘의 기록' + (x.at ? ' · ' + hm(x.at) : ''), log: true }; });
        const items = ai.concat(daily).filter(x => has(x.t)).concat(log);
        if (items.length) out.push({ h: '회고 · ' + l, items });
      });
    }
    const pr = s.faith.prayers.filter(p => p.createdAt === k || p.answeredAt === k);
    push('기도', pr.map(p => p.answeredAt === k ? { l: '응답', t: p.title + (has(p.answer) ? ' — ' + p.answer : '') } : { l: '새 기도 제목', t: p.title + (has(p.detail) ? ' — ' + p.detail : '') }));
    push('감사', (s.faith.thanks || []).filter(x => x.date === k).map(x => ({ t: x.text })));
    const ins = s.growth.insights.filter(x => x.date === k), insT = new Set(ins.map(x => x.text));
    push('메모 · 통찰', (d ? d.notes.filter(n => !(n.type === 'insight' && insT.has(n.text))).map(n => ({ l: (n.type === 'idea' ? '아이디어 · ' : n.type === 'insight' ? '인사이트 · ' : '') + (n.at || ''), t: n.text })) : []).concat(ins.map(x => ({ l: '통찰', t: x.text }))));
    push('가정', (s.life.family || []).filter(x => x.date === k).map(x => ({ l: x.kind || '', t: x.text })));
    push('중요한 대화', (s.talks || []).filter(t => t.date === k && has(t.text)).map(t => ({ l: (t.title || '대화') + (t.at ? ' · ' + t.at : '') + (t.dur ? ' · ' + fmtDur(t.dur / 60) : ''), t: r.cut(t.text, 280) })));
    return out;
  }
  function evRow(e, k, evs) {
    const st0 = R().evState(e, k), was = e.swapOf ? evs.find(o => o.id === e.swapOf) : null;
    return `<li class="rp-ev" data-s="${st0}"><span class="rp-ev-t num">${e.start}</span><span class="rp-ev-b"><b>${esc(e.title)}</b><span class="rp-ev-m">${catTag(e.cat)}<span class="num">${fmtDur(D.dur(e))}${e.done && e.act != null && e.act !== D.dur(e) ? ' · 실제 ' + fmtDur(e.act) : ''}</span>${was ? `<span>'${esc(was.title)}' 대신</span>` : ''}${e.src && e.src.t === 'carry' ? '<span>전날에서 이어옴</span>' : ''}</span>${has(e.memo) ? `<span class="rp-ev-memo">${esc(e.memo)}</span>` : ''}</span><span class="rp-st">${st0}</span></li>`;
  }
  function spent(k) {
    const s = st(), d = s.days[k]; if (!d) return '';
    const t = D.dayStats(d), evs = (d.events || []).slice().sort((a, b) => D.toMin(a.start) - D.toMin(b.start)), g = (d.goals || []).filter(x => has(x.text));
    const hs = s.habits.filter(h => h.active), hd = hs.filter(h => d.habits[h.id]);
    const rd = D.chaptersOn(k), h = s.life.health[k];
    const cats = Object.entries(t.cat).sort((a, b) => b[1].planned - a[1].planned);
    const etc = [rd ? `통독 ${D.readOn(k).map(x => x.label).join(', ')}` : '', h && h.sleep ? `수면 ${h.sleep}시간` : '', h && h.exMin ? `운동 ${fmtDur(h.exMin)}` : '', d.closedAt ? '하루 마무리' + (typeof d.closedAt === 'number' ? ' ' + hm(d.closedAt) : '') : '', (d.resets || []).length ? `다시 짜기 ${d.resets.length}번` : ''].filter(Boolean);
    if (!evs.length && !g.length && !t.focus && !hd.length && !etc.length) return '';
    return `<div class="rp-card rp-kcard"><div class="kpis rp-kpis"><div class="kpi"><span>실행률</span><b class="num">${t.rate == null ? '–' : t.rate}<small>%</small></b></div><div class="kpi"><span>완료</span><b class="num">${t.doneCount}<small>/${t.count}</small></b></div><div class="kpi"><span>집중</span><b class="num">${t.focus}<small>분</small></b></div><div class="kpi"><span>핵심 목표</span><b class="num">${g.filter(x => x.done).length}<small>/${g.length}</small></b></div></div></div>
      ${g.length ? `<div class="rp-card"><div class="rp-ch"><span class="rp-lbl">핵심 목표</span></div><ul class="rp-goals">${g.map(x => `<li data-done="${!!x.done}"><i aria-hidden="true">${x.done ? ICON.check.replace('ico24', 'ico24 s16') : ''}</i><span>${esc(x.text)}</span><span class="sr-only">${x.done ? '완료' : '미완'}</span></li>`).join('')}</ul></div>` : ''}
      ${evs.length ? `<div class="rp-card"><div class="rp-ch"><span class="rp-lbl">일정</span><span class="rp-cn num">${t.doneCount} 완료 · ${evs.length}개${t.cx ? ` · 캔슬/조정 ${t.cx}` : ''}</span></div><ul class="rp-evs">${evs.map(e => evRow(e, k, evs)).join('')}</ul></div>` : ''}
      ${cats.length || (d.focus || []).length || hd.length || etc.length ? `<div class="rp-card rp-etc-card">` : ''}${cats.length ? `<div class="rp-blk"><span class="rp-lbl">영역별 · 완료 / 계획</span><p class="rp-cats num">${cats.map(([c, v]) => `<span>${esc((D.CAT[c] || D.CAT.life).label)} <b>${fmtDur(v.actual)}</b> / ${fmtDur(v.planned)}</span>`).join('')}</p></div>` : ''}
      ${(d.focus || []).length ? `<div class="rp-blk"><span class="rp-lbl">집중 기록</span><p class="rp-cats num">${d.focus.map(f => `<span>${esc(f.label || '집중')} <b>${f.min}분</b></span>`).join('')}</p></div>` : ''}
      ${hs.length && hd.length ? `<div class="rp-blk"><span class="rp-lbl">습관 <span class="num">${hd.length}/${hs.length}</span></span><p class="rp-cats">${hd.map(x => `<span>${esc(x.name)}</span>`).join('')}</p></div>` : ''}
      ${etc.length ? `<p class="rp-etc num">${etc.map(esc).join(' · ')}</p>` : ''}${cats.length || (d.focus || []).length || hd.length || etc.length ? '</div>' : ''}`;
  }
  /* 그날 AI가 분석한 것 (v90): 인사이트 · 오늘의 분석 · 회고 인사이트 · 그날 만든 종합 분석을 카드로.
     접힌 카드는 핵심 한 줄, 누르면 그 자리에서 본문 전체(시트와 같은 v87 본문 스타일). 항목은 ai.js 의 A.aiDayItems */
  const SP = '<svg class="ai-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4z"/></svg>';
  const COPY = '<svg class="ico24" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 3.5v-1h-8v8h1"/></svg>';
  ui.rpAi = ui.rpAi || {};
  const aiItems = k => (A.aiDayItems ? A.aiDayItems(k) : []);
  function aiCard(k, x) {
    const open = !!ui.rpAi[k + '|' + x.id];
    return `<div class="rp-card rp-aic${open ? ' open' : ''}" data-id="${esc(x.id)}">
      <button type="button" class="rp-aic-h" data-act="rp-ai-tog" data-d="${k}" data-id="${esc(x.id)}" aria-expanded="${open}">
        <span class="rp-aic-top">${x.ico || SP}<span class="rp-aic-k">${esc(x.kind)}</span>${x.sub ? `<span class="rp-aic-m num">${esc(x.sub)}</span>` : ''}<span class="rp-chev" aria-hidden="true">${ICON.down.replace('ico24', 'ico24 s16')}</span></span>
        ${open || !x.lead ? '' : `<span class="rp-aic-lead">${esc(String(x.lead).replace(/\*\*/g, ''))}</span>`}
      </button>
      ${open ? `<div class="ai-full rp-aic-body${x.cls ? ' ' + x.cls : ''}"${x.type ? ` data-type="${x.type}"` : ''}>${x.body}</div>
      <div class="rp-aic-foot"><button type="button" class="btn btn--line ai-copy" ${x.copy} aria-label="분석 전체 복사" title="전체 복사">${COPY}</button><button type="button" class="link" ${x.open}>크게 보기</button><button type="button" class="link rp-aic-fold" data-act="rp-ai-tog" data-d="${k}" data-id="${esc(x.id)}">접기</button></div>` : ''}
    </div>`;
  }
  function aiSec(k, items) {
    return items.length ? `<section class="rp-sec rp-aisec"><h3 class="rp-h">AI가 분석한 것</h3>${items.map(x => aiCard(k, x)).join('')}</section>` : '';
  }
  function summary(k, w) {
    const d = st().days[k], t = D.dayStats(d), n = w.reduce((a, x) => a + x.items.length, 0), na = aiItems(k).length;
    const bits = [n ? `쓴 것 ${n}` : '', na ? `AI 분석 ${na}` : '', t.count ? `일정 ${t.doneCount}/${t.count}` : '', t.focus ? `집중 ${fmtDur(t.focus)}` : '', d && d.mood ? d.mood : ''].filter(Boolean);
    const pick = re => { const g = w.find(x => re.test(x.h)); return g && g.items.find(x => has(x.t) || x.log); };
    const it = w.flatMap(x => x.items).find(x => x.log) || pick(/^회고/) || pick(/^말씀/) || (() => { const g = w.find(x => x.h === '묵상'); return g && (g.items.find(x => x.l !== '본문') || g.items[0]); })() || pick(/^(?!마음과)/);
    const lead = it ? (it.log ? it.l : it.t) : '';
    return { bits, lead: String(lead || '').replace(/\s+/g, ' ').trim() };
  }
  function dayText(k) {
    const w = written(k), L = [`[${dateLabel(k, { year: true })} 리포트]`];
    if (w.length) { L.push('', '■ 내가 쓴 것'); w.forEach(g => { L.push(`· ${g.h}`); g.items.forEach(x => L.push(`  - ${x.sub ? '(' + x.sub + ') ' : ''}${x.l ? x.l + (x.t ? ': ' : '') : ''}${x.t || ''}`)); }); }
    const sc = R().schedText(k, true); if (sc) L.push('', '■ 보낸 하루', sc);
    const ai = aiItems(k).filter(x => x.text);
    if (ai.length) { L.push('', '■ AI가 분석한 것'); ai.forEach(x => L.push('', x.text)); }
    return L.join('\n');
  }

  /* ---------- 화면 ---------- */
  function dayCard(k) {
    const w = written(k), open = !!ui.rpOpen[k], { bits, lead } = summary(k, w), dt = D.parseD(k), T = D.today();
    const sp = open ? spent(k) : '';
    return `<li class="rp-day${open ? ' open' : ''}" data-d="${k}">
      <button type="button" class="rp-head" data-act="rp-toggle" data-d="${k}" aria-expanded="${open}" aria-controls="rp-b-${k}">
        <span class="rp-date num"><b>${dt.getDate()}</b><small>${D.WEEKDAYS[dt.getDay()]}요일</small></span>
        <span class="rp-sum"><span class="rp-t">${dateLabel(k, { noWd: true })}${k === T ? '<em>오늘</em>' : k === D.addDays(T, -1) ? '<em>어제</em>' : ''}</span><span class="rp-bits num">${bits.map(esc).join('<i aria-hidden="true">·</i>') || '기록 조금'}</span>${lead ? `<span class="rp-lead">${esc(lead)}</span>` : ''}</span>
        <span class="rp-chev" aria-hidden="true">${ICON.down.replace('ico24', 'ico24 s16')}</span></button>
      ${open ? `<div class="rp-body" id="rp-b-${k}">
        <section class="rp-sec"><h3 class="rp-h">내가 쓴 것</h3>${w.length ? w.map(g => `<div class="rp-card"><div class="rp-ch"><span class="rp-lbl">${esc(g.h)}</span>${g.items.length > 1 ? `<span class="rp-cn num">${g.items.length}</span>` : ''}</div><ul class="rp-items">${g.items.map(x => `<li${x.log ? ' class="is-log"' : ''}>${x.sub ? `<span class="rp-sub">${esc(x.sub)}</span>` : ''}${x.l ? `<b class="rp-q">${esc(x.l)}</b>` : ''}${x.t ? `<div class="rp-a">${paras(x.t)}</div>` : ''}</li>`).join('')}</ul></div>`).join('') : '<p class="muted rp-none">이날 쓴 글은 없어요.</p>'}</section>
        ${aiSec(k, aiItems(k))}
        <section class="rp-sec"><h3 class="rp-h">보낸 하루</h3>${sp || '<p class="muted rp-none">이날 일정 기록은 없어요.</p>'}</section>
        <div class="rp-foot"><button type="button" class="link" data-act="rp-copy" data-d="${k}">이날 리포트 복사</button><a class="link" href="#journal" data-act="rp-go-j" data-d="${k}">회고 열기</a></div>
      </div>` : ''}</li>`;
  }
  views.reports = function () {
    const all = R() ? R().recDays() : [], list = all.slice(0, ui.rpN);
    let mon = '', html = '';
    list.forEach(k => { const m = k.slice(0, 7); if (m !== mon) { if (mon) html += '</ol>'; mon = m; html += `<h2 class="rp-mon"><b class="num">${+m.slice(5)}월</b><small class="num">${m.slice(0, 4)}</small><span class="rp-mon-n num">${all.filter(x => x.startsWith(m)).length}일</span></h2><ol class="rp-list">`; } html += dayCard(k); });
    if (mon) html += '</ol>';
    return `<div class="page rp-page"><div class="phead"><div><h1>Reports</h1><p>리포트 모음 · 날마다 쓴 것과 보낸 하루</p></div></div>
      ${A.aiReportBlock ? A.aiReportBlock() : ''}
      ${html || '<div class="kcard soft"><p class="muted">아직 모인 기록이 없어요. 회고나 일정을 남기면 날마다 한 장씩 쌓여요.</p></div>'}
      ${all.length > list.length ? `<button type="button" class="btn btn--line rp-moreb" data-act="rp-more">지난 기록 더 보기 <span class="num">${all.length - list.length}</span></button>` : ''}
    </div>`;
  };
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
    try { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
  }
  Object.assign(acts, {
    'rp-toggle': el => { const k = el.dataset.d; if (ui.rpOpen[k]) delete ui.rpOpen[k]; else ui.rpOpen[k] = 1; const li = el.closest('.rp-day'); if (li) { li.outerHTML = dayCard(k); } else render(); },
    'rp-ai-tog': el => {
      const k = el.dataset.d, key = k + '|' + el.dataset.id, li = el.closest('.rp-day');
      if (ui.rpAi[key]) delete ui.rpAi[key]; else ui.rpAi[key] = 1;
      if (!li) return render();
      li.outerHTML = dayCard(k);
      // 긴 본문을 접으면 카드 머리가 화면 위로 사라질 수 있어요 → 그 카드로 돌아오기
      const c = document.querySelector(`.rp-day[data-d="${k}"] .rp-aic[data-id="${CSS.escape(el.dataset.id)}"]`);
      if (c && !ui.rpAi[key] && c.getBoundingClientRect().top < 72) c.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    'rp-more': () => { ui.rpN += PAGE * 2; render(); },
    'rp-copy': async el => toast(await copy(dayText(el.dataset.d)) ? '이날 리포트를 복사했어요' : '복사하지 못했어요'),
    'rp-go-j': el => { ui.journalDate = el.dataset.d; A.go('journal'); },
    'go-reports': () => A.go('reports')
  });
})();
