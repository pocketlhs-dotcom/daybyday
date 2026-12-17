/* 개역한글(1961) 본문 찾기 (v268)
   · 본문은 data/krv/<권 ID>.json 에 권별로 있어요(tools-src/krv.py 로 만든 것, 글자는 원본 그대로). 필요한 권만 처음 볼 때 한 번 받아 두고, 서비스워커가 기기에 오래 보관해요
   · 이 파일은 본문을 찾아 돌려주기만 해요. 원본 데이터는 바꾸지 않고, 개역개정과 다른 표현도 고치지 않아요
   · 확인이 필요한 본문(ok:false): 개역한글이 앞뒤 절을 합쳐 옮겨 여러 절에 같은 글이 들어 있는데, 고른 범위가 그 묶음의 일부만 걸칠 때(절 경계가 다를 수 있음) */
window.KRV = (function () {
  const NAME = '개역한글', cache = {}, wait = {}, failed = {};
  function load(book) {
    if (cache[book]) return Promise.resolve(cache[book]);
    return wait[book] || (wait[book] = fetch('data/krv/' + book + '.json').then(r => r.ok ? r.json() : null)
      .then(j => { if (j && Array.isArray(j.c)) { cache[book] = j; delete failed[book]; } else failed[book] = 1; return cache[book] || null; })
      .catch(() => { failed[book] = 1; return null; }).finally(() => { delete wait[book]; }));
  }
  // '6-7' · '6,8' · '6-7, 9' → [6, 7, 9]. 이상하면 null
  function nums(vs) {
    const out = [];
    for (const part of String(vs || '').replace(/[–—~]/g, '-').replace(/\s+/g, '').split(',')) {
      const m = /^(\d+)(?:-(\d+))?$/.exec(part); if (!m) return null;
      const a = +m[1], b = m[2] ? +m[2] : a; if (!a || b < a || b - a > 40) return null;
      for (let n = a; n <= b; n++) out.push(n);
    }
    return out.length ? out : null;
  }
  const EMPTY = '(없음)';
  // 돌려주는 것: undefined = 아직 안 받음(load 후 다시) · null = 찾지 못함 · { text, ok, why }
  function lookup(book, ch, vs) {
    const j = cache[book]; if (!j) return failed[book] && !wait[book] ? null : undefined;
    const C = j.c[ch - 1], ns = nums(vs); if (!C || !ns) return null;
    if (ns.some(n => n > C.length)) return null;
    const parts = [], why = new Set();
    ns.forEach(n => {
      const t = C[n - 1];
      if (t === EMPTY) { why.add('empty'); return; }
      if ((C[n - 2] === t && !ns.includes(n - 1)) || (C[n] === t && !ns.includes(n + 1))) why.add('merged');   // 합쳐 옮긴 절 묶음이 고른 범위 밖까지 걸칠 때만
      if (parts[parts.length - 1] !== t) parts.push(t);   // 합쳐 옮긴 절은 한 번만
    });
    if (!parts.length) return null;
    return { text: parts.join(' '), ok: !why.has('merged'), why: why.has('merged') ? '개역한글은 이 절을 앞뒤 절과 합쳐 옮겨 절 경계가 다를 수 있어요' : why.has('empty') ? '이 범위의 몇 절은 개역한글에 본문이 없어요' : '' };
  }
  const loaded = book => !!cache[book];
  return { NAME, load, lookup, loaded, nums };
})();
