# DAY BY DAY · Personal Life Management System

> v0.1 (Phase 1 완성 + Phase 2 기본 동작) · 2026-12-06 · 담당: 이현성
> 통합 디자인 기준(`/mnt/project-files/디자인기준/README.md`)을 따릅니다. 표면 **S 서비스(모바일 우선)** · 테마 **T2 기본 블루** · 키트 **00_통합키트 v1.2**.

## 1. 여는 법

- 폰에서: 게시된 아티팩트 링크를 엽니다. Claude 에 로그인한 상태로 열면 기록이 내 계정 저장소에도 저장되어 다른 기기에서 이어집니다.
- 이 폴더에서: `index.html` 을 브라우저로 엽니다(로컬 서버 권장: `python3 -m http.server`). 이때는 이 브라우저의 localStorage 에만 저장됩니다.
- **PC에서도 같은 모바일 화면**입니다. 폭 430px 프레임이 가운데에 뜨고, 하단 탭 · 시트 · 토스트도 프레임 안에 붙습니다(인터페이스 하나로 통일).
- 처음 열면 **예시 데이터**(지난 2주 기록)가 들어 있습니다. 설정 → 데이터에서 "모두 지우고 새로 시작"으로 비웁니다.

## 2. 파일

```
DAYBYDAY/
  index.html        앱 틀 (사이드바 · 하단 탭 · 토스트)
  base.css          통합 키트 L1 밸런스 (원본 그대로 복사, 고치지 않음)
  theme.css         통합 키트 L1 색 + L2 테마 (원본 그대로)
  kit.css           통합 키트 컴포넌트 (원본 그대로)
  project.css       L3 프로젝트 값: 다크 모드 · 영역 색 8개 · 앱 화면 블록 (1차 화면)
  v2.css            5 고도화 층: 통합 기준에 맞춘 정리 (빼면 1차 화면으로 돌아감) · 12장
  icons/logo.svg    상단 로고 (DAY by DAY, 글자색을 따름)
  fonts/            Pretendard 500 · 600 · 700 부분 글꼴(KS X 1001 한글 + 영문, 각 약 180KB) + 드문 글자용 전체 파일
  js/bible.js       성경 66권 메타데이터 (권 이름 · 약칭 · 장 수). 본문 없음
  js/data.js        데이터 모델 · 프리셋 7종 · 예시 데이터 · 저장소 어댑터 · 집계
  js/core.js        화면 공통 · Today · Planner · 드래그 시간표 · Day Reset · 하루 마무리 · 집중 타이머
  js/pages.js       Faith · Journal · Projects · Growth · Life · Report · Settings · 시작 코드
```

빌드 단계는 없습니다. 파일을 고치고 다시 게시하면 됩니다.

## 3. 메뉴 구조와 단계

| # | 메뉴 | 주소 | 모바일 위치 | 단계 | 지금 되는 것 |
| --- | --- | --- | --- | --- | --- |
| 1 | Today | `#today` | 하단 탭 1 | P1 | 날짜 · 시계, 오늘의 말씀, 마음 · 컨디션, 핵심 목표 3, 지금 · 다음 일정, 실행률, 일정 체크, 습관 체크, 집중 타이머, 빠른 메모, 타임라인(드래그), 남은 일정 다시 짜기, 하루 마무리 |
| 2 | Planner | `#planner` | 하단 탭 2 | P1 | 주간 날짜, 프리셋 적용(바꾸기 · 더하기), 타임라인(드래그 이동 · 길이 조절 · 빈 칸 눌러 추가) / 목록(순서 바꾸기), 일정 추가 · 수정 · 삭제 · 복제 · 반복 · 내일로, 시간표를 프리셋으로 저장 |
| 3 | Faith (Daily Bread) | `#faith` | 하단 탭 3 | P1 | 66권 장별 체크 · 진행률 · 회차, 묵상(5문항), 기억할 구절, 기도 제목 · 응답, 감사, 주일 설교 |
| 4 | Projects | `#projects` | 더보기 | P2 | 회사 / 개인 분리, 목표 · 기간 · 상태, 마일스톤, 태스크(오늘 시간표에 바로 넣기), KPI, 기록 |
| 5 | Growth | `#growth` | 더보기 | P2 | 책(쪽수 · 시간 기록, 누적), 통찰 기록 |
| 6 | Life | `#life` | 더보기 | P2 | 습관(14일 줄 · 연속일 · 12주 히트맵), 건강(수면 · 운동), 가정 · 배우자 기록 |
| 7 | Journal | `#journal` | 하단 탭 4 | P1 | 일간 회고 5문항 + 정성 항목 4개, 날짜 이동, 자동 저장 |
| 8 | Report | `#report` | 더보기 | P2 · P3 | 주간 · 월간 · 연간 전환, 지표 8개 + 지난 기간 대비, 영역별 계획 대비 실제, 날짜별 실행률, 마음 흐름, 습관, 프로젝트, 성과 · 통찰, 다음 주 목표, 월별 회고 카드, 규칙 기반 요약 |
| 9 | Settings | `#prefs` | 더보기 | P1 | 이름 · 화면 모드 · 하루 시작/마감 · 끌기 단위, 요일별 기본 프리셋, 프리셋 편집, 반복 일정, JSON 백업/복원, 예시 · 초기화, 연동 자리 |

