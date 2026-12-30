import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { explain } from "../lib/explain.ts";
import { countInConditions } from "../lib/conditions.ts";
import { brandsIn, detailsIn, groupByKind, inKind } from "../lib/kinds.ts";
import { check, getPickOptions, parseRequest } from "../lib/server/check.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";

const data = JSON.parse(readFileSync("data/product-kinds.json", "utf8")) as {
  details: Record<string, string[]>;
  products: Record<string, string>;
};
const { products, brands, kinds, detailOrder } = getPickOptions();

test("세부 종류는 그 제품의 종류에 있는 것만 적고, 고를 수 있는 제품에는 모두 있다", () => {
  const all = loadJudgeData().products;
  for (const [id, detail] of Object.entries(data.products)) {
    const product = all.find((p) => p.id === id);
    assert.ok(product, id);
    assert.ok(data.details[product.category].includes(detail), id);
  }
  for (const { id, detail } of products) assert.ok(detail, id);
});

test("패드는 토너와 다른 칸이고, 이름에 패드가 있는 제품만 들어간다", () => {
  assert.deepEqual(kinds, ["토너", "패드", "에센스·세럼·앰플", "로션", "크림", "선크림", "미스트"]);
  for (const { id, name, kind } of products) assert.equal(kind === "패드", name.includes("패드"), id);
  assert.ok(products.some((p) => p.kind === "패드"));
});

test("칸을 모두 더하면 고를 수 있는 제품 수와 같다", () => {
  assert.equal(kinds.reduce((sum, kind) => sum + products.filter((p) => p.kind === kind).length, 0), products.length);
});

test("세부 종류의 개수를 더하면 그 칸의 제품 수와 같고, 나눌 것이 하나뿐이면 비운다", () => {
  for (const kind of kinds) {
    const details = detailsIn(products, kind, detailOrder);
    const total = details.reduce((sum, { count }) => sum + count, 0);
    assert.ok(details.length === 0 || total === products.filter((p) => p.kind === kind).length, kind);
  }
  assert.ok(detailsIn(products, "에센스·세럼·앰플", detailOrder).length > 1);
  assert.deepEqual(detailsIn(products, "패드", detailOrder), []);
  assert.deepEqual(detailsIn(products, null, detailOrder), []);
});

test("고른 종류에 제품이 없는 브랜드는 빼고, 남은 브랜드를 고르면 제품이 1개 이상 나온다", () => {
  assert.equal(brandsIn(products, brands, null, null).length, 20);
  const sun = brandsIn(products, brands, "선크림", null).map(({ name }) => name);
  assert.ok(!sun.includes("구달"));
  for (const kind of [null, ...kinds]) {
    for (const detail of [null, ...detailsIn(products, kind, detailOrder).map(({ name }) => name)]) {
      const found = brandsIn(products, brands, kind, detail);
      assert.ok(found.every(({ count }) => count > 0));
      assert.equal(found.reduce((sum, { count }) => sum + count, 0), products.filter((p) => inKind(p, kind, detail)).length);
    }
  }
});

test("추천 제품을 종류별로 묶으면 빠지거나 겹치는 것이 없고, 빈 묶음이 없고, 순위가 유지된다", () => {
  const goals = getPickOptions().goals;
  const kindOf = new Map(products.map((p) => [p.id, p.kind]));
  for (const owned of [[], ["TRD-BAL-50"], ["MED-01"]]) {
    for (const goal of goals) {
      const r = check({ ownedIds: owned, wantedIds: [], goals: [goal], avoidFragrance: false, budget: null, categories: getPickOptions().categories });
      const picks = r.graph.picks.map(({ id }) => ({ id, kind: kindOf.get(id)! }));
      const groups = groupByKind(picks);
      const grouped = groups.flatMap(({ items }) => items);
      assert.equal(new Set(picks.map(({ id }) => id)).size, picks.length);
      assert.deepEqual(grouped.map(({ id }) => id).toSorted(), picks.map(({ id }) => id).toSorted());
      assert.equal(grouped[0]?.id, picks[0]?.id);
      for (const { kind, items } of groups) {
        assert.ok(items.length > 0);
        assert.deepEqual(items, picks.filter((p) => p.kind === kind));
      }
    }
  }
  assert.deepEqual(groupByKind([]), []);
});

test("사고 싶은 종류로 패드를 고르면 패드만, 토너를 고르면 패드를 뺀 토너만 추천한다", () => {
  const { goals } = getPickOptions();
  const kindOf = new Map(products.map((p) => [p.id, p.kind]));
  const found = new Set<string>();
  for (const owned of [[], ["TRD-BAL-50"], ["LRP-05"]]) {
    for (const goal of goals) {
      for (const kind of ["패드", "토너"]) {
        const r = check(parseRequest({ ownedIds: owned, wantedIds: [], goals: [goal], avoidFragrance: false, budget: null, categories: [kind] }));
        for (const { id } of r.graph.picks) {
          assert.equal(kindOf.get(id), kind, `${owned} ${goal} ${kind}`);
          found.add(kind);
        }
      }
    }
  }
  assert.deepEqual([...found].toSorted(), ["토너", "패드"]);
  assert.equal(countInConditions(products, { budget: null, categories: ["패드"] }), 3);
  assert.equal(countInConditions(products, { budget: null, categories: ["토너"] }), 9);
});

test("종류가 다르다는 설명에 패드를 토너라고 적지 않는다", () => {
  const kindOf = new Map(products.map((p) => [p.id, p.kind]));
  const noteOf = (owned: string, wanted: string, goal: string) => {
    const r = check({ ownedIds: [owned], wantedIds: [wanted], goals: [goal], avoidFragrance: false, budget: null, categories: [] });
    return explain(r.cards.find(({ id }) => id === wanted)!, [goal], true).kindNote;
  };
  const pads = products.filter((p) => p.kind === "패드");
  let seen = 0;
  for (const goal of getPickOptions().goals) {
    for (const pad of pads) {
      for (const other of products.filter((p) => p.category !== "토너")) {
        const [toPad, fromPad] = [noteOf(other.id, pad.id, goal), noteOf(pad.id, other.id, goal)];
        if (toPad) assert.ok(toPad.includes(`(${kindOf.get(other.id)} → 패드). 패드가 없다면`), toPad);
        if (fromPad) assert.ok(fromPad.includes(`(패드 → ${kindOf.get(other.id)})`), fromPad);
        seen += Number(Boolean(toPad)) + Number(Boolean(fromPad));
      }
    }
  }
  assert.ok(seen > 0);
});

test("찾는 칸을 나눠도 계산에 쓰는 종류는 그대로라 패드는 토너로 비교한다", () => {
  for (const p of products.filter(({ kind }) => kind === "패드")) assert.equal(p.category, "토너", p.id);
  const { cards, savings } = check(getPickOptions().sample);
  assert.equal(cards.filter(({ verdict }) => verdict === "보류").length, 2);
  assert.equal(savings?.amount, 59000);
});
