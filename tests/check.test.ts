// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckRequest } from "../lib/check-types.ts";
import { formatRegularPrice } from "../lib/format.ts";
import { searchProducts } from "../lib/search.ts";
import { check, getPickOptions, parseRequest } from "../lib/server/check.ts";
import { loadJudgeData, type CatalogProduct } from "../lib/server/judge-data.ts";
import { isOriginal } from "./original-ten.ts";

/** 처음 10개. 제품이 늘어도 예시가 바뀌지 않게 고정한다 */
const products = getPickOptions().products.filter(isOriginal);
function checkOriginalTen(selected: CheckRequest) {
  const data = loadJudgeData();
  const everything = data.products;
  data.products = everything.filter(isOriginal);
  try {
    return check(selected);
  } finally {
    data.products = everything;
  }
}
const request = (part: Partial<CheckRequest>): CheckRequest => ({
  ownedIds: [], wantedIds: [], goals: ["피부 장벽"], avoidFragrance: false, budget: null, ...part,
});

test("예시 1: 화면에 충분해요와 보류한 두 제품 가격의 합을 보낸다", () => {
  const r = check(request({
    ownedIds: ["MDH-MADECA-50", "TRD-BAL-50"], wantedIds: ["MDH-MADECA-50", "DRG-HYAL-50"],
  }));
  assert.equal(r.enough, true);
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.equal(r.savings?.amount, r.cards.reduce((sum, c) => sum + c.price!, 0));
  assert.equal(r.savings?.amount, 59000);
  assert.equal(r.savings?.checkedAt, "2026-12-28");
});

test("첫 화면의 예시는 예시 1과 같고, 쓰던 제품의 성분도 함께 보낸다", () => {
  const { sample } = getPickOptions();
  assert.deepEqual(parseRequest(sample), { ...sample, categories: [] });
  const r = check(sample);
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.equal(r.savings?.amount, 59000);
  assert.deepEqual(r.owned.map((p) => p.brand), ["메디힐", "토리든"]);
  assert.ok(r.owned.every((p) => p.ingredients.front.length > 0 && p.source));
});

test("담은 제품이 없어도 목적으로 추천받을 수 있다", () => {
  const r = check(request({}));
  assert.equal(r.mode, "추천");
  assert.equal(r.enough, false);
  assert.ok(r.cards.length > 0);
  assert.deepEqual(r.owned, []);
});

test("예시 2: 추천 카드에 서로 겹치는 제품 이름과 비교하지 못한 제품은 보내지 않는다", () => {
  const r = checkOriginalTen(request({ ownedIds: ["RLB-PINE-30"], goals: ["피지·모공"], budget: 30000 }));
  assert.deepEqual(r.cards.map((c) => c.brand), ["토리든", "메디힐", "달바"]);
  assert.match(r.cards[0].chooseOneWith[0], /^메디힐/);
  assert.match(r.cards[0].chooseOneWith[1], /^달바/);
  assert.equal(r.cards[0].ingredients.frontEstimated, false);
  assert.equal(r.cards[1].ingredients.frontEstimated, true);
  assert.equal(r.cards[2].ingredients.frontEstimated, true);
  assert.equal(r.savings, null);
  assert.ok(r.cards.every((c) => c.verdict === "추천"));
  assert.ok(!("notCompared" in r));
});

test("추천이 보류보다 먼저 나온다", () => {
  const r = check(request({ ownedIds: ["ANU-TXA-30"], wantedIds: ["ANU-TXA-30", "RLB-PINE-30"], goals: ["진정·붉은기"] }));
  assert.deepEqual(r.cards.map((c) => c.verdict), ["추천", "보류"]);
  assert.equal(r.savings?.amount, 32000);
});

test("미확인 제품은 출처 없이 이유를 보낸다", () => {
  // 지금 데이터에는 미확인 제품이 없어 지어낸 예시 제품을 잠깐 넣는다
  const data = loadJudgeData();
  const unread: CatalogProduct = {
    ...data.products[0], id: "EXAMPLE", brand: "예시", name: "미확인 제품", formula_id: "EXAMPLE",
    ingredient_status: "미확인", ingredients: [],
    ingredient_source_url: null, ingredient_source_type: null, ingredient_checked_at: null,
  };
  data.products.push(unread);
  try {
    const [card] = check(request({ wantedIds: ["EXAMPLE"] })).cards;
    assert.equal(card.source, null);
    assert.equal(card.reason, "전성분을 확인하지 못해 비교할 수 없어요");
  } finally {
    data.products.pop();
  }
});