`#settings` 는 claude.ai 가 쓰는 이름이라 설정 주소는 `#prefs` 입니다.

**Phase 3 에 남은 것**: AI 일정 제안 · AI 회고 분석(지금은 규칙 기반으로 동작하고 화면에 "규칙 기반"으로 표시), Google Calendar 연동(데이터 자리만 있음), 서버 DB.

## 4. 데이터 모델 (스키마 v1)

상태 하나(`state`)를 JSON 으로 저장합니다. 날짜 키는 기기 현지 날짜 `YYYY-MM-DD`, 시간은 `HH:MM`(00:00 – 24:00).

```text
state
├─ meta        { schema:1, createdAt, updatedAt, device, sample? }
├─ settings    { name, theme:'system'|'light'|'dark', dayStart, dayEnd, snap(분), weekdayPreset{0..6:presetId}, bibleVersion, autoApplyPreset }
├─ presets[]   { id, name, builtin, blocks[]: { start, end, title, cat, pri, fixed } }
├─ recurring[] { id, title, start, end, cat, pri, fixed, rule{ freq:'daily'|'weekdays'|'weekend'|'weekly', days[] }, from, until }
├─ habits[]    { id, name, cat, active, createdAt }
├─ days{date}  Day
│   ├─ presetId, verse{ book, ch, vs, text, source }, mood, condition(1–5)
│   ├─ goals[3]   { id, text, done }
│   ├─ events[]   Event { id, start, end, title, cat, pri(1 높음 · 2 보통 · 3 낮음), fixed, est(분), act(분|null), done, doneAt, memo,
│   │                     src{ t:'preset'|'recurring'|'project'|'manual'|'reset'|'carry', ref, task? }, ext(외부 캘린더 id 자리) }
│   ├─ habits{habitId:true}, notes[]{ id, at, type:'memo'|'idea'|'insight', text }, focus[]{ id, at, min, eventId, label }
│   ├─ journal{ grateful, valuable, learned, attitude, improve, work, spouse, fix, concern, savedAt }
│   └─ closedAt, resets[]{ at, t0, moved, carried }
├─ carry[]     아직 열지 않은 날로 보낸 일 { to, from, ev }
├─ weeks{월요일}  { nextGoals[3], note }        ← 주간 회고
├─ months{YYYY-MM} { note }                    ← 월별 회고 카드
├─ faith       { round, current, read{bookId:{장:읽은 날짜}}, rounds[]{n, finishedAt},
│                devotions[]{ id, date, passage, q1–q5 }, verses[]{ id, book, ch, vs, text, source, note, date },
│                prayers[]{ id, title, detail, cat, createdAt, status:'praying'|'answered', answeredAt, answer },
│                thanks[]{ id, date, text }, sermons[]{ id, date, title, passage, preacher, church, notes, apply } }
├─ projects[]  { id, type:'work'|'personal', title, goal, start, end, status:'active'|'planned'|'hold'|'done', cat,
│                milestones[]{ id, title, due, done, doneAt }, tasks[]{ id, title, est, done, doneAt }, kpis[]{ id, name, unit, target, current }, logs[]{ id, date, text } }
├─ growth      { books[]{ id, title, author, pages, read, status, startedAt, finishedAt, log[]{ date, min, pages } }, insights[]{ id, date, text, tag } }
├─ life        { health{date:{ sleep, exMin, exType }}, family[]{ id, date, kind, text } }
├─ timer       { startAt, durMin, pausedAt, pausedMs, eventId, date, label } | null   ← 새로고침 · 앱 전환에도 이어짐
└─ integrations{ gcal:{ connected, calendarId, lastSync } }
```

설계 원칙

