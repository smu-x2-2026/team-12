import assert from "node:assert/strict";
import { test } from "node:test";
import { ENOUGH_SAMPLE, RECOMMEND_SAMPLE } from "../app/about/examples.ts";
import { check, getPickOptions } from "../lib/server/check.ts";

test("소개 페이지의 세 예시는 보류, 추천, 충분해요를 하나씩 보여 준다", () => {
  const held = check(getPickOptions().sample);
  assert.deepEqual(held.cards.map((card) => card.verdict), ["보류", "보류"]);
  assert.equal(held.savings?.amount, 59000);

  const picked = check(RECOMMEND_SAMPLE);
  assert.deepEqual(picked.cards.map((card) => card.verdict), ["추천", "추천", "추천"]);

  const enough = check(ENOUGH_SAMPLE);
  assert.equal(enough.enough, true);
  assert.equal(enough.headline, "지금 있는 것으로 충분해요");
});
