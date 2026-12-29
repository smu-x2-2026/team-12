// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { findCombinations } from "../lib/judge/combinations.ts";
import { readIngredients } from "../lib/judge/ingredients.ts";
import { check, getPickOptions } from "../lib/server/check.ts";
import { loadCombinations } from "../lib/server/combinations.ts";
import { getIngredientInfo } from "../lib/server/ingredient-info.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";

const { index, roleLabels } = loadJudgeData();
const all = loadCombinations();
const read = (...ingredients: string[]) => readIngredients(ingredients, index, 1);
const find = (owned: string[], candidate: string[]) =>
  findCombinations(read(...owned), read(...candidate), all).map((c) => `${c.kind}: ${c.owned} + ${c.added}`);

const NIACINAMIDE = "나이아신아마이드(2%)";

test("쓰던 제품의 성분과 새 제품의 성분이 만나 생기는 조합을 찾는다", () => {
  assert.deepEqual(find([NIACINAMIDE], ["트라넥사믹애씨드(2%)"]), ["함께 쓴 연구: 나이아신아마이드 + 트라넥사믹애씨드"]);
  // 어느 쪽을 먼저 썼는지에 맞춰 적는다
  assert.deepEqual(find(["트라넥사믹애씨드(2%)"], [NIACINAMIDE]), ["함께 쓴 연구: 트라넥사믹애씨드 + 나이아신아마이드"]);
  assert.deepEqual(find([NIACINAMIDE], ["아스코빅애씨드(5%)"]), ["알아 둘 점: 나이아신아마이드 + 아스코빅애씨드"]);
});

test("쓰던 제품에 이미 둘 다 있거나, 둘 다 없으면 알리지 않는다", () => {
  assert.deepEqual(find([NIACINAMIDE, "트라넥사믹애씨드(2%)"], ["트라넥사믹애씨드(2%)"]), []);
  assert.deepEqual(find(["정제수"], [NIACINAMIDE, "트라넥사믹애씨드(2%)"]), []);
  assert.deepEqual(find([], [NIACINAMIDE]), []);
});

test("연구에서 많이 쓴 성분은 조금 들었으면 세지 않고, 조금 쓴 성분은 센다", () => {
  assert.deepEqual(find([NIACINAMIDE], ["트라넥사믹애씨드(0.1%)"]), []);
  assert.deepEqual(find([NIACINAMIDE], ["소듐하이알루로네이트(0.1%)"]), ["함께 쓴 연구: 나이아신아마이드 + 히알루론산"]);
});

test("조합 자료의 이름은 모두 성분 사전에 있고, 출처가 있고, 의약품 같은 말을 쓰지 않는다", () => {
  assert.ok(all.length > 0);
  for (const { pair, summary, limit, sources } of all) {
    for (const { names, role, label } of pair) {
      assert.ok(names?.length || role, label);
      // 이름을 누르면 설명이 나와야 한다
      assert.ok(getIngredientInfo()[label], label);
      for (const item of read(...(names ?? []))) assert.notEqual(item.status, "확인 필요", item.name);
      if (role) assert.ok(roleLabels[role], role);
    }
    assert.ok(sources.length > 0 && sources.every((url) => url.startsWith("https://pubmed.ncbi.nlm.nih.gov/")));
    assert.doesNotMatch(`${summary} ${limit}`, /치료|완치|기미|여드름|아토피|염증|효능/);
  }
});

test("보류한 카드에는 함께 쓴 연구를 붙이지 않고, 앱의 제품으로 모든 종류의 안내가 나온다", () => {
  const { products, goals } = getPickOptions();
  const ids = products.map((p) => p.id);
  const kinds = new Set<string>();
  for (const goal of goals) {
    for (const id of ids) {
      for (const card of check({ ownedIds: [id], wantedIds: ids, goals: [goal], avoidFragrance: false, budget: null }).cards) {
        card.combinations.forEach((c) => kinds.add(c.kind));
        if (card.verdict === "보류") assert.ok(card.combinations.every((c) => c.kind === "알아 둘 점"), card.id);
      }
    }
  }
  assert.deepEqual([...kinds].toSorted(), ["알아 둘 점", "함께 쓴 연구"]);
});