- **날짜 기록은 날마다 한 덩어리**(Day)라서 월간 · 연간 리포트는 날짜 범위로 모아 계산합니다(`rangeStats`). 리포트 값은 저장하지 않고 매번 기록에서 만듭니다.
- **새 날을 처음 열 때** 요일 프리셋 → 반복 일정 → 어제 보낸 일 순서로 채웁니다(`getDay`). 지난 날은 열지 않으면 만들지 않습니다.
- **통독은 장마다 읽은 날짜**를 남겨 "오늘 읽은 분량"과 기간별 분량을 계산합니다. 영적 성숙도 점수는 없습니다.
- **성경 본문은 담지 않습니다.** 권 · 장 수만 66권 표로 검증하고(합계 1,189장 자체 검사), 구절 본문은 사용자가 옮겨 적습니다.
- **외부 연동 자리**: 일정의 `ext` 와 `src` 로 Google Calendar 이벤트 id 와 출처를 이어 둘 수 있습니다.
- **마이그레이션**: `migrate()` 가 빠진 필드를 기본값으로 채웁니다. 스키마를 올릴 때 이 함수에 단계를 더합니다.

### 저장소

| 층 | 무엇 | 언제 |
| --- | --- | --- |
| localStorage `daybyday.v1` | 상태 전체 | 바꿀 때마다 (0.25초 모아서) |
| 아티팩트 db (Claude 로그인 시) | `data/users/<내 id>/core` (날짜 기록 외 전부) + `m-YYYY-MM` (그 달의 날짜 기록) | 바꾼 뒤 1.8초, 바뀐 문서만 |
| JSON 백업 | 상태 전체 파일 | 설정에서 직접 |

열 때 클라우드 쪽이 더 최근이면 클라우드로 바꿉니다. 내 id 경로는 본인만 읽고 쓸 수 있습니다. 서버 DB 로 옮길 때는 `data.js` 의 `Store.connect / push` 만 바꾸면 됩니다.

## 5. 규칙 기반 기능

- **남은 일정 다시 짜기(Day Reset)**: 지금 시각(하루 시작 이후)부터 하루 마감까지, 고정 일정은 두고 남은 일과 놓친 일을 우선순위 순으로 빈 시간에 다시 놓습니다. 컨디션 3 이하면 일정 사이 10분 여유, 2 이하면 회복 휴식 20분을 먼저 넣고 낮은 우선순위 일을 미루며 길이를 80%로 줄입니다. 들어가지 못한 일은 내일로 · 삭제 · 그대로 중에서 고르고, 미리보기를 확인한 뒤 반영합니다(되돌리기 가능).
- **하루 마무리**: 실행률 · 완료 · 집중 · 목표를 보여 주고, 남은 일을 내일로 보내거나 지운 뒤 회고로 이어집니다.
- **리포트 요약**: 가장 많이 쓴 영역, 지난 기간 대비 실행률, 가정 · 쉼 시간, 통독 분량, 계획의 절반에 못 미친 영역을 문장으로 만듭니다.
- 습관 자동 체크: 장을 읽으면 '통독', 독서를 기록하면 '독서', 운동을 저장하면 '운동' 이름이 들어간 습관을 체크합니다.

## 6. 디자인 기준 적용 (L3 레지스트리)

