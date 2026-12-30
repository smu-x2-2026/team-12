import assert from "node:assert/strict";
import test from "node:test";
import { getPickOptions } from "../lib/server/check.ts";

const { products } = getPickOptions();

test("고를 수 있는 제품은 모두 새 창으로 열 주소가 있다", () => {
  for (const { id, shopUrl, market } of products) assert.match(shopUrl ?? market?.url ?? "", /^https:\/\//, id);
});

test("리뷰만 보는 사이트는 파는 곳으로 보지 않는다", () => {
  for (const { id, shopUrl } of products) assert.doesNotMatch(shopUrl ?? "", /glowpick|unpa\.me/, id);
  assert.deepEqual(products.filter((p) => p.shopUrl === null).map((p) => p.id).toSorted(), ["BHB-01", "BHB-03", "BHB-05"]);
});
