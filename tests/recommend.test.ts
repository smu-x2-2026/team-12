// 실행: node --test "tests/*.test.ts"
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Product } from "../lib/judge/overlap.ts";
import { recommend, scoreByGoals, type RecommendRequest } from "../lib/judge/recommend.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";
import { isOriginal } from "./original-ten.ts";

/** 지금 앱의 모든 제품 */
const all = loadJudgeData();
/** 처음 10개. 추천 순서를 확인하는 예시는 제품이 늘어도 바뀌지 않게 여기에 고정한다 */
const data = { ...all, products: all.products.filter(isOriginal) };
const request = (part: Partial<RecommendRequest>): RecommendRequest => ({
  ownedIds: [], goals: ["피지·모공"], avoidFragrance: false, budget: null, ...part,
});
const run = (part: Partial<RecommendRequest>) => recommend(request(part), data);
const ids = (r: ReturnType<typeof run>) => r.items.map((i) => i.productId);

/** 지어낸 예시 제품 */
const example = (id: string, part: Partial<Product> = {}): Product => ({
  id, brand: "예시", name: id, formula_id: id, ingredient_status: "전체 확인",
  ingredients: ["나이아신아마이드(2%)"], regular_price: 10000, ...part,
});
const runWith = (products: Product[], part: Partial<RecommendRequest>) =>
  recommend(request(part), { ...data, products });

test("spec 예시 2: 라운드랩, 피지·모공, 3만 원 이하", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], budget: 30000 });
  // 달바는 추출물 함량을 단서에서 빼면서 추정이 되어, 값이 더 낮은 메디힐이 앞에 온다
  assert.deepEqual(ids(r), ["TRD-BAL-50", "MDH-MADECA-50", "DLB-FIRST-100"]);
  assert.equal(r.headline, "쓰던 제품에 없는 성분을 더해 줄 제품이에요");
  for (const item of r.items) {
    const product = data.products.find((p) => p.id === item.productId)!;
    assert.ok(product.regular_price! <= 30000);
    assert.equal(product.ingredient_status, "전체 확인");
    assert.match(item.reason, /나이아신아마이드/);
    assert.deepEqual(item.evidence.map((e) => e.ingredients), [["나이아신아마이드"]]);
  }
});

test("제품이 100개일 때도 예시 2의 추천은 조건에 맞고 전성분을 모두 확인한 제품이다", () => {
  const r = recommend(request({ ownedIds: ["RLB-PINE-30"], budget: 30000 }), all);
  assert.equal(r.items.length, 3);
  for (const item of r.items) {
    const product = all.products.find((p) => p.id === item.productId)!;
    assert.ok(product.regular_price! <= 30000);
    assert.equal(product.ingredient_status, "전체 확인");
    assert.ok(item.evidence.some((e) => e.ingredients.includes("나이아신아마이드")), item.productId);
  }
});

test("해외 영문 목록을 옮긴 제품은 추천하지 않는다", () => {
  const partial = all.products.filter((p) => p.ingredient_status === "일부 확인").map((p) => p.id);
  assert.deepEqual(partial.toSorted(), ["BHB-03", "BHB-05", "BHB-06"]);
  for (const goal of Object.keys(all.goalRoles)) {
    const products = all.products.filter((p) => partial.includes(p.id));
    assert.deepEqual(recommend(request({ goals: [goal] }), { ...all, products }).items, [], goal);
  }
});

test("추천한 제품끼리 역할이 겹치면 서로를 알린다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], budget: 30000 });
  assert.deepEqual(r.items.map((i) => i.chooseOneWith), [
    ["MDH-MADECA-50", "DLB-FIRST-100"], ["TRD-BAL-50", "DLB-FIRST-100"], ["TRD-BAL-50", "MDH-MADECA-50"],
  ]);
});

test("토리든을 쓰고 수분·보습이면 라로슈포제를 추천하지 않고, 이미 있는 성분을 알린다", () => {
  const r = run({ ownedIds: ["TRD-BAL-50"], goals: ["수분·보습"] });
  assert.deepEqual(r.items, []);
  // 수분·보습의 두 역할(판테놀, 히알루론산)이 모두 있으니 못 찾은 것이 아니라 충분한 것이다
  assert.equal(r.conclusion, "충분해요");
  assert.deepEqual(r.alreadyOwned.toSorted(), ["판테놀", "히알루론산"]);
});