| 항목 | 값 | 이유 |
| --- | --- | --- |
| 표면 · 테마 | S 서비스 · T2 기본 블루 | 개인 앱, 브랜드색 없음. Linear · Apple 결의 정갈한 톤 |
| 테마를 거는 곳 | `<body data-theme="t2">` | 아티팩트 뷰어가 `<html>` 에 `data-theme=dark|light` 를 걸 수 있어 겹치지 않게 |
| 다크 모드 | `[data-mode=dark]` 토큰 덮어쓰기 (project.css 2번) | 통합 키트에 다크 T2 가 없음. 글자 1 – 5단계 바탕 대비 4.5:1 이상, 결정 버튼은 #0071E3 그대로(흰 글자 4.6:1) |
| 영역 색 8개 | 포인트 프리셋 6개 + 휴식 `#3F5BA9` · 생활(글자 4단계) | 카테고리 8개. 버튼 · 선택에는 쓰지 않음 |
| 부분 글꼴 | `fonts/*-sub.woff2` + `unicode-range` | 첫 화면 예산. 드문 글자만 base.css 의 전체 파일에서 |
| 모바일 프레임 | `--frame-w:430px`, 모든 폭에서 모바일 제목 크기 · 1열 배치 (project.css 10번) | PC와 폰의 인터페이스를 하나로 맞춤. 넓은 화면은 회색 바탕 위 가운데 프레임 |
| 타임라인 눈금 | 30분 = 48px | 30분 일정 제목이 한 줄 읽히는 최소 높이 |
| 강조 면 | 진행률 링 · 결정 버튼만 강조색 | 기준 5-1 |
| 하단 탭 높이 | `--tabbar-h:64px` (v2.css) · **기준 8-2 기본 72 밖의 예외** | 홈 화면 앱은 아이폰 아래 안전 영역 34가 더해져 64 + 34로 보임. 72면 106으로 내용이 너무 가려짐 |
| 카드 안 작은 면 모서리 | `--dd-r-in` = `r-card 20 − space-3 12` = 8 | 시간표 블록 · 끌기 자리 · 툴팁. 안쪽 = 바깥 − 여백 (7-2) |
| 가장 작은 모서리 | `--dd-r-xs` = 4 | 히트맵 칸 · 세로 막대 끝. 기준의 최소값 |
| 타이머 숫자 | `--dd-fs-clock:48px` | S 스케일 display 48 |
| 로고 높이 | `--dd-logo-h` = `h-24` | 글자 높이 약 15로 동기화 표시(15)와 균형 |
| 여러 줄 입력 | `--dd-ta-min:120px` · `--dd-ta-lh:22px` | 기준 9-3 |
| 지금 시각 선 | `--now-line` = 강조색 (1차는 빨강) | 현재 위치 = 강조색, 빨강은 오류에만 (5-1) |

완료 시 체크 원이 한 번 튀고 가벼운 문구 토스트가 뜨는 것 외에 점수 · 랭킹 · 경험치는 없습니다. 못 한 일은 빨강으로 표시하지 않습니다.

## 7. 확인한 것 (2026-12-06)

- 9개 화면 × 폭 320 · 390 · 768 · 1440: 가로 넘침 0, 콘솔 오류 0, 실패 요청 0 (헤드리스 Chrome)
- 동작: 일정 체크 · 추가(반복 평일) · 메모 · 타이머 시작/기록 · Day Reset 반영 · 마우스 드래그 · 터치 길게 눌러 드래그 · 탭으로 편집 · 목록 순서 바꾸기 · 프리셋 바꾸기 · 장 체크 · 묵상 저장 · 구절 장 수 검증 · 회고 자동 저장 · 프로젝트 태스크를 오늘로 · 월간/연간 리포트 · 다크 모드 · JSON 백업 받기 · 붙여 넣어 복원 · 하루 마무리 → 내일로 이월
- 아직 실기기(아이폰 Safari)에서는 보지 못했습니다.

---

## 11. 홈 화면 앱 · 동기화 (GitHub Pages + Firebase)

| 항목 | 내용 |
|---|---|
| 주소 | GitHub Pages (`https://pocketlhs-dotcom.github.io/daybyday/`) |
| 홈 화면 앱 | `manifest.webmanifest` · `icons/` · `sw.js` (앱 파일을 기기에 저장해 오프라인에서도 열림) |
| 로그인 | Firebase Authentication · Google (팝업) |
| 저장 | Firestore `users/<uid>/docs/core` · `users/<uid>/docs/m-YYYY-MM` (서울 asia-northeast3) |
| 보안 규칙 | 로그인한 본인 uid 경로만 읽기 · 쓰기 |
| 실시간 | `onSnapshot` 으로 다른 기기 변경을 몇 초 안에 반영. 입력 중 · 시트 열림 · 끌기 중이면 끝난 뒤 반영 |
| 병합 | 문서(core · 월별) 단위. 마지막 동기화 내용과 비교해 바뀐 쪽을 택하고, 둘 다 바뀌면 나중에 저장한 쪽 |
| 오프라인 | 기기(localStorage)에 먼저 저장 → 다시 연결되면 자동 업로드 |
| 백업 | 설정 → JSON 백업. 7일 지나면 오늘 화면에 알림 (클라우드와 별개 사본) |
| 비용 | Firebase Spark(무료) · GitHub 공개 저장소(무료). 유료 전환 없음 |

- `js/fire.js` 는 `tools-src/fire.src.js` 를 esbuild 로 묶은 파일입니다 (Firebase JS SDK 13.4.0).
  `npx esbuild tools-src/fire.src.js --bundle --minify --format=iife --outfile=js/fire.js`
