/* DAY BY DAY · WORK (업무 버전 ver2)
   데이터는 이 기기(daybyday.work.v1)에 바로 저장되고, 로그인하면 클라우드(users/<uid>/docs/work)로 다른 기기와 맞춰요. Day by Day 기록과 섞이지 않습니다.
   구조: 프로젝트 → 단계(마일스톤, 비중) → 업무(상태 · 기간 · 선행 업무 · 체크리스트 · 인사이트)
   진척도 = 단계마다 (완료 업무 / 업무 수) × 단계 비중 의 합 · 계획 = 오늘까지 끝났어야 할 업무로 같은 계산 */
(() => {
  'use strict';
  const KEY = 'daybyday.work.v1';   // v168: 단계 비중 자동 · AI 예시가 들어간 새 예시 데이터로 (v0 시안 데이터는 두고 안 씀)
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DAY = 864e5;
  const narrow = () => matchMedia('(max-width:1099px)').matches;   // 태블릿 · 좁은 창: 오른쪽 상세가 위에 덮여 열려요 (work.css 와 같은 폭)
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const T0 = today0();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = n => iso(new Date(T0.getTime() + n * DAY));           // 오늘 기준 n일 뒤 (예시 데이터가 늘 '지금'처럼 보이게)
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const diff = s => Math.round((pd(s) - T0) / DAY);
  const md = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const WD = '일월화수목금토';
  const mdw = s => `${md(s)}(${WD[pd(s).getDay()]})`;
  const dueTxt = s => { const n = diff(s); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : n < 0 ? `${-n}일 지남` : `D-${n}`; };
  const ST = { wait: '대기', doing: '진행', block: '막힘', done: '완료' };
  const I = {
    sideP: '<svg class="i s" viewBox="0 0 16 16"><rect x="2" y="2.5" width="12" height="11" rx="1"/><path d="M6 2.5v11"/></svg>',
    plus: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',
    dep: '<svg class="i s" viewBox="0 0 16 16"><path d="M3 3v5a2 2 0 0 0 2 2h8"/><path d="m10 7 3 3-3 3"/></svg>',
    rep: '<svg class="i s" viewBox="0 0 16 16"><path d="M12.5 6A5 5 0 0 0 3.6 4.6M3.5 10a5 5 0 0 0 8.9 1.4"/><path d="M3.5 2v3h3M12.5 14v-3h-3"/></svg>',
    ins: '<svg class="i s spk" viewBox="0 0 16 16"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z"/></svg>',   // 인사이트 = 개인 버전과 같은 엣지 있는 별
    up: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>',
    x: '<svg class="i" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    today: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></svg>',
    week: '<svg class="i" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/></svg>',
    block: '<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M3.8 12.2l8.4-8.4"/></svg>',
    bulb: '<svg class="i spk" viewBox="0 0 16 16"><path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z"/></svg>',
    review: '<svg class="i" viewBox="0 0 16 16"><path d="M2 13.5h12M4 11V7M8 11V3.5M12 11V8.5"/></svg>',
    img: '<svg class="i s" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="5.8" cy="6.4" r="1.1"/><path d="m2.5 11.8 3.4-3.3 2.4 2.3 2-1.9 3.2 3"/></svg>',
    star: '<svg class="i s" viewBox="0 0 16 16"><path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z"/></svg>',
    spark: '<svg class="i s spk f" viewBox="515.8 19 12.3 12.1" aria-hidden="true"><path d="M522.067 29.1458L522.206 28.4375C522.525 26.802 523.805 25.5249 525.438 25.2064L526.146 25.067C526.919 24.9162 526.919 23.8098 526.146 23.659L525.438 23.5197C523.802 23.2011 522.525 21.9211 522.206 20.2885L522.067 19.5802C521.916 18.8066 520.81 18.8066 520.659 19.5802L520.52 20.2885C520.201 21.924 518.921 23.2011 517.288 23.5197L516.58 23.659C515.807 23.8098 515.807 24.9162 516.58 25.067L517.288 25.2064C518.924 25.5249 520.201 26.8049 520.52 28.4375L520.659 29.1458C520.81 29.9194 521.916 29.9194 522.067 29.1458Z"/><path d="M526.001 30.7416L526.046 30.4629C526.166 29.7234 526.743 29.146 527.483 29.0265L527.762 28.981C528.043 28.9355 528.043 28.5287 527.762 28.4832L527.483 28.4377C526.743 28.3182 526.166 27.7408 526.046 27.0013L526.001 26.7226C525.955 26.441 525.549 26.441 525.503 26.7226L525.458 27.0013C525.338 27.7408 524.761 28.3182 524.021 28.4377L523.742 28.4832C523.461 28.5287 523.461 28.9355 523.742 28.981L524.021 29.0265C524.761 29.146 525.338 29.7234 525.458 30.4629L525.503 30.7416C525.549 31.0232 525.955 31.0232 526.001 30.7416Z"/></svg>',   // AI = 시안(v190)의 큰 별 + 작은 별
    pen: '<svg class="i s pen f" viewBox="120 20 10 10" aria-hidden="true"><path d="M123.468 28.8873H130V30H120V27.6377L125.5 22.1296L127.857 24.492L123.468 28.8873ZM126.286 21.3429L127.464 20.1629C127.568 20.0586 127.709 20 127.857 20C128.004 20 128.145 20.0586 128.249 20.1629L129.821 21.7363C129.925 21.8406 129.984 21.9821 129.984 22.1296C129.984 22.2772 129.925 22.4187 129.821 22.523L128.642 23.7036L126.286 21.3429Z"/></svg>',
    chR: '<svg class="i s ch" viewBox="907.25 21.25 4.5 7.5" aria-hidden="true"><path d="M908 22L911 25L908 28"/></svg>',
    chD: '<svg class="i s ch" viewBox="963 312 6 3" aria-hidden="true"><path d="M963 312L966 315L969 312"/></svg>',
    lt: '<svg class="i" viewBox="0 0 16 16"><path d="m10 3.5-4.5 4.5 4.5 4.5"/></svg>',
    gt: '<svg class="i" viewBox="0 0 16 16"><path d="m6 3.5 4.5 4.5-4.5 4.5"/></svg>',
    more: '<svg class="i" viewBox="0 0 16 16"><circle cx="3.5" cy="8" r=".6" fill="currentColor"/><circle cx="8" cy="8" r=".6" fill="currentColor"/><circle cx="12.5" cy="8" r=".6" fill="currentColor"/></svg>',
    clip: '<svg class="i s" viewBox="0 0 16 16"><path d="m13.2 7.6-5.1 5.1a3.1 3.1 0 0 1-4.4-4.4l5.4-5.4a2 2 0 0 1 2.9 2.9L6.6 11.2a.9.9 0 0 1-1.3-1.3l4.7-4.7"/></svg>',
    send: '<svg class="i s" viewBox="0 0 16 16"><path d="M8 13.5V2.5M3.5 7 8 2.5 12.5 7"/></svg>',
    zip: '<svg class="i s" viewBox="0 0 16 16"><path d="M3.5 1.5h6l3 3v10h-9Z"/><path d="M9.5 1.5v3h3M6.5 3h1M6.5 5h1M6.5 7h1M6 9h2v2.5H6Z"/></svg>',
    doc: '<svg class="i s" viewBox="0 0 16 16"><path d="M3.5 1.5h6l3 3v10h-9Z"/><path d="M9.5 1.5v3h3M5.5 8h5M5.5 10.5h5M5.5 5.5h2"/></svg>',
    tmpl: '<svg class="i" viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><path d="M11.5 9v5M9 11.5h5"/></svg>'
  };

  /* ---------- 예시 데이터: 파우치 활성화 ---------- */
  function sample() {
    let n = 0; const id = () => 't' + (++n);
    const T = (ms, title, s, start, due, o = {}) => Object.assign({ id: id(), ms, title, s, start: at(start), due: at(due), after: [], notes: [], check: [] }, o);
    const t = [
      T('m1', '타깃 · 소구점 정리', 'done', -11, -9, { check: [['30대 직장인 · 가방 속 정리', 1], ['경쟁 3사 비교', 1]] }),
      T('m1', '랜딩 카피 쓰기', 'done', -9, -6),
      T('m1', '상세 이미지 촬영', 'doing', -3, 1, { check: [['사용 장면 컷 4장', 1], ['디테일 컷 6장', 0], ['보정', 0]] }),
      T('m1', '랜딩 디자인', 'doing', -2, 3),
      T('m1', '랜딩 개발 · 오픈', 'wait', 3, 6),
      T('m2', '비즈니스 계정 · 픽셀 설치', 'block', -2, 0, { block: { since: at(-3), why: '개발사에 관리자 권한 요청 → 답 없음' }, check: [['비즈니스 관리자 만들기', 1], ['개발사 권한 받기', 0], ['픽셀 · 전환 API 설치', 0]] }),
      T('m2', '광고 소재 3종 제작', 'doing', -1, 6, { check: [['꺼내기 쉬움 컷', 0], ['수납력 컷', 0], ['선물용 컷', 0]] }),
      T('m2', '타깃 오디언스 설정', 'wait', 5, 7),
      T('m2', '예산 · 입찰 설정', 'wait', 7, 8),
      T('m2', '광고 시작', 'wait', 10, 10),
      T('m3', '주 1회 광고 성과 점검', 'wait', 14, 50, { repeat: '매주 월' }),
      T('m3', '소재 A/B 교체', 'wait', 17, 24),
      T('m3', '예산 증액 판단', 'wait', 24, 24),
      T('m3', '구매 후기 이벤트', 'wait', 20, 34)
    ];
    const by = s => t.find(x => x.title === s).id;
    Object.entries({ '랜딩 디자인': ['랜딩 카피 쓰기'], '랜딩 개발 · 오픈': ['랜딩 디자인', '상세 이미지 촬영'], '타깃 오디언스 설정': ['타깃 · 소구점 정리'],
      '예산 · 입찰 설정': ['타깃 오디언스 설정'], '광고 시작': ['랜딩 개발 · 오픈', '비즈니스 계정 · 픽셀 설치', '광고 소재 3종 제작', '예산 · 입찰 설정'],
      '주 1회 광고 성과 점검': ['광고 시작'], '소재 A/B 교체': ['광고 시작'], '예산 증액 판단': ['주 1회 광고 성과 점검'] })
      .forEach(([k, v]) => { t.find(x => x.title === k).after = v.map(by); });
    const ins = [
      { id: 'i1', date: at(0), text: '광고 시작이 이대로면 랜딩은 늦어도 오픈 4일 전엔 나와야 검수 · 픽셀 확인 시간이 생김. 디자인을 하루 당기기.', task: by('랜딩 디자인') },
      { id: 'i2', date: at(-1), text: '경쟁사 랜딩은 첫 화면이 전부 사용 장면. 우리도 "가방 속에서 바로 꺼내는" 장면을 첫 컷으로.', task: by('상세 이미지 촬영') },
      { id: 'i3', date: at(-3), text: '지인 5명 반응: "수납"보다 "꺼내기 쉬움"에 더 끌림 → 광고 소재 A/B로 확인해 보기.', task: by('랜딩 카피 쓰기'), made: by('소재 A/B 교체') },
      { id: 'i4', date: at(-6), text: '픽셀은 개발사 권한이 필요함. 다음 프로젝트에선 1단계 첫 업무로 미리 요청하기.', task: by('비즈니스 계정 · 픽셀 설치') }
    ];
    // 지난 기록(캘린더용): 완료는 마감날, 진행은 시작날, 막힘은 막힌 날
    t.forEach(x => { x.log = []; if (x.s !== 'wait') x.log.push({ d: x.start, s: 'doing' }); if (x.s === 'done') x.log.push({ d: x.due, s: 'done' }); if (x.block) x.log.push({ d: x.block.since, s: 'block' }); });
    const px = t.find(x => x.title === '비즈니스 계정 · 픽셀 설치');
    px.ai = { demo: true, at: at(0), model: '', r: {
      guess: '개발사 담당자가 요청을 우선순위로 보지 않았거나, 무엇을 해 줘야 하는지 정확히 몰라 미루고 있을 수 있어요.',
      options: [
        { title: '개발사에 전화로 직접 요청', how: '메일 대신 담당자에게 바로 전화해 "비즈니스 관리자에 관리자 권한 추가"만 5분이면 된다고 구체적으로 알려 주고, 오늘 안에 해 달라고 날짜를 정해요.', size: '30분' },
        { title: '파트너 권한만 받아 직접 설치', how: '전체 관리자 대신 내 비즈니스 관리자를 파트너로 추가해 달라고 하면 권한 범위가 작아 더 빨리 받아요. 픽셀은 쇼핑몰 설정 화면에서 직접 넣어요.', size: '반나절' },
        { title: '전환 API는 광고 시작 뒤로 미루기', how: '광고 시작(12/22)에는 기본 픽셀만 있어도 돼요. 전환 API는 롤링 단계 첫 주 업무로 옮겨 지금 막힘을 줄여요.', size: '30분' }],
      pick: 0, why: '광고 시작까지 10일이고 랜딩 오픈 뒤 픽셀 확인이 필요해서, 3일째 답이 없는 지금은 채널을 바꿔 오늘 끝내는 게 가장 빨라요.',
      meanwhile: ['광고 소재 3종 중 "꺼내기 쉬움" 컷부터 만들기', '타깃 오디언스 초안을 미리 적어 두기'] } };
    const proj = { demo: true, at: at(0), model: '', r: {
      status: '일정 관리 필요',
      summary: '방향을 고치기보다 픽셀 막힘을 풀어 광고 시작(12/22)을 지키는 게 먼저예요.',
      review: '랜딩 카피와 디자인은 계획대로 가고 있지만, 픽셀 설치가 3일째 막혀 광고 시작 전 단계가 모두 그 뒤에 서 있어요. 4일 전 점검 때보다 랜딩은 나아졌고, 광고 계정 준비는 여전히 늦어요. 판매 목표에 닿을지는 아직 판단할 기록이 없어요.',
      push: [{ task: '비즈니스 계정 · 픽셀 설치', why: '광고 시작을 붙잡는 유일한 막힘이고, 풀리면 예산 · 입찰 설정까지 같이 움직여요.', action: '오늘 개발사에 전화해 파트너 권한을 받고, 기본 픽셀 설치까지 끝내요.' },
        { task: '랜딩 디자인', why: '오픈 4일 전에는 나와야 검수와 픽셀 확인 시간이 생겨요.', action: '첫 화면을 사용 장면으로 바꾼 시안을 확정하고 개발에 넘겨요.' }],
      time: { focus: '광고 시작에 꼭 필요한 랜딩 오픈과 픽셀에 시간을 모아요.', reduce: '랜딩 오픈에 꼭 필요하지 않은 추가 디자인 다듬기는 광고 시작 뒤로 미뤄요.',
        allocation: [{ area: '랜딩 오픈 준비', percent: 50 }, { area: '계정 · 픽셀 문제 풀기', percent: 30 }, { area: '광고 소재 준비', percent: 20 }],
        why: '광고 시작 전 단계가 모두 이 두 가지 뒤에 있어서, 여기가 풀려야 나머지가 같이 빨라져요.' },
      positive: ['경쟁사 랜딩과 지인 반응을 보고 "꺼내는 장면"을 첫 컷으로 정한 판단이 랜딩 · 광고 소재에 같이 이어지고 있어요. 이 방식은 유지할 만해요.'],
      missing: ['월 판매 1,000개에 닿으려면 필요한 유입량 · 전환율 · 광고 예산이 얼마인지 아직 정해지지 않았어요.', '랜딩 오픈 뒤 결제 · 모바일 점검 업무가 목록에 없어요. 확인이 필요해요.'],
      next: '지금 방향은 유지해요. 이번 주는 랜딩을 열고 광고 성과를 잴 수 있는 환경을 만드는 게 먼저예요. 첫 주 숫자가 나오면 그걸로 소재와 예산 증액을 다시 판단해요.',
      hyp: [{ text: '20–30대 여성은 가방 속 정리에 돈을 쓴다', verdict: '맞아 가요', why: '타깃 정리와 지인 반응에서 "가방 속" 장면에 관심이 많았어요.' },
        { text: '"수납"보다 "꺼내기 쉬움"이 클릭을 만든다', verdict: '아직 몰라요', why: '지인 5명 반응은 그랬지만, 광고 소재 A/B를 돌려야 숫자로 확인돼요.' },
        { text: '랜딩 전환율 2% 이상이면 광고로 키울 수 있다', verdict: '아직 몰라요', why: '랜딩 오픈 전이에요. 판단할 CPA 기준이 아직 없어요.' }],
      sug: { change: true, about: '', dir: '', why: '광고를 키울지 판단할 숫자가 없어서 "예산 증액 판단"이 늦어질 수 있어요. 세 번째 가설에 CPA 기준을 붙이면 롤링 단계에서 바로 결정돼요.',
        hyp: ['20–30대 여성은 가방 속 정리에 돈을 쓴다', '"수납"보다 "꺼내기 쉬움"이 클릭을 만든다', '랜딩 전환율 2% · CPA 8,000원 이하면 예산을 늘린다'] } } };
    const H1 = '20–30대 여성은 가방 속 정리에 돈을 쓴다';
    const demoFiles = [
      { id: 'demo2', demo: true, at: at(0), tm: '10:42', title: '광고 소재 A · 꺼내기 쉬움', task: by('광고 소재 3종 제작'), star: true, memo: '첫 컷 후보', kb: 214, cloud: true,
        ai: { demo: true, what: '파우치를 정면에서 찍은 정사각형 광고 소재 시안이에요. 아래에 큰 제목과 짧은 설명, 오른쪽에 버튼 자리가 있어요.', fit: '"꺼내기 쉬움" 가설을 시험할 소재인데, 지금 그림은 꺼내는 장면이 아니라 제품 정면이라 메시지가 약해요.', gap: ['손이 파우치에서 물건을 꺼내는 순간을 첫 컷으로 바꿔 보세요.', '제목을 "가방 속에서 3초 만에"처럼 꺼내기에 맞춰 랜딩 첫 문장과 같게 맞춰요.'], line: '정면 컷이라 "꺼내기" 메시지가 약함' } },
      { id: 'demo1', demo: true, at: at(-1), tm: '16:20', title: '랜딩 시안 v2 첫 화면', task: by('랜딩 디자인'), star: false, memo: '', kb: 68, cloud: true,
        ai: { demo: true, what: '랜딩 첫 화면 시안이에요. 왼쪽에 두 줄 제목과 설명 · 버튼, 오른쪽에 제품 사진, 아래에 작은 사진 세 칸이 있어요.', fit: '사용 장면을 첫 컷으로 두자는 인사이트(12/11)와 달리 아직 제품 단독 사진이에요. 광고 소재 A와도 첫 메시지를 맞춰야 해요.', gap: ['오른쪽 사진을 "가방 속에서 꺼내는" 사용 장면으로 바꾸기', '버튼 문구를 광고와 같은 말로 맞추기'], line: '제품 단독 사진 · 사용 장면으로 바꿀 것' } }];
    const briefs = [
      { v: 1, at: at(-11), by: 'me', why: '', goal: '월 판매 1,000개', about: '신제품 파우치를 자사몰에서 키우는 프로젝트. 첫 달은 반응을 보고, 둘째 달부터 판매를 늘려요.',
        dir: '인스타 인플루언서 협찬으로 먼저 알리고, 후기가 쌓이면 자사몰 판매로 연결', hyp: [H1, '협찬 후기가 구매로 이어진다', '첫 구매 고객 30%가 재구매한다'] },
      { v: 2, at: at(-6), by: 'me', why: '협찬 2건을 해 보니 조회 대비 구매가 거의 없고 단가가 높았어요. 숫자를 보며 키울 수 있는 직접 광고로 바꿨어요.', goal: '월 판매 1,000개', about: '신제품 파우치를 자사몰에서 키우는 프로젝트. 첫 달은 반응을 보고, 둘째 달부터 판매를 늘려요.',
        dir: '메타 광고 + 전용 랜딩으로 직접 판매. 협찬은 후기 콘텐츠를 얻는 용도로만 작게', hyp: [H1, '"수납"보다 "꺼내기 쉬움"이 클릭을 만든다', '랜딩 전환율 2% 이상이면 광고로 키울 수 있다'] }];
    const chk0 = { demo: true, at: at(-4), model: '', r: { summary: '방향을 직접 광고로 바꾼 뒤 랜딩 제작은 빨리 시작했지만, 광고 계정 준비가 늦어요.', push: [], missing: [], next: '',
      hyp: [{ text: H1, verdict: '맞아 가요', why: '' }, { text: '"수납"보다 "꺼내기 쉬움"이 클릭을 만든다', verdict: '아직 몰라요', why: '' }, { text: '랜딩 전환율 2% 이상이면 광고로 키울 수 있다', verdict: '아직 몰라요', why: '' }],
      sug: { change: false, about: '', dir: '', hyp: [], why: '' } } };
    const report = { demo: true, at: at(-1), model: '', r: {
      start: '인스타 인플루언서 협찬으로 알리고, 후기가 쌓이면 자사몰 판매로 잇는 계획으로 출발했어요.',
      turns: [{ when: md(at(-6)), from: '인플루언서 협찬 중심', to: '메타 광고 + 전용 랜딩 직접 판매', why: '협찬 2건이 조회 대비 구매가 거의 없고 단가가 높았어요.', result: '랜딩 카피를 바로 끝내고 디자인에 들어갔어요. 대신 광고 계정 · 픽셀 준비가 새로 필요해졌어요.' }],
      now: '랜딩 마무리와 광고 세팅을 같이 밀고 있어요. 픽셀 권한 막힘이 광고 시작일을 붙잡고 있어요.',
      lessons: ['채널을 작게 먼저 시험해서 큰돈 쓰기 전에 방향을 바꿀 수 있었어요.', '방향을 바꾸면 새로 필요한 준비(계정 · 권한)가 생겨요. 바꾼 날 바로 목록에 넣어야 해요.'],
      carry: ['새 채널은 2건 정도로 작게 시험하고 숫자로 판단하기', '광고를 쓸 프로젝트는 첫 주에 계정 · 픽셀 권한부터 받기'] } };
    const themes = { demo: true, at: at(0), model: '', r: {
      themes: [{ name: '첫 화면 · 메시지는 "꺼내기 쉬움"', summary: '사람들이 끌린 건 수납보다 꺼내는 장면이라, 랜딩 첫 컷과 광고 소재를 그쪽으로 모으고 있어요.', items: [2, 3] },
        { name: '일정 · 권한은 미리', summary: '광고 시작에서 거꾸로 세면 랜딩과 픽셀이 먼저 끝나야 해요. 외부 권한은 일찍 요청해야 해요.', items: [1, 4] }],
      common: ['외부 협력사가 필요한 일(권한 · 검수)은 프로젝트 첫 주 업무로 올리기'] } };
    return {
      sample: true, sel: { p: 'p1', task: by('비즈니스 계정 · 픽셀 설치'), view: 'flow', lay: 'board', fold: true }, link: {}, ui: { open: {}, lc: {} },
      projects: [
        { id: 'p1', title: '파우치 활성화', area: '회사', color: 'var(--color-accent)', goal: '월 판매 1,000개', start: at(-11), end: at(50), ai: proj,
          briefs, checks: [chk0, proj], reports: [report], themes, kick: null, files: demoFiles,
          ms: [{ id: 'm1', title: '랜딩 제작' }, { id: 'm2', title: '메타 광고 세팅' }, { id: 'm3', title: '롤링 · 확대' }], tasks: t, ins },
        mini('p2', '텀블러 신제품 런칭', 'var(--pt-1)', 0.22, 1),
        mini('p3', '스마트스토어 리뉴얼', 'var(--pt-3)', 0.68, 0),
        mini('p4', 'B2B 납품 제안', 'var(--pt-5)', 0.1, 0)
      ]
    };
  }
  // 예시 데이터의 다른 프로젝트: 목록 · 진척도만 보이는 자리
  function mini(id, title, color, r, blocked) {
    const tasks = Array.from({ length: 10 }, (_, i) => ({ id: id + 't' + i, ms: id + 'm1', title: '업무 ' + (i + 1), s: i < Math.round(r * 10) ? 'done' : i === 9 && blocked ? 'block' : 'wait', start: at(i - 3), due: at(i), after: [], notes: [], check: [] }));
    return { id, title, area: '회사', color, goal: '', start: at(-10), end: at(30), ms: [{ id: id + 'm1', title: '진행' }], tasks, ins: [], mini: true };
  }

  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!S || !S.projects) S = sample();
  // v0.1 저장본: 비중이 숫자로 박혀 있던 단계는 '직접 정함'으로 옮김
  // 예시 프로젝트(p1–p4)인데 내가 손대지 않은 것만 '예시'로 봐요. 내가 만든 업무 · 인사이트 · 작업물(id에 시각) · 내 AI 점검 · 이름 바꿈이 있으면 내 것
  const DEMO = { p1: '파우치 활성화', p2: '텀블러 신제품 런칭', p3: '스마트스토어 리뉴얼', p4: 'B2B 납품 제안' };
  const mine = x => /\d{10,}/.test(x && x.id || '');
  const isDemo = p => DEMO[p.id] === p.title && !p.tasks.some(mine) && !p.ins.some(mine) && !(p.files || []).some(mine) && !(p.briefs || []).some(mine) && !(p.checks || []).some(c => c && !c.demo);
  function fix() { if (S.sample && S.projects.every(isDemo) && !S.projects.some(p => p.briefs && p.files)) S = sample();   // 예전 예시 데이터 → 브리프가 들어간 새 예시 (내 것이 하나도 없을 때만)
    if (S.sample && !S.projects.some(isDemo)) S.sample = false;   // 예시를 다 지웠으면 예시 안내도 끄기
    S.sel.col = null; S.ui && (S.ui.q = '');
    S.ui = { open: {}, lc: {} }; S.projects.forEach(p => { if (!p.checks) p.checks = p.ai && !p.ai.demo ? [p.ai] : []; }); S.sel.lay = S.sel.lay || 'board'; if (S.sel.fold == null) S.sel.fold = true;
    S.projects.forEach(p => p.ms.forEach(m => { if (m.w != null && m.wm == null) m.wm = true; })); }
  fix();
  // 저장: 이 기기에 바로, 데이터가 바뀌었으면 클라우드에도 (아래 SYNC)
  let lastJ = null;
  const save = () => {
    const j = JSON.stringify({ projects: S.projects, link: S.link, sample: S.sample });
    if (j !== lastJ) { if (lastJ !== null) S.savedAt = Date.now(); lastJ = j; if (typeof cloudSave === 'function') cloudSave(); }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  };
  const P = () => S.projects.find(p => p.id === S.sel.p) || S.projects[0];
  const tk = (p, id) => p.tasks.find(t => t.id === id);

  /* ---------- 계산 ---------- */
  // 단계 묶음: 단계에 안 들어간 업무가 있으면 맨 앞에 '단계 없음' 묶음 (단계 없이 업무 목록만으로도 씀)
  const NONE = { id: '', title: '단계 없음', none: true };
  const hasMs = (p, t) => t.ms && p.ms.some(m => m.id === t.ms);
  const inG = (p, g) => p.tasks.filter(t => g.none ? !hasMs(p, t) : t.ms === g.id);
  const groups = p => (p.tasks.some(t => !hasMs(p, t)) || !p.ms.length ? [NONE] : []).concat(p.ms);
  // 비중: 기본은 자동(남은 비중을 고르게), 직접 정한 단계(wm)만 그 값
  function weights(p) {
    const gs = groups(p), man = gs.filter(g => g.wm), fixed = man.reduce((a, g) => a + (+g.w || 0), 0), rest = gs.length - man.length;
    const each = rest ? Math.max(0, 100 - fixed) / rest : 0, o = {};
    gs.forEach(g => { o[g.id] = g.wm ? +g.w || 0 : each; }); o.over = fixed > 100; return o;
  }
  function progress(p, planned) {
    const W = weights(p); let sum = 0, wsum = 0;
    groups(p).forEach(g => {
      const ts = inG(p, g); if (!ts.length) return;
      const k = planned ? ts.filter(t => diff(t.due) < 0).length : ts.filter(t => t.s === 'done').length;
      sum += W[g.id] * k / ts.length; wsum += W[g.id];
    });
    return wsum ? Math.round(sum / wsum * 100) : 0;
  }
  const msPct = (p, m) => { const ts = inG(p, m); return ts.length ? Math.round(ts.filter(t => t.s === 'done').length / ts.length * 100) : 0; };
  const span = ts => ts.length ? [ts.reduce((a, t) => t.start < a ? t.start : a, ts[0].start), ts.reduce((a, t) => t.due > a ? t.due : a, ts[0].due)] : null;
  const nexts = (p, t) => p.tasks.filter(x => x.after.includes(t.id));
  const waitingOn = (p, t) => t.after.map(i => tk(p, i)).filter(x => x && x.s !== 'done');
  // 여유: 뒤에 이어지는 업무가 시작해야 하는 날까지 남은 날 (뒤 업무가 없으면 자기 마감)
  function slack(p, t) {
    const nx = nexts(p, t).filter(x => x.s !== 'done');
    if (!nx.length) return null;
    const lim = nx.reduce((a, x) => Math.min(a, diff(x.start)), Infinity);
    return { days: lim - diff(t.due), by: nx.sort((a, b) => diff(a.start) - diff(b.start))[0] };
  }
  // 우선순위 Top 5 (v186): 막힘 → 마감 가까운 순, 뒤 업무를 붙잡고 있는 것 먼저 · 최대 5개
  // 열린 업무 전체 순서: 곧 시작할(2일 안) 일 먼저 · 막힘 · 마감 · 뒤 일정 순. v223: 내가 정한 순서(p.order)가 있으면 그 순서가 먼저, 없는 업무는 자동 순서대로 뒤에
  function openList(p, autoOnly) {
    const L = p.tasks.filter(t => t.s !== 'done' && !t.repeat)
      .map(t => ({ t, sl: slack(p, t), later: diff(t.start) > 2, score: (t.s === 'block' ? -100 : 0) + diff(t.due) * 2 - nexts(p, t).length }))
      .sort((a, b) => a.later - b.later || a.score - b.score);
    const o = !autoOnly && p.order && p.order.length ? p.order : null; if (!o) return L;
    const pos = x => { const i = o.indexOf(x.t.id); return i < 0 ? 1e6 : i; };
    return L.map((x, i) => ({ x, i })).sort((a, b) => pos(a.x) - pos(b.x) || a.i - b.i).map(y => y.x);
  }
  const pushList = p => openList(p).slice(0, 5);
  const blockedDays = t => t.block ? -diff(t.block.since) : 0;

  /* ---------- 그리기 ---------- */
  // 띠 오른쪽 아이콘 단추 (v195): 작업물 · 인사이트 적기 · 업무 추가 — 올리면(길게 누르면) 이름이 떠요
  // v221: 파일 종류 아이콘은 사용자 시안(file icon.svg)에서 종류별로 떼어 낸 그림을 그대로 써요 (work/fi/*.svg)
  const FIK = { page: 'zip', pack: 'zip', zip: 'zip', img: 'img', pdf: 'pdf', doc: 'txt', text: 'txt' };
  const fic = (k, c) => `<img class="fi${c ? ' ' + c : ''}" src="fi/${FIK[k] || 'txt'}.svg" alt="" draggable="false">`;
  const BI = {
    files: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 2.5h8v8"/><path d="M2.5 5.5h8v8h-8z"/></svg>',
    ins: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 9.5 6.5 14.2 8 9.5 9.5 8 14.2 6.5 9.5 1.8 8 6.5 6.5Z"/></svg>',
    cal: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v10h-11z"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/></svg>',
    add: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v11M2.5 8h11"/></svg>'
  };
  const bandActs = fresh => [['cal', '기록 달력', 'data-act="lc-open"', 'pj-cal'], ['files', '작업물', 'data-act="tab" data-v="files"', 'pj-wf'], fresh ? null : ['ins', '인사이트 적기', 'data-act="tab" data-v="ins"', 'pj-wf'], ['add', '업무 추가', 'data-act="task-add"', 'is-main']]
    .filter(Boolean).map(([k, n, at, c]) => `<button class="pb-btn pb-ic ${c}" type="button" ${at} aria-label="${n}" data-tip="${n}">${BI[k]}</button>`).join('');
  function render() { for (const k in WC) delete WC[k]; side(); main(); aside(); drawer(); aiModal(); recModal(); tiModal(); lcDrawer(); glModal(); mobile(); document.querySelectorAll('#wm .ins-m').forEach(fit); save(); if (FS.view || FS.draft) modal(); ubSync(); }
  // 방향 드로어 (v193): 띠의 연필 → 오른쪽에서 밀려 나와 브리프(목표 · 개요 · 방향성 · 가설)와 방향 기록을 보고 고쳐요. 업무 상세 위에 덮이고, 닫으면 그대로 돌아가요
  let DR = false;
  function drawer() {
    let d = $('#wk-dr'); const p = P();
    if (!d) { d = document.createElement('div'); d.id = 'wk-dr'; d.className = 'wk-dr'; d.innerHTML = '<div class="dr-scrim" data-act="dir-close"></div><section class="dr-p" role="dialog" aria-modal="true" aria-label="프로젝트 방향"></section>'; document.body.append(d); }
    d.classList.toggle('is-on', DR && !!p); document.body.classList.toggle('wk-dr-open', DR && !!p);
    if (!DR || !p) return;
    const pn = d.querySelector('.dr-p'), bd = pn.querySelector('.dr-b'), top = bd ? bd.scrollTop : 0, b = brief(p), left = diff(p.end);
    pn.innerHTML = `<header class="dr-h"><div class="dr-ht"><small>프로젝트 방향${b ? ` · v${b.v}` : ''}</small><h2>${esc(p.title)}</h2>
        <p class="dr-meta">${p.goal ? `<span>목표 ${esc(p.goal)}</span><i></i>` : ''}<span>기간 ${mdw(p.start)} ~ ${mdw(p.end)}</span><i></i><span>${left >= 0 ? `마감까지 ${left}일` : `마감 ${-left}일 지남`}</span></p></div>
        <button class="ib" type="button" data-act="dir-close" aria-label="닫기">${I.x}</button></header>
      <div class="dr-b">${briefView(p, true)}</div>`;
    pn.querySelector('.dr-b').scrollTop = top;
  }
  function dirOpen(on) { DR = on; drawer(); if (on) { const x = $('#wk-dr .dr-p .ib'); x && x.focus({ preventScroll: true }); } }

  // 왼쪽 메뉴 접기 (v202): 접으면 아이콘 · 프로젝트 색 점만 남는 좁은 띠 · 이 기기에 기억
  // v210: 접힌 상태가 기본 · 새 저장 이름(.side2)이라 예전에 '펼침'으로 남은 기기도 한 번은 접혀서 시작해요
  const SIDE = { off: (() => { try { return localStorage.getItem(KEY + '.side2') !== 'on'; } catch (e) { return true; } })() };
  const sideApply = () => document.body.classList.toggle('wk-side-off', SIDE.off);
  sideApply();
  // 접힌 메뉴의 이름표 (v213): 메뉴 칸이 넘침을 잘라서 ::after 대신 화면에 뜨는 이름표 하나를 아이콘 오른쪽에 바로 띄워요
  const RT = document.createElement('div'); RT.className = 'wk-rtip'; RT.setAttribute('role', 'tooltip'); document.body.append(RT);
  const rtHide = () => RT.classList.remove('is-on');
  function rtShow(el) {
    if (!SIDE.off || !el || !el.dataset.rtip) return rtHide();
    const r = el.getBoundingClientRect(); RT.textContent = el.dataset.rtip;
    RT.style.left = Math.round(r.right + 8) + 'px'; RT.style.top = Math.round(r.top + r.height / 2) + 'px'; RT.classList.add('is-on');
  }
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('#side [data-rtip]'); if (el) rtShow(el); else if (RT.classList.contains('is-on')) rtHide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('#side [data-rtip]'); if (el && el.matches(':focus-visible')) rtShow(el); else rtHide(); });
  document.addEventListener('scroll', rtHide, true);
  function sideFold() { rtHide(); SIDE.off = !SIDE.off; try { localStorage.setItem(KEY + '.side2', SIDE.off ? 'off' : 'on'); } catch (e) { } sideApply(); side(); }
  function side() {
    const all = S.projects.flatMap(p => p.tasks.map(t => ({ p, t })));
    const todayN = all.filter(x => isTd(x.t) || (x.t.s !== 'done' && diff(x.t.start) <= 0 && diff(x.t.due) >= 0)).length;
    const weekN = all.filter(x => x.t.s !== 'done' && diff(x.t.due) >= 0 && diff(x.t.due) <= 6).length;
    const blockN = all.filter(x => x.t.s === 'block').length;
    const insN = S.projects.reduce((a, p) => a + p.ins.length, 0);
    $('#side').innerHTML = `
      <div class="sd-h"><span>모아 보기</span><button class="ib sd-fold" type="button" data-act="side-fold" aria-label="${SIDE.off ? '왼쪽 메뉴 펼치기' : '왼쪽 메뉴 접기'}" data-rtip="${SIDE.off ? '메뉴 펼치기' : '메뉴 접기'} · [">${I.sideP}</button></div>
      ${[['today', I.today, '오늘 할 일', todayN], ['week', I.week, '이번 주 마감', weekN], ['block', I.block, '막힌 일', blockN], ['ins', I.bulb, '인사이트 전체', insN]].map(([k, ic, n, c]) =>
        `<button class="sd-i" type="button" data-act="col" data-v="${k}" aria-current="${S.sel.col === k}" data-rtip="${n} · ${c}">${ic}<span class="t">${n}</span><span class="n${k === 'block' && c ? ' bad' : ''}">${c}</span></button>`).join('')}
      <div class="sd-h"><span>프로젝트</span><button class="ib" type="button" data-act="proj-add" aria-label="프로젝트 추가">${I.plus}</button></div>
      ${S.projects.map(p => { const g = progress(p); return S.ui.pdel === p.id ? `<div class="sd-del"><p><b>‘${esc(p.title)}’</b>을(를) 지울까요?<small>업무 ${p.tasks.length}개 · 인사이트 ${p.ins.length}개도 함께 지워져요</small></p>
          <div><button class="btn btn--line btn--sm" type="button" data-act="pdel-no">취소</button><button class="btn btn--sm sd-del-go" type="button" data-act="pdel-go" data-id="${p.id}">지우기</button></div></div>` : `<div class="sd-pw">
        <button class="sd-i sd-p" type="button" data-act="proj" data-id="${p.id}" data-rtip="${esc(p.title)} · ${g}%" aria-current="${!S.sel.col && p.id === S.sel.p}">
          <span class="pdot" style="background:${p.color}"></span><span class="t">${esc(p.title)}</span><span class="n">${g}%</span>
          <span class="pbar"><i style="width:${g}%"></i></span></button><button class="sd-x" type="button" data-act="pdel" data-id="${p.id}" aria-label="프로젝트 지우기" title="프로젝트 지우기">${I.x}</button></div>`; }).join('')}
      ${S.sample ? `<div class="sd-sample"><b>예시 프로젝트가 섞여 있어요</b><p>파우치 등 예시는 둘러보기용이에요. 예시만 지우고, 내가 만든 프로젝트는 그대로 둬요.</p><button class="btn btn--line btn--sm" type="button" data-act="clear-sample">예시 지우기</button></div>` : ''}`;
  }

  // Today 게이지: 오늘로 정한 업무와 오늘 끝낸 업무 중 끝낸 수 (끝낸 수/전체). 둘 다 없으면 빈 막대 + '–'
  function tdGauge(p, c) {
    const { n, d } = tdOf(p), w = n ? Math.round(d / n * 100) : 0;
    return `<i${c ? ` class="${c}"` : ''}><s style="width:${w}%"></s></i>${n ? `<b class="num">${d}</b><small>/${n}</small>` : '<b class="num td-none" title="업무에서 ‘오늘’을 눌러 정해요">–</b><small></small>'}`;
  }
  // 스크롤해 위 띠가 가려지면 한 줄 띠가 위에 붙어요 (v189): 이름 | Finish | Today | AI 한 줄 | 단추
  function miniBar(p, g, plan, fresh) {
    const a = p.ai, R = a && a.r, on = SYNCMINI.on ? ' is-on' : '';
    return `<div class="pj-mini-w"><div class="pj-mini${on}" aria-hidden="${!SYNCMINI.on}">
      <span class="pm-t"><button class="pm-tn" type="button" data-act="mini-top" title="맨 위로 · 이름 고치기"><b>${esc(p.title)}</b></button><button class="pm-pen" type="button" data-act="dir-open" title="방향 보기 · 고치기" aria-label="방향 보기 · 고치기">${I.pen}</button></span><i class="pm-d"></i>
      <span class="pm-r fin" role="button" tabindex="0" data-act="gl-open" data-v="fin" title="Finish 업무 목록 보기"><em>Finish</em><i><s style="width:${g}%"></s></i><b class="num">${g}</b><small>%</small></span><i class="pm-d"></i>
      <span class="pm-r tdy" role="button" tabindex="0" data-act="gl-open" data-v="tdy" title="Today 업무 목록 보기 · 오늘로 정하거나 오늘 끝낸 업무 중 끝낸 수"><em>Today</em>${tdGauge(p)}</span>${fresh ? '' : '<i class="pm-d d3"></i>'}
      ${fresh ? '<span class="pm-ai"></span>' : `<button class="pm-ai" type="button" data-act="mini-ai" title="AI 방향 점검 보기">${I.spark}<b>AI</b>${R ? `<span>${esc(R.summary)}</span>` : '<span class="off">아직 방향 점검 전이에요</span>'}${I.chR}</button>`}
      <span class="pm-sp"></span><span class="pm-acts">${bandActs(fresh)}</span>
    </div></div>`;
  }
  const SYNCMINI = { on: false };
  function miniCheck() {
    const m = $('#main'), band = $('.pj-band'), bar = $('.pj-mini'); if (!m || !bar) return;
    const on = !!band && band.getBoundingClientRect().bottom < m.getBoundingClientRect().top + 8;
    if (on === SYNCMINI.on && bar.classList.contains('is-on') === on) return;
    SYNCMINI.on = on; bar.classList.toggle('is-on', on); bar.setAttribute('aria-hidden', String(!on));
  }
  /* ---------- 모아 보기 · 찾기: 모든 프로젝트에서 모아 한 목록으로 (누르면 그 프로젝트 · 업무로) ---------- */
  const COL = { today: ['오늘 할 일', '오늘로 정한 업무 먼저 · 시작했고 마감이 지나지 않은 업무'], week: ['이번 주 마감', '오늘부터 7일 안에 마감'], block: ['막힌 일', '막힘으로 표시한 업무'], ins: ['인사이트 전체', '최근에 남긴 순'], q: ['찾기', '업무 · 인사이트 · 메모에서'] };
  function colView() {
    const k = S.sel.col, [ttl, cap] = COL[k], q = (S.ui.q || '').trim().toLowerCase(), has = v => String(v || '').toLowerCase().includes(q);
    const all = S.projects.flatMap(p => p.tasks.map(t => ({ p, t })));
    const ts = k === 'today' ? all.filter(x => isTd(x.t) || (x.t.s !== 'done' && diff(x.t.start) <= 0 && diff(x.t.due) >= 0))
      : k === 'week' ? all.filter(x => x.t.s !== 'done' && diff(x.t.due) >= 0 && diff(x.t.due) <= 6)
      : k === 'block' ? all.filter(x => x.t.s === 'block')
      : k === 'q' && q ? all.filter(x => has(x.t.title) || (x.t.block && has(x.t.block.why)) || x.t.check.some(c => has(c[0])) || x.t.notes.some(n => has(n.text || n))) : [];
    ts.sort((a, b) => (k === 'today' ? (isTd(a.t) ? 0 : 1) - (isTd(b.t) ? 0 : 1) : 0) || (a.t.s === 'block' ? 0 : 1) - (b.t.s === 'block' ? 0 : 1) || diff(a.t.due) - diff(b.t.due));
    const ins = k === 'ins' || (k === 'q' && q) ? S.projects.flatMap(p => p.ins.filter(n => k === 'ins' || has(n.text) || has(n.memo)).map(n => ({ p, n }))).sort((a, b) => a.n.date < b.n.date ? 1 : -1) : [];
    // v198: 프로젝트별로 묶어요 · 머리줄(색 점 · 이름 · 건수 · 선) 아래 그 프로젝트 업무 · 가장 급한 업무가 있는 프로젝트부터
    const byP = xs => { const m = new Map(); xs.forEach(x => { if (!m.has(x.p)) m.set(x.p, []); m.get(x.p).push(x); }); return [...m]; };
    const grp = (xs, row) => byP(xs).map(([p, rs]) => `<div class="cv-g"><div class="cv-gh"><i class="pdot" style="background:${p.color}"></i><b>${esc(p.title)}</b><span class="num">${rs.length}</span><i class="cv-ln"></i></div>
      <div class="push">${rs.map(row).join('')}</div></div>`).join('');
    const tRow = ({ p, t }) => `<button class="push-r cv-r" type="button" data-act="col-go" data-p="${p.id}" data-id="${t.id}">
      <span class="tt"><b>${esc(t.title)}</b><small>${t.s === 'block' && t.block ? `<em>${blockedDays(t)}일째 막힘</em>${t.block && t.block.why ? ` · ${esc(t.block.why)}` : ""}` : esc(msName(p, t))}</small></span>
      ${tdBtn(t)}<span class="st" data-s="${t.s}">${ST[t.s]}</span><span class="due${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${dueTxt(t.due)}</span></button>`;
    const nRow = ({ p, n }) => { const t = n.task && tk(p, n.task); return `<button class="push-r cv-r cv-n" type="button" data-act="col-ins" data-p="${p.id}">
      <span class="tt"><b>${esc(n.text)}</b>${n.memo ? `<small class="cv-m">${esc(n.memo)}</small>` : ''}${t ? `<small>${esc(t.title)}</small>` : ''}</span><span></span><span class="due">${md(n.date)}</span></button>`; };
    const n = ts.length + ins.length;
    const body = k === 'q' && !q ? '<p class="wf-empty">찾을 말을 적어 주세요 · 업무 이름 · 할 일 · 막힌 이유 · 인사이트에서 찾아요</p>'
      : !n ? `<p class="wf-empty">${k === 'q' ? `‘${esc(S.ui.q.trim())}’이(가) 들어간 업무 · 인사이트가 없어요` : k === 'block' ? '막힌 일이 없어요' : k === 'ins' ? '아직 남긴 인사이트가 없어요' : '해당하는 업무가 없어요'}</p>`
      : `${ts.length ? grp(ts, tRow) : ''}${ins.length ? `${k === 'q' && ts.length ? '<div class="sec-h cv-sub"><h2>인사이트</h2></div>' : ''}${grp(ins, nRow)}` : ''}`;
    return `<section class="sec cv"><div class="sec-h"><h2>${k === 'q' && q ? `‘${esc(S.ui.q.trim())}’ 찾기` : ttl}</h2><span class="cap">${cap}${n ? ` · ${n}건` : ''} · 모든 프로젝트</span></div>${body}</section>`;
  }
  // 현재 단계 → 후속 단계 · 이번 목표 (v203): 등록된 단계와 업무 상태로만 보여 주고, 애매하면 단정하지 않아요
  function stageStrip(p) {
    const st = p.ms.map(m => { const ts = p.tasks.filter(t => t.ms === m.id && !t.repeat), dn = ts.filter(t => t.s === 'done').length;
      const a = ts.map(t => t.start || t.due).filter(Boolean).sort()[0], b = ts.map(t => t.due).filter(Boolean).sort().pop();
      return { m, n: ts.length, dn, act: ts.some(t => t.s === 'doing' || t.s === 'block'), over: ts.length && dn === ts.length, rg: a && b && !KDR.test(m.title) ? `${md(a)}–${md(b)}` : '' }; });
    const live = st.filter(x => x.n && !x.over), act = live.filter(x => x.act);
    const cur = act.length ? act : live.slice(0, 1), last = cur.length ? st.indexOf(cur[cur.length - 1]) : -1;
    const nx = last < 0 ? [] : st.slice(last + 1).filter(x => !x.over && !cur.includes(x)), more = nx.length - 2;
    const lab = x => `<b>${esc(x.m.title)}</b>${x.rg ? `<small>${x.rg}</small>` : ''}<small class="num">${x.dn}/${x.n}</small>`;
    const tag = !cur.length ? '' : act.length > 1 ? '<span class="ck-tag">여러 단계 진행 중</span>' : act.length ? '' : '<span class="ck-tag">시작 전</span>';
    const flowH = !p.ms.length ? '<span class="ck-off">아직 단계가 없어요 · 아래 흐름에서 단계를 만들어요</span>'
      : !cur.length ? '<span class="ck-off">모든 단계를 끝냈어요</span>'
      : `${cur.map(x => `<span class="ck-st is-cur"><i></i>${lab(x)}</span>`).join('<span class="ck-and">·</span>')}${tag}${nx.slice(0, 2).map(x => `<span class="ck-ar">→</span><span class="ck-st">${lab(x)}</span>`).join('')}${more > 0 ? `<span class="ck-ar">→</span><span class="ck-off">외 ${more}단계</span>` : ''}`;
    const R = p.ai && p.ai.r, fc = R && R.status && R.time && R.time.focus;   // 단계 목표는 따로 적는 칸이 없어요 → 미설정, 점검 결과가 있으면 제안으로만
    const goalH = `<span class="ck-off">미설정</span>${fc ? `<span class="ck-sg"><span class="ck-tag ck-tag-ai">AI 제안 · 미확정${p.ai.demo ? ' · 예시' : ''}</span>${esc(fc)}</span>` : ''}`;
    const blocks = p.tasks.filter(t => t.s === 'block'), late = p.tasks.filter(t => t.s !== 'done' && t.s !== 'block' && !t.repeat && t.due && diff(t.due) < 0);
    const chk = blocks.length || late.length ? `<div class="ck-line"><span class="ck-k">확인할 것</span><div class="ck-v">${blocks.length ? `<button class="ck-lk bad" type="button" data-act="col" data-v="block">막힌 일 ${blocks.length}건</button>` : ''}${late.length ? `<span class="ck-late" title="${esc(late.map(t => t.title).join(' · '))}">마감 지난 일 ${late.length}건 · 막힌 건 아니에요</span>` : ''}</div></div>` : '';
    return `<div class="ck-strip"><div class="ck-line"><span class="ck-k">현재 단계</span><div class="ck-v ck-flow">${flowH}</div></div>
      <div class="ck-line"><span class="ck-k">이번 목표</span><div class="ck-v">${goalH}</div></div>${chk}</div>`;
  }
  function main() {
    if (S.sel.col && COL[S.sel.col]) { $('#main').innerHTML = colView(); return; }
    const p = P(), g = progress(p), plan = progress(p, true), gap = g - plan;
    const pl = pushList(p), fresh = !p.tasks.length;   // 업무가 아직 없는 새 프로젝트: 숫자 칸 · AI 점검 대신 브리프부터
    const uf = upFocus();
    if (S.sel.view === 'files') S.sel.view = 'flow';   // v207: 작업물은 따로 페이지로 (예전 탭 상태는 흐름으로)
    $('#main').innerHTML = `${miniBar(p, g, plan, fresh)}
      <div class="pj-band">
        <div class="pb-id"><div class="pb-t"><input class="pj-title" data-pj="title" value="${esc(p.title)}" maxlength="40" aria-label="프로젝트 이름" spellcheck="false"><button class="pb-pen" type="button" data-act="dir-open" title="방향 보기 · 고치기" aria-label="방향 보기 · 고치기">${I.pen}</button></div>
          <div class="pb-goal"><label class="pj-g">목표 :<input data-pj="goal" value="${esc(p.goal || '')}" placeholder="예: 월 판매 1,000개" maxlength="40" size="${Math.max(10, (p.goal || '').length + 2)}"></label></div></div>
        <div class="pb-gauge" title="Finish = 지금 진척도 (계획상 오늘까지 ${plan}%) · Today = 오늘로 정하거나 오늘 끝낸 업무 중 끝낸 수">
          <em>Finish</em><i class="fin"><s style="width:${g}%"></s></i><b class="num">${g}</b><small>%</small>
          <em>Today</em>${tdGauge(p, 'tdy')}<button class="pg-hit pg-fin" type="button" data-act="gl-open" data-v="fin" aria-label="Finish 업무 목록 보기"></button><button class="pg-hit pg-tdy" type="button" data-act="gl-open" data-v="tdy" aria-label="Today 업무 목록 보기"></button></div>
        <dl class="pb-meta"><dt>기간</dt><dd class="dt-dates"><label class="dpick"><span>${mdw(p.start)}</span><input type="date" data-pj="start" value="${p.start}" aria-label="프로젝트 시작일"></label> ~ <label class="dpick"><span>${mdw(p.end)}</span><input type="date" data-pj="end" value="${p.end}" aria-label="프로젝트 마감일"></label></dd>
          <dt>마감까지</dt><dd>${diff(p.end) >= 0 ? `${diff(p.end)}일 남음` : `${-diff(p.end)}일 지남`}</dd></dl>
        <div class="pb-acts">${bandActs(fresh)}</div>
      </div>
      ${S.sel.pg === 'files' ? wpView(p) : `
      <div class="pj-sep"></div>
      ${fresh ? startView(p) : `${stageStrip(p)}
      <div class="ck-grid">
        <section class="sec ck-do">${ckDo(p, pl)}</section>
        <div class="ck-ai">${aiDir(p, true)}</div>
      </div>
      <section class="sec">
        <div class="vtabs" role="tablist">
          ${[['flow', '흐름', p.tasks.length], ['gantt', '타임라인', ''], ['cal', '캘린더', ''], ['ins', '인사이트', p.ins.length], ['files', '작업물', (p.files || []).length], ['brief', '방향', (p.briefs || []).length ? 'v' + brief(p).v : ''], ['aih', 'AI 기록', aihItems(p).length || '']].map(([v, n, c]) => `<button type="button" role="tab" data-act="tab" data-v="${v}" aria-selected="${S.sel.view === v}">${n}${c !== '' ? `<small>${c}</small>` : ''}</button>`).join('')}
          <div class="r">${S.sel.view === 'gantt' ? `<span class="legend">${['doing', 'block', 'wait', 'done'].map(k => `<span><i data-s="${k}"></i>${ST[k]}</span>`).join('')}</span>` : ''}</div>
        </div>
        <div class="vbody">${S.sel.view === 'gantt' ? gantt(p) : S.sel.view === 'cal' ? calendar(p) : S.sel.view === 'ins' ? insights(p) : S.sel.view === 'brief' ? briefView(p) : S.sel.view === 'aih' ? aihView(p) : flow(p)}</div>
      </section>`}`}`;
    miniCheck(); upRefocus(uf); ckFit();
  }
  /* 지금 실행할 일 (v233): 제목 자리에 Top 5 | Today 탭 — 창 안 탭과 같은 기울임 글씨. Top 5 는 우선순위 앞 5개, Today 는 오늘 몫(안 끝낸 것 먼저 · 끝낸 건 파랑 + 시각)
     연필은 지금 탭 그대로 창을 열어요. 고른 탭은 S.sel.ck 에 남아요 */
  function ckDo(p, pl) {
    const td = S.sel.ck === 'tdy', { n, d } = tdOf(p), mine = !!(p.order && p.order.length);
    const head = `<div class="sec-h ck-h"><div class="gl-tabs ck-tabs" role="tablist" aria-label="지금 실행할 일"><button type="button" role="tab" data-act="ck-tab" data-v="top" aria-selected="${!td}">Top 5</button><button type="button" role="tab" data-act="ck-tab" data-v="tdy" aria-selected="${td}">Today${n ? `<small class="num">${d}/${n}</small>` : ''}</button></div>
      <span class="cap">${td ? (n ? `오늘 몫 ${n}개 · 끝낸 ${d}개` : '오늘 끝낼 몫') : mine ? '내가 정한 순서' : ''}</span><button class="po-ed" type="button" data-act="gl-open" data-v="${td ? 'tdy' : 'top'}" aria-label="${td ? 'Today 고치기' : '순서 고치기'}" title="${td ? 'Today 고치기' : '순서 고치기'}">${I.pen}</button></div>`;
    if (td) {
      const ts = p.tasks.filter(t => isTd(t) || doneOn(t) === iso(T0)), L = tdSort(p, ts.filter(t => t.s !== 'done')).concat(ts.filter(t => t.s === 'done'));
      return head + (L.length ? `<div class="push">${L.map((t, i) => { const dn = t.s === 'done';
        return `<button class="push-r${dn ? ' is-done' : ''}" type="button" data-act="task" data-id="${t.id}" aria-current="${t.id === S.sel.task}">
          <span class="k${t.s === 'block' ? ' bad' : ''}">${dn ? CK_OK : i + 1}</span><span class="tt"><b>${esc(t.title)}</b><small>${esc(msName(p, t))}</small></span>
          <span></span><span class="st" data-s="${t.s}">${ST[t.s]}</span><span class="due${!dn && diff(t.due) <= 1 ? ' hot' : ''}">${dn ? doneTxt(t).replace(/^\S+ /, '').replace(' 완료', '') : dueTxt(t.due)}</span></button>`; }).join('')}</div>`
        : `<p class="ck-none">오늘로 정한 업무가 없어요 · <button type="button" class="ck-lk" data-act="gl-open" data-v="tdy">Today에서 고르기</button></p>`);
    }
    return head + (pl.length ? `<div class="push">${pl.map((x, i) => { const t = x.t, w = waitingOn(p, t);
          // 단계 이름은 위 단계 줄에 있어서, 막힘 · 여유 · 기다림처럼 이유가 있을 때만 한 줄 더
          const why = t.s === 'block' ? `<em>${blockedDays(t)}일째 막힘</em>${t.block && t.block.why ? ` · ${esc(t.block.why)}` : ""}`
            : x.sl ? `${esc(x.sl.by.title)}(${md(x.sl.by.start)}부터) 앞 단계 · ${x.sl.days <= 0 ? '<em>여유 없음</em>' : `여유 ${x.sl.days}일`}`
            : w.length ? `${esc(w[0].title)} 끝나야 시작` : '';
          return `<button class="push-r" type="button" data-act="task" data-id="${t.id}" aria-current="${t.id === S.sel.task}">
            <span class="k${t.s === 'block' ? ' bad' : ''}">${i + 1}</span><span class="tt"><b>${esc(t.title)}</b>${why ? `<small>${why}</small>` : ''}</span>
            ${tdBtn(t)}<span class="st" data-s="${t.s}">${ST[t.s]}</span><span class="due${diff(t.due) <= 1 ? ' hot' : ''}">${dueTxt(t.due)}</span></button>`; }).join('')}</div>` : '<p class="ck-none">지금 실행할 열린 업무가 없어요</p>');
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="ck-tab"]'); if (!b) return; e.stopPropagation(); S.sel.ck = b.dataset.v; render(); }, true);
  const CK_OK = '<svg class="i s" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7"/></svg>';
  // 나란히 놓인 '지금 실행할 일'과 AI insight 끝선 맞추기 (v209): 왼쪽 칸 높이에 맞춰 줄글이 보일 줄 수를 정하고 넘치면 '…'. 위아래로 쌓이면 CSS의 6줄 그대로
  let CKRO = null;
  function ckFit() {
    if (CKRO) { CKRO.disconnect(); CKRO = null; }
    const dEl = $('#main .ck-do'), aEl = $('#main .ck-ai');
    if (!dEl || !aEl || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const card = aEl.querySelector('.aid'), pr = aEl.querySelector('.aid-prose');
      if (!card || !pr) return;
      pr.style.webkitLineClamp = ''; pr.style.display = ''; card.style.minHeight = '';
      if (Math.abs(dEl.getBoundingClientRect().top - aEl.getBoundingClientRect().top) > 2) return;   // 쌓인 배치
      const target = dEl.getBoundingClientRect().height, cs = getComputedStyle(pr), lh = parseFloat(cs.lineHeight) || 24;
      const text = pr.clientHeight - parseFloat(cs.paddingTop), fixed = card.getBoundingClientRect().height - text;
      const n = Math.floor((target - fixed + 0.5) / lh);
      if (n < 1) pr.style.display = 'none'; else pr.style.webkitLineClamp = String(n);   // 왼쪽이 아주 짧으면 줄글은 빼고 진단 한 줄 + 상세 보기만
      card.style.minHeight = target + 'px';
    };
    let raf = 0;
    CKRO = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
    CKRO.observe(dEl); CKRO.observe(aEl.parentElement);
    fit();
  }
  const msName = (p, t) => (p.ms.find(m => m.id === t.ms) || NONE).title;

  /* ---------- 흐름: 단계 칸(옆으로 넘김) · 목록 ----------
     단계는 자유롭게: 추가 · 이름 고치기 · 지우기(안의 업무 옮기기) · 끌어서 순서 바꾸기 · 비중 자동/직접.
     업무 카드는 다른 단계로 끌어 옮겨요. 단계가 4개 이상이면 위에 단계 띠(누르면 그 칸으로). 다 된 단계는 접혀요 */
  function flow(p) {
    const gs = groups(p), W = weights(p), many = gs.length > 3;
    const bar = `<div class="fl-bar">
      <div class="seg fl-seg" role="group" aria-label="보기">${[['board', '칸'], ['list', '목록']].map(([v, n]) => `<button type="button" data-act="lay" data-v="${v}" aria-pressed="${S.sel.lay === v}">${n}</button>`).join('')}</div>
      <label class="fl-fold"><input type="checkbox" data-act="fold" ${S.sel.fold ? 'checked' : ''}><span>다 된 단계 접기</span></label>
      ${W.over ? '<span class="fl-warn">직접 정한 비중이 100%를 넘어요</span>' : ''}
      <button class="btn btn--line btn--sm fl-add fl-rec" type="button" data-act="rec-open">${I.spark}AI 업무 추천${wonTag('rec', p)}</button>
      <button class="btn btn--line btn--sm" type="button" data-act="ms-add">${I.plus}단계 추가</button></div>`;
    const strip = many && S.sel.lay === 'board' ? `<div class="mstrip" role="list">${gs.map((g, i) => { const pc = msPct(p, g); return `<button type="button" role="listitem" data-act="ms-go" data-g="${g.id}" class="${pc === 100 ? 'done' : ''}">
      <span class="no">${g.none ? '–' : noOf(p, g)}</span><span class="t">${esc(g.title)}</span><span class="pc num">${pc}%</span></button>${i < gs.length - 1 ? '<i aria-hidden="true"></i>' : ''}`; }).join('')}</div>` : '';
    return bar + strip + (S.sel.lay === 'list' ? listView(p, gs, W) : board(p, gs, W));
  }
  const noOf = (p, g) => p.ms.indexOf(g) + 1;
  const wTxt = (g, W) => `비중 ${Math.round(W[g.id])}%${g.wm ? ' · 직접' : ''}`;
  const folded = (p, g) => S.sel.fold && !g.none && inG(p, g).length && msPct(p, g) === 100 && !S.ui.open[g.id];

  function board(p, gs, W) {
    return `<div class="board${gs.length > 3 ? ' many' : ''}" id="board">${gs.map(g => {
      const ts = inG(p, g), pc = msPct(p, g), sp = span(ts);
      if (folded(p, g)) return `<button class="ms fold" type="button" data-act="ms-open" data-g="${g.id}" data-col="${g.id}" title="${esc(g.title)} 펼치기">
        <span class="no done">${noOf(p, g)}</span><span class="vt">${esc(g.title)}</span><span class="ok">${ts.length}/${ts.length}</span></button>`;
      return `<div class="ms${g.none ? ' none' : ''}" data-col="${g.id}" data-dropg="${g.id}">
        <div class="ms-h" ${g.none ? '' : `draggable="true" data-dragms="${g.id}"`}>
          ${g.none ? '<span class="no off">–</span>' : `<span class="no${pc === 100 ? ' done' : ''}">${noOf(p, g)}</span>`}
          ${S.ui.edit === g.id ? `<input class="ms-in" data-msname="${g.id}" value="${esc(g.title)}" maxlength="30" aria-label="단계 이름">` : `<h3 ${g.none ? '' : `data-act="ms-rename" data-g="${g.id}" title="눌러서 이름 고치기"`}>${esc(g.title)}</h3>`}
          <span class="pc">${pc}%</span>
          ${g.none ? '' : `<button class="ib ms-more" type="button" data-act="ms-menu" data-g="${g.id}" aria-label="${esc(g.title)} 단계 메뉴" aria-expanded="${S.ui.menu === g.id}">${I.more}</button>`}
          <span class="meta num">${sp ? `${md(sp[0])} – ${md(sp[1])} · ` : ''}${wTxt(g, W)} · ${ts.filter(t => t.s === 'done').length}/${ts.length}</span><span class="pbar"><i style="width:${pc}%"></i></span>
          ${S.ui.menu === g.id ? msMenu(p, g, W) : ''}</div>
        ${S.ui.del === g.id ? delBox(p, g) : ''}
        <div class="ms-body">${ts.map(t => card(p, t)).join('') || '<p class="ms-empty">업무를 여기로 끌어 오거나 추가해요</p>'}</div>
        <button class="ms-add" type="button" data-act="task-add" data-g="${g.id}">${I.plus}업무 추가</button></div>`; }).join('')}</div>`;
  }
  function msMenu(p, g, W) {
    const i = p.ms.indexOf(g);
    return `<div class="menu" role="menu">
      <button type="button" role="menuitem" data-act="ms-rename" data-g="${g.id}">이름 고치기</button>
      <div class="menu-w"><span>비중</span><input class="num" type="number" min="0" max="100" step="5" data-msw="${g.id}" value="${Math.round(W[g.id])}" aria-label="비중(%)"><span>%</span>
        <button type="button" class="${g.wm ? '' : 'on'}" data-act="ms-wauto" data-g="${g.id}">자동</button></div>
      <button type="button" role="menuitem" data-act="ms-move" data-g="${g.id}" data-d="-1" ${i <= 0 ? 'disabled' : ''}>왼쪽으로</button>
      <button type="button" role="menuitem" data-act="ms-move" data-g="${g.id}" data-d="1" ${i >= p.ms.length - 1 ? 'disabled' : ''}>오른쪽으로</button>
      ${(() => { const n = inG(p, g).filter(t => !t.desc).length; return n ? `<button type="button" role="menuitem" data-act="ms-desc" data-g="${g.id}">${I.spark}설명 없는 업무 ${n}개 AI로 채우기${wonTag('desc', p)}</button>` : ''; })()}
      <button type="button" role="menuitem" class="bad" data-act="ms-del" data-g="${g.id}">단계 지우기</button></div>`;
  }
  function delBox(p, g) {
    const n = inG(p, g).length, i = p.ms.indexOf(g), prev = p.ms[i - 1], next = p.ms[i + 1];
    return `<div class="delbox"><b>‘${esc(g.title)}’ 안의 업무 ${n}개를 어떻게 할까요?</b>
      ${prev ? `<button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="${prev.id}">앞 단계 ‘${esc(prev.title)}’로 옮기기</button>` : ''}
      ${next ? `<button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="${next.id}">뒤 단계 ‘${esc(next.title)}’로 옮기기</button>` : ''}
      <button type="button" class="btn btn--line btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="">단계 없이 남기기</button>
      <div class="delbox-f"><button type="button" class="btn btn--danger btn--sm" data-act="ms-del-go" data-g="${g.id}" data-to="-">업무까지 지우기</button><button type="button" class="btn btn--ghost btn--sm" data-act="ms-del-x">취소</button></div></div>`;
  }

  function listView(p, gs, W) {
    return `<div class="lv">${gs.map(g => {
      const ts = inG(p, g), pc = msPct(p, g), sp = span(ts), shut = S.ui.lc[g.id] != null ? S.ui.lc[g.id] : folded(p, g);
      return `<section class="lv-g" data-dropg="${g.id}">
        <div class="lv-h" ${g.none ? '' : `draggable="true" data-dragms="${g.id}"`}>
          <button class="lv-tg" type="button" data-act="lv-tg" data-g="${g.id}" aria-expanded="${!shut}" aria-label="${esc(g.title)} ${shut ? '펼치기' : '접기'}"><svg class="i s" viewBox="0 0 16 16"><path d="m6 4 4 4-4 4"/></svg></button>
          ${g.none ? '<span class="no off">–</span>' : `<span class="no${pc === 100 ? ' done' : ''}">${noOf(p, g)}</span>`}
          ${S.ui.edit === g.id ? `<input class="ms-in" data-msname="${g.id}" value="${esc(g.title)}" maxlength="30" aria-label="단계 이름">` : `<b ${g.none ? '' : `data-act="ms-rename" data-g="${g.id}"`}>${esc(g.title)}</b>`}
          <span class="lv-bar"><i style="width:${pc}%"></i></span><span class="pc num">${pc}%</span>
          <span class="meta num">${sp ? `${md(sp[0])} – ${md(sp[1])}` : ''}</span><span class="meta">${wTxt(g, W)}</span><span class="meta num">${ts.filter(t => t.s === 'done').length}/${ts.length}</span>
          ${g.none ? '<span></span>' : `<button class="ib ms-more" type="button" data-act="ms-menu" data-g="${g.id}" aria-label="${esc(g.title)} 단계 메뉴">${I.more}</button>`}
          ${S.ui.menu === g.id ? msMenu(p, g, W) : ''}</div>
        ${S.ui.del === g.id ? delBox(p, g) : ''}
        ${shut ? '' : `<div class="ms-body">${ts.map(t => { const w = waitingOn(p, t), ni = p.ins.filter(x => x.task === t.id).length;
          return `<button class="lv-r" type="button" draggable="true" data-dragtask="${t.id}" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}">
            <span class="st" data-s="${t.s}">${ST[t.s]}</span><b>${esc(t.title)}</b>
            <span class="dep">${t.s !== 'done' && w.length ? `${I.dep}${esc(w[0].title)}${w.length > 1 ? ` 외 ${w.length - 1}` : ''}` : t.s === 'block' && t.block ? `<em>${esc(t.block.why)}</em>` : ''}</span>
            <span class="ni">${ni ? `${I.ins}${ni}` : ''}</span>
            <span class="due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${t.repeat ? esc(t.repeat) : `${md(t.start)} – ${md(t.due)}`}</span>
            <span class="dd num">${t.s === 'done' ? '완료' : t.repeat ? '' : dueTxt(t.due)}</span>${tdBtn(t)}${xBtn(t)}</button>`; }).join('') || '<p class="ms-empty">업무를 여기로 끌어 오거나 추가해요</p>'}</div>`}
      </section>`; }).join('')}</div>`;
  }
  // 카드 · 목록 줄 안의 지우기 X: 올렸을 때만 보여요 (카드가 단추라 안쪽은 span role=button)
  // 오늘로 정하기 (v217): 업무마다 '오늘' 날짜를 붙여 두면 그날 Today 게이지에 모여요. 날짜가 바뀌면 저절로 풀려요(못 끝낸 업무도 다음 날엔 다시 고르기)
  const isTd = t => !!t && t.today === iso(T0);
  // v227: 오늘 끝낸 업무도 Today 에 세요 — 오늘로 정한 업무 + (정하지 않았어도) 오늘 완료로 바꾼 업무. 끝낸 수/전체
  // 상태 바꾸기 (v230): 그날 기록(t.log)에 남기고, 바꾼 시각(tm)도 함께 — 완료 시각 표시용. 예전 기록엔 시각이 없어 날짜만 보여요
  function stSet(t, s) { t.s = s; t.log = (t.log || []).filter(l => !(l.d === iso(T0) && l.s !== 'add')).concat(s === 'wait' ? [] : [{ d: iso(T0), s, tm: Date.now() }]); if (s === 'block' && !t.block) t.block = { since: iso(T0), why: '막힌 이유를 적어 주세요' }; if (s !== 'block') delete t.block; }
  const ampm = ms => { const d = new Date(ms), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const doneTxt = t => { const l = (t.log || []).filter(x => x.s === 'done').pop(); return md(doneOn(t)) + (l && l.tm ? ' ' + ampm(l.tm) : '') + ' 완료'; };
  const doneOn = t => { const l = (t.log || []).filter(x => x.s === 'done').pop(); return t.s === 'done' ? (l ? l.d : t.due) : null; };
  const tdOf = p => { const ts = p.tasks.filter(t => isTd(t) || doneOn(t) === iso(T0)); return { n: ts.length, d: ts.filter(t => t.s === 'done').length }; };
  const tdBtn = t => `<span class="td-tg${isTd(t) ? ' on' : ''}" role="button" tabindex="-1" data-act="today" data-id="${t.id}" aria-pressed="${isTd(t)}" aria-label="${isTd(t) ? '오늘에서 빼기' : '오늘로 정하기'}" title="${isTd(t) ? '오늘에서 빼기' : '오늘로 정하기'}">${I.today}<span>오늘</span></span>`;
  const xBtn = t => `<span class="tk-x" role="button" tabindex="-1" data-act="task-x" data-id="${t.id}" aria-label="${esc(t.title)} 지우기" title="지우기">${I.x}</span>`;
  function card(p, t) {
    const w = waitingOn(p, t), ni = p.ins.filter(x => x.task === t.id).length;
    return `<button class="tk" type="button" draggable="true" data-dragtask="${t.id}" data-act="task" data-id="${t.id}" data-s="${t.s}" aria-current="${t.id === S.sel.task}">
      <span class="l1"><b>${esc(t.title)}</b><span class="st" data-s="${t.s}">${ST[t.s]}</span></span>
      ${t.desc ? `<span class="ds">${esc(t.desc)}</span>` : ''}
      ${t.s === 'block' ? `<span class="why">${blockedDays(t)}일째 · ${esc((t.block || {}).why || "")}</span>` : ''}
      <span class="l2">${t.repeat ? `<span class="rep">${I.rep}${esc(t.repeat)}</span>` : `<span class="due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${t.s === 'done' ? md(doneOn(t)) + ' 완료' : md(t.due) + ' 마감 · ' + dueTxt(t.due)}</span>`}
        ${t.s !== 'done' && w.length ? `<span class="dep">${I.dep}${esc(w[0].title)}${w.length > 1 ? ` 외 ${w.length - 1}` : ''}</span>` : ''}
        ${ni ? `<span class="ni">${I.ins}${ni}</span>` : ''}</span>${tdBtn(t)}${xBtn(t)}</button>`;
  }

  /* 일정: 날짜 눈금(달 · 월요일) · 주말 옅게 · 단계 띠 · 업무 막대(옆에 날짜) · 오늘 선 · 뒤 업무 시작일 눈금 */
  function gantt(p) {
    const all = p.tasks, sp = span(all) || [p.start, p.end];
    const s0 = pd(sp[0] < p.start ? sp[0] : p.start), e0 = pd(sp[1] > p.end ? sp[1] : p.end), days = Math.max(28, Math.round((e0 - s0) / DAY) + 1);
    const x = s => ((pd(s) - s0) / DAY) / days * 100, wdt = (a, b) => ((pd(b) - pd(a)) / DAY + 1) / days * 100, cw = 100 / days;
    const dl = []; for (let i = 0; i < days; i++) dl.push(new Date(s0.getTime() + i * DAY));
    const wkend = dl.map((d, i) => d.getDay() === 6 ? `<i class="gt-we" style="left:${i * cw}%;width:${cw * 2}%"></i>` : '').join('');
    const mons = dl.map((d, i) => d.getDay() === 1 ? `<i class="gt-wk" style="left:${i * cw}%"></i>` : '').join('');
    const ti = -diff(iso(s0)), on = ti >= 0 && ti < days;
    const bg = `<div class="gt-bg">${wkend}${mons}${on ? `<i class="gt-now" style="left:${(ti + .5) * cw}%"></i>` : ''}</div>`;
    const months = []; dl.forEach((d, i) => { if (i === 0 || d.getDate() === 1) months.push(`<span class="gt-mo" style="left:${i * cw}%">${d.getMonth() + 1}월</span>`); });
    const ticks = dl.map((d, i) => d.getDay() === 1 && Math.abs(i - ti) > 1 ? `<span class="gt-d" style="left:${(i + .5) * cw}%">${d.getDate()}</span>` : '').join('');
    const when = t => t.repeat ? `<span class="rp">${esc(t.repeat)}</span>` : t.start === t.due ? `<span class="a"></span><i></i><span class="b">${md(t.due)}</span>` : `<span class="a">${md(t.start)}</span><i>–</i><span class="b">${md(t.due)}</span>`;
    let rows = `<div class="gt-hd"><div class="gt-n"><span>업무 <em>${all.length}</em></span><span class="gt-wh">기간</span></div><div class="gt-tr">${months.join('')}${ticks}${on ? `<span class="gt-nowl" style="left:${(ti + .5) * cw}%">${md(iso(T0))}</span>` : ''}</div></div>`;
    groups(p).forEach(m => {
      const ts = inG(p, m); if (!ts.length) return;
      const [a, b] = span(ts), pc = msPct(p, m);
      rows += `<div class="gt-row msr"><div class="gt-n"><b>${esc(m.title)}</b><span class="gt-wh num">${pc}%</span></div><div class="gt-tr">${bg}<span class="gt-ms" style="left:${x(a)}%;width:${wdt(a, b)}%"><i style="width:${pc}%"></i></span></div></div>`;
      ts.forEach(t => {
        const L = x(t.start), Wd = wdt(t.start, t.due), end = L + Wd, sl = t.s !== 'done' && !t.repeat ? slack(p, t) : null;
        // 뒤 업무까지: 여유는 점선, 겹치면(여유 없음) 막대 끝을 빨갛게
        let link = '';
        if (sl) { const nx = x(sl.by.start);
          link = nx > end + .01 ? `<i class="gt-gap" style="left:${end}%;width:${nx - end}%" title="${esc(sl.by.title)}까지 여유 ${sl.days - 1}일"></i>`
            : `<i class="gt-hit" style="left:${Math.max(L, nx)}%;width:${end - Math.max(L, nx)}%" title="${esc(sl.by.title)}(${md(sl.by.start)}) 시작과 겹쳐요"></i>`; }
        const ck = t.check.length, cd = t.check.filter(c => c[1]).length, fill = t.s === 'doing' && ck ? Math.round(cd / ck * 100) : 100;
        const side = t.s === 'block' ? `<b class="bad">${blockedDays(t)}일째</b>` : sl && sl.days <= 0 ? '<b class="bad">겹침</b>' : '';
        rows += `<div class="gt-row${t.id === S.sel.task ? ' on' : ''}" data-act="task" data-id="${t.id}" data-s="${t.s}"><div class="gt-n"><span class="dot" data-s="${t.s}" aria-label="${ST[t.s]}"></span><span class="t">${esc(t.title)}</span><span class="gt-wh num">${side}${when(t)}</span></div>
          <div class="gt-tr">${bg}${link}<span class="gt-bar" data-s="${t.s}" style="left:${L}%;width:${Wd}%" title="${ST[t.s]} · ${md(t.start)} – ${md(t.due)}${ck ? ` · 할 일 ${cd}/${ck}` : ''}">${t.s === 'doing' && ck ? `<i style="width:${fill}%"></i>` : ''}</span></div></div>`;
      });
    });
    return `<div class="gt">${rows}</div><p class="gt-note"><span><i class="k-gap"></i>뒤 업무 시작까지 여유</span><span><i class="k-hit"></i>뒤 업무와 겹침 · 뒤 일정이 밀려요</span><span><i class="k-doing"></i>진한 부분 = 할 일 끝낸 만큼</span></p>`;
  }
  /* ---------- 캘린더: 하루하루 어떻게 전개됐나 ----------
     지난 날 = 실제로 일어난 일(완료 · 시작 · 막힘 · 인사이트 · 마감 지남), 오늘부터 = 계획(시작 예정 · 마감).
     업무 상태가 바뀔 때마다 그날을 업무 기록(t.log)에 남겨서 그립니다. 타임라인(막대표)은 기간 · 선후 계획을, 캘린더는 날짜별 흐름을 봐요 */
  const KIND = { done: ['완료', 'done'], doing: ['시작', 'go'], block: ['막힘', 'bad'], ins: ['인사이트', 'ins'], due: ['마감', 'due'], late: ['마감 지남', 'bad'], plan: ['시작 예정', 'plan'] };
  function dayItems(p, d) {
    const past = d < iso(T0), out = [];
    p.tasks.forEach(t => (t.log || []).forEach(l => { if (l.d === d && KIND[l.s]) out.push({ k: l.s, t }); }));
    p.ins.forEach(n => { if (n.date === d) out.push({ k: 'ins', n, t: tk(p, n.task) }); });
    p.tasks.forEach(t => {
      if (t.s === 'done' || t.repeat) return;
      if (t.due === d) out.push({ k: past ? 'late' : 'due', t });
      else if (!past && t.start === d && t.s === 'wait') out.push({ k: 'plan', t });
    });
    const ord = { block: 0, late: 1, done: 2, doing: 3, due: 4, plan: 5, ins: 6 };
    return out.sort((a, b) => ord[a.k] - ord[b.k]);
  }
  function calendar(p) {
    const span = S.sel.cal || 7, base = S.sel.calAt ? pd(S.sel.calAt) : T0;
    let s0;
    if (span === 30) { s0 = new Date(base.getFullYear(), base.getMonth(), 1); }
    else s0 = new Date(base);
    const wd = (s0.getDay() + 6) % 7; s0 = new Date(s0.getTime() - wd * DAY);                     // 월요일부터
    const n = span === 30 ? Math.ceil((wd + new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()) / 7) * 7 : span;
    const days = Array.from({ length: n }, (_, i) => new Date(s0.getTime() + i * DAY));
    const mon = base.getMonth(), lim = span === 7 ? 9 : span === 14 ? 5 : 3;
    const title = span === 30 ? `${base.getFullYear()}년 ${mon + 1}월` : `${md(iso(days[0]))} – ${md(iso(days[n - 1]))}`;
    // 이 기간 요약
    const all = days.flatMap(d => dayItems(p, iso(d)));
    const cnt = k => all.filter(x => x.k === k).length;
    const head = `<div class="cal-bar">
      <div class="seg fl-seg" role="group" aria-label="기간">${[[7, '1주'], [14, '2주'], [30, '한 달']].map(([v, l]) => `<button type="button" data-act="cal" data-v="${v}" aria-pressed="${span === v}">${l}</button>`).join('')}</div>
      <div class="cal-nav"><button class="ib" type="button" data-act="cal-mv" data-d="-1" aria-label="이전">${I.lt}</button><b class="num">${title}</b><button class="ib" type="button" data-act="cal-mv" data-d="1" aria-label="다음">${I.gt}</button>
        <button class="btn btn--line btn--sm" type="button" data-act="cal-today">오늘</button></div>
      <div class="cal-sum">${[['done', '완료'], ['doing', '시작'], ['block', '막힘'], ['ins', '인사이트']].map(([k, l]) => `<span class="ck-${KIND[k][1]}"><i></i>${l} <b class="num">${cnt(k)}</b></span>`).join('')}</div></div>`;
    const grid = `<div class="cal cal-${span}">${['월', '화', '수', '목', '금', '토', '일'].map((w, i) => `<div class="cal-w${i > 4 ? ' we' : ''}">${w}</div>`).join('')}
      ${days.map(d => { const k = iso(d), it = dayItems(p, k), past = k < iso(T0), today = k === iso(T0), out = span === 30 && d.getMonth() !== mon;
        return `<div class="cal-d${past ? ' past' : ''}${today ? ' today' : ''}${out ? ' out' : ''}${d.getDay() % 6 === 0 ? ' we' : ''}">
          <div class="cal-dh"><span class="num">${d.getDate() === 1 || (span !== 30 && d === days[0]) ? `${d.getMonth() + 1}/${d.getDate()}` : d.getDate()}</span>${today ? '<em>오늘</em>' : ''}${it.length > lim ? `<small>${it.length}</small>` : ''}</div>
          <div class="cal-it">${it.slice(0, lim).map(x => {
            const [lab, cls] = KIND[x.k], t = x.t;
            return x.k === 'ins' ? `<button type="button" class="ci ci-ins" ${t ? `data-act="task" data-id="${t.id}"` : ''} title="${esc(x.n.text)}">${I.ins}<span>${esc(x.n.text)}</span></button>`
              : `<button type="button" class="ci ci-${cls}${t.id === S.sel.task ? ' on' : ''}" data-act="task" data-id="${t.id}" title="${lab} · ${esc(t.title)}"><i></i><span>${esc(t.title)}</span>${span === 7 ? `<small>${lab}</small>` : ''}</button>`; }).join('')}
            ${it.length > lim ? `<button type="button" class="ci-more" data-act="cal-day" data-d="${k}">외 ${it.length - lim}개</button>` : ''}</div></div>`; }).join('')}</div>`;
    return head + grid + `<p class="gt-note">지난 날은 실제로 한 일, 오늘부터는 계획이에요 · 업무 상태를 바꾸면 그날 기록에 남아요</p>`;
  }

  function insights(p) {
    const tv = S.sel.insV === 'theme';
    return `<div class="ins-bar"><div class="seg fl-seg" role="group" aria-label="보기">${[['date', '날짜순'], ['theme', '주제별']].map(([v, n]) => `<button type="button" data-act="ins-v" data-v="${v}" aria-pressed="${(S.sel.insV || 'date') === v}">${n}</button>`).join('')}</div></div>
      ${tv ? insThemes(p) : insDate(p)}`;
  }
  // v309: 인사이트 = 제목(n.text) + 디테일 메모(n.memo, 없어도 됨). 제목을 적으면 메모 칸이 열리고, 제목에서 Enter → 메모 칸 · 빈 메모에서 Enter → 제목만 남기기 · 메모를 쓰는 중엔 Enter = 줄바꿈, ⌘/Ctrl+Enter = 남기기
  const insBox = (ph, hint = 'enter') => `<div class="ins-f"><input class="inp" name="t" placeholder="${ph}" aria-label="인사이트 제목" autocomplete="off" enterkeyhint="${hint}"><textarea name="m" rows="1" maxlength="2000" placeholder="디테일 메모 (선택)" aria-label="디테일 메모"></textarea></div>`;
  const insMemo = n => `<textarea class="ins-m" data-memo="${n.id}" rows="1" maxlength="2000" placeholder="메모 추가" aria-label="${esc(n.text)} 디테일 메모">${esc(n.memo || '')}</textarea>`;
  const insNew = f => { const n = { id: 'i' + Date.now(), date: iso(T0), text: f.t.value.trim(), task: null }, m = f.m.value.trim(); if (m) n.memo = m; return n; };
  const insTx = n => n.text + (n.memo ? ` — ${n.memo.replace(/\s*\n\s*/g, ' / ')}` : '');   // AI 에 보낼 때: 제목 — 메모 (한 줄로)
  function insDate(p) {
    return `<form class="ins-add" data-form="ins">${insBox('일하다 떠오른 것, 바로 적어 두기 (선택한 업무에 붙어요)')}<button class="btn btn--primary btn--sm" style="--bh:44px">남기기</button></form>
      <div class="ins-l">${p.ins.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(n => { const t = tk(p, n.task), m = n.made && tk(p, n.made);
        return `<div class="ins"><time>${mdw(n.date)}</time><div><p>${esc(n.text)}</p>${insMemo(n)}<div class="on">${t ? `<a data-act="task" data-id="${t.id}">${I.dep}${esc(t.title)}</a>` : ''}${m ? `<span class="made">→ 업무로 만듦: ${esc(m.title)}</span>` : ''}</div></div>
          <div class="act">${m ? '' : `<button class="btn btn--tint btn--sm" type="button" data-act="mk" data-id="${n.id}">${I.up}다음 업무로</button>`}</div></div>`; }).join('') || '<div class="ins"><time></time><p style="color:var(--color-text-5)">아직 인사이트가 없어요</p></div>'}</div>`;
  }

  // 쓰는 만큼 늘어나는 칸: 설명(.dt-desc)은 테두리 상자 기준이라 위아래 테두리 2px 를 더해요
  const fit = ta => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + (ta.matches('.dt-desc,.ins-m') ? 2 : 0) + 'px'; };
  function aside() {
    const p = P(), t = tk(p, S.sel.task);
    document.body.classList.toggle('wk-has-task', !!t);
    if (!t) { $('#aside').innerHTML = `<div class="dt"><p style="color:var(--color-text-5);font-size:var(--fs-w-tool);padding-top:8px">업무를 고르면 여기서 자세히 보고 고쳐요.</p></div>`; return; }
    const w = t.after.map(i => tk(p, i)).filter(Boolean), nx = nexts(p, t), notes = p.ins.filter(n => n.task === t.id), sl = slack(p, t);
    const lk = x => `<button class="lk" type="button" data-act="task" data-id="${x.id}"><span class="st" data-s="${x.s}" aria-label="${ST[x.s]}"></span>${esc(x.title)}</button>`;
    $('#aside').innerHTML = `<div class="dt">
      <div class="dt-crumb"><span>${esc(p.title)}</span><span>›</span><span>${esc(msName(p, t))}</span><button class="ib" type="button" data-act="close" aria-label="닫기">${I.x}</button></div>
      <textarea class="dt-title" data-ed="title" rows="1" maxlength="60" aria-label="업무 제목" spellcheck="false">${esc(t.title)}</textarea>
      <textarea class="dt-desc" data-ed="desc" rows="1" maxlength="2000" placeholder="설명 추가" aria-label="업무 설명">${esc(t.desc || '')}</textarea>
      <div class="dt-sr"><div class="dt-seg" role="group" aria-label="상태">${Object.keys(ST).map(k => `<button type="button" data-act="st" data-s="${k}" aria-pressed="${t.s === k}">${ST[k]}</button>`).join('')}</div>
        <button class="dt-td${isTd(t) ? ' on' : ''}" type="button" data-act="today" data-id="${t.id}" aria-pressed="${isTd(t)}">${I.today}${isTd(t) ? '오늘 할 일' : '오늘로'}</button></div>
      ${t.s === 'block' && t.block ? `<label class="dt-block"><b>${blockedDays(t)}일째</b><input data-ed="why" value="${esc(t.block.why)}" placeholder="왜 막혔는지 · 누구를 기다리는지" aria-label="막힌 이유"></label>` : ''}
      ${t.s === 'block' || t.ai ? aiUnblock(p, t) : ''}
      <dl class="props">
        <dt>단계</dt><dd><select class="dt-sel" data-chg="ms" aria-label="단계 옮기기">${groups(p).concat(groups(p).some(g => g.none) ? [] : [NONE]).map(g => `<option value="${g.id}" ${(hasMs(p, t) ? t.ms : '') === g.id ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></dd>
        <dt>기간</dt><dd class="num dt-dates"><label class="dpick"><span>${mdw(t.start)}</span><input type="date" data-ed="start" value="${t.start}" aria-label="시작일 바꾸기"></label><i>–</i><label class="dpick"><span>${mdw(t.due)}</span><input type="date" data-ed="due" value="${t.due}" aria-label="마감일 바꾸기"></label>${t.s !== 'done' ? `<span class="muted">${dueTxt(t.due)}</span>` : ''}</dd>
        ${t.repeat ? `<dt>반복</dt><dd>${esc(t.repeat)}</dd>` : ''}
        <dt>담당</dt><dd>나</dd>
        <dt>먼저 끝낼 일</dt><dd>${w.map(x => `<span class="lkx">${lk(x)}<button type="button" class="lk-x" data-act="dep-x" data-id="${x.id}" aria-label="${esc(x.title)} 빼기">${I.x}</button></span>`).join('')}
          <select class="dt-sel dt-add" data-chg="dep" aria-label="먼저 끝낼 일 더하기"><option value="">${w.length ? '+' : '+ 더하기'}</option>${p.tasks.filter(x => x.id !== t.id && !t.after.includes(x.id) && !nexts(p, t).includes(x)).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></dd>
        <dt>이어지는 일</dt><dd>${nx.length ? nx.map(lk).join('') : '<span class="muted">없음</span>'}</dd>
        ${sl && t.s !== 'done' ? `<dt>여유</dt><dd>${sl.days <= 0 ? `<b style="color:var(--wk-block)">없음</b><span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>` : `${sl.days}일<span class="muted">· ${esc(sl.by.title)} ${md(sl.by.start)}부터</span>`}</dd>` : ''}
      </dl>
      <div class="dt-sec"><h3>할 일 <small>${t.check.filter(c => c[1]).length}/${t.check.length}</small></h3><div class="cl">${t.check.map((c, i) => `<div class="cl-r${c[1] ? ' on' : ''}"><input type="checkbox" data-act="ck" data-i="${i}" ${c[1] ? 'checked' : ''} aria-label="${esc(c[0])} 했음"><input class="cl-t" data-ck="${i}" value="${esc(c[0])}" aria-label="할 일 고치기"><button type="button" class="cl-x" data-act="ck-x" data-i="${i}" aria-label="${esc(c[0])} 지우기">${I.x}</button></div>`).join('')}
          <form class="cl-add" data-form="ck-add">${I.plus}<input name="t" placeholder="할 일 추가 · Enter" autocomplete="off" aria-label="할 일 추가"></form></div></div>
      <div class="dt-sec"><h3>${I.ins}인사이트 <small>${notes.length}</small><button type="button" class="ti-btn${busy(tiK(t)) ? ' is-busy' : ''}" data-act="ti-open">${I.spark}AI insight${wonTag('ti', p, t)}</button></h3>
        ${tiCard(p, t)}<div class="nt">${notes.map(n => { const m = n.made && tk(p, n.made); return `<div class="note-i"><time>${mdw(n.date)}</time>${esc(n.text)}${insMemo(n)}${m ? `<div class="made">→ ${esc(m.title)}</div>` : `<button class="mk" type="button" data-act="mk" data-id="${n.id}">${I.up}다음 업무로 만들기</button>`}</div>`; }).join('')}
          <form class="note-add" data-form="ins">${insBox('떠오른 것 적기')}<button class="btn btn--line btn--sm" style="--bh:36px">남기기</button></form></div></div>
      ${taskFiles(p, t)}
      <div class="dt-foot">
        <button type="button" class="dt-del" data-act="task-del">업무 지우기</button>
      </div></div>`;
    document.querySelectorAll('.dt-title,.dt-desc,.ins-m').forEach(fit);
  }

  /* ---------- AI: 막힌 업무 풀기 · 프로젝트 방향 점검 · 이어서 묻기 ----------
     개인 버전과 같은 키 · 회사 · 모델(설정 → AI)을 씁니다. 누를 때만 부르고, 한 달 상한(기본 2만 원, 많은 달 3만 원)을 넘으면 부르지 않아요.
     쓴 금액은 이 기기의 업무 버전 기록(daybyday.work.ailog)에 남기고, 상한은 개인 버전에서 이번 달 쓴 금액과 합쳐서 봐요. */
  const AIK = KEY + '.ailog';
  // v236: 개인 버전 기록(수 MB)과 AI 사용 기록은 한 번 그릴 때 한 번만 읽어요 (전에는 그릴 때마다 열 번 넘게 다시 읽었어요) · 그리기가 끝나면 비워서 늘 새 값
  const once = f => { let v, on = false; const g = () => { if (!on) { v = f(); on = true; setTimeout(g.reset, 0); } return v; }; g.reset = () => { on = false; v = undefined; }; return g; };
  const mainSt = once(() => { try { return JSON.parse(localStorage.getItem('daybyday.v1') || '{}'); } catch (e) { return {}; } });
  const aiCfg = () => Object.assign({ on: false, provider: 'claude', model: '', ws: '', fx: '' }, (mainSt().settings || {}).ai || {});
  const DEFM = { claude: 'claude-opus-5-5', gpt: 'gpt-6.2-astra' };
  /* v238 가벼운 일은 Sonnet (Opus 의 절반 값): 업무 설명 채우기 · 이어서 묻기 · 작업물이 무엇인지 파악.
     방향 점검 · 업무 추천 · 막힘 풀기 · 리포트 · 첫 분석 · 업무 insight · 작업판 대화처럼 판단이 필요한 일은 설정한 모델 그대로 */
  const LITE = { desc: 1, ask: 1, file: 1 };
  const modelFor = (kind, c = aiCfg()) => { const pv = c.provider === 'gpt' ? 'gpt' : 'claude', m = (c.model || '').trim() || DEFM[pv]; return pv === 'claude' && LITE[kind] && /^claude-(opus|fable|mythos)/.test(m) ? 'claude-sonnet-5-5' : m; };
  const aiKey = pv => { try { return String(localStorage.getItem('dbd-ai-key-' + pv) || '').replace(/[\s"'`​-‍﻿]/g, '').replace(/^(bearer|x-api-key:)/i, ''); } catch (e) { return ''; } };
  const aiReady = () => !!aiKey(aiCfg().provider);
  const aiLog = once(() => { try { return JSON.parse(localStorage.getItem(AIK) || '[]'); } catch (e) { return []; } });
  const fx = () => +aiCfg().fx || 1320;
  const wonOf = usd => usd == null ? '' : '₩' + Math.max(1, Math.round(usd * fx())).toLocaleString('ko-KR');
  function monthWon() {
    const mk = iso(T0).slice(0, 7); let usd = 0;
    Object.entries(mainSt().days || {}).forEach(([k, d]) => { if (k.startsWith(mk)) (d && d.aiLog || []).forEach(x => { usd += x.usd || 0; }); });
    aiLog().forEach(x => { if (x.m === mk) usd += x.usd || 0; });
    return usd * fx();
  }
  const capWon = () => window.DAYAI ? DAYAI.capOf(aiCfg(), iso(T0).slice(0, 7)) : 20000;
  const DIRST = ['순조로운 진행', '일정 관리 필요', '실행 구조 개선 필요', '방향성 재검토 필요', '판단 근거 부족'];
  const DIRCLS = { '순조로운 진행': 'ok', '일정 관리 필요': 'warn', '실행 구조 개선 필요': 'warn', '방향성 재검토 필요': 'bad', '판단 근거 부족': '' };
  // 방향 점검 전용 요청문 (v187). 공통 지시문(SYS)은 그대로 두고, 이 기능에만 역할 · 관점 · 원칙을 붙여요
  const DIRQ = `이 프로젝트의 방향을 점검해 주세요.

[이번 점검에서 너의 역할]
너는 사용자의 프로젝트를 지속적으로 이해하고 함께 운영하는 시니어 프로젝트 매니저이자 전략적 사고 파트너야. 해야 할 일을 알려 주는 데서 그치지 말고, 프로젝트의 목표 · 실행 상황 · 업무 간 선후 관계 · 일정 · 가설 · 작업물 · 인사이트 · 지난 AI 점검 기록을 종합해 프로젝트가 올바른 방향으로 효과적으로 가고 있는지 판단해. 사용자가 개별 업무를 하느라 놓칠 수 있는 전체 흐름을 짚고, 성공 가능성을 높이는 구체적인 판단을 줘.

[여섯 가지 관점]
A. 진행도 · 상태 진단: 현재 진척도와 계획 진척도를 비교하고 차이의 원인과 전체 영향을 판단해. 업무 완료율과 목표 달성 기여도를 구분해. 정상 진행인지, 일시적 지연인지, 구조적 문제인지 판단하고, 지금 속도와 방향으로 목표에 닿을지 기록에 근거해 검토해. 지난 점검과 비교해 나아진 점 · 나빠진 점 · 아직 풀리지 않은 문제를 찾아.
B. 지금 집중할 것: 마감이 가까운 업무가 아니라 목표 달성에 영향이 가장 큰 업무를 골라. 다른 업무를 막고 있는 선행 업무, 하나를 풀면 여러 후속 업무가 빨라지는 지점을 찾아. 최대 3개, 왜 지금인지와 어디까지 끝내야 하는지 제안해. 기존 업무는 등록된 이름 그대로 써.
C. 시간과 에너지: 어디에 시간과 에너지를 모으는 게 효과적인지 판단해. 바로 할 일, 맡기거나 같이 돌릴 수 있는 일, 미뤄도 되는 일을 구분해. 지나친 완성도, 반복 수정, 불필요한 업무 확장을 점검해. 필요하면 오늘 · 이번 주 권장 시간 배분을 제안하되, 가용 시간과 예상 소요 시간이 기록에 없으니 시간 수치를 사실처럼 말하지 말고 권장 비율로만 말해. 새 업무를 더하기보다 기존 업무를 줄이거나 합치는 방안도 생각해.
D. 잘하고 있는 것: 효과적인 판단, 의미 있는 성과, 나아진 부분을 찾아 그것이 목표에 어떻게 도움이 되는지 말해. 검증되었거나 좋은 신호가 확인된 방식은 유지하자고 해. 막연한 격려 말고 기록에 근거해서. 확인할 수 없으면 억지로 만들지 마.
E. 놓치고 있는 것 · 잠재 위험: 업무 목록에 없는 일뿐 아니라 진행 중인 업무의 문제도 봐. 일정 · 선후 관계 · 리소스 · 비용 · 고객 관점 · 성과 측정 · 가설 검증 중 이 프로젝트에 맞는 위험을 확인해. 업무는 돌아가는데 본질적인 목표와 이어지지 않는 부분, 규모나 단계에 비해 과한 업무가 있는지 봐. 기록으로 확인된 문제와 앞으로 생길 수 있는 위험을 구분하고, 확인할 수 없는 정보는 빠졌다고 단정하지 말고 확인이 필요하다고 말해.
F. 전략적 방향성: 지금 실행이 처음 목표 · 브리프와 맞는지 검토해. 새 인사이트와 작업물이 기존 전략을 강화하는지, 수정이 필요하다는 신호인지 판단해. 가설마다 뒷받침하거나 반박하는 근거를 확인해. 실행의 문제와 전략 자체의 문제를 구분하고, 유지 · 일부 조정 · 근본 재검토 중 어디인지 판단해. 다음 단계로 넘어가려면 채워야 할 핵심 조건을 제안해. 브리프 수정은 충분한 근거가 있을 때만 제안해.

[분석 원칙]
1. 프로젝트의 유형과 현재 단계에 맞게 분석해. 모든 프로젝트에 매출 · 마케팅 · 광고 같은 같은 잣대를 대지 마.
2. 목표 달성에 실제로 기여하는지를 가장 중요한 판단 기준으로 삼아.
3. 진척도가 낮다고 전략이 틀렸다고, 높다고 잘되고 있다고 판단하지 마.
4. 마감이 지난 업무, 실제로 막힌 업무, 선행 업무 때문에 못 하는 업무를 구분해.
5. 기록에 없는 사실 · 원인 · 일정 · 성과 · 고객 반응을 만들지 마. 사실과 추론, 제안을 구분해.
6. 지난 AI 점검은 참고 자료일 뿐 사실이 아니야. 최신 기록과 부딪히면 최신 기록을 따라.
7. 지난번에 짚은 문제나 제안이 풀렸는지 확인하고, 이미 풀린 문제를 되풀이하지 마.
8. 매번 새 문제를 찾거나 방향을 바꾸려 하지 마. 잘 가고 있으면 그 이유와 유지할 방향을 말해.
9. 모든 업무를 요약하지 말고, 지금 사용자의 의사결정에 가장 가치 있는 것만 골라.
10. 상황을 아는 동료처럼 자연스러운 해요체로. 추상적인 경영 용어, 과한 격려, 불필요한 설명은 빼.

[이번에 함께 해 줄 것]
브리프의 가설마다 지금까지 기록으로 판정하고, 지난 점검과 비교해 달라진 점이 있으면 진행 상황 점검에 넣어 주세요. 작업물 기록이 있으면 작업물끼리 · 브리프와 메시지가 맞는지도 함께 봐 주세요. 쌓인 기록으로 보아 브리프(개요 · 방향성 · 가설)를 고칠 만하면 고친 안을 주세요.`;
  // 화면의 '우선순위 Top 5'(자동 계산)를 함께 보내, AI가 그대로 되풀이하지 않게 해요
  const topCtx = p => { const L = pushList(p); return L.length ? (p.order && p.order.length ? '\n[화면의 우선순위 Top 5 · 사용자가 직접 정한 순서, 그대로 되풀이하지 말 것]\n' : '\n[화면의 우선순위 Top 5 · 막힘과 마감 순 자동 계산, 그대로 되풀이하지 말 것]\n') + L.map((x, i) => `${i + 1}. ${x.t.title}`).join('\n') : ''; };
  const STR = d => ({ type: 'string', description: d });
  const obj = (req, props) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
  const SC = {
    unblock: obj(['guess', 'options', 'pick', 'why', 'meanwhile'], {
      guess: STR('왜 막혔는지 짐작 한 문장 (확실하지 않으면 ~일 수 있어요)'),
      options: { type: 'array', description: '풀 방법 2–3개', items: obj(['title', 'how', 'size'], { title: STR('업무 제목으로 바로 쓸 수 있는 짧은 행동 (20자 안팎)'), how: STR('어떻게 하는지 1–2문장, 누구에게 무엇을'), size: { type: 'string', enum: ['30분', '반나절', '하루 이상'] } }) },
      pick: { type: 'integer', description: '추천하는 방법의 번호 (0부터)' }, why: STR('그 방법을 추천하는 이유 한 문장 (일정 · 뒤 업무와 연결해서)'),
      meanwhile: { type: 'array', description: '기다리는 동안 먼저 할 수 있는 일 0–2개 (진척을 멈추지 않게)', items: STR('짧은 행동') } }),
    // 방향 점검 (v187): 종합 상태 · 진행 점검 · 집중할 것 · 시간 활용 · 잘하고 있는 것 · 놓치고 있는 것 · 방향 · 가설 · 브리프 제안
    dir: obj(['status', 'summary', 'review', 'push', 'time', 'positive', 'missing', 'next', 'hyp', 'sug'], {
      status: { type: 'string', enum: DIRST, description: '종합 상태 하나. 기록이 적어 판단하기 어려우면 판단 근거 부족' },
      summary: STR('프로젝트의 현재 상황과 가장 중요한 판단 한 문장'),
      review: STR('진행 상황 점검 2–3문장: 계획 대비 현재 진행도, 늦어지거나 나아진 원인, 목표 달성에 미치는 영향, 지난 점검 대비 변화'),
      push: { type: 'array', description: '지금 집중할 것 최대 3개. 마감이 가까운 순이 아니라 목표 달성에 영향이 가장 큰 것, 뒤 업무를 붙잡고 있는 선행 업무 위주. 화면의 우선순위 Top 5를 그대로 되풀이하지 않기', items: obj(['task', 'why', 'action'], {
        task: STR('업무 이름 (기존 업무면 등록된 이름 그대로)'), why: STR('왜 지금 이 업무에 집중해야 하는지 한 문장'), action: STR('구체적으로 어디까지 진행하거나 끝내야 하는지 한 문장') }) },
      time: obj(['focus', 'reduce', 'allocation', 'why'], {
        focus: STR('시간을 가장 많이 써야 할 영역 한 문장'),
        reduce: STR('시간을 줄이거나 미뤄도 되는 영역 한 문장 (없으면 빈 문자열)'),
        allocation: { type: 'array', description: '권장 시간 배분 (필요할 때만, 아니면 빈 배열). 2–4개, percent 합계 100', items: obj(['area', 'percent'], { area: STR('영역 이름 (짧게)'), percent: { type: 'integer', description: '권장 비율 % (0–100)' } }) },
        why: STR('이렇게 쓰는 게 효과적인 이유 한 문장') }),
      positive: { type: 'array', description: '기록에서 확인되는 잘한 판단 · 실행 최대 2개, 근거가 없으면 빈 배열', items: STR('무엇을 잘했고 목표에 어떻게 도움이 되는지 한두 문장') },
      missing: { type: 'array', description: '놓치고 있는 것 최대 3개: 빠진 업무뿐 아니라 잠재 위험 · 비효율 · 판단의 사각지대. 의미 있는 위험이 없으면 빈 배열', items: STR('한두 문장 (확인된 문제인지, 확인이 필요한 것인지 구분)') },
      next: STR('앞으로의 방향 2–3문장: 지금 방향을 유지할지 조정할지와 그 이유, 다음 단계로 넘어가기 위한 핵심 목표 · 조건'),
      hyp: { type: 'array', description: '브리프의 가설마다 지금까지 기록으로 본 판정 (가설이 없으면 빈 배열). 근거가 부족하면 아직 몰라요, 업무를 끝낸 것 자체를 검증 성공으로 보지 않기', items: obj(['text', 'verdict', 'why'], { text: STR('가설 원문 그대로'), verdict: { type: 'string', enum: ['맞아 가요', '어긋나요', '아직 몰라요'] }, why: STR('근거 한 문장 (기록에 있는 것으로)') }) },
      sug: obj(['change', 'about', 'dir', 'hyp', 'why'], { change: { type: 'boolean', description: '충분한 새 근거가 쌓여 개요 · 방향성 · 가설을 고치는 게 의미 있을 때만 true' }, about: STR('고친 개요 (그대로면 빈 문자열)'), dir: STR('고친 방향성 (그대로면 빈 문자열)'),
        hyp: { type: 'array', description: '고친 가설 전체 목록 (그대로면 빈 배열)', items: STR('가설 한 줄') }, why: STR('고치자는 이유 한두 문장 (change가 false면 빈 문자열)') }) }),
    kick: obj(['read', 'ask', 'risks', 'stages'], {
      read: STR('브리프를 읽고 이해한 이 프로젝트 핵심 한두 문장'),
      ask: { type: 'array', description: '브리프에서 빠져 먼저 정하면 좋은 것 1–3개 (질문 형태)', items: STR('한 문장') },
      risks: { type: 'array', description: '위험 요소 1–3개', items: STR('한 문장') },
      stages: { type: 'array', description: '추천 단계 3–5개 (순서대로)', items: obj(['title', 'from', 'to', 'tasks'], { title: STR('단계 이름 (짧게, 날짜는 넣지 말고 from · to에)'), from: STR('단계 시작 날짜 M/D (예: 12/14)'), to: STR('단계 끝 날짜 M/D (예: 12/16)'), tasks: { type: 'array', description: '업무 2–5개', items: obj(['title', 'desc'], { title: STR('업무 제목 (20자 안팎)'), desc: STR('업무 설명 1–2문장: 무엇을 하고, 어디까지 하면 끝인지 (60자 안팎)') }) } }) } }),
    // v220: 쌓인 기록을 훑고 새로 할 업무 추천 (기존 업무는 그대로, 추가 제안만)
    rec: obj(['read', 'items'], {
      read: STR('지금까지 기록을 훑어 본 지금 상태 한두 문장 (무엇이 진행됐고, 무엇이 비어 있는지)'),
      items: { type: 'array', description: '새로 할 업무 3–7개. 이미 있는 업무와 같은 일은 내지 말 것', items: obj(['title', 'desc', 'why', 'stage', 'due', 'dup'], {
        title: STR('업무 제목으로 바로 쓸 짧은 행동 (20자 안팎)'),
        desc: STR('업무 설명 1–2문장: 무엇을 하고, 어디까지 하면 끝인지 (60자 안팎)'),
        why: STR('왜 지금 이 업무가 필요한지 기록에 근거한 한 문장'),
        stage: STR('넣을 단계 id (받은 단계 목록의 id 그대로, 맞는 단계가 없으면 빈 문자열)'),
        due: STR('권장 마감 M/D (프로젝트 기간 안, 단계 기간에 맞게)'),
        dup: STR('이미 있는 업무와 많이 겹치면 그 업무 제목 그대로, 아니면 빈 문자열') }) } }),
    // v207: 설명 없는 업무에 설명 채우기
    desc: obj(['items'], { items: { type: 'array', description: '받은 업무마다 하나씩', items: obj(['id', 'desc'], { id: STR('받은 업무 id 그대로'), desc: STR('업무 설명 1–2문장: 무엇을 하고, 어디까지 하면 끝인지 (60자 안팎). 브리프 · 단계 · 앞뒤 업무에 맞게 구체적으로') }) } }),
    report: obj(['start', 'turns', 'now', 'lessons', 'carry'], {
      start: STR('처음 어떻게 출발했는지 한두 문장'),
      turns: { type: 'array', description: '방향이 바뀐 지점들 (시간순, 없으면 빈 배열)', items: obj(['when', 'from', 'to', 'why', 'result'], { when: STR('날짜 (예: 12/6)'), from: STR('이전 방향 (짧게)'), to: STR('바뀐 방향 (짧게)'), why: STR('바꾼 이유'), result: STR('그 뒤 어떻게 됐는지') }) },
      now: STR('지금 상태 한두 문장'),
      lessons: { type: 'array', description: '배운 것 1–3개', items: STR('한 문장') },
      carry: { type: 'array', description: '다음 프로젝트에 가져갈 것 1–3개 (바로 따라 할 수 있게)', items: STR('한 문장') } }),
    file: obj(['what', 'fit', 'gap', 'line'], {
      what: STR('이 작업물이 무엇인지 한두 문장 (보이는 것 그대로, 짐작은 짐작이라고)'),
      fit: STR('브리프의 목표 · 방향성 · 가설과 맞는 점이나 어긋나는 점 한두 문장 (브리프가 없으면 프로젝트 목표 기준)'),
      gap: { type: 'array', description: '보완할 점 0–3개, 바로 고칠 수 있게 구체적으로', items: STR('한 문장') },
      line: STR('목록에 보일 한 줄 요약 (30자 안팎)') }),
    themes: obj(['themes', 'common'], {
      themes: { type: 'array', description: '주제 2–5개', items: obj(['name', 'summary', 'items'], { name: STR('주제 이름 (짧게)'), summary: STR('이 묶음이 말하는 것 한 문장'), items: { type: 'array', description: '속한 인사이트 번호', items: { type: 'integer' } } }) },
      common: { type: 'array', description: '프로젝트를 넘어 쓸 교훈 0–3개', items: STR('한 문장') } }),
    ask: obj(['answer'], { answer: STR('질문에 대한 답. 3–6문장, 바로 할 수 있게 구체적으로') }),
    // Task Upload (v203): 올린 자료 확인 · 정리 · 피드백 · 구간 고도화 · 이어지는 대화
    up: obj(['reply', 'focus', 'file', 'sections', 'todo', 'ins', 'mem'], {
      reply: STR("대화 답. 짧은 문단과 '- ' 목록으로, 소제목은 '## ', 바로 쓸 수 있는 문구(카피) 제안은 '> '로 시작하는 줄. 새 자료면 확인한 것 · 구간별 정리 · 잘된 점 · 보완할 점, 캡처면 그 구간의 문제와 고친 안"),
      focus: STR('캡처가 앞서 올린 자료의 어느 구간인지 (구간 이름 그대로). 캡처가 없거나 알 수 없으면 빈 문자열'),
      file: obj(['what', 'fit', 'gap', 'line'], {
        what: STR('이번에 올린 자료(zip · 캡처)가 무엇인지 한두 문장. 올린 자료가 없으면 빈 문자열'),
        fit: STR('브리프의 목표 · 방향성 · 가설과 맞는 점이나 어긋나는 점 한 문장 (없으면 빈 문자열)'),
        gap: { type: 'array', description: '보완할 점 0–3개', items: STR('한 문장') },
        line: STR('작업물 목록에 보일 한 줄 요약 (30자 안팎, 없으면 빈 문자열)') }),
      sections: { type: 'array', description: '새 zip · 글 자료를 올렸을 때만: 구간마다 이름과 한 줄 요지 (나중에 캡처로 구간을 고도화할 때 맥락이 돼요). 아니면 빈 배열', items: obj(['name', 'gist'], { name: STR('구간 이름 (자료에 있는 그대로)'), gist: STR('이 구간이 하는 일 · 핵심 메시지 한 줄') }) },
      todo: { type: 'array', description: '이 대화에서 나온, 업무로 옮길 만한 다음 행동 0–3개', items: obj(['title', 'why'], { title: STR('업무 제목으로 바로 쓸 짧은 행동 (20자 안팎)'), why: STR('왜 · 어디까지 한 문장') }) },
      ins: { type: 'array', description: '인사이트로 남길 만한 배움 · 판단 0–2개 (없으면 빈 배열)', items: STR('한 문장') },
      mem: STR('프로젝트 기억 노트에 남길 한 줄: 이번 대화에서 정한 결론 · 결정 · 자료의 핵심 (없으면 빈 문자열)') }),
    // 작업판 (v210): 짚은 곳 이야기 · 자료 위 핀 · 이해 노트
    pin: obj(['reply', 'pins', 'know', 'todo', 'ins', 'mem'], {
      reply: STR("답 글. 짧은 문단과 '- ' 목록, 바로 쓸 문구는 '> '로 시작하는 줄, 핀은 [1] [2]처럼 번호로 이어 줘요"),
      pins: { type: 'array', description: '자료 위에 짚을 지점 0–5개', items: obj(['n', 'k', 'x', 'y', 'note'], {
        n: { type: 'integer', description: '핀 번호 (1부터, 답 글의 [n]과 같게)' },
        k: STR('페이지면 요소 번호 그대로 (예: k12), 사용자가 보낸 캡처면 그 캡처 번호 (예: c1 · c2), 그 밖의 이미지면 빈 문자열'),
        x: { type: 'number', description: '캡처면 가로 위치 0–1 (전체 이미지 왼쪽 기준), 페이지면 -1' },
        y: { type: 'number', description: '캡처면 세로 위치 0–1 (전체 이미지 위 기준), 페이지면 -1' },
        note: STR('이 지점에 대한 짧은 지적 · 제안 한 줄') }) },
      know: { type: 'array', description: '이번 대화로 새로 이해한 것 0–3줄 (이해 노트에 이미 있는 것 제외)', items: STR('한 줄') },
      todo: { type: 'array', description: '업무로 옮길 만한 다음 행동 0–2개', items: obj(['title', 'why'], { title: STR('업무 제목 (20자 안팎)'), why: STR('왜 · 어디까지 한 문장') }) },
      ins: { type: 'array', description: '인사이트로 남길 만한 배움 0–1개', items: STR('한 문장') },
      mem: STR('프로젝트 기억 노트에 남길 결론 · 결정 한 줄 (없으면 빈 문자열)') }),
    read: obj(['reply', 'sections', 'know', 'file'], {
      reply: STR('2–3문장: 무엇으로 이해했는지 한 문장 + 어디부터 볼지 묻는 말. 총평 · 장단점 나열 금지'),
      sections: { type: 'array', description: '구간마다 이름과 한 줄 요지', items: obj(['name', 'gist'], { name: STR('구간 이름 (자료에 있는 그대로)'), gist: STR('이 구간이 하는 일 · 핵심 메시지 한 줄') }) },
      know: { type: 'array', description: '이 자료에 대한 이해 3–6줄 (평가 말고 무엇 · 누구에게 · 핵심 메시지 · 구조 · 눈에 띄는 숫자)', items: STR('한 줄') },
      file: obj(['what', 'fit', 'gap', 'line'], { what: STR('무엇인지 한두 문장'), fit: STR('브리프와 맞는 점 · 어긋나는 점 한 문장 (모르면 빈 문자열)'), gap: { type: 'array', description: '빈 배열이어도 돼요', items: STR('한 문장') }, line: STR('작업물 목록 한 줄 요약 (30자 안팎)') }) })
  };
  const SYS = '너는 혼자 회사를 운영하는 사람 곁의 실무 코치야. 프로젝트 기록(목표 · 단계 · 업무 · 선후 관계 · 막힘 · 인사이트)을 읽고, 진척을 실제로 밀어 주는 구체적인 다음 행동을 제안해. 일반론 말고 이 기록에 있는 이름 · 날짜 · 사람을 써. 한국어 존댓말(해요체), 짧고 분명하게. 기록에 없는 사실은 지어내지 말고 짐작이면 짐작이라고 말해. 보고서 말투(~로 판단됩니다 · ~가 요구됩니다 · ~를 시사합니다 · 효율화 · 고도화 같은 명사 늘어놓기)는 쓰지 말고, 옆자리 동료가 말하듯 쉬운 말로. 질문이나 제안은 한 문장에 하나만.';
  function ctxOf(p, t) {
    const L = [`오늘: ${mdw(iso(T0))}`, `프로젝트: ${p.title}${p.goal ? ` · 목표 ${p.goal}` : ''} · 기간 ${mdw(p.start)} – ${mdw(p.end)} · 진척도 ${progress(p)}% (오늘까지 계획 ${progress(p, true)}%)`];
    groups(p).forEach(g => { L.push(`\n[단계] ${g.title} (${msPct(p, g)}%)`); inG(p, g).forEach(x => {
      const w = x.after.map(i => tk(p, i)).filter(Boolean).map(y => y.title);
      L.push(`- ${x.title}${x.desc ? ` (설명: ${x.desc.replace(/\s+/g, ' ').slice(0, 160)})` : ''} · ${ST[x.s]} · ${md(x.start)}–${md(x.due)}${x.repeat ? ' · ' + x.repeat : ''}${w.length ? ` · 먼저: ${w.join(', ')}` : ''}${x.block ? ` · 막힘 ${blockedDays(x)}일째: ${x.block.why}` : ''}${x.check.length ? ` · 할 일 ${x.check.map(c => (c[1] ? '[v]' : '[ ]') + c[0]).join(' ')}` : ''}`); }); });
    if (p.ins.length) { L.push('\n[인사이트]'); p.ins.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(n => L.push(`- ${md(n.date)} ${insTx(n)}${n.task && tk(p, n.task) ? ` (업무: ${tk(p, n.task).title})` : ''}`)); }
    const um = (p.up && p.up.mem) || [];
    if (um.length) { L.push('\n[Task Upload 기억 노트 · 자료를 올리고 대화하며 정한 것]'); um.forEach(m => L.push(`- ${md(m.at)} ${m.text}`)); }
    L.push(briefCtx(p)); L.push(filesCtx(p));
    if (t) L.push(`\n[지금 볼 업무] ${t.title}${t.desc ? `\n설명: ${t.desc}` : ''}`);
    return L.join('\n');
  }
  async function callAI(kind, user, img) {
    const imgs = !img ? [] : Array.isArray(img) ? img : [img];   // v203: Task Upload 는 여러 장 (zip 안 이미지 · 긴 캡처 조각)
    const c = aiCfg(), pv = c.provider === 'gpt' ? 'gpt' : 'claude', key = aiKey(pv), model = modelFor(kind, c);
    if (!key) throw new Error('KEY');
    if (monthWon() >= capWon()) throw new Error(`이번 달 AI 상한(₩${capWon().toLocaleString('ko-KR')})에 닿아서 부르지 않았어요.`);
    let r, j;
    if (pv === 'claude') {
      const h = way => Object.assign({ 'content-type': 'application/json', 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' }, way === 'x' ? { 'x-api-key': key } : { authorization: 'Bearer ' + key }, c.ws ? { 'anthropic-workspace-id': c.ws } : {});
      const body = JSON.stringify({ model, max_tokens: 16000, system: SYS, messages: [{ role: 'user', content: imgs.length ? imgs.map(d => d.startsWith('data:application/pdf') ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: d.slice(d.indexOf(',') + 1) }, cache_control: { type: 'ephemeral' } } : ({ type: 'image', source: { type: 'base64', media_type: d.slice(5, d.indexOf(';')), data: d.slice(d.indexOf(',') + 1) } })).concat({ type: 'text', text: user }) : user }], output_config: { effort: 'medium', format: { type: 'json_schema', schema: SC[kind] } } });
      let way = localStorage.getItem('dbd-ai-auth') === 'x' ? 'x' : 'b';
      r = await aiFetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h(way), body });
      if (r.status === 401) { way = way === 'x' ? 'b' : 'x'; r = await aiFetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h(way), body }); }
      j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`AI가 답하지 못했어요 (${r.status}${j.error ? ' · ' + String(j.error.message || '').slice(0, 80) : ''})`);
      const u = j.usage || {};
      if (j.stop_reason === 'max_tokens') throw new Error('AI 답이 너무 길어 중간에 끊겼어요. 다시 눌러 주세요.');
      if (j.stop_reason === 'refusal') throw new Error('AI가 이 요청에 답하지 않았어요.');
      return { r: aiJSON((j.content || []).filter(b => b.type === 'text').map(b => b.text).join('')), model: j.model || model, usage: { in: u.input_tokens || 0, out: u.output_tokens || 0 } };
    }
    r = await aiFetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, input: [{ role: 'system', content: SYS }, { role: 'user', content: imgs.length ? [{ type: 'input_text', text: user }].concat(imgs.map(d => d.startsWith('data:application/pdf') ? { type: 'input_file', filename: 'material.pdf', file_data: d } : ({ type: 'input_image', image_url: d }))) : user }], max_output_tokens: 16000, text: { format: { type: 'json_schema', name: kind, schema: SC[kind], strict: true } } }) });
    j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`AI가 답하지 못했어요 (${r.status})`);
    const part = (j.output || []).flatMap(o => o.content || []).find(x => x.type === 'output_text') || {};
    if (j.status === 'incomplete') throw new Error('AI 답이 너무 길어 중간에 끊겼어요. 다시 눌러 주세요.');
    return { r: aiJSON(part.text || ''), model: j.model || model, usage: { in: (j.usage || {}).input_tokens || 0, out: (j.usage || {}).output_tokens || 0 } };
  }
  // 부르기: 3분 안에 답이 없으면 멈추고, 인터넷이 끊기면 이유를 보여 줘요
  async function aiFetch(u, o) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 180000);
    try { return await fetch(u, Object.assign({ signal: ac.signal }, o)); }
    catch (e) { throw new Error(e.name === 'AbortError' ? 'AI가 3분 넘게 답하지 않아 멈췄어요. 잠시 뒤 다시 눌러 주세요.' : '인터넷 연결을 확인해 주세요. AI에 닿지 못했어요.'); }
    finally { clearTimeout(tm); }
  }
  const aiJSON = t => { try { return JSON.parse(t); } catch (e) { throw new Error('AI 답을 읽지 못했어요. 다시 눌러 주세요.'); } };
  // 걸리는 시간: 이 기기에서 실제로 걸린 시간(최근 5번)의 범위, 기록이 없으면 대략
  const AIT = { rec: [30, 90], pin: [20, 60], read: [20, 60], up: [30, 90], dir: [30, 90], kick: [20, 60], report: [30, 90], file: [15, 45], unblock: [15, 45], ask: [10, 30] };
  function aiEta(kind) {
    const xs = aiLog().filter(x => x.kind === kind && x.ms > 0).slice(-5).map(x => Math.round(x.ms / 1000));
    if (xs.length >= 2) { const lo = Math.min(...xs), hi = Math.max(...xs); return lo === hi ? `약 ${lo}초` : `약 ${lo}–${hi}초`; }
    if (xs.length === 1) return `약 ${xs[0]}초`;
    const r = AIT[kind] || [20, 60]; return `약 ${r[0]}–${r[1]}초`;
  }
  /* 대략 비용 (v224): 이 기기에서 같은 기능을 실제로 쓴 금액(최근 5번의 가운데값)이 있으면 그것, 없으면 보낼 기록 길이(글자 ÷ 1.3 = 입력 토큰)와
     기능별 답 길이(생각 포함)로 계산해요. 모델 · 환율은 설정 → AI 그대로 · 단가는 개인 버전과 같은 표(DAYAI). 단추에 '약 ₩40'처럼 작게 */
  const AIOUT = { dir: 4000, report: 4500, kick: 3500, rec: 3000, ti: 2000, unblock: 1500, ask: 800, themes: 1500, desc: 1500, file: 1500 };
  const WC = {};
  function aiLen(kind, p, t) {
    if (kind === 'themes') return S.projects.reduce((n, q) => n + q.ins.reduce((m, x) => m + insTx(x).length + 12, 0), 0) + 400;
    if (kind === 'report') return ctxOf(p).length + briefCtx(p, true).length + logCtx(p).length + filesCtx(p, true).length + 600;
    if (kind === 'dir') return ctxOf(p).length + topCtx(p).length + DIRQ.length;
    if (kind === 'rec') return ctxOf(p).length + topCtx(p).length + 900;
    return ctxOf(p, t).length + (t ? 900 : 400);
  }
  function aiWon(kind, p, t) {
    const key = kind + (p ? p.id : '') + (t ? t.id : ''); if (key in WC) return WC[key];
    const mf = modelFor(kind), xs = aiLog().filter(x => x.kind === kind && x.usd > 0 && String(x.model || '').startsWith(mf)).slice(-5).map(x => x.usd).sort((a, b) => a - b);   // v238: 같은 모델로 쓴 값만
    let usd = xs.length ? xs[xs.length >> 1] : null;
    if (usd == null && window.DAYAI && p) { const model = modelFor(kind);
      try { usd = DAYAI.usdOf(model, { in: Math.round((aiLen(kind, p, t) + SYS.length + 1500) / 1.3), out: AIOUT[kind] || 2000 }); } catch (e) { usd = null; } }
    let w = ''; if (usd != null && usd > 0) { const won = usd * fx(), r = won < 100 ? 10 : won < 1000 ? 50 : 100; w = '약 ₩' + Math.max(10, Math.round(won / r) * r).toLocaleString('ko-KR'); }
    return (WC[key] = w);
  }
  const wonTag = (kind, p, t) => { const w = aiWon(kind, p, t); return w ? `<small class="ai-won">${w}</small>` : ''; };
  const wonTip = (kind, p, t) => { const w = aiWon(kind, p, t); return w ? ' · ' + w : ''; };
  const BUSYT = { at: 0, tick: null };
  async function runAI(kind, target, user, put, img) {
    if (!aiReady()) { S.ui.aiNeed = kind; render(); return; }
    if (S.ui.busy) { toast('AI가 다른 답을 만드는 중이에요. 끝난 뒤 눌러 주세요.'); return; }
    S.ui.busy = kind + (target.id || ''); S.ui.aiErr = null; BUSYT.at = Date.now(); render();
    clearInterval(BUSYT.tick); BUSYT.tick = setInterval(() => { const el = $('.ai-clock'); if (el) el.textContent = Math.round((Date.now() - BUSYT.at) / 1000) + '초'; }, 1000);
    try {
      const x = await callAI(kind, user, img), usd = window.DAYAI ? DAYAI.usdOf(x.model, x.usage) : null;
      try { localStorage.setItem(AIK, JSON.stringify(aiLog().concat([{ at: Date.now(), m: iso(T0).slice(0, 7), kind, model: x.model, usd, ms: Date.now() - BUSYT.at }]).slice(-300))); } catch (e) { } aiLog.reset();
      put({ at: iso(T0), model: x.model, usd, r: x.r });
    } catch (e) { const m = e.message === 'KEY' ? 'AI 키가 없어요' : e.message; S.ui.aiErr = { kind, m }; toast(m); }
    clearInterval(BUSYT.tick);
    S.ui.busy = null; render();
  }
  const aiFoot = a => `<div class="ai-f"><span>${a.demo ? '예시 답 · 실제로는 내 기록으로 만들어요' : `${mdw(a.at)} · ${esc(a.model)}${a.usd != null ? ' · 약 ' + wonOf(a.usd) : ''}`}</span></div>`;
  const aiNeed = () => `<div class="ai-need">개인 버전 <a href="../#prefs">설정 → AI</a>에 키를 넣으면 같은 키로 여기서도 써요. 업무 내용이 AI 회사로 보내지고, 한 번에 수십 원 정도예요.</div>`;
  const busy = k => S.ui.busy === k;
  // 진행 중이면 흐른 시간 · 보통 걸리는 시간, 실패했으면 이유를 카드 안에 남겨요
  const aiState = (kind, k) => busy(k) ? `<p class="ai-run"><i></i>${kind === 'rec' ? '기록을 훑어보는 중' : kind === 'ti' ? '업무를 살펴보는 중' : '점검하는 중'} · <b class="ai-clock">${Math.round((Date.now() - BUSYT.at) / 1000)}초</b> · 보통 ${aiEta(kind)}</p>`
    : S.ui.aiErr && S.ui.aiErr.kind === kind ? `<p class="ai-err">${esc(S.ui.aiErr.m)}</p>` : '';
  // 막힌 업무 상세: 풀 방법 2–3개 · 추천 · 기다리며 할 일 · 이어서 묻기
  function aiUnblock(p, t) {
    const a = t.ai, k = 'unblock' + t.id;
    if (!a) return `<div class="ai ai-empty"><div class="ai-h">${I.spark}<b>AI 풀 방법</b></div>
      <p>프로젝트 목표 · 일정 · 그동안 쌓인 인사이트를 읽고, 이 막힘을 풀 방법 2–3개와 추천 하나를 드려요.</p>
      <button class="btn btn--secondary btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-unblock">${I.spark}풀 방법 묻기${wonTag('unblock', p, t)}</button>${S.ui.aiNeed === 'unblock' ? aiNeed() : ''}</div>`;
    const R = a.r;
    return `<div class="ai"><div class="ai-h">${I.spark}<b>AI 풀 방법</b>${a.demo ? '<span class="ai-tag">예시</span>' : ''}<button class="ai-re${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-unblock">다시 묻기${wonTag('unblock', p, t)}</button></div>
      <p class="ai-guess">${esc(R.guess)}</p>
      <ol class="ai-opts">${R.options.map((o, i) => { const made = (a.made || {})[i] && tk(p, a.made[i]); return `<li class="${i === R.pick ? 'pick' : ''}">
        <div class="ai-ot"><span class="n">${i + 1}</span><b>${esc(o.title)}</b>${i === R.pick ? '<span class="ai-pick">추천</span>' : ''}<span class="ai-sz">${esc(o.size)}</span></div>
        <p>${esc(o.how)}</p>${made ? `<span class="ai-made">→ 업무로 만듦</span>` : `<button class="ai-mk" type="button" data-act="ai-mk" data-i="${i}">${I.up}업무로 만들기</button>`}</li>`; }).join('')}</ol>
      <p class="ai-why"><b>추천 이유</b>${esc(R.why)}</p>
      ${R.meanwhile && R.meanwhile.length ? `<div class="ai-mw"><b>기다리는 동안</b><ul>${R.meanwhile.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
      ${(a.qa || []).map(q => `<div class="ai-qa"><b>${esc(q.q)}</b><p>${esc(q.a)}</p></div>`).join('')}
      <form class="ai-ask" data-form="ai-ask"><input class="inp" name="q" placeholder="이어서 묻기 · 예: 개발사가 계속 답이 없으면?" autocomplete="off"><button class="btn btn--line btn--sm${busy('ask' + t.id) ? ' is-busy' : ''}" style="--bh:36px">묻기${wonTag('ask', p, t)}</button></form>
      ${S.ui.aiNeed === 'unblock' || S.ui.aiNeed === 'ask' ? aiNeed() : ''}${aiFoot(a)}</div>`;
  }
  // 프로젝트 방향 점검 (v187): 접으면 상태 + 한 줄 진단, 펼치면 흰 판 안에 진행 점검 · 집중할 것 · 시간 활용 · 잘하고 있는 것 · 놓치고 있는 것 · 앞으로의 방향
  const DI = {
    tgt: '<svg class="i s" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.6"/></svg>',
    clk: '<svg class="i s" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
    ok: '<svg class="i s" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="m5.4 8.2 1.8 1.8 3.4-3.6"/></svg>',
    eye: '<svg class="i s" viewBox="0 0 16 16"><path d="M2 5V2.5h2.5M11.5 2.5H14V5M14 11v2.5h-2.5M4.5 13.5H2V11"/><path d="M4.5 8s1.3-2.2 3.5-2.2S11.5 8 11.5 8 10.2 10.2 8 10.2 4.5 8 4.5 8Z"/></svg>',
    dir: '<svg class="i s" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="m10.4 5.6-1.3 3.5-3.5 1.3 1.3-3.5Z"/></svg>',
    dn: I.chD
  };
  const AIC = {
    re: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7"/><path d="M11.8 1.8v2.8H9"/></svg>',
    full: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>',
    x: '<svg class="i bi" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 3.5 9 9M12.5 3.5l-9 9"/></svg>'
  };
  // 전체 보기 모달 (v203): 카드는 요약만, 전체 분석은 넓은 판에서 읽기 좋게
  // 모달 다시 그리기 (v228): 판은 처음 한 번만 만들고 그 뒤로는 안쪽만 바꿔요 — 매번 새 판을 만들면 열림 애니메이션이 다시 돌아 깜빡였어요
  function modalSet(d, act, cls, pid, label, html) {
    let pn = d.querySelector('.aim-scrim + [role=dialog]');
    if (!pn || pn.className !== cls) { d.innerHTML = `<div class="aim-scrim" data-act="${act}"></div><div class="${cls}" role="dialog" aria-modal="true"></div>`; pn = d.lastChild; }
    if (pid) pn.dataset.p = pid; pn.setAttribute('aria-label', label); pn.innerHTML = html;
  }
  let AIM = false;
  function aiModal() {
    let d = $('#wk-aim'); const p = P(), on = AIM && p && p.ai && !S.sel.col;
    if (!on) { if (d) d.remove(); document.body.classList.remove('wk-aim-open'); return; }
    const sc = d ? d.querySelector('.aim-p').scrollTop : 0;
    if (!d) { d = document.createElement('div'); d.id = 'wk-aim'; d.className = 'wk-aim'; document.body.append(d); }
    document.body.classList.add('wk-aim-open');
    modalSet(d, 'aim-x', 'aim-p', '', `AI insight 전체 보기`, aiDir(p, false, true));
    d.querySelector('.aim-p').scrollTop = sc;
  }
  function aiDir(p, ck, full) {
    const a = p.ai, k = 'dir' + p.id, on = full || (!ck && !!S.ui.dirOpen);
    const head = (meta, right) => `<div class="aid-h">${I.spark}<b>AI insight</b>${meta}<div class="aid-hr">${right}</div></div>`;
    if (!a) return `<section class="aid aid-empty">${head('', `<button class="aid-btn is-on${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-dir">점검하기${wonTag('dir', p)}</button>`)}
      <p class="aid-lead">브리프 · 진척 · 인사이트 · 작업물을 함께 읽고, 지금 상태와 집중할 곳, 시간 쓰는 법, 방향을 유지할지 짚어요 · ${aiEta('dir')} 걸려요</p>${aiState('dir', k)}${S.ui.aiNeed === 'dir' ? aiNeed() : ''}</section>`;
    const R = a.r, ago = diff(a.at) * -1, n = (p.checks || []).length, sg = R.sug && R.sug.change && !a.used && !a.skip ? R.sug : null, v2 = !!R.status;
    const meta = `<span class="cap">${[a.demo ? '예시' : mdw(a.at), n > 1 ? `점검 ${n}회째` : ''].filter(Boolean).join(' · ')}</span>${!a.demo && ago >= 7 ? `<span class="aid-due">점검한 지 ${ago}일</span>` : ''}`;
    // 재생성 · 전체 보기 · 닫기: 가는 선 아이콘, 올리면 이름 (v203)
    const right = `<button class="aid-btn aid-ic${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-dir" aria-label="재생성${wonTip('dir', p)}" data-tip="재생성${wonTip('dir', p)}">${AIC.re}</button>${full ? `<button class="aid-btn aid-ic" type="button" data-act="aim-x" aria-label="닫기" data-tip="닫기">${AIC.x}</button>` : `<button class="aid-btn aid-ic is-on" type="button" data-act="dir-tg" aria-label="전체 보기" data-tip="전체 보기">${AIC.full}</button>`}`;
    const sumH = full ? `<div class="aid-sum"><span>${esc(R.summary)}</span></div>` : `<button class="aid-sum" type="button" data-act="dir-tg" aria-expanded="${on}"><span>${esc(R.summary)}</span><i class="aid-cv${on ? ' up' : ''}">${DI.dn}</i></button>`;
    // 접힌 카드 (v206): 라벨 표 대신 줄글 — 진행 점검 → 지금 집중할 것 → 방향을 이어 붙여요(이미 받은 결과 그대로, 추가 호출 없음)
    const tm0 = R.time || {}, p0 = (R.push || [])[0];
    const prose = ck && v2 ? [R.review, tm0.focus || (p0 ? `지금은 '${p0.task}'에 집중하세요. ${p0.action || ''}` : ''), R.next].map(x => (x || '').trim()).filter(Boolean).join(' ') : '';
    const rowsH = prose ? `<p class="aid-prose">${esc(prose)}</p>` : '';
    const moreH = ck ? `<button class="aid-more" type="button" data-act="dir-tg">상세 분석 보기${I.chR}</button>` : '';
    if (!on) return `<section class="aid">${head(meta, right)}${sumH}${rowsH}${moreH}${aiState('dir', k)}${S.ui.aiNeed === 'dir' ? aiNeed() : ''}</section>`;
    const sugH = sg ? `<div class="aid-sug"><div><b>${I.spark}브리프를 이렇게 고치면 어떨까요</b><p>${esc(sg.why)}</p>
        <ul>${sg.dir ? `<li><span>방향성</span>${esc(sg.dir)}</li>` : ''}${sg.about ? `<li><span>개요</span>${esc(sg.about)}</li>` : ''}${sg.hyp.length ? `<li><span>가설</span>${sg.hyp.map(esc).join(' · ')}</li>` : ''}</ul></div>
        <div class="aid-sug-a"><button class="btn btn--primary btn--sm" type="button" data-act="sug-use">브리프 v${brief(p) ? brief(p).v + 1 : 1}로 반영</button><button class="ai-re" type="button" data-act="sug-skip">넘기기</button></div></div>` : '';
    const hypH = (R.hyp || []).length ? `<div class="aid-hyp"><h4>가설 점검</h4><ul>${R.hyp.map(h => `<li><em class="vd ${VERD[h.verdict] || ''}">${esc(h.verdict)}</em><b>${esc(h.text)}</b><span>${esc(h.why)}</span></li>`).join('')}</ul></div>` : '';
    const taskA = x => { const m = p.tasks.find(t => t.title === x.task); return m ? `<a data-act="task" data-id="${m.id}">${esc(x.task)}</a>` : `<b>${esc(x.task)}</b>`; };
    const sec = (ic, t, body, cls) => `<div class="aid-s${cls ? ' ' + cls : ''}"><h4>${ic}${t}</h4>${body}</div>`;
    const none = t => `<p class="aid-none">${t}</p>`;
    let body;
    if (v2) {
      const pg = a.pg || { cur: progress(p), plan: progress(p, true) }, gap = pg.cur - pg.plan;
      const gapT = gap <= -5 ? ['bad', '계획보다 늦어요'] : gap >= 5 ? ['ok', '계획보다 앞서요'] : ['', '계획대로예요'];
      const tm = R.time || {}, al = (tm.allocation || []).filter(x => x && x.area);
      body = `<div class="aid-top"><div><em class="aid-st ${DIRCLS[R.status] || ''}">${esc(R.status)}</em><p class="aid-rv">${esc(R.review || '')}</p></div>
          <div class="aid-pg"><div><span>현재 진척도</span><b class="num">${pg.cur}<small>%</small></b><i><s style="width:${pg.cur}%"></s></i></div>
            <div><span>계획 진척도</span><b class="num">${pg.plan}<small>%</small></b><i class="pl"><s style="width:${pg.plan}%"></s></i></div>
            <div><span>계획 대비</span><b class="num ${gapT[0]}">${gap > 0 ? '+' : ''}${gap}<small>%p</small></b><p>${gapT[1]}${a.pg ? '' : ' · 지금 기준'}</p></div></div></div>
        ${sugH}
        <div class="aid-g">
          ${sec(DI.tgt, '지금 집중할 것', (R.push || []).length ? `<ol class="aid-push">${R.push.map(x => `<li>${taskA(x)}<p>${esc(x.why)}</p>${x.action ? `<p class="act"><span>여기까지</span>${esc(x.action)}</p>` : ''}</li>`).join('')}</ol>` : none('지금 따로 짚을 업무가 없어요'))}
          ${sec(DI.clk, '시간 활용 제안', `${tm.focus ? `<p class="aid-fc">${esc(tm.focus)}</p>` : ''}${al.length ? `<div class="aid-al"><span class="cap">권장 비율 · 실제 가용 시간을 모르고 낸 비율이에요</span>${al.map(x => { const v = Math.max(0, Math.min(100, +x.percent || 0)); return `<div class="aid-ar"><span>${esc(x.area)}</span><b class="num">${v}%</b><i><s style="width:${v}%"></s></i></div>`; }).join('')}</div>` : ''}${tm.reduce ? `<p class="aid-rd"><span>줄이거나 미룰 것</span>${esc(tm.reduce)}</p>` : ''}${tm.why ? `<p class="aid-why">${esc(tm.why)}</p>` : ''}` || none('시간 배분을 판단할 기록이 부족해요'))}
          ${sec(DI.ok, '잘하고 있는 것', (R.positive || []).length ? `<ul>${R.positive.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : none('기록에서 아직 확인되지 않았어요'), 'pos')}
          ${sec(DI.eye, '놓치고 있는 것', (R.missing || []).length ? `<ul>${R.missing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : none('눈에 띄는 위험이 없어요'), 'miss')}
        </div>
        ${sec(DI.dir, '앞으로의 방향', `<p>${esc(R.next)}</p>`, 'next')}${hypH}`;
    } else {   // v186 이전에 저장한 점검: 예전 칸 그대로
      body = `${sugH}<div class="aid-g">
          ${sec(DI.tgt, '지금 밀 것', `<ol class="aid-push">${(R.push || []).map(x => `<li>${taskA(x)}<p>${esc(x.why)}</p></li>`).join('')}</ol>`)}
          ${sec(DI.eye, '놓치고 있는 것', `<ul>${(R.missing || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, 'miss')}
        </div>${sec(DI.dir, '다음 방향', `<p>${esc(R.next)}</p>`, 'next')}${hypH}`;
    }
    return `<section class="aid is-open${full ? ' is-full' : ''}">${head(meta, right)}${sumH}
      ${aiState('dir', k)}<div class="aid-p">${body}${S.ui.aiNeed === 'dir' ? aiNeed() : ''}${aiFoot(a)}</div></section>`;
  }
  function aiAct(a, b, p) {
    const t = tk(p, S.sel.task);
    if (a === 'ai-unblock') runAI('unblock', t, ctxOf(p, t) + `\n\n이 업무가 막혔어요: "${t.title}" — 이유: ${t.block ? t.block.why : '(이유 없음)'}. 풀 방법 2–3개와 추천 하나, 기다리는 동안 할 일을 주세요.`, x => { t.ai = x; });
    else if (a === 'ai-dir') { const pg = { cur: progress(p), plan: progress(p, true) }; runAI('dir', p, ctxOf(p) + topCtx(p) + '\n\n' + DIRQ, x => { x.pg = pg; p.ai = x; p.checks = (p.checks || []).concat(x).slice(-20); }); }
    else if (briefAct(a, b, p)) { }
    else if (fileAct(a, b, p)) { }
    else if (upAct(a, b, p)) { }
    else if (ubAct(a, b, p)) { }
    else if (a === 'ai-mk') {
      const i = +b.dataset.i, o = t.ai.r.options[i], n = { id: 't' + Date.now(), ms: t.ms, title: o.title, s: 'doing', start: iso(T0), due: at(o.size === '하루 이상' ? 2 : 0), after: [], notes: [], check: [] };
      p.tasks.splice(p.tasks.indexOf(t), 0, n); t.after = t.after.concat(n.id); t.ai.made = Object.assign({}, t.ai.made, { [i]: n.id }); render(); toast(`‘${o.title}’ 업무를 만들고, 막힌 업무 앞에 걸었어요`);
    }
    else return false;
    return true;
  }
  /* ---------- 방향: 브리프(판으로 쌓임) · AI 첫 분석 · 방향 기록 · 흐름 리포트 ----------
     목표 · 개요 · 방향성 · 가설을 먼저 적으면 AI가 거기서 출발해요. 고칠 때마다 덮어쓰지 않고 새 판(v2, v3…)으로 남고,
     점검 · 리포트도 날짜와 함께 쌓여서 "처음엔 이랬는데 이렇게 바뀌었다"를 돌아볼 수 있어요 */
  const BF = [['goal', '목표'], ['about', '개요'], ['dir', '방향성'], ['hyp', '가설']];
  const brief = p => (p.briefs || [])[(p.briefs || []).length - 1];
  const VERD = { '맞아 가요': 'ok', '어긋나요': 'bad', '아직 몰라요': '' };
  const hypTxt = h => (h || []).map((x, i) => `${i + 1}. ${x}`).join(' / ');
  function briefCtx(p, full) {
    const bs = p.briefs || []; if (!bs.length) return '\n[브리프] 아직 없음';
    const b = brief(p), L = [`\n[브리프 v${b.v} · ${md(b.at)}]`, `목표: ${b.goal || '-'}`, `개요: ${b.about || '-'}`, `방향성: ${b.dir || '-'}`, `가설: ${hypTxt(b.hyp) || '-'}`];
    if (bs.length > 1) { L.push('\n[방향 기록]'); bs.forEach(x => L.push(`- v${x.v} ${md(x.at)}${x.by === 'ai' ? ' (AI 제안 반영)' : ''}${x.why ? ' · 바꾼 이유: ' + x.why : ' · 출발'}${full || x !== b ? ` · 방향성: ${x.dir || '-'} · 가설: ${hypTxt(x.hyp) || '-'}` : ''}`)); }
    const cs = (p.checks || []).filter(c => !c.demo || S.sample);
    if (cs.length) { L.push('\n[지난 AI 점검 · 참고용, 사실 아님]'); cs.slice(-6).forEach(c => L.push(`- ${md(c.at)}${c.r.status ? ` [${c.r.status}]` : ''} ${c.r.summary}${(c.r.hyp || []).length ? ' · 가설: ' + c.r.hyp.map(h => `${h.text}=${h.verdict}`).join(', ') : ''}${c.used ? ' · 제안을 브리프에 반영함' : ''}`));
      const lc = cs[cs.length - 1].r;
      if ((lc.push || []).length || (lc.missing || []).length) L.push(`  바로 전 점검에서 짚은 것 (풀렸는지 확인): ${[...(lc.push || []).map(x => '집중 · ' + x.task), ...(lc.missing || []).map(x => '놓침 · ' + x)].join(' / ')}`); }
    return L.join('\n');
  }
  // 업무 상태 기록을 날짜순으로 (리포트용)
  function logCtx(p) {
    const ev = []; p.tasks.forEach(t => (t.log || []).forEach(l => ev.push([l.d, `${t.title} → ${ST[l.s]}`])));
    ev.sort((a, b) => a[0] < b[0] ? -1 : 1); return ev.length ? '\n[업무 진행 기록]\n' + ev.map(e => `- ${md(e[0])} ${e[1]}`).join('\n') : '';
  }
  function verChanges(a, b) {
    return BF.filter(([k]) => JSON.stringify(a[k] || (k === 'hyp' ? [] : '')) !== JSON.stringify(b[k] || (k === 'hyp' ? [] : ''))).map(([k, n]) => {
      if (k !== 'hyp') return `<div class="bh-ch"><span>${n}</span><p>${a[k] ? `<s>${esc(a[k])}</s>` : ''}<b>${esc(b[k] || '(비움)')}</b></p></div>`;
      const add = (b.hyp || []).filter(x => !(a.hyp || []).includes(x)), del = (a.hyp || []).filter(x => !(b.hyp || []).includes(x));
      return `<div class="bh-ch"><span>가설</span><p>${del.map(x => `<s>${esc(x)}</s>`).join('')}${add.map(x => `<b>${esc(x)}</b>`).join('')}</p></div>`; }).join('');
  }
  function briefView(p, dr) {
    const bs = p.briefs || [], b = brief(p), ed = S.ui.bEdit || !b, last = (p.checks || [])[(p.checks || []).length - 1];
    const verdOf = h => last && (last.r.hyp || []).find(x => x.text === h);
    const card = ed ? `<form class="bf bf-ed" data-form="brief">
        <div class="bf-h"><h3>${b ? `브리프 고치기 <small>v${b.v + 1}로 남아요</small>` : '브리프 적기'}</h3></div>
        ${b ? '' : '<p class="bf-lead">적어 두면 AI가 이걸 기준으로 함께 점검해요.</p>'}
        <label class="bf-f"><span>목표</span><input class="inp" name="goal" value="${esc(b ? b.goal : p.goal || '')}" placeholder="숫자로 · 예: 월 판매 1,000개" maxlength="60"></label>
        <label class="bf-f"><span>개요</span><textarea class="inp" name="about" rows="1" placeholder="무엇을 왜 · 예: 자사몰에서 파우치 키우기">${esc(b ? b.about : '')}</textarea></label>
        <label class="bf-f"><span>방향성</span><textarea class="inp" name="dir" rows="1" placeholder="어떻게 · 예: 협찬 → 후기 → 판매">${esc(b ? b.dir : '')}</textarea></label>
        <label class="bf-f"><span>가설</span><textarea class="inp" name="hyp" rows="2" placeholder="한 줄에 하나 · 예: 20–30대는 &quot;꺼내기 쉬움&quot;에 돈을 쓴다">${esc(b ? (b.hyp || []).join('\n') : '')}</textarea></label>
        ${b ? `<label class="bf-f"><span>이유</span><input class="inp" name="why" placeholder="돌아볼 때 중요해요 · 예: 협찬이 구매로 안 이어짐" maxlength="120"></label>` : ''}
        <div class="bf-acts">${b ? '<button class="btn btn--line btn--sm" type="button" data-act="bf-cancel">취소</button>' : ''}<button class="btn btn--primary btn--sm">${b ? `v${b.v + 1}로 남기기` : '브리프 남기기'}</button></div></form>`
      : `<div class="bf"><div class="bf-h"><h3>브리프 <small>v${b.v} · ${mdw(b.at)}${b.by === 'ai' ? ' · AI 제안 반영' : ''}</small></h3><button class="ai-re" type="button" data-act="bf-edit">고치기</button></div>
        <dl class="bf-dl">${BF.filter(x => !(dr && x[0] === 'goal')).map(([k, n]) => `<dt>${n}</dt><dd>${k === 'hyp' ? ((b.hyp || []).length ? `<ol class="bf-hyp">${b.hyp.map(h => { const v = verdOf(h); return `<li><span>${esc(h)}</span>${v ? `<em class="vd ${VERD[v.verdict] || ''}" title="${esc(v.why)}">${esc(v.verdict)}</em>` : ''}</li>`; }).join('')}</ol>` : '<i>없음</i>')
          : b[k] ? esc(b[k]) : '<i>없음</i>'}</dd>`).join('')}</dl>
        ${last ? `<p class="bf-note">가설 옆 표시는 ${mdw(last.at)} AI 점검 결과예요 · 위 <b>AI 방향 점검</b>에서 다시 점검해요</p>` : ''}</div>`;
    return `<div class="bf-wrap"><div>${card}${b ? aiKick(p) : ''}</div>
      <div class="bh"><div class="bh-h"><h3>방향 기록</h3><span class="cap">판 ${bs.length} · 점검 ${(p.checks || []).length}</span></div>${history(p)}</div></div>
      ${b && p.tasks.length ? aiReport(p) : ''}`;
  }
  // 새 프로젝트 첫 화면: ① 브리프 → ② AI 첫 분석 → ③ 업무로 시작. 업무가 생기면 진척도 · AI 점검 · 탭이 나타나요
  function startView(p) {
    const b = !!brief(p), k = !!p.kick, st = [['브리프 적기', '목표 · 개요 · 방향성 · 가설', b], ['AI 첫 분석', '빠진 것 · 위험 · 단계 구성 제안', k], ['업무로 시작', '제안을 흐름에 넣거나 직접 추가', false]];
    const cur = st.findIndex(x => !x[2]);
    return `<section class="sec st-v"><ol class="st-steps">${st.map(([n, d, done], i) => `<li class="${done ? 'done' : i === cur ? 'cur' : ''}"><span class="n">${done ? '<svg class="i s" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7"/></svg>' : i + 1}</span><div><b>${n}</b><small>${d}</small></div></li>`).join('')}</ol>
      ${S.sel.view === 'files' ? `<p class="st-back"><button type="button" data-act="tab" data-v="brief">${I.lt}브리프로 돌아가기</button></p>${filesView(p)}` : briefView(p)}
      ${b && S.sel.view !== 'files' ? `<p class="st-skip">제안 없이 바로 하려면 <button type="button" data-act="task-add">${I.plus}업무 직접 추가</button></p>` : ''}</section>`;
  }
  // 방향 기록: 브리프 판 · AI 점검 · 리포트를 날짜순(최근 위로)
  function history(p) {
    const ev = [];
    (p.briefs || []).forEach((b, i, a) => ev.push({ at: b.at, o: 0, h: i === 0
      ? `<b>v1 출발</b><p>${esc(b.dir || b.about || b.goal || '')}</p>`
      : `<b>v${b.v} ${b.by === 'ai' ? 'AI 제안 반영' : '방향 바꿈'}</b>${b.why ? `<p class="bh-why">${esc(b.why)}</p>` : ''}${verChanges(a[i - 1], b)}`, k: i === 0 ? 'start' : 'turn' }));
    (p.checks || []).forEach(c => { const v = (c.r.hyp || []).reduce((o, h) => (o[h.verdict] = (o[h.verdict] || 0) + 1, o), {});
      ev.push({ at: c.at, o: 1, k: 'chk', h: `<b>AI 점검</b><p>${esc(c.r.summary)}</p>${Object.keys(v).length ? `<p class="bh-vd">${Object.entries(v).map(([n, c]) => `<em class="vd ${VERD[n] || ''}">${esc(n)} ${c}</em>`).join('')}</p>` : ''}` }); });
    (p.reports || []).forEach(r => ev.push({ at: r.at, o: 2, k: 'rep', h: `<b>흐름 리포트</b><p>${esc(r.r.now)}</p>` }));
    ev.forEach((e, i) => { e.n = i; }); ev.sort((a, b) => a.at === b.at ? b.n - a.n : a.at < b.at ? 1 : -1);
    return ev.length ? `<ol class="bh-l">${ev.map(e => `<li data-k="${e.k}"><time>${mdw(e.at)}</time><div>${e.h}</div></li>`).join('')}</ol>`
      : '<p class="bh-empty">브리프를 남기면 여기에 판과 점검이 날짜순으로 쌓여요.</p>';
  }
  // AI 첫 분석: 브리프를 읽고 되물을 것 · 위험 · 추천 단계 구성
  // v200: 추천 구성을 그대로 넣지 않고 먼저 고쳐요 → 단계 이름 · 기간 · 순서, 업무 빼기 · 이름 바꾸기 · 더하기, 되물을 것 · 위험도 업무로 옮긴 뒤 '업무로 추가'
  //   고치는 중인 안은 S.ui.kd { pid, st:[{ t, a, b, k:[업무] }], mv:{ 'a0': 단계 } } (이 기기 화면 상태 · 새로 열면 AI 안에서 다시 시작)
  const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
  const KDR = /\s*[(（]\s*(\d{1,2})\/(\d{1,2})\s*[–~\-—]\s*(?:(\d{1,2})\/)?(\d{1,2})\s*[)）]\s*$/;
  // 'M/D' → 날짜 (프로젝트 시작 근처의 해로: 12월에 시작해 1/13이면 다음 해)
  function mdIso(m, d, ref) {
    const r = pd(ref); let y = r.getFullYear(); m = +m; d = +d; if (!m || !d || m > 12 || d > 31) return '';
    if (m < r.getMonth() + 1 - 6) y++; else if (m > r.getMonth() + 1 + 6) y--;
    return iso(new Date(y, m - 1, d));
  }
  // 추천 업무: 예전 답은 제목 글자만, v207부터 { title, desc }
  const ktT = x => typeof x === 'string' ? x : (x && x.title) || '', ktD = x => typeof x === 'string' ? '' : (x && x.desc) || '';
  function kdInit(p) {
    const R = p.kick.r, ref = p.start && p.start > iso(T0) ? p.start : iso(T0);
    const st = R.stages.map(x => {
      let t = x.title || '', a = '', b = '';
      const m = t.match(KDR); if (m) { t = t.replace(KDR, '').trim(); a = mdIso(m[1], m[2], ref); b = mdIso(m[3] || m[1], m[4], ref); }
      const f = s => { const q = String(s || '').match(/(\d{1,2})\s*\/\s*(\d{1,2})/); return q ? mdIso(q[1], q[2], ref) : ''; };
      if (x.from) a = f(x.from) || a; if (x.to) b = f(x.to) || b;
      if (a && b && b < a) b = a;
      return { t, a, b, k: (x.tasks || []).map(ktT), d: (x.tasks || []).map(ktD) };
    });
    // 날짜가 없는 단계는 오늘(또는 시작일) ~ 마감 사이를 업무 수 비율로 나눠요
    if (st.some(x => !x.a || !x.b)) {
      const end = p.end && p.end > ref ? p.end : addD(ref, 29), D = Math.round((pd(end) - pd(ref)) / DAY) + 1, w = st.map(x => Math.max(1, x.k.length)), W = w.reduce((s, x) => s + x, 0);
      let c = 0; st.forEach((x, i) => { const a = addD(ref, Math.floor(c * D / W)); c += w[i]; const b = addD(ref, Math.max(Math.floor(c * D / W) - 1, Math.floor((c - w[i]) * D / W))); if (!x.a || !x.b) { x.a = a; x.b = b; } });
    }
    return { pid: p.id, st, mv: {} };
  }
  const kdOf = p => S.ui.kd && S.ui.kd.pid === p.id && p.kick && !p.kick.used ? S.ui.kd : null;
  const kdN = kd => kd.st.reduce((s, x) => s + x.k.filter(t => t.trim()).length, 0);
  const KI = { up: '<svg class="i s" viewBox="0 0 16 16"><path d="m4 10 4-4 4 4"/></svg>', dn: '<svg class="i s" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>' };
  // 되물을 것 · 위험 한 줄을 업무로: 단계를 골라 넣어요 (넣은 뒤엔 어디에 넣었는지)
  function kdTo(kd, key) {
    if (!kd) return '';
    if (kd.mv[key] != null && kd.st[kd.mv[key]]) return `<span class="kd-mvd">→ ${kd.mv[key] + 1}단계에 넣음</span>`;
    return `<label class="kd-to">${I.plus}업무로<select data-kd-to="${key}" aria-label="업무로 넣을 단계"><option value="" selected disabled>어느 단계에 넣을까요</option>${kd.st.map((x, i) => `<option value="${i}">${i + 1}. ${esc(x.t || '단계 ' + (i + 1))}</option>`).join('')}</select></label>`;
  }
  function kdView(kd) {
    const L = kd.st.length;
    return `<div class="ai-mw kd"><b>단계 · 업무 고치기<small>이름을 눌러 고치고, 필요 없는 건 빼요</small></b>
      <ol class="kd-l">${kd.st.map((x, i) => `<li class="kd-s">
        <div class="kd-h"><span class="n">${i + 1}</span><input class="kd-t" data-kd="t" data-s="${i}" value="${esc(x.t)}" placeholder="단계 이름" aria-label="${i + 1}단계 이름">
          <span class="kd-d num"><label class="dpick"><span>${mdw(x.a)}</span><input type="date" data-kd="a" data-s="${i}" value="${x.a}" aria-label="${i + 1}단계 시작일"></label><i>–</i><label class="dpick"><span>${mdw(x.b)}</span><input type="date" data-kd="b" data-s="${i}" value="${x.b}" aria-label="${i + 1}단계 마감일"></label></span>
          <span class="kd-ops"><button type="button" data-act="kd-up" data-s="${i}" aria-label="위로" ${i ? '' : 'disabled'}>${KI.up}</button><button type="button" data-act="kd-dn" data-s="${i}" aria-label="아래로" ${i < L - 1 ? '' : 'disabled'}>${KI.dn}</button><button type="button" class="x" data-act="kd-sx" data-s="${i}" aria-label="${i + 1}단계 빼기">${I.x}</button></span></div>
        <div class="kd-k">${x.k.map((t, j) => `<div class="kd-r"><span class="kd-c"><input data-kd="k" data-s="${i}" data-i="${j}" value="${esc(t)}" aria-label="업무 이름"><button type="button" data-act="kd-kx" data-s="${i}" data-i="${j}" aria-label="${esc(t)} 빼기">${I.x}</button></span><input class="kd-ds" data-kd="d" data-s="${i}" data-i="${j}" value="${esc((x.d || [])[j] || '')}" placeholder="설명 추가" aria-label="${esc(t)} 설명"></div>`).join('')}
          <form class="kd-add" data-form="kd-add" data-s="${i}">${I.plus}<input name="t" placeholder="업무 더하기" autocomplete="off" aria-label="${i + 1}단계에 업무 더하기"></form></div></li>`).join('')}</ol>
      <button class="kd-more" type="button" data-act="kd-ms">${I.plus}단계 더하기</button></div>
      <div class="kd-acts"><span class="kd-sum num">단계 ${L} · 업무 ${kdN(kd)}</span><button class="btn btn--line btn--sm" type="button" data-act="kd-cancel">취소</button><button class="btn btn--primary btn--sm" type="button" data-act="kd-go"${kdN(kd) || L ? '' : ' disabled'}>업무로 추가</button></div>`;
  }
  function aiKick(p) {
    const a = p.kick, k = 'kick' + p.id;
    if (!a) return `<div class="ai ai-empty"><div class="ai-h">${I.spark}<b>AI 첫 분석</b></div>
      <p>브리프를 읽고 빠진 것을 되묻고, 위험 요소와 단계 · 업무 구성을 제안해요. 제안한 구성은 고쳐서 흐름에 넣을 수 있어요.</p>
      <button class="btn btn--secondary btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-kick">${I.spark}첫 분석 받기${wonTag('kick', p)}</button>${S.ui.aiNeed === 'kick' ? aiNeed() : ''}</div>`;
    const R = a.r, kd = kdOf(p);
    const li = (x, key) => `<li>${kd ? `<span>${esc(x)}</span>${kdTo(kd, key)}` : esc(x)}</li>`;
    return `<div class="ai${kd ? ' is-kd' : ''}"><div class="ai-h">${I.spark}<b>AI 첫 분석</b>${a.demo ? '<span class="ai-tag">예시</span>' : ''}<button class="ai-re${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-kick">다시 분석${wonTag('kick', p)}</button></div>
      <div class="ai-mw"><b>핵심 판단</b><p class="ai-guess">${esc(R.read)}</p></div>
      ${R.ask.length ? `<div class="ai-mw"><b>먼저 정할 것</b><ul>${R.ask.map((x, i) => li(x, 'a' + i)).join('')}</ul></div>` : ''}
      ${R.risks.length ? `<div class="ai-mw"><b>위험 요소</b><ul>${R.risks.map((x, i) => li(x, 'r' + i)).join('')}</ul></div>` : ''}
      ${kd ? kdView(kd) : `<div class="ai-mw"><b>추천 단계</b><ol class="kk-st">${R.stages.map(s => `<li><b>${esc(s.title)}${s.from && s.to && !KDR.test(s.title) ? ` (${esc(s.from)}–${esc(s.to)})` : ''}</b><span>${s.tasks.map(x => esc(ktT(x))).join(' · ')}</span></li>`).join('')}</ol></div>
      ${a.used ? '<span class="ai-made">→ 흐름에 넣었어요</span>' : `<button class="ai-mk" style="margin-left:0" type="button" data-act="kick-use">${I.pen}고쳐서 단계 · 업무 만들기</button>`}`}
      ${S.ui.aiNeed === 'kick' ? aiNeed() : ''}${aiFoot(a)}</div>`;
  }
  // 고친 안대로 단계 · 업무 만들기: 업무는 단계 기간 안에 고르게 펼쳐요
  function kdMake(p, kd) {
    let nS = 0, nT = 0, lo = '', hi = ''; const now = Date.now();
    kd.st.forEach((x, si) => {
      const ds = x.d || [], kk = x.k.map((t, j) => ({ title: t.replace(/\s+/g, ' ').trim(), desc: (ds[j] || '').trim() })).filter(o => o.title), ks = kk.map(o => o.title); if (!x.t.trim() && !ks.length) return;
      const m = { id: 'm' + now + si, title: x.t.trim() || `단계 ${nS + 1}` }; p.ms.push(m); nS++;
      const a = x.a || iso(T0), b = x.b && x.b >= a ? x.b : a, D = Math.round((pd(b) - pd(a)) / DAY) + 1;
      if (!lo || a < lo) lo = a; if (!hi || b > hi) hi = b;
      ks.forEach((title, j) => { const s0 = Math.floor(j * D / ks.length), e0 = Math.max(s0, Math.floor((j + 1) * D / ks.length) - 1);
        p.tasks.push(Object.assign({ id: 't' + now + '' + si + '' + j, ms: m.id, title, s: 'wait', start: addD(a, s0), due: addD(a, e0), after: [], notes: [], check: [], log: [] }, kk[j].desc ? { desc: kk[j].desc } : {})); nT++; });
    });
    let ext = '';
    if (hi && p.end && hi > p.end) { p.end = hi; ext = ` · 기간을 ${mdw(hi)}까지 늘렸어요`; }
    if (lo && p.start && lo < p.start) p.start = lo;
    return [nS, nT, ext];
  }
  // 흐름 리포트: 처음 출발 → 바뀐 지점(언제 · 왜 · 결과) → 지금 → 교훈 · 다음에 가져갈 것
  function aiReport(p) {
    const rs = p.reports || [], i = Math.min(S.ui.rep == null ? rs.length - 1 : S.ui.rep, rs.length - 1), a = rs[i], k = 'report' + p.id;
    const head = `<div class="sec-h rp-h"><h2>흐름 리포트</h2><span class="cap">처음 설정과 지금이 어떻게 달라졌는지 · 단계가 끝났을 때나 원할 때</span>
      ${rs.length > 1 ? `<div class="rp-tabs">${rs.map((r, j) => `<button type="button" data-act="rep" data-i="${j}" aria-pressed="${j === i}">${md(r.at)}</button>`).join('')}</div>` : ''}
      <button class="btn btn--${a ? 'line' : 'secondary'} btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-report">${I.spark}${a ? '지금까지로 새로 만들기' : '리포트 만들기'}${wonTag('report', p)}</button></div>`;
    if (!a) return `<section class="sec rp">${head}<p class="rp-empty">브리프 판 · AI 점검 · 업무 진행 기록 · 인사이트를 함께 읽고 "이렇게 시작했고, 이때 이런 이유로 바뀌었고, 결과는 이랬다"를 정리해요.</p>${S.ui.aiNeed === 'report' ? aiNeed() : ''}</section>`;
    const R = a.r;
    return `<section class="sec rp">${head}
      <div class="rp-b"><div class="rp-flow">
        <div class="rp-s"><span>출발</span><p>${esc(R.start)}</p></div>
        ${R.turns.map(t => `<div class="rp-s rp-t"><span>${esc(t.when)}</span><div><p class="rp-ft"><s>${esc(t.from)}</s>${I.gt}<b>${esc(t.to)}</b></p><p><em>왜</em>${esc(t.why)}</p><p><em>결과</em>${esc(t.result)}</p></div></div>`).join('')}
        <div class="rp-s rp-now"><span>지금</span><p>${esc(R.now)}</p></div></div>
        <div class="rp-side"><h4>배운 것</h4><ul>${R.lessons.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h4>다음 프로젝트에 가져갈 것</h4><ul>${R.carry.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      ${S.ui.aiNeed === 'report' ? aiNeed() : ''}${aiFoot(a)}</section>`;
  }
  // 인사이트 주제별 묶기 (다른 프로젝트 인사이트도 읽고 공통 교훈)
  function insThemes(p) {
    const a = p.themes, k = 'themes' + p.id, byN = n => p.ins[n - 1];
    const btn = `<button class="btn btn--${a ? 'line' : 'secondary'} btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="ai-themes">${I.spark}${a ? '다시 묶기' : 'AI로 주제별 묶기'}${wonTag('themes', p)}</button>`;
    if (!a) return `<div class="ai ai-empty th-empty"><p>인사이트가 쌓이면 AI가 주제별로 묶고, 다른 프로젝트와 겹치는 공통 교훈도 뽑아요.</p>${btn}${S.ui.aiNeed === 'themes' ? aiNeed() : ''}</div>`;
    const used = new Set(), R = a.r;
    const row = n => `<div class="ins th-i"><time>${mdw(n.date)}</time><div><p>${esc(n.text)}</p>${n.memo ? `<p class="ins-mt">${esc(n.memo)}</p>` : ''}</div></div>`;
    const blocks = R.themes.map(t => { const it = t.items.map(byN).filter(Boolean); it.forEach(n => used.add(n.id));
      return `<div class="th"><div class="th-h"><b>${esc(t.name)}</b><small>${it.length}</small></div><p class="th-s">${esc(t.summary)}</p>${it.map(row).join('')}</div>`; }).join('');
    const rest = p.ins.filter(n => !used.has(n.id));
    return `<div class="th-top"><span class="cap">${a.demo ? '예시 답' : `${mdw(a.at)} 묶음`}${rest.length ? ` · 그 뒤 새 인사이트 ${rest.length}개` : ''}</span>${btn}</div>
      ${R.common.length ? `<div class="th-common"><h4>${I.spark}프로젝트를 넘는 교훈</h4><ul>${R.common.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="th-l">${blocks}${rest.length ? `<div class="th"><div class="th-h"><b>아직 안 묶음</b><small>${rest.length}</small></div>${rest.map(row).join('')}</div>` : ''}</div>
      ${S.ui.aiNeed === 'themes' ? aiNeed() : ''}`;
  }
  function briefAct(a, b, p) {
    if (a === 'bf-edit') { S.ui.bEdit = true; render(); const f = $((DR ? '#wk-dr ' : '') + '[data-form=brief] [name=dir]'); f && f.focus(); }
    else if (a === 'bf-cancel') { S.ui.bEdit = false; render(); }
    else if (a === 'rep') { S.ui.rep = +b.dataset.i; render(); }
    else if (a === 'ai-kick') runAI('kick', { id: p.id }, ctxOf(p) + '\n\n이 프로젝트를 이제 시작하려고 해요. 브리프를 읽고 첫 분석을 해 주세요. 이미 있는 업무와 겹치지 않게 단계 3–5개(단계마다 프로젝트 기간 안의 시작 · 끝 날짜)와 단계마다 업무 2–5개를 제안해 주세요.', x => { p.kick = x; });
    else if (a === 'ai-report') runAI('report', { id: p.id }, ctxOf(p) + briefCtx(p, true) + logCtx(p) + filesCtx(p, true) + '\n\n처음 브리프에서 지금까지 어떻게 흘러왔는지 리포트를 써 주세요. 방향이 바뀐 지점(판)마다 언제 · 무엇에서 무엇으로 · 왜 · 그 결과를 짚고, 배운 것과 다음 프로젝트에 가져갈 것을 뽑아 주세요. 바뀐 적이 없으면 turns는 빈 배열로.', x => { p.reports = (p.reports || []).concat(x).slice(-12); S.ui.rep = null; });
    else if (a === 'ai-themes') {
      const others = S.projects.filter(q => q !== p && q.ins.length).map(q => `\n[다른 프로젝트: ${q.title}]\n` + q.ins.map(n => `- ${insTx(n)}`).join('\n')).join('');
      runAI('themes', { id: p.id }, `프로젝트: ${p.title}\n\n[이 프로젝트 인사이트 · 번호]\n${p.ins.map((n, i) => `${i + 1}. ${md(n.date)} ${insTx(n)}`).join('\n')}${others}\n\n이 프로젝트 인사이트를 주제 2–5개로 묶어 주세요 (items는 위 번호). common에는 다른 프로젝트 인사이트와 겹치거나 앞으로도 쓸 교훈을 0–3개.`, x => { p.themes = x; S.sel.insV = 'theme'; });
    }
    else if (a === 'ins-v') { S.sel.insV = b.dataset.v; render(); }
    else if (a === 'kick-use') { S.ui.kd = kdInit(p); render(); }
    else if (a.startsWith('kd-') && kdOf(p)) {
      const kd = kdOf(p), i = +b.dataset.s;
      if (a === 'kd-cancel') { S.ui.kd = null; render(); return true; }
      if (a === 'kd-go') { const [nS, nT, ext] = kdMake(p, kd); S.ui.kd = null; p.kick.used = true; S.sel.view = 'flow'; render(); toast(`단계 ${nS}개 · 업무 ${nT}개를 흐름에 넣었어요${ext}`); return true; }
      if (a === 'kd-undo') { if (S.ui.kdU) { S.ui.kd = S.ui.kdU; S.ui.kdU = null; render(); } return true; }
      if (a === 'kd-up' || a === 'kd-dn') { const j = a === 'kd-up' ? i - 1 : i + 1; if (j < 0 || j >= kd.st.length) return true; [kd.st[i], kd.st[j]] = [kd.st[j], kd.st[i]];
        Object.keys(kd.mv).forEach(k => { kd.mv[k] = kd.mv[k] === i ? j : kd.mv[k] === j ? i : kd.mv[k]; }); }
      else if (a === 'kd-sx') { S.ui.kdU = JSON.parse(JSON.stringify(kd)); const g = kd.st.splice(i, 1)[0];
        Object.keys(kd.mv).forEach(k => { if (kd.mv[k] === i) delete kd.mv[k]; else if (kd.mv[k] > i) kd.mv[k]--; });
        render(); toastUndo(`‘${g.t || i + 1 + '단계'}’ 단계를 뺐어요`, 'kd-undo'); return true; }
      else if (a === 'kd-kx') { kd.st[i].k.splice(+b.dataset.i, 1); (kd.st[i].d || []).splice(+b.dataset.i, 1); }
      else if (a === 'kd-ms') { const l = kd.st[kd.st.length - 1], s0 = l ? addD(l.b, 1) : iso(T0); kd.st.push({ t: '', a: s0, b: addD(s0, 6), k: [], d: [] }); render(); const n = $$kd('.kd-t'); n.length && n[n.length - 1].focus(); return true; }
      render();
    }
    else if (a === 'sug-use' || a === 'sug-skip') {
      const c = p.checks[p.checks.length - 1], sg = c.r.sug, cur = brief(p) || { v: 0, goal: p.goal || '', about: '', dir: '', hyp: [] }; p.briefs = p.briefs || [];
      if (a === 'sug-use') { p.briefs.push({ v: cur.v + 1, at: iso(T0), goal: cur.goal, about: sg.about || cur.about, dir: sg.dir || cur.dir, hyp: sg.hyp.length ? sg.hyp : cur.hyp, why: sg.why, by: 'ai' }); c.used = true; toast(`브리프 v${cur.v + 1}로 남겼어요 · 방향 기록에 쌓여요`); }
      else c.skip = true;
      render();
    }
    else return false;
    return true;
  }
  const $$kd = q => [...document.querySelectorAll((DR ? '#wk-dr ' : '') + '.kd ' + q)];
  document.addEventListener('change', e => {
    const el = e.target, p = P(), kd = kdOf(p); if (!kd) return;
    if (el.dataset.kdTo) {   // 되물을 것 · 위험 → 고른 단계의 업무로
      const key = el.dataset.kdTo, si = +el.value, src = key[0] === 'a' ? p.kick.r.ask : p.kick.r.risks, x = src[+key.slice(1)] || '';
      const t = (x.match(/^[^?!.]*[?!.]/) || [x])[0].trim();
      kd.st[si].k.push(t); kd.st[si].d = kd.st[si].d || []; kd.st[si].d[kd.st[si].k.length - 1] = x !== t ? x : ''; kd.mv[key] = si; render(); toast(`${si + 1}단계에 넣었어요 · 업무 이름에 맞게 고쳐 보세요`);
      setTimeout(() => { const n = document.querySelectorAll(`${DR ? '#wk-dr ' : ''}.kd [data-kd=k][data-s="${si}"]`); const q = n[n.length - 1]; if (q) { q.focus(); q.select(); } }, 0); return;
    }
    const w = el.dataset.kd; if (!w) return; const x = kd.st[+el.dataset.s]; if (!x) return;
    if (w === 't') x.t = el.value.replace(/\s+/g, ' ').trim();   // 글자만 바꾸면 다시 그리지 않아요 (바로 누른 단추가 사라지지 않게)
    else if (w === 'k') { const v = el.value.replace(/\s+/g, ' ').trim(); if (v) x.k[+el.dataset.i] = v; else { x.k.splice(+el.dataset.i, 1); (x.d || []).splice(+el.dataset.i, 1); render(); } }
    else if (w === 'd') { x.d = x.d || []; x.d[+el.dataset.i] = el.value.replace(/\s+/g, ' ').trim(); }
    else if ((w === 'a' || w === 'b') && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) { x[w] = el.value; if (x.a > x.b) { if (w === 'a') x.b = x.a; else x.a = x.b; } render(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.kd [data-kd=t],.kd [data-kd=k],.kd [data-kd=d]')) { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=kd-add]'); if (!f) return; e.preventDefault();
    const kd = kdOf(P()), v = f.t.value.replace(/\s+/g, ' ').trim(), i = +f.dataset.s; if (!kd || !v || !kd.st[i]) return;
    kd.st[i].k.push(v); kd.st[i].d = kd.st[i].d || []; kd.st[i].d[kd.st[i].k.length - 1] = ''; render(); setTimeout(() => { const n = document.querySelector(`${DR ? '#wk-dr ' : ''}[data-form=kd-add][data-s="${i}"] input`); n && n.focus(); }, 0);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=brief]'); if (!f) return; e.preventDefault();
    const p = P(), cur = brief(p), v = n => (f[n] ? f[n].value : '').trim();
    const nb = { v: cur ? cur.v + 1 : 1, at: iso(T0), goal: v('goal'), about: v('about'), dir: v('dir'), hyp: v('hyp').split('\n').map(s => s.replace(/^\s*(\d+[.)]|[-·•])\s*/, '').trim()).filter(Boolean), why: v('why'), by: 'me' };
    if (!nb.goal && !nb.about && !nb.dir && !nb.hyp.length) { toast('한 칸이라도 적어 주세요'); return; }
    if (cur && BF.every(([k]) => JSON.stringify(cur[k] || (k === 'hyp' ? [] : '')) === JSON.stringify(nb[k]))) { S.ui.bEdit = false; render(); return; }
    p.briefs = (p.briefs || []).concat(nb); if (nb.goal) p.goal = nb.goal; S.ui.bEdit = false; render();
    toast(cur ? `v${nb.v}로 남겼어요 · 이전 판은 방향 기록에 있어요` : '브리프를 남겼어요 · 아래에서 AI 첫 분석을 받아 보세요');
  });
  /* ---------- 작업물: 캡처를 붙여넣어 모으고, AI가 하나씩 파악해 방향 점검 · 리포트에 보태요 ----------
     저장: 작은 썸네일(약 0.005MB) + 미리보기(긴 변 1440px · v187부터, 확대해 볼 때 글자가 읽히게 · 약 0.03–0.08MB). '중요'만 선명본(긴 변 2400px · 약 0.1–0.4MB).
     파일 원본은 남기지 않아요. 이미지는 users/<uid>/workfiles/<id> 에(실시간 동기화와 분리 · 열어 볼 때만 받아요), 이 기기 IndexedDB 에도 캐시.
     목록 정보(제목 · 업무 · 중요 · 메모 · AI 정리)는 프로젝트 데이터(p.files)에 들어가 다른 기기와 함께 맞춰져요 */
  const FS = { mem: new Map(), db: null, err: null, draft: null, view: null, busy: false };
  const idb = () => FS.db || (FS.db = new Promise((ok, no) => { try { const r = indexedDB.open('dbd-work-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }));
  const idbDo = (mode, fn) => idb().then(d => new Promise(ok => { const tx = d.transaction('f', mode), q = fn(tx.objectStore('f')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => ok(null); })).catch(() => null);
  const fcol = () => SYNC.user && window.DBDFire && DBDFire.files ? DBDFire.files(SYNC.user.uid) : null;
  async function fget(k) {
    if (FS.mem.has(k)) return FS.mem.get(k);
    if (k.startsWith('demo')) { if (k.endsWith('-mk')) return null; const v = demoImg(k); FS.mem.set(k, v); return v; }
    let v = await idbDo('readonly', s => s.get(k));
    if (!v && fcol()) { try { v = await fcol().get(k); if (v) idbDo('readwrite', s => s.put(v, k)); } catch (e) { } }
    if (v) FS.mem.set(k, v); return v || null;
  }
  async function fput(k, v) {
    FS.mem.set(k, v); await idbDo('readwrite', s => s.put(v, k));
    const c = fcol(); if (!c) return false;
    try { await c.set(k, v); FS.err = null; return true; } catch (e) { FS.err = e && e.code || 'error'; console.warn('작업물 클라우드 저장 실패', e); return false; }
  }
  async function fdel(k) { FS.mem.delete(k); idbDo('readwrite', s => s.delete(k)); const c = fcol(); if (c) try { await c.del(k); } catch (e) { } }
  // 로그인 전에 올린 것 · 실패한 것은 다음 연결 때 클라우드로
  async function fileSync() {
    if (!fcol()) return; let n = 0;
    for (const p of S.projects) for (const f of p.files || []) if (!f.cloud && !f.demo) {
      const a = await idbDo('readonly', s => s.get(f.id)), b = await idbDo('readonly', s => s.get(f.id + '-img'));
      if (a && b && await fput(f.id, a) && await fput(f.id + '-img', b)) { const c = await idbDo('readonly', s => s.get(f.id + '-mk')); if (c) await fput(f.id + '-mk', c); const tx = await idbDo('readonly', s => s.get(f.id + '-txt')); if (tx) await fput(f.id + '-txt', tx); f.cloud = true; n++; } else break;
    }
    if (n) render();
  }
  // 이미지 줄이기: 긴 변 max px, webp(안 되면 jpeg)
  const loadImg = blob => new Promise((ok, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; });
  function enc(im, max, q) {
    const W = im.naturalWidth, H = im.naturalHeight, s = Math.min(1, max / Math.max(W, H)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W * s)); c.height = Math.max(1, Math.round(H * s));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', q); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q);
    return d;
  }
  const kbOf = d => Math.round(d.length * 0.75 / 1024);
  const mbTxt = kb => kb >= 1024 ? (kb / 1024).toFixed(1) + 'MB' : (kb / 1024).toFixed(2).replace(/0$/, '') + 'MB';
  async function takeImage(blob) {
    if (!blob || !/^image\//.test(blob.type)) return;
    let im; try { im = await loadImg(blob); } catch (e) { toast('이미지를 읽지 못했어요'); return; }
    const p = P(), now = new Date();
    FS.draft = { pid: p.id, w: im.naturalWidth, h: im.naturalHeight, mini: enc(im, 320, .6), prev: enc(im, 1440, .72), full: enc(im, 2400, .82), task: S.sel.task || '',
      title: `캡처 ${md(iso(now))} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, star: false, memo: '' };
    for (let q = .76; kbOf(FS.draft.full) > 700 && q > .4; q -= .08) FS.draft.full = enc(im, 2000, q);   // Firestore 문서 1MB 안
    modal();
  }
  async function saveDraft(withAI) {
    const d = FS.draft, p = S.projects.find(x => x.id === d.pid) || P(); if (!d) return;
    const f = $('.wf-modal [data-wfd=title]'), m = $('.wf-modal [data-wfd=memo]'), t = $('.wf-modal [data-wfd=task]'), st = $('.wf-modal [data-wfd=star]');
    const now = new Date(), id = 'f' + now.getTime().toString(36), big = st && st.checked ? d.full : d.prev;
    const meta = { id, at: iso(now), tm: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, title: (f && f.value.trim()) || d.title, task: t ? t.value : d.task, star: !!(st && st.checked), memo: m ? m.value.trim() : '', w: d.w, h: d.h, kb: kbOf(d.mini) + kbOf(big), cloud: false };
    FS.draft = null; FS.view = null; modal();
    p.files = [meta].concat(p.files || []); wpOpen(meta.id);
    const ok1 = await fput(id, { v: 1, mini: d.mini }), ok2 = await fput(id + '-img', { v: 1, img: big, sharp: meta.star });
    meta.cloud = ok1 && ok2; render();
    toast(meta.cloud ? `작업물을 남겼어요 · ${mbTxt(meta.kb)}` : SYNC.user ? '이 기기에 남겼어요 · 클라우드 저장은 권한을 확인해야 해요' : '이 기기에 남겼어요 · 로그인하면 클라우드로 올라가요');
    if (withAI) fileAI(p, meta, d.full);   // AI에는 올릴 때 선명본으로 (글자가 읽히게) · 저장은 위 크기대로
  }
  async function fileAI(p, f, sharp) {
    const r = sharp ? { img: sharp } : await fget(f.id + '-img'); if (!r || !r.img) { toast('이미지를 아직 받지 못했어요'); return; }
    if (VW.id === f.id) vwSave(true);
    const mk = await withMarks(f, r.img), t = tk(p, f.task);
    runAI('file', { id: f.id }, ctxOf(p) + `\n\n[올린 작업물] ${f.title} · ${mdw(f.at)} ${f.tm}${t ? ` · 업무: ${t.title}` : ''}${f.memo ? ` · 메모: ${f.memo}` : ''}\n\n첨부한 이미지는 이 프로젝트의 중간 작업물이에요. 무엇인지 파악하고, 브리프의 목표 · 방향성 · 가설과 맞는지, 보완할 점을 짚어 주세요.${mk.note}`,
      x => { f.ai = { at: x.at, model: x.model, usd: x.usd, ...x.r }; }, mk.img);
  }
  // 예시 데이터용 그림 (SVG)
  function demoImg(k) {
    const id = k.replace(/-img$/, ''), big = k.endsWith('-img');
    const svg = id === 'demo1'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="#f4f1ec"/><rect x="0" y="0" width="640" height="36" fill="#fff"/><rect x="24" y="13" width="70" height="10" rx="2" fill="#222"/><rect x="40" y="80" width="250" height="22" rx="3" fill="#1d1d1f"/><rect x="40" y="112" width="200" height="22" rx="3" fill="#1d1d1f"/><rect x="40" y="152" width="220" height="9" rx="2" fill="#8a8680"/><rect x="40" y="168" width="180" height="9" rx="2" fill="#8a8680"/><rect x="40" y="206" width="120" height="34" rx="4" fill="#4f46e5"/><rect x="340" y="60" width="260" height="290" rx="6" fill="#d9cfc2"/><rect x="390" y="150" width="160" height="110" rx="10" fill="#8f7a64"/><rect x="420" y="128" width="100" height="40" rx="8" fill="#b19c84"/><rect x="40" y="290" width="80" height="50" rx="4" fill="#e6e0d7"/><rect x="132" y="290" width="80" height="50" rx="4" fill="#e6e0d7"/><rect x="224" y="290" width="80" height="50" rx="4" fill="#e6e0d7"/></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#efe9e1"/><rect x="150" y="180" width="340" height="240" rx="26" fill="#8f7a64"/><rect x="220" y="140" width="200" height="80" rx="16" fill="#b19c84"/><path d="M250 300h140" stroke="#efe9e1" stroke-width="10" stroke-linecap="round"/><rect x="60" y="480" width="360" height="34" rx="4" fill="#1d1d1f"/><rect x="60" y="526" width="240" height="18" rx="3" fill="#6b655e"/><rect x="460" y="486" width="120" height="40" rx="20" fill="#fff"/><rect x="60" y="60" width="150" height="26" rx="13" fill="#fff"/></svg>`;
    const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return big ? { v: 1, img: u } : { v: 1, mini: u };
  }
  function hydrate() {
    document.querySelectorAll('img[data-fid]:not([src])').forEach(im => {
      const k = im.dataset.fid; fget(k).then(v => { if (v) im.src = v.mini || v.img; else im.closest('.wf-th, .wf-big, .wp-im') && im.closest('.wf-th, .wf-big, .wp-im').classList.add('miss'); });
    });
  }
  const fileOf = (p, id) => (p.files || []).find(f => f.id === id);
  // 작업물 탭: 날짜별 카드 · 전체/중요 · 업무로 좁히기
  function filesView(p) {
    const all = p.files || [], fv = S.sel.fv || 'all', list = all.filter(f => fv === 'star' ? f.star : fv === 'task' ? f.task && f.task === S.sel.task : true);
    const kb = all.reduce((a, f) => a + (f.kb || 0), 0), byDay = {}; list.forEach(f => (byDay[f.at] = byDay[f.at] || []).push(f));
    const card = f => { const t = tk(p, f.task); return `<button type="button" class="wf-c" data-act="wf-open" data-id="${f.id}">
        <span class="wf-th"><img data-fid="${f.id}" alt="">${f.star ? `<em class="wf-star" title="중요 · 선명본 보관">${I.star}</em>` : ''}</span>
        <span class="wf-m"><b>${esc(f.title)}</b><small>${f.tm}${f.pack ? ` · zip · 이미지 ${f.pack.imgs}` : f.up ? ' · Task Upload' : ''}${t ? ` · ${esc(t.title)}` : ''}${f.mk ? ' · 펜 표시' : ''}</small>
        <span class="wf-l${f.ai ? '' : ' none'}">${f.ai ? `${I.spark}${esc(f.ai.line)}` : f.memo ? esc(f.memo) : 'AI 파악 전'}</span></span></button>`; };
    setTimeout(hydrate, 0);
    return `<div class="wf-drop" data-drop="1">
        <div class="wf-drop-t">${I.img}<div><b>⌘V로 캡처를 붙여넣거나, 여기로 끌어다 놓아요</b><small>자동으로 줄여서 남겨요 · 보통 한 장 0.05MB 안팎, 중요로 고르면 선명본 0.1–0.4MB</small></div></div>
        <label class="btn btn--line btn--sm wf-pick">파일 고르기<input type="file" accept="image/*" data-wf-file hidden></label></div>
      <div class="wf-bar"><div class="seg fl-seg" role="group" aria-label="보기">${[['all', `전체 ${all.length}`], ['star', `중요 ${all.filter(f => f.star).length}`], ['task', '고른 업무']].map(([v, n]) => `<button type="button" data-act="wf-fv" data-v="${v}" aria-pressed="${fv === v}">${n}</button>`).join('')}</div>
        <span class="wf-use">${FS.err === 'permission-denied' ? '<b class="bad">클라우드 저장 권한이 없어 이 기기에만 있어요</b> · ' : !SYNC.user ? '로그인 전이라 이 기기에만 있어요 · ' : ''}이 프로젝트 ${all.length}개 · 약 ${mbTxt(kb)}</span></div>
      ${list.length ? Object.keys(byDay).sort().reverse().map(d => `<div class="wf-day"><h4>${mdw(d)}<small>${byDay[d].length}</small></h4><div class="wf-g">${byDay[d].map(card).join('')}</div></div>`).join('')
        : `<p class="wf-empty">${fv === 'task' ? '고른 업무에 붙은 작업물이 없어요. 업무를 고른 채로 붙여넣으면 그 업무에 붙어요.' : fv === 'star' ? '중요로 표시한 작업물이 없어요.' : '아직 작업물이 없어요. 랜딩 시안 · 광고 소재 · 성과 화면을 캡처해 붙여넣어 보세요.'}</p>`}`;
  }
  /* ---------- 작업물 페이지 (v207): 프로젝트 헤더 아래를 통째로 넓은 갤러리로 ----------
     헤더의 '작업물' · 탭의 '작업물' · Task Upload 의 '작업물에 저장됨 · 보기'로 열어요. 날짜별로 이미지를 크게 훑고,
     누르면 지금의 보기 창(확대 · 펜 표시 · AI 파악 · 업무 연결). Task Upload 로 올린 것은 '대화로'로 돌아가요 */
  function wpOpen(id, fv) {
    S.sel.pg = 'files'; S.sel.col = null; S.sel.fv = fv || 'all'; S.ui.wpHl = id || null; render();
    const c = id && $(`.wp-c[data-id="${id}"]`);
    if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); else $('#main').scrollTo({ top: 0, behavior: 'smooth' });
    if (id) setTimeout(() => { S.ui.wpHl = null; const x = $(`.wp-c[data-id="${id}"]`); x && x.classList.remove('is-hl'); }, 2000);
  }
  // 작업물을 올린 Task Upload 대화로: 페이지를 닫고 대화를 펼쳐 그 차례를 보여 줘요
  function upGo(p, tid) {
    const U = p.up || { turns: [] }, last = U.turns[U.turns.length - 1];
    const t = U.turns.find(x => x.id === tid); if (t && t.mat && matOf(p, t.mat)) { ubOpen(t.mat, tid); return; }
    S.sel.pg = 'files'; S.ui.upOpen = true; S.ui.upT = last && last.id === tid ? null : tid; render();
    const el = $('#up'); el && el.scrollIntoView({ block: 'center', behavior: 'smooth' });   // v210: Task Upload 는 작업물 페이지 위에
  }
  function wpView(p) {
    const all = p.files || [], fv = ['all', 'star', 'up', 'task'].includes(S.sel.fv) ? S.sel.fv : 'all', U = upOf(p);
    // v219: 묶음에 든 작업물은 묶음 카드 하나로 (대표 작업물 자리에) · 대표 이미지가 없는 묶음(PDF · 글뿐)도 카드로
    const bf = f => { const m = f.mat && matOf(p, f.mat); return m ? bOf(p, m) : null; };
    const ents = all.filter(f => { const B = bf(f); return !B || B.fid === f.id || !all.some(x => x.id === B.fid); }).filter((f, i, a) => { const B = bf(f); return !B || a.findIndex(x => bf(x) === B) === i; }).map(f => ({ f, B: bf(f), at: f.at }))
      .concat((U.bundles || []).filter(B => !all.some(f => bf(f) === B)).map(B => ({ f: null, B, at: B.at })));
    const list = ents.filter(({ f, B }) => fv === 'star' ? f && f.star : fv === 'up' ? B || (f && f.up) : fv === 'task' ? f && f.task && tk(p, f.task) : true);
    const kb = all.reduce((a, f) => a + (f.kb || 0), 0), byDay = {}; list.forEach(e => (byDay[e.at] = byDay[e.at] || []).push(e));
    const bcard = (B, f) => { const ms = B.mats.map(id => matOf(p, id)).filter(Boolean), go = B.cur && matOf(p, B.cur) ? B.cur : (ms[0] || {}).id, nT = U.turns.filter(x => inB(x, B)).length, t = f && f.task && tk(p, f.task);
      const cnt = Object.entries(ms.reduce((o, m) => (o[MKS[m.k]] = (o[MKS[m.k]] || 0) + 1, o), {})).map(([k, n]) => `${k} ${n}`).join(' · '), line = (f && f.ai && f.ai.line) || ((B.know || [])[0] || {}).text || '';
      return `<article class="wp-c is-b${S.ui.wpHl === (f || {}).id ? ' is-hl' : ''}" data-id="${B.id}">
        <button type="button" class="wp-im${!B.th && f && f.w && f.h && f.w / f.h > 2 ? ' is-wide' : ''}${B.th || f ? '' : ' is-ph'}" data-act="ub-open" data-id="${go}" aria-label="${esc(B.title)} 작업판 열기">${B.th ? `<img data-fid="${B.id}-th" alt="">` : f ? `<img data-fid="${f.id}-img" alt="">` : `<span class="wp-ph">${ms.slice(0, 4).map(m => fic(m.k)).join('')}</span>`}
          <span class="wp-tags"><em>${BI.files}자료 ${ms.length}</em>${f && f.star ? `<em title="중요">${I.star}</em>` : ''}</span></button>
        <div class="wp-m"><button type="button" class="wp-t" data-act="ub-open" data-id="${go}">${esc(B.title)}</button>
          <p class="wp-meta num">${B.tm || (f && f.tm) || ''}${cnt ? ' · ' + cnt : ''}</p>
          <p class="wp-ai${line ? '' : ' none'}">${line ? `${I.spark}<span>${esc(line)}</span>` : '<span>AI가 읽기 전</span>'}</p>
          <div class="wp-ln">${t ? `<button type="button" data-act="task" data-id="${t.id}" title="업무 보기">${I.dep}<span>${esc(t.title)}</span></button>` : ''}<button type="button" data-act="ub-open" data-id="${go}">${I.spark}<span>작업판${nT ? ` · 대화 ${nT}` : ''}</span></button>${f ? `<button type="button" data-act="wf-open" data-id="${f.id}"><span>크게 보기</span></button>` : ''}</div></div></article>`; };
    const card = f => { const t = f.task && tk(p, f.task), mt = f.mat && matOf(p, f.mat), conv = mt || (f.up && U.turns.some(x => x.id === f.up)), nT = mt ? U.turns.filter(x => x.mat === mt.id).length : 0;
      return `<article class="wp-c${S.ui.wpHl === f.id ? ' is-hl' : ''}" data-id="${f.id}">
        <button type="button" class="wp-im${f.w && f.h && f.w / f.h > 2 ? ' is-wide' : ''}" ${f.mat && matOf(p, f.mat) ? `data-act="ub-open" data-id="${f.mat}" aria-label="${esc(f.title)} 작업판 열기"` : `data-act="wf-open" data-id="${f.id}" aria-label="${esc(f.title)} 크게 보기"`}><img data-fid="${f.id}-img" alt="">
          <span class="wp-tags">${f.pack ? `<em>${fic('zip', 'is-xs')}zip</em>` : ''}${f.mat || f.up ? `<em>${I.spark}Task Upload</em>` : ''}${f.star ? `<em title="중요">${I.star}</em>` : ''}${f.mk ? `<em title="펜 표시">${I.pen}</em>` : ''}</span></button>
        <div class="wp-m"><button type="button" class="wp-t" ${f.mat && matOf(p, f.mat) ? `data-act="ub-open" data-id="${f.mat}"` : `data-act="wf-open" data-id="${f.id}"`}>${esc(f.title)}</button>
          <p class="wp-meta num">${f.tm}${f.pack ? ` · 이미지 ${f.pack.imgs} · 글 ${nf(f.pack.chars)}자` : f.w ? ` · ${f.w}×${f.h}` : ''}</p>
          <p class="wp-ai${f.ai ? '' : ' none'}">${f.ai ? `${I.spark}<span>${esc(f.ai.line)}</span>` : `<span>${f.memo ? esc(f.memo) : 'AI 파악 전'}</span>`}</p>
          ${t || conv ? `<div class="wp-ln">${t ? `<button type="button" data-act="task" data-id="${t.id}" title="업무 보기">${I.dep}<span>${esc(t.title)}</span></button>` : ''}${mt ? `<button type="button" data-act="ub-open" data-id="${mt.id}">${I.spark}<span>작업판${nT ? ` · 대화 ${nT}` : ''}</span></button><button type="button" data-act="wf-open" data-id="${f.id}"><span>크게 보기</span></button>` : conv ? `<button type="button" data-act="wp-up" data-id="${f.id}">${I.spark}<span>대화로</span></button>` : ''}</div>` : ''}</div></article>`; };
    setTimeout(hydrate, 0); setTimeout(() => thQueue(p), 300);
    const F = [['all', '전체', ents.length], ['star', '중요', ents.filter(e => e.f && e.f.star).length], ['up', 'Task Upload', ents.filter(e => e.B || (e.f && e.f.up)).length], ['task', '업무', ents.filter(e => e.f && e.f.task && tk(p, e.f.task)).length]];
    return `<section class="wp">
      <div class="wp-h"><button type="button" class="wp-back" data-act="wp-back">${I.lt}<span>프로젝트</span></button><h2>작업물</h2>
        <span class="wp-use">${ents.length}개 · 약 ${mbTxt(kb)}${FS.err === 'permission-denied' ? ' · <b class="bad">클라우드 저장 권한이 없어 이 기기에만 있어요</b>' : !SYNC.user ? ' · 로그인 전이라 이 기기에만 있어요' : ''}</span>
        <div class="wp-r"><div class="seg fl-seg" role="group" aria-label="거르기">${F.map(([v, n, c]) => `<button type="button" data-act="wp-fv" data-v="${v}" aria-pressed="${fv === v}">${n}<small class="num">${c}</small></button>`).join('')}</div></div></div>
      ${upBar(p)}
      ${list.length ? Object.keys(byDay).sort().reverse().map(d => `<div class="wp-day"><h4>${mdw(d)}<small class="num">${byDay[d].length}</small></h4><div class="wp-g">${byDay[d].map(e => e.B ? bcard(e.B, e.f) : card(e.f)).join('')}</div></div>`).join('')
        : `<p class="wp-empty">${fv === 'all' ? '아직 작업물이 없어요. 랜딩 시안 · 광고 소재 · 성과 화면을 캡처해 붙여넣거나, Task Upload로 결과물을 올려 보세요.' : '여기에 해당하는 작업물이 없어요.'}</p>`}
    </section>`;
  }
  // 업무 상세 안: 그 업무의 작업물 썸네일
  function taskFiles(p, t) {
    const fs = (p.files || []).filter(f => f.task === t.id); setTimeout(hydrate, 0);
    return `<div class="dt-sec"><h3>${I.img}작업물 <small>${fs.length}</small></h3>
      ${fs.length ? `<div class="dt-wf">${fs.slice(0, 6).map(f => `<button type="button" class="wf-th" data-act="wf-open" data-id="${f.id}" title="${esc(f.title)}"><img data-fid="${f.id}" alt=""></button>`).join('')}${fs.length > 6 ? `<button type="button" class="dt-wf-more" data-act="wf-task">+${fs.length - 6}</button>` : ''}</div>` : ''}
      <p class="dt-wf-hint">이 업무를 고른 채로 ⌘V 하면 여기에 붙어요</p></div>`;
  }
  // 올리기 창 · 크게 보기 창
  function modal() {
    let m = $('#wf-modal'); const d = FS.draft, p = P(), f = FS.view && fileOf(p, FS.view);
    if (VW.id && (d || !f || f.id !== VW.id)) vwClose();
    if (!d && !f) { if (m) m.remove(); document.body.classList.remove('wf-open'); return; }
    if (!m) { m = document.createElement('div'); m.id = 'wf-modal'; m.className = 'wf-modal'; document.body.append(m); }
    document.body.classList.add('wf-open');
    const opts = (sel, attr) => `<select class="dt-sel" ${attr}><option value="">업무 없이</option>${p.tasks.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select>`;
    if (d) {
      m.innerHTML = `<div class="wf-box wf-new" role="dialog" aria-label="작업물 올리기"><div class="wf-img"><img src="${d.prev}" alt=""></div>
        <div class="wf-side"><div class="wf-h"><b>작업물 올리기</b><button class="ib" type="button" data-act="wf-close" aria-label="닫기">${I.x}</button></div>
          <label class="wf-f"><span>제목</span><input class="inp" data-wfd="title" value="${esc(d.title)}" maxlength="60"></label>
          <label class="wf-f"><span>업무</span>${opts(d.task, 'data-wfd="task"')}</label>
          <label class="wf-f"><span>메모</span><textarea class="inp" data-wfd="memo" rows="2" placeholder="무엇을 보고 싶은지 · 예: 첫 화면 메시지가 광고와 맞는지"></textarea></label>
          <label class="wf-star-t"><input type="checkbox" data-wfd="star"><span><b>중요 · 선명하게 보관</b><small>보통은 미리보기 ${mbTxt(kbOf(d.mini) + kbOf(d.prev))}, 중요는 선명본 ${mbTxt(kbOf(d.mini) + kbOf(d.full))}</small></span></label>
          <div class="wf-acts"><button class="btn btn--line btn--sm" type="button" data-act="wf-save">올리기</button><button class="btn btn--primary btn--sm" type="button" data-act="wf-save-ai">${I.spark}올리고 AI로 파악</button></div>
          <p class="wf-note">${d.w}×${d.h} 캡처를 줄여서 남겨요. 원본은 저장하지 않아요.</p></div></div>`;
    } else {
      const A = f.ai, k = 'file' + f.id, box = m.querySelector(`.wf-box[data-view="${f.id}"]`);
      const side = `<div class="wf-h"><input class="wf-title" data-wf="title" value="${esc(f.title)}" maxlength="60" aria-label="제목"><button class="ib" type="button" data-act="wf-close" aria-label="닫기">${I.x}</button></div>
          <p class="wf-meta">${mdw(f.at)} ${f.tm} · ${f.star ? '선명본' : '미리보기'} ${mbTxt(f.kb || 0)}${f.cloud || f.demo ? '' : ' · 이 기기에만'}${f.mk ? ` · 펜 표시 ${f.mk}` : ''}${f.pack ? ` · zip의 대표 이미지 · 파일 ${f.pack.files}개 · 글 ${f.pack.chars.toLocaleString('ko-KR')}자 · 원본은 남기지 않아요` : ''}</p>
          <div class="wf-row"><label class="wf-f"><span>업무</span>${opts(f.task, 'data-wf="task"')}</label>
            <button type="button" class="wf-st" data-act="wf-star" aria-pressed="${!!f.star}">${I.star}${f.star ? '중요' : '중요 표시'}</button></div>
          <label class="wf-f"><span>메모</span><textarea class="inp" data-wf="memo" rows="2" placeholder="메모">${esc(f.memo || '')}</textarea></label>
          ${A ? `<div class="ai wf-ai"><div class="ai-h">${I.spark}<b>AI 파악</b>${f.demo ? '<span class="ai-tag">예시</span>' : ''}<button class="ai-re${busy(k) ? ' is-busy' : ''}" type="button" data-act="wf-ai">다시 파악${wonTag('file', p)}</button></div>
              <p class="ai-guess">${esc(A.what)}</p>${A.fit ? `<div class="ai-mw"><b>브리프와</b><p>${esc(A.fit)}</p></div>` : ''}
              ${A.gap.length ? `<div class="ai-mw"><b>보완할 점</b><ul>${A.gap.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}${S.ui.aiNeed === 'file' ? aiNeed() : ''}${aiFoot(A)}</div>`
            : `<div class="ai ai-empty wf-ai"><div class="ai-h">${I.spark}<b>AI 파악</b></div><p>무엇인지, 브리프의 목표 · 가설과 맞는지, 보완할 점을 짧게 정리해요. 한 번에 수십 원 정도예요.</p>
              <button class="btn btn--secondary btn--sm${busy(k) ? ' is-busy' : ''}" type="button" data-act="wf-ai">${I.spark}AI로 파악${wonTag('file', p)}</button>${S.ui.aiNeed === 'file' ? aiNeed() : ''}</div>`}
          ${f.mat && matOf(p, f.mat) ? `<button type="button" class="wf-up" data-act="wf-up">${I.spark}작업판에서 이어서 짚기${I.chR}</button>`
            : f.pack ? `<div class="wf-ub"><label class="wf-up">${fic('zip', 'is-xs')}같은 zip 다시 올려 작업판 열기${I.chR}<input type="file" accept=".zip,application/zip" data-wf-rezip hidden></label>
                <p>페이지 사본을 남기지 않던 때 올린 항목이라 대표 이미지만 있어요. 같은 zip을 올리면 이 항목에 붙어 작업판에 페이지가 뜨고, 지금까지의 AI 파악도 이해 노트로 이어져요.</p>
                ${f.up && (p.up || { turns: [] }).turns.some(t => t.id === f.up) ? `<button type="button" class="wf-up is-sub" data-act="wf-up">예전 Task Upload 대화 보기${I.chR}</button>` : ''}</div>`
            : f.demo ? '' : `<button type="button" class="wf-up" data-act="wf-board">${I.spark}작업판에서 짚기${I.chR}</button>`}
          <div class="wf-foot">${S.ui.wfDel === f.id ? `<span>지울까요? 되돌릴 수 없어요</span><button class="btn btn--line btn--sm" type="button" data-act="wf-del-no">취소</button><button class="btn btn--sm sd-del-go" type="button" data-act="wf-del-go">지우기</button>`
            : `<button type="button" class="dt-del" data-act="wf-del">작업물 지우기</button>`}</div>`;
      if (box) { box.querySelector('.wf-side').innerHTML = side; return; }   // 보기 창은 그대로 두고 오른쪽만 (확대 · 펜 상태 유지)
      m.innerHTML = `<div class="wf-box${VW.wide ? ' is-wide' : ''}" role="dialog" aria-label="작업물 보기" data-view="${f.id}">${vwHTML(f)}<div class="wf-side">${side}</div></div>`;
      vwOpen(f); setTimeout(hydrate, 0);
    }
  }
  function fileAct(a, b, p) {
    if (a === 'wf-open') { FS.view = b.dataset.id; S.ui.wfDel = null; modal(); }
    else if (a === 'wf-close') { FS.draft = null; FS.view = null; modal(); }
    else if (a === 'wf-save' || a === 'wf-save-ai') saveDraft(a === 'wf-save-ai');
    else if (a === 'wf-board') { const f = fileOf(p, FS.view); if (f) imgBoard(p, f); }
    else if (a === 'wf-up') { const f = fileOf(p, FS.view); FS.view = null; modal(); if (f.mat && matOf(p, f.mat)) ubOpen(f.mat); else upGo(p, f.up); }
    else if (a === 'wp-back') { S.sel.pg = null; render(); $('#main').scrollTo({ top: 0 }); }
    else if (a === 'wp-fv') { S.sel.fv = b.dataset.v; render(); }
    else if (a === 'wp-up') { const f = fileOf(p, b.dataset.id); upGo(p, f.up); }
    else if (a === 'wf-fv') { S.sel.fv = b.dataset.v; render(); }
    else if (a === 'wf-task') wpOpen(null, 'task');
    else if (a === 'wf-star') {
      const f = fileOf(p, FS.view); f.star = !f.star; render(); modal();
      if (!f.star && !f.demo) fget(f.id + '-img').then(async r => { if (r && r.sharp && r.img) { const im = new Image(); im.src = r.img; await im.decode().catch(() => { }); const s = enc(im, 1440, .72); await fput(f.id + '-img', { v: 1, img: s, sharp: false }); const m = await fget(f.id); f.kb = (m && m.mini ? kbOf(m.mini) : 8) + kbOf(s); render(); modal(); } });
      toast(f.star ? '중요로 표시했어요 · 선명본은 올릴 때 중요로 골라야 남아요' : '중요를 풀었어요 · 선명본이 있으면 미리보기로 줄여 용량을 아껴요');
    }
    else if (a === 'wf-ai') { const f = fileOf(p, FS.view); if (f.demo) { toast('예시 작업물이에요 · 내 캡처를 붙여넣어 보세요'); return true; } fileAI(p, f); }
    else if (vwAct(a, b)) { }
    else if (a === 'wf-del') { S.ui.wfDel = FS.view; modal(); }
    else if (a === 'wf-del-no') { S.ui.wfDel = null; modal(); }
    else if (a === 'wf-del-go') { const f = fileOf(p, FS.view); p.files = p.files.filter(x => x !== f); if (!f.demo) { fdel(f.id); fdel(f.id + '-img'); fdel(f.id + '-mk'); } FS.mem.delete(f.id + '-mk'); VW.dirty = false; FS.view = null; S.ui.wfDel = null; modal(); render(); toast('작업물을 지웠어요'); }
    else return false;
    return true;
  }
  document.addEventListener('change', e => {
    if (e.target.matches('[data-wf-rezip]')) { const f = e.target.files[0]; e.target.value = ''; rezip(f); return; }
    const w = e.target.dataset.wf; if (e.target.matches('[data-wf-file]')) { const f = e.target.files[0]; e.target.value = ''; takeImage(f); return; }
    if (!w || !FS.view) return; const f = fileOf(P(), FS.view); if (!f) return;
    if (w === 'title') f.title = e.target.value.trim() || f.title; else if (w === 'task') f.task = e.target.value; else if (w === 'memo') f.memo = e.target.value.trim();
    render();
  });
  document.addEventListener('paste', e => {
    if (e.target.closest && e.target.closest('#up')) return;   // Task Upload 입력창에 붙인 것은 그쪽에서 받아요
    const it = [...(e.clipboardData && e.clipboardData.items || [])].find(x => x.kind === 'file' && /^image\//.test(x.type)); if (!it) return;
    e.preventDefault(); if (FS.draft) return;
    if (S.ui.board) { ubEdit(it.getAsFile()); return; }   // 작업판: 붙인 캡처에 바로 펜으로 표시
    if (S.sel.pg === 'files' && !S.ui.board) { upTake([it.getAsFile()]); const i = $('.up-in'); i && i.focus({ preventScroll: true }); return; }   // v210: 작업물 페이지에선 Task Upload 로
    takeImage(it.getAsFile());
  });
  document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('on'); } });
  document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z) z.classList.remove('on'); });
  document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('on'); const f = [...e.dataTransfer.files].find(x => /^image\//.test(x.type)); if (f) takeImage(f); else toast('지금은 이미지(캡처)만 올릴 수 있어요'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && (FS.draft || FS.view)) { FS.draft = null; FS.view = null; modal(); } else if (e.key === 'Escape' && AIM) { AIM = false; aiModal(); } else if (e.key === 'Escape' && DR) dirOpen(false); });
  document.addEventListener('mousedown', e => { if (e.target.id === 'wf-modal') { FS.draft = null; FS.view = null; modal(); } });
  /* ---------- 작업물 크게 보기: 확대 · 이동 · 펜 표시 (v187) ----------
     확대: 휠 · 트랙패드 핀치 · 두 손가락 · 두 번 눌러 2.5배 / 이동: 끌기(펜일 땐 스페이스를 누른 채, 아이패드는 손가락)
     펜 표시는 그림을 다시 굽지 않고 선 좌표만 따로 남겨요: workfiles/<id>-mk { v:1, s:[{ c, w, p:'x,y x,y …' }] } · 보통 몇 KB
     좌표는 그림 너비를 10000으로 둔 정수라 미리보기 · 선명본 어느 쪽에도 그대로 맞아요. 목록 정보(p.files)에는 선 개수(mk)만 */
  const PEN = { r: ['#E5484D', '빨강'], b: ['#2F6FEB', '파랑'], k: ['#111113', '검정'], y: ['#FFD43B', '형광펜'] };
  const U = 10000, VT = 20, VB = 68;   // 좌표 단위 · 위/아래 여백(아래는 도구 막대 자리)
  const VW = { id: null, el: null, z: 1, x: 0, y: 0, fit: 1, atFit: true, W: 0, H: 0, tool: 'hand', c: 'r', s: [], un: [], re: [], pens: false, space: false, dirty: false, t: 0, wide: false, tap: null };
  const VI = {
    hand: '<svg class="i" viewBox="0 0 16 16"><path d="M8 1.8v12.4M1.8 8h12.4M6.2 3.6 8 1.8l1.8 1.8M6.2 12.4 8 14.2l1.8-1.8M3.6 6.2 1.8 8l1.8 1.8M12.4 6.2 14.2 8l-1.8 1.8"/></svg>',
    pen: '<svg class="i" viewBox="0 0 16 16"><path d="M10.6 2.4 13.6 5.4 5.4 13.6H2.4v-3Z"/><path d="m8.8 4.2 3 3"/></svg>',
    erase: '<svg class="i" viewBox="0 0 16 16"><path d="M7 13.6h6.6"/><path d="m9.4 2.6 4 4-6.9 7H4.4L2.4 11.6Z"/><path d="m5.9 6.1 4 4"/></svg>',
    undo: '<svg class="i" viewBox="0 0 16 16"><path d="M5.4 2.8 2.4 5.8l3 3"/><path d="M2.4 5.8h7.1a3.9 3.9 0 0 1 0 7.8H6.6"/></svg>',
    clear: '<svg class="i" viewBox="0 0 16 16"><path d="M2.4 4.4h11.2M6.2 4.4V2.4h3.6v2M3.9 4.4l.7 9.2h6.8l.7-9.2"/></svg>',
    out: '<svg class="i" viewBox="0 0 16 16"><path d="M3.4 8h9.2"/></svg>',
    in: '<svg class="i" viewBox="0 0 16 16"><path d="M8 3.4v9.2M3.4 8h9.2"/></svg>',
    wide: '<svg class="i" viewBox="0 0 16 16"><path d="M9.6 2.4h4v4M6.4 13.6h-4v-4M13.6 2.4 9.2 6.8M2.4 13.6l4.4-4.4"/></svg>',
    narrow: '<svg class="i" viewBox="0 0 16 16"><path d="M13.6 6.4h-4v-4M2.4 9.6h4v4M9.6 6.4l4-4M6.4 9.6l-4 4"/></svg>'
  };
  const mkParse = p => String(p || '').split(' ').flatMap(xy => xy.split(',').map(Number)).filter(n => !isNaN(n));
  const mkSer = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(Math.round(a[i]) + ',' + Math.round(a[i + 1])); return o.join(' '); };
  function pathD(a) {   // 점 사이를 부드럽게 (중간점 이차 곡선)
    const r = n => Math.round(n);
    if (a.length < 4) return `M${r(a[0])} ${r(a[1])}l0 0`;
    let d = `M${r(a[0])} ${r(a[1])}`;
    for (let i = 2; i < a.length - 2; i += 2) d += `Q${r(a[i])} ${r(a[i + 1])} ${r((a[i] + a[i + 2]) / 2)} ${r((a[i + 1] + a[i + 3]) / 2)}`;
    return d + `L${r(a[a.length - 2])} ${r(a[a.length - 1])}`;
  }
  function rdp(a, eps) {   // 선을 줄여 저장 용량을 아껴요 (모양은 그대로)
    const n = a.length / 2; if (n <= 2) return a;
    const keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
    while (st.length) {
      const [i, j] = st.pop(), ax = a[2 * i], ay = a[2 * i + 1], dx = a[2 * j] - ax, dy = a[2 * j + 1] - ay, L = Math.hypot(dx, dy); let mx = 0, k = -1;
      for (let m = i + 1; m < j; m++) { const px = a[2 * m] - ax, py = a[2 * m + 1] - ay, d = L < 1 ? Math.hypot(px, py) : Math.abs(dy * px - dx * py) / L; if (d > mx) { mx = d; k = m; } }
      if (k > 0 && mx > eps) { keep[k] = 1; st.push([i, k], [k, j]); }
    }
    const o = []; for (let m = 0; m < n; m++) if (keep[m]) o.push(a[2 * m], a[2 * m + 1]); return o;
  }
  const inkAttr = s => `d="${pathD(s.a)}" stroke="${PEN[s.c][0]}" stroke-width="${s.w}"${s.c === 'y' ? ' class="hl"' : ''}`;
  function vwHTML(f) {
    const tb = (act, ic, tip, x = '') => `<button type="button" class="wf-tb" data-act="${act}" ${x} title="${tip}" aria-label="${tip.replace(/ \(.*\)$/, '')}">${ic}</button>`;
    return `<div class="wf-img wf-big wf-vw" data-tool="hand"><div class="wf-stage"><div class="wf-pane"><img data-fid="${f.id}-img" alt="" draggable="false"><svg class="wf-ink" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"></svg></div></div>
      <div class="wf-tools" role="toolbar" aria-label="보기 도구">
        ${tb('vw-tool', VI.hand, '이동 (H)', 'data-t="hand"')}${tb('vw-tool', VI.pen, '펜 (P)', 'data-t="pen"')}${tb('vw-tool', VI.erase, '지우개 (E) · 선을 문질러 지워요', 'data-t="erase"')}
        <span class="wf-pens">${Object.keys(PEN).map(c => `<button type="button" class="wf-sw${c === 'y' ? ' hl' : ''}" data-act="vw-c" data-c="${c}" style="--c:${PEN[c][0]}" title="${PEN[c][1]}" aria-label="${PEN[c][1]}"></button>`).join('')}</span>
        <i class="wf-sep"></i>${tb('vw-undo', VI.undo, '되돌리기 (⌘Z)')}${tb('vw-clear', VI.clear, '펜 표시 모두 지우기')}
        <i class="wf-sep"></i>${tb('vw-out', VI.out, '축소 (−)')}<button type="button" class="wf-zt num" data-act="vw-fit" title="화면에 맞추기 (0)">100%</button>${tb('vw-in', VI.in, '확대 (+)')}
        <i class="wf-sep"></i>${tb('vw-wide', VI.wide, '크게 보기 (F)')}
      </div></div>`;
  }
  const vwRect = () => VW.el.querySelector('.wf-stage').getBoundingClientRect();
  function vwBar() {
    const el = VW.el; if (!el) return;
    el.dataset.tool = VW.space ? 'hand' : VW.tool;
    el.querySelectorAll('[data-act=vw-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === VW.tool));
    el.querySelectorAll('[data-act=vw-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === VW.c));
    el.querySelector('.wf-pens').hidden = VW.tool !== 'pen';
    el.querySelector('[data-act=vw-undo]').disabled = !VW.un.length;
    el.querySelector('[data-act=vw-clear]').disabled = !VW.s.length;
    el.querySelector('.wf-zt').textContent = Math.round(VW.z / VW.fit * 100) + '%';
    const w = el.querySelector('[data-act=vw-wide]'); w.innerHTML = VW.wide ? VI.narrow : VI.wide; w.title = VW.wide ? '작게 보기 (F)' : '크게 보기 (F)';
  }
  function vwApply(anim) {
    const pn = VW.el && VW.el.querySelector('.wf-pane'); if (!pn) return;
    pn.classList.toggle('anim', !!anim); pn.style.transform = `translate(${VW.x}px,${VW.y}px) scale(${VW.z})`; vwBar();
  }
  function vwClamp() {
    const r = vwRect(), w = VW.W * VW.z, h = VW.H * VW.z, m = 48, ah = r.height - VT - VB;
    VW.x = w <= r.width - 2 * m ? (r.width - w) / 2 : Math.min(m, Math.max(r.width - w - m, VW.x));
    VW.y = h <= ah ? VT + (ah - h) / 2 : Math.min(VT + m, Math.max(r.height - VB - h - m, VW.y));
  }
  function vwFit(anim) {
    if (!VW.W) return; const r = vwRect();
    VW.fit = Math.max(.05, Math.min((r.width - 56) / VW.W, (r.height - VT - VB) / VW.H)); VW.z = VW.fit; VW.atFit = true; vwClamp(); vwApply(anim);
  }
  function vwZoom(nz, cx, cy, anim) {
    if (!VW.W) return; const r = vwRect(); if (cx == null) { cx = r.width / 2; cy = (r.height - VB + VT) / 2; }
    nz = Math.min(Math.max(VW.fit * 8, 3), Math.max(VW.fit * .5, nz));
    VW.x = cx - (cx - VW.x) * nz / VW.z; VW.y = cy - (cy - VW.y) * nz / VW.z; VW.z = nz; VW.atFit = Math.abs(nz - VW.fit) < 1e-3; vwClamp(); vwApply(anim);
  }
  function vwInk() { const g = VW.el && VW.el.querySelector('.wf-ink'); if (g) g.innerHTML = VW.s.map(s => `<path ${inkAttr(s)}/>`).join(''); vwBar(); }
  const vwSnap = () => { VW.un.push(VW.s.slice()); if (VW.un.length > 100) VW.un.shift(); VW.re = []; };
  const vwChanged = () => { VW.dirty = true; vwInk(); vwSave(); };
  function vwUndo() { if (!VW.un.length) return; VW.re.push(VW.s); VW.s = VW.un.pop(); vwChanged(); }
  function vwRedo() { if (!VW.re.length) return; VW.un.push(VW.s); VW.s = VW.re.pop(); vwChanged(); }
  function vwSave(now) {
    clearTimeout(VW.t); if (!VW.dirty || !VW.id) return;
    if (!now) { VW.t = setTimeout(() => vwSave(true), 700); return; }
    VW.dirty = false; const id = VW.id, f = S.projects.flatMap(p => p.files || []).find(x => x.id === id); if (!f) return;
    const s = VW.s.map(x => ({ c: x.c, w: x.w, p: mkSer(x.a) }));
    if (f.demo) FS.mem.set(id + '-mk', { v: 1, s });   // 예시는 이 화면에서만
    else { f.mk = s.length; if (s.length) fput(id + '-mk', { v: 1, s }); else fdel(id + '-mk'); }
    render();
  }
  function vwClose() { vwSave(true); VW.id = null; VW.el = null; VW.wide = false; VW.space = false; }
  function vwWide() { VW.wide = !VW.wide; const b = VW.el && VW.el.closest('.wf-box'); if (b) b.classList.toggle('is-wide', VW.wide); vwBar(); }
  // 화면 좌표 → 그림 좌표(너비 10000)
  const toU = (e, r) => { const k = U / VW.W / VW.z; return [(e.clientX - r.left - VW.x) * k, (e.clientY - r.top - VW.y) * k]; };
  function vwEraseAt(e, r, g) {
    const [px, py] = toU(e, r), tol = 9 * U / VW.W / VW.z;
    for (let i = VW.s.length - 1; i >= 0; i--) {
      const a = VW.s[i].a, lim = VW.s[i].w / 2 + tol; let hit = false;
      for (let j = 0; j < a.length && !hit; j += 2) {
        const ax = a[j], ay = a[j + 1], bx = a[j + 2] ?? ax, by = a[j + 3] ?? ay, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
        hit = Math.hypot(px - ax - t * dx, py - ay - t * dy) <= lim;
      }
      if (hit) { if (!g.snap) { vwSnap(); g.snap = true; } VW.s = VW.s.filter((_, k) => k !== i); vwChanged(); return; }
    }
  }
  function vwOpen(f) {
    const el = $('#wf-modal .wf-vw'); if (!el) return;
    Object.assign(VW, { id: f.id, el, s: [], un: [], re: [], dirty: false, W: 0, H: 0, tool: 'hand', space: false, tap: null });
    const st = el.querySelector('.wf-stage'), pn = el.querySelector('.wf-pane'), im = pn.querySelector('img'), ink = pn.querySelector('.wf-ink');
    const ready = () => {
      if (VW.el !== el || !im.naturalWidth) return;
      VW.W = im.naturalWidth; VW.H = im.naturalHeight; pn.style.width = VW.W + 'px'; pn.style.height = VW.H + 'px';
      ink.setAttribute('viewBox', `0 0 ${U} ${Math.round(U * VW.H / VW.W)}`); vwFit(false); el.classList.add('is-ready');
    };
    im.addEventListener('load', ready);
    if (f.mk || FS.mem.has(f.id + '-mk')) fget(f.id + '-mk').then(v => { if (VW.el !== el || VW.s.length || VW.un.length) return; VW.s = (v && v.s || []).map(x => ({ c: PEN[x.c] ? x.c : 'r', w: +x.w || 20, a: mkParse(x.p) })).filter(x => x.a.length >= 2); vwInk(); });
    new ResizeObserver(() => { if (VW.el === el && VW.W) { if (VW.atFit) vwFit(false); else { vwClamp(); vwApply(false); } } }).observe(st);
    const pts = new Map(); let g = null;
    const pinch = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    st.addEventListener('gesturestart', e => e.preventDefault());   // 사파리: 페이지 자체가 확대되지 않게
    st.addEventListener('pointerdown', e => {
      if (!VW.W || (e.button !== 0 && e.button !== 1)) return;
      e.preventDefault(); st.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.pointerType === 'pen') VW.pens = true;
      const r = vwRect();
      if (pts.size === 2) {   // 두 손가락: 그리던 선은 버리고 확대 · 이동
        if (g && g.k === 'draw') g.path.remove();
        const q = pinch(); g = { k: 'pinch', q, z: VW.z, x: VW.x, y: VW.y, r }; return;
      }
      if (pts.size > 2) return;
      let tool = VW.tool;
      if (e.pointerType === 'pen' && tool === 'hand') { tool = VW.tool = 'pen'; vwBar(); }   // 애플 펜슬은 대면 바로 펜
      if (e.button === 1 || VW.space || (e.pointerType === 'touch' && VW.pens && tool !== 'hand')) tool = 'hand';
      if (tool === 'pen') {
        const big = VW.c === 'y', w = Math.max(4, Math.round((big ? 16 : 2.6) * U / VW.W / VW.z)), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        g = { k: 'draw', a: toU(e, r), c: VW.c, w, path, r }; path.setAttribute('stroke', PEN[VW.c][0]); path.setAttribute('stroke-width', w); if (big) path.setAttribute('class', 'hl');
        path.setAttribute('d', pathD(g.a)); ink.append(path);
      } else if (tool === 'erase') { g = { k: 'erase', r }; vwEraseAt(e, r, g); }
      else { g = { k: 'pan', sx: e.clientX, sy: e.clientY, x: VW.x, y: VW.y, t: Date.now(), moved: false }; el.classList.add('is-grab'); }
    });
    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !g) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (g.k === 'pinch' && pts.size >= 2) {
        const q = pinch(), nz = Math.min(Math.max(VW.fit * 8, 3), Math.max(VW.fit * .5, g.z * q.d / g.q.d)), lx = g.q.x - g.r.left, ly = g.q.y - g.r.top;
        VW.z = nz; VW.x = q.x - g.r.left - (lx - g.x) * nz / g.z; VW.y = q.y - g.r.top - (ly - g.y) * nz / g.z; VW.atFit = false; vwApply(false);
      } else if (g.k === 'pan') {
        const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true;
        VW.x = g.x + dx; VW.y = g.y + dy; VW.atFit = false; vwApply(false);
      } else if (g.k === 'draw') {
        const min = .8 * U / VW.W / VW.z;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const ev of evs.length ? evs : [e]) {
          const [x, y] = toU(ev, g.r), a = g.a; if (Math.hypot(x - a[a.length - 2], y - a[a.length - 1]) >= min) a.push(x, y);
        }
        g.path.setAttribute('d', pathD(g.a));
      } else if (g.k === 'erase') vwEraseAt(e, g.r, g);
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (!g) return;
      if (g.k === 'pinch') { if (pts.size === 0) { vwClamp(); vwApply(true); g = null; } return; }
      if (g.k === 'draw') {
        g.path.remove(); if (e.type === 'pointercancel') { g = null; return; }
        vwSnap(); VW.s = VW.s.concat({ c: g.c, w: g.w, a: rdp(g.a, .6 * U / VW.W / VW.z) }); vwChanged();
      } else if (g.k === 'pan') {
        el.classList.remove('is-grab');
        if (!g.moved && Date.now() - g.t < 300) {   // 두 번 누르면 2.5배 ↔ 맞춤
          const T = VW.tap, now = Date.now();
          if (T && now - T.t < 320 && Math.hypot(e.clientX - T.x, e.clientY - T.y) < 24) { VW.tap = null; const r = vwRect(); if (VW.z > VW.fit * 1.05) vwFit(true); else vwZoom(VW.fit * 2.5, e.clientX - r.left, e.clientY - r.top, true); }
          else VW.tap = { t: now, x: e.clientX, y: e.clientY };
        } else { vwClamp(); vwApply(true); }
      }
      g = null;
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', e => {
      if (!VW.W) return; e.preventDefault(); const r = vwRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, dy = e.deltaMode ? e.deltaY * 16 : e.deltaY;
      if (e.ctrlKey || e.metaKey) vwZoom(VW.z * Math.exp(-dy * .01), cx, cy);           // 트랙패드 핀치 · ⌘+휠
      else if (VW.z > VW.fit * 1.01 && (Math.abs(e.deltaX) > 0 || Math.abs(dy) < 40)) { VW.x -= e.deltaX; VW.y -= dy; VW.atFit = false; vwClamp(); vwApply(false); }   // 확대한 상태의 두 손가락 스크롤 = 이동
      else vwZoom(VW.z * Math.exp(-dy * .002), cx, cy);                                     // 마우스 휠 = 확대 · 축소
    }, { passive: false });
    vwBar();
  }
  function vwAct(a, b) {
    if (!a.startsWith('vw-') || !VW.el) return false;
    if (a === 'vw-tool') VW.tool = b.dataset.t;
    else if (a === 'vw-c') { VW.c = b.dataset.c; VW.tool = 'pen'; }
    else if (a === 'vw-undo') vwUndo();
    else if (a === 'vw-clear') { if (VW.s.length) { vwSnap(); VW.s = []; vwChanged(); toast('펜 표시를 모두 지웠어요 · 되돌리기(⌘Z)로 살릴 수 있어요'); } }
    else if (a === 'vw-in') vwZoom(VW.z * 1.4, null, null, true);
    else if (a === 'vw-out') vwZoom(VW.z / 1.4, null, null, true);
    else if (a === 'vw-fit') vwFit(true);
    else if (a === 'vw-wide') vwWide();
    vwBar(); return true;
  }
  document.addEventListener('keydown', e => {
    if (!VW.el || FS.draft || !document.body.contains(VW.el)) return;
    if (e.key === 'Escape') { if (VW.wide && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); vwWide(); } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable || e.altKey) return;
    const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
    if (mod && k === 'z') e.shiftKey ? vwRedo() : vwUndo();
    else if (mod && k === 'y') vwRedo();
    else if (mod) return;
    else if (k === 'h' || k === 'v') VW.tool = 'hand';
    else if (k === 'p' || k === 'b') VW.tool = 'pen';
    else if (k === 'e') VW.tool = 'erase';
    else if (k === '=' || k === '+') vwZoom(VW.z * 1.4, null, null, true);
    else if (k === '-' || k === '_') vwZoom(VW.z / 1.4, null, null, true);
    else if (k === '0') vwFit(true);
    else if (k === 'f') vwWide();
    else if (k === ' ') { if (!e.repeat) { VW.space = true; } }
    else return;
    e.preventDefault(); e.stopImmediatePropagation(); vwBar();
  }, true);
  document.addEventListener('keyup', e => { if (e.key === ' ' && VW.space) { VW.space = false; vwBar(); } });
  // AI에 보낼 때: 펜 표시를 그림 위에 얹어서 · 짚은 곳을 중심으로 보게
  async function withMarks(f, img) {
    const m = (f.mk || FS.mem.has(f.id + '-mk')) ? await fget(f.id + '-mk') : null;
    if (!m || !m.s || !m.s.length) return { img, note: '' };
    try {
      const im = new Image(); im.src = img; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.scale(c.width / U, c.width / U); x.lineCap = x.lineJoin = 'round';
      m.s.forEach(s => { x.globalAlpha = s.c === 'y' ? .45 : 1; x.globalCompositeOperation = s.c === 'y' ? 'multiply' : 'source-over'; x.strokeStyle = (PEN[s.c] || PEN.r)[0]; x.lineWidth = s.w; x.stroke(new Path2D(pathD(mkParse(s.p)))); });
      return { img: c.toDataURL('image/jpeg', .86), note: '\n\n그림 위의 펜 표시(빨강 · 파랑 · 검정 선, 노란 형광펜)는 내가 짚어 둔 부분이에요. 표시한 곳을 중심으로 봐 주세요.' };
    } catch (e) { return { img, note: '' }; }
  }
  function filesCtx(p, all) {
    const fs = (p.files || []).filter(f => !f.demo || S.sample); if (!fs.length) return '';
    return '\n[작업물]' + (all ? fs : fs.slice(0, 20)).slice().reverse().map(f => { const t = tk(p, f.task);
      return `\n- ${md(f.at)} ${f.title}${f.star ? ' (중요)' : ''}${t ? ` · 업무: ${t.title}` : ''}${f.memo ? ` · 메모: ${f.memo}` : ''}${f.ai ? ` · AI 파악: ${f.ai.what} / 브리프와: ${f.ai.fit}${f.ai.gap.length ? ' / 보완: ' + f.ai.gap.join('; ') : ''}` : ''}`; }).join('');
  }
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ai-ask]'); if (!f) return; e.preventDefault();
    const q = f.q.value.trim(); if (!q) return; const p = P(), t = tk(p, S.sel.task);
    if (!aiReady()) { S.ui.aiNeed = 'ask'; render(); return; }
    runAI('ask', { id: t.id }, ctxOf(p, t) + `\n\n앞서 받은 제안: ${JSON.stringify(t.ai.r)}\n${(t.ai.qa || []).map(x => `Q: ${x.q}\nA: ${x.a}`).join('\n')}\n\n이어서 묻는 말: ${q}`, x => { t.ai.qa = (t.ai.qa || []).concat({ q, a: x.r.answer }); });
  });

  /* ---------- Task Upload (v203): 프로젝트 헤더 바로 아래 한 줄 입력창 ----------
     zip(HTML · 글 · 이미지) · 캡처 · 글 파일 · 그냥 글을 올리면 AI가 확인 · 정리 · 피드백하고, 프로젝트마다 대화가 하나로 이어져요.
     맥락: 원본을 매번 다시 보내지 않아요. [프로젝트 기록 · 기억 노트 · 앞서 올린 자료의 구간 정리본 · 최근 대화 6개]에
       새로 올린 것만 더해요. 새 자료 없이 캡처 · 글만 오면 가장 최근 자료의 원문 글(올릴 때 뽑아 둔 것)을 함께 보내,
       캡처가 어느 구간인지 맞히고 그 구간만 집중해서 고도화해요.
     저장 (사용자 결정 · 원본은 남기지 않음): zip · 캡처는 작업물(p.files)에 대표 이미지 한 장으로 남고(AI 정리가 붙어 방향 점검도 읽어요),
       뽑은 글은 workfiles/<id>-txt 에(쓸 때만 받아요). 대화 · 기억은 프로젝트 데이터 p.up = { turns(최근 40), mem(최근 30) }
     zip은 브라우저에서 바로 풀어요(DecompressionStream) · 안의 파일은 읽기만 하고 실행하지 않아요 (DOMParser 는 스크립트를 돌리지 않음) */
  const UP = { att: [], text: '', seq: 0, retry: null, drop: 0 };
  const upOf = p => { const U = p.up || (p.up = { turns: [], mem: [] }); if ((U.mats || []).some(m => m.bid === undefined)) bFix(p, U); return U; };
  /* 묶음(v219): 하나의 제목 아래 여러 자료(zip 페이지 · 이미지 · PDF · 글)를 모아요. 대화 · 이해 노트는 묶음 단위.
     p.up.bundles = [{ id, title, at, tm, mats:[자료 id], know:[], fid(대표 작업물), cur(마지막으로 본 자료) }] · 자료에는 bid, 대화에는 bid */
  function bFix(p, U) {
    U.bundles = U.bundles || [];
    U.mats.filter(m => m.bid === undefined).forEach(m => {
      const f = m.fid && (p.files || []).find(x => x.id === m.fid), B = { id: 'b' + m.id, title: (f && f.title) || m.name, at: m.at, tm: m.tm, mats: [m.id], know: m.know || [], fid: m.fid || '', cur: m.id };
      m.bid = B.id; delete m.know; U.bundles.push(B); U.turns.forEach(t => { if (t.mat === m.id) t.bid = B.id; });
    });
  }
  const bOf = (p, m) => m && ((p.up && p.up.bundles) || []).find(b => b.id === m.bid) || null;
  const inB = (t, B) => !!B && (t.bid === B.id || (!!t.mat && B.mats.includes(t.mat)));
  function bNew(p, title, mats, at, tm) {
    const U = upOf(p), B = { id: 'b' + Date.now().toString(36), title: String(title || '새 묶음').slice(0, 60), at, tm, mats: mats.map(m => m.id), know: [], fid: (mats.find(m => m.fid) || {}).fid || '', cur: (mats[0] || {}).id };
    mats.forEach(m => { m.bid = B.id; }); U.bundles = (U.bundles || []).concat(B); return B;
  }
  const TXT_EXT = /\.(txt|md|markdown|csv|tsv|json|html?|xml|ya?ml)$/i, IMG_EXT = /\.(png|jpe?g|webp|gif|avif|bmp)$/i;
  const nf = n => (+n || 0).toLocaleString('ko-KR');
  const hm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const UPQ = `[Task Upload · 이번에 할 일]
이 자리는 사용자가 이 프로젝트의 작업 결과물(상세페이지 · 광고 · 기획안 등)을 올리고, 너와 대화하며 함께 다듬어 가는 곳이에요. 위의 프로젝트 기록 · 기억 노트 · 앞서 올린 자료 · 최근 대화를 이어서 이해한 상태로 답해 주세요.
- 새 자료(zip · 글)가 오면: 무엇인지 확인하고, 구간별로 정리하고(sections), 브리프 · 목표와 맞는지, 잘된 점과 보완할 점을 우선순위대로 피드백해요. 구간마다 다 말하지 말고 중요한 것부터.
- 캡처가 오면: 앞서 올린 자료의 어느 구간인지 짚고(focus), 그 구간만 집중해서 고도화해요. 지금 무엇이 약한지, 고친 카피 · 구성 · 시각 제안을 바로 쓸 수 있게 구체적으로. 앞뒤 구간과 이어지는지도 봐요.
- 글만 오면: 앞선 대화와 자료 맥락을 이어서 답해요.
- 첨부 이미지 순서는 [첨부 이미지 순서]에 적혀 있어요. 사람 이름 · 숫자는 자료에 있는 그대로 쓰고, 기록에 없는 사실 · 성과는 만들지 마요. 이미 한 말을 되풀이하지 마요.`;

  /* zip 읽기: 끝의 목록(central directory)을 읽고, 필요한 파일만 풀어요 · 이름은 UTF-8, 아니면 EUC-KR(윈도우 압축) */
  async function unzip(file) {
    if (file.size > 60 * 1048576) throw new Error('zip이 60MB를 넘어 열지 않았어요');
    const buf = await file.arrayBuffer(), v = new DataView(buf), u8 = new Uint8Array(buf);
    let e = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('zip을 읽지 못했어요');
    const n = v.getUint16(e + 10, true); if (n > 3000) throw new Error(`zip 안 파일이 ${nf(n)}개라 너무 많아요`);
    const dec = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (x) { try { return new TextDecoder('euc-kr').decode(b); } catch (y) { return new TextDecoder().decode(b); } } };
    let o = v.getUint32(e + 16, true), total = 0; const list = [];
    for (let k = 0; k < n && o + 46 <= buf.byteLength && v.getUint32(o, true) === 0x02014b50; k++) {
      const m = v.getUint16(o + 10, true), cs = v.getUint32(o + 20, true), us = v.getUint32(o + 24, true), nl = v.getUint16(o + 28, true), xl = v.getUint16(o + 30, true), cl = v.getUint16(o + 32, true), lo = v.getUint32(o + 42, true);
      const name = dec(u8.subarray(o + 46, o + 46 + nl)); o += 46 + nl + xl + cl;
      if (/\/$/.test(name) || /^[\\/]|(^|[\\/])\.\.([\\/]|$)|(^|\/)(__MACOSX|\.git)(\/|$)|(^|\/)\._|(^|\/)\.DS_Store$/i.test(name)) continue;   // 폴더 · 숨김 · 경로 밖 · 버전 기록은 건너뛰기
      total += us; if (total > 300 * 1048576) throw new Error('풀면 300MB가 넘어 열지 않았어요');
      list.push({ name, m, cs, us, lo });
    }
    const read = async x => {
      const s = x.lo + 30 + v.getUint16(x.lo + 26, true) + v.getUint16(x.lo + 28, true), d = u8.subarray(s, s + x.cs);
      if (x.m === 0) return d;
      if (x.m !== 8 || typeof DecompressionStream === 'undefined') throw new Error('이 zip의 압축 방식은 읽지 못해요');
      return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    return { list, read };
  }
  // HTML → 구간(맨 바깥 section)마다 이름 · 글 · 이미지 경로
  const BLK = /^(P|DIV|SECTION|ARTICLE|HEADER|FOOTER|NAV|ASIDE|MAIN|H[1-6]|LI|UL|OL|TR|TABLE|BLOCKQUOTE|FIGURE|FIGCAPTION|DL|DT|DD|BR|HR|FORM|BUTTON|SUMMARY|DETAILS)$/;
  function textOf(el) {
    let s = '';
    const walk = n => { if (n.nodeType === 3) { s += n.nodeValue.replace(/\s+/g, ' '); return; } if (n.nodeType !== 1) return;
      const b = BLK.test(n.tagName); if (b) s += '\n'; if (n.tagName === 'IMG' && (n.getAttribute('alt') || '').trim()) s += ` [이미지: ${n.getAttribute('alt').trim()}] `;
      n.childNodes.forEach(walk); if (b) s += '\n'; };
    walk(el); return s.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  }
  function htmlRead(html, base) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,noscript,template,svg,iframe,object,embed,link,meta').forEach(x => x.remove());
    let secs = [...doc.querySelectorAll('section')].filter(s => !s.parentElement.closest('section'));
    if (!secs.length) secs = [doc.body];
    const res = src => { if (!src || /^(data:|[a-z]+:|\/\/)/i.test(src)) return null; const out = []; (base + src.split(/[?#]/)[0]).split('/').forEach(x => x === '..' ? out.pop() : x && x !== '.' && out.push(x)); try { return decodeURIComponent(out.join('/')); } catch (e) { return out.join('/'); } };
    return { title: (doc.title || '').trim().slice(0, 80), sec: secs.map((s, i) => { const h = s.querySelector('h1,h2,h3');
      return { id: (s.id || '').slice(0, 40), name: ((h && textOf(h).replace(/\n/g, ' ')) || s.getAttribute('aria-label') || s.id || `구간 ${i + 1}`).slice(0, 60), text: textOf(s), imgs: [...s.querySelectorAll('img[src]')].map(x => res(x.getAttribute('src'))).filter(Boolean) }; }) };
  }
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp' };
  const imgOf = blob => loadImg(blob).catch(() => null);
  const tokOf = (w, h) => Math.min(1600, Math.round(w * h / 750));   // 이미지 한 장 입력 토큰 (대략)
  // 긴 캡처는 위에서부터 잘라 최대 4장으로 (한 장에 줄이면 글자가 안 읽혀요)
  function tiles(im) {
    const W = im.naturalWidth, H = im.naturalHeight, s0 = Math.min(1, 1200 / W);
    const n = Math.min(4, Math.max(1, Math.ceil(H * s0 / 1500)));
    if (n === 1) { const s = Math.min(1, 1568 / Math.max(W, H)); return [{ d: enc(im, 1568, .82), tk: tokOf(W * s, H * s) }]; }
    const step = Math.ceil(H / n), s = Math.min(s0, 1568 / step), out = [];
    for (let i = 0; i < n; i++) {
      const hh = Math.min(step, H - i * step), c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.max(1, Math.round(hh * s));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, i * step, W, hh, 0, 0, c.width, c.height);
      out.push({ d: c.toDataURL('image/jpeg', .82), tk: tokOf(c.width, c.height) });
    }
    return out;
  }
  async function stZip(a, f) {
    const z = await unzip(f), td = new TextDecoder();
    const htmls = z.list.filter(x => /\.html?$/i.test(x.name)), txts = z.list.filter(x => TXT_EXT.test(x.name) && !/\.html?$/i.test(x.name)), imgs = z.list.filter(x => IMG_EXT.test(x.name));
    if (!htmls.length && !txts.length && !imgs.length) throw new Error('zip 안에 읽을 수 있는 글 · 이미지가 없어요');
    const top = htmls.find(x => /(^|\/)index\.html?$/i.test(x.name)) || htmls.slice().sort((p, q) => q.us - p.us)[0];
    if (top) try { a.view = await pageView(z, top); } catch (e) { console.warn('보기용 사본을 만들지 못했어요', e); }
    let sec = [], title = '';
    for (const h of [top].concat(htmls.filter(x => x !== top)).filter(Boolean).slice(0, 5)) {
      const r = htmlRead(td.decode(await z.read(h)), h.name.includes('/') ? h.name.slice(0, h.name.lastIndexOf('/') + 1) : '');
      if (!title) title = r.title; if (h !== top) r.sec.forEach(s => { s.name = `${h.name} · ${s.name}`; });
      sec = sec.concat(r.sec);
    }
    for (const t of txts.slice(0, 10)) sec.push({ id: '', name: t.name, text: td.decode(await z.read(t)).slice(0, 20000), imgs: [] });
    // AI에 보낼 이미지: 본문에 나오는 순서대로 · 겹치지 않게 · 최대 8장 · 긴 변 1024px (모바일용 -m 같은 짝은 건너뛰기)
    const by = new Map(imgs.map(x => [x.name, x])), order = [];
    sec.forEach((s, i) => s.imgs.forEach(n => { const x = by.get(n); if (x && !order.some(o => o.x === x)) order.push({ x, sec: i }); }));
    imgs.forEach(x => { if (!order.some(o => o.x === x) && !order.some(o => o.x.name.replace(/\.\w+$/, '') === x.name.replace(/[-_](m|mo|mobile|sm|small)\.\w+$/i, ''))) order.push({ x, sec: -1 }); });
    const pick = [];
    for (const o of order) {
      if (pick.length >= 8) break; if (o.x.us > 25 * 1048576) continue;
      const ext = (o.x.name.split('.').pop() || '').toLowerCase(), im = await imgOf(new Blob([await z.read(o.x)], { type: MIME[ext] || 'image/*' })); if (!im) continue;
      const s = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight));
      pick.push({ name: o.x.name, sec: o.sec, im, d: enc(im, 1024, .8), tk: tokOf(im.naturalWidth * s, im.naturalHeight * s) });
    }
    const cv = pick[0] && pick[0].im;
    Object.assign(a, { k: 'pack', name: f.name.replace(/\.zip$/i, ''), title, nFile: z.list.length, nImg: imgs.length,
      sec: sec.map(s => ({ id: s.id, name: s.name, text: s.text.slice(0, 8000), chars: s.text.length })), chars: sec.reduce((t, s) => t + Math.min(8000, s.text.length), 0),
      imgs: pick.map(x => ({ name: x.name, sec: x.sec, d: x.d, tk: x.tk })),
      mini: cv ? enc(cv, 320, .6) : null, prev: cv ? enc(cv, 1440, .72) : null, w: cv ? cv.naturalWidth : 0, h: cv ? cv.naturalHeight : 0 });
  }
  async function stImg(a, f) {
    const im = await imgOf(f); if (!im) throw new Error('이미지를 읽지 못했어요');
    const now = new Date(), nm = f.name && !/^image\.\w+$/i.test(f.name) ? f.name.replace(/\.\w+$/, '') : `캡처 ${md(iso(now))} ${hm(now)}`;
    Object.assign(a, { k: 'img', name: nm.slice(0, 60), w: im.naturalWidth, h: im.naturalHeight, mini: enc(im, 320, .6), prev: enc(im, 1440, .72), imgs: tiles(im), full: enc(im, 2000, .82) });
    for (let q = .74; kbOf(a.full) > 700 && q > .4; q -= .08) a.full = enc(im, 1800, q);   // 작업판에서 영역을 크게 잘라 보낼 선명본 (Firestore 문서 1MB 안)
  }
  function stText(a, name, txt, html) {
    const r = html ? htmlRead(txt, '') : { title: '', sec: [{ id: '', name: name, text: txt.slice(0, 60000) }] };
    Object.assign(a, { k: 'text', name: name.replace(/\.\w+$/, '').slice(0, 60), title: r.title, sec: r.sec.map(s => ({ id: s.id, name: s.name, text: s.text.slice(0, 20000), chars: s.text.length })), imgs: [] });
    a.chars = a.sec.reduce((t, s) => t + Math.min(20000, s.chars), 0); a.raw = (html ? a.sec.map(s => s.text).join('\n\n') : txt).slice(0, 200000); a.md = /\.(md|markdown)$/i.test(name);
  }
  async function stPdf(a, f) {
    if (f.size > 25 * 1048576) throw new Error('PDF가 25MB를 넘어요 · 필요한 쪽만 따로 저장해 올려 주세요');
    const buf = await f.arrayBuffer(), d = await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsDataURL(new Blob([buf], { type: 'application/pdf' })); });
    let pages = 0; try { pages = (new TextDecoder('latin1').decode(buf).match(/\/Type\s*\/Page(?!s)/g) || []).length; } catch (e) { }
    Object.assign(a, { k: 'pdf', name: (f.name || 'PDF').replace(/\.pdf$/i, '').slice(0, 60), pdf: d, pages, kb: Math.round(f.size / 1024), imgs: [] });
  }
  async function upTake(files) {
    for (const f of files) {
      if (UP.att.length >= 6) { toast('한 번에 6개까지 올릴 수 있어요'); break; }
      const a = { id: ++UP.seq, k: '', name: f.name || '캡처', st: 'busy', fkb: Math.round((f.size || 0) / 1024), ext: ((f.name || '').match(/\.([a-z0-9]{1,6})$/i) || [])[1] || '' }; UP.att.push(a); upDraw();
      try {
        if (/\.zip$/i.test(f.name || '') || /zip/.test(f.type)) await stZip(a, f);
        else if (/^image\//.test(f.type) || IMG_EXT.test(f.name || '')) await stImg(a, f);
        else if (/\.pdf$/i.test(f.name || '') || f.type === 'application/pdf') await stPdf(a, f);
        else if (TXT_EXT.test(f.name || '') || /^text\//.test(f.type)) { if (f.size > 5 * 1048576) throw new Error('글 파일이 5MB를 넘어요'); stText(a, f.name, await f.text(), /\.html?$/i.test(f.name)); }
        else throw new Error('이 형식은 아직 읽지 못해요 · zip · 이미지 · 글 파일을 올려 주세요');
        a.st = 'ok';
      } catch (e) { UP.att = UP.att.filter(x => x !== a); toast(e.message || '읽지 못했어요'); }
      upDraw();
    }
  }
  // 보내기 전 대략의 금액: 입력(글 ÷ 1.3 + 이미지) · 출력 2,500토큰(생각 포함)으로 잡아요
  function upEst(p) {
    const U = p.up || { turns: [] }, A = UP.att.filter(a => a.st === 'ok'), c = aiCfg(), pv = c.provider === 'gpt' ? 'gpt' : 'claude', model = (c.model || '').trim() || DEFM[pv];
    let ch = ctxOf(p).length + UPQ.length + UP.text.length + 600, tk = 0;
    U.turns.filter(t => t.a).slice(-6).forEach(t => { ch += (t.q || '').length + Math.min(700, (t.a.reply || '').length) + 60; });
    const docs = U.turns.flatMap(t => t.att.filter(m => m.sec)); ch += docs.slice(-5).reduce((s, m) => s + 40 + m.sec.length * 40, 0);
    if (!A.some(a => a.sec) && docs.length) ch += Math.min(12000, docs[docs.length - 1].chars || 0);
    A.forEach(a => { if (a.sec) ch += Math.min(30000, a.chars + a.sec.length * 30); (a.imgs || []).forEach(x => { tk += x.tk; }); });
    const usd = window.DAYAI ? DAYAI.usdOf(model, { in: Math.round(ch / 1.3) + tk, out: 2500 }) : null;
    return { usd, n: A.reduce((s, a) => s + (a.imgs || []).length, 0) };
  }
  async function upPrompt(p, turn, A, notes) {
    const U = upOf(p), L = [ctxOf(p)];
    const docs = U.turns.filter(t => t !== turn).flatMap(t => t.att.filter(m => m.sec).map(m => ({ t, m }))).slice(-5);
    if (docs.length) { L.push('\n[앞서 올린 자료 · 구간 정리본]'); docs.forEach(({ t, m }) => L.push(`- ${md(t.at)} ${m.name} (${m.k === 'pack' ? 'zip' : '글'}) · 구간: ${(m.digest && m.digest.length ? m.digest : m.sec).map(s => s.gist ? `${s.name}(${s.gist})` : s.name).join(' / ')}`)); }
    const past = U.turns.filter(t => t !== turn && t.a).slice(-6);
    if (past.length) { L.push('\n[최근 대화 · 오래된 순]'); past.forEach(t => L.push(`나 (${md(t.at)}): ${t.q || '(자료만 올림)'}${t.att.length ? ` [올린 것: ${t.att.map(m => m.name).join(', ')}]` : ''}${t.a.focus ? ` [구간: ${t.a.focus}]` : ''}\nAI: ${t.a.reply.replace(/\s+/g, ' ').slice(0, 700)}`)); }
    if (!A.some(a => a.sec) && docs.length) {   // 새 자료 없이 캡처 · 글만: 가장 최근 자료의 원문 글을 함께
      const last = docs[docs.length - 1], d = await fget(last.m.id + '-txt');
      if (d && d.sec) L.push(`\n[가장 최근 자료의 원문 글 · ${last.m.name} · 캡처가 어느 구간인지 맞히는 데 써요]` + secTxt(d.sec, 12000));
    }
    L.push('\n[이번에 보낸 것]');
    if (turn.q) L.push(`내 말: ${turn.q}`);
    A.forEach(a => { if (a.sec) L.push(`\n[새 자료 · ${a.name}${a.k === 'pack' ? ` · zip 안 파일 ${a.nFile}개 · 이미지 ${a.nImg}장 중 ${a.imgs.length}장 첨부` : ''}${a.title ? ` · 페이지 제목: ${a.title}` : ''}]` + secTxt(a.sec, 30000));
      else L.push(`캡처: ${a.name} (${a.w}×${a.h})`); });
    if (notes.length) L.push('\n[첨부 이미지 순서]\n' + notes.join('\n'));
    L.push('\n' + UPQ);
    return L.join('\n');
  }
  const secTxt = (sec, max) => { let s = ''; sec.forEach((x, i) => { s += `\n## 구간 ${i + 1} · ${x.name}${x.id ? ` (#${x.id})` : ''}\n${x.text}\n`; }); return s.length > max ? s.slice(0, max) + '\n…(길어서 뒤는 줄였어요)' : s; };
  // 올린 자료(zip 페이지 · 캡처) → 작업판 자료 하나 (작업물 f 와 짝)
  function matNew(p, f, a, at, tm) {
    const U = upOf(p), base = 'm' + (f ? f.id : Date.now().toString(36) + (a.id || '')), mt = { id: matOf(p, base) ? base + Date.now().toString(36) : base, k: a.k === 'pack' ? 'page' : a.k === 'pdf' ? 'pdf' : a.k === 'text' ? 'doc' : 'img', name: a.name, at, tm, fid: f ? f.id : '', keep: 'cloud', sec: [], bid: null }; if (a.fkb) mt.fkb = a.fkb; if (a.desc) mt.desc = a.desc.slice(0, 200); if (a.ext) mt.ext = a.ext.toLowerCase();
    if (a.k === 'pdf') { mt.pages = a.pages; mt.kb = a.kb; if (kbOf(a.pdf) > 900) mt.keep = 'local'; mput(mt, mt.id + '-pdf', { v: 1, pdf: a.pdf }); U.mats = (U.mats || []).concat(mt); return mt; }   // 큰 PDF는 이 기기에만 (클라우드 문서 1MB 안)
    if (a.k === 'text') { mt.chars = a.chars; mt.md = !!a.md; mput(mt, mt.id + '-doc', { v: 1, text: a.raw || '' }); U.mats = (U.mats || []).concat(mt); return mt; }
    if (a.k === 'pack') { const v = a.view; mt.nv = v.imgs.length; mt.io = v.io; mt.sec = v.sec.map(x => ({ name: x.name, gist: '', first: x.first }));
      mput(mt, mt.id + '-html', { v: 1, html: v.html }); mput(mt, mt.id + '-ktxt', { v: 1, sec: v.sec.map(x => ({ name: x.name, id: x.id, lines: x.lines })) }); v.imgs.forEach((d, i) => mput(mt, `${mt.id}-im${i}`, { v: 1, img: d })); }
    else { mt.w = a.w; mt.h = a.h; if (a.full || a.prev) mput(mt, mt.id + '-full', { v: 1, img: a.full || a.prev }); }
    if (f) f.mat = mt.id; U.mats = (U.mats || []).concat(mt); return mt;
  }
  // 예전 작업물(작업판 전)의 AI 파악을 이해 노트의 출발점으로
  function seedKnow(p, mt, f) {
    const A = f.ai, B = bOf(p, mt); if (!A || A.demo || !B) return; const at = A.at || iso(T0), L = [A.what].concat((A.gap || []).slice(0, 3).map(g => '앞서 짚은 보완점: ' + g)).filter(Boolean);
    if (f.memo) L.push('내 메모: ' + f.memo);
    B.know = (B.know || []).concat(L.map((t, i) => ({ id: 'n' + Date.now().toString(36) + i, at, text: String(t).slice(0, 200), by: 'ai' })));
  }
  // 예전 zip 항목: 같은 zip을 다시 올리면 그 항목에 붙여 작업판을 열어요
  async function rezip(file) {
    const p = P(), f = FS.view && fileOf(p, FS.view); if (!f || !file) return;
    if (!/\.zip$/i.test(file.name || '') && !/zip/.test(file.type)) { toast('zip 파일을 골라 주세요'); return; }
    toast('zip을 읽는 중이에요'); const a = { id: 0 };
    try { await stZip(a, file); } catch (e) { toast(e.message || 'zip을 읽지 못했어요'); return; }
    if (!a.view) { toast('이 zip에서 페이지를 띄우지 못했어요 · 짚을 곳을 캡처해 작업판에 붙여넣어 주세요'); return; }
    const now = new Date(), mt = matNew(p, f, a, iso(now), hm(now)); mt.name = f.title; bNew(p, f.title, [mt], iso(now), hm(now)); seedKnow(p, mt, f);
    f.pack = { files: a.nFile, imgs: a.nImg, chars: a.chars };
    FS.view = null; modal(); render(); ubOpen(mt.id);
    if (!aiReady()) { S.ui.aiNeed = 'pin'; render(); } else if (S.ui.busy) toast('AI가 다른 답을 만드는 중이에요 · 끝나면 ‘자료 읽기’를 눌러 주세요'); else ubAsk('read');
  }
  // 예전 캡처 항목: 남아 있는 이미지로 바로 작업판을 열어요 (AI는 짚을 때만)
  function imgBoard(p, f) {
    const now = new Date(), mt = matNew(p, f, { k: 'img', name: f.title, w: f.w, h: f.h }, iso(now), hm(now)); bNew(p, f.title, [mt], iso(now), hm(now)); seedKnow(p, mt, f);
    FS.view = null; modal(); render(); ubOpen(mt.id);
  }
  async function upSend() {
    const p = P(), q = UP.text.trim(), A = UP.att.filter(a => a.st === 'ok'), k = 'up' + p.id;
    if (UP.att.some(a => a.st === 'busy')) { toast('파일을 아직 읽는 중이에요'); return; }
    if (!q && !A.length) { const i = $('.up-in'); i && i.focus(); return; }
    const toBoard = A.some(BOARDK);   // 자료는 키가 없어도 먼저 작업판에 올려 둬요
    if (!toBoard && !aiReady()) { S.ui.aiNeed = 'up'; render(); return; }
    if (!toBoard && S.ui.busy) { toast('AI가 다른 답을 만드는 중이에요. 끝난 뒤 보내 주세요.'); return; }
    const U = upOf(p), now = new Date(), tid = 'u' + now.getTime().toString(36);
    const turn = { id: tid, at: iso(now), tm: hm(now), q: q.slice(0, 4000), att: [] }, mats = [];
    for (const a of A) {
      const id = tid + a.id, m = { k: a.k, name: a.name, id };
      if (a.sec) { m.chars = a.chars; m.sec = a.sec.map(s => ({ id: s.id, name: s.name })); if (a.k === 'pack') { m.nFile = a.nFile; m.nImg = a.nImg; }
        fput(id + '-txt', { v: 1, title: a.title || '', sec: a.sec.map(s => ({ id: s.id, name: s.name, text: s.text })) }); }
      if (a.mini) {   // 작업물로도 남겨요 (대표 이미지 한 장 · 미리보기 크기)
        const f = { id, at: turn.at, tm: turn.tm, title: a.name, task: S.sel.task || '', star: false, memo: q.slice(0, 200), w: a.w, h: a.h, kb: kbOf(a.mini) + kbOf(a.prev), cloud: false, up: tid };
        if (a.k === 'pack') f.pack = { files: a.nFile, imgs: a.nImg, chars: a.chars };
        p.files = [f].concat(p.files || []); m.fid = id;
        Promise.all([fput(id, { v: 1, mini: a.mini }), fput(id + '-img', { v: 1, img: a.prev, sharp: false })]).then(r => { f.cloud = r.every(Boolean); save(); });
        // v210: 페이지(zip) · 캡처는 작업판 자료로 (사본은 기본 클라우드 · 작업판 위에서 바꿔요)
        if ((a.k === 'pack' && a.view) || a.k === 'img') { mats.push(matNew(p, f, a, turn.at, turn.tm)); f.up = ''; }
      } else if (a.k === 'pdf' || a.k === 'text') mats.push(matNew(p, null, a, turn.at, turn.tm));
      turn.att.push(m);
    }
    if (mats.length) {   // 작업판을 열고, AI는 먼저 자료를 짧게 읽어 이해 노트를 만들어요 (총평 없이)
      UP.text = ''; UP.att = []; S.ui.aiNeed = null; UB.text = q;
      bNew(p, mats[0].name, mats, turn.at, turn.tm); render();   // 한 번에 올린 자료는 한 묶음으로
      ubOpen(mats[0].id); ubReadAll(mats.map(m => m.id));
      return;
    }
    U.turns.push(turn); if (U.turns.length > 40) U.turns = U.turns.slice(-40);
    UP.text = ''; UP.att = []; S.ui.upOpen = true; S.ui.upT = null; S.ui.aiNeed = null;
    const imgs = [], notes = [];
    A.forEach(a => (a.imgs || []).forEach((x, i) => { imgs.push(x.d);
      notes.push(a.k === 'pack' ? `이미지 ${imgs.length}: ${a.name} 안의 ${x.name}${x.sec >= 0 && a.sec[x.sec] ? ` · ‘${a.sec[x.sec].name}’ 구간` : ''}` : `이미지 ${imgs.length}: 캡처 ‘${a.name}’${a.imgs.length > 1 ? ` (긴 캡처를 위에서부터 자른 ${i + 1}/${a.imgs.length})` : ''}`); }));
    const user = await upPrompt(p, turn, A, notes);
    UP.retry = { tid, user, imgs };
    upRun(p.id, tid, user, imgs);
  }
  function upRun(pid, tid, user, imgs) {
    runAI('up', { id: pid }, user, x => {
      const p = S.projects.find(q => q.id === pid), t = p && upOf(p).turns.find(z => z.id === tid); if (!t) return;
      const r = x.r || {}, F = r.file || {};
      t.a = { at: x.at, model: x.model, usd: x.usd, reply: String(r.reply || ''), focus: r.focus || '', todo: (r.todo || []).slice(0, 3), ins: (r.ins || []).slice(0, 2), mem: r.mem || '' };
      if (r.mem) { const U = upOf(p); U.mem = U.mem.concat({ id: 'm' + Date.now().toString(36), at: x.at, text: r.mem }).slice(-30); }
      const d = t.att.find(m => m.sec); if (d && (r.sections || []).length) d.digest = r.sections.slice(0, 16).map(s => ({ name: String(s.name || '').slice(0, 60), gist: String(s.gist || '').slice(0, 120) }));
      const fm = t.att.find(m => m.fid), f = fm && fileOf(p, fm.fid);
      if (f && F.what) f.ai = { at: x.at, model: x.model, what: F.what, fit: F.fit || '', gap: F.gap || [], line: F.line || F.what.slice(0, 30) };
      if (UP.retry && UP.retry.tid === tid) UP.retry = null;
    }, imgs.length ? imgs : null);
  }
  // 답 글: '## 소제목' · '- 목록' · '1. 목록' · '> 바로 쓸 문구' · **굵게**
  function upMd(s) {
    const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    let h = '', ul = false;
    String(s || '').split('\n').forEach(l => {
      const t = l.trim(), n = t.match(/^(\d+)[.)]\s+/), li = !!n || /^[-•·*]\s+/.test(t);
      if (!li && ul) { h += '</ul>'; ul = false; }
      if (!t) return;
      if (/^#{1,4}\s/.test(t)) h += `<h5>${inl(t.replace(/^#+\s*/, ''))}</h5>`;
      else if (/^>\s?/.test(t)) h += `<blockquote>${inl(t.replace(/^>\s?/, ''))}</blockquote>`;
      else if (li) { if (!ul) { h += '<ul>'; ul = true; } h += `<li${n ? ` class="n" data-n="${n[1]}"` : ''}>${inl(t.replace(/^(\d+[.)]|[-•·*])\s+/, ''))}</li>`; }
      else h += `<p>${inl(t)}</p>`;
    });
    return h + (ul ? '</ul>' : '');
  }
  const upMeta = a => a.st === 'busy' ? '읽는 중' : a.k === 'pdf' ? `PDF${a.pages ? ` · ${a.pages}쪽` : ''} · ${mbTxt(a.kb)}` : a.k === 'pack' ? `zip · 글 ${nf(a.chars)}자 · 이미지 ${a.imgs.length}${a.nImg > a.imgs.length ? `/${a.nImg}` : ''}장 · 구간 ${a.sec.length}` : a.k === 'img' ? `${a.w}×${a.h}${a.imgs.length > 1 ? ` · ${a.imgs.length}장으로 나눠 보내요` : ''}` : `글 ${nf(a.chars)}자`;
  const attIc = k => fic(k);
  const BOARDK = a => (a.k === 'pack' && a.view) || a.k === 'img' || a.k === 'pdf' || a.k === 'text';   // 작업판 자료가 되는 것
  function upTurn(p, t, last) {
    const k = 'up' + p.id, run = last && !t.a && busy(k), err = last && !t.a && !run && S.ui.aiErr && S.ui.aiErr.kind === 'up' ? S.ui.aiErr.m : '';
    const atts = t.att.length ? `<div class="up-ts">${t.att.map(m => { const f = m.fid && fileOf(p, m.fid);
      return `<${f ? `button type="button" data-act="wf-open" data-id="${f.id}"` : 'span'} class="up-ta">${f ? `<img data-fid="${f.id}" alt="">` : attIc(m.k)}<b>${esc(m.name)}</b><small>${m.k === 'pack' ? `zip · 구간 ${(m.sec || []).length}` : m.k === 'img' ? '캡처' : `글 ${nf(m.chars)}자`}</small></${f ? 'button' : 'span'}>`; }).join('')}</div>` : '';
    const A = t.a, made = (A && A.made) || {};
    const body = A ? `${A.focus ? `<p class="up-focus"><span>집중 구간</span>${esc(A.focus)}</p>` : ''}<div class="up-md">${upMd(A.reply)}</div>
        ${A.todo.length || A.ins.length ? `<div class="up-next">${A.todo.map((x, i) => `<div class="up-nx"><span class="up-nk">업무</span><p><b>${esc(x.title)}</b>${x.why ? `<small>${esc(x.why)}</small>` : ''}</p>${made['t' + i] ? '<em>업무로 만듦</em>' : `<button type="button" class="ai-mk" data-act="up-task" data-t="${t.id}" data-i="${i}">${I.up}업무로</button>`}</div>`).join('')}
          ${A.ins.map((x, i) => `<div class="up-nx"><span class="up-nk is-ins">인사이트</span><p>${esc(x)}</p>${made['i' + i] ? '<em>인사이트로 남김</em>' : `<button type="button" class="ai-mk" data-act="up-ins" data-t="${t.id}" data-i="${i}">${I.ins}인사이트로</button>`}</div>`).join('')}</div>` : ''}
        ${A.mem ? `<p class="up-mem">${I.spark}<span>기억 노트에 남겼어요 · ${esc(A.mem)}</span></p>` : ''}
        ${(() => { const fm = t.att.find(m => m.fid && fileOf(p, m.fid)); return fm ? `<p class="up-saved">${I.img}<span>작업물에 저장됨</span><button type="button" data-act="up-file" data-id="${fm.fid}">보기${I.chR}</button></p>` : ''; })()}
        <div class="ai-f"><span>${mdw(A.at)} · ${esc(A.model)}${A.usd != null ? ' · 약 ' + wonOf(A.usd) : ''}</span></div>`
      : run ? `<p class="ai-run"><i></i>확인하는 중 · <b class="ai-clock">${Math.round((Date.now() - BUSYT.at) / 1000)}초</b> · 보통 ${aiEta('up')}</p>`
      : `<p class="ai-err">${esc(err || '답을 받지 못했어요')}</p><div class="up-re">${UP.retry && UP.retry.tid === t.id ? `<button type="button" class="aid-btn is-on" data-act="up-retry">다시 보내기</button>` : ''}<button type="button" class="aid-btn" data-act="up-drop" data-t="${t.id}">이 대화 지우기</button></div>`;
    return `<article class="up-t"><div class="up-q"><span class="up-who">나</span><div class="up-qb">${t.q ? `<p>${esc(t.q).replace(/\n/g, '<br>')}</p>` : ''}${atts}</div><time class="num">${md(t.at)} ${t.tm}</time></div>
      <div class="up-a"><span class="up-who is-ai">${I.spark}</span><div class="up-ab">${body}</div></div></article>`;
  }
  function upBar(p) {
    const U0 = p.up || { turns: [], mem: [] }, U = { turns: U0.turns.filter(t => !t.mat), mem: U0.mem || [] }, k = 'up' + p.id, A = UP.att, ready = A.some(a => a.st === 'ok') || UP.text.trim(), n = U.turns.length;
    const chips = A.map(a => `<span class="up-chip${a.st === 'busy' ? ' is-busy' : ''}">${a.mini ? `<img src="${a.mini}" alt="">` : attIc(a.k)}<span><b>${esc(a.name)}</b><small>${upMeta(a)}</small></span><button type="button" class="up-x" data-act="up-x" data-i="${a.id}" aria-label="빼기">${I.x}</button></span>`).join('');
    let est = '';
    if (ready && !busy(k)) { const e = upEst(p); const bd = A.some(BOARDK);
      est = `<p class="up-est">${bd ? `올리면 작업판이 열리고 AI가 먼저 구조를 짧게 읽어요 · ${e.usd != null ? `약 ${wonOf(e.usd)} · ` : ''}${aiEta('read')} · 보기용 사본은 작업판에서 고를 수 있어요` : `${e.usd != null ? `약 ${wonOf(e.usd)}` : ''} · ${aiEta('up')} · ${A.length ? '올린 자료와 ' : ''}프로젝트 기록이 AI 회사로 보내져요`}</p>`; }
    let talk = '';
    if (n) {
      const last = U.turns[n - 1], open = S.ui.upOpen;
      const line = last.a ? (last.a.reply.split('\n').map(s => s.replace(/^[#>\-*\d.)\s]+/, '').replace(/\*\*/g, '').trim()).find(Boolean) || '') : busy(k) ? '확인하는 중이에요' : '답을 받지 못했어요';
      if (!open) talk = `<button type="button" class="up-sum" data-act="up-tg" aria-expanded="false">${I.spark}<span class="up-sn">대화 ${n}</span><span class="up-sl">${esc(line)}</span><i class="aid-cv">${DI.dn}</i></button>`;
      else {
        const older = U.turns.slice(0, -1).reverse();
        talk = `<div class="up-talk"><div class="up-th"><span>대화 ${n}</span><button type="button" class="up-hb" data-act="up-mem" aria-pressed="${!!S.ui.upMem}">기억 노트 ${U.mem.length}</button><button type="button" class="up-hb" data-act="up-tg" aria-expanded="true">접기<i class="aid-cv up">${DI.dn}</i></button></div>
          ${S.ui.upMem ? `<div class="up-memo"><p class="cap">대화에서 정한 결론을 AI가 한 줄씩 남겨요 · 다음 대화와 AI 점검에 함께 보내요</p>${U.mem.length ? `<ul>${U.mem.slice().reverse().map(m => `<li><time class="num">${md(m.at)}</time><span>${esc(m.text)}</span><button type="button" class="up-x" data-act="up-mem-x" data-id="${m.id}" aria-label="지우기">${I.x}</button></li>`).join('')}</ul>` : '<p class="up-none">아직 남긴 기억이 없어요</p>'}</div>` : ''}
          ${upTurn(p, last, true)}
          ${older.map(t => S.ui.upT === t.id ? upTurn(p, t) : `<button type="button" class="up-old" data-act="up-t" data-id="${t.id}"><time class="num">${md(t.at)} ${t.tm}</time><span>${esc(t.q || t.att.map(m => m.name).join(', ') || '자료')}</span>${t.a && t.a.focus ? `<em>${esc(t.a.focus)}</em>` : ''}</button>`).join('')}</div>`;
      }
      setTimeout(hydrate, 0);
    }
    return `<section class="up${UP.drop ? ' on' : ''}" id="up" data-updrop="1">
      <div class="up-box"><span class="up-lb">Task Upload</span>
        <label class="up-clip" title="파일 올리기 · zip · 이미지 · 글">${I.clip}<input type="file" multiple data-up-file hidden></label>
        <textarea class="up-in" rows="1" placeholder="zip · 캡처(⌘V)를 올리면 작업판이 열려요 · 글로 물어봐도 돼요" aria-label="Task Upload" spellcheck="false">${esc(UP.text)}</textarea>
        <button type="button" class="up-go${busy(k) ? ' is-busy' : ''}" data-act="up-send" aria-label="보내기${ready ? ((e => e.usd != null ? ` · 약 ${wonOf(e.usd)}` : '')(upEst(p))) : ''}" title="보내기${ready ? ((e => e.usd != null ? ` · 약 ${wonOf(e.usd)}` : '')(upEst(p))) : ''}"${ready ? '' : ' disabled'}>${I.send}</button></div>
      ${chips ? `<div class="up-att">${chips}</div>` : ''}${est}${S.ui.aiNeed === 'up' ? aiNeed() : ''}${talk}</section>`;
  }
  const upFocus = () => { const el = document.activeElement; return el && el.classList && el.classList.contains('up-in') ? [el.selectionStart, el.selectionEnd] : null; };
  const upSize = el => { if (!el) return; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 160) + 'px'; };
  function upRefocus(f) { const el = $('.up-in'); upSize(el); if (!f || !el) return; el.focus({ preventScroll: true }); try { el.setSelectionRange(f[0], f[1]); } catch (e) { } }
  function upDraw() { const el = $('#up'); if (!el) return; const f = upFocus(); el.outerHTML = upBar(P()); upRefocus(f); }
  function upAct(a, b, p) {
    const U = p.up || { turns: [], mem: [] }, T = id => U.turns.find(t => t.id === id);
    if (a === 'up-send') upSend();
    else if (a === 'up-x') { UP.att = UP.att.filter(x => x.id !== +b.dataset.i); upDraw(); }
    else if (a === 'up-tg') { S.ui.upOpen = !S.ui.upOpen; upDraw(); }
    else if (a === 'up-t') { S.ui.upT = S.ui.upT === b.dataset.id ? null : b.dataset.id; upDraw(); }
    else if (a === 'up-file') {   // 작업물 탭으로 내려가 그 카드를 잠깐 짚어 줘요 (대화는 그대로)
      wpOpen(b.dataset.id);
    }
    else if (a === 'up-mem') { S.ui.upMem = !S.ui.upMem; upDraw(); }
    else if (a === 'up-mem-x') { U.mem = U.mem.filter(m => m.id !== b.dataset.id); render(); toast('기억 노트에서 지웠어요'); }
    else if (a === 'up-retry' && UP.retry) { const r = UP.retry; S.ui.aiErr = null; upRun(p.id, r.tid, r.user, r.imgs); }
    else if (a === 'up-drop') { U.turns = U.turns.filter(t => t.id !== b.dataset.t); S.ui.aiErr = null; render(); }
    else if (a === 'up-task') {
      const t = T(b.dataset.t), i = +b.dataset.i, x = t.a.todo[i], ms = (tk(p, S.sel.task) || {}).ms || (p.ms[0] || NONE).id;
      const n = { id: 't' + Date.now(), ms: ms || null, title: x.title, s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [], desc: x.why || '' };
      p.tasks.push(n); t.a.made = Object.assign({}, t.a.made, { ['t' + i]: n.id }); S.sel.task = n.id; render(); toast(`‘${x.title}’ 업무를 만들었어요 · 기간을 다듬어 주세요`);
    }
    else if (a === 'up-ins') {
      const t = T(b.dataset.t), i = +b.dataset.i, id = 'i' + Date.now();
      p.ins.push({ id, date: iso(T0), text: t.a.ins[i], task: S.sel.task || null }); t.a.made = Object.assign({}, t.a.made, { ['i' + i]: id }); render(); toast('인사이트로 남겼어요');
    }
    else return false;
    return true;
  }
  document.addEventListener('input', e => {
    if (!e.target.classList || !e.target.classList.contains('up-in')) return;
    const had = !!UP.text.trim(); UP.text = e.target.value; upSize(e.target);
    if (had !== !!UP.text.trim()) upDraw();
  });
  document.addEventListener('keydown', e => {
    if (!e.target.classList || !e.target.classList.contains('up-in')) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); upSend(); }
  });
  document.addEventListener('paste', e => {
    if (!e.target.closest || !e.target.closest('#up')) return;
    const fs = [...(e.clipboardData && e.clipboardData.files || [])];
    if (fs.length) { e.preventDefault(); upTake(fs); return; }
    const t = e.clipboardData && e.clipboardData.getData('text/plain') || '';
    if (t.length > 1500) { e.preventDefault(); const a = { id: ++UP.seq, st: 'ok' }; stText(a, `붙여넣은 글 ${md(iso(new Date()))} ${hm(new Date())}`, t, false); UP.att.push(a); upDraw(); }
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-up-file]')) { const fs = [...e.target.files]; e.target.value = ''; upTake(fs); } });
  const hasFiles = e => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
  document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-updrop]'); if (z && hasFiles(e)) { e.preventDefault(); if (!z.classList.contains('on')) z.classList.add('on'); } });
  document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-updrop]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('on'); });
  document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-updrop]'); if (!z || !hasFiles(e)) return; e.preventDefault(); z.classList.remove('on'); upTake([...e.dataTransfer.files]); });

  /* ---------- 작업판 (v210): 작업물 페이지에서 자료를 띄워 놓고, 짚어서 이야기하며 고도화 ----------
     흐름: 작업물 페이지 위 한 줄 입력으로 zip · 캡처를 올리면 → 작업판이 열려요(왼쪽 자료 · 오른쪽 대화).
       AI는 올릴 때 구조만 짧게 읽어 '이해 노트'를 만들고(긴 총평 없음), 사용자가 구간을 누르거나 영역을 끌어 짚고 코멘트하면
       그 부분만 보내 이야기해요. AI가 짚는 지점은 자료 위 번호 표시(핀)로 붙고 대화 속 [1] [2]와 이어져요.
     페이지(zip의 HTML): 스크립트 · 이벤트 속성을 모두 빼고, 이 zip 안의 CSS · 이미지만 안에 넣은 사본을 sandbox iframe(스크립트 없음)에 띄워요.
       요소마다 data-k 번호를 붙여 두어 AI가 [k12]처럼 정확한 위치를 짚어요. 화면 위 투명한 판(ub-ov)이 고르기 · 스크롤을 맡아요.
     캡처: 이미지 위에서 영역을 끌면 그 부분을 크게 잘라 함께 보내요. 핀은 이미지 안의 비율(x · y)로.
     사본(자료마다 고름 · 언제든 바꿈): 클라우드(기본, workfiles/<id>-html · -im<n> · -ktxt · -full) / 이 기기만(IndexedDB) / 남기지 않기(창을 닫으면 사라짐)
     데이터: p.up.mats = [{ id, k:'page'|'img', name, at, tm, fid, keep, nv, io, sec:[{name,gist,first}], know:[{id,at,text,by}] }] · 대화는 p.up.turns 에 mat 으로 묶어요 */
  const UB = { mid: null, W: 1280, sc: 1, sy: 0, max: 0, hv: 0, doc: null, sel: null, hov: null, drag: null, text: '', load: 0, tab: 'talk', stick: true, ed: null, caps: [], mod: null };
  const matOf = (p, id) => ((p && p.up && p.up.mats) || []).find(m => m.id === id);
  const KEEP = { cloud: ['클라우드', '어느 기기에서나 페이지를 띄워 짚을 수 있어요'], local: ['이 기기만', '다른 기기에서는 대표 이미지와 글만 보여요'], none: ['남기지 않기', '창을 닫으면 사본이 사라져요 · 다시 짚으려면 캡처를 올려 주세요'] };
  if (S && S.ui) S.ui.board = null;   // 새로 열 때 작업판은 닫힌 채로
  /* 사본 저장: 자료마다 고른 곳에 */
  async function mput(m, k, v) {
    FS.mem.set(k, v); if (m.keep === 'none') return;
    if (m.keep === 'local') { await idbDo('readwrite', s => s.put(v, k)); return; }
    await fput(k, v);
  }
  const mkeys = m => [m.id + '-html', m.id + '-ktxt', m.id + '-full', m.id + '-pdf', m.id + '-doc'].concat(Array.from({ length: m.nv || 0 }, (_, i) => `${m.id}-im${i}`), m.snaps || []);
  async function setKeep(p, m, to) {
    const from = m.keep || 'cloud'; if (from === to || !KEEP[to]) return;
    const ks = mkeys(m), vals = await Promise.all(ks.map(k => fget(k)));   // 지금 있는 사본을 먼저 모아 두고 옮겨요
    m.keep = to; render();
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i], v = vals[i]; if (!v) continue;
      if (to === 'cloud') { await fput(k, v); continue; }
      const c = fcol(); if (c) try { await c.del(k); } catch (e) { }
      if (to === 'local') await idbDo('readwrite', s => s.put(v, k)); else await idbDo('readwrite', s => s.delete(k));
    }
    toast(`사본: ${KEEP[to][0]} · ${KEEP[to][1]}`);
  }
  /* zip 의 HTML → 보기용 사본: 위험한 것은 빼고, 이 zip 안의 CSS · 이미지만 넣고, 요소마다 번호(data-k) */
  const dirOf = n => n.includes('/') ? n.slice(0, n.lastIndexOf('/') + 1) : '';
  const resolve = (base, src) => { if (!src || /^(data:|[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src.trim())) return null; const out = []; (base + src.trim().split(/[?#]/)[0]).split('/').forEach(x => x === '..' ? out.pop() : x && x !== '.' && out.push(x)); try { return decodeURIComponent(out.join('/')); } catch (e) { return out.join('/'); } };
  const hText = h => { const c = h.cloneNode(true); c.querySelectorAll('br').forEach(b => b.replaceWith(' ')); return c.textContent.replace(/\s+/g, ' ').trim(); };   // 제목 속 <br> 은 띄어쓰기로
  async function pageView(z, top) {
    const td = new TextDecoder(), base = dirOf(top.name), names = new Map(z.list.map(x => [x.name, x])), refs = [];
    const ref = (b, src) => { const p = resolve(b, src || ''); if (!p || !names.has(p) || !IMG_EXT.test(p)) return null; let i = refs.indexOf(p); if (i < 0) { if (refs.length >= 40) return null; refs.push(p); i = refs.length - 1; } return 'dbd:' + i; };
    const cssFix = (css, b) => String(css || '').replace(/@import[^;]*;/gi, '').replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (s, q, u) => { const r = ref(b, u); return r ? `url(${r})` : /^\s*(data:|https:)/i.test(u) ? s : 'none'; }).replace(/expression\s*\(/gi, '(');
    const doc = new DOMParser().parseFromString(td.decode(await z.read(top)), 'text/html');
    doc.querySelectorAll('script,noscript,iframe,frame,frameset,object,embed,applet,base,portal,meta[http-equiv]').forEach(x => x.remove());
    doc.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|action|formaction|xlink:href|data|poster)$/i.test(a.name) && /^\s*(javascript|vbscript):/i.test(a.value))) el.removeAttribute(a.name); }));
    doc.querySelectorAll('style').forEach(s => { s.textContent = cssFix(s.textContent, base); });
    for (const l of [...doc.querySelectorAll('link')]) {
      const rel = (l.getAttribute('rel') || '').toLowerCase(), href = l.getAttribute('href') || '';
      if (rel.includes('stylesheet')) { const p = resolve(base, href), x = p && names.get(p); if (x) { const st = doc.createElement('style'); st.textContent = cssFix(td.decode(await z.read(x)), dirOf(p)); l.replaceWith(st); continue; } if (/^https:\/\//i.test(href)) continue; }   // 바깥 https 글꼴 · CSS 는 그대로
      if (rel.includes('preconnect')) continue; l.remove();
    }
    doc.querySelectorAll('[style]').forEach(el => el.setAttribute('style', cssFix(el.getAttribute('style'), base)));
    doc.querySelectorAll('img[src],source[src],video[poster],input[src]').forEach(el => { const at = el.hasAttribute('src') ? 'src' : 'poster', v = el.getAttribute(at), r = ref(base, v); if (r) el.setAttribute(at, r); else if (!/^\s*(data:image|https:)/i.test(v || '')) el.removeAttribute(at); });
    doc.querySelectorAll('[srcset]').forEach(el => el.setAttribute('srcset', el.getAttribute('srcset').split(',').map(s => { const [u, d] = s.trim().split(/\s+/); const r = ref(base, u); return r ? r + (d ? ' ' + d : '') : null; }).filter(Boolean).join(', ')));
    doc.querySelectorAll('[loading]').forEach(i => i.removeAttribute('loading'));
    // 요소 번호: 글이 바로 들어 있는 요소 · 이미지마다 (안쪽 꾸밈 요소는 바깥 번호에 포함)
    let k = 0; const key = el => { el.setAttribute('data-k', 'k' + (++k)); };
    const hasText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
    const walk = el => { for (const c of [...el.children]) { if (k >= 3000) return; const tg = c.tagName.toUpperCase(); if (/^(STYLE|TEMPLATE|HEAD|LINK|META|TITLE|BR)$/.test(tg)) continue;
      if (/^(IMG|SVG|VIDEO|PICTURE|CANVAS)$/.test(tg)) { key(c); continue; }
      if (hasText(c)) { key(c); c.querySelectorAll('img,svg,picture').forEach(key); continue; }
      walk(c); } };
    if (doc.body) walk(doc.body);
    const line = el => { const tg = el.tagName.toLowerCase(), kk = el.getAttribute('data-k');
      if (/^(img|svg|video|picture|canvas)$/.test(tg)) { const im = tg === 'img' ? el : el.querySelector('img'), n = /^dbd:(\d+)/.exec(im && im.getAttribute('src') || ''); return `[${kk}] 이미지${n ? ` ${+n[1] + 1}` : ''}${im && (im.getAttribute('alt') || '').trim() ? ` · ${im.getAttribute('alt').trim()}` : ''}`; }
      const t = el.textContent.replace(/\s+/g, ' ').trim(); return t ? `[${kk}] ${tg} · ${t.slice(0, 400)}` : null; };
    let secs = [...doc.querySelectorAll('section')].filter(s => !s.parentElement.closest('section') && s.querySelector('[data-k]'));
    const out = [];
    if (!secs.length && doc.body) secs = [doc.body];
    secs.forEach((s, i) => { const h = s.querySelector('h1,h2,h3'), f = s.querySelector('[data-k]'); if (s !== doc.body) s.setAttribute('data-sec', i);
      out.push({ id: s.id || '', name: ((h && hText(h)) || s.getAttribute('aria-label') || s.id || `구간 ${i + 1}`).slice(0, 60), first: f ? f.getAttribute('data-k') : '', lines: [...s.querySelectorAll('[data-k]')].map(line).filter(Boolean) }); });
    if (secs[0] !== doc.body) { const rest = [...doc.querySelectorAll('[data-k]')].filter(e => !secs.some(s => s.contains(e))); if (rest.length) out.push({ id: '', name: '그 밖 (머리말 · 메뉴 · 바닥)', first: rest[0].getAttribute('data-k'), lines: rest.map(line).filter(Boolean) }); }
    const io = []; doc.querySelectorAll('img[src^="dbd:"]').forEach(im => { const n = +im.getAttribute('src').slice(4), kk = (im.closest('[data-k]') || im).getAttribute('data-k'); if (!io.some(x => x.n === n)) io.push({ n, k: kk }); });
    const html = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    if (new Blob([html]).size > 900000) return null;   // Firestore 문서 1MB 안
    const imgs = [];
    for (const p of refs) { let d = ''; try { const x = names.get(p); if (x.us < 25 * 1048576) { const ext = (p.split('.').pop() || '').toLowerCase(), im = await imgOf(new Blob([await z.read(x)], { type: MIME[ext] || 'image/*' })); if (im) { d = enc(im, 1400, .76); for (let q = .68; kbOf(d) > 700 && q > .4; q -= .08) d = enc(im, 1200, q); } } } catch (e) { } imgs.push(d); }
    return { html, imgs, sec: out, io: io.slice(0, 12), nk: k };
  }
  const secLines = (sec, max) => { let s = ''; (sec || []).forEach((x, i) => { s += `\n## 구간 ${i + 1} · ${x.name}${x.id ? ` (#${x.id})` : ''}\n${x.lines.join('\n')}\n`; }); return s.length > max ? s.slice(0, max) + '\n…(길어서 뒤는 줄였어요)' : s; };
  const ctxLite = p => { const um = (p.up && p.up.mem) || [];
    return [`오늘: ${mdw(iso(T0))}`, `프로젝트: ${p.title}${p.goal ? ` · 목표 ${p.goal}` : ''} · 기간 ${mdw(p.start)} – ${mdw(p.end)} · 진척도 ${progress(p)}%`, briefCtx(p), um.length ? '\n[프로젝트 기억 노트]\n' + um.slice(-12).map(m => `- ${m.text}`).join('\n') : ''].join('\n'); };
  const MK = { page: '상세페이지(HTML)', img: '이미지', pdf: 'PDF', doc: '글 문서' }, MKS = { page: 'ZIP', img: 'IMG', pdf: 'PDF', doc: 'MD' };
  // 글 문서 보기: 제목 · 목록 · 인용 · 코드 · 표 · 굵게 정도만 (스크립트 · HTML 은 글자로)
  function mdDoc(src) {
    const inl = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
    const L = String(src).replace(/\r/g, '').split('\n'), out = []; let i = 0;
    while (i < L.length) {
      const l = L[i];
      if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre>${esc(b.join('\n'))}</pre>`); continue; }
      let h = /^(#{1,6})\s+(.*)$/.exec(l); if (h) { const n = Math.min(4, h[1].length + 1); out.push(`<h${n}>${inl(h[2])}</h${n}>`); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(l)) { const rows = []; while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) rows.push(L[i++]); const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const body = rows.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r)); out.push(`<table>${body.map((r, k) => `<tr>${cells(r).map(c => k ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('')}</tr>`).join('')}</table>`); continue; }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) { const ol = /^\s*\d/.test(l), it = []; while (i < L.length && /^\s*([-*+]|\d+[.)])\s+/.test(L[i])) it.push(L[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, '')); out.push(`<${ol ? 'ol' : 'ul'}>${it.map(x => `<li>${inl(x)}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`); continue; }
      if (/^>\s?/.test(l)) { const q = []; while (i < L.length && /^>\s?/.test(L[i])) q.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inl(q.join(' '))}</blockquote>`); continue; }
      if (/^\s*(---|\*\*\*)\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
      if (!l.trim()) { i++; continue; }
      const para = []; while (i < L.length && L[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s|\s*\|)/.test(L[i])) para.push(L[i++]); out.push(`<p>${inl(para.join(' '))}</p>`);
    }
    return out.join('');
  }
  // v221 자료 카드 (시안 style.svg): 파일 이름.확장자 · 크기 | 올린 때
  const EXT = { page: 'zip', pdf: 'pdf', doc: 'md' };
  const matFile = m => { const e = m.ext || EXT[m.k] || ''; return e && !new RegExp('\\.' + e + '$', 'i').test(m.name) ? `${m.name}.${e}` : m.name; };
  const matWhen = m => { const d = (m.at || '').split('-').map(Number), t = (m.tm || '').split(':').map(Number); if (d.length < 3 || !d[1]) return ''; const h = t[0] || 0; return `${d[1]}월 ${d[2]}일${m.tm ? ` ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(t[1] || 0).padStart(2, '0')}` : ''}`; };
  const matSize = m => { const kb = m.fkb || m.kb; return !kb ? '' : kb < 100 ? kb + 'kb' : kb >= 1024 ? (kb / 1024).toFixed(1) + 'mb' : (kb / 1024).toFixed(2).replace(/0$/, '') + 'mb'; };
  const MCI = {
    ed: '<svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="M6.6 1.6 8.4 3.4 3.4 8.4H1.6V6.6Z"/><path d="M5.4 2.8l1.8 1.8"/></svg>',
    open: '<svg viewBox="0 0 8 8" width="8" height="8" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M1.5 1.5h5M6.5 1.5v5M1.5 6.5l5-5"/></svg>',
    del: '<svg viewBox="1612 146 11 13" width="11" height="13"><path fill="currentColor" d="M1622.13 148.513H1620.41L1620.18 147.602C1620.11 147.309 1619.94 147.048 1619.69 146.862C1619.45 146.676 1619.15 146.575 1618.84 146.576H1616.15C1615.85 146.575 1615.55 146.675 1615.31 146.858C1615.06 147.041 1614.89 147.297 1614.82 147.586L1614.58 148.513H1612.87C1612.72 148.518 1612.57 148.582 1612.46 148.691C1612.35 148.799 1612.29 148.944 1612.29 149.095C1612.29 149.246 1612.35 149.392 1612.46 149.5C1612.57 149.609 1612.72 149.673 1612.87 149.678H1613.18V157.469C1613.18 157.594 1613.2 157.718 1613.25 157.833C1613.3 157.949 1613.37 158.054 1613.46 158.142C1613.55 158.231 1613.66 158.301 1613.78 158.349C1613.9 158.397 1614.03 158.421 1614.16 158.421H1620.84C1620.97 158.421 1621.1 158.397 1621.22 158.349C1621.34 158.301 1621.45 158.231 1621.54 158.142C1621.63 158.054 1621.7 157.949 1621.75 157.833C1621.8 157.718 1621.82 157.594 1621.82 157.469V149.679H1622.13C1622.21 149.682 1622.29 149.669 1622.36 149.641C1622.44 149.613 1622.51 149.571 1622.57 149.516C1622.62 149.462 1622.67 149.396 1622.7 149.324C1622.73 149.252 1622.75 149.175 1622.75 149.096C1622.75 149.018 1622.73 148.94 1622.7 148.868C1622.67 148.796 1622.62 148.731 1622.57 148.676C1622.51 148.622 1622.44 148.579 1622.36 148.551C1622.29 148.523 1622.21 148.51 1622.13 148.513ZM1616 155.436C1616 155.552 1615.95 155.663 1615.86 155.745C1615.78 155.827 1615.66 155.873 1615.54 155.873C1615.42 155.873 1615.31 155.827 1615.23 155.745C1615.14 155.663 1615.09 155.552 1615.09 155.436V151.428C1615.09 151.312 1615.14 151.201 1615.23 151.119C1615.31 151.037 1615.42 150.991 1615.54 150.991C1615.66 150.991 1615.78 151.037 1615.86 151.119C1615.95 151.201 1616 151.312 1616 151.428V155.436ZM1617.95 155.436C1617.95 155.552 1617.9 155.663 1617.82 155.745C1617.73 155.827 1617.62 155.873 1617.5 155.873C1617.38 155.873 1617.27 155.827 1617.18 155.745C1617.1 155.663 1617.05 155.552 1617.05 155.436V151.428C1617.05 151.312 1617.1 151.201 1617.18 151.119C1617.27 151.037 1617.38 150.991 1617.5 150.991C1617.62 150.991 1617.73 151.037 1617.82 151.119C1617.9 151.201 1617.95 151.312 1617.95 151.428V155.436ZM1619.91 155.436C1619.91 155.552 1619.86 155.663 1619.77 155.745C1619.69 155.827 1619.57 155.873 1619.46 155.873C1619.34 155.873 1619.22 155.827 1619.14 155.745C1619.05 155.663 1619 155.552 1619 155.436V151.428C1619 151.312 1619.05 151.201 1619.14 151.119C1619.22 151.037 1619.34 150.991 1619.46 150.991C1619.57 150.991 1619.69 151.037 1619.77 151.119C1619.86 151.201 1619.91 151.312 1619.91 151.428V155.436ZM1615.85 147.838C1615.87 147.772 1615.91 147.713 1615.96 147.671C1616.02 147.629 1616.08 147.606 1616.15 147.606H1618.84C1618.91 147.606 1618.98 147.629 1619.03 147.671C1619.09 147.713 1619.13 147.772 1619.14 147.838L1619.31 148.509H1615.67L1615.85 147.838Z"/></svg>' };
  const matMeta = m => m.k === 'page' ? `구간 ${(m.sec || []).length}` : m.k === 'img' ? `${m.w}×${m.h}` : m.k === 'pdf' ? `${m.pages ? m.pages + '쪽' : 'PDF'}${m.kb ? ' · ' + mbTxt(m.kb) : ''}` : `글 ${nf(m.chars || 0)}자`;
  function knowCtx(p, m) {
    const B = bOf(p, m), ms = B ? B.mats.map(id => matOf(p, id)).filter(Boolean) : [m], know = (B && B.know) || [];
    return `\n[묶음 · ${B ? B.title : m.name} · 자료 ${ms.length}개]\n` + ms.map((x, i) => `${i + 1}. ${x.name} (${MK[x.k] || x.k} · ${matMeta(x)})${x.desc ? ` · 내 설명: ${x.desc}` : ''}${x === m ? ' ← 지금 보는 자료' : ''}${x !== m && (x.sec || []).some(s => s.gist) ? ' · ' + x.sec.filter(s => s.gist).slice(0, 6).map(s => `${s.name}: ${s.gist}`).join(' / ') : ''}`).join('\n')
      + (know.length ? '\n[이해 노트 · 이 묶음에 대해 지금까지 이해한 것]\n' + know.map(x => `- ${x.text}`).join('\n') : '\n[이해 노트] 아직 없음')
      + `\n[지금 보는 자료 · ${m.name} · ${MK[m.k] || m.k}]` + (m.desc ? `\n[내가 적은 이 자료 설명] ${m.desc}` : '') + ((m.sec || []).length ? '\n[구간]\n' + m.sec.map((s, i) => `${i + 1}. ${s.name}${s.gist ? ' · ' + s.gist : ''}${s.first ? ` (첫 요소 ${s.first})` : ''}`).join('\n') : '');
  }
  const PINQ = `[작업판 · 자료를 함께 보며 짚은 곳을 고도화해요]
- 사용자가 짚은 곳(고른 요소 · 영역)과 코멘트에 집중해요. 자료 전체 총평은 하지 마요.
- 짚은 곳의 문제를 짧게 짚고, 고친 안(바로 쓸 카피 · 구성 · 시각 제안)을 구체적으로 줘요. 앞뒤 구간과 이어지는지도 봐요. 사용자의 방향 코멘트가 애매하면 선택지를 2–3개 주고 물어요.
- 지적이나 제안이 자료의 특정 위치에 해당하면 pins 로 짚어요. 페이지는 [k번호]를 k에 그대로(x · y는 -1), 캡처는 k를 빈 문자열로 두고 x · y(0–1, 왼쪽 위 기준, '전체 이미지' 기준). 답 글에서는 [1] [2]처럼 핀 번호를 적어 이어 줘요. 핀은 0–5개, 중요한 것만.
- know: 이번 대화로 새로 알게 된 이 자료의 목적 · 타깃 · 사용자의 의도 · 정한 방향 0–3줄. 이해 노트에 이미 있는 것은 되풀이하지 마요.
- 페이지는 화면을 직접 보지 못해요. 구조 · 글 · 스타일 값 · 첨부 이미지로 판단하고, 시각적인 판단은 짐작이라고 말해요.`;
  const SNAPQ = `[이번엔 캡처를 함께 보냈어요]
- 사용자가 직접 캡처해 빨간 펜 · 네모로 표시했어요. 빨간 표시가 짚은 곳이에요(표시가 없으면 캡처 전체). 표시 안의 글 · 숫자를 먼저 읽고 그 부분에 집중해요.
- 이번 pins 는 k에 캡처 번호(c1 · c2 …, 한 장이면 c1)를, x · y는 그 캡처 기준(0–1, 왼쪽 위 기준)으로 줘요. 빨간 표시와 겹치지 않게 그 옆을 짚어도 돼요.
- 페이지 자료면 캡처가 [자료 전체]의 어느 구간인지 찾아 구간 이름으로 말해 줘요. 이번엔 화면을 직접 보니 시각 판단도 해도 돼요.`;
  const FULLQ = `[작업판 · 전체 훑어보기]
사용자가 이 자료 전체를 훑어봐 달라고 했어요. 길게 나열하지 말고, 목표에 가장 영향이 큰 지점 3–5개만 골라 pins 로 짚고(페이지는 k, 캡처는 x · y), 답 글에서는 [1] [2]로 이어서 각 지점의 문제와 고친 안을 짧게 줘요. 마지막에 어디부터 함께 다듬을지 한 문장으로 물어요. know 는 새로 이해한 것 0–3줄.`;
  const READQ = `[작업판 · 처음 읽기]
사용자가 이 자료를 올렸어요. 지금은 평가하지 말고 이해만 해요.
- sections: 구간마다 이름(자료에 있는 그대로)과 한 줄 요지. 캡처면 화면에 보이는 영역 단위로 2–6개, PDF는 쪽이나 장 단위(이름 앞에 쪽 번호), 글 문서는 제목 단위.
- 같은 묶음의 다른 자료와 이어지는 점(같은 숫자 · 다른 버전 · 근거)이 보이면 know 에 한 줄로.
- know: 이 자료가 무엇이고 누구에게 무엇을 말하려는지, 핵심 메시지 · 구조 · 눈에 띄는 숫자 같은 이해 3–6줄 (평가 말고 사실과 짐작을 구분해서).
- reply: 2–3문장. 무엇으로 이해했는지 한 문장, 그리고 "어디부터 볼까요?"처럼 사용자가 짚을 곳을 묻는 말. 사용자가 함께 적은 말이 있으면 그에 맞춰 짧게 답해요. 총평 · 장단점 나열은 하지 마요.
- file: 작업물 목록용 요약 (what · line, fit · gap은 빈 값이어도 돼요).`;
  /* 보내기 */
  function ubSelOut(m, sel) {
    if (!sel) return null;
    if (sel.r) { const [x, y, w, h] = sel.r; return { r: sel.r.map(v => Math.round(v * 1000) / 1000), label: `영역 · 가로 ${Math.round(x * 100)}–${Math.round((x + w) * 100)}% · 세로 ${Math.round(y * 100)}–${Math.round((y + h) * 100)}%` }; }
    const ks = sel.ks.slice(0, 60), d = UB.doc, first = d && d.querySelector(`[data-k="${ks[0]}"]`);
    const t = first ? (first.tagName === 'IMG' || first.querySelector('img') && !first.textContent.trim() ? '이미지' : first.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)) : ks[0];
    return { ks, label: sel.sec != null && m.sec[sel.sec] ? `구간 · ${m.sec[sel.sec].name}` : `‘${t}’${ks.length > 1 ? ` 외 ${ks.length - 1}개` : ''}` };
  }
  // 고른 요소의 스타일 값 (AI가 화면을 직접 못 보니 글자 크기 · 굵기 · 색을 함께)
  function ubStyle(el) {
    try { const w = el.ownerDocument.defaultView, cs = w.getComputedStyle(el); let bg = 'transparent', x = el;
      while (x && x.nodeType === 1) { const b = w.getComputedStyle(x).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) { bg = b; break; } x = x.parentElement; }
      const r = el.getBoundingClientRect();
      return `글자 ${Math.round(parseFloat(cs.fontSize))}px · 굵기 ${cs.fontWeight} · 색 ${cs.color} · 배경 ${bg} · 크기 ${Math.round(r.width)}×${Math.round(r.height)}`; } catch (e) { return ''; }
  }
  async function ubPrompt(p, m, t, sel, kind, snaps) {
    const L = [ctxLite(p), knowCtx(p, m)], imgs = [], notes = [];
    const B = bOf(p, m), past = upOf(p).turns.filter(x => (B ? inB(x, B) : x.mat === m.id) && (t.all || (x.mat === m.id && !x.all) || !B || B.mats.length < 2) && x !== t && x.a && x.kind !== 'read').slice(-6);
    if (t.all) L.push(`\n[이번 질문은 묶음 전체(자료 ${B ? B.mats.length : 1}개)에 대한 거예요 · 지금 보는 자료만이 아니라 자료들을 아울러 답해 주세요]`);
    if (past.length) { L.push('\n[이 묶음으로 나눈 대화 · 오래된 순]'); past.forEach(x => L.push(`나${x.mat !== m.id && matOf(p, x.mat) ? ` (자료: ${matOf(p, x.mat).name})` : ''}: ${x.q || '(짚기만 함)'}${x.sel ? ` [짚은 곳: ${x.sel.label}${x.sel.ks ? ' · ' + x.sel.ks.slice(0, 8).join(' ') : ''}]` : ''}\nAI: ${x.a.reply.replace(/\s+/g, ' ').slice(0, 500)}${(x.a.pins || []).length ? ` (핀: ${x.a.pins.map(q => `[${q.n}] ${q.k || ''} ${q.note}`).join(' / ')})` : ''}`)); }
    if (snaps && snaps.length) {   // 사용자가 캡처해 펜 · 네모로 표시한 화면 (여러 장이면 c1 · c2 …)
      snaps.forEach((im, c) => tiles(im).slice(0, snaps.length > 2 ? 2 : 4).forEach((x, i, a) => { imgs.push(x.d); notes.push(`첨부 ${imgs.length}: 캡처 c${c + 1} · 사용자가 캡처해 빨간 펜 · 네모로 표시한 화면${a.length > 1 ? ` (긴 캡처를 위에서부터 자른 ${i + 1}/${a.length} · 핀은 자르기 전 전체 기준)` : ''}`); }));
      if (m.k === 'page') { const kt = await fget(m.id + '-ktxt'); L.push('\n[자료 전체 · 참고용 · 캡처가 어느 부분인지 맞히는 데 써요 · [k번호]는 요소 번호]' + secLines((kt && kt.sec) || [], 12000)); }
    } else if (m.k === 'page') {
      const kt = await fget(m.id + '-ktxt'), secs = (kt && kt.sec) || [];
      const pickImgs = async ns => { for (const x of ns) { if (imgs.length >= 8) break; const v = await fget(`${m.id}-im${x.n}`); if (v && v.img) { imgs.push(v.img); notes.push(`첨부 ${imgs.length}: 이미지 ${x.n + 1} (요소 [${x.k}])`); } } };
      if (kind === 'read' || kind === 'full') { L.push('\n[자료 전체 · [k번호]는 요소 번호]' + secLines(secs, 24000)); await pickImgs((m.io || []).slice(0, kind === 'read' ? 8 : 6)); }
      else if (sel && sel.ks) {
        const ks = new Set(sel.ks), lines = [], sti = new Set();
        secs.forEach((s, i) => s.lines.forEach(l => { const k = (/^\[(k\d+)\]/.exec(l) || [])[1]; if (ks.has(k)) { lines.push(l); sti.add(i); } }));
        L.push('\n[짚은 곳 · 사용자가 고른 요소]');
        lines.slice(0, 60).forEach(l => { const k = /^\[(k\d+)\]/.exec(l)[1], el = UB.doc && UB.doc.querySelector(`[data-k="${k}"]`), st = el ? ubStyle(el) : ''; L.push(l + (st ? `\n   (${st})` : '')); });
        [...sti].slice(0, 2).forEach(i => L.push(`\n[짚은 곳이 있는 구간 전체 · ${secs[i].name}]` + secLines([secs[i]], 5000)));
        const ns = []; UB.doc && sel.ks.forEach(k => { const el = UB.doc.querySelector(`[data-k="${k}"]`), im = el && (el.tagName === 'IMG' ? el : el.querySelector('img[src^="data:"]')); if (!im) return; const x = (m.io || []).find(q => q.k === k); if (x) ns.push(x); });
        await pickImgs(ns.slice(0, 4));
      } else L.push('\n[자료 전체 · 참고용]' + secLines(secs, 10000));
    } else if (m.k === 'pdf') {
      const v = await fget(m.id + '-pdf');
      if (v && v.pdf) { imgs.push(v.pdf); notes.push(`첨부 문서: ${m.name} (PDF${m.pages ? ` · ${m.pages}쪽` : ''})`); } else L.push('\n(PDF 사본이 이 기기에 없어 구간 요지만 참고해요)');
    } else if (m.k === 'doc') {
      const v = await fget(m.id + '-doc'); const tx = (v && v.text) || '';
      L.push(`\n[글 자료 전체 · ${m.name}${tx.length > 30000 ? ' · 길어서 앞부분만' : ''}]\n` + tx.slice(0, 30000));
    } else {
      const v = (await fget(m.id + '-full')) || (m.fid && await fget(m.fid + '-img'));
      if (v && v.img) {
        const im = new Image(); im.src = v.img; await im.decode().catch(() => { });
        if (sel && sel.r && im.naturalWidth) {
          imgs.push(enc(im, 1024, .8)); notes.push('첨부 1: 전체 이미지 (핀 x · y 는 이 이미지 기준)');
          const [x, y, w, h] = sel.r, W = im.naturalWidth, H = im.naturalHeight, sw = Math.max(1, w * W), sh = Math.max(1, h * H), s = Math.min(2, 1568 / Math.max(sw, sh)), c = document.createElement('canvas');
          c.width = Math.round(sw * s); c.height = Math.round(sh * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, x * W, y * H, sw, sh, 0, 0, c.width, c.height);
          imgs.push(c.toDataURL('image/jpeg', .86)); notes.push(`첨부 2: 짚은 영역을 크게 (전체 기준 가로 ${Math.round(x * 100)}–${Math.round((x + w) * 100)}%, 세로 ${Math.round(y * 100)}–${Math.round((y + h) * 100)}%)`);
        } else if (im.naturalWidth) { tiles(im).forEach((x, i, a) => { imgs.push(x.d); notes.push(`첨부 ${imgs.length}: 전체 이미지${a.length > 1 ? ` (긴 캡처를 위에서부터 자른 ${i + 1}/${a.length} · 핀은 자르기 전 전체 기준)` : ''}`); }); }
      }
    }
    L.push('\n[이번에 사용자가 한 말]\n' + (t.q || (kind === 'read' ? '(자료만 올림)' : kind === 'full' ? '전체를 훑어봐 주세요' : '(코멘트 없이 짚기만 함 · 짚은 곳을 보고 고칠 점을 제안해 주세요)')) + (t.sel ? `\n짚은 곳: ${t.sel.label}` : ''));
    if (notes.length) L.push('\n[첨부 이미지]\n' + notes.join('\n'));
    L.push('\n' + (kind === 'read' ? READQ : kind === 'full' ? FULLQ : PINQ) + (snaps && snaps.length ? '\n' + SNAPQ : ''));
    return { user: L.join('\n'), imgs };
  }
  async function ubAsk(kind, mid) {
    const p = P(), m = matOf(p, mid || UB.mid); if (!m) return;
    const q = UB.text.trim(), caps = kind === 'ask' ? UB.caps.slice() : [], sel = kind === 'ask' && !caps.length ? UB.sel : null;
    if (kind === 'ask' && !q && !sel && !caps.length) { toast('왼쪽에서 구간을 누르거나 영역을 끌어 짚고, 코멘트를 적어 주세요'); const i = $('.ub-ta'); i && i.focus(); return; }
    if (!aiReady()) { S.ui.aiNeed = 'pin'; render(); return; }
    if (S.ui.busy) { toast('AI가 다른 답을 만드는 중이에요. 끝난 뒤 보내 주세요.'); return; }
    const now = new Date(), t = { id: 'u' + now.getTime().toString(36), at: iso(now), tm: hm(now), q: kind === 'read' && mid ? '' : kind === 'read' ? q : q.slice(0, 4000), att: [], mat: m.id, bid: m.bid || '', kind }; if (kind !== 'read' && ubSc(bOf(p, m)) === 'all') t.all = true;
    if (sel) t.sel = ubSelOut(m, sel);
    const snaps = [];
    if (caps.length) {   // 표시를 구워 한 장씩: 대화에 남기고(사본 보관 설정을 따라요) AI에는 그 그림을
      t.snaps = [];
      for (const [i, c] of caps.entries()) {
        const cv = await ubBake(c), im = new Image(); im.src = cv.toDataURL('image/png'); await im.decode().catch(() => { }); snaps.push(im);
        let d = enc(im, 2400, .82); for (let qq = .74; kbOf(d) > 700 && qq > .4; qq -= .08) d = enc(im, 2000, qq);
        const key = `${m.id}-s${t.id}${i ? '-' + i : ''}`; t.snaps.push({ key, w: c.w, h: c.h, n: c.marks.length });
        mput(m, key, { v: 1, img: d }); m.snaps = (m.snaps || []).concat(key).slice(-80);
      }
      caps.forEach(c => { if (c.src.startsWith('blob:')) URL.revokeObjectURL(c.src); }); UB.caps = [];
    }
    const U = upOf(p); U.turns.push(t); if (U.turns.length > 120) U.turns = U.turns.slice(-120);
    if (kind !== 'read' || (q && !mid)) UB.text = '';
    UB.sel = null; UB.tab = 'talk'; UB.stick = true; S.ui.ubTurn = t.id; S.ui.aiNeed = null;
    const { user, imgs } = await ubPrompt(p, m, t, sel, kind, snaps);
    UP.retry = { tid: t.id, user, imgs, kind: kind === 'read' ? 'read' : 'pin' };
    ubRun(p.id, m.id, t.id, user, imgs, UP.retry.kind);
  }
  function ubRun(pid, mid, tid, user, imgs, kind) {
    runAI(kind, { id: mid }, user, x => {
      const p = S.projects.find(q => q.id === pid), m = matOf(p, mid), t = p && upOf(p).turns.find(z => z.id === tid); if (!t || !m) return;
      const r = x.r || {}, F = r.file || {};
      const B = bOf(p, m), sn = snapsOf(t).length, pins = (r.pins || []).slice(0, 6).map((q, i) => ({ n: +q.n || i + 1, k: sn ? (/^c\d+$/.test(q.k || '') && +q.k.slice(1) <= sn ? q.k : 'c1') : /^k\d+$/.test(q.k || '') ? q.k : '', x: +q.x, y: +q.y, note: String(q.note || '').slice(0, 200) })).filter(q => m.k === 'page' && !sn ? q.k : (m.k === 'pdf' || m.k === 'doc') && !sn ? false : q.x >= 0 && q.y >= 0 && q.x <= 1 && q.y <= 1);
      t.a = { at: x.at, model: x.model, usd: x.usd, reply: String(r.reply || ''), pins, todo: (r.todo || []).slice(0, 3), ins: (r.ins || []).slice(0, 2), mem: r.mem || '' };
      const K = B || m, kn = (r.know || []).map(s => String(s).trim()).filter(s => s && !(K.know || []).some(y => y.text === s)).slice(0, 6);
      if (kn.length) { K.know = (K.know || []).concat(kn.map((s, i) => ({ id: 'n' + Date.now().toString(36) + i, at: x.at, text: s.slice(0, 200), by: 'ai', mat: t.all ? '' : mid }))).slice(-40); t.a.know = kn.length; }
      if ((r.sections || []).length) {   // 페이지는 실제 구간(순서 · 첫 요소)을 그대로 두고 요지만 붙여요 · 캡처는 AI가 본 영역 그대로
        const rs = r.sections.slice(0, 20).map(s => ({ name: String(s.name || '').slice(0, 60), gist: String(s.gist || '').slice(0, 120) }));
        if (m.k === 'page' && (m.sec || []).length) m.sec.forEach((s, i) => { const hit = rs.find(x => x.name && (s.name.includes(x.name) || x.name.includes(s.name))) || (rs.length === m.sec.length ? rs[i] : null); if (hit) s.gist = hit.gist; });
        else m.sec = rs.map(x => ({ name: x.name, gist: x.gist, first: '' }));
      }
      if (r.mem) { const U = upOf(p); U.mem = U.mem.concat({ id: 'm' + Date.now().toString(36), at: x.at, text: r.mem }).slice(-30); }
      const f = m.fid && fileOf(p, m.fid); if (f && F.what && (kind === 'read' || !f.ai)) f.ai = { at: x.at, model: x.model, what: F.what, fit: F.fit || '', gap: F.gap || [], line: F.line || F.what.slice(0, 30) };
      if (kind === 'read') m.read = true;
      if (UP.retry && UP.retry.tid === tid) UP.retry = null;
      setTimeout(ubReadNext, 400);
      S.ui.ubTurn = tid; UB.stick = true;
    }, imgs.length ? imgs : null);
  }
  function ubEst(kind) {
    const p = P(), m = matOf(p, UB.mid); if (!m) return '';
    const c = aiCfg(), pv = c.provider === 'gpt' ? 'gpt' : 'claude', model = (c.model || '').trim() || DEFM[pv];
    let ch = ctxLite(p).length + knowCtx(p, m).length + 1400, tk = 0;
    upOf(p).turns.filter(x => inB(x, bOf(p, m)) && x.a).slice(-6).forEach(x => { ch += (x.q || '').length + Math.min(500, x.a.reply.length) + 120; });
    if (kind === 'ask' && UB.caps.length) { UB.caps.forEach(c => { tk += 1600 * Math.min(UB.caps.length > 2 ? 2 : 4, Math.max(1, Math.ceil(c.h * Math.min(1, 1200 / c.w) / 1500))); }); if (m.k === 'page') ch += 12000; }
    else if (m.k === 'page') { if (kind === 'full') { ch += 24000; tk += 6 * 1600; } else if (UB.sel) ch += 5000 + UB.sel.ks.length * 160; else ch += 10000; }
    else tk += kind === 'full' || !UB.sel ? 1600 : 2400;
    const usd = window.DAYAI ? DAYAI.usdOf(model, { in: Math.round(ch / 1.3) + tk, out: 2500 }) : null;
    return usd != null ? '약 ' + wonOf(usd) : '';
  }
  /* 작업판 화면 */
  // 묶음에서 아직 안 읽은 자료를 차례로 읽어요 (한 번에 하나씩)
  function ubReadAll(ids) { UB.rq = ids.slice(); ubReadNext(); }
  function ubReadNext() {
    if (!(UB.rq || []).length) return; if (!aiReady()) { UB.rq = []; S.ui.aiNeed = 'pin'; render(); return; }
    if (S.ui.busy) { setTimeout(ubReadNext, 700); return; }
    const id = UB.rq.shift(), m = matOf(P(), id); if (!m || m.read) { ubReadNext(); return; }
    ubAsk('read', id);
  }
  function ubOpen(mid, tid) {
    const p = P(), m = matOf(p, mid); if (!m) { toast('자료를 찾지 못했어요'); return; }
    const B = bOf(p, m); if (B) B.cur = mid;
    S.ui.board = mid; UB.mid = mid; UB.scope = 'all'; UB.sel = null; UB.hov = null; UB.sy = 0; UB.doc = null; UB.tab = 'talk'; UB.stick = true; ubCapsClear();
    S.ui.ubTurn = tid || ((upOf(p).turns.filter(t => t.mat === mid && t.a && (t.a.pins || []).length).pop() || {}).id || null); UB.bid = B ? B.id : null;
    ubBuild();
  }
  function ubSwitch(mid) {
    const p = P(), m = matOf(p, mid); if (!m || mid === UB.mid) return; const B = bOf(p, m); if (B) B.cur = mid;
    UB.mid = mid; S.ui.board = mid; UB.sel = null; UB.hov = null; UB.sy = 0; UB.doc = null; UB.stick = UB.scope === mid; ubBuild(); save();
  }
  function ubClose() { S.ui.board = null; UB.mid = null; UB.doc = null; ubCapsClear(); UB.load++; const el = $('#ub'); if (el) el.remove(); if (!FS.view && !FS.draft) document.body.classList.remove('wf-open'); render(); }
  function ubSync() {
    if (!S.ui.board) { if ($('#ub')) { $('#ub').remove(); if (!FS.view && !FS.draft) document.body.classList.remove('wf-open'); } return; }
    if (!$('#ub') || UB.mid !== S.ui.board) { if (UB.mid !== S.ui.board) { UB.mid = S.ui.board; } ubBuild(); return; }
    ubHead(); ubSide(); ubMarks(); ubModal();
  }
  function ubHead() {
    const p = P(), m = matOf(p, UB.mid), h = $('#ub .ub-h'); if (!m || !h) return;
    const B = bOf(p, m), n = upOf(p).turns.filter(t => inB(t, B) || t.mat === m.id).length, keep = m.keep || 'cloud';
    h.innerHTML = `<span class="ub-ic">${BI.files}</span><input class="ub-title" data-ub="title" value="${esc(B ? B.title : m.name)}" maxlength="60" aria-label="묶음 제목" style="width:${Math.min(420, 28 + [...(B ? B.title : m.name)].reduce((w, c) => w + (c.charCodeAt(0) > 255 ? 15 : 8.5), 0))}px"><span class="ub-meta num">${B && B.mats.length > 1 ? `자료 ${B.mats.length} · ` : ''}대화 ${n}</span>
      <div class="ub-hr">${m.k === 'page' ? `<div class="seg fl-seg ub-dev" role="group" aria-label="화면 폭">${[[1280, 'PC'], [390, '모바일']].map(([w, t]) => `<button type="button" data-act="ub-dev" data-v="${w}" aria-pressed="${UB.W === w}">${t}</button>`).join('')}</div>` : ''}
        <label class="ub-keep" title="${esc(KEEP[keep][1])}"><span>사본</span><select data-ub="keep">${Object.entries(KEEP).map(([k, v]) => `<option value="${k}"${k === keep ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>${I.chD}</label>
        <button type="button" class="ib" data-act="ub-x" aria-label="작업판 닫기">${I.x}</button></div>`;
  }
  function ubBuild() {
    const p = P(), m = matOf(p, UB.mid); if (!m) { S.ui.board = null; return; }
    let el = $('#ub'); if (!el) { el = document.createElement('div'); el.id = 'ub'; el.className = 'ub'; document.body.append(el); }
    document.body.classList.add('wf-open');
    el.innerHTML = `<div class="ub-box" role="dialog" aria-label="작업판 · ${esc(m.name)}"><div class="ub-h"></div>
      <div class="ub-b"><div class="ub-v">${m.k === 'page' ? '<div class="ub-secs"></div>' : `<div class="ub-vh">${fic(m.k)}<b>${esc(m.name)}</b><span class="num">${matMeta(m)}</span>${m.k === 'pdf' ? '<button type="button" class="ub-lx" data-act="ub-pdfw">새 창에서 열기</button>' : ''}</div>`}<div class="ub-pane${m.k === 'img' || m.k === 'doc' ? ' is-img' : m.k === 'pdf' ? ' is-pdf' : ''}"><div class="ub-stage"><p class="ub-wait">자료를 불러오는 중이에요</p></div></div>
        <div class="ub-tip"><label class="ub-capb">${I.img}<span>캡처 올리기</span><input type="file" accept="image/*" data-ub-cap hidden></label>${m.k === 'img' ? `<button type="button" class="ub-capb" data-act="ub-pen">${VI.pen}<span>이 이미지에 펜으로</span></button>` : ''}
          <p>${m.k === 'page' ? '⌘V로 캡처를 붙여 펜으로 표시하거나, 요소를 눌러 바로 짚어요 · 끌면 영역 · 휠로 위아래' : m.k === 'img' ? '⌘V로 캡처를 붙여 펜으로 표시하거나, 이미지 위를 끌어 영역을 짚어요' : m.k === 'pdf' ? '보고 싶은 쪽을 캡처해 ⌘V로 붙이면 펜으로 표시해 물어볼 수 있어요 · 그냥 물어도 PDF 전체를 보고 답해요' : '글 전체를 AI가 함께 읽어요 · 고칠 부분을 적어 물어보세요'}</p></div></div>
        <aside class="ub-s"></aside></div></div>`;
    ubHead(); ubSide(); ubLoad(m);
  }
  // v222: 묶음 썸네일 · 자료 안의 그림을 먼저(이미지 자료 → zip 페이지 첫 화면 캡처 → zip 안 가장 큰 그림), 없으면 아이콘
  const TH = { q: [], run: false, W: 1280, H: 960, tried: new Set() };
  function thQueue(p) {
    ((p.up && p.up.bundles) || []).forEach(B => { if (B.th === 0 && B.thv !== 2) { delete B.th; B.thv = 2; }   // v228: 예전에 '그림 없음'으로 끝난 묶음도 한 번 더
      if (B.th === undefined && !TH.tried.has(B.id) && !TH.q.some(x => x.B === B)) TH.q.push({ p, B }); });
    if (!TH.run) thNext();
  }
  async function thNext() {
    const j = TH.q.shift(); if (!j) { TH.run = false; return; } TH.run = true;
    try { await bThumb(j.p, j.B); } catch (e) { }
    setTimeout(thNext, 200);
  }
  const thFit = src => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 960; c.height = 720; const x = c.getContext('2d'), s = Math.max(960 / im.naturalWidth, 720 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; x.fillStyle = '#fff'; x.fillRect(0, 0, 960, 720); x.imageSmoothingQuality = 'high'; x.drawImage(im, (960 - w) / 2, 0, w, h); try { let d = c.toDataURL('image/webp', .8); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .82); ok(d); } catch (e) { ok(''); } }; im.onerror = () => ok(''); im.src = src; });
  // 캡처가 하얗게(또는 한 색으로)만 나오면 실패로 봐요 (일부 브라우저는 그림 속 페이지를 그리지 않아요)
  const thBlank = d => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 32; c.height = 24; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 32, 24); try { const a = x.getImageData(0, 0, 32, 24).data; let mn = 765, mx = 0; for (let i = 0; i < a.length; i += 4) { const v = a[i] + a[i + 1] + a[i + 2]; if (v < mn) mn = v; if (v > mx) mx = v; } ok(mx - mn < 30); } catch (e) { ok(false); } }; im.onerror = () => ok(true); im.src = d; });
  // zip 페이지 첫 화면(PC 1280 폭)을 그림으로: 숨은 판에 띄워 SVG로 옮겨 그려요 (안 되는 브라우저는 다음 방법으로)
  function pageShot(html) {
    return new Promise(ok => {
      const fr = document.createElement('iframe'); let done = false; const fin = d => { if (done) return; done = true; fr.remove(); ok(d || ''); };
      fr.setAttribute('sandbox', 'allow-same-origin'); fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
      fr.style.cssText = `position:fixed;left:-${TH.W + 200}px;top:0;width:${TH.W}px;height:${TH.H}px;border:0;visibility:hidden;pointer-events:none`;
      fr.addEventListener('load', () => setTimeout(async () => {
        try {
          const d = fr.contentDocument, st = d.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}html,body{overflow:hidden!important}'; (d.head || d.documentElement).append(st);
          d.querySelectorAll('script,link,iframe,noscript').forEach(x => x.remove());
          d.querySelectorAll('video').forEach(v => { const im = d.createElement('div'); im.style.cssText = `width:${v.offsetWidth}px;height:${v.offsetHeight}px;background:#222 ${v.poster ? `url("${v.poster}") center/cover` : ''}`; v.replaceWith(im); });
          const x = new XMLSerializer().serializeToString(d.documentElement);
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TH.W}" height="${TH.H}"><foreignObject x="0" y="0" width="${TH.W}" height="${TH.H}">${x}</foreignObject></svg>`;
          const out = await thFit('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); fin(out && !(await thBlank(out)) ? out : '');   // blob 주소는 그림판을 잠가서(taint) data 주소로
        } catch (e) { fin(''); }
      }, 900));
      setTimeout(() => fin(''), 8000);
      document.body.append(fr); fr.srcdoc = html;
    });
  }
  async function bThumb(p, B) {
    TH.tried.add(B.id); const ms = B.mats.map(id => matOf(p, id)).filter(m => m && m.keep !== 'none'); let d = '', src = null, miss = false;
    for (const m of ms.filter(m => m.k === 'img')) { const v = (await fget(m.id + '-full')) || (m.fid && await fget(m.fid + '-img')); if (!v || !v.img) { miss = true; continue; } if ((d = await thFit(v.img))) { src = m; break; } }
    if (!d) for (const m of ms.filter(m => m.k === 'page')) {
      const h = await fget(m.id + '-html'); if (!h || !h.html) { miss = true; continue; }
      const ims = await Promise.all(Array.from({ length: m.nv || 0 }, (_, i) => fget(`${m.id}-im${i}`)));
      d = await pageShot(h.html.replace(/dbd:(\d+)/g, (x, n) => (ims[+n] && ims[+n].img) || 'data:,'));
      if (!d) { const big = ims.filter(v => v && v.img).sort((a, b) => b.img.length - a.img.length)[0]; if (big) d = await thFit(big.img); }
      if (d) { src = m; break; }
    }
    if (!(p.up.bundles || []).includes(B)) return;
    if (!d) { if (!miss) { B.th = 0; save(); } return; }   // 사본을 아직 못 받았으면 다음에 다시
    await mput(src, B.id + '-th', { v: 1, img: d }); B.th = 1; B.thm = src.id; save(); render();
  }
  // v228: 대화 영역을 '전체 › 자료별' 탭으로 · 전체 = 묶음의 모든 대화, 자료 탭 = 그 자료의 대화 · 이해 노트만
  const ubSc = B => B && B.mats.length > 1 && UB.scope && UB.scope !== 'all' && B.mats.includes(UB.scope) ? UB.scope : B && B.mats.length > 1 ? 'all' : null;
  // v228: 자료를 넣을 때 파일마다 설명(선택) · 비워 둬도 바로 올라가요 · AI가 읽을 때 함께 봐요
  const stKind = f => /\.zip$/i.test(f.name || '') || /zip/.test(f.type) ? 'page' : /^image\//.test(f.type) || IMG_EXT.test(f.name || '') ? 'img' : /\.pdf$/i.test(f.name || '') || f.type === 'application/pdf' ? 'pdf' : 'doc';
  const ubStageH = () => `<div class="ub-stg">${UB.stage.map((x, i) => `<div class="ub-sr">${fic(stKind(x.f), 'is-mc')}<span class="ub-sm"><b>${esc(x.f.name || '자료')}</b><input class="ub-sd" data-i="${i}" value="${esc(x.desc)}" maxlength="200" placeholder="설명 (선택) · 무엇인지, 무엇을 봐 주면 좋을지" aria-label="${esc(x.f.name || '자료')} 설명"></span><button type="button" class="ub-mx" data-act="ub-stg-x" data-i="${i}" title="빼기" aria-label="빼기">${I.x}</button></div>`).join('')}
    <div class="ub-sf"><small>설명은 AI가 자료를 읽을 때 함께 봐요</small><button type="button" class="btn btn--line btn--sm" data-act="ub-stg-no">취소</button><button type="button" class="btn btn--primary btn--sm" data-act="ub-stg-go">올리기${UB.stage.length > 1 ? ` ${UB.stage.length}개` : ''}</button></div></div>`;
  function ubStage(files) { if (!files.length) return; UB.stage = (UB.stage || []).concat(files.map(f => ({ f, desc: '' }))).slice(0, 6); ubSide(); setTimeout(() => { const el = $('#ub .ub-sd'); if (el) el.focus({ preventScroll: true }); }, 0); }
  function ubStageGo() { const st = UB.stage || []; UB.stage = null; if (st.length) ubAdd(st.map(x => x.f), st.map(x => x.desc.trim())); else ubSide(); }
  function ubDescSave(mid, v) { const p = P(), m = matOf(p, mid); UB.dEdit = null; if (m && v != null) { v = v.trim().slice(0, 200); if (v) m.desc = v; else delete m.desc; save(); } ubSide(); }
  // v221: 자료를 새 창에서 · 자료 지우기(7초 안에 되돌리기)
  async function ubPop(mid) {
    const p = P(), m = matOf(p, mid); if (!m) return;
    const w = window.open('', '_blank'); if (!w) { toast('팝업이 막혀 있어요 · 브라우저에서 이 사이트 팝업을 허용해 주세요'); return; }
    const go = (data, type) => { const u = URL.createObjectURL(new Blob([data], { type })); w.location.href = u; setTimeout(() => URL.revokeObjectURL(u), 60000); };
    const miss = t => { w.document.title = m.name; w.document.body.innerHTML = `<p style="font:14px sans-serif;padding:24px">${esc(t)}</p>`; };
    try {
      if (m.k === 'pdf') { const v = await fget(m.id + '-pdf'); if (!v || !v.pdf) return miss('이 기기에 PDF 사본이 없어요'); const bin = atob(v.pdf.slice(v.pdf.indexOf(',') + 1)), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); go(u8, 'application/pdf'); }
      else if (m.k === 'doc') { const v = await fget(m.id + '-doc'); if (!v) return miss('글을 아직 받지 못했어요'); go(m.md ? `<!doctype html><meta charset="utf-8"><title>${esc(m.name)}</title><style>body{max-width:760px;margin:40px auto;padding:0 24px;font:15px/1.7 -apple-system,'Pretendard',sans-serif;color:#18181b}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:6px 10px}blockquote{margin:0;padding-left:14px;border-left:3px solid #ddd;color:#555}pre{background:#f4f4f5;padding:12px;overflow:auto}</style>${mdDoc(v.text || '')}` : v.text || '', m.md ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8'); }
      else if (m.k === 'page') { const h = await fget(m.id + '-html'); if (!h || !h.html) return miss('이 기기에 페이지 사본이 없어요'); const ims = await Promise.all(Array.from({ length: m.nv || 0 }, (_, i) => fget(`${m.id}-im${i}`))); go(h.html.replace(/dbd:(\d+)/g, (x, n) => (ims[+n] && ims[+n].img) || 'data:,'), 'text/html;charset=utf-8'); }
      else { const v = (await fget(m.id + '-full')) || (m.fid && await fget(m.fid + '-img')); if (!v || !v.img) return miss('이미지를 아직 받지 못했어요'); const r = await fetch(v.img); go(await r.blob(), (v.img.match(/^data:([^;,]+)/) || [])[1] || 'image/jpeg'); }
    } catch (e) { miss('열지 못했어요 · ' + (e.message || e)); }
  }
  function ubDel(mid) {
    const p = P(), U = upOf(p), m = matOf(p, mid); if (!m) return; const B = bOf(p, m);
    if (UB.del) ubDelGo();   // 앞서 지운 것은 이제 정리
    const last = !B || B.mats.length <= 1;
    UB.del = { p, m, bid: B && B.id, bi: B ? B.mats.indexOf(mid) : -1, mi: U.mats.indexOf(m), B: last ? B : null, Bi: last && B ? U.bundles.indexOf(B) : -1, cur: B && B.cur };
    U.mats = U.mats.filter(x => x !== m);
    if (B && B.thm === mid) { delete B.th; delete B.thm; fdel(B.id + '-th'); }
    if (last) { if (B) U.bundles = U.bundles.filter(x => x !== B); ubClose(); }
    else { B.mats = B.mats.filter(x => x !== mid); if (B.cur === mid || UB.mid === mid) { const nx = B.mats[Math.max(0, UB.del.bi - 1)]; B.cur = nx; if (UB.mid === mid) { UB.mid = null; ubOpen(nx); } } else ubSide(); }
    save(); render(); clearTimeout(UB.delT); UB.delT = setTimeout(ubDelGo, 7500);
    toastUndo(last ? `‘${m.name}’ 자료와 묶음을 지웠어요` : `‘${m.name}’ 자료를 지웠어요`, 'ub-mdel-u');
  }
  function ubDelGo() { const d = UB.del; UB.del = null; clearTimeout(UB.delT); if (d) mkeys(d.m).forEach(k => fdel(k)); }
  function ubDelUndo() {
    const d = UB.del; if (!d) return; UB.del = null; clearTimeout(UB.delT); const U = upOf(d.p);
    U.mats.splice(Math.max(0, Math.min(d.mi, U.mats.length)), 0, d.m);
    if (d.B) { U.bundles.splice(Math.max(0, Math.min(d.Bi, U.bundles.length)), 0, d.B); }
    else { const B = (U.bundles || []).find(x => x.id === d.bid); if (B) { B.mats.splice(Math.max(0, Math.min(d.bi, B.mats.length)), 0, d.m.id); } }
    save(); render(); if (S.ui.board) ubSide(); toast('자료를 되살렸어요');
  }
  async function ubLoad(m) {
    const tok = ++UB.load, st = $('#ub .ub-stage'); if (!st) return;
    if (m.k === 'page') {
      const h = await fget(m.id + '-html'); if (tok !== UB.load) return;
      if (!h || !h.html) { const keep = m.keep || 'cloud'; st.innerHTML = `<div class="ub-miss">${m.fid ? `<img data-fid="${m.fid}-img" alt="">` : ''}<p>${keep === 'none' ? '사본을 남기지 않은 자료라 페이지를 띄울 수 없어요. 짚고 싶은 부분을 캡처해 올려 주세요.' : keep === 'local' ? '이 자료의 사본은 올린 기기에만 있어요. 그 기기에서 열거나, 짚을 부분을 캡처해 올려 주세요.' : '페이지 사본을 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.'}</p></div>`; setTimeout(hydrate, 0); return; }
      const ims = await Promise.all(Array.from({ length: m.nv || 0 }, (_, i) => fget(`${m.id}-im${i}`))); if (tok !== UB.load) return;
      const html = h.html.replace(/dbd:(\d+)/g, (s, n) => (ims[+n] && ims[+n].img) || 'data:,');
      st.innerHTML = `<iframe class="ub-fr" sandbox="allow-same-origin" referrerpolicy="no-referrer" tabindex="-1" title="${esc(m.name)}"></iframe><div class="ub-ov" data-ubov="1"></div><i class="ub-sb"><s></s></i>`;
      const fr = st.querySelector('iframe');
      fr.addEventListener('load', () => { if (tok !== UB.load) return; UB.doc = fr.contentDocument; ubTame(UB.doc, m); ubFit(); ubSecs(); setTimeout(() => { if (tok === UB.load) ubFit(); }, 600); });
      ubFit(); fr.srcdoc = html;
    } else if (m.k === 'pdf') {
      const v = await fget(m.id + '-pdf'); if (tok !== UB.load) return;
      if (!v || !v.pdf) { st.innerHTML = `<div class="ub-miss"><p>${m.keep === 'local' ? 'PDF가 커서 올린 기기에만 보관했어요. 그 기기에서 열어 주세요.' : m.keep === 'none' ? '사본을 남기지 않은 PDF예요. 다시 올려 주세요.' : 'PDF를 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.'}</p></div>`; return; }
      if (UB.pdfu) URL.revokeObjectURL(UB.pdfu);
      const bin = atob(v.pdf.slice(v.pdf.indexOf(',') + 1)), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      UB.pdfu = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
      st.innerHTML = `<iframe class="ub-pdf" src="${UB.pdfu}#view=FitH" title="${esc(m.name)}"></iframe>`; UB.doc = null;
    } else if (m.k === 'doc') {
      const v = await fget(m.id + '-doc'); if (tok !== UB.load) return;
      st.innerHTML = v ? `<article class="ub-doc">${m.md ? mdDoc(v.text || '') : `<pre>${esc(v.text || '')}</pre>`}</article>` : '<div class="ub-miss"><p>글을 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>'; UB.doc = null;
    } else {
      const v = (await fget(m.id + '-full')) || (m.fid && await fget(m.fid + '-img')); if (tok !== UB.load) return;
      if (!v || !v.img) { st.innerHTML = '<div class="ub-miss"><p>이미지를 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>'; return; }
      st.innerHTML = `<div class="ub-imw"><img src="${v.img}" alt=""><div class="ub-ov" data-ubov="1"></div></div>`;
      UB.doc = null; ubMarks();
    }
  }
  // 판에 띄운 사본을 가볍게: 흐림 효과 · 애니메이션 · 전환을 끄고(끝 모습으로), 따라붙는 머리글은 제자리에
  //   (스크립트가 없어 머리글이 본문 위를 계속 덮고, 흐림 · 무한 애니메이션이 스크롤마다 다시 그려져 버벅였어요)
  function ubTame(d, m) {
    try {
      const st = d.createElement('style'); st.textContent = '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;transition:none!important;animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important;caret-color:transparent}';
      (d.head || d.documentElement).append(st);
      const w = d.defaultView; d.querySelectorAll('body *').forEach(el => { if (w.getComputedStyle(el).position === 'sticky') el.style.position = 'relative'; });
      d.querySelectorAll('video').forEach(v => { v.removeAttribute('autoplay'); try { v.pause(); } catch (e) { } });
      // 예전에 만든 구간 이름의 붙은 글자(제목 속 줄바꿈)를 바로잡아요
      let ch = false; (m.sec || []).forEach((x, i) => { const sec = d.querySelector(`[data-sec="${i}"]`), h = sec && sec.querySelector('h1,h2,h3'), n = h && hText(h).slice(0, 60); if (n && n !== x.name && n.replace(/\s/g, '') === x.name.replace(/\s/g, '')) { x.name = n; ch = true; } });
      if (ch) save();
    } catch (e) { }
  }
  const visOk = el => { try { if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); const cs = el.ownerDocument.defaultView.getComputedStyle(el); return cs.visibility !== 'hidden' && +cs.opacity > 0; } catch (e) { return true; } };
  function ubSecs() {
    const p = P(), m = matOf(p, UB.mid), el = $('#ub .ub-secs'); if (!m || !el) return;
    const on = UB.sel && UB.sel.sec;
    el.innerHTML = (m.sec || []).map((s, i) => `<button type="button" data-act="ub-sec" data-i="${i}" aria-pressed="${on === i}" aria-label="${esc(s.name)}"><span class="num">${i + 1}</span><span class="ub-sn">${esc(s.name)}</span></button>`).join('');
  }
  function ubFit() {
    const pane = $('#ub .ub-pane'), st = $('#ub .ub-stage'), fr = $('#ub .ub-fr'); if (!pane || !st || !fr) return;
    const pw = pane.clientWidth - 32, ph = pane.clientHeight, W = UB.W, sc = Math.min(1, pw / W), hv = Math.round(ph / sc);
    UB.sc = sc; UB.hv = hv;
    Object.assign(fr.style, { width: W + 'px', height: hv + 'px', transform: `scale(${sc})` });
    st.style.width = Math.round(W * sc) + 'px'; st.style.height = ph + 'px';
    const d = UB.doc; UB.max = d && d.documentElement ? Math.max(0, d.documentElement.scrollHeight - hv) : 0;
    ubScroll(UB.sy);
  }
  function ubScroll(y) {
    UB.sy = Math.max(0, Math.min(UB.max, y)); const fr = $('#ub .ub-fr'); try { fr && fr.contentWindow && fr.contentWindow.scrollTo(0, UB.sy); } catch (e) { }
    const sb = $('#ub .ub-sb s'); if (sb) { const tot = UB.max + UB.hv, hgt = Math.max(8, UB.hv / tot * 100); sb.style.height = hgt + '%'; sb.style.top = (UB.max ? UB.sy / UB.max * (100 - hgt) : 0) + '%'; sb.parentElement.style.opacity = UB.max ? '' : '0'; }
    ubMarks();
  }
  const ubEl = k => UB.doc && UB.doc.querySelector(`[data-k="${k}"]`);
  function ubTo(el) { if (!el || !UB.doc) return; const r = el.getBoundingClientRect(); ubScroll(UB.sy + r.top - UB.hv * 0.28); }
  // 판 위 표시: 올린 요소 테두리 · 고른 것 · 끄는 영역 · 핀
  function ubMarks() {
    const ov = $('#ub .ub-ov'); if (!ov) return;
    const p = P(), m = matOf(p, UB.mid); if (!m) return;
    const t = S.ui.ubTurn && upOf(p).turns.find(x => x.id === S.ui.ubTurn), pins = (t && !snapsOf(t).length && t.a && t.a.pins) || [];
    let h = '';
    if (m.k === 'page') {
      const sc = UB.sc, box = (r, c) => `<i class="${c}" style="left:${r.left * sc}px;top:${r.top * sc}px;width:${r.width * sc}px;height:${r.height * sc}px"></i>`;
      if (UB.hov && !UB.drag) { const e = ubEl(UB.hov); if (e) h += box(e.getBoundingClientRect(), 'ub-hov'); }
      if (UB.sel && UB.sel.ks) UB.sel.ks.forEach(k => { const e = ubEl(k); if (e) h += box(e.getBoundingClientRect(), 'ub-sel'); });
      pins.forEach(q => { const e = ubEl(q.k); if (!e) return; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > UB.hv) return;
        h += `<i class="ub-pbox" style="left:${r.left * sc}px;top:${r.top * sc}px;width:${r.width * sc}px;height:${r.height * sc}px"></i><button type="button" class="ub-pin" data-act="ub-pin" data-t="${t.id}" data-n="${q.n}" style="left:${Math.max(10, r.left * sc)}px;top:${Math.max(10, r.top * sc)}px" title="${esc(q.note)}">${q.n}</button>`; });
    } else {
      const pc = v => (v * 100).toFixed(3) + '%';
      if (UB.sel && UB.sel.r) { const [x, y, w, hh] = UB.sel.r; h += `<i class="ub-sel" style="left:${pc(x)};top:${pc(y)};width:${pc(w)};height:${pc(hh)}"></i>`; }
      pins.forEach(q => { h += `<button type="button" class="ub-pin" data-act="ub-pin" data-t="${t.id}" data-n="${q.n}" style="left:${pc(q.x)};top:${pc(q.y)}" title="${esc(q.note)}">${q.n}</button>`; });
    }
    if (UB.drag && UB.drag.on) { const d = UB.drag, x = Math.min(d.x0, d.x), y = Math.min(d.y0, d.y); h += `<i class="ub-rect" style="left:${x}px;top:${y}px;width:${Math.abs(d.x - d.x0)}px;height:${Math.abs(d.y - d.y0)}px"></i>`; }
    if (ov.__h !== h) { ov.innerHTML = h; ov.__h = h; }
  }
  const PN = n => `<span class="ub-pn">${n}</span>`;
  function ubMd(s, tid) { return upMd(s).replace(/\[(\d)\]/g, (x, n) => `<button type="button" class="ub-pn" data-act="ub-pin" data-t="${tid}" data-n="${n}">${n}</button>`); }
  function ubTurnH(p, m, t, last) {
    const run = last && !t.a && (busy('pin' + t.mat) || busy('read' + t.mat)), err = last && !t.a && !run && S.ui.aiErr && (S.ui.aiErr.kind === 'pin' || S.ui.aiErr.kind === 'read') ? S.ui.aiErr.m : '';
    const A = t.a, made = (A && A.made) || {}, on = S.ui.ubTurn === t.id;
    const B = bOf(p, m), mt = B && B.mats.length > 1 && ubSc(B) === 'all' && matOf(p, t.mat), mtag = mt && t.all ? `<span class="ub-mtag is-all">${BI.files}<span>자료 전체</span></span>` : mt ? `<button type="button" class="ub-mtag${t.mat === m.id ? ' is-on' : ''}" data-act="ub-mat" data-id="${mt.id}">${fic(mt.k)}<span>${esc(mt.name)}</span></button>` : '';
    const me = t.kind === 'read' ? `<div class="ub-me">${mtag}<span class="ub-tag">${I.up}${mt ? '읽기' : '올림'}</span>${t.q ? `<p>${esc(t.q).replace(/\n/g, '<br>')}</p>` : '<p class="ub-dim">자료를 올렸어요</p>'}</div>`
      : `<div class="ub-me">${mtag}${t.kind === 'full' ? `<span class="ub-tag">${I.spark}전체 훑어보기</span>` : ''}${t.sel ? `<button type="button" class="ub-chip" data-act="ub-resel" data-t="${t.id}" title="짚은 곳 다시 보기">${esc(t.sel.label)}</button>` : ''}${snapsOf(t).length ? `<div class="ub-snaps">${snapsOf(t).map((x, i) => `<button type="button" class="ub-snap" data-act="ub-snap" data-t="${t.id}" data-i="${i}" title="캡처 크게 보기"><img data-fid="${x.key}" alt="캡처 ${i + 1}">${x.n ? `<i class="num">${x.n}</i>` : ''}</button>`).join('')}</div>` : ''}${t.q ? `<p>${esc(t.q).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
    const body = A ? `<div class="up-md">${ubMd(A.reply, t.id)}</div>
        ${(A.pins || []).length ? `<ol class="ub-pins">${A.pins.map(q => `<li><button type="button" data-act="ub-pin" data-t="${t.id}" data-n="${q.n}">${PN(q.n)}<span>${esc(q.note)}</span></button></li>`).join('')}</ol>` : ''}
        ${A.todo.length || A.ins.length ? `<div class="up-next">${A.todo.map((x, i) => `<div class="up-nx"><span class="up-nk">업무</span><p><b>${esc(x.title)}</b>${x.why ? `<small>${esc(x.why)}</small>` : ''}</p>${made['t' + i] ? '<em>업무로 만듦</em>' : `<button type="button" class="ai-mk" data-act="up-task" data-t="${t.id}" data-i="${i}">${I.up}업무로</button>`}</div>`).join('')}
          ${A.ins.map((x, i) => `<div class="up-nx"><span class="up-nk is-ins">인사이트</span><p>${esc(x)}</p>${made['i' + i] ? '<em>인사이트로 남김</em>' : `<button type="button" class="ai-mk" data-act="up-ins" data-t="${t.id}" data-i="${i}">${I.ins}인사이트로</button>`}</div>`).join('')}</div>` : ''}
        ${A.know ? `<button type="button" class="ub-kn" data-act="ub-tab" data-v="know">${I.spark}이해 노트에 ${A.know}줄 더했어요</button>` : ''}
        <div class="ai-f"><span>${mdw(A.at)} ${t.tm} · ${esc(A.model)}${A.usd != null ? ' · 약 ' + wonOf(A.usd) : ''}</span></div>`
      : run ? `<p class="ai-run"><i></i>${t.kind === 'read' ? '자료를 읽는 중' : '보는 중'} · <b class="ai-clock">${Math.round((Date.now() - BUSYT.at) / 1000)}초</b> · 보통 ${aiEta(t.kind === 'read' ? 'read' : 'pin')}</p>`
      : `<p class="ai-err">${esc(err || '답을 받지 못했어요')}</p><div class="up-re">${UP.retry && UP.retry.tid === t.id ? '<button type="button" class="aid-btn is-on" data-act="ub-retry">다시 보내기</button>' : ''}<button type="button" class="aid-btn" data-act="up-drop" data-t="${t.id}">이 대화 지우기</button></div>`;
    return `<article class="ub-t${on ? ' is-on' : ''}" data-t="${t.id}">${me}<div class="ub-ai" ${A && (A.pins || []).length ? `data-act="ub-turn" data-t="${t.id}"` : ''}><span class="up-who is-ai">${I.spark}</span><div class="up-ab">${body}</div></div></article>`;
  }
  function ubSide() {
    const s = $('#ub .ub-s'), p = P(), m = matOf(p, UB.mid); if (!s || !m) return;
    const f = ubFocus(), list = s.querySelector('.ub-list'), keepY = list && !UB.stick ? list.scrollTop : null;
    const B = bOf(p, m), ms = B ? B.mats.map(id => matOf(p, id)).filter(Boolean) : [m], sc = ubSc(B), know = ((B ? B.know : m.know) || []).filter(k => !sc || sc === 'all' || k.mat === sc);
    const ts = upOf(p).turns.filter(t => (B ? inB(t, B) : t.mat === m.id) && (!sc || sc === 'all' || (t.mat === sc && !t.all))), last = ts[ts.length - 1], runAny = ms.some(x => busy('pin' + x.id) || busy('read' + x.id));
    const selO = UB.sel ? ubSelOut(m, UB.sel) : null;
    const body = UB.tab === 'know'
      ? `<div class="ub-know"><p class="cap">AI가 이 자료에 대해 이해한 것이에요. 대화할 때마다 함께 보내고, 틀린 줄은 지우거나 직접 더할 수 있어요.</p>
          ${know.length ? `<ul>${know.map(x => `<li><span>${esc(x.text)}</span><button type="button" class="up-x" data-act="ub-know-x" data-id="${x.id}" aria-label="지우기">${I.x}</button></li>`).join('')}</ul>` : '<p class="up-none">아직 이해한 것이 없어요. 자료를 읽거나 대화하면 쌓여요.</p>'}
          <form class="ub-kadd" data-form="ub-know"><input class="inp" name="t" maxlength="200" placeholder="AI가 알았으면 하는 것 · 예: 타깃은 프랜차이즈 본사 담당자" autocomplete="off"><button class="btn btn--line btn--sm">더하기</button></form>
          ${m.k === 'page' && (m.sec || []).length ? `<h5>구간</h5><ol class="ub-sl">${m.sec.map((x, i) => `<li><button type="button" data-act="ub-sec" data-i="${i}"><b><span class="num">${i + 1}</span>${esc(x.name)}</b>${x.gist ? `<small>${esc(x.gist)}</small>` : ''}</button></li>`).join('')}</ol>` : ''}</div>`
      : ts.length ? ts.map(t => ubTurnH(p, m, t, t === last)).join('')
      : sc === 'all' ? `<div class="ub-empty"><p>자료 ${ms.length}개를 아울러 물어보세요. 자료 하나만 깊게 보려면 위 탭에서 고르면 돼요.</p></div>` : `<div class="ub-empty"><p>아직 이 자료로 나눈 이야기가 없어요.</p><button type="button" class="btn btn--line btn--sm" data-act="ub-read">${I.spark}자료 읽기 · ${aiEta('read')}<small class="ai-won">${ubEst('read')}</small></button></div>`;
    const mats = `<div class="ub-mats"><div class="ub-mh"><b>자료</b><small class="num">${ms.length}</small></div><label class="ub-drop" title="zip · 이미지 · PDF · MD를 고르거나 끌어다 놓으세요"><img src="fi/upload.svg" width="134" height="15" alt="File or Data Upload" draggable="false"><input type="file" multiple accept=".zip,application/zip,image/*,.pdf,application/pdf,.md,.markdown,.txt,.html,.htm,text/*" data-ub-add hidden></label>
        ${UB.stage ? ubStageH() : ''}<div class="ub-ml${ms.length > 1 ? ' is-multi' : ''}">${ms.map(x => { const sz = matSize(x), wh = matWhen(x); const ed = UB.dEdit === x.id, dsc = ed ? `<input class="ub-mdi" data-i="${x.id}" value="${esc(x.desc || '')}" maxlength="200" placeholder="설명 · 무엇인지, 무엇을 봐 주면 좋을지" aria-label="자료 설명">` : x.desc ? `<span class="ub-md">${esc(x.desc)}</span>` : '';
        return `<div class="ub-mc${x.id === m.id ? ' is-on' : ''}${dsc ? ' has-d' : ''}">${ed ? '<div class="ub-mo">' : `<button type="button" class="ub-mo" data-act="ub-mat" data-id="${x.id}" aria-pressed="${x.id === m.id}">`}${fic(x.k, 'is-mc')}<span class="ub-mt"><b>${esc(matFile(x))}</b>${dsc}<small class="num">${busy('read' + x.id) ? '읽는 중' : sz || wh ? `${sz || matMeta(x)}${wh ? `<i></i>${wh}` : ''}` : matMeta(x)}</small></span>${ed ? '</div>' : '</button>'}<button type="button" class="ub-mx is-ed" data-act="ub-mdesc" data-id="${x.id}" title="설명 ${x.desc ? '고치기' : '쓰기'}" aria-label="${esc(x.name)} 설명 ${x.desc ? '고치기' : '쓰기'}">${MCI.ed}</button><button type="button" class="ub-mx is-open" data-act="ub-mpop" data-id="${x.id}" title="새 창에서 열기" aria-label="${esc(x.name)} 새 창에서 열기">${MCI.open}</button><button type="button" class="ub-mx is-del" data-act="ub-mdel" data-id="${x.id}" title="자료 지우기" aria-label="${esc(x.name)} 지우기">${MCI.del}</button></div>`; }).join('')}</div></div>`;
    const scp = sc ? `<div class="ub-scp" role="tablist" aria-label="대화 범위"><button type="button" role="tab" data-act="ub-scope" data-v="all" aria-selected="${sc === 'all'}"><span>전체</span><small class="num">${upOf(p).turns.filter(t => inB(t, B)).length}</small></button>${ms.map(x => `<button type="button" role="tab" data-act="ub-scope" data-v="${x.id}" aria-selected="${sc === x.id}" title="${esc(matFile(x))}">${fic(x.k, 'is-xs')}<span>${esc(x.name)}</span><small class="num">${upOf(p).turns.filter(t => inB(t, B) && t.mat === x.id && !t.all).length}</small></button>`).join('')}</div>` : '<div class="ub-scp0"></div>';
    s.innerHTML = mats + scp + `<div class="ub-tabs"><button type="button" data-act="ub-tab" data-v="talk" aria-pressed="${UB.tab === 'talk'}">대화<small class="num">${ts.length}</small></button><button type="button" data-act="ub-tab" data-v="know" aria-pressed="${UB.tab === 'know'}">이해 노트<small class="num">${know.length}</small></button>
        <button type="button" class="ub-full" data-act="ub-full" title="목표에 가장 영향이 큰 지점 3–5개를 자료 위에 짚어요">${I.spark}전체 훑어보기<small class="ai-won">${ubEst('full')}</small></button></div>
      <div class="ub-list">${body}</div>
      ${ubInH(m, selO, runAny)}`;
    const ML = s.querySelector('.ub-ml'), on = ML && ML.querySelector('.is-on'); if (on) on.scrollIntoView({ block: 'nearest' });
    const SP = s.querySelector('.ub-scp [aria-selected=true]'); if (SP) SP.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const L = s.querySelector('.ub-list'); if (L) { if (UB.stick && UB.tab === 'talk') { L.scrollTop = L.scrollHeight; UB.stick = false; } else if (keepY != null) L.scrollTop = keepY; }
    ubRefocus(f); setTimeout(hydrate, 0);
  }
  const ubInH = (m, selO, runAny) => `<div class="ub-in">${UB.caps.length ? `<div class="ub-caps">${UB.caps.map((c, i) => `<span class="ub-cap"><button type="button" class="ub-capt" data-act="ub-cap-ed" data-id="${c.id}" title="눌러서 표시 고치기"><img src="${c.src}" alt="캡처 ${i + 1}">${c.marks.length ? `<i class="num">${c.marks.length}</i>` : ''}</button><button type="button" class="ub-capx" data-act="ub-cap-x" data-id="${c.id}" aria-label="캡처 빼기">${I.x}</button></span>`).join('')}${UB.caps.length < 4 ? `<label class="ub-capa" title="캡처 더하기 · ⌘V">${I.plus}<input type="file" accept="image/*" data-ub-cap hidden></label>` : ''}<small>캡처 ${UB.caps.length}장 · 눌러서 고치기</small></div>` : selO ? `<div class="ub-cur"><span>짚은 곳</span><b>${esc(selO.label)}</b><button type="button" class="up-x" data-act="ub-unsel" aria-label="짚기 풀기">${I.x}</button></div>` : ''}
        <textarea class="ub-ta" rows="2" placeholder="${UB.caps.length ? '표시한 곳을 어떻게 하고 싶은지 · 예: 이 숫자를 더 눈에 띄게, 문장은 더 짧게' : selO ? '이 부분을 어떻게 하고 싶은지 · 예: 숫자를 더 크게, 톤은 차분하게, 이 문장을 더 짧게' : '왼쪽에서 구간을 누르거나 영역을 끌어 짚고 코멘트해 주세요 · 그냥 물어봐도 돼요'}" aria-label="코멘트">${esc(UB.text)}</textarea>
        <div class="ub-ia"><span class="ub-est">${ubEst('ask')} · ${aiEta('pin')} · ${UB.caps.length ? '캡처와 이해 노트를' : '짚은 곳과 이해 노트만'} AI 회사로 보내요</span><button type="button" class="up-go${runAny ? ' is-busy' : ''}" data-act="ub-send" aria-label="보내기 · ${ubEst('ask')}" title="보내기 · ${ubEst('ask')}"${UB.text.trim() || UB.sel || UB.caps.length ? '' : ' disabled'}>${I.send}</button></div>
        ${S.ui.aiNeed === 'pin' ? aiNeed() : ''}</div>`;
  // 아래 입력칸만 다시 그려요 (짚기 · 펜 표시가 바뀔 때 대화 목록까지 다시 그리지 않게)
  function ubIn() {
    const el = $('#ub .ub-in'), p = P(), m = matOf(p, UB.mid); if (!el || !m || UB.tab !== 'talk') { ubSide(); return; }
    const f = ubFocus(), runAny = busy('pin' + m.id) || busy('read' + m.id); el.outerHTML = ubInH(m, UB.sel ? ubSelOut(m, UB.sel) : null, runAny); ubRefocus(f);
  }
  const ubFocus = () => { const el = document.activeElement, k = el && el.classList && ['ub-ta', 'ub-sd', 'ub-mdi'].find(c => el.classList.contains(c)); return k ? { k, i: el.dataset.i, s: el.selectionStart, e: el.selectionEnd } : null; };
  function ubRefocus(f) { if (!f) return; const el = $(`#ub .${f.k}${f.i != null ? `[data-i="${f.i}"]` : ''}`); if (!el) return; el.focus({ preventScroll: true }); try { el.setSelectionRange(f.s, f.e); } catch (e) { } }
  function ubPinGo(tid, n) {
    const p0 = P(), t0 = upOf(p0).turns.find(x => x.id === tid); if (t0 && t0.mat && t0.mat !== UB.mid && !snapsOf(t0).length && matOf(p0, t0.mat)) { ubSwitch(t0.mat); S.ui.ubTurn = tid; setTimeout(() => ubPinGo(tid, n), 700); return; }
    const p = P(), m = matOf(p, UB.mid), t = upOf(p).turns.find(x => x.id === tid); if (!t || !t.a) return;
    S.ui.ubTurn = tid; const q = (t.a.pins || []).find(x => String(x.n) === String(n));
    const sn = snapsOf(t).length;
    if (sn) { UB.mod = { tid, i: q ? Math.max(0, Math.min(sn - 1, (+String(q.k).slice(1) || 1) - 1)) : 0, n }; ubModal(); }
    else if (q && m.k === 'page') ubTo(ubEl(q.k));
    else if (q) { const w = $('#ub .ub-pane'), im = $('#ub .ub-imw img'); if (w && im) w.scrollTo({ top: Math.max(0, q.y * im.clientHeight - w.clientHeight * .35), behavior: 'smooth' }); }
    ubSide(); ubMarks();
    setTimeout(() => { const b = $(`${sn ? '#ubm' : '#ub .ub-ov'} .ub-pin[data-n="${n}"]`); if (b) { b.classList.add('is-hl'); setTimeout(() => b.classList.remove('is-hl'), 1400); } const r = $(`#ub .ub-t[data-t="${tid}"]`); if (r) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
  }
  function ubAct(a, b, p) {
    const m = matOf(p, UB.mid);
    if (a === 'ub-open') ubOpen(b.dataset.id);
    else if (a === 'ub-x') ubClose();
    else if (!m && /^ub-/.test(a)) return true;
    else if (a === 'ub-send') ubAsk('ask');
    else if (a === 'ub-full') ubAsk('full');
    else if (a === 'ub-read') ubAsk('read');
    else if (a === 'ub-retry' && UP.retry) { const r = UP.retry; S.ui.aiErr = null; ubRun(p.id, m.id, r.tid, r.user, r.imgs, r.kind); }
    else if (a === 'ub-tab') { UB.tab = b.dataset.v; UB.stick = UB.tab === 'talk'; ubSide(); }
    else if (a === 'ub-unsel') { UB.sel = null; ubSecs(); ubIn(); ubMarks(); }
    else if (a === 'ub-dev') { UB.W = +b.dataset.v; UB.sy = 0; ubHead(); setTimeout(ubFit, 0); setTimeout(ubFit, 400); }
    else if (a === 'ub-sec') {
      const i = +b.dataset.i, s = m.sec[i], sec = UB.doc && (UB.doc.querySelector(`[data-sec="${i}"]`) || (s && s.first && ubEl(s.first) && ubEl(s.first).closest('section')));
      if (sec) { UB.sel = { sec: i, ks: [...sec.querySelectorAll('[data-k]')].slice(0, 60).map(e => e.getAttribute('data-k')) }; ubTo(sec); UB.tab = 'talk'; ubSecs(); ubSide(); const ta = $('.ub-ta'); ta && ta.focus({ preventScroll: true }); }
      else if (s && s.first && ubEl(s.first)) ubTo(ubEl(s.first));
    }
    else if (a === 'ub-pin') ubPinGo(b.dataset.t, b.dataset.n);
    else if (a === 'ub-snap') { const t = upOf(p).turns.find(x => x.id === b.dataset.t); if (!t) return true; S.ui.ubTurn = t.id; UB.mod = { tid: t.id, i: +b.dataset.i || 0 }; ubModal(); ubMarks(); }
    else if (a === 'ub-mod-i') { if (UB.mod && UB.mod.tid) { UB.mod = { tid: UB.mod.tid, i: +b.dataset.i }; ubModal(); } }
    else if (a === 'ub-mod-x') { UB.mod = null; ubModal(); }
    else if (a === 'ub-cap-ed') { const c = UB.caps.find(x => x.id === b.dataset.id); if (c) ubEdOpen(c, false); }
    else if (a === 'ub-cap-x') { const c = UB.caps.find(x => x.id === b.dataset.id); if (c) { if (c.src.startsWith('blob:')) URL.revokeObjectURL(c.src); UB.caps = UB.caps.filter(x => x !== c); } ubIn(); }
    else if (a === 'ub-ed-done') ubEdDone();
    else if (a === 'ub-ed-cancel') ubEdCancel();
    else if (a === 'ub-tool') { if (UB.ed) { UB.ed.tool = b.dataset.v; ubModal(); } }
    else if (a === 'ub-undo') { if (UB.ed && UB.ed.marks.length) { UB.ed.marks.pop(); ubLayDraw(); } }
    else if (a === 'ub-clear') { if (UB.ed) { UB.ed.marks = []; ubLayDraw(); } }
    else if (a === 'ub-pen') { (async () => { const v = (await fget(m.id + '-full')) || (m.fid && await fget(m.fid + '-img')); if (v && v.img) ubEdit(v.img); else toast('이미지를 아직 받지 못했어요'); })(); }
    else if (a === 'ub-turn') { if (S.ui.ubTurn !== b.dataset.t) { S.ui.ubTurn = b.dataset.t; ubSide(); ubMarks(); } }
    else if (a === 'ub-resel') {
      const t = upOf(p).turns.find(x => x.id === b.dataset.t); if (!t || !t.sel) return true;
      UB.sel = t.sel.ks ? { ks: t.sel.ks.slice() } : { r: t.sel.r.slice() }; S.ui.ubTurn = t.id;
      if (t.sel.ks) ubTo(ubEl(t.sel.ks[0])); ubSecs(); ubSide(); ubMarks();
    }
    else if (a === 'ub-know-x') { const K = bOf(p, m) || m; K.know = (K.know || []).filter(x => x.id !== b.dataset.id); render(); }
    else if (a === 'ub-mat') { UB.scope = b.dataset.id; UB.stick = true; if (b.dataset.id === UB.mid) ubSide(); else ubSwitch(b.dataset.id); }
    else if (a === 'ub-scope') { UB.scope = b.dataset.v; UB.stick = true; if (b.dataset.v !== 'all' && b.dataset.v !== UB.mid) ubSwitch(b.dataset.v); else ubSide(); }
    else if (a === 'ub-mpop') ubPop(b.dataset.id);
    else if (a === 'ub-mdesc') { UB.dEdit = UB.dEdit === b.dataset.id ? null : b.dataset.id; ubSide(); const el = $('#ub .ub-mdi'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    else if (a === 'ub-stg-go') ubStageGo();
    else if (a === 'ub-stg-no') { UB.stage = null; ubSide(); }
    else if (a === 'ub-stg-x') { UB.stage.splice(+b.dataset.i, 1); if (!UB.stage.length) UB.stage = null; ubSide(); }
    else if (a === 'ub-mdel') ubDel(b.dataset.id);
    else if (a === 'ub-mdel-u') ubDelUndo();
    else if (a === 'ub-pdfw') { if (UB.pdfu) window.open(UB.pdfu, '_blank', 'noopener'); }
    else return false;
    return true;
  }
  /* 판 위에서: 누르기 = 요소(또는 그 주변) 짚기 · 끌기 = 영역 · 휠 = 위아래 */
  const ovPt = (e, ov) => { const r = ov.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  // 겹친 꾸밈 요소(배경 · 그림자 판)에 가려도 그 아래 가장 안쪽의 번호 붙은 요소를 골라요
  function ubPick(x, y) { if (!UB.doc) return null; try { const es = UB.doc.elementsFromPoint(x / UB.sc, y / UB.sc), e = es.find(n => n.hasAttribute && n.hasAttribute('data-k') && visOk(n)) || (es[0] && es[0].closest('[data-k]')); return e ? e.getAttribute('data-k') : null; } catch (er) { return null; } }
  document.addEventListener('pointerdown', e => {
    const ov = e.target.closest && e.target.closest('[data-ubov]'); if (!ov || e.button !== 0 || e.target.closest('.ub-pin')) return;
    const q = ovPt(e, ov); UB.drag = { x0: q.x, y0: q.y, x: q.x, y: q.y, on: false, ov }; try { ov.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (UB.drag) { const q = ovPt(e, UB.drag.ov); UB.drag.x = q.x; UB.drag.y = q.y; if (!UB.drag.on && Math.hypot(q.x - UB.drag.x0, q.y - UB.drag.y0) > 6) UB.drag.on = true; if (UB.drag.on) ubMarks(); return; }
    const ov = e.target.closest && e.target.closest('[data-ubov]'); if (!ov || !UB.doc) { if (UB.hov) { UB.hov = null; ubMarks(); } return; }
    UB.pm = ovPt(e, ov); if (UB.pmr) return;   // 한 화면 그릴 때 한 번만 골라요
    UB.pmr = requestAnimationFrame(() => { UB.pmr = 0; const q = UB.pm; if (!q || !UB.doc) return; const k = ubPick(q.x, q.y); if (k !== UB.hov) { UB.hov = k; ubMarks(); } });
  });
  document.addEventListener('pointerup', e => {
    const d = UB.drag; if (!d) return; UB.drag = null;
    const p = P(), m = matOf(p, UB.mid); if (!m) return;
    if (m.k === 'page') {
      if (d.on) {
        const x0 = Math.min(d.x0, d.x) / UB.sc, x1 = Math.max(d.x0, d.x) / UB.sc, y0 = Math.min(d.y0, d.y) / UB.sc, y1 = Math.max(d.y0, d.y) / UB.sc;
        const ks = [...UB.doc.querySelectorAll('[data-k]')].filter(el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height || !visOk(el)) return false; const cx = r.left + r.width / 2, cy = r.top + r.height / 2; return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1; }).slice(0, 60).map(el => el.getAttribute('data-k'));
        UB.sel = ks.length ? { ks } : UB.sel; if (!ks.length) toast('끈 영역 안에 짚을 요소가 없어요');
      } else {
        const k = ubPick(d.x0, d.y0); if (k) { const cur = UB.sel && UB.sel.ks && UB.sel.sec == null ? UB.sel.ks : [], has = cur.includes(k), ks = has ? cur.filter(x => x !== k) : cur.concat(k); UB.sel = ks.length ? { ks: ks.slice(-60) } : null; }
      }
    } else {
      const w = d.ov.clientWidth || 1, h = d.ov.clientHeight || 1;
      if (d.on) { const x = Math.min(d.x0, d.x) / w, y = Math.min(d.y0, d.y) / h; UB.sel = { r: [x, y, Math.abs(d.x - d.x0) / w, Math.abs(d.y - d.y0) / h].map(v => Math.max(0, Math.min(1, v))) }; }
      else { const bw = Math.min(.5, 360 / w), bh = Math.min(.5, 200 / h), x = Math.max(0, Math.min(1 - bw, d.x0 / w - bw / 2)), y = Math.max(0, Math.min(1 - bh, d.y0 / h - bh / 2)); UB.sel = { r: [x, y, bw, bh] }; }
    }
    if (UB.tab !== 'talk') { UB.tab = 'talk'; ubSide(); } else ubIn();
    ubSecs(); ubMarks(); const ta = $('.ub-ta'); ta && ta.focus({ preventScroll: true });
  });
  document.addEventListener('wheel', e => { const ov = e.target.closest && e.target.closest('[data-ubov]'); if (!ov || !UB.doc || !$('#ub .ub-fr')) return; e.preventDefault(); UB.hov = null; UB.wq = (UB.wq || 0) + (e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY) / UB.sc;
    if (!UB.wr) UB.wr = requestAnimationFrame(() => { UB.wr = 0; const d = UB.wq; UB.wq = 0; ubScroll(UB.sy + d); });   // 휠 여러 번을 한 화면에 한 번만
  }, { passive: false });
  document.addEventListener('input', e => { if (!e.target.classList || !e.target.classList.contains('ub-ta')) return; const had = !!UB.text.trim(); UB.text = e.target.value; if (had !== !!UB.text.trim()) { const g = $('#ub [data-act=ub-send]'); if (g) g.disabled = !UB.text.trim() && !UB.sel && !UB.caps.length; } });
  document.addEventListener('keydown', e => {
    if (e.target.classList && e.target.classList.contains('ub-ta') && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); ubAsk('ask'); return; }
    if (e.key === 'Escape' && S.ui.board && !FS.view && !FS.draft && UB.mod) { if (UB.mod === 'ed') ubEdDone(); else { UB.mod = null; ubModal(); } return; }
    if (e.key === 'Escape' && S.ui.board && !FS.view && !FS.draft) { if (UB.sel) { UB.sel = null; ubSecs(); ubSide(); ubMarks(); } else ubClose(); }
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-ub=title]')) { const p = P(), B = bOf(p, matOf(p, UB.mid)); if (B) { B.title = e.target.value.trim().slice(0, 60) || B.title; save(); render(); } } });
  // v221: 자료 올리기 칸에 끌어다 놓기
  document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('.ub-drop'); if (!d) return; e.preventDefault(); d.classList.add('is-over'); });
  document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('.ub-drop'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-over'); });
  document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('.ub-drop'); if (!d) return; e.preventDefault(); d.classList.remove('is-over'); const fs = [...(e.dataTransfer && e.dataTransfer.files || [])]; if (fs.length) ubStage(fs); });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-ub-add]')) { const fs = [...e.target.files]; e.target.value = ''; ubStage(fs); } });
  document.addEventListener('input', e => { const t = e.target; if (t.classList && t.classList.contains('ub-sd') && UB.stage && UB.stage[+t.dataset.i]) UB.stage[+t.dataset.i].desc = t.value; });
  document.addEventListener('keydown', e => {
    const t = e.target; if (!t.classList || e.isComposing || e.keyCode === 229) return;
    if (t.classList.contains('ub-sd') && e.key === 'Enter') { e.preventDefault(); const nx = $(`#ub .ub-sd[data-i="${+t.dataset.i + 1}"]`); if (nx) nx.focus(); else ubStageGo(); }
    else if (t.classList.contains('ub-sd') && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); UB.stage = null; ubSide(); }
    else if (t.classList.contains('ub-mdi') && e.key === 'Enter') { e.preventDefault(); ubDescSave(t.dataset.i, t.value); }
    else if (t.classList.contains('ub-mdi') && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); UB.dEdit = null; ubSide(); }
  }, true);
  document.addEventListener('focusout', e => { const t = e.target; if (t.classList && t.classList.contains('ub-mdi') && UB.dEdit === t.dataset.i) setTimeout(() => { if (UB.dEdit === t.dataset.i && !(e.relatedTarget && e.relatedTarget.dataset && e.relatedTarget.dataset.act === 'ub-mdesc')) ubDescSave(t.dataset.i, t.value); }, 0); });
  // 묶음에 자료 더하기: zip · 이미지 · PDF · 글 → 자료 카드가 생기고 그 자료로 바뀐 뒤 AI가 짧게 읽어요
  async function ubAdd(files, descs) {
    const p = P(), m0 = matOf(p, UB.mid), B = bOf(p, m0); if (!B || !files.length) return;
    const now = new Date(), at = iso(now), tm = hm(now), made = [];
    for (const [fi, f] of files.slice(0, 6).entries()) {
      const a = { id: made.length + 1, desc: (descs && descs[fi]) || '', name: f.name || '자료', fkb: Math.round((f.size || 0) / 1024), ext: ((f.name || '').match(/\.([a-z0-9]{1,6})$/i) || [])[1] || '' }; toast(`${a.name} 읽는 중`);
      try {
        if (/\.zip$/i.test(f.name || '') || /zip/.test(f.type)) { await stZip(a, f); if (!a.view) throw new Error('이 zip에서 페이지를 띄우지 못했어요'); }
        else if (/^image\//.test(f.type) || IMG_EXT.test(f.name || '')) await stImg(a, f);
        else if (/\.pdf$/i.test(f.name || '') || f.type === 'application/pdf') await stPdf(a, f);
        else if (TXT_EXT.test(f.name || '') || /^text\//.test(f.type)) { if (f.size > 5 * 1048576) throw new Error('글 파일이 5MB를 넘어요'); stText(a, f.name, await f.text(), /\.html?$/i.test(f.name)); }
        else throw new Error('이 형식은 아직 읽지 못해요 · zip · 이미지 · PDF · 글 파일을 올려 주세요');
      } catch (er) { toast(er.message || '읽지 못했어요'); continue; }
      let fl = null;
      if (a.mini) { const id = 'f' + Date.now().toString(36) + a.id; fl = { id, at, tm, title: a.name, task: S.sel.task || '', star: false, memo: '', w: a.w, h: a.h, kb: kbOf(a.mini) + kbOf(a.prev), cloud: false };
        if (a.k === 'pack') fl.pack = { files: a.nFile, imgs: a.nImg, chars: a.chars };
        p.files = [fl].concat(p.files || []); Promise.all([fput(id, { v: 1, mini: a.mini }), fput(id + '-img', { v: 1, img: a.prev, sharp: false })]).then(r => { fl.cloud = r.every(Boolean); save(); }); }
      const mt = matNew(p, fl, a, at, tm); mt.bid = B.id; B.mats.push(mt.id); if (!B.th) delete B.th; if (!B.fid && fl) B.fid = fl.id; made.push(mt);
    }
    if (!made.length) return;
    save(); ubSwitch(made[made.length - 1].id); ubSide(); ubReadAll(made.map(x => x.id));
  }
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-ub=keep]')) { const p = P(), m = matOf(p, UB.mid); if (m) setKeep(p, m, e.target.value); } });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-form=ub-know]'); if (!f) return; e.preventDefault(); const v = f.t.value.trim(); if (!v) return; const p = P(), m = matOf(p, UB.mid); if (!m) return; const K = bOf(p, m) || m; const sc = ubSc(bOf(p, m)); K.know = (K.know || []).concat({ id: 'n' + Date.now().toString(36), at: iso(T0), text: v.slice(0, 200), by: 'me', mat: sc && sc !== 'all' ? sc : '' }); render(); const i = $('.ub-kadd .inp'); i && i.focus(); });

  /* 캡처 · 펜 표시 (v217): 작업판에 캡처를 붙이면(⌘V · 고르기 · 끌어 놓기) 보던 페이지는 그대로 두고 모달에서 표시해요.
     빨간 펜 · 네모로 짚고 '완료'하면 입력칸에 작은 썸네일로 붙어요(여러 장 · 눌러서 고치기 · 빼기). 코멘트와 함께 보내면
     표시를 구운 한 장씩을 대화에 남기고 AI에도 그 그림을 보내요. 답의 핀(c1 · c2 + x · y)은 같은 모달에서 크게 봐요.
     좌표는 캡처 픽셀 그대로, 캡처는 가로 1400px · 세로 9000px 안으로 줄여요 */
  const RED = '#E5484D';
  const snapsOf = t => (t && (t.snaps || (t.snap ? [t.snap] : []))) || [];
  function ubCapsClear() { UB.caps.forEach(c => { if (c.src && c.src.startsWith('blob:')) URL.revokeObjectURL(c.src); }); UB.caps = []; UB.ed = null; UB.mod = null; }
  async function ubEdit(src) {
    if (!S.ui.board) return;
    if (UB.caps.length >= 4) { toast('캡처는 한 번에 4장까지 붙일 수 있어요'); return; }
    const im = typeof src === 'string' ? await new Promise(r => { const x = new Image(); x.onload = () => r(x); x.onerror = () => r(null); x.src = src; }) : await imgOf(src);
    if (!im || !im.naturalWidth) { toast('이미지를 읽지 못했어요'); return; }
    const W = im.naturalWidth, H = im.naturalHeight, s = Math.min(1, 1400 / W, 9000 / H), c = document.createElement('canvas');
    c.width = Math.round(W * s); c.height = Math.round(H * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));   // 큰 캡처를 글자(data URL)로 들고 다니지 않게
    if (UB.mod === 'ed') ubEdDone(true);   // 표시하던 캡처는 그대로 붙여 두고 새 캡처로
    const cap = { id: 'c' + Date.now().toString(36) + UB.caps.length, src: blob ? URL.createObjectURL(blob) : c.toDataURL('image/png'), w: c.width, h: c.height, marks: [] };
    UB.caps.push(cap); ubEdOpen(cap, true);
  }
  function ubEdOpen(cap, isNew) { UB.ed = { cap, tool: (UB.ed && UB.ed.tool) || 'pen', marks: cap.marks.slice(), cur: null, w: cap.w, h: cap.h, src: cap.src, isNew }; UB.mod = 'ed'; ubModal(); }
  function ubEdDone(quiet) {
    const ed = UB.ed; if (ed) ed.cap.marks = ed.marks.slice();
    UB.ed = null; UB.mod = null; ubModal(); if (quiet) return;
    UB.sel = null; ubSecs(); ubMarks(); if (UB.tab !== 'talk') { UB.tab = 'talk'; ubSide(); } else ubIn();
    const ta = $('.ub-ta'); ta && ta.focus({ preventScroll: true });
  }
  function ubEdCancel() {
    const ed = UB.ed; if (ed && ed.isNew) { if (ed.cap.src.startsWith('blob:')) URL.revokeObjectURL(ed.cap.src); UB.caps = UB.caps.filter(x => x !== ed.cap); }
    UB.ed = null; UB.mod = null; ubModal(); ubIn();
  }
  const lw = ed => Math.max(3, Math.round(ed.w / 260));
  function markSvg(ed) {
    const all = ed.marks.concat(ed.cur ? [ed.cur] : []), w = lw(ed);
    return all.map(k => k.t === 'box' ? (() => { const x = Math.min(k.x0, k.x), y = Math.min(k.y0, k.y); return `<rect x="${x}" y="${y}" width="${Math.abs(k.x - k.x0)}" height="${Math.abs(k.y - k.y0)}" rx="${w}" fill="rgba(229,72,77,.08)" stroke="${RED}" stroke-width="${w}"/>`; })()
      : `<path d="${pathD(k.p)}" fill="none" stroke="${RED}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  }
  // 끝난 표시는 바뀔 때만 다시 그리고, 긋는 중인 선 하나만 매 화면 고쳐요
  function ubLayDraw(cur) {
    const sv = $('#ubm .ub-lw svg'), ed = UB.ed; if (!sv || !ed) return;
    if (!cur || !sv.querySelector('g.cur')) { sv.innerHTML = markSvg({ ...ed, cur: null }) + '<g class="cur"></g>'; const c = $('#ubm .ub-ln'); if (c) c.textContent = ed.marks.length ? `표시 ${ed.marks.length}` : '표시 없음'; }
    sv.querySelector('g.cur').innerHTML = ed.cur ? markSvg({ w: ed.w, marks: [], cur: ed.cur }) : '';
  }
  async function ubBake(c) {
    const im = new Image(); im.src = c.src; await im.decode().catch(() => { });
    const cv = document.createElement('canvas'); cv.width = c.w; cv.height = c.h; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, c.w, c.h);
    g.strokeStyle = RED; g.lineWidth = lw(c); g.lineCap = 'round'; g.lineJoin = 'round';
    c.marks.forEach(k => { if (k.t === 'box') { const x = Math.min(k.x0, k.x), y = Math.min(k.y0, k.y), w = Math.abs(k.x - k.x0), h = Math.abs(k.y - k.y0); g.fillStyle = 'rgba(229,72,77,.08)'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); } else g.stroke(new Path2D(pathD(k.p))); });
    return cv;
  }
  // 모달: 캡처에 표시(ed) · 보낸 캡처를 핀과 함께 크게({ tid, i }) · 보던 페이지는 뒤에 그대로
  function ubModal() {
    const host = $('#ub'); let el = $('#ubm');
    const p = P(), m = matOf(p, UB.mid), t = UB.mod && UB.mod.tid ? upOf(p).turns.find(x => x.id === UB.mod.tid) : null, sn = snapsOf(t);
    if (!host || !m || !UB.mod || (UB.mod === 'ed' && !UB.ed) || (UB.mod !== 'ed' && !sn.length)) { if (el) el.remove(); if (UB.mod && UB.mod !== 'ed' && !sn.length) UB.mod = null; return; }
    if (!el) { el = document.createElement('div'); el.id = 'ubm'; el.className = 'ubm'; host.append(el); }
    if (UB.mod === 'ed') {
      const ed = UB.ed, key = 'ed' + ed.cap.id + ed.tool; if (el.dataset.k === key) { ubLayDraw(); return; }
      const n = UB.caps.indexOf(ed.cap) + 1;
      el.innerHTML = `<div class="ubm-box" role="dialog" aria-label="캡처에 표시"><div class="ubm-h"><b>캡처에 표시</b>${UB.caps.length > 1 ? `<span class="ubm-n num">${n} / ${UB.caps.length}</span>` : ''}
          <div class="seg fl-seg" role="group" aria-label="표시 도구"><button type="button" data-act="ub-tool" data-v="pen" aria-pressed="${ed.tool === 'pen'}">${VI.pen}<span>펜</span></button><button type="button" data-act="ub-tool" data-v="box" aria-pressed="${ed.tool === 'box'}"><i class="ub-bx"></i><span>네모</span></button></div>
          <button type="button" class="ib" data-act="ub-undo" title="되돌리기" aria-label="되돌리기">${VI.undo}</button><button type="button" class="ib" data-act="ub-clear" title="표시 모두 지우기" aria-label="표시 모두 지우기">${VI.clear}</button><span class="ub-ln num"></span>
          <span class="ub-lsp"></span><span class="ub-lh">짚을 곳에 동그라미 · 밑줄 · 네모</span>
          <button type="button" class="btn btn--line btn--sm" data-act="ub-ed-cancel">${ed.isNew ? '붙이지 않기' : '취소'}</button><button type="button" class="btn btn--primary btn--sm" data-act="ub-ed-done">완료</button></div>
        <div class="ubm-sc"><div class="ub-lw" style="aspect-ratio:${ed.w}/${ed.h}"><img src="${ed.src}" alt="붙인 캡처"><svg viewBox="0 0 ${ed.w} ${ed.h}" preserveAspectRatio="none"></svg><div class="ub-lov is-${ed.tool}" data-ubed="1"></div></div></div></div>`;
      el.dataset.k = key; ubLayDraw(); return;
    }
    const i = Math.max(0, Math.min(sn.length - 1, UB.mod.i || 0)), x = sn[i], pins = ((t.a && t.a.pins) || []).filter(q => (q.k || 'c1') === 'c' + (i + 1)), pc = v => (v * 100).toFixed(3) + '%';
    const key = t.id + i + '|' + pins.length; if (el.dataset.k === key) return;
    el.innerHTML = `<div class="ubm-box is-view" role="dialog" aria-label="보낸 캡처"><div class="ubm-h"><b>보낸 캡처</b><span class="ubm-n num">${t.tm}${x.n ? ` · 표시 ${x.n}` : ''}${pins.length ? ` · 핀 ${pins.length}` : ''}</span>
        ${sn.length > 1 ? `<div class="seg fl-seg" role="group" aria-label="캡처">${sn.map((_, k) => `<button type="button" data-act="ub-mod-i" data-i="${k}" aria-pressed="${k === i}">캡처 ${k + 1}</button>`).join('')}</div>` : ''}
        <span class="ub-lsp"></span><button type="button" class="ib" data-act="ub-mod-x" aria-label="닫기">${I.x}</button></div>
      <div class="ubm-b"><div class="ubm-sc"><div class="ub-lw" style="aspect-ratio:${x.w}/${x.h}"><img data-fid="${x.key}" alt="보낸 캡처 ${i + 1}">${pins.map(q => `<button type="button" class="ub-pin" data-act="ub-pin" data-t="${t.id}" data-n="${q.n}" style="left:${pc(q.x)};top:${pc(q.y)}" title="${esc(q.note)}">${q.n}</button>`).join('')}</div></div>
        ${pins.length ? `<ol class="ubm-pins">${pins.map(q => `<li><button type="button" data-act="ub-pin" data-t="${t.id}" data-n="${q.n}">${PN(q.n)}<span>${esc(q.note)}</span></button></li>`).join('')}</ol>` : ''}</div></div>`;
    el.dataset.k = key; setTimeout(hydrate, 0);
  }
  document.addEventListener('mousedown', e => { if (e.target.id === 'ubm') { if (UB.mod === 'ed') ubEdDone(); else { UB.mod = null; ubModal(); } } });
  const edPt = (e, ov) => { const r = ov.getBoundingClientRect(), ed = UB.ed; return [Math.max(0, Math.min(ed.w, (e.clientX - r.left) / r.width * ed.w)), Math.max(0, Math.min(ed.h, (e.clientY - r.top) / r.height * ed.h))]; };
  document.addEventListener('pointerdown', e => {
    const ov = e.target.closest && e.target.closest('[data-ubed]'); if (!ov || !UB.ed || e.button !== 0) return;
    const [x, y] = edPt(e, ov); UB.ed.cur = UB.ed.tool === 'box' ? { t: 'box', x0: x, y0: y, x, y } : { t: 'pen', p: [x, y] }; UB.ed.ov = ov;
    try { ov.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); ubLayDraw(true);
  });
  document.addEventListener('pointermove', e => {
    const ed = UB.ed; if (!ed || !ed.cur) return; const [x, y] = edPt(e, ed.ov);
    if (ed.cur.t === 'box') { ed.cur.x = x; ed.cur.y = y; } else { const a = ed.cur.p; if (Math.hypot(x - a[a.length - 2], y - a[a.length - 1]) < 2) return; a.push(x, y); }
    if (!UB.dr) UB.dr = requestAnimationFrame(() => { UB.dr = 0; ubLayDraw(true); });
  });
  document.addEventListener('pointerup', () => {
    const ed = UB.ed; if (!ed || !ed.cur) return; const k = ed.cur; ed.cur = null; ed.ov = null;
    const ok = k.t === 'box' ? Math.abs(k.x - k.x0) > 6 && Math.abs(k.y - k.y0) > 6 : k.p.length >= 4;
    if (ok) { if (k.t === 'pen' && k.p.length > 8) k.p = rdp(k.p, .8); ed.marks.push(k); }
    ubLayDraw();
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-ub-cap]')) { const f = e.target.files[0]; e.target.value = ''; if (f) ubEdit(f); } });
  document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('#ub .ub-box'); if (z && hasFiles(e)) { e.preventDefault(); z.classList.add('is-drop'); } });
  document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('#ub .ub-box'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('is-drop'); });
  document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('#ub .ub-box'); if (!z || !hasFiles(e)) return; e.preventDefault(); z.classList.remove('is-drop'); const f = [...e.dataTransfer.files].find(x => /^image\//.test(x.type) || IMG_EXT.test(x.name)); if (f) ubEdit(f); else toast('캡처(이미지)를 놓아 주세요'); });
  window.addEventListener('resize', () => { if (S.ui.board) { ubFit(); ubMarks(); } });

  /* ---------- 저장: 이 기기(localStorage) + 클라우드(Firestore users/<uid>/docs/work) ----------
     개인 버전과 같은 Google 로그인 · 같은 Firebase 를 쓰고, 문서만 'work' 하나로 따로 둬요 (보안 규칙은 그대로: 본인 uid 경로만).
     동기화하는 것 = 프로젝트 · 연동 표시(projects · link · sample). 보고 있던 화면(sel · ui)은 기기마다 따로.
     병합: 마지막으로 맞춘 내용(base)과 비교해 클라우드만 바뀌었으면 받고, 둘 다 바뀌면 나중에 저장한 쪽 */
  const SYNC = { ad: null, base: null, at: 0, timer: null, st: 'local', user: null, pend: null };
  const BASEK = KEY + '.base';
  const dataOf = () => ({ projects: S.projects, link: S.link || {}, sample: !!S.sample });
  const jsonOf = () => JSON.stringify(dataOf());
  function setSt(s) {
    SYNC.st = s;
    const L = { local: '이 기기에만 저장', signin: '로그인하면 동기화', busy: '저장 중', cloud: '동기화됨', offline: '오프라인 · 기기에 저장', denied: '저장 권한 없음' };
    document.querySelectorAll('#wk-sync,#wm-sync').forEach(el => { el.dataset.s = s; el.querySelector('span').textContent = L[s] || s; });   // v245: 폰 세로 화면 위 띠도 같이
  }
  function cloudSave(now) {
    if (!SYNC.ad) return;
    clearTimeout(SYNC.timer);
    SYNC.timer = setTimeout(async () => {
      const j = jsonOf(); if (j === SYNC.base) { setSt('cloud'); return; }
      if (navigator.onLine === false) { setSt('offline'); return; }
      setSt('busy'); const at = Date.now();
      try { await SYNC.ad.set('work', { v: 1, updatedAt: at, json: j }); SYNC.base = j; SYNC.at = at; try { localStorage.setItem(BASEK, JSON.stringify({ j, at })); } catch (e) { } setSt('cloud'); }
      catch (e) { console.warn('업무 저장 실패', e); setSt(e && e.code === 'permission-denied' ? 'denied' : 'offline'); }
    }, now ? 200 : 1200);
  }
  const editing = () => { const a = document.activeElement; return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!drag; };
  function takeRemote(r) {
    try { const d = JSON.parse(r.json); S.projects = d.projects || []; S.link = d.link || {}; S.sample = !!d.sample; } catch (e) { return; }
    SYNC.base = r.json; SYNC.at = r.updatedAt || 0; try { localStorage.setItem(BASEK, JSON.stringify({ j: r.json, at: SYNC.at })); } catch (e) { }
    if (!P()) S.sel.p = (S.projects[0] || {}).id;
    if (S.sel.task && !tk(P(), S.sel.task)) S.sel.task = null;
    render();
  }
  function onRemote(r, first) {
    if (!r || typeof r.json !== 'string') { if (first) cloudSave(true); return; }   // 클라우드에 아직 없음 → 지금 것을 올림
    const local = jsonOf();
    if (r.json === local) { SYNC.base = r.json; SYNC.at = r.updatedAt || 0; setSt('cloud'); return; }
    const mineChanged = SYNC.base != null && local !== SYNC.base;
    const cloudChanged = SYNC.base == null || r.json !== SYNC.base;
    if (first && S.sample && !mineChanged) { takeRemote(r); setSt('cloud'); return; }       // 예시만 있던 기기 → 클라우드 그대로
    if (cloudChanged && (!mineChanged || (r.updatedAt || 0) >= (S.savedAt || 0))) {
      if (!first && editing()) { SYNC.pend = r; return; }                                   // 입력 중이면 끝난 뒤 반영
      takeRemote(r); setSt('cloud'); if (!first) toast('다른 기기에서 바꾼 내용을 받았어요');
    } else cloudSave(true);
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (SYNC.pend && !editing()) { const r = SYNC.pend; SYNC.pend = null; onRemote(r, false); } }, 50));
  function connect() {
    const F = window.DBDFire; if (!F) return;
    try { const b = JSON.parse(localStorage.getItem(BASEK) || 'null'); if (b) { SYNC.base = b.j; SYNC.at = b.at; } } catch (e) { }
    F.onUser(u => {
      SYNC.user = u;
      if (!u) { SYNC.ad = null; setSt('signin'); return; }
      SYNC.ad = F.adapter(u.uid); setSt('busy'); let first = true; setTimeout(fileSync, 2500);   // 로그인 전에 올린 작업물 올리기
      SYNC.ad.watch(docs => { if (first) { first = false; onRemote(docs.work, true); return; } if (docs.work) onRemote(docs.work, false); },
        e => { console.warn('클라우드 연결 안 됨', e); setSt(e && e.code === 'permission-denied' ? 'denied' : 'offline'); });
    });
  }
  if (window.DBDFire) connect(); else window.addEventListener('dbdfire', connect, { once: true });
  window.addEventListener('online', () => cloudSave(true));
  window.addEventListener('offline', () => { if (SYNC.ad) setSt('offline'); });

  /* ---------- 동작 ---------- */
  function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('#toasts').append(t); setTimeout(() => t.remove(), 2400); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, p = P();
    if (a === 'proj') { S.sel.col = null; S.sel.pg = null; S.sel.p = b.dataset.id; S.sel.task = narrow() ? null : (P().tasks.find(t => t.s === 'block') || P().tasks.find(t => t.s === 'doing') || {}).id; render(); }   // v236: 좁은 화면에선 상세가 덮지 않게 고르지 않아요
    else if (a === 'side-fold') sideFold();
    else if (a === 'col') { S.sel.col = S.sel.col === b.dataset.v ? null : b.dataset.v; render(); $('#main').scrollTo({ top: 0 }); }
    else if (a === 'col-go') { S.sel.col = null; S.sel.p = b.dataset.p; S.sel.task = b.dataset.id; S.sel.view = 'flow'; render(); $('#main').scrollTo({ top: 0 }); }
    else if (a === 'col-ins') { S.sel.col = null; S.sel.p = b.dataset.p; S.sel.task = null; S.sel.view = 'ins'; render(); const v = $('.vtabs'); v && v.scrollIntoView({ block: 'start' }); }
    else if (a === 'task') { S.sel.task = b.dataset.id; render(); }
    else if (a === 'tab' && b.dataset.v === 'files') wpOpen();
    else if (a === 'tab') { S.sel.view = b.dataset.v; render(); if (b.classList.contains('pj-wf')) { const v = $('.vtabs') || $('.st-v'); v && v.scrollIntoView({ block: 'start', behavior: 'smooth' }); } if (b.dataset.v === 'ins') setTimeout(() => { const i = $('.ins-add .inp'); i && i.focus(); }, 0); }
    else if (a === 'close') { S.sel.task = null; render(); }
    else if (a === 'dir-open') dirOpen(true);
    else if (a === 'dir-close') dirOpen(false);
    else if (a === 'today') { e.stopPropagation(); const pp = b.closest('[data-p]') ? S.projects.find(x => x.id === b.closest('[data-p]').dataset.p) : p, t = pp && tk(pp, b.dataset.id); if (!t) return; const on = !isTd(t); if (on) t.today = iso(T0); else delete t.today; render(); toast(`${t.title} · ${on ? '오늘 할 일로 정했어요' : '오늘에서 뺐어요'} · Today ${tdOf(pp).d}/${tdOf(pp).n}`); }
    else if (a === 'st') { const t = tk(p, S.sel.task); stSet(t, b.dataset.s); render(); toast(`${t.title} · ${ST[t.s]} · 진척도 ${progress(p)}%`); }
    else if (a === 'ck') { const t = tk(p, S.sel.task); t.check[+b.dataset.i][1] = b.checked ? 1 : 0; render(); }
    else if (a === 'mk') {
      const n = p.ins.find(x => x.id === b.dataset.id), src = tk(p, n.task), ms = src ? src.ms : (p.ms[0] || NONE).id;
      const t = { id: 't' + Date.now(), ms, title: n.text.split(/[.。→]/)[0].slice(0, 28), s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [] };
      if (n.memo) t.desc = n.memo;   // 디테일 메모는 새 업무의 설명으로
      p.tasks.push(t); n.made = t.id; S.sel.task = t.id; render(); toast('인사이트를 새 업무로 만들었어요 · 제목과 기간을 다듬어 주세요');
    }
    else if (a === 'mode') { const d = document.body.dataset.mode === 'dark'; setMode(!d); try { localStorage.setItem(KEY + '.mode', d ? 'light' : 'dark'); } catch (e) { } }
    else if (a === 'cal') { S.sel.cal = +b.dataset.v; render(); }
    else if (a === 'cal-today') { S.sel.calAt = null; render(); }
    else if (a === 'cal-mv') { const span = S.sel.cal || 7, c = S.sel.calAt ? pd(S.sel.calAt) : new Date(T0); if (span === 30) c.setMonth(c.getMonth() + +b.dataset.d, 1); else c.setDate(c.getDate() + span * b.dataset.d); S.sel.calAt = iso(c); render(); }
    else if (a === 'cal-day') { S.sel.cal = 7; S.sel.calAt = b.dataset.d; render(); }
    else if (a === 'proj-add') {
      const np = { id: 'p' + Date.now(), title: '새 프로젝트', area: '회사', color: ['var(--pt-1)', 'var(--pt-3)', 'var(--pt-5)', 'var(--color-accent)'][S.projects.length % 4], goal: '', start: iso(T0), end: at(30), ms: [], tasks: [], ins: [] };
      S.projects.push(np); S.sel.col = null; S.sel.p = np.id; S.sel.task = null; S.sel.view = 'brief'; render(); const i = $('.pj-title'); if (i) { i.focus(); i.select(); }
    }
    else if (a === 'clear-sample') {   // 손대지 않은 예시 프로젝트만 지워요 (내가 만든 것 · 손댄 것은 그대로) · 되돌리기 가능
      S.undoS = { projects: S.projects.slice(), link: S.link, sample: S.sample, sel: Object.assign({}, S.sel) };
      const kept = S.projects.filter(q => !isDemo(q)), gone = S.projects.length - kept.length;
      S.projects = kept; S.sample = false; S.sel.col = null;
      let np = null; if (!S.projects.length) S.projects.push(np = { id: 'p' + Date.now(), title: '첫 프로젝트', area: '회사', color: 'var(--color-accent)', goal: '', start: iso(T0), end: at(30), ms: [], tasks: [], ins: [] });
      if (!P() || !S.projects.some(q => q.id === S.sel.p)) { S.sel.p = S.projects[0].id; S.sel.task = null; S.sel.view = np ? 'brief' : 'flow'; }
      render(); toastUndo(np ? '예시를 지웠어요 · 이름을 적고 브리프부터 채워 보세요' : `예시 ${gone}개를 지웠어요 · 내 프로젝트 ${kept.length}개는 그대로예요`, 'undo-s');
      if (np) { const i = $('.pj-title'); if (i) { i.focus(); i.select(); } }
    }
    else if (a === 'undo-s' && S.undoS) { const u = S.undoS; S.projects = u.projects; S.link = u.link; S.sample = u.sample; S.sel = u.sel; S.undoS = null; render(); }
    else if (a === 'sync') { if (SYNC.st === 'signin' && window.DBDFire) window.DBDFire.signIn().catch(() => toast('로그인하지 못했어요')); else if (SYNC.st !== 'cloud') cloudSave(true); }
    else if (a === 'dir-tg') { AIM = true; aiModal(); const x = $('#wk-aim [data-act=aim-x].aid-ic'); x && x.focus({ preventScroll: true }); }
    else if (a === 'aim-x') { AIM = false; aiModal(); }
    else if (a === 'mini-top') { $('#main').scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => { const t = $('.pj-band .pj-title'); t && t.focus({ preventScroll: true }); }, 350); }
    else if (a === 'mini-ai') { S.ui.dirOpen = true; render(); const c = $('.aid'); c && c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    else if (a === 'task-add') {
      const g = b.dataset.g != null ? b.dataset.g : (p.ms[0] || NONE).id;
      const t = { id: 't' + Date.now(), ms: g || null, title: '새 업무', s: 'wait', start: iso(T0), due: at(3), after: [], notes: [], check: [] };
      p.tasks.push(t); S.sel.task = t.id; render(); const ta = $('.dt-title'); if (ta) { ta.focus(); ta.select(); }
    }
    else if (a === 'task-del' || a === 'task-x') delTask(p, a === 'task-x' ? b.dataset.id : S.sel.task);
    else if (a === 'pdel') { S.ui.pdel = b.dataset.id; render(); }
    else if (a === 'pdel-no') { S.ui.pdel = null; render(); }
    else if (a === 'pdel-go') {
      const i = S.projects.findIndex(q => q.id === b.dataset.id), q = S.projects[i]; S.ui.pdel = null;
      S.undoP = { q, i, sel: S.sel.p }; S.projects.splice(i, 1);
      if (!S.projects.length) S.projects.push(S.undoP.ph = { id: 'p' + Date.now(), title: '새 프로젝트', area: '회사', color: 'var(--color-accent)', goal: '', start: iso(T0), end: at(30), ms: [], tasks: [], ins: [] });
      if (S.sel.p === q.id) { S.sel.p = S.projects[Math.min(i, S.projects.length - 1)].id; S.sel.task = null; }
      render(); toastUndo(`‘${q.title}’ 프로젝트를 지웠어요`, 'undo-p');
    }
    else if (a === 'undo-p' && S.undoP) { const u = S.undoP; if (u.ph && !u.ph.tasks.length && !u.ph.briefs) S.projects = S.projects.filter(x => x !== u.ph); S.projects.splice(Math.min(u.i, S.projects.length), 0, u.q); S.sel.p = u.q.id; S.undoP = null; render(); }
    else if (a === 'undo') { const u = UNDO.get(b.dataset.id); if (!u) return; UNDO.delete(b.dataset.id); const q = S.projects.find(x => x.id === u.pid); if (!q || tk(q, u.t.id)) return;
      q.tasks.splice(Math.min(u.i, q.tasks.length), 0, u.t); u.refs.forEach(id => { const x = tk(q, id); if (x && !x.after.includes(u.t.id)) x.after.push(u.t.id); });
      if (S.sel.p === q.id && !S.sel.col) S.sel.task = u.t.id; render(); b.closest('.toast') && b.closest('.toast').remove(); }
    else if (a === 'dep-x') { const t = tk(p, S.sel.task); t.after = t.after.filter(x => x !== b.dataset.id); render(); }
    else if (a === 'ck-x') { const t = tk(p, S.sel.task); t.check.splice(+b.dataset.i, 1); render(); }
    else if (!aiAct(a, b, p)) msAct(a, b, p, e);
  });
  /* ---------- 단계 조정 ---------- */
  const msOf = (p, id) => p.ms.find(m => m.id === id);
  function msAct(a, b, p, e) {
    const g = msOf(p, b.dataset.g);
    if (a === 'lay') { S.sel.lay = b.dataset.v; S.ui.menu = S.ui.del = null; render(); }
    else if (a === 'fold') { S.sel.fold = b.checked; S.ui.open = {}; S.ui.lc = {}; render(); }
    else if (a === 'ms-add') {
      const m = { id: 'm' + Date.now(), title: '새 단계' }; p.ms.push(m); S.ui.edit = m.id; S.ui.menu = null; render();
      const el = document.querySelector(`[data-col="${m.id}"]`); el && el.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
    }
    else if (a === 'ms-go') { const el = document.querySelector(`[data-col="${b.dataset.g}"]`); if (el) { el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900); } }
    else if (a === 'ms-open') { S.ui.open[b.dataset.g] = 1; render(); }
    else if (a === 'lv-tg') { const sh = b.getAttribute('aria-expanded') === 'true'; S.ui.lc[b.dataset.g] = sh; render(); }
    else if (a === 'ms-menu') { S.ui.menu = S.ui.menu === b.dataset.g ? null : b.dataset.g; S.ui.del = null; render(); }
    else if (a === 'ms-rename') { if (S.ui.edit === b.dataset.g) return; S.ui.edit = b.dataset.g; S.ui.menu = null; render(); }
    else if (a === 'ms-desc') { S.ui.menu = null; descFill(p, g); }
    else if (a === 'ms-wauto') { if (g) { delete g.w; delete g.wm; } render(); toast('비중을 자동으로 돌렸어요'); }
    else if (a === 'ms-move') { const i = p.ms.indexOf(g), j = i + +b.dataset.d; if (j < 0 || j >= p.ms.length) return; p.ms.splice(i, 1); p.ms.splice(j, 0, g); render(); }
    else if (a === 'ms-del') { S.ui.menu = null; if (!inG(p, g).length) { p.ms.splice(p.ms.indexOf(g), 1); render(); toast(`‘${g.title}’ 단계를 지웠어요`); } else { S.ui.del = g.id; render(); } }
    else if (a === 'ms-del-x') { S.ui.del = null; render(); }
    else if (a === 'ms-del-go') {
      const to = b.dataset.to, ts = inG(p, g), n = ts.length;
      if (to === '-') { const ids = new Set(ts.map(t => t.id)); p.tasks = p.tasks.filter(t => !ids.has(t.id)); p.tasks.forEach(t => { t.after = t.after.filter(i => !ids.has(i)); }); if (ids.has(S.sel.task)) S.sel.task = null; }
      else ts.forEach(t => { t.ms = to || null; });
      p.ms.splice(p.ms.indexOf(g), 1); S.ui.del = null; render();
      toast(to === '-' ? `단계와 업무 ${n}개를 지웠어요` : `단계를 지우고 업무 ${n}개를 ${to ? `‘${msOf(p, to).title}’로` : '단계 없이'} 옮겼어요`);
    }
  }
  // 이름 고치기: Enter · 다른 곳 누르면 저장, Esc 는 취소
  function nameDone(inp, keep) {
    const p = P(), g = msOf(p, inp.dataset.msname); S.ui.edit = null;
    if (g && keep) { const v = inp.value.trim(); if (v) g.title = v; }
    render();
  }
  document.addEventListener('keydown', e => {
    const n = e.target.closest && e.target.closest('[data-msname]');
    if (n && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); nameDone(n, e.key === 'Enter'); }
    if (e.key === 'Escape' && (S.ui.menu || S.ui.del)) { S.ui.menu = S.ui.del = null; render(); }
  });
  document.addEventListener('focusout', e => { const n = e.target.closest && e.target.closest('[data-msname]'); if (n && S.ui.edit) setTimeout(() => { if (S.ui.edit === n.dataset.msname) nameDone(n, true); }, 0); });
  // 상세에서 고치기: 제목 · 기간 · 막힌 이유 · 할 일 · 먼저 끝낼 일
  $('#main').addEventListener('scroll', miniCheck, { passive: true });
  document.addEventListener('click', e => { const d = e.target.closest('.dpick input'); if (d && d.showPicker) try { d.showPicker(); } catch (er) { } });
  document.addEventListener('input', e => { if (e.target.matches('.dt-title,.dt-desc')) fit(e.target); });
  document.addEventListener('keydown', e => { if (e.target.matches && e.target.matches('.dt-title,.cl-t,[data-ed=why],[data-pj]') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('change', e => {
    const p = P(), t = tk(p, S.sel.task), ed = e.target.dataset.ed, ck = e.target.dataset.ck, pj = e.target.dataset.pj;
    if (pj) { const v = e.target.value.trim(); if (pj === 'title') { if (v) p.title = v; } else if (pj === 'goal') { p.goal = v; if (brief(p)) brief(p).goal = v; } else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { p[pj] = v; if (p.start > p.end) { if (pj === 'start') p.end = v; else p.start = v; } } render(); return; }
    if (t && ed) {
      const v = e.target.value;
      if (ed === 'title') { const n = v.replace(/\s+/g, ' ').trim(); if (n) t.title = n; else if (!t.title) { p.tasks.splice(p.tasks.indexOf(t), 1); S.sel.task = null; } }
      else if (ed === 'desc') { const n = v.trim(); if (n) t.desc = n; else delete t.desc; }
      else if (ed === 'why') t.block.why = v.trim() || t.block.why;
      else if ((ed === 'start' || ed === 'due') && /^\d{4}-\d{2}-\d{2}$/.test(v)) { t[ed] = v; if (t.start > t.due) { if (ed === 'start') t.due = v; else t.start = v; } }
      render(); return;
    }
    if (t && ck != null) { const v = e.target.value.trim(); if (v) t.check[+ck][0] = v; else t.check.splice(+ck, 1); render(); return; }
    if (t && e.target.dataset.chg === 'dep' && e.target.value) { t.after.push(e.target.value); render(); return; }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ck-add]'); if (!f) return; e.preventDefault();
    const v = f.t.value.trim(); if (!v) return; const t = tk(P(), S.sel.task); t.check.push([v, 0]); render(); const n = $('.cl-add input'); n && n.focus();
  });
  // 업무 지우기 (v207): 상세의 '업무 지우기' · 카드/목록 줄의 X 둘 다 여기로 · 확인 창 없이 바로, 토스트마다 그 업무를 되돌려요
  const UNDO = new Map();
  // 설명 없는 업무에 AI로 설명 채우기 (v207): 한 단계씩 · 이미 쓴 설명은 건드리지 않아요 · 기록이 AI 회사로 가고 한 번에 수십 원
  function descFill(p, g) {
    const ts = inG(p, g).filter(t => !t.desc); if (!ts.length) return;
    if (!aiReady()) { toast('개인 버전 설정 → AI에 키를 넣으면 써요 · 업무 내용이 AI 회사로 보내지고, 한 번에 수십 원 정도예요'); return; }
    toast(`‘${g.title}’ 업무 ${ts.length}개 설명을 AI가 쓰는 중이에요 · 업무 내용이 AI 회사로 보내져요 (약 수십 원)`);
    runAI('desc', { id: g.id }, ctxOf(p) + `\n\n아래 업무들에 설명이 없어요. 업무마다 무엇을 하고 어디까지 하면 끝인지 1–2문장으로 설명을 써 주세요.\n[단계] ${g.title}\n` + ts.map(t => `- id ${t.id}: ${t.title} (${md(t.start)}–${md(t.due)})`).join('\n'), x => {
      let n = 0; (x.r.items || []).forEach(o => { const t = tk(p, o.id); if (t && !t.desc && o.desc && o.desc.trim()) { t.desc = o.desc.trim(); n++; } });
      setTimeout(() => toast(n ? `업무 ${n}개에 설명을 채웠어요 · 상세에서 고칠 수 있어요` : 'AI가 설명을 만들지 못했어요'), 0);
    });
  }
  function delTask(p, id) {
    const t = tk(p, id); if (!t) return; const i = p.tasks.indexOf(t), refs = p.tasks.filter(x => x.after.includes(id)).map(x => x.id);
    p.tasks.splice(i, 1); p.tasks.forEach(x => { x.after = x.after.filter(y => y !== id); });
    UNDO.set(id, { pid: p.id, t, i, refs }); setTimeout(() => UNDO.delete(id), 8000);
    if (S.sel.task === id) S.sel.task = null; render(); toastUndo(`‘${t.title || '새 업무'}’를 지웠어요`, 'undo', id);
  }
  function toastUndo(m, act = 'undo', id = '') { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${esc(m)}<button type="button" class="toast-u" data-act="${act}" data-id="${esc(id)}">되돌리기</button>`; $('#toasts').append(t); setTimeout(() => t.remove(), 7000); }
  document.addEventListener('change', e => {
    const w = e.target.closest('[data-msw]'), sel = e.target.closest('[data-chg=ms]'), p = P();
    if (w) { const g = msOf(p, w.dataset.msw), v = Math.max(0, Math.min(100, Math.round(+w.value || 0))); g.w = v; g.wm = true; render(); toast(`‘${g.title}’ 비중을 ${v}%로 정했어요 · 나머지 단계는 자동`); }
    if (sel) { const t = tk(p, S.sel.task); t.ms = sel.value || null; render(); toast(`‘${msName(p, t)}’로 옮겼어요`); }
  });
  // 메뉴 밖을 누르면 닫기
  document.addEventListener('pointerdown', e => { if (S.ui.menu && !e.target.closest('.menu,[data-act=ms-menu]')) { S.ui.menu = null; render(); } });

  /* 끌어서 옮기기: 업무 카드 → 다른 단계(놓은 자리 순서까지) · 단계 머리 → 단계 순서 */
  let drag = null, ph = null;
  const clearDrop = () => { if (ph) ph.remove(); ph = null; document.querySelectorAll('.drop-l,.drop-r,.drop-on').forEach(x => x.classList.remove('drop-l', 'drop-r', 'drop-on')); };
  document.addEventListener('dragstart', e => {
    const t = e.target.closest && e.target.closest('[data-dragtask]'), m = e.target.closest && e.target.closest('[data-dragms]');
    if (t) drag = { type: 'task', id: t.dataset.dragtask, el: t }; else if (m) drag = { type: 'ms', id: m.dataset.dragms }; else return;
    e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.id); } catch (er) { }
    setTimeout(() => { if (drag && drag.el) drag.el.classList.add('dragging'); }, 0);
  });
  document.addEventListener('dragend', () => { if (drag && drag.el) drag.el.classList.remove('dragging'); drag = null; clearDrop(); });
  document.addEventListener('dragover', e => {
    if (!drag) return;
    const col = e.target.closest('[data-dropg]'); if (!col) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    if (drag.type === 'task') {
      const body = col.querySelector('.ms-body') || col; col.classList.add('drop-on');
      const items = [...body.querySelectorAll('[data-dragtask]')].filter(x => x.dataset.dragtask !== drag.id);
      const before = items.find(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      if (!ph) { ph = document.createElement('div'); ph.className = 'drop-ph'; }
      ph.dataset.before = before ? before.dataset.dragtask : ''; ph.dataset.g = col.dataset.dropg;
      before ? body.insertBefore(ph, before) : body.append(ph);
      document.querySelectorAll('.drop-on').forEach(x => { if (x !== col) x.classList.remove('drop-on'); });
    } else {
      if (col.dataset.dropg === '' || col.dataset.dropg === drag.id) { document.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r')); return; }
      const r = col.getBoundingClientRect(), left = S.sel.lay === 'list' ? e.clientY < r.top + r.height / 2 : e.clientX < r.left + r.width / 2;
      document.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r'));
      col.classList.add(left ? 'drop-l' : 'drop-r'); drag.at = { g: col.dataset.dropg, left };
    }
  });
  document.addEventListener('drop', e => {
    if (!drag) return; e.preventDefault(); const p = P();
    if (drag.type === 'task' && ph) {
      const t = tk(p, drag.id), g = ph.dataset.g, bf = ph.dataset.before, from = msName(p, t);
      t.ms = g || null; p.tasks.splice(p.tasks.indexOf(t), 1);
      const bi = bf ? p.tasks.findIndex(x => x.id === bf) : -1;
      if (bi >= 0) p.tasks.splice(bi, 0, t); else { const last = p.tasks.map(x => x.ms || null).lastIndexOf(g || null); p.tasks.splice(last + 1 || p.tasks.length, 0, t); }
      const to = msName(p, t); clearDrop(); drag = null; render(); if (from !== to) toast(`‘${t.title}’ → ${to}`);
    } else if (drag.type === 'ms' && drag.at) {
      const m = msOf(p, drag.id), tg = msOf(p, drag.at.g); p.ms.splice(p.ms.indexOf(m), 1);
      p.ms.splice(p.ms.indexOf(tg) + (drag.at.left ? 0 : 1), 0, m); clearDrop(); drag = null; render();
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form=ins]'); if (!f) return; e.preventDefault();
    if (!f.t.value.trim()) return;
    P().ins.push(Object.assign(insNew(f), { task: S.sel.task || null })); render(); toast('인사이트를 남겼어요');
  });
  document.addEventListener('keydown', e => {
    const f = e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target.closest && e.target.closest('[data-form=ins],[data-form=m-ins]'); if (!f) return;
    const mod = e.metaKey || e.ctrlKey;
    if (e.target === f.t && !mod && f.t.value.trim()) { e.preventDefault(); f.m.focus(); }
    else if ((e.target === f.t || e.target === f.m) && (mod || (e.target === f.m && !e.shiftKey && !f.m.value.trim()))) { e.preventDefault(); f.querySelector('button').click(); }
  });
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('.ins-m,.ins-f textarea')) fit(e.target); });
  // 남긴 인사이트의 메모 고치기: 화면을 다시 그리지 않아요 (위 칸에 쓰던 글이 지워지지 않게) · 목록과 업무 상세에 같이 보이면 둘 다 맞춰요
  document.addEventListener('change', e => {
    const id = e.target.dataset && e.target.dataset.memo; if (!id) return;
    const n = S.projects.flatMap(p => p.ins).find(x => x.id === id); if (!n) return;
    const v = e.target.value.trim(); if (v === (n.memo || '')) return;
    if (v) n.memo = v; else delete n.memo;
    document.querySelectorAll('[data-memo]').forEach(x => { if (x.dataset.memo === id) { x.value = v; fit(x); } });
    save(); toast(v ? '메모를 저장했어요' : '메모를 지웠어요');
  });
  // 찾기 (/ 로 바로): 적는 대로 모든 프로젝트의 업무 · 인사이트를 모아 보여요 · Esc 로 닫기
  document.addEventListener('keydown', e => { const c = document.activeElement; if ((e.key === 'Delete' || e.key === 'Backspace') && c && c.matches && c.matches('.tk,.lv-r')) { e.preventDefault(); delTask(P(), c.dataset.id); } });
  document.addEventListener('keydown', e => { if (e.key === '[' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); sideFold(); } });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { const q = $('#wk-q'); if (q) { e.preventDefault(); q.focus(); q.select(); } } });
  const qIn = $('#wk-q');
  if (qIn) {
    qIn.addEventListener('input', () => { S.ui.q = qIn.value; if (qIn.value.trim()) { S.sel.col = 'q'; main(); side(); } else if (S.sel.col === 'q') { S.sel.col = null; render(); } });
    qIn.addEventListener('focus', () => { if (qIn.value.trim() && S.sel.col !== 'q') { S.sel.col = 'q'; render(); } });
    qIn.addEventListener('keydown', e => { if (e.key === 'Escape') { qIn.value = ''; S.ui.q = ''; if (S.sel.col === 'q') S.sel.col = null; render(); qIn.blur(); } });
  }

  /* ---------- 화면 밝기: ?mode= → 이 화면에서 고른 값 → Day by Day 설정 → 기기 ---------- */
  function setMode(dark) { document.body.dataset.mode = dark ? 'dark' : 'light'; const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#121214' : '#ffffff'; }
  (() => {
    const q = new URLSearchParams(location.search).get('mode');
    let pref = q; try { pref = pref || localStorage.getItem(KEY + '.mode'); if (!pref) pref = (JSON.parse(localStorage.getItem('daybyday.v1') || '{}').settings || {}).theme; } catch (e) { }
    setMode(pref === 'dark' || ((!pref || pref === 'system') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches));
  })();
  /* ---------- AI 업무 추천 (v220): 쌓인 업무 · 작업물 · 기록을 훑고 새 업무를 추천 → 모달에서 단계 · 마감 고르고 고른 것만 추가 ----------
     기존 업무는 지우거나 바꾸지 않아요(추가 제안만). 답은 p.rec 에 남기고(기기 간 동기화), 고치는 중인 안은 S.ui.rec (이 기기 화면 상태) */
  const REC = { on: false };
  const recK = p => 'rec' + p.id;
  function recInit(p) {
    const R = p.rec && p.rec.r; if (!R) { S.ui.rec = null; return; }
    const ref = iso(T0), ids = new Set(p.ms.map(m => m.id));
    S.ui.rec = { pid: p.id, at: p.rec.at, ed: (R.items || []).map(x => {
      const q = String(x.due || '').match(/(\d{1,2})\s*\/\s*(\d{1,2})/), m = ids.has(x.stage) ? x.stage : '';
      const g = m ? p.ms.find(y => y.id === m) : null, sp = g ? span(inG(p, g)) : null;
      let due = q ? mdIso(q[1], q[2], ref) : ''; if (!due || due < ref) due = sp && sp[1] >= ref ? sp[1] : addD(ref, 7);
      const dup = (x.dup || '').trim() && p.tasks.find(t => t.title.trim() === x.dup.trim()) ? x.dup.trim() : (x.dup || '').trim();
      return { on: !dup, title: x.title || '', desc: x.desc || '', why: x.why || '', ms: m, due, dup, added: false };
    }) };
  }
  // AI 가 고른 단계 (v235): 단계 목록에서 그 항목 옆에 작게 '추천' — 다른 단계로 바꿔도 AI 가 권한 곳이 보여요
  const recAi = (a, i) => { const x = a && a.r && (a.r.items || [])[i]; return x && x.stage ? String(x.stage) : ''; };
  const recEd = p => { if (p.rec && (!S.ui.rec || S.ui.rec.pid !== p.id || S.ui.rec.at !== p.rec.at)) recInit(p); return S.ui.rec && S.ui.rec.pid === p.id ? S.ui.rec : null; };
  function recBody(p) {
    const k = recK(p), a = p.rec, ed = a && recEd(p), run = busy(k);
    const what = '업무(제목 · 설명 · 할 일 · 상태 · 기간) · 단계 · 인사이트 · 방향(브리프) · AI 점검 · 작업물 기록 · Task Upload 기억 노트';
    const intro = `<div class="rc-intro"><p>지금까지 쌓인 업무와 작업물, 기록을 훑어보고 <b>새로 할 업무</b>를 추천해요. 있는 업무는 지우거나 바꾸지 않고, 고른 것만 단계에 더해요.</p>
      <dl class="rc-meta"><dt>보내는 기록</dt><dd>${what}</dd><dt>걸리는 시간</dt><dd>${aiEta('rec')}</dd><dt>예상 비용</dt><dd>${aiWon('rec', p) || '한 번에 수십 원'} 정도 · 이번 달 상한 ₩${capWon().toLocaleString('ko-KR')} 안에서만</dd></dl>
      <p class="rc-note">이 기록이 AI 회사(설정 → AI에서 고른 곳)로 보내져요.</p></div>`;
    const ms = [{ id: '', title: '단계 없음' }].concat(p.ms);
    const rows = ed ? ed.ed.map((x, i) => `<li class="rc-r${x.on ? ' on' : ''}${x.added ? ' added' : ''}">
        <label class="rc-ck"><input type="checkbox" data-rc="on" data-i="${i}" ${x.on ? 'checked' : ''} ${x.added ? 'disabled' : ''} aria-label="${esc(x.title)} 고르기"></label>
        <div class="rc-m"><input class="rc-t" data-rc="title" data-i="${i}" value="${esc(x.title)}" aria-label="업무 이름" ${x.added ? 'disabled' : ''}>
          <input class="rc-d" data-rc="desc" data-i="${i}" value="${esc(x.desc)}" placeholder="설명 추가" aria-label="업무 설명" ${x.added ? 'disabled' : ''}>
          ${x.why ? `<p class="rc-why">${esc(x.why)}</p>` : ''}${x.dup ? `<p class="rc-dup">비슷한 업무가 있어요 · ${esc(x.dup)}</p>` : ''}</div>
        <div class="rc-o">${x.added ? '<span class="rc-ok">추가함</span>' : `<select class="dt-sel" data-rc="ms" data-i="${i}" aria-label="넣을 단계">${ms.map(m => `<option value="${m.id}" ${m.id === x.ms ? 'selected' : ''}${m.id && m.id === recAi(a, i) ? ' data-tag="추천"' : ''}>${esc(m.title)}</option>`).join('')}</select>
          <label class="dpick rc-due"><span>${mdw(x.due)} 마감</span><input type="date" data-rc="due" data-i="${i}" value="${x.due}" aria-label="마감"></label>`}</div></li>`).join('') : '';
    const n = ed ? ed.ed.filter(x => x.on && !x.added && x.title.trim()).length : 0;
    const res = ed ? `${a.r.read ? `<p class="rc-read">${esc(a.r.read)}</p>` : ''}<ol class="rc-l">${rows || '<li class="rc-empty">추천할 새 업무가 없대요. 지금 업무로 충분해 보여요.</li>'}</ol>` : '';
    return `<div class="rc-h">${I.spark}<b>AI 업무 추천</b>${a ? `<span class="cap">${mdw(a.at)}${a.usd != null ? ' · 약 ' + wonOf(a.usd) : ''}</span>` : ''}<button class="ib rc-x" type="button" data-act="rec-x" aria-label="닫기">${I.x}</button></div>
      <div class="rc-b">${a ? res : intro}${aiState('rec', k)}${S.ui.aiNeed === 'rec' ? aiNeed() : ''}</div>
      <div class="rc-f">${a ? `<button class="btn btn--line btn--sm${run ? ' is-busy' : ''}" type="button" data-act="rec-run">${I.spark}다시 추천받기${wonTag('rec', p)}</button>` : ''}<span class="rc-sp"></span>
        ${a ? `<span class="rc-n num">${n}개 고름</span><button class="btn btn--line btn--sm" type="button" data-act="rec-x">닫기</button><button class="btn btn--primary btn--sm" type="button" data-act="rec-add" ${n ? '' : 'disabled'}>고른 업무 추가</button>`
          : `<button class="btn btn--line btn--sm" type="button" data-act="rec-x">닫기</button><button class="btn btn--primary btn--sm${run ? ' is-busy' : ''}" type="button" data-act="rec-run" ${run ? 'disabled' : ''}>${I.spark}추천 받기${wonTag('rec', p)}</button>`}</div>`;
  }
  function recModal() {
    let d = $('#wk-rec'); const p = P(), on = REC.on && p && !S.sel.col;
    if (!on) { if (d) d.remove(); return; }
    const sc = d ? d.querySelector('.rc-b').scrollTop : 0;
    if (!d) { d = document.createElement('div'); d.id = 'wk-rec'; d.className = 'wk-aim wk-rec'; document.body.append(d); }
    modalSet(d, 'rec-x', 'rc-p', '', `AI 업무 추천`, recBody(p));
    d.querySelector('.rc-b').scrollTop = sc;
  }
  function recRun(p) {
    const ms = p.ms.map(m => { const sp = span(inG(p, m)); return `- id ${m.id}: ${m.title}${sp ? ` (${md(sp[0])}–${md(sp[1])})` : ''}`; }).join('\n') || '(단계 없음)';
    runAI('rec', { id: p.id }, ctxOf(p) + topCtx(p) + `\n\n[단계 목록 · stage 에는 이 id 를 그대로]\n${ms}\n\n지금까지 쌓인 업무 · 작업물 · 인사이트 · 방향 기록 · AI 점검을 전반적으로 훑어보고, 목표와 방향에 비춰 앞으로 새로 해야 할 업무를 추천해 주세요. 이미 있는 업무와 같은 일은 빼고, 비슷하면 dup 에 그 업무 제목을 적어 주세요. 있는 업무를 고치거나 지우자는 제안은 하지 말고, 새로 더할 업무만요. 각 업무는 맞는 단계와 마감(M/D)을 골라 주세요.`, x => { p.rec = x; S.ui.rec = null; });
  }
  function recAdd(p) {
    const ed = recEd(p); if (!ed) return; let n = 0; const now = Date.now(), last = [];
    ed.ed.forEach((x, i) => { if (!x.on || x.added || !x.title.trim()) return;
      const g = x.ms && p.ms.find(m => m.id === x.ms), sp = g ? span(inG(p, g)) : null, due = x.due || addD(iso(T0), 7);
      let start = sp && sp[0] > iso(T0) ? sp[0] : iso(T0); if (start > due) start = due;
      const t = Object.assign({ id: 't' + now + 'r' + i, ms: g ? g.id : null, title: x.title.replace(/\s+/g, ' ').trim(), s: 'wait', start, due, after: [], notes: [], check: [], log: [] }, x.desc.trim() ? { desc: x.desc.trim() } : {});
      p.tasks.push(t); x.added = true; x.on = false; n++; last.push(t.id); });
    if (!n) return; if (S.sel.lay !== 'list') S.sel.view = 'flow'; render(); toast(`업무 ${n}개를 단계에 더했어요 · 있던 업무는 그대로예요`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; if (!/^rec-/.test(a)) return;
    const p = P(); e.stopPropagation();
    if (a === 'rec-open') { REC.on = true; S.ui.aiNeed = null; render(); }
    else if (a === 'rec-x') { REC.on = false; render(); }
    else if (a === 'rec-run') { if (!busy(recK(p))) recRun(p); }
    else if (a === 'rec-add') recAdd(p);
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset || !el.dataset.rc) return; const p = P(), ed = recEd(p); if (!ed) return; const x = ed.ed[+el.dataset.i]; if (!x) return;
    const w = el.dataset.rc;
    if (w === 'on') x.on = el.checked;
    else if (w === 'title') { const v = el.value.replace(/\s+/g, ' ').trim(); if (v) x.title = v; else el.value = x.title; return; }
    else if (w === 'desc') { x.desc = el.value.replace(/\s+/g, ' ').trim(); return; }
    else if (w === 'ms') x.ms = el.value;
    else if (w === 'due' && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) x.due = el.value;
    recModal(); const n = $('#wk-rec .rc-n'); n && n;
    const f = $('#wk-rec .rc-f [data-act=rec-add]'); if (f) f.disabled = !ed.ed.some(y => y.on && !y.added && y.title.trim());
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && REC.on && !DD.el) { REC.on = false; render(); } else if (e.key === 'Enter' && e.target.matches && e.target.matches('#wk-rec .rc-t,#wk-rec .rc-d')) { e.preventDefault(); e.target.blur(); } });

  /* ---------- 업무 AI insight (v221): 업무 하나의 설명 · 할 일 · 진행 상태를 읽고 상태 확인 · 방향 조언 · 제안 ----------
     답은 업무에 t.ti 로 남겨요(동기화) · 상세의 인사이트 구역에 AI 카드로 따로 보이고(내가 적은 인사이트와 구분), 전체는 모달에서.
     제안은 '할 일로'(이 업무 체크리스트) 또는 '업무로'(단계 · 마감 골라 새 업무, 이 업무 뒤에 이어 걸지 않음) — 있던 것은 고치지 않아요.
     다시 받으면 앞의 답은 t.tih(최근 5개)로 밀려나고, 다음 insight 때 '지난 insight'로 함께 읽어요. */
  const TI = { on: false, ed: null };
  const TIST = ['순조로움', '점검 필요', '막힐 위험', '방향 재검토'];
  const TICLS = { '순조로움': 'ok', '점검 필요': 'warn', '막힐 위험': 'bad', '방향 재검토': 'bad' };
  SC.ti = obj(['status', 'state', 'advice', 'sugs'], {
    status: { type: 'string', enum: TIST, description: '이 업무의 지금 상태 하나' },
    state: STR('지금 상태 1–2문장: 설명 · 할 일 · 진행 상태 · 기간을 보고 어디까지 왔고 무엇이 남았는지'),
    advice: STR('방향 조언 2–3문장: 이 업무가 프로젝트 목표 · 방향에 맞게 가고 있는지, 무엇에 집중하면 좋은지'),
    sugs: { type: 'array', description: '제안 2–4개 (새로 하면 좋은 일만, 이미 있는 할 일 · 업무와 겹치지 않게)', items: obj(['title', 'desc', 'why', 'kind', 'due'], {
      title: STR('바로 쓸 수 있는 짧은 행동 (20자 안팎)'), desc: STR('무엇을 어떻게 하는지 한 문장'), why: STR('왜 필요한지 한 문장'),
      kind: { type: 'string', enum: ['할 일', '업무'], description: '이 업무 안의 작은 일이면 할 일, 따로 기간이 필요한 일이면 업무' },
      due: STR('업무라면 마감 M/D, 할 일이면 빈 문자열') }) } });
  AIT.ti = [15, 45];
  const tiK = t => 'ti' + t.id;
  function tiEd(p, t) {
    const a = t.ti; if (!a) return null;
    if (TI.ed && TI.ed.tid === t.id && TI.ed.at === a.at && TI.ed.n === (a.r.sugs || []).length) return TI.ed;
    const ref = iso(T0), sp = hasMs(p, t) ? span(inG(p, p.ms.find(m => m.id === t.ms))) : null;
    TI.ed = { tid: t.id, at: a.at, n: (a.r.sugs || []).length, s: (a.r.sugs || []).map(x => {
      const q = String(x.due || '').match(/(\d{1,2})\s*\/\s*(\d{1,2})/); let due = q ? mdIso(q[1], q[2], ref) : '';
      if (!due || due < ref) due = sp && sp[1] >= ref ? sp[1] : addD(ref, 7);
      return { title: x.title || '', desc: x.desc || '', ms: hasMs(p, t) ? t.ms : '', due };
    }) };
    return TI.ed;
  }
  // 상세 패널: 인사이트 구역 맨 위 AI 카드 (요약만 · 전체는 모달)
  function tiCard(p, t) {
    const a = t.ti, k = tiK(t);
    if (!a) return busy(k) || (S.ui.aiErr && S.ui.aiErr.kind === 'ti' && TI.tid === t.id) ? `<div class="ti-c">${aiState('ti', k)}</div>` : '';
    const R = a.r, made = a.made || {}, n = (R.sugs || []).length, done = Object.keys(made).length;
    return `<button type="button" class="ti-c" data-act="ti-open"><span class="ti-ch">${I.spark}<b>AI insight</b><span class="ti-st" data-c="${TICLS[R.status] || ''}">${esc(R.status)}</span><time>${mdw(a.at)}</time></span>
      <span class="ti-s">${esc(R.state)}</span><span class="ti-more">제안 ${n}개${done ? ` · ${done}개 반영` : ''} · 자세히 보기${I.chR || '›'}</span></button>`;
  }
  function tiBody(p, t) {
    const a = t.ti, k = tiK(t), run = busy(k), ed = tiEd(p, t);
    const what = '이 업무(제목 · 설명 · 상태 · 기간 · 단계 · 먼저 끝낼 일 · 이어지는 일 · 할 일 · 이 업무의 인사이트 · 작업물 요약 · 지난 AI insight)와 프로젝트 목표 · 방향 · 다른 업무 목록';
    const intro = `<div class="rc-intro"><p>이 업무의 설명 · 할 일 · 진행 상태를 읽고 <b>지금 상태</b>, <b>방향 조언</b>, <b>제안</b>을 드려요. 제안이 괜찮으면 할 일이나 새 업무로 바로 넣을 수 있어요.</p>
      <dl class="rc-meta"><dt>보내는 기록</dt><dd>${what}</dd><dt>걸리는 시간</dt><dd>${aiEta('ti')}</dd><dt>예상 비용</dt><dd>${aiWon('ti', p, t) || '한 번에 수십 원'} 정도 · 이번 달 상한 ₩${capWon().toLocaleString('ko-KR')} 안에서만</dd></dl>
      <p class="rc-note">이 기록이 AI 회사(설정 → AI에서 고른 곳)로 보내져요.</p></div>`;
    let res = '';
    if (a) {
      const R = a.r, made = a.made || {}, ms = [{ id: '', title: '단계 없음' }].concat(p.ms);
      res = `<div class="ti-top"><span class="ti-st" data-c="${TICLS[R.status] || ''}">${esc(R.status)}</span><p>${esc(R.state)}</p></div>
        <div class="ti-sec"><h4>방향 조언</h4><p>${esc(R.advice)}</p></div>
        <div class="ti-sec"><h4>제안 <small>${(R.sugs || []).length}</small></h4><ol class="rc-l ti-l">${(R.sugs || []).map((x, i) => { const e = ed.s[i], m = made[i], mt = m && m !== 'ck' && tk(p, m);
          return `<li class="rc-r ti-r on${m ? ' added' : ''}"><span class="ti-k">${esc(x.kind)}</span>
          <div class="rc-m"><input class="rc-t" data-ti="title" data-i="${i}" value="${esc(e.title)}" aria-label="제안 이름" ${m ? 'disabled' : ''}>
            <input class="rc-d" data-ti="desc" data-i="${i}" value="${esc(e.desc)}" placeholder="설명 추가" aria-label="제안 설명" ${m ? 'disabled' : ''}>
            ${x.why ? `<p class="rc-why">${esc(x.why)}</p>` : ''}</div>
          <div class="rc-o">${m ? `<span class="rc-ok">${m === 'ck' ? '할 일로 넣음' : mt ? '업무로 만듦' : '반영함'}</span>` : `<select class="dt-sel" data-ti="ms" data-i="${i}" aria-label="업무로 넣을 단계">${ms.map(g => `<option value="${g.id}" ${g.id === e.ms ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select>
            <label class="dpick rc-due"><span>${mdw(e.due)} 마감</span><input type="date" data-ti="due" data-i="${i}" value="${e.due}" aria-label="업무로 넣을 때 마감"></label>
            <span class="ti-bs"><button type="button" class="btn btn--sm ${x.kind === '할 일' ? 'btn--primary' : 'btn--line'}" data-act="ti-ck" data-i="${i}">할 일로</button><button type="button" class="btn btn--sm ${x.kind === '업무' ? 'btn--primary' : 'btn--line'}" data-act="ti-task" data-i="${i}">업무로</button></span>`}</div></li>`; }).join('') || '<li class="rc-empty">더할 제안이 없대요. 지금 할 일로 충분해 보여요.</li>'}</ol></div>`;
    }
    return `<div class="rc-h">${I.spark}<b>AI insight</b><span class="ti-tt">${esc(t.title)}</span>${a ? `<span class="cap">${mdw(a.at)}${a.usd != null ? ' · 약 ' + wonOf(a.usd) : ''}</span>` : ''}<button class="ib rc-x" type="button" data-act="ti-x" aria-label="닫기">${I.x}</button></div>
      <div class="rc-b">${a ? res : intro}${aiState('ti', k)}${S.ui.aiNeed === 'ti' ? aiNeed() : ''}</div>
      <div class="rc-f">${a ? `<button class="btn btn--line btn--sm${run ? ' is-busy' : ''}" type="button" data-act="ti-run" ${run ? 'disabled' : ''}>${I.spark}다시 살펴보기${wonTag('ti', p, t)}</button>` : ''}<span class="rc-sp"></span>
        <button class="btn btn--line btn--sm" type="button" data-act="ti-x">닫기</button>${a ? '' : `<button class="btn btn--primary btn--sm${run ? ' is-busy' : ''}" type="button" data-act="ti-run" ${run ? 'disabled' : ''}>${I.spark}살펴보기${wonTag('ti', p, t)}</button>`}</div>`;
  }
  function tiModal() {
    let d = $('#wk-ti'); const p = P(), t = p && TI.on && !S.sel.col && tk(p, S.sel.task);
    if (!t) { if (d) d.remove(); if (TI.on && !t) TI.on = false; return; }
    const sc = d ? d.querySelector('.rc-b').scrollTop : 0;
    if (!d) { d = document.createElement('div'); d.id = 'wk-ti'; d.className = 'wk-aim wk-rec wk-ti'; document.body.append(d); }
    modalSet(d, 'ti-x', 'rc-p', '', `업무 AI insight`, tiBody(p, t));
    d.querySelector('.rc-b').scrollTop = sc;
  }
  function tiRun(p, t) {
    const w = t.after.map(i => tk(p, i)).filter(Boolean), nx = nexts(p, t), notes = p.ins.filter(n => n.task === t.id), fs = (p.files || []).filter(f => f.task === t.id);
    const L = [`\n\n[이 업무 자세히] ${t.title}`, `설명: ${t.desc || '(없음)'}`, `상태: ${ST[t.s]}${t.block ? ` · 막힘 ${blockedDays(t)}일째: ${t.block.why}` : ''} · 기간 ${mdw(t.start)} – ${mdw(t.due)} (${dueTxt(t.due)}) · 단계: ${msName(p, t)}`,
      `먼저 끝낼 일: ${w.map(x => `${x.title}(${ST[x.s]})`).join(', ') || '없음'} · 이어지는 일: ${nx.map(x => `${x.title}(${ST[x.s]})`).join(', ') || '없음'}`,
      `할 일: ${t.check.length ? t.check.map(c => (c[1] ? '[v] ' : '[ ] ') + c[0]).join(' / ') : '(없음)'}`];
    if (notes.length) L.push('이 업무의 인사이트:\n' + notes.map(n => `- ${md(n.date)} ${insTx(n)}`).join('\n'));
    if (fs.length) L.push('이 업무의 작업물:\n' + fs.map(f => `- ${md(f.at)} ${f.title}${f.memo ? ` · 메모: ${f.memo}` : ''}${f.ai ? ` · AI 파악: ${f.ai.what}` : ''}`).join('\n'));
    const old = (t.tih || []).concat(t.ti ? [t.ti] : []);
    if (old.length) L.push('지난 AI insight:\n' + old.slice(-3).map(x => `- ${md(x.at)} ${x.r.status}: ${x.r.state} / ${x.r.advice}`).join('\n'));
    TI.tid = t.id;
    runAI('ti', { id: t.id }, ctxOf(p, t) + L.join('\n') + `\n\n이 업무 하나를 살펴봐 주세요. 설명 · 할 일 · 진행 상태 · 기간을 보고 지금 상태를 확인하고, 프로젝트 목표 · 방향에 비춰 방향을 조언하고, 새로 하면 좋은 일을 제안해 주세요. 이미 있는 할 일 · 업무와 겹치는 제안은 빼고, 있는 것을 고치거나 지우자는 제안은 하지 말아 주세요.`,
      x => { if (t.ti) t.tih = (t.tih || []).concat({ at: t.ti.at, r: { status: t.ti.r.status, state: t.ti.r.state, advice: t.ti.r.advice, sugs: (t.ti.r.sugs || []).map(y => ({ kind: y.kind, title: y.title, desc: y.desc })) }, model: t.ti.model, usd: t.ti.usd }).slice(-5); t.ti = x; TI.ed = null; });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; if (!/^ti-/.test(a)) return;
    const p = P(), t = tk(p, S.sel.task); e.stopPropagation(); if (!t) return;
    if (a === 'ti-open') { TI.on = true; S.ui.aiNeed = null; render(); }
    else if (a === 'ti-x') { TI.on = false; render(); }
    else if (a === 'ti-run') { if (!busy(tiK(t))) tiRun(p, t); }
    else if (a === 'ti-ck' || a === 'ti-task') {
      const i = +b.dataset.i, ed = tiEd(p, t), x = ed && ed.s[i]; if (!x || !x.title.trim() || (t.ti.made || {})[i]) return;
      if (a === 'ti-ck') { t.check.push([x.title.replace(/\s+/g, ' ').trim(), false]); t.ti.made = Object.assign({}, t.ti.made, { [i]: 'ck' }); render(); toast('이 업무의 할 일로 넣었어요'); return; }
      const g = x.ms && p.ms.find(m => m.id === x.ms), sp = g ? span(inG(p, g)) : null, due = x.due || addD(iso(T0), 7);
      let start = sp && sp[0] > iso(T0) ? sp[0] : iso(T0); if (start > due) start = due;
      const n = Object.assign({ id: 't' + Date.now() + 'i' + i, ms: g ? g.id : null, title: x.title.replace(/\s+/g, ' ').trim(), s: 'wait', start, due, after: [], notes: [], check: [], log: [] }, x.desc.trim() ? { desc: x.desc.trim() } : {});
      p.tasks.splice(p.tasks.indexOf(t) + 1, 0, n); t.ti.made = Object.assign({}, t.ti.made, { [i]: n.id }); render(); toast(`‘${n.title}’ 업무를 ${g ? `‘${g.title}’ 단계에` : ''} 더했어요`);
    }
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset || !el.dataset.ti) return; const p = P(), t = tk(p, S.sel.task), ed = t && tiEd(p, t); if (!ed) return; const x = ed.s[+el.dataset.i]; if (!x) return;
    const w = el.dataset.ti;
    if (w === 'title') { const v = el.value.replace(/\s+/g, ' ').trim(); if (v) x.title = v; else el.value = x.title; return; }
    if (w === 'desc') { x.desc = el.value.replace(/\s+/g, ' ').trim(); return; }
    if (w === 'ms') x.ms = el.value; else if (w === 'due' && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) x.due = el.value;
    tiModal();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && TI.on && !DD.el) { TI.on = false; render(); } else if (e.key === 'Enter' && e.target.matches && e.target.matches('#wk-ti .rc-t,#wk-ti .rc-d')) { e.preventDefault(); e.target.blur(); } });

  /* ---------- AI 기록 (v223): 프로젝트 AI insight(점검 p.checks, 최근 20) · 업무별 AI insight(t.ti + t.tih) 를 날짜순으로 ----------
     직접 적는 '인사이트' 탭과 따로 · 읽기 전용 · 펼치면 그때의 진행 점검 · 집중할 것 · 놓친 것 · 방향 / 업무 조언 · 제안 */
  function aihItems(p) {
    const L = [];
    (p.checks || []).filter(c => c && c.r && (!c.demo || S.sample)).forEach((c, i) => L.push({ k: 'pj', key: 'c' + i + c.at, at: c.at, a: c }));
    p.tasks.forEach(t => (t.tih || []).concat(t.ti ? [t.ti] : []).forEach((x, i) => x && x.r && L.push({ k: 'tk', key: 't' + t.id + i, at: x.at, a: x, t, cur: x === t.ti })));
    return L.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : (a.k === 'pj' ? -1 : 1));
  }
  function aihView(p) {
    const f = S.sel.aihV || 'all', all = aihItems(p), xs = all.filter(x => f === 'all' || x.k === f), op = S.ui.aih || (S.ui.aih = {});
    const li = (h, arr) => arr && arr.length ? `<div class="ah-s"><b>${h}</b><ul>${arr.map(v => `<li>${v}</li>`).join('')}</ul></div>` : '';
    const para = (h, v) => v ? `<div class="ah-s"><b>${h}</b><p>${esc(v)}</p></div>` : '';
    const row = x => { const R = x.a.r, o = !!op[x.key];
      const head = x.k === 'pj' ? `<span class="ah-k">프로젝트 점검</span><span class="ti-st" data-c="${DIRCLS[R.status] || ''}">${esc(R.status || '')}</span>`
        : `<span class="ah-k">업무</span><a class="ah-t" data-act="task" data-id="${x.t.id}">${esc(x.t.title)}</a><span class="ti-st" data-c="${TICLS[R.status] || ''}">${esc(R.status || '')}</span>`;
      const body = x.k === 'pj' ? para('진행 점검', R.review) + li('집중할 것', (R.push || []).map(y => `<em>${esc(y.task)}</em> · ${esc(y.why)}`)) + li('놓치고 있는 것', (R.missing || []).map(esc)) + para('다음 방향', R.next)
        : para('방향 조언', R.advice) + li('제안', (R.sugs || []).map(y => `<em>${esc(y.kind || '')}</em> ${esc(y.title)}${y.desc ? ` · ${esc(y.desc)}` : ''}`));
      return `<div class="ins ah${o ? ' is-open' : ''}"><time>${mdw(x.at)}</time><div><div class="ah-h">${head}${x.cur || (x.k === 'pj' && p.ai === x.a) ? '<span class="ah-now">지금 화면</span>' : ''}</div>
        <p>${esc(x.k === 'pj' ? R.summary : R.state)}</p>${o ? `<div class="ah-b">${body}${x.a.model ? `<p class="ah-f">${esc(x.a.model)}${x.a.usd != null ? ' · 약 ' + wonOf(x.a.usd) : ''}</p>` : ''}</div>` : ''}</div>
        <div class="act"><button class="ah-o" type="button" data-act="aih-o" data-k="${x.key}" aria-expanded="${o}">${o ? '접기' : '펼치기'}${I.chD}</button></div></div>`; };
    const n = k => all.filter(x => x.k === k).length;
    return `<div class="ins-bar"><div class="seg fl-seg" role="group" aria-label="보기">${[['all', '전체', all.length], ['pj', '프로젝트 점검', n('pj')], ['tk', '업무별', n('tk')]].map(([v, l, c]) => `<button type="button" data-act="aih-v" data-v="${v}" aria-pressed="${f === v}">${l}<small>${c}</small></button>`).join('')}</div>
      <p class="ah-hint">AI가 만든 점검과 업무 insight를 날짜순으로 모아요 · 직접 적은 기록은 인사이트 탭에</p></div>
      <div class="ins-l">${xs.map(row).join('') || `<div class="ins"><time></time><p style="color:var(--color-text-5)">${f === 'tk' ? '아직 업무별 AI insight가 없어요 · 업무 상세의 인사이트 옆 AI insight로 만들어요' : '아직 AI 기록이 없어요 · 위쪽 AI insight에서 점검하면 여기에 쌓여요'}</p></div>`}</div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="aih-"]'); if (!b) return; e.stopPropagation();
    if (b.dataset.act === 'aih-v') S.sel.aihV = b.dataset.v; else { const o = S.ui.aih || (S.ui.aih = {}); o[b.dataset.k] = !o[b.dataset.k]; }
    render();
  }, true);

  /* ---------- 지금 실행할 일 순서 (v223 → v232): 따로 있던 순서 창을 Today 창의 'Top 5' 탭으로 합쳤어요 ----------
     연필은 Top 5 탭, Today 막대는 Today 탭으로 열려요. 왼쪽은 단계별 열린 업무(지금 몇 번째인지), 오른쪽은 우선순위 순서.
     끌거나 ↑↓ 로 옮기면 바로 p.order(동기화)에 저장 · 앞 5개가 '지금 실행할 일'. '자동 순서로'는 p.order 를 지워 원래 계산(막힘 · 마감 · 뒤 일정)으로 */
  const PO = { drag: null, pick: null };
  const PO_GRIP = '<svg class="i s" viewBox="0 0 16 16"><path d="M6 3.5h.01M10 3.5h.01M6 8h.01M10 8h.01M6 12.5h.01M10 12.5h.01" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const PO_UP = '<svg class="i s" viewBox="0 0 16 16"><path d="m4 10 4-4 4 4"/></svg>', PO_DN = '<svg class="i s" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>';
  const poAuto = p => openList(p, true).map(x => x.t.id);
  function poSet(p, ids, msg) { const au = poAuto(p); if (ids.join() === au.join()) delete p.order; else p.order = ids.slice(); render(); if (msg) toast(msg); }
  function poTop(p) {
    const ids = openList(p).map(x => x.t.id), rk = Object.fromEntries(ids.map((id, i) => [id, i + 1])), mine = !!(p.order && p.order.length);
    const left = groups(p).map(m => ({ m, ts: inG(p, m).filter(t => rk[t.id]).sort((a, b) => rk[a.id] - rk[b.id]) })).filter(x => x.ts.length);
    const rows = ids.map((id, i) => { const t = tk(p, id);
      return `${i === 5 ? '<li class="po-cut" aria-hidden="true"><span>여기까지 Top 5</span></li>' : ''}<li class="po-r${i < 5 ? ' is-top' : ''}" draggable="true" data-id="${id}">
        <span class="po-g" aria-hidden="true">${PO_GRIP}</span><span class="po-n num">${i + 1}</span>
        <span class="po-t"><b>${esc(t.title)}</b><small>${esc(msName(p, t))}</small></span>
        <span class="st" data-s="${t.s}">${ST[t.s]}</span>${glDue(t)}
        <span class="po-mv"><button type="button" class="ib" data-act="po-up" data-i="${i}" aria-label="${esc(t.title)} 위로" ${i ? '' : 'disabled'}>${PO_UP}</button><button type="button" class="ib" data-act="po-dn" data-i="${i}" aria-label="${esc(t.title)} 아래로" ${i < ids.length - 1 ? '' : 'disabled'}>${PO_DN}</button></span></li>`; }).join('');
    return `<div class="rc-b gl-b gl-two po-two">
        <section class="gl-pane gl-all"><h4>단계별 업무<small>번호는 지금 순서 · 끌어서 오른쪽 자리에 놓기</small></h4>
          ${left.map(({ m, ts }) => `<div class="gl-sg"><h5>${esc(m.title)}<small>${ts.length}</small></h5><ol class="gl-l">${ts.map(t => `<li class="gl-r po-pk${rk[t.id] <= 5 ? ' is-top' : ''}" draggable="true" data-id="${t.id}"><span class="po-rk num">${rk[t.id]}</span><button type="button" class="gl-t" data-act="gl-task" data-id="${t.id}"><span class="st" data-s="${t.s}">${ST[t.s]}</span><b>${esc(t.title)}</b></button>
            ${glDue(t)}${rk[t.id] > 5 ? `<button type="button" class="btn btn--line btn--sm gl-mk" data-act="po-in" data-id="${t.id}">Top 5로</button>` : '<span class="po-in-on">Top 5</span>'}</li>`).join('')}</ol></div>`).join('') || '<p class="gl-empty">열린 업무가 없어요</p>'}</section>
        <section class="gl-pane po-pane"><h4>우선순위<small>${mine ? '내가 정한 순서' : '자동 순서 · 막힘 · 마감 · 뒤 일정'}</small></h4>
          <ol class="po-l">${rows || '<li class="gl-empty">열린 업무가 없어요</li>'}</ol>
          <div class="po-ft"><p class="gl-note">끌거나 ↑ ↓ 로 옮기면 바로 저장돼요 · 위의 5개가 ‘지금 실행할 일’</p><button class="btn btn--line btn--sm" type="button" data-act="po-auto" ${mine ? '' : 'disabled'}>${AIC.re}자동 순서로</button></div></section></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="po-"]'); if (!b) return; e.stopPropagation();
    const p = P(), a = b.dataset.act, i = +b.dataset.i, ids = openList(p).map(x => x.t.id);
    if (a === 'po-open') { GL.v = 'top'; render(); }
    else if (a === 'po-up' || a === 'po-dn') { const j = a === 'po-up' ? i - 1 : i + 1; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; poSet(p, ids); const f = $(`#wk-gl [data-act=${a}][data-i="${j}"]`); f && !f.disabled && f.focus(); }
    else if (a === 'po-in') { const id = b.dataset.id, r = ids.filter(x => x !== id); r.splice(Math.min(4, r.length), 0, id); poSet(p, r, `${tk(p, id).title} · Top 5에 넣었어요`); }
    else if (a === 'po-auto') { delete p.order; render(); toast('자동 순서로 되돌렸어요'); }
  }, true);
  // 오른쪽 우선순위 안에서 끌어 옮기기 · 왼쪽에서 끌어 와 원하는 자리에 놓기 — 끄는 동안 자리를 바로 보여 주고, 놓으면 저장
  const poOver = (e, el) => { const L = $('#wk-gl .po-l'); if (!L) return; const r = e.target.closest && e.target.closest('#wk-gl .po-r');
    if (r && r !== el) { const bx = r.getBoundingClientRect(); L.insertBefore(el, e.clientY > bx.top + bx.height / 2 ? r.nextSibling : r); }
    else if (!r && e.target.closest && e.target.closest('#wk-gl .po-pane') && L.lastElementChild !== el) { const rs = L.querySelectorAll('.po-r'), last = rs[rs.length - 1]; if (last && e.clientY > last.getBoundingClientRect().bottom) L.append(el); } };
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('#wk-gl .po-r'); if (!r) return; PO.drag = r; r.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', r.dataset.id); } catch (x) { } });
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('#wk-gl .po-pk'); if (!r) return; const src = $(`#wk-gl .po-r[data-id="${r.dataset.id}"]`); if (!src) return; PO.drag = src; PO.pick = r; src.classList.add('is-drag'); r.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', r.dataset.id); } catch (x) { } });
  document.addEventListener('dragover', e => { if (!PO.drag) return; if (e.target.closest && e.target.closest('#wk-gl .po-pane')) { e.preventDefault(); poOver(e, PO.drag); } });
  document.addEventListener('drop', e => { if (PO.drag) e.preventDefault(); });
  document.addEventListener('dragend', () => { if (!PO.drag) return; const p = P(), ids = [...document.querySelectorAll('#wk-gl .po-r')].map(x => x.dataset.id), was = openList(p).map(x => x.t.id), pk = PO.pick;
    PO.drag = null; PO.pick = null; if (ids.join() !== was.join()) poSet(p, ids, pk ? `${tk(p, pk.dataset.id).title} · ${ids.indexOf(pk.dataset.id) + 1}번째로 옮겼어요` : ''); else render(); });

  /* ---------- 기록 달력 (v227): 띠의 달력 아이콘 → 오른쪽 서랍(방향 서랍과 같은 틀) ----------
     위: 한 달 달력 · 프로젝트 기간은 옅은 바탕 · 날마다 한 양을 점 진하기(0–4)로 · '오늘로' 정한 일을 그날 다 끝낸 날은 ✓
     아래: 고른 날의 기록 — 끝낸 업무 · 오늘로 정한 일 달성 · 시작 · 막힘 · 인사이트 · 올린 자료 · AI 점검/insight
     기록 출처: 업무 상태 기록(t.log) · 오늘 지정(t.today, 마지막 지정만) · 인사이트 날짜 · 작업물/묶음 날짜 · AI 결과 날짜. 상태를 안 바꾸고 지난 일은 비어 보일 수 있어요 */
  const LC = { on: false, m: null, d: null };
  function lcDay(p, d) {
    const R = { done: [], doing: [], block: [], td: [], ins: [], files: [], ai: [] };
    p.tasks.forEach(t => {
      (t.log || []).forEach(l => { if (l.d === d && R[l.s]) R[l.s].push(t); });
      if (t.today === d) R.td.push({ t, ok: (t.log || []).some(l => l.d === d && l.s === 'done') || (t.s === 'done' && d === iso(T0)) });
      (t.tih || []).concat(t.ti ? [t.ti] : []).forEach(x => { if (x && x.at === d) R.ai.push({ k: '업무 insight', txt: x.r.state, t }); });
      if (t.ai && !t.ai.demo && t.ai.at === d && t.ai.r) R.ai.push({ k: '풀 방법', txt: t.ai.r.guess, t });
    });
    p.ins.forEach(n => { if (n.date === d) R.ins.push(n); });
    const fids = new Set();
    (p.files || []).filter(f => !f.demo || S.sample).forEach(f => { if (f.at === d) { R.files.push({ title: f.title, t: tk(p, f.task) }); fids.add(f.id); } });
    ((p.up && p.up.bundles) || []).forEach(b => { if (b.at === d && !fids.has(b.fid)) R.files.push({ title: b.title + ` (자료 ${b.mats.length}개)` }); });
    (p.checks || []).filter(c => c && c.r && (!c.demo || S.sample)).forEach(c => { if (c.at === d) R.ai.push({ k: '프로젝트 점검', txt: c.r.summary }); });
    const n = R.done.length * 3 + R.doing.length + R.block.length + R.ins.length * 2 + R.files.length * 2 + R.ai.length + R.td.filter(x => x.ok).length;
    R.n = n; R.lv = !n ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4; R.all = R.td.length && R.td.every(x => x.ok);
    return R;
  }
  function lcView(p) {
    const today = iso(T0), m0 = LC.m ? pd(LC.m) : new Date(T0.getFullYear(), T0.getMonth(), 1), sel = LC.d || today;
    const y = m0.getFullYear(), mo = m0.getMonth(), first = new Date(y, mo, 1), wd = (first.getDay() + 6) % 7, nd = new Date(y, mo + 1, 0).getDate();
    const cells = Math.ceil((wd + nd) / 7) * 7, s0 = new Date(first.getTime() - wd * DAY);
    let act = 0, tdAll = 0;
    const grid = Array.from({ length: cells }, (_, i) => { const dt = new Date(s0.getTime() + i * DAY), k = iso(dt), out = dt.getMonth() !== mo, R = lcDay(p, k);
      if (!out && R.n) act++; if (!out && R.all) tdAll++;
      const inPj = k >= p.start && k <= p.end;
      return `<button type="button" class="lc-c${out ? ' out' : ''}${inPj ? ' pj' : ''}${k === today ? ' now' : ''}${k === sel ? ' on' : ''}${k > today ? ' fut' : ''}" data-act="lc-d" data-d="${k}" aria-pressed="${k === sel}" aria-label="${mdw(k)} 기록 ${R.n ? '있음' : '없음'}">
        <span class="num">${dt.getDate()}</span><i class="lc-dot" data-l="${R.lv}"></i>${R.all ? `<b class="lc-ok" aria-label="오늘로 정한 일 다 끝냄">${LC_OK}</b>` : ''}</button>`; }).join('');
    const R = lcDay(p, sel), tl = t => `<button type="button" class="lc-tk" data-act="lc-task" data-id="${t.id}"><span class="st" data-s="${t.s}"></span>${esc(t.title)}</button>`;
    const sec = (h, n, body) => n ? `<div class="lc-s"><h4>${h} <small>${n}</small></h4>${body}</div>` : '';
    const empty = !R.n && !R.td.length;
    return `<div class="lc-top"><button class="ib" type="button" data-act="lc-m" data-v="-1" aria-label="이전 달">${I.lt}</button><b class="num">${y}년 ${mo + 1}월</b><button class="ib" type="button" data-act="lc-m" data-v="1" aria-label="다음 달">${I.gt}</button>
        <button class="btn btn--line btn--sm" type="button" data-act="lc-today">오늘</button><span class="lc-sum">기록한 날 <b class="num">${act}</b>일${tdAll ? ` · 오늘 할 일 다 끝낸 날 <b class="num">${tdAll}</b>일` : ''}</span></div>
      <div class="lc-g">${['월', '화', '수', '목', '금', '토', '일'].map((w, i) => `<span class="lc-w${i > 4 ? ' we' : ''}">${w}</span>`).join('')}${grid}</div>
      <p class="lc-key"><span><i class="lc-sw pj"></i>프로젝트 기간</span><span><i class="lc-dot" data-l="1"></i><i class="lc-dot" data-l="2"></i><i class="lc-dot" data-l="4"></i>한 양</span><span><b class="lc-ok">${LC_OK}</b>오늘로 정한 일 다 끝냄</span></p>
      <section class="lc-day"><div class="lc-dh"><h3>${mdw(sel)}${sel === today ? ' · 오늘' : ''}</h3>${R.td.length ? `<span class="lc-td${R.all ? ' ok' : ''}">오늘로 정한 일 <b class="num">${R.td.filter(x => x.ok).length}/${R.td.length}</b></span>` : ''}</div>
        ${empty ? `<p class="lc-empty">${sel > today ? '아직 오지 않은 날이에요' : '이날 남은 기록이 없어요 · 업무 상태를 바꾸거나 인사이트 · 자료를 남기면 그날 기록에 쌓여요'}</p>` : `
        ${sec('끝낸 업무', R.done.length, R.done.map(tl).join(''))}
        ${sec('오늘로 정한 일', R.td.length, R.td.map(x => `<div class="lc-tdr${x.ok ? ' ok' : ''}">${x.ok ? LC_OK : '<i></i>'}${tl(x.t)}</div>`).join(''))}
        ${sec('시작한 업무', R.doing.length, R.doing.map(tl).join(''))}
        ${sec('막힌 업무', R.block.length, R.block.map(tl).join(''))}
        ${sec('인사이트', R.ins.length, R.ins.map(n => `<p class="lc-tx">${esc(n.text)}</p>${n.memo ? `<p class="ins-mt">${esc(n.memo)}</p>` : ''}`).join(''))}
        ${sec('올린 자료', R.files.length, R.files.map(f => `<p class="lc-tx">${esc(f.title)}${f.t ? `<small> · ${esc(f.t.title)}</small>` : ''}</p>`).join(''))}
        ${sec('AI', R.ai.length, R.ai.map(a => `<p class="lc-tx"><span class="ah-k">${a.k}</span>${a.t ? `<small>${esc(a.t.title)}</small> ` : ''}${esc(a.txt || '')}</p>`).join(''))}`}</section>`;
  }
  const LC_OK = '<svg class="i s" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.9 2.9 6.1-6.6"/></svg>';
  function lcDrawer() {
    let d = $('#wk-lc'); const p = P(), on = LC.on && p && !S.sel.col;
    if (!d) { d = document.createElement('div'); d.id = 'wk-lc'; d.className = 'wk-dr wk-lc'; d.innerHTML = '<div class="dr-scrim" data-act="lc-x"></div><section class="dr-p" role="dialog" aria-modal="true" aria-label="기록 달력"></section>'; document.body.append(d); }
    d.classList.toggle('is-on', !!on); if (!on) return;
    const pn = d.querySelector('.dr-p'), bd = pn.querySelector('.dr-b'), top = bd ? bd.scrollTop : 0;
    pn.innerHTML = `<header class="dr-h"><div class="dr-ht"><small>기록 달력</small><h2>${esc(p.title)}</h2><p class="dr-meta"><span>기간 ${mdw(p.start)} ~ ${mdw(p.end)}</span><i></i><span>날마다 어떻게 기록해 왔는지</span></p></div>
      <button class="ib" type="button" data-act="lc-x" aria-label="닫기">${I.x}</button></header><div class="dr-b lc-b">${lcView(p)}</div>`;
    pn.querySelector('.dr-b').scrollTop = top;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="lc-"]'); if (!b) return; e.stopPropagation(); e.preventDefault();
    const a = b.dataset.act, p = P();
    if (a === 'lc-open') { LC.on = true; LC.d = iso(T0); LC.m = null; }
    else if (a === 'lc-x') LC.on = false;
    else if (a === 'lc-d') { LC.d = b.dataset.d; const dd = pd(LC.d), m0 = LC.m ? pd(LC.m) : T0; if (dd.getMonth() !== m0.getMonth() || dd.getFullYear() !== m0.getFullYear()) LC.m = iso(new Date(dd.getFullYear(), dd.getMonth(), 1)); }
    else if (a === 'lc-m') { const m0 = LC.m ? pd(LC.m) : new Date(T0.getFullYear(), T0.getMonth(), 1); LC.m = iso(new Date(m0.getFullYear(), m0.getMonth() + +b.dataset.v, 1)); }
    else if (a === 'lc-today') { LC.m = null; LC.d = iso(T0); }
    else if (a === 'lc-task') { LC.on = false; S.sel.task = b.dataset.id; render(); return; }
    lcDrawer(); if (a === 'lc-open') { const x = $('#wk-lc .dr-h .ib'); x && x.focus({ preventScroll: true }); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && LC.on && !DD.el) { LC.on = false; lcDrawer(); } });

  /* ---------- Finish · Today 누르면 업무 목록 (v227) ----------
     Finish: 단계별로 전체 업무 · 끝낸 것과 남은 것 (진척도 계산과 같은 묶음) · Today: 오늘로 정했거나 오늘 끝낸 업무 + 오늘로 정할 만한 업무(지금 실행할 일)
     줄을 누르면 그 업무 상세로 · Today 쪽은 ☀ 로 바로 정하고 빼요 */
  const GL = { v: null };
  function glRow(p, t, td) {
    return `<li class="gl-r${t.s === 'done' ? ' is-done' : ''}"><button type="button" class="gl-t" data-act="gl-task" data-id="${t.id}"><span class="st" data-s="${t.s}">${ST[t.s]}</span><b>${esc(t.title)}</b>${td ? `<small>${esc(msName(p, t))}</small>` : ''}</button>
      ${t.s === 'done' ? `<span class="gl-d num">${doneTxt(t)}</span>` : glDue(t)}${td === 'sug' ? `<button type="button" class="btn btn--line btn--sm gl-mk" data-act="today" data-id="${t.id}">${I.today}오늘로 만들기</button>` : ''}</li>`;
  }
  // Today 의 오늘 몫 중 아직 안 끝낸 업무: 여기서 바로 고치고(이름 · 상태) · 끌어서 순서 바꾸고(p.tdOrd) · 오늘에서 빼기
  function glEdRow(p, t) {
    return `<li class="gl-r gl-ed" draggable="true" data-id="${t.id}"><span class="po-g" aria-hidden="true">${PO_GRIP}</span>
      <select class="dt-sel gl-st" data-gl="st" data-id="${t.id}" aria-label="${esc(t.title)} 상태">${Object.keys(ST).map(k => `<option value="${k}" ${t.s === k ? 'selected' : ''}>${ST[k]}</option>`).join('')}</select>
      <input class="rc-t gl-ti" data-gl="title" data-id="${t.id}" value="${esc(t.title)}" maxlength="60" aria-label="업무 이름 고치기">
      ${glDue(t)}
      <button type="button" class="ib gl-go" data-act="gl-task" data-id="${t.id}" aria-label="${esc(t.title)} 자세히" title="자세히">${I.chR}</button>
      <button type="button" class="ib gl-out" data-act="today" data-id="${t.id}" aria-label="오늘에서 빼기" title="오늘에서 빼기">${I.x}</button></li>`;
  }
  // 마감 고르기 (v231): 날짜를 누르면 달력이 떠요 · 고르면 그 업무의 마감으로 저장 (시작이 더 늦으면 시작도 맞춤)
  const glDue = t => t.repeat ? '<span class="gl-d"></span>' : `<button type="button" class="gl-d gl-due num${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}${RP.id === t.id ? ' on' : ''}" data-act="rp-open" data-id="${t.id}" title="마감 바꾸기" aria-label="${esc(t.title)} 마감 ${md(t.due)} · 바꾸기">${md(t.due)} · ${dueTxt(t.due)}</button>`;
  /* 마감 달력 (v231): 날짜를 누르면 그 자리에 작은 달력 · 오늘(또는 시작일)부터 마감까지 띠로 칠해 기간이 보여요 · 날을 누르면 마감으로 · 올리면 미리 보기 */
  const RP = { id: null, m: null, hv: null, el: null };
  function rpDraw() {
    const p = P(), t = RP.id && tk(p, RP.id), a = RP.el && document.contains(RP.el) ? RP.el : null;
    let d = $('#wk-rp'); if (!t || !a) { if (d) d.remove(); RP.id = null; return; }
    if (!d) { d = document.createElement('div'); d.id = 'wk-rp'; d.className = 'wk-rp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '마감 고르기'); document.body.append(d); }
    const today = iso(T0), from = t.start > today ? t.start : today, end = RP.hv || t.due, m0 = RP.m ? pd(RP.m) : new Date(pd(t.due).getFullYear(), pd(t.due).getMonth(), 1);
    const y = m0.getFullYear(), mo = m0.getMonth(), wd = (new Date(y, mo, 1).getDay() + 6) % 7, nd = new Date(y, mo + 1, 0).getDate(), cells = Math.ceil((wd + nd) / 7) * 7, s0 = new Date(y, mo, 1 - wd);
    const lo = end < from ? end : from, hi = end < from ? from : end, n = Math.round((pd(end) - pd(today)) / DAY);
    d.innerHTML = `<div class="rp-h"><button type="button" class="ib" data-act="rp-m" data-v="-1" aria-label="이전 달">${I.lt}</button><b class="num">${y}년 ${mo + 1}월</b><button type="button" class="ib" data-act="rp-m" data-v="1" aria-label="다음 달">${I.gt}</button></div>
      <div class="rp-g">${['월', '화', '수', '목', '금', '토', '일'].map(w => `<span class="rp-w">${w}</span>`).join('')}${Array.from({ length: cells }, (_, i) => { const dt = new Date(s0.getFullYear(), s0.getMonth(), s0.getDate() + i), k = iso(dt), inR = k >= lo && k <= hi;
        return `<button type="button" class="rp-c${dt.getMonth() !== mo ? ' out' : ''}${inR ? ' in' : ''}${k === lo ? ' lo' : ''}${k === hi ? ' hi' : ''}${k === today ? ' now' : ''}${k === end ? ' end' : ''}${k < today ? ' past' : ''}" data-act="rp-pick" data-d="${k}"><span>${dt.getDate()}</span></button>`; }).join('')}</div>
      <p class="rp-f"><span>${md(from)}${from === today ? ' 오늘' : ' 시작'}</span><i></i><b>${mdw(end)} 마감</b><em class="num">${n === 0 ? '오늘까지' : n > 0 ? `${n + 1}일` : `${-n}일 지남`}</em></p>`;
    const r = a.getBoundingClientRect(), w = 264, h = d.offsetHeight || 300;
    let x = Math.min(window.innerWidth - w - 12, Math.max(12, r.right - w)), yy = r.bottom + 6; if (yy + h > window.innerHeight - 12) yy = Math.max(12, r.top - h - 6);
    d.style.left = x + 'px'; d.style.top = yy + 'px';
  }
  function rpClose() { RP.id = null; RP.el = null; RP.hv = null; RP.m = null; const d = $('#wk-rp'); if (d) d.remove(); document.querySelectorAll('.gl-due.on').forEach(x => x.classList.remove('on')); }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="rp-"]');
    if (!b) return;
    e.stopPropagation(); const a = b.dataset.act, p = P();
    if (a === 'rp-open') { if (RP.id === b.dataset.id) { rpClose(); return; } rpClose(); RP.id = b.dataset.id; RP.el = b; b.classList.add('on'); rpDraw(); }
    else if (a === 'rp-m') { const t = tk(p, RP.id), m0 = RP.m ? pd(RP.m) : new Date(pd(t.due).getFullYear(), pd(t.due).getMonth(), 1); RP.m = iso(new Date(m0.getFullYear(), m0.getMonth() + +b.dataset.v, 1)); rpDraw(); }
    else if (a === 'rp-pick') { const t = tk(p, RP.id); if (!t) return; t.due = b.dataset.d; if (t.start > t.due) t.start = t.due; rpClose(); render(); toast(`${t.title} · 마감 ${mdw(t.due)} · ${dueTxt(t.due)}`); }
  }, true);
  // 바깥을 누르면 달력만 닫혀요 (모달은 그대로) — window 에서 먼저 받아 다른 처리보다 앞서요
  window.addEventListener('click', e => { if (!RP.id || (e.target.closest && e.target.closest('#wk-rp,[data-act^="rp-"]'))) return; rpClose(); e.stopPropagation(); e.preventDefault(); }, true);
  document.addEventListener('mouseover', e => { if (!RP.id) return; const c = e.target.closest && e.target.closest('#wk-rp .rp-c'); const v = c ? c.dataset.d : null; if (v !== RP.hv) { RP.hv = v; rpDraw(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && RP.id) { e.stopImmediatePropagation(); rpClose(); } }, true);
  document.addEventListener('scroll', e => { if (RP.id && !(e.target.closest && e.target.closest('#wk-rp'))) rpClose(); }, true);
  const tdSort = (p, ts) => { const o = p.tdOrd || []; const pos = t => { const i = o.indexOf(t.id); return i < 0 ? 1e6 : i; }; return ts.slice().sort((a, b) => pos(a) - pos(b)); };
  function glBody(p) {
    if (GL.v === 'fin') {
      const g = progress(p), all = groups(p).map(m => ({ m, ts: inG(p, m) })).filter(x => x.ts.length), dn = p.tasks.filter(t => t.s === 'done').length;
      return `<div class="rc-h"><b>Finish</b><span class="cap">진척도 ${g}% · 계획상 오늘까지 ${progress(p, true)}% · 끝낸 업무 ${dn}/${p.tasks.length}</span><button class="ib rc-x" type="button" data-act="gl-x" aria-label="닫기">${I.x}</button></div>
        <div class="rc-b gl-b">${all.map(({ m, ts }) => `<div class="gl-g"><h4>${esc(m.title)}<span class="num">${msPct(p, m)}%</span><small>${ts.filter(t => t.s === 'done').length}/${ts.length}</small></h4>
          <ol class="gl-l">${ts.slice().sort((a, b) => (a.s === 'done') - (b.s === 'done') || (a.due < b.due ? -1 : 1)).map(t => glRow(p, t)).join('')}</ol></div>`).join('') || '<p class="rc-empty">아직 업무가 없어요</p>'}
          <p class="gl-note">진척도는 단계마다 끝낸 업무 비율을 단계 비중으로 더해요</p></div>`;
    }
    const ts = p.tasks.filter(t => isTd(t) || doneOn(t) === iso(T0)), { n, d } = tdOf(p);
    const open = tdSort(p, ts.filter(t => t.s !== 'done')), done = ts.filter(t => t.s === 'done');
    // 왼쪽: 아직 오늘 몫이 아닌 열린 업무 전체를 단계별로 · ‘오늘로’ 누르거나 오른쪽으로 끌어다 담기
    const left = groups(p).map(m => ({ m, ts: inG(p, m).filter(t => t.s !== 'done' && !ts.includes(t)).sort((a, b) => a.due < b.due ? -1 : 1) })).filter(x => x.ts.length);
    const nL = left.reduce((k, x) => k + x.ts.length, 0);
    const top = GL.v === 'top', nO = openList(p).length;
    const head = `<div class="rc-h gl-th"><div class="gl-tabs" role="tablist"><button type="button" role="tab" data-act="gl-open" data-v="top" aria-selected="${top}">Top 5</button><button type="button" role="tab" data-act="gl-open" data-v="tdy" aria-selected="${!top}">Today</button></div>
      <span class="cap">${top ? `우선순위 · 열린 업무 ${nO}개` : n ? `오늘 끝낸 업무 ${d}/${n}` : '오늘로 정한 업무가 없어요'}</span><button class="ib rc-x" type="button" data-act="gl-x" aria-label="닫기">${I.x}</button></div>`;
    if (top) return head + poTop(p);
    return `${head}
      <div class="rc-b gl-b gl-two">
        <section class="gl-pane gl-all"><h4>전체 업무<small>남은 ${nL}개 · 눌러서 또는 끌어서 오늘로</small></h4>
          ${left.map(({ m, ts: xs }) => `<div class="gl-sg"><h5>${esc(m.title)}<small>${xs.length}</small></h5><ol class="gl-l">${xs.map(t => `<li class="gl-r gl-pick" draggable="true" data-id="${t.id}"><button type="button" class="gl-t" data-act="gl-task" data-id="${t.id}"><span class="st" data-s="${t.s}">${ST[t.s]}</span><b>${esc(t.title)}</b></button>
            ${glDue(t)}<button type="button" class="btn btn--line btn--sm gl-mk" data-act="today" data-id="${t.id}">${I.today}오늘로</button></li>`).join('')}</ol></div>`).join('') || '<p class="gl-empty">남은 업무가 모두 오늘 몫에 있어요</p>'}</section>
        <section class="gl-pane gl-td"><h4>오늘 몫<small>${n ? `${d}/${n} 끝냄` : '비어 있어요'}</small></h4>
          ${open.length ? `<ol class="gl-l gl-open">${open.map(t => glEdRow(p, t)).join('')}</ol>` : ''}${done.length ? `<ol class="gl-l">${done.map(t => glRow(p, t, true)).join('')}</ol>` : ''}
          ${ts.length ? '' : '<p class="gl-empty gl-drop">왼쪽에서 ‘오늘로’를 누르거나 여기로 끌어 오세요</p>'}
          <p class="gl-note">끌어서 순서를 바꿔요 · 오늘 끝낸 업무는 파랗게 · 날짜가 바뀌면 오늘 지정은 풀려요</p></section></div>`;
  }
  function glModal() {
    let d = $('#wk-gl'); const p = P(), on = GL.v && p && !S.sel.col;
    if (!on) { if (d) d.remove(); return; }
    const same = d && d.dataset.v === GL.v, sc = same ? d.querySelector('.rc-b').scrollTop : 0, ps = same ? [...d.querySelectorAll('.gl-pane')].map(x => x.scrollTop) : [];
    if (!d) { d = document.createElement('div'); d.id = 'wk-gl'; d.className = 'wk-aim wk-rec wk-gl'; document.body.append(d); } d.dataset.v = GL.v;
    modalSet(d, 'gl-x', 'rc-p gl-p' + (GL.v !== 'fin' ? ' gl-wide' : ''), p.id, `${GL.v === 'fin' ? 'Finish 업무 목록' : GL.v === 'top' ? '지금 실행할 일 순서' : 'Today 업무 목록'}`, glBody(p));
    d.querySelector('.rc-b').scrollTop = sc; d.querySelectorAll('.gl-pane').forEach((x, i) => { x.scrollTop = ps[i] || 0; });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="gl-"]'); if (!b) return; e.stopPropagation();
    const a = b.dataset.act;
    if (a === 'gl-open') GL.v = b.dataset.v;
    else if (a === 'gl-x') GL.v = null;
    else if (a === 'gl-task') { GL.v = null; S.sel.task = b.dataset.id; }
    render();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && GL.v && !DD.el) { GL.v = null; render(); } });
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset || !el.dataset.gl) return; const p = P(), t = tk(p, el.dataset.id); if (!t) return;
    if (el.dataset.gl === 'st') { stSet(t, el.value); render(); toast(`${t.title} · ${ST[t.s]}${t.s === 'done' ? ' · ' + ampm(Date.now()) : ''} · Today ${tdOf(p).d}/${tdOf(p).n}`); }
    else if (el.dataset.gl === 'due') { if (/^\d{4}-\d{2}-\d{2}$/.test(el.value)) { t.due = el.value; if (t.start > t.due) t.start = t.due; render(); toast(`${t.title} · 마감 ${mdw(t.due)} · ${dueTxt(t.due)}`); } }
    else if (el.dataset.gl === 'title') { const v = el.value.replace(/\s+/g, ' ').trim(); if (v) { t.title = v; render(); } else el.value = t.title; }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('#wk-gl .gl-ti')) { e.preventDefault(); e.target.blur(); } });
  const GLD = { r: null };
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('#wk-gl .gl-ed'); if (!r) return; if (e.target.closest('input,select')) { e.preventDefault(); return; } GLD.r = r; r.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', r.dataset.id); } catch (x) { } });
  document.addEventListener('dragover', e => { if (!GLD.r) return; const r = e.target.closest && e.target.closest('#wk-gl .gl-ed'); e.preventDefault(); if (!r || r === GLD.r) return; const bx = r.getBoundingClientRect(); r.parentNode.insertBefore(GLD.r, e.clientY > bx.top + bx.height / 2 ? r.nextSibling : r); });
  document.addEventListener('drop', e => { if (GLD.r) e.preventDefault(); });
  // 왼쪽 전체 업무 → 오른쪽 오늘 몫으로 끌어 담기
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('#wk-gl .gl-pick'); if (!r) return; GLD.pick = r.dataset.id; r.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', r.dataset.id); } catch (x) { } });
  document.addEventListener('dragover', e => { if (!GLD.pick) return; const z = e.target.closest && e.target.closest('#wk-gl .gl-td'); document.querySelectorAll('#wk-gl .gl-td').forEach(x => x.classList.toggle('is-over', x === z)); if (z) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!GLD.pick) return; const z = e.target.closest && e.target.closest('#wk-gl .gl-td'); if (!z) return; e.preventDefault(); const p = P(), t = tk(p, GLD.pick); GLD.pick = null; if (t) { t.today = iso(T0); p.tdOrd = (p.tdOrd || []).filter(x => x !== t.id).concat(t.id); render(); toast(`${t.title} · 오늘 할 일로 정했어요 · Today ${tdOf(p).d}/${tdOf(p).n}`); } });
  document.addEventListener('dragend', () => { if (GLD.pick !== undefined) { GLD.pick = null; document.querySelectorAll('#wk-gl .is-over,#wk-gl .gl-pick.is-drag').forEach(x => x.classList.remove('is-over', 'is-drag')); } });
  document.addEventListener('dragend', () => { if (!GLD.r) return; GLD.r = null; const p = P(); p.tdOrd = [...document.querySelectorAll('#wk-gl .gl-ed')].map(x => x.dataset.id); render(); });

  /* ---------- 선택 상자 (v219): 운영체제 기본 목록 대신 앱 톤의 단순한 목록 ----------
     화면의 모든 <select>에 붙어요(마크업은 그대로). 고르면 select.value 를 바꾸고 change 를 보내서 기존 처리 그대로 동작해요.
     ↑ ↓ · Enter · Esc · 바깥 누르기로 닫기 · 아래 자리가 모자라면 위로 · 터치 기기는 기본 목록 그대로 */
  const DD = { el: null, sel: null, i: -1, items: [] };
  const ddTouch = () => window.matchMedia && matchMedia('(pointer:coarse)').matches;
  const ddOk = s => s && s.tagName === 'SELECT' && !s.multiple && !s.disabled && s.size <= 1 && !ddTouch();
  // 목록에 보일 항목: 숨김 · 안내용 빈 항목('어느 단계에 넣을까요', '+ 더하기')은 빼요
  const ddOpts = s => [...s.options].filter(o => !o.hidden && !(o.value === '' && (o.disabled || s.classList.contains('dt-add'))));
  function ddClose() { if (DD.el) DD.el.remove(); DD.el = null; DD.sel = null; DD.i = -1; DD.items = []; }
  function ddMark() { DD.items.forEach((b, j) => b.classList.toggle('is-act', j === DD.i)); const b = DD.items[DD.i], el = DD.el; if (b && el) { if (b.offsetTop < el.scrollTop) el.scrollTop = b.offsetTop - 4; else if (b.offsetTop + b.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = b.offsetTop + b.offsetHeight - el.clientHeight + 4; } }
  function ddPick(j) {
    const s = DD.sel, o = s && ddOpts(s)[j]; if (!o || o.disabled) return;
    ddClose(); s.focus({ preventScroll: true });
    if (s.value !== o.value || s.selectedIndex !== o.index) { s.selectedIndex = o.index; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function ddOpen(s) {
    ddClose(); const opts = ddOpts(s); if (!opts.length) return;
    const el = document.createElement('div'); el.className = 'wk-dd'; el.setAttribute('role', 'listbox');
    el.innerHTML = opts.map((o, j) => `<button type="button" role="option" tabindex="-1" data-j="${j}" aria-selected="${o.selected && !o.disabled}"${o.disabled ? ' disabled' : ''}>${o.selected && !o.disabled ? '<svg class="i s" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7"/></svg>' : ''}<span>${esc(o.textContent.trim())}</span>${o.dataset.tag ? `<em class="dd-tag">${esc(o.dataset.tag)}</em>` : ''}</button>`).join('');
    document.body.append(el); DD.el = el; DD.sel = s; DD.at = Date.now(); DD.items = [...el.children];
    const r = s.closest('label.kd-to, label.ub-keep') ? s.closest('label').getBoundingClientRect() : s.getBoundingClientRect();
    el.style.minWidth = Math.max(160, Math.round(r.width)) + 'px';
    const h = el.offsetHeight, w = el.offsetWidth, below = innerHeight - r.bottom - 8, up = h > below && r.top - 8 > below;
    el.style.maxHeight = Math.max(120, Math.min(320, up ? r.top - 12 : below - 4)) + 'px';
    el.style.top = Math.round(up ? Math.max(8, r.top - 4 - Math.min(h, el.offsetHeight)) : r.bottom + 4) + 'px';
    el.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - w - 8))) + 'px';
    if (up) el.classList.add('is-up');
    DD.i = Math.max(0, opts.findIndex(o => o.selected && !o.disabled)); if (opts[DD.i] && opts[DD.i].disabled) DD.i = opts.findIndex(o => !o.disabled); ddMark();
  }
  document.addEventListener('mousedown', e => {
    if (DD.el && DD.el.contains(e.target)) { e.preventDefault(); return; }
    const s = e.target.closest && e.target.closest('select');
    if (ddOk(s)) { e.preventDefault(); if (DD.sel === s) { ddClose(); return; } s.focus({ preventScroll: true }); ddOpen(s); return; }
    if (DD.el) ddClose();
  }, true);
  document.addEventListener('click', e => { if (!DD.el) return; const b = e.target.closest && e.target.closest('.wk-dd [data-j]'); if (b) { e.preventDefault(); e.stopPropagation(); ddPick(+b.dataset.j); } }, true);
  document.addEventListener('mousemove', e => { if (!DD.el) return; const b = e.target.closest && e.target.closest('.wk-dd [data-j]'); if (b && !b.disabled && +b.dataset.j !== DD.i) { DD.i = +b.dataset.j; DD.items.forEach((x, j) => x.classList.toggle('is-act', j === DD.i)); } });
  document.addEventListener('keydown', e => {
    const s = document.activeElement;
    if (!DD.el) { if (ddOk(s) && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); e.stopPropagation(); ddOpen(s); } return; }
    const mv = d => { let j = DD.i; do { j += d; } while (DD.items[j] && DD.items[j].disabled); if (DD.items[j]) { DD.i = j; ddMark(); } };
    if (e.key === 'ArrowDown') mv(1); else if (e.key === 'ArrowUp') mv(-1);
    else if (e.key === 'Home') { DD.i = -1; mv(1); } else if (e.key === 'End') { DD.i = DD.items.length; mv(-1); }
    else if (e.key === 'Enter' || e.key === ' ') ddPick(DD.i);
    else if (e.key === 'Escape') ddClose();
    else if (e.key === 'Tab') { ddClose(); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('scroll', e => { if (DD.el && !DD.el.contains(e.target) && Date.now() - DD.at > 250) ddClose(); }, true);
  window.addEventListener('resize', ddClose); window.addEventListener('blur', ddClose);
  // 다시 그려져 상자가 사라지면 목록도 닫아요
  new MutationObserver(() => { if (DD.sel && !DD.sel.isConnected) ddClose(); }).observe(document.body, { childList: true, subtree: true });

  /* v236 태블릿 · 좁은 창(1099px 이하): 오른쪽 상세는 위에 덮어 열리니, 열 때는 닫힌 채로 시작하고 바깥(가운데 · 왼쪽)을 누르면 닫혀요 */
  ['#main', '#side'].forEach(id => { const el = $(id); el && el.addEventListener('click', e => {
    if (!narrow() || !S.sel.task || (e.target.closest && e.target.closest('[data-act="task"],[data-act="col-go"],[data-act="gl-task"],[data-act="lc-task"]'))) return;
    S.sel.task = null; setTimeout(() => { if (!S.sel.task && document.body.classList.contains('wk-has-task')) render(); }, 0);
  }); });
  if (narrow()) S.sel.task = null;

  /* ---------- 폰 세로 화면 (v245): 보기 위주 + 최소한의 쓰기 ----------
     업무는 PC에서 만들고 고치고, 폰에서는 지금 할 일 · 진척 · 막힌 일을 보고 바로 체크해요.
     폰에서 되는 쓰기: 완료 체크 · 상태 바꾸기 · 오늘로 정하기 · 막힌 이유 · 할 일 체크 · 업무 빠르게 추가 · 메모(인사이트) 한 줄
     그 밖의 만들기 · 고치기(단계 · 기간 · 순서 · 선행 업무 · AI 점검 · 작업물)는 PC(또는 폰 가로)에서 해요 */
  const phone = () => matchMedia('(max-width:767px) and (orientation:portrait),(max-width:559px)').matches;   // work.css 의 폰 세로 조건과 같아요
  const M = { tab: 'top', sheet: null, add: false };
  const mTask = (pid, id) => { const p = S.projects.find(x => x.id === pid); return p && { p, t: tk(p, id) }; };
  const M_CK = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 8.4 2.6 2.6L12 5.4"/></svg>';
  function mRow(p, t, i, opt = {}) {
    const dn = t.s === 'done', w = waitingOn(p, t);
    const sub = t.s === 'block' ? `<em>${blockedDays(t)}일째 막힘</em>${t.block && t.block.why ? ` · ${esc(t.block.why)}` : ''}`
      : opt.pj ? `<i class="pdot" style="background:${p.color}"></i>${esc(p.title)}` : w.length && !dn ? `${esc(w[0].title)} 끝나야 시작` : esc(msName(p, t));
    return `<div class="wm-r${dn ? ' is-done' : ''}" data-p="${p.id}">
      <button class="wm-ck" type="button" data-act="m-done" data-p="${p.id}" data-id="${t.id}" aria-pressed="${dn}" aria-label="${dn ? '완료 취소' : '완료로 체크'}">${M_CK}</button>
      <button class="wm-rb" type="button" data-act="m-open" data-p="${p.id}" data-id="${t.id}">
        <span class="tt"><b>${esc(t.title)}</b><small>${sub}</small></span>
        <span class="wm-rr">${opt.k != null && !dn ? `<span class="st" data-s="${t.s}">${ST[t.s]}</span>` : ''}<span class="due${!dn && diff(t.due) <= 1 ? ' hot' : ''}">${dn ? doneTxt(t).replace(/^\S+ /, '').replace(' 완료', '') || '완료' : dueTxt(t.due)}</span></span>
      </button></div>`;
  }
  function mobile() {
    const root = $('#wm'); if (!root) return;
    if (!phone()) { if (root.innerHTML) root.innerHTML = ''; return; }
    const p = P(), g = progress(p), plan = progress(p, true), left = diff(p.end), { n, d } = tdOf(p), td = M.tab === 'tdy';
    const tdL = (() => { const ts = p.tasks.filter(t => isTd(t) || doneOn(t) === iso(T0)); return tdSort(p, ts.filter(t => t.s !== 'done')).concat(ts.filter(t => t.s === 'done')); })();
    const top = pushList(p).map(x => x.t), L = td ? tdL : top;
    const blocks = S.projects.flatMap(q => q.tasks.filter(t => t.s === 'block').map(t => ({ p: q, t }))).sort((a, b) => blockedDays(b.t) - blockedDays(a.t));
    const R = p.ai && p.ai.r, sc = root.scrollTop;
    root.innerHTML = `
      <header class="wm-top">
        <a class="wm-brand" href="./" aria-label="DAY by DAY 업무 버전">${$('.wk-brand .logo') ? $('.wk-brand .logo').outerHTML : ''}<span class="wk-tag">WORK</span></a>
        <button class="wk-sync" id="wm-sync" type="button" data-act="sync" data-s="${SYNC.st || 'local'}"><span>${$('#wk-sync span') ? esc($('#wk-sync span').textContent) : ''}</span></button>
        <span class="wm-sp"></span>
        <button class="ib" type="button" data-act="mode" aria-label="화면 밝기 바꾸기"><svg class="i" viewBox="0 0 16 16"><path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z"/></svg></button>
        <a class="wm-home" href="../#today">개인</a>
      </header>
      <nav class="wm-pj" aria-label="프로젝트">${S.projects.map(q => `<button type="button" data-act="m-pj" data-id="${q.id}" aria-current="${q.id === p.id}"><i class="pdot" style="background:${q.color}"></i>${esc(q.title)}</button>`).join('')}</nav>
      <section class="wm-band">
        <div class="wm-bt"><h1>${esc(p.title)}</h1><span class="num">${left >= 0 ? `D-${left}` : `${-left}일 지남`}</span></div>
        ${p.goal ? `<p class="wm-goal">목표 : ${esc(p.goal)}</p>` : ''}
        <div class="wm-g"><em>Finish</em><i class="fin"><s style="width:${g}%"></s></i><b class="num">${g}<small>%</small></b>
          <em>Today</em><i class="tdy"><s style="width:${n ? Math.round(d / n * 100) : 0}%"></s></i><b class="num">${n ? `${d}<small>/${n}</small>` : '–'}</b></div>
        <p class="wm-plan">계획상 오늘까지 ${plan}% · ${g - plan >= 0 ? `<span class="ok">${g - plan ? `${g - plan}%p 앞서요` : '계획대로예요'}</span>` : `<span class="bad">${plan - g}%p 늦어요</span>`}</p>
      </section>
      ${blocks.length ? `<button class="wm-alert" type="button" data-act="m-jump" data-v="wm-block"><i></i><b>막힌 일 ${blocks.length}건</b> · 가장 오래된 게 ${blockedDays(blocks[0].t)}일째예요${I.chR}</button>` : ''}
      <section class="wm-sec">
        <div class="wm-h"><div class="gl-tabs" role="tablist"><button type="button" role="tab" data-act="m-tab" data-v="top" aria-selected="${!td}">Top 5</button><button type="button" role="tab" data-act="m-tab" data-v="tdy" aria-selected="${td}">Today${n ? `<small class="num">${d}/${n}</small>` : ''}</button></div>
          <button class="wm-add" type="button" data-act="m-add" aria-expanded="${M.add}" aria-label="업무 빠르게 추가">${I.plus}<span>추가</span></button></div>
        ${M.add ? `<form class="wm-addf" data-form="m-add"><input name="t" placeholder="업무 이름 · 오늘 할 일로 들어가요" maxlength="60" autocomplete="off" enterkeyhint="done"><button class="btn btn--primary btn--sm">넣기</button></form>` : ''}
        <div class="wm-list">${L.length ? L.map((t, i) => mRow(p, t, i, { k: i })).join('') : `<p class="wm-none">${td ? '오늘로 정한 업무가 없어요 · 업무를 눌러 ‘오늘로’를 켜요' : '열린 업무가 없어요'}</p>`}</div>
      </section>
      ${R && R.summary ? `<section class="wm-ai"><div class="wm-aih">${I.spark}<b>AI insight</b>${p.ai.demo ? '<small>예시</small>' : ''}<small>${p.ai.at ? md(p.ai.at) + ' 점검' : ''}</small></div><p>${esc(R.summary)}</p>${(R.push || []).slice(0, 2).map(x => `<p class="wm-push"><b>${esc(x.task)}</b>${esc(x.action || '')}</p>`).join('')}</section>` : ''}
      <section class="wm-sec">
        <div class="wm-h"><h2>프로젝트</h2><span class="cap">${S.projects.length}개</span></div>
        <div class="wm-pl">${S.projects.map(q => { const qg = progress(q), qp = progress(q, true), qb = q.tasks.filter(t => t.s === 'block').length, ql = diff(q.end), qo = q.tasks.filter(t => t.s !== 'done' && !t.repeat).length;
          return `<button class="wm-pr" type="button" data-act="m-pj" data-id="${q.id}" aria-current="${q.id === p.id}">
            <span class="wm-prt"><i class="pdot" style="background:${q.color}"></i><b>${esc(q.title)}</b><span class="num">${qg}%</span></span>
            <span class="wm-bar"><s style="width:${qg}%"></s><u style="left:${qp}%"></u></span>
            <small>남은 업무 ${qo}개${qb ? ` · <em>막힘 ${qb}</em>` : ''} · ${ql >= 0 ? `마감까지 ${ql}일` : `마감 ${-ql}일 지남`}</small></button>`; }).join('')}</div>
      </section>
      <section class="wm-sec" id="wm-block">
        <div class="wm-h"><h2>막힌 일</h2><span class="cap">모든 프로젝트 · ${blocks.length}건</span></div>
        <div class="wm-list">${blocks.length ? blocks.map(x => mRow(x.p, x.t, null, { pj: true })).join('') : '<p class="wm-none">막힌 일이 없어요</p>'}</div>
      </section>
      <p class="wm-foot">단계 · 기간 · 순서 고치기와 AI 점검은 PC에서 해요<br>폰을 가로로 돌리면 PC 화면이 열려요</p>
      ${mSheet()}`;
    root.scrollTop = sc;
    document.body.classList.toggle('wm-sheet-on', !!M.sheet);
  }
  // 업무 시트: 상태 · 오늘로 · 막힌 이유 · 할 일 체크 · 메모 한 줄 (제목 · 기간 · 단계는 보기만)
  function mSheet() {
    const x = M.sheet && mTask(M.sheet.p, M.sheet.id); if (!x || !x.t) { M.sheet = null; return ''; }
    const { p, t } = x, w = waitingOn(p, t), nx = nexts(p, t).filter(y => y.s !== 'done'), ins = p.ins.filter(n => n.task === t.id).slice(-3).reverse();
    return `<div class="wm-scrim" data-act="m-close"></div>
      <section class="wm-sh" role="dialog" aria-modal="true" aria-label="${esc(t.title)}">
        <i class="wm-grip" aria-hidden="true"></i>
        <header class="wm-shh"><small><i class="pdot" style="background:${p.color}"></i>${esc(p.title)} › ${esc(msName(p, t))}</small><button class="ib" type="button" data-act="m-close" aria-label="닫기">${I.x}</button></header>
        <h3>${esc(t.title)}</h3>
        <p class="wm-meta"><span>${mdw(t.start)} – ${mdw(t.due)}</span><span class="due${t.s !== 'done' && diff(t.due) <= 1 ? ' hot' : ''}">${dueTxt(t.due)}</span>${t.repeat ? `<span>${esc(t.repeat)}</span>` : ''}</p>
        ${t.desc ? `<p class="wm-desc">${esc(t.desc)}</p>` : ''}
        <div class="wm-st"><div class="dt-seg" role="group" aria-label="상태">${Object.keys(ST).map(k => `<button type="button" data-act="m-st" data-s="${k}" aria-pressed="${t.s === k}">${ST[k]}</button>`).join('')}</div>
          <button class="wm-td${isTd(t) ? ' on' : ''}" type="button" data-act="m-today" aria-pressed="${isTd(t)}">${I.today}<span>오늘로</span></button></div>
        ${t.s === 'block' && t.block ? `<label class="wm-why"><b>${blockedDays(t)}일째</b><input data-m="why" value="${esc(t.block.why)}" placeholder="왜 막혔는지 · 누구를 기다리는지" aria-label="막힌 이유" enterkeyhint="done"></label>` : ''}
        ${w.length || nx.length ? `<dl class="wm-dep">${w.length ? `<dt>먼저 끝낼 일</dt><dd>${w.map(y => esc(y.title)).join(' · ')}</dd>` : ''}${nx.length ? `<dt>이 일을 기다리는 일</dt><dd>${nx.map(y => esc(y.title)).join(' · ')}</dd>` : ''}</dl>` : ''}
        ${t.check.length ? `<div class="wm-cl"><h4>할 일 <span class="num">${t.check.filter(c => c[1]).length}/${t.check.length}</span></h4>${t.check.map((c, i) => `<label class="wm-ci"><input type="checkbox" data-m="ck" data-i="${i}"${c[1] ? ' checked' : ''}><span>${esc(c[0])}</span></label>`).join('')}</div>` : ''}
        <div class="wm-memo"><h4>메모 <small>인사이트로 남아요</small></h4>
          <form class="wm-addf" data-form="m-ins">${insBox('일하다 떠오른 것 바로 적기', 'next')}<button class="btn btn--line btn--sm">남기기</button></form>
          ${ins.map(n => `<div class="wm-in"><time class="num">${md(n.date)}</time><div><b>${esc(n.text)}</b>${insMemo(n)}</div></div>`).join('')}</div>
      </section>`;
  }
  const mDone = (p, t) => { stSet(t, t.s === 'done' ? 'doing' : 'done'); render(); toast(`${t.title} · ${t.s === 'done' ? '완료' : '완료 취소'} · 진척도 ${progress(p)}%`); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act^="m-"]'); if (!b || !b.closest('#wm')) return;
    const a = b.dataset.act, x = b.dataset.id && b.dataset.p ? mTask(b.dataset.p, b.dataset.id) : null, s = M.sheet && mTask(M.sheet.p, M.sheet.id);
    if (a === 'm-pj') { S.sel.p = b.dataset.id; S.sel.col = null; M.add = false; render(); $('#wm').scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (a === 'm-tab') { M.tab = b.dataset.v; render(); }
    else if (a === 'm-add') { M.add = !M.add; render(); if (M.add) { const i = $('#wm [data-form=m-add] input'); i && i.focus(); } }
    else if (a === 'm-jump') { const el = $('#' + b.dataset.v); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'm-done' && x) mDone(x.p, x.t);
    else if (a === 'm-open' && x) { M.sheet = { p: x.p.id, id: x.t.id }; render(); }
    else if (a === 'm-close') { M.sheet = null; render(); }
    else if (a === 'm-st' && s) { stSet(s.t, b.dataset.s); render(); toast(`${s.t.title} · ${ST[s.t.s]} · 진척도 ${progress(s.p)}%`); }
    else if (a === 'm-today' && s) { const on = !isTd(s.t); if (on) s.t.today = iso(T0); else delete s.t.today; render(); toast(`${s.t.title} · ${on ? '오늘 할 일로 정했어요' : '오늘에서 뺐어요'}`); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el.closest || !el.closest('#wm .wm-sh')) return; const s = M.sheet && mTask(M.sheet.p, M.sheet.id); if (!s) return;
    if (el.dataset.m === 'ck') { s.t.check[+el.dataset.i][1] = el.checked ? 1 : 0; render(); }
    else if (el.dataset.m === 'why' && s.t.block) { s.t.block.why = el.value.trim() || s.t.block.why; render(); toast('막힌 이유를 고쳤어요'); }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest && e.target.closest('#wm [data-form^="m-"]'); if (!f) return; e.preventDefault(); e.stopPropagation();
    const v = f.t.value.trim(); if (!v) return;
    if (f.dataset.form === 'm-add') {
      const p = P(), cur = p.ms.find(m => p.tasks.some(t => t.ms === m.id && t.s !== 'done')) || p.ms[0];   // 아직 안 끝난 첫 단계에 넣어요
      p.tasks.push({ id: 't' + Date.now(), ms: cur ? cur.id : null, title: v.slice(0, 60), s: 'wait', start: iso(T0), due: at(3), today: iso(T0), after: [], notes: [], check: [] });
      M.tab = 'tdy'; render(); const i = $('#wm [data-form=m-add] input'); i && i.focus(); toast(`‘${v}’ · 오늘 할 일로 넣었어요`);
    } else { const s = M.sheet && mTask(M.sheet.p, M.sheet.id); if (!s) return; s.p.ins.push(Object.assign(insNew(f), { task: s.t.id })); render(); toast('인사이트로 남겼어요'); }
  }, true);
  { let mw = phone(); matchMedia('(max-width:767px) and (orientation:portrait),(max-width:559px)').addEventListener('change', () => { const on = phone(); if (on !== mw) { mw = on; M.sheet = null; render(); } }); }

  /* v236 자정 넘김: 창을 열어 둔 채 날짜가 바뀌면 '오늘' · D-day · Today 가 어제 기준으로 남아 있었어요
     → 화면으로 돌아오거나 1분마다 확인해, 쓰는 중(입력 · AI 응답 기다림 · 창)이 아니면 새로 열어요. 기록은 늘 바로 저장돼 있어요 */
  function dayCheck() {
    if (iso(today0()) === iso(T0) || document.hidden) return;
    const el = document.activeElement, typing = el && /INPUT|TEXTAREA|SELECT/.test(el.tagName) && (el.value || (el.form && el.form.t && el.form.t.value)), open = S.ui.busy || S.ui.board || FS.view || FS.draft || DR || AIM || REC.on;
    if (!typing && !open) location.reload();
  }
  document.addEventListener('visibilitychange', dayCheck); setInterval(dayCheck, 6e4);

  render();
})();
