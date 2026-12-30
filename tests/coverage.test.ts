// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { ENOUGH_SAMPLE, RECOMMEND_SAMPLE } from "../app/about/examples.ts";
import { resultTitle } from "../lib/explain.ts";
import { goalLevels, isMore } from "../lib/judge/coverage.ts";
import { check, getPickOptions } from "../lib/server/check.ts";
import { loadJudgeData, type CatalogProduct } from "../lib/server/judge-data.ts";

const data = loadJudgeData();
const goals = Object.keys(data.goalRoles);
const { sample, products } = getPickOptions();
const levelOf = (ingredients: string[], goal: string) => {
  const example = { ...data.products[0], id: "예시", ingredients, ingredient_status: "전체 확인" } as CatalogProduct;
  return goalLevels(["예시"], { ...data, products: [example] })[goals.indexOf(goal)];
};

test("육각형: 주요 성분이면 있음, 뒤쪽이면 조금, 적혀 있지 않으면 없음이다", () => {
  assert.equal(levelOf(["정제수", "판테놀(5%)"], "피부 장벽"), "있음");
  assert.equal(levelOf(["정제수", "글리세린", "판테놀(0.1%)"], "피부 장벽"), "조금");
  assert.equal(levelOf(["정제수", "글리세린"], "피부 장벽"), "없음");
  // 적은 양으로도 쓰는 성분은 어디에 적혀 있든 있음이다
  assert.equal(levelOf(["정제수", "글리세린", "아데노신(0.04%)"], "주름"), "있음");
  // 그 목적에는 근거를 찾지 못한 성분은 세지 않는다
  assert.equal(levelOf(["정제수", "트라넥사믹애씨드(2%)"], "피지·모공"), "없음");
});

test("예시 1: 살 것이 없어도 제품을 추천하고, 보류와 아낄 돈은 그대로다", () => {
  const r = check(sample);
  assert.equal(resultTitle(r), "이 제품을 추천해요");
  assert.deepEqual(r.graph.goals, goals);
  assert.deepEqual(r.graph.picks.map(({ id, kind }) => [id, kind]), r.extras.map(({ id }) => [id, "하나 더"]));
  assert.deepEqual(r.graph.picks[0].gained, ["진정·붉은기", "주름"]);
  assert.deepEqual(r.graph.picks[0].added, ["병풀추출물", "아데노신"]);
  assert.equal(r.savings?.amount, 59000);
  assert.deepEqual(r.cards.map(({ verdict }) => verdict), ["보류", "보류"]);
});

test("새로 추천한 제품이 있으면 그것만 맨 위에 보여 준다", () => {
  const r = check(RECOMMEND_SAMPLE);
  assert.deepEqual(r.graph.picks.map(({ id }) => id), r.cards.map(({ id }) => id));
  assert.ok(check(ENOUGH_SAMPLE).graph.picks.length > 0);
});

test("쓰던 것이 없으면 내 화장품을 그리지 않는다", () => {
  const { graph } = check({ ...sample, ownedIds: [], wantedIds: [] });
  assert.equal(graph.mine, null);
  for (const { levels, gained } of graph.picks) assert.deepEqual(gained, goals.filter((_, i) => levels[i] === "있음"));
});

test("어떤 제품을 써도 육각형이 결과와 어긋나지 않는다", () => {
  let empty = 0;
  products.forEach(({ id }, i) => {
    const r = check({ ...sample, ownedIds: [id], wantedIds: [], goals: [goals[i % goals.length]] });
    const shown = [...r.cards, ...r.extras, ...r.switches].map((p) => p.id);
    if (r.graph.picks.length === 0) {
      empty += 1;
      assert.equal(resultTitle(r), r.headline);
    }
    for (const pick of r.graph.picks) {
      assert.ok(shown.includes(pick.id));
      assert.ok(pick.id !== id);
      assert.equal(pick.levels.length, 6);
      const mine = r.graph.mine ?? [];
      assert.deepEqual(pick.gained, goals.filter((_, k) => isMore(pick.levels[k], mine[k])));
    }
  });
  assert.ok(empty < products.length / 4, `보여 줄 제품이 없는 경우 ${empty}`);
});
