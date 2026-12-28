// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckRequest } from "../lib/check-types.ts";
import { formatRegularPrice } from "../lib/format.ts";
import { searchProducts } from "../lib/search.ts";
import { check, getPickOptions, parseRequest } from "../lib/server/check.ts";
import { loadJudgeData, type CatalogProduct } from "../lib/server/judge-data.ts";

const { products } = getPickOptions();
const request = (part: Partial<CheckRequest>): CheckRequest => ({
  ownedIds: [], wantedIds: [], goal: "진정·장벽", avoidFragrance: false, budget: null, ...part,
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

test("예시 2: 추천 카드에 서로 겹치는 제품 이름과 비교하지 못한 제품이 있다", () => {
  const r = check(request({ ownedIds: ["RLB-PINE-30"], goal: "피지·모공", budget: 30000 }));
  assert.deepEqual(r.cards.map((c) => c.brand), ["토리든", "달바", "메디힐"]);
  assert.match(r.cards[0].chooseOneWith[0], /^달바/);
  assert.match(r.cards[0].chooseOneWith[1], /^메디힐/);
  assert.equal(r.cards[1].ingredients.frontEstimated, false);
  assert.equal(r.cards[2].ingredients.frontEstimated, true);
  assert.equal(r.savings, null);
  assert.ok(r.notCompared.length > 0);
});

test("추천이 보류보다 먼저 나온다", () => {
  const r = check(request({ ownedIds: ["ANU-TXA-30"], wantedIds: ["ANU-TXA-30", "RLB-PINE-30"] }));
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

test("가격은 정가라는 말과 확인한 날짜를 함께 보여 준다", () => {
  const medi = products.find((p) => p.brand === "메디힐")!;
  assert.equal(formatRegularPrice(medi.price, medi.priceCheckedAt), "정가 26,000원(2026-12-28 확인)");
  assert.equal(formatRegularPrice(null, null), "가격 미확인");
});

test("모양이 다른 요청은 받지 않는다", () => {
  const ok = request({});
  assert.deepEqual(parseRequest(ok), ok);
  for (const bad of [null, {}, { ...ok, ownedIds: [1] }, { ...ok, goal: "toString" }, { ...ok, budget: "3" }]) {
    assert.throws(() => parseRequest(bad));
  }
});
