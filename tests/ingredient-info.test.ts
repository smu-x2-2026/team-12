// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { check, getPickOptions } from "../lib/server/check.ts";
import { getIngredientInfo } from "../lib/server/ingredient-info.ts";

const info = getIngredientInfo();

test("결과 화면에 나오는 주요 성분에는 모두 설명이 있다", () => {
  const { products, goals } = getPickOptions();
  const ids = products.map((p) => p.id);
  const names = new Set<string>();
  for (const goal of goals) {
    for (const owned of [[], ...ids.map((id) => [id]), ids]) {
      for (const wanted of [[], ids]) {
        const r = check({ ownedIds: owned, wantedIds: wanted, goals: [goal], avoidFragrance: false, budget: null });
        for (const card of [...r.cards, ...r.notCompared]) {
          for (const o of card.comparison?.owned ?? []) [...o.ingredients, ...o.inThisProduct].forEach((n) => names.add(n));
          for (const a of card.comparison?.added ?? []) a.ingredients.forEach((n) => names.add(n));
        }
        [...r.alreadyOwned, ...r.gaps.flatMap((gap) => gap.owned)].forEach((n) => names.add(n));
      }
    }
  }
  assert.ok(names.has("소나무잎추출물"));
  assert.deepEqual([...names].filter((name) => !info[name]), []);
});

test("설명마다 쓰임과 연구 주소가 있고, 의약품 같은 말을 쓰지 않는다", () => {
  for (const [name, { goodFor, summary, evidence, sources }] of Object.entries(info)) {
    assert.ok(goodFor.length > 0 && summary && evidence, name);
    assert.ok(sources.length > 0 && sources.every((url) => url.startsWith("https://")), name);
    assert.doesNotMatch(`${summary} ${evidence}`, /치료|완치|기미|여드름|아토피|염증|효능/, name);
  }
});