- 앱을 고친 뒤 배포할 때는 `sw.js` 의 `VERSION` 을 올립니다. 올리지 않으면 기기의 저장본이 바뀌지 않아요.
- 새 버전 반영 (dbd-v3 부터): 기기는 앱을 열거나 다시 앞으로 가져올 때(`visibilitychange`) 새 버전을 확인합니다. 새 서비스 워커는 앱 파일 전체를 브라우저 캐시를 건너뛰고(`cache:'reload'`) 받아 한 번에 바꾸고, 화면은 스스로 새로고침한 뒤 "새 버전으로 바꿨어요" 를 띄웁니다. 시트가 열려 있거나 입력 · 끌기 중이면 끝날 때까지 기다려요.
- 직접 받기: 설정 → 동기화 · 백업 → **최신 버전 받기** (앱 파일 저장본만 비우고 다시 받음. 기록은 그대로). 같은 줄에 지금 버전(`v3`)이 보입니다.
- dbd-v2 까지의 저장본은 뒤에서 몰래 새 파일을 받아 두는 방식이라, 아이폰 홈 화면 앱은 완전히 닫았다 열기를 두 번 해야 바뀌었습니다(v3 로 옮겨 갈 때 한 번 더 필요).
- Claude 아티팩트 안에서 열면 Firebase 대신 Claude 저장소 어댑터를 씁니다 (같은 Store, 어댑터만 다름).

## 12. 디자인 고도화 층 (v2.css · 2026-12-06)

통합 디자인 기준 11장 순서대로 1차 화면(project.css)은 그대로 두고 `v2.css` 한 장을 마지막에 얹었습니다. `index.html` 에서 `v2.css` 한 줄을 빼면 1차 화면으로 돌아갑니다. Before · After 비교 페이지는 따로 게시했습니다(15개 화면 × 라이트 · 다크, 나란히 · 첫 화면 겹쳐 보기).

화면 마크업에서 바꾼 것: 인라인 간격(`gap:var(--space-6)`) → `.flow` · `.stack-lg`, 인라인 높이 48 → 토큰, `tagbtn` → 키트 `chip`, `pri` · `fixed` · `demo-tag` → 키트 `badge`, 결정 버튼 정리(타이머 시작 · 새 프리셋 · 백업 받기 = 옅은 버튼, Google 로그인 · JSON 백업 = 외곽선), 상단 로고.