test("어떤 조합에서도 추천은 목적과 관련된 성분을 새로 더해 준다", () => {
  const every = all.products.map((p) => p.id);
  const owned = [...every.map((a) => [a]), ...every.flatMap((a, i) => every.slice(i + 1).map((b) => [a, b]))];
  let count = 0;
  for (const goal of Object.keys(data.goalRoles)) {
    for (const ownedIds of owned) {
      const r = recommend(request({ ownedIds, goals: [goal] }), all);
      for (const item of r.items) {
        count += 1;
        assert.ok(item.comparison?.added.some((a) => a.forGoals.length > 0), `${ownedIds} ${goal} ${item.productId}`);
      }
      // "없는 성분"이라는 제목은 쓰던 제품 어디에도 없을 때만 쓴다
      if (r.headline === "쓰던 제품에 없는 성분을 더해 줄 제품이에요") {
        for (const item of r.items) {
          assert.ok(item.comparison!.added.every((a) => a.forGoals.length === 0 || a.ownedElsewhere === null));
        }
      }
    }
  }
  assert.ok(count > 0);
});

test("목적과 관련된 역할이 같은 추천끼리는 하나만 고르라고 알린다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], goals: ["톤·잡티"] });
  assert.deepEqual(ids(r), ["TRD-BAL-50", "ANU-TXA-30", "MDH-MADECA-50"]);
  for (const item of r.items) assert.equal(item.chooseOneWith.length, 2);
});

test("예산이 바뀌면 추천도 바뀌고, 예산과 같은 가격은 들어간다", () => {
  assert.deepEqual(ids(run({ ownedIds: ["RLB-PINE-30"], budget: 23000 })), ["TRD-BAL-50"]);
  assert.deepEqual(ids(run({ ownedIds: ["RLB-PINE-30"], budget: 22999 })), []);
});

test("못 찾으면 충분해요가 아니라 찾지 못했어요다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], budget: 1000 });
  assert.equal(r.conclusion, "찾지 못함");
  assert.equal(r.headline, "조건에 맞는 제품을 찾지 못했어요");
});

test("쓰던 제품의 위치를 모르면 추천하지 않고 비교하지 못한 제품을 알린다", () => {
  const r = run({ ownedIds: ["SNT-SQUALANE-50"], budget: 30000 });
  assert.equal(r.conclusion, "찾지 못함");
  assert.ok(r.notCompared.some((i) => i.reason === "위치를 몰라 비교하지 못했어요"));
});

test("쓰던 제품이 목적을 모두 채우면 추천하지 않고 충분해요라고 한다", () => {
  const r = run({ ownedIds: ["LRP-HYALUB5-30"], goals: ["피부 장벽"] });
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.deepEqual(r.items, []);
});

test("향료 제외를 고르면 향료가 있는 제품은 나오지 않는다", () => {
  const LAROCHE = "LRP-HYALUB5-30";
  assert.ok(ids(run({ goals: ["진정·붉은기"] })).includes(LAROCHE));
  assert.ok(!ids(run({ goals: ["진정·붉은기"], avoidFragrance: true })).includes(LAROCHE));
});

test("예시 2에서 향료를 빼면 향료가 든 달바는 나오지 않는다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], budget: 30000, avoidFragrance: true });
  assert.deepEqual(ids(r), ["TRD-BAL-50", "MDH-MADECA-50"]);
});

test("닥터엘시아는 전성분이 있어도 위치 단서가 없어 추천하지 않고 이유를 알린다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"] });
  const althea = r.notCompared.find((i) => i.productId === "ALT-345-SERUM-30");
  assert.equal(althea?.reason, "위치를 몰라 비교하지 못했어요");
});

test("쓰는 처방, 가격 모름, 일부 확인은 빼고 최대 3개만 고른다", () => {
  const products = [
    example("쓰던것", { ingredients: ["마데카소사이드(2%)"], formula_id: "F" }),
    example("같은처방", { formula_id: "F" }),
    example("가격모름", { regular_price: null }),
    example("일부", { ingredient_status: "일부 확인" }),
    example("넷", { regular_price: 4000 }),
    example("셋", { regular_price: 3000 }),
    example("둘", { regular_price: 2000 }),
    example("하나", { regular_price: 1000 }),
  ];
  const r = runWith(products, { ownedIds: ["쓰던것"], budget: 30000 });
  assert.deepEqual(ids(r), ["하나", "둘", "셋"]);
});

