// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckRequest, ResultCard } from "../lib/check-types.ts";
import { explain } from "../lib/explain.ts";
import { readIngredients } from "../lib/judge/ingredients.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";
import { check, getPickOptions } from "../lib/server/check.ts";

const { products, goals } = getPickOptions();
const cardOf = (part: Partial<CheckRequest>) => {
  const request = {
    ownedIds: [], wantedIds: [], goals: ["피부 장벽"], avoidFragrance: false, budget: null, ...part,
  };
  return check(request).cards[0];
};

test("겹쳐서 보류한 카드는 겹치는 성분을 먼저 보여 준다", () => {
  const card = cardOf({ ownedIds: ["TRD-BAL-50"], wantedIds: ["DRG-HYAL-50"] });
  assert.deepEqual(explain(card, ["피부 장벽"], true), {
    title: "쓰던 제품과 겹치는 성분",
    ingredients: ["나이아신아마이드", "판테놀", "히알루론산"],
    byGoal: [],
    text: "쓰던 제품에도 이미 들어 있어요. 그래서 지금은 사지 않아도 괜찮아요.",
  });
});

test("추천 카드는 목적과 관련해 새로 더해지는 성분만 보여 준다", () => {
  const card = cardOf({ ownedIds: ["RLB-PINE-30"], wantedIds: ["MDH-MADECA-50"], goals: ["수분·보습"] });
  const e = explain(card, ["수분·보습"], true);
  assert.deepEqual(e.ingredients, ["판테놀"]);
  assert.equal(e.text, "‘수분·보습’ 관련 성분인데, 쓰던 제품에는 없어요.");
});

test("목적을 여러 개 고르면 순위마다 이유 성분을 나눠 보여 준다", () => {
  const goals = ["피부 장벽", "톤·잡티"];
  const card = cardOf({ ownedIds: ["RLB-PINE-30"], wantedIds: ["TRD-BAL-50"], goals });
  assert.deepEqual(explain(card, goals, true).byGoal, [
    { rank: 1, goal: "피부 장벽", ingredients: ["판테놀"] },
    { rank: 2, goal: "톤·잡티", ingredients: ["나이아신아마이드"] },
  ]);
});

test("모든 조합에서 굵게 보이는 성분은 그 제품의 앞쪽 성분이나 소량 성분이고, 문장이 비지 않는다", () => {
  // 소량 성분은 위치를 몰라도 세므로, 화면용 목록이 아니라 원래 전성분에서 확인한다
  const { products: catalog, index } = loadJudgeData();
  const lowDose: Record<string, string> = { 히알루론산: "hyaluronic", 아데노신: "adenosine" };
  const has = (card: ResultCard, role: string) =>
    readIngredients(catalog.find((p) => p.id === card.id)!.ingredients, index, 1).some((i) => i.role === role);
  for (const goal of goals) {
    for (const o of products) {
      for (const w of products) {
        const card = cardOf({ ownedIds: [o.id], wantedIds: [w.id], goals: [goal] });
        const e = explain(card, [goal], true);
        const where = `${o.id} ${w.id} ${goal}`;
        assert.ok(e.title && e.text, where);
        assert.ok(e.ingredients.every((name) => (lowDose[name] ? has(card, lowDose[name]) : card.ingredients.front.includes(name))), where);
        const needsNames = ["역할 겹침", "이미 있는 역할", "목적에 맞음"].includes(card.rule);
        assert.equal(e.ingredients.length > 0, needsNames, where);
      }
    }
  }
});

test("쓰던 제품에 없는 성분을 이미 있다고 하지 않는다", () => {
  const ids = products.map((p) => p.id);
  for (const goal of goals) {
    for (const owned of ids) {
      for (const wanted of ids) {
        const [card] = check({ ownedIds: [owned], wantedIds: [wanted], goals: [goal], avoidFragrance: false, budget: null }).cards;
        if (card.rule !== "역할 겹침" && card.rule !== "이미 있는 역할") continue;
        const { ingredients, text } = explain(card, [goal], true);
        const have = card.comparison!.owned.flatMap((o) => o.ingredients);
        // 이름이 다른 성분을 보여 줄 때는 "비슷한 성분"이라고 알린다
        if (ingredients.some((name) => !have.includes(name))) assert.match(text, /같거나 비슷한 성분/, `${owned} ${wanted}`);
      }
    }
  }
  const [anua] = check({
    ownedIds: ["MDH-MADECA-50"], wantedIds: ["ANU-TXA-30"], goals: ["톤·잡티"], avoidFragrance: false, budget: null,
  }).cards;
  const result = explain(anua, ["톤·잡티"], true);
  assert.ok(!result.ingredients.includes("트라넥사믹애씨드"));
  assert.match(result.text, /없는 비슷한 성분도 있어요\(트라넥사믹애씨드\)/);
});

test("보류하지 않은 선크림에는 까닭을 풀어 쓴다", () => {
  const card = cardOf({ ownedIds: ["MDH-MADECA-50"], wantedIds: ["SKN-04"] });
  assert.equal(card.rule, "자외선 차단");
  const e = explain(card, ["피부 장벽"], true);
  assert.equal(e.title, "쓰던 것에 선크림이 없어요");
  assert.match(e.text, /세럼이나 크림이 대신하지 못해요/);
});