| 위치 | 전 (v1) | 후 (v2) | 이유 |
| --- | --- | --- | --- |
| 상단 로고 | 검정 네모 + "DAY BY DAY" | 보내 주신 로고(DAY by DAY), 글자색을 따라 다크에서도 보임 | 사용자 지정 (0-3) |
| 섹션 사이 | 24 | 40 (머리 아래 24 · 탭/필터 → 내용 16 · 박스 사이 16) | 7-1 · 규칙 6 |
| 간격 값 | 10 · 14 · 18 · 6 · 3 · 2 | 12 · 16 · 20 · 8 · 4 · 4 | 규칙 5 |
| 페이지 끝 여백 | 32 | 64 | 7-1 |
| 하단 탭 | 72 − 8 계산값 · 위 선 | 64 토큰(L3 예외) · sh-up 그림자 · 아이콘 선 1.5 | 8-2 · 7-3 · 9-7 |
| 구역 제목 | 17 (카드 제목과 같음) | 22 (h2), 카드 안 제목 17 (h3) | 6-2 · 규칙 2 |
| 프로젝트 상세 제목 | 22 | 30 (다른 화면 제목과 같게) | 6-2 · 규칙 10 |
| 12px 미만 글자 9곳 | 시간 눈금 · 블록 시간 · 장 수 · 요일 · 막대 숫자 · 중요 · 고정 · 요약 배지 11px | 12px | 6-6 |
| 지표 · 실행률 라벨 | 12 | 13 | 9-5 |
| 여러 줄 입력 | 최소 96 | 최소 120 · 행간 22 | 9-3 |
| 타이머 숫자 | 40 – 52 (폭 따라) | 48 토큰 | 규칙 12 |
| 시간표 블록 · 끌기 자리 · 툴팁 모서리 | 8 (날값) | 8 = 20 − 12 (토큰) | 7-2 · 규칙 11 |
| 책 칸 · 장 버튼 · 요일 칸 모서리 | 10 · 10 · 12 | 12 (r-ctl) | 규칙 12 |
| 히트맵 칸 · 세로 막대 모서리 | 4 · 5/5/2/2 | 4 · 4/4/0/0 | 7-2 |
| 진행 막대 · 습관 띠 · 범례 모서리 | 3 · 3 · 2 | 알약 | 규칙 10 |
| 체크 (일정 · 습관 · 목표) | 영역 색 채움 | 파랑 채움 + 흰 체크 | 5-1 · 5-5 |
| 마일스톤 체크 | 초록 | 파랑 | 5-4 (T2는 완료도 파랑) |
| 읽은 장 | 보라 채움 · 흰 글자 | 옅은 파랑 면 · 파랑 굵은 글자 | 5-1 · 5-4 |
| 다 읽은 책 · 책 진행 막대 | 보라 | 옅은 파랑 면 · 파랑 막대 | 5-1 · 규칙 10 |
| 지금 시각 선 | 빨강 | 파랑 | 5-1 |
| 지금 진행 중 일정 줄 | 파랑 그라데이션 | 옅은 파랑 평면 · 모서리 12 | 5-1 · 규칙 18 |
| "중요" · "고정" | 주황 글자 · 테두리 상자 11px | 같은 회색 배지 12px | 5-4 · 규칙 10 |
| "규칙 기반 요약" | 주황 배지 | 회색 배지 | 5-4 |
| 영역 태그 글자 | 회색 13 (라이트 4.15 · 다크 4.16) | 12 · text-4 (4.5 이상) | 5-1 · 규칙 1 |
| 다크 "하루 마무리" | 밝은 버튼 위 흰 글자 (1.1) | 바탕색 글자 | 5-1 |
| 다크 "로그인하면 동기화" | 강조색 글자 (3.98) | 글자용 강조색 (7.6) | 5-1 |
| 리포트 · 성장 지표 | 회색 칸 8개 · 4개 | 한 카드 안 선으로 나눈 2열 | 규칙 13 · 9-5 |
| 실행률 · 일지 · 시트 지표 | 칸 나열 · 회색 칸 | 선으로 나눈 요약 줄 | 규칙 13 |
| 메모 종류 · 시간 칩 · 가정 기록 종류 | 사각 테두리 버튼 32 | 키트 칩 36 · 안쪽 12 | 9-4 · 규칙 10 |
| 카테고리 고르기 | 흰 바탕 + 테두리 | 키트 칩과 같은 회색 면 | 9-4 · 규칙 10 |
| 폼 라벨 | "카테고리 · 우선순위 · 고정 일정"만 회색 13 | 모든 라벨 14 · 진한 글자 | 규칙 10 |
| 입력 옆 버튼 | 인라인 높이 48 (7곳) | 토큰 48 | 9-1 · 규칙 12 |
| 시트 바닥 버튼 | 44 | 52 | 9-6 |
| 결정 버튼 | 오늘 2개 · 설정 4개 | 화면마다 1개 | 9-2 |
| 영역별 시간 막대 | 10 | 8 | 9-5 |
| 누르는 범위 | 링크 · 메모 지우기 32 | 44 (모양은 그대로) | 9-1 |
| 호버 | 터치 뒤 회색이 남음 · 옅은 버튼이 회색으로 | 마우스에서만, 터치는 기본 모양 | 규칙 19 |
| 눌림 | 칸 · 카드 · 칩 반응 없음 | 0.97 | 7-5 · 9-2 |
| 꺼진 화살표 | 켜진 것과 같은 색 | 꺼짐 회색 | 규칙 19 |
| 넘치는 탭 | 끝이 잘려 보임 | 끝을 흐리게 · 아래 선을 화면 폭으로 | 9-4 |
| 지난 회고 목록 | 줄이 바뀌면 날짜 아래로 꺾임 | 날짜 칸 고정 | 규칙 7 |
| 로그인 전 계정 줄 | 설명이 좁게 꺾임 | 버튼을 아래 줄로 | 규칙 23 |
| 일정 시트 · 화면 가로 흔들림 (아이폰) | 시간 입력칸이 폭을 넘쳐 시트가 옆으로 밀림 | 시간 입력 기본 모양을 끄고 가로 넘침 차단 (`html` · 시트 `overflow-x`, `overscroll-behavior-x`) | 규칙 23 · 13장 |

확인 (헤드리스 Chrome): 폭 320 · 360 · 375 · 390 · 430 · 768 · 1024 · 1440 에서 가로 넘침 0 (일정 시트 포함), 콘솔 오류 0, 15개 화면 라이트 · 다크에서 작은 글자 대비 4.5 미만 0. 아이폰 시간 입력칸은 실기기에서 다시 확인이 필요합니다.

