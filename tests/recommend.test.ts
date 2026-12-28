// 실행: node --test "tests/*.test.ts"
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Product } from "../lib/judge/overlap.ts";
import { recommend, type RecommendRequest } from "../lib/judge/recommend.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";

const data = loadJudgeData();
const request = (part: Partial<RecommendRequest>): RecommendRequest => ({
  ownedIds: [], goal: "피지·모공", avoidFragrance: false, budget: null, ...part,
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
  assert.deepEqual(ids(r), ["TRD-BAL-50", "DLB-FIRST-100", "MDH-MADECA-50"]);
  assert.equal(r.headline, "쓰던 제품에 없는 성분을 더해 줄 제품이에요");
  for (const item of r.items) {
    const product = data.products.find((p) => p.id === item.productId)!;
    assert.ok(product.regular_price! <= 30000);
    assert.equal(product.ingredient_status, "전체 확인");
    assert.match(item.reason, /나이아신아마이드/);
    assert.deepEqual(item.evidence.map((e) => e.ingredients), [["나이아신아마이드"]]);
  }
});

test("추천한 제품끼리 역할이 겹치면 서로를 알린다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], budget: 30000 });
  assert.deepEqual(r.items.map((i) => i.chooseOneWith), [
    ["DLB-FIRST-100", "MDH-MADECA-50"], ["TRD-BAL-50", "MDH-MADECA-50"], ["TRD-BAL-50", "DLB-FIRST-100"],
  ]);
});

test("토리든을 쓰고 수분·보습이면 라로슈포제를 추천하지 않고, 이미 있는 성분을 알린다", () => {
  const r = run({ ownedIds: ["TRD-BAL-50"], goal: "수분·보습" });
  assert.deepEqual(r.items, []);
  assert.equal(r.conclusion, "찾지 못함");
  assert.deepEqual(r.alreadyOwned, ["판테놀"]);
});

test("어떤 조합에서도 추천은 목적과 관련된 성분을 새로 더해 준다", () => {
  const all = data.products.map((p) => p.id);
  const owned = [...all.map((a) => [a]), ...all.flatMap((a, i) => all.slice(i + 1).map((b) => [a, b]))];
  let count = 0;
  for (const goal of Object.keys(data.goalRoles)) {
    for (const ownedIds of owned) {
      const r = run({ ownedIds, goal });
      for (const item of r.items) {
        count += 1;
        assert.ok(item.comparison?.added.some((a) => a.forGoal), `${ownedIds} ${goal} ${item.productId}`);
      }
      // "없는 성분"이라는 제목은 쓰던 제품 어디에도 없을 때만 쓴다
      if (r.headline === "쓰던 제품에 없는 성분을 더해 줄 제품이에요") {
        for (const item of r.items) {
          assert.ok(item.comparison!.added.every((a) => !a.forGoal || a.ownedElsewhere === null));
        }
      }
    }
  }
  assert.ok(count > 0);
});

test("목적과 관련된 역할이 같은 추천끼리는 하나만 고르라고 알린다", () => {
  const r = run({ ownedIds: ["RLB-PINE-30"], goal: "톤·잡티" });
  assert.deepEqual(ids(r), ["TRD-BAL-50", "DLB-FIRST-100", "ANU-TXA-30"]);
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
  const r = run({ ownedIds: ["LRP-HYALUB5-30"], goal: "진정·장벽" });
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.deepEqual(r.items, []);
});

test("향료 제외를 고르면 향료가 있는 제품은 나오지 않는다", () => {
  const LAROCHE = "LRP-HYALUB5-30";
  assert.ok(ids(run({ goal: "진정·장벽" })).includes(LAROCHE));
  assert.ok(!ids(run({ goal: "진정·장벽", avoidFragrance: true })).includes(LAROCHE));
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
    example("쓰던것", { ingredients: ["병풀추출물(2%)"], formula_id: "F" }),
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