test("처방이 같은 제품은 하나만 추천한다", () => {
  const products = [
    example("세트", { formula_id: "F", regular_price: 20000 }),
    example("단품", { formula_id: "F" }),
  ];
  assert.deepEqual(ids(runWith(products, {})), ["단품"]);
});

test("쓰던 것을 담은 순서가 달라도 결과가 같다", () => {
  assert.deepEqual(
    run({ ownedIds: ["RLB-PINE-30", "ANU-TXA-30"] }),
    run({ ownedIds: ["ANU-TXA-30", "RLB-PINE-30"] }),
  );
});

test("순위 점수는 채워 주는 목적을 먼저 보고, 같으면 채워 주는 비율을 본다", () => {
  const goals = ["톤·잡티", "수분·보습"];
  // 톤·잡티 2개 중 1개, 수분·보습 2개 중 1개: 3 × 1/2 + 2 × 1/2
  assert.deepEqual(scoreByGoals(["brightening", "barrier_panthenol"], goals, data), { served: 5, filled: 2.5 });
  // 수분·보습 2개를 모두: 2 × 2/2
  assert.deepEqual(scoreByGoals(["hyaluronic", "barrier_panthenol"], goals, data), { served: 2, filled: 2 });
  assert.deepEqual(scoreByGoals([], goals, data), { served: 0, filled: 0 });
});

test("목적의 순위를 바꾸면 맨 위 추천이 바뀐다", () => {
  assert.equal(ids(run({ goals: ["진정·붉은기", "톤·잡티"] }))[0], "RLB-PINE-30");
  assert.equal(ids(run({ goals: ["톤·잡티", "진정·붉은기"] }))[0], "TRD-BAL-50");
});

test("점수가 높아도 겹치는 제품은 추천하지 않는다", () => {
  const goals = ["톤·잡티", "수분·보습", "피부 장벽"];
  const r = run({ ownedIds: ["TRD-BAL-50"], goals });
  for (const id of ["MDH-MADECA-50", "DRG-HYAL-50"]) assert.ok(!ids(r).includes(id), id);
});

test("추천이 채워 주지 못한 목적과 까닭을 알린다", () => {
  const r = run({ ownedIds: ["LRP-HYALUB5-30"], goals: ["피부 장벽", "톤·잡티"] });
  assert.ok(r.items.length > 0);
  assert.deepEqual(r.gaps, [
    { goal: "피부 장벽", rank: 1, why: "이미 있음", owned: ["판테놀"] },
  ]);
  const toner = example("톤", { ingredients: ["나이아신아마이드(2%)"] });
  const [gap] = runWith([toner], { goals: ["수분·보습", "톤·잡티"] }).gaps;
  assert.deepEqual([gap.goal, gap.why], ["수분·보습", "찾지 못함"]);
});

test("충분해요는 고른 목적이 모두 채워졌을 때만 나온다", () => {
  const one = run({ ownedIds: ["LRP-HYALUB5-30"], goals: ["피부 장벽"] });
  assert.equal(one.conclusion, "충분해요");
  const two = run({ ownedIds: ["LRP-HYALUB5-30"], goals: ["피부 장벽", "톤·잡티"] });
  assert.notEqual(two.conclusion, "충분해요");
});

test("핵심 성분이 앞쪽에 있으면 피지·모공과 톤·잡티도 충분해요라고 한다", () => {
  for (const goal of ["피지·모공", "톤·잡티"]) {
    const r = run({ ownedIds: ["MDH-MADECA-50"], goals: [goal] });
    assert.equal(r.conclusion, "충분해요", goal);
    assert.deepEqual(r.alreadyOwned, ["나이아신아마이드"], goal);
  }
});

test("핵심 성분이 조금만 있거나 위치를 모르면 충분해요라고 하지 않는다", () => {
  const products = [
    example("조금", { ingredients: ["정제수", "나이아신아마이드(0.1%)"] }),
    example("모름", { ingredients: ["정제수", "나이아신아마이드"] }),
    example("다른성분", { ingredients: ["정제수", "글루타티온(2%)"] }),
  ];
  for (const { id } of products) {
    assert.notEqual(runWith(products, { ownedIds: [id], goals: ["톤·잡티"] }).conclusion, "충분해요", id);
  }
});