test("확인했다고 적은 제품에는 전성분, 출처, 날짜가 모두 있다", () => {
  for (const p of loadJudgeData().products) {
    if (p.ingredient_status === "미확인") continue;
    assert.ok(p.ingredients.length > 0, p.id);
    assert.ok(p.ingredient_source_url && p.ingredient_source_type && p.ingredient_checked_at, p.id);
  }
});

test("검색은 띄어쓰기를 무시하고, 없으면 빈 목록이다", () => {
  const brands = (q: string) => searchProducts(products, q).map((p) => p.brand);
  assert.deepEqual(brands("메디힐"), ["메디힐"]);
  assert.deepEqual(brands("시카 세럼"), ["토리든", "닥터지"]);
  assert.deepEqual(brands("히알루b5"), ["라로슈포제"]);
  assert.deepEqual(brands("없는제품"), []);
  assert.deepEqual(brands("  "), []);
});

test("제품은 100개이고, 모두 고를 수 있는 종류 중 하나다", () => {
  const { products, categories } = getPickOptions();
  const all = loadJudgeData().products;
  assert.equal(all.length, 100);
  assert.equal(new Set(all.map((p) => p.id)).size, 100);
  assert.equal(new Set(all.map((p) => p.brand)).size, 20);
  // 비교할 수 없는 27개는 화면에 보여 주지 않는다. 브랜드는 하나도 사라지지 않는다
  assert.equal(products.length, 73);
  assert.equal(new Set(products.map((p) => p.brand)).size, 20);
  assert.deepEqual([...new Set(products.map((p) => p.category))].toSorted(), categories.toSorted());
});

test("담을 수 있는 만큼 모두 담아도 결과가 나온다", () => {
  const every = getPickOptions().products.map((p) => p.id);
  const full = request({ ownedIds: every, wantedIds: every });
  assert.equal(check(parseRequest(full)).cards.length, every.length);
});

test("화면에서 고를 수 있는 제품끼리는 '비교 못 함'이 나오지 않는다", () => {
  const { products, goals } = getPickOptions();
  const ids = products.map((p) => p.id);
  for (const goal of goals) {
    for (const owned of [[], ...ids.map((id) => [id]), ids]) {
      const r = check(request({ ownedIds: owned, wantedIds: ids, goals: [goal] }));
      assert.ok(r.cards.every((c) => c.verdict !== "비교 못 함"), `${goal} ${owned}`);
    }
  }
});

test("가격은 정가라는 말과 확인한 날짜를 함께 보여 준다", () => {
  const medi = products.find((p) => p.brand === "메디힐")!;
  assert.equal(formatRegularPrice(medi.price, medi.priceCheckedAt), "정가 26,000원(2026-12-28 확인)");
  assert.equal(formatRegularPrice(null, null), "가격 미확인");
});

test("모양이 다른 요청은 받지 않는다", () => {
  const ok = request({});
  // 종류를 고르지 않은 요청은 모든 종류로 본다
  assert.deepEqual(parseRequest(ok), { ...ok, categories: [] });
  assert.deepEqual(parseRequest({ ...ok, categories: ["크림", "토너"] }).categories, ["크림", "토너"]);
  for (const bad of [null, {}, { ...ok, ownedIds: [1] }, { ...ok, goals: ["toString"] }, { ...ok, goals: [] }, { ...ok, goals: "피부 장벽" },
    { ...ok, goals: ["피부 장벽", "피부 장벽"] }, { ...ok, goals: Object.keys(loadJudgeData().goalRoles) }, { ...ok, budget: "3" },
    { ...ok, categories: "토너" }, { ...ok, categories: ["없는 종류"] }, { ...ok, categories: ["토너", "토너"] }]) {
    assert.throws(() => parseRequest(bad));
  }
});

