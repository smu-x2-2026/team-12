import assert from "node:assert/strict";
import test from "node:test";
import { countInConditions } from "../lib/conditions.ts";

const products = [
  { price: 15000, category: "토너" },
  { price: 30000, category: "토너" },
  { price: 30000, category: "크림" },
  { price: null, category: "크림" },
];

test("조건이 없으면 모든 제품을 센다", () => {
  assert.equal(countInConditions(products, { budget: null, categories: [] }), 4);
});

test("예산과 같은 가격은 넣고, 가격을 모르는 제품은 뺀다", () => {
  assert.equal(countInConditions(products, { budget: 30000 }), 3);
  assert.equal(countInConditions(products, { budget: 29000 }), 1);
});

test("예산과 종류를 함께 지킨다", () => {
  assert.equal(countInConditions(products, { budget: 30000, categories: ["크림"] }), 1);
  assert.equal(countInConditions(products, { budget: 15000, categories: ["크림"] }), 0);
});
