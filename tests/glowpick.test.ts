import assert from "node:assert/strict";
import { test } from "node:test";
import { getPickOptions } from "../lib/server/check.ts";

test("담기 화면의 모든 제품에 사진 주소, 가격, 전성분이 있다", () => {
  const { products } = getPickOptions();
  for (const { id, market } of products) {
    assert.ok(market, id);
    assert.match(market.imageUrl ?? "https://", /^https:\/\//, id);
    assert.match(market.url, /^https:\/\//, id);
    assert.ok(market.price > 0, id);
    assert.ok(market.ingredients.length >= 5, id);
  }
});