test("사용법에서 무엇을 골라도 추천이나 보류가 나온다", () => {
  const { practiceIds, goals } = getPickOptions();
  const verdicts = new Set<string>();
  for (const goal of goals) {
    for (const owned of practiceIds) {
      for (const wanted of practiceIds) {
        const [card] = check({ ownedIds: [owned], wantedIds: [wanted], goals: [goal], avoidFragrance: false, budget: null }).cards;
        assert.ok(card.verdict === "추천" || card.verdict === "보류", `${goal} ${owned} ${wanted}`);
        verdicts.add(card.verdict);
      }
    }
  }
  assert.equal(verdicts.size, 2);
});

test("선크림을 여러 개 담으면 하나만 골라도 된다고 알린다", () => {
  const suns = getPickOptions().products.filter((p) => p.category === "선크림").map((p) => p.id);
  const notes = (wantedIds: string[]) =>
    check(request({ ownedIds: ["MDH-MADECA-50"], wantedIds })).cards.filter((c) => c.notes.some((n) => n.includes("하나만 골라도"))).length;
  assert.equal(notes(suns.slice(0, 1)), 0);
  assert.equal(notes(suns.slice(0, 2)), 2);
  assert.equal(notes([suns[0], "TRD-BAL-50"]), 0);
  assert.equal(check(request({ ownedIds: ["MDH-MADECA-50"], wantedIds: suns.slice(0, 3) })).sunscreenCount, 3);
});

test("쓰던 것이 없으면 보류하지 않고 추천만 하고, 뺀 제품은 까닭을 알린다", () => {
  const { products, goals } = getPickOptions();
  const wantedIds = products.map((p) => p.id);
  for (const goal of goals) {
    for (const avoidFragrance of [false, true]) {
      const r = check(request({ wantedIds, goals: [goal], avoidFragrance }));
      assert.ok(r.cards.length > 0 && r.cards.every((c) => c.verdict !== "보류"), goal);
      assert.equal(r.cards.length + r.leftOut.length, wantedIds.length, goal);
      assert.deepEqual([r.savings, r.needless, r.ownedIngredients], [null, [], []], goal);
    }
  }
  // 담은 것이 모두 맞지 않으면 빈 화면 대신 우리 목록에서 추천한다
  const none = check(request({ wantedIds: ["RLB-PINE-30"], goals: ["톤·잡티"] }));
  assert.equal(none.mode, "추천");
  assert.ok(none.cards.length > 0);
  assert.deepEqual(none.leftOut.map((l) => l.reason), ["고른 목적과 달라요"]);
});

test("쓰던 것이 있으면 안 사도 되는 제품과 성분을 알리고, 추천한 제품과 섞이지 않는다", () => {
  const { products, goals } = getPickOptions();
  let shown = 0;
  let total = 0;
  for (const { id } of products) {
    for (const goal of goals) {
      const r = check(request({ ownedIds: [id], goals: [goal] }));
      const cards = r.cards.map((c) => c.id);
      assert.ok(r.needless.every((n) => n.id !== id && !cards.includes(n.id)), `${id} ${goal}`);
      assert.ok(r.needless.every((n) => (n.why === "겹침") === (n.ingredients.length > 0)), `${id} ${goal}`);
      total += 1;
      if (r.needless.length > 0 || r.ownedIngredients.length > 0) shown += 1;
    }
  }
  assert.ok(shown / total > 0.95, `${shown}/${total}`);
  // 사려는 것으로 담은 제품은 카드로 알리므로 한 번 더 적지 않는다
  const r = check(request({ ownedIds: ["TRD-BAL-50"], wantedIds: ["DRG-HYAL-50"] }));
  assert.ok(r.needless.length > 0 && r.needless.every((n) => n.id !== "DRG-HYAL-50"));
  // 쓰던 것에 선크림이 없으면 선크림을 안 사도 된다고 하지 않는다
  assert.ok(r.needless.every((n) => n.category !== "선크림"));
});

test("고른 종류와 예산에서 안 사도 되는 제품을 먼저 찾는다", () => {
  const r = check(request({ ownedIds: ["TRD-BAL-50"], categories: ["크림"], budget: 30000 }));
  assert.ok(r.needless.length > 0);
  assert.ok(r.needless.every((n) => n.category === "크림" && n.price! <= 30000));
});
