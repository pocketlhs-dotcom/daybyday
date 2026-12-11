/* DAY BY DAY · 식단 탭 음식 검색용 식품 DB 만들기 — GitHub Actions(.github/workflows/foods.yml)가 부릅니다 (손으로 · 매달 1일)
   식약처 식품영양성분DB(음식)를 공공데이터포털 OpenAPI 로 모두 받아 → ../data/foods.json 하나로 줄여 저장해요.
   한 줄 = [이름, 분류, 1인분 g(모르면 0), kcal, 탄수화물, 단백질, 지방] (모두 100g 기준)
   · 필요한 비밀값: DATA_GO_KR_KEY (공공데이터포털 일반 인증키 · Decoding 또는 Encoding 둘 다 됨)
   · 두 가지 API 를 차례로 시도해요: 표준데이터(전국통합식품영양성분정보 음식) → 식약처 식품영양성분DB 정보
   · 필드 이름이 바뀌어도 버티도록 이름 후보로 찾아요. 로그에는 개수와 필드 이름만 남겨요 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '..', 'data', 'foods.json');
const say = m => console.log(`[foods] ${m}`);
const rawKey = (process.env.DATA_GO_KR_KEY || '').trim();
if (!rawKey) { say('DATA_GO_KR_KEY 가 없어서 건너뛰어요'); process.exit(0); }
const key = /%[0-9A-F]{2}/i.test(rawKey) ? decodeURIComponent(rawKey) : rawKey;

const SOURCES = [
  { name: '표준데이터(음식)', url: 'https://api.data.go.kr/openapi/tn_pubr_public_nutri_food_info_api', rows: 1000 },
  { name: '식약처 식품영양성분DB', url: 'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02', rows: 100, onlyDish: true }
];
const pick = (o, names) => { for (const n of names) { const k = Object.keys(o).find(x => x.toLowerCase() === n.toLowerCase()); if (k != null && o[k] !== '' && o[k] != null) return o[k]; } return null; };
const F = {
  name: ['foodNm', 'FOOD_NM_KR', 'food_name', '식품명'],
  cat: ['foodLv3Nm', 'foodLv4Nm', 'FOOD_CAT1_NM', 'foodCtgNm', '식품대분류명', 'repFoodNm'],
  basis: ['nutConSrtrQua', 'SERVING_SIZE', 'NUTRI_AMOUNT_SERVING', '영양성분함량기준량'],
  weight: ['foodSize', 'Z10500', 'FOOD_SIZE', '식품중량'],
  serve: ['servSize', 'SERVING_SIZE_REF', '1인(회)분량참고량'],
  kcal: ['enerc', 'AMT_NUM1', 'NUTR_CONT1', '에너지(kcal)'],
  carb: ['chocdf', 'AMT_NUM7', 'NUTR_CONT2', '탄수화물(g)'],
  prot: ['prot', 'AMT_NUM3', 'NUTR_CONT3', '단백질(g)'],
  fat: ['fatce', 'AMT_NUM4', 'NUTR_CONT4', '지방(g)'],
  group: ['DB_GRP_NM', 'srcNm', 'dataNm', '데이터구분명']
};
const num = v => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : 0; };
const grams = v => { const t = String(v || ''); const m = t.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(g|ml|mL)/); return m ? +m[1] : 0; };

async function get(src, page) {
  const u = new URL(src.url);
  u.searchParams.set('serviceKey', key); u.searchParams.set('pageNo', page); u.searchParams.set('numOfRows', src.rows); u.searchParams.set('type', 'json');
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(u, { headers: { accept: 'application/json' } });
      const txt = await r.text();
      let j; try { j = JSON.parse(txt); } catch (e) { throw new Error(`HTTP ${r.status} · JSON 아님 (${txt.slice(0, 80).replace(/\s+/g, ' ')})`); }
      const body = (j.response && j.response.body) || j.body || {};
      const head = (j.response && j.response.header) || j.header || {};
      if (head.resultCode && !/^0+$/.test(String(head.resultCode))) throw new Error(`결과 코드 ${head.resultCode} ${head.resultMsg || ''}`);
      let items = body.items; if (items && items.item) items = items.item; if (items && !Array.isArray(items)) items = [items];
      return { items: items || [], total: +body.totalCount || 0 };
    } catch (e) { if (t === 2) throw e; await new Promise(z => setTimeout(z, 1500 * (t + 1))); }
  }
}
async function pull(src) {
  const first = await get(src, 1);
  if (!first.items.length) throw new Error('받은 항목이 없어요');
  say(`${src.name}: 전체 ${first.total}개 · 필드 ${Object.keys(first.items[0]).join(',')}`);
  const pages = Math.ceil(first.total / src.rows), all = first.items.slice();
  for (let p = 2; p <= pages; p++) { all.push(...(await get(src, p)).items); if (p % 20 === 0) say(`${p}/${pages}쪽`); }
  return all;
}
function shape(rows, src) {
  const seen = new Set(), out = [];
  for (const o of rows) {
    const name = String(pick(o, F.name) || '').trim(); if (!name) continue;
    if (src.onlyDish) { const g = String(pick(o, F.group) || ''); if (g && !/음식/.test(g)) continue; }
    const basis = grams(pick(o, F.basis)) || 100, k = 100 / basis;
    const kcal = num(pick(o, F.kcal)); if (!kcal && !num(pick(o, F.prot))) continue;
    const w = grams(pick(o, F.weight)) || grams(pick(o, F.serve));
    const r1 = v => Math.round(v * k * 10) / 10;
    const cat = String(pick(o, F.cat) || '').trim();
    const sig = name + '|' + Math.round(kcal * k);
    if (seen.has(sig)) continue; seen.add(sig);
    out.push([name, cat, Math.round(w), Math.round(kcal * k), r1(num(pick(o, F.carb))), r1(num(pick(o, F.prot))), r1(num(pick(o, F.fat)))]);
  }
  return out.sort((a, b) => a[0].localeCompare(b[0], 'ko'));
}

let made = null;
for (const src of SOURCES) {
  try { const rows = await pull(src); const f = shape(rows, src); if (f.length) { made = { src: src.name, f }; break; } say(`${src.name}: 쓸 수 있는 항목이 없어요`); }
  catch (e) { say(`${src.name} 실패: ${e.message}`); }
}
if (!made) { say('식품 DB를 만들지 못했어요'); process.exit(1); }
const json = JSON.stringify({ v: 1, at: new Date().toISOString().slice(0, 10), src: '식품의약품안전처 식품영양성분DB · ' + made.src + ' (공공데이터포털)', n: made.f.length, f: made.f });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, json);
say(`${made.f.length}개 저장 · ${(json.length / 1024).toFixed(0)}KB`);