test("트라넥사믹애씨드는 톤·잡티에만 쓰고 피지·모공의 근거로 쓰지 않는다", () => {
  const products = [example("트라넥", { ingredients: ["정제수", "트라넥사믹애씨드(3%)"] })];
  const owned = { ownedIds: ["트라넥"] };
  assert.equal(runWith(products, { ...owned, goals: ["톤·잡티"] }).conclusion, "충분해요");
  assert.notEqual(runWith(products, { ...owned, goals: ["피지·모공"] }).conclusion, "충분해요");
  assert.deepEqual(ids(runWith(products, { goals: ["피지·모공"] })), []);
  assert.deepEqual(run({ ownedIds: ["ANU-TXA-30"], goals: ["톤·잡티"] }).alreadyOwned, ["나이아신아마이드", "트라넥사믹애씨드"]);
  assert.deepEqual(run({ ownedIds: ["ANU-TXA-30"], goals: ["피지·모공"] }).alreadyOwned, ["나이아신아마이드"]);
});

test("주름은 아데노신이 있는 제품을 추천하고, 이미 쓰고 있으면 충분해요라고 한다", () => {
  const products = [example("없음"), example("있음", { ingredients: ["정제수", "아데노신"] })];
  assert.deepEqual(ids(runWith(products, { goals: ["주름"] })), ["있음"]);
  const r = runWith(products, { ownedIds: ["있음"], goals: ["주름"] });
  assert.equal(r.conclusion, "충분해요");
  assert.deepEqual(r.alreadyOwned, ["아데노신"]);
});

test("고른 종류 안에서만 추천하고, 여러 개면 종류마다 하나씩은 넣는다", () => {
  const kinds = [...all.categories];
  const typeOf = (id: string) => all.products.find((p) => p.id === id)!.category;
  for (const goal of Object.keys(all.goalRoles)) {
    for (const kind of kinds) {
      const r = recommend(request({ goals: [goal], categories: [kind] }), all);
      assert.ok(r.items.every((i) => typeOf(i.productId) === kind), `${goal} ${kind}`);
    }
    const alone = kinds.filter((kind) => recommend(request({ goals: [goal], categories: [kind] }), all).items.length > 0);
    const together = recommend(request({ goals: [goal], categories: kinds }), all);
    assert.deepEqual(new Set(together.items.map((i) => typeOf(i.productId))), new Set(alone), goal);
  }
});

test("선크림을 사고 싶다고 골랐는데 쓰던 것에 없으면, 다른 성분이 충분해도 선크림을 찾아 준다", () => {
  const same = { ingredients: ["정제수", "나이아신아마이드(2%)"] };
  const products = [
    example("세럼", { ...same, category: "에센스·세럼·앰플" }),
    example("선크림", { ...same, category: "선크림" }),
    example("쓰던 선크림", { ...same, category: "선크림" }),
  ];
  const picks = (ownedIds: string[], categories: string[]) => runWith(products, { ownedIds, categories });
  assert.equal(picks(["세럼"], []).conclusion, "충분해요");
  const r = picks(["세럼"], ["선크림"]);
  assert.deepEqual(ids(r), ["선크림", "쓰던 선크림"]);
  assert.equal(r.headline, "사고 싶은 종류에서 찾은 제품이에요");
  assert.equal(picks(["세럼", "쓰던 선크림"], ["선크림"]).conclusion, "충분해요");
});

test("역할이 하나뿐인 2순위 목적이 역할이 여러 개인 1순위 목적보다 앞에 오지 않는다", () => {
  const products = [example("톤", { regular_price: 20000 }), example("시카", { ingredients: ["정제수", "마데카소사이드(2%)"], regular_price: 1000 })];
  assert.deepEqual(ids(runWith(products, { goals: ["톤·잡티", "진정·붉은기"] })), ["톤", "시카"]);
  assert.deepEqual(ids(runWith(products, { goals: ["진정·붉은기", "톤·잡티"] })), ["시카", "톤"]);
});

test("쓰던 것에 선크림이 없으면 선크림과 다른 종류 중 하나만 고르라고 하지 않는다", () => {
  const products = [
    example("토너", { category: "토너" }),
    example("선크림", { category: "선크림" }),
    example("다른 선크림", { category: "선크림" }),
    example("쓰던 선크림", { category: "선크림", ingredients: ["정제수", "판테놀(2%)"] }),
  ];
  const pairs = (ownedIds: string[]) =>
    Object.fromEntries(runWith(products, { ownedIds }).items.map((i) => [i.productId, i.chooseOneWith]));
  assert.deepEqual(pairs([]), { 토너: [], 선크림: ["다른 선크림"], "다른 선크림": ["선크림"] });
  assert.equal(pairs(["쓰던 선크림"]).토너.length, 2);
});
