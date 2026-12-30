// 실행: node --test "tests/*.test.ts"
import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, sumSavings, type Product, type Selection } from "../lib/judge/overlap.ts";
import { loadJudgeData } from "../lib/server/judge-data.ts";

const data = loadJudgeData();
const [MEDIHEAL, TORRIDEN, ROUNDLAB, DRG, SNATURE, LAROCHE, ANUA] = [
  "MDH-MADECA-50", "TRD-BAL-50", "RLB-PINE-30",
  "DRG-HYAL-50", "SNT-SQUALANE-50", "LRP-HYALUB5-30", "ANU-TXA-30",
];
const select = (part: Partial<Selection>): Selection => ({
  ownedIds: [], wantedIds: [], goals: ["피부 장벽"], avoidFragrance: false, ...part,
});
const run = (part: Partial<Selection>) => judge(select(part), data);

/** 지어낸 예시 제품으로 판정한다 */
const example = (id: string, part: Partial<Product> = {}): Product => ({
  id, brand: "예시", name: id, formula_id: id, ingredient_status: "전체 확인",
  ingredients: ["정제수", "판테놀(2%)"], regular_price: 10000, ...part,
});
const runWith = (products: Product[], part: Partial<Selection>) =>
  judge(select(part), { ...data, products });
const verdicts = (r: ReturnType<typeof run>) =>
  Object.fromEntries(r.items.map((i) => [i.productId, `${i.verdict}/${i.rule}`]));

test("spec 예시 1: 보류 2개, 이유, 충분해요, 두 제품 정가의 합", () => {
  const r = run({ ownedIds: [MEDIHEAL, TORRIDEN], wantedIds: [MEDIHEAL, DRG] });
  assert.deepEqual(verdicts(r), {
    [MEDIHEAL]: "보류/쓰던 것과 같은 처방",
    [DRG]: "보류/역할 겹침",
  });
  const drg = r.items.find((i) => i.productId === DRG)!;
  assert.deepEqual(drg.evidence.map((e) => [e.label, e.ingredients]), [
    ["톤·피지", ["나이아신아마이드"]], ["장벽·판테놀", ["판테놀"]],
  ]);
  assert.match(drg.reason, /나이아신아마이드.*판테놀/);
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.deepEqual(r.savings, { amount: 59000, unknownPriceCount: 0 });
});

test("담는 순서를 바꾸거나 두 번 담아도 결과가 같다", () => {
  const a = run({ ownedIds: [MEDIHEAL, TORRIDEN], wantedIds: [MEDIHEAL, DRG, ROUNDLAB] });
  const b = run({ ownedIds: [TORRIDEN, MEDIHEAL], wantedIds: [ROUNDLAB, DRG, MEDIHEAL, DRG] });
  assert.deepEqual(a, b);
});

test("쓰던 제품의 위치를 모르면 겹치지 않는다고 하지 않는다", () => {
  const r = run({ ownedIds: [SNATURE], wantedIds: [TORRIDEN], goals: ["피지·모공"] });
  assert.equal(r.items[0].verdict, "비교 못 함");
  assert.equal(r.items[0].reason, "위치를 몰라 비교하지 못했어요");
  assert.deepEqual(r.items[0].blockedBy, [SNATURE]);
  assert.notEqual(r.conclusion, "충분해요");
  assert.equal(r.savings.amount, 0);
});

test("사려는 제품의 위치를 모를 때도 비교하지 못했다고 알린다", () => {
  const r = run({ ownedIds: [MEDIHEAL], wantedIds: [SNATURE] });
  assert.deepEqual(verdicts(r), { [SNATURE]: "비교 못 함/위치 모름" });
  assert.deepEqual(r.items[0].blockedBy, [SNATURE]);
});

test("추출물의 함량만 적힌 제품은 위치를 모르는 제품이다", () => {
  for (const extract of ["병풀추출물(50%)", "병풀추출물(10ppm)"]) {
    const products = [example("추출물", { ingredients: ["정제수", extract, "판테놀"] })];
    assert.deepEqual(verdicts(runWith(products, { wantedIds: ["추출물"] })), { 추출물: "비교 못 함/위치 모름" }, extract);
  }
});

test("위치를 모르는 제품이 섞여도 다른 쓰던 제품과 겹치면 보류다", () => {
  const r = run({ ownedIds: [SNATURE, MEDIHEAL], wantedIds: [DRG] });
  assert.deepEqual(verdicts(r), { [DRG]: "보류/역할 겹침" });
});

test("전성분이 미확인이면 판정하지 않고, 충분해요라고도 하지 않는다", () => {
  const UNREAD = "미확인제품";
  const products = [...data.products, example(UNREAD, { ingredient_status: "미확인", ingredients: [] })];
  const r = runWith(products, { ownedIds: [MEDIHEAL], wantedIds: [UNREAD, MEDIHEAL] });
  assert.equal(verdicts(r)[UNREAD], "비교 못 함/전성분 미확인");
  assert.equal(r.conclusion, "비교 못 함");
  const owned = runWith(products, { ownedIds: [UNREAD], wantedIds: [ROUNDLAB] });
  assert.equal(verdicts(owned)[ROUNDLAB], "비교 못 함/전성분 미확인");
  assert.deepEqual(owned.items[0].blockedBy, [UNREAD]);
});

test("겹치지 않고 목적에 맞으면 추천, 목적과 다르면 보류다", () => {
  const r = run({ ownedIds: [ANUA], wantedIds: [ROUNDLAB], goals: ["진정·붉은기"] });
  assert.deepEqual(verdicts(r), { [ROUNDLAB]: "추천/목적에 맞음" });
  assert.match(r.items[0].reason, /소나무잎추출물/);
  const other = run({ ownedIds: [ANUA], wantedIds: [ROUNDLAB], goals: ["톤·잡티"] });
  assert.deepEqual(verdicts(other), { [ROUNDLAB]: "보류/목적과 다름" });
});

test("기준보다 적게 겹치면 추천하되 겹치는 역할을 알린다", () => {
  const r = run({ ownedIds: [LAROCHE], wantedIds: [MEDIHEAL], goals: ["피지·모공"] });
  assert.equal(r.items[0].verdict, "추천");
  assert.match(r.items[0].reason, /역할 2개\(장벽·판테놀, 히알루론산\)만 겹치고/);
});

test("목적과 관련된 성분이 쓰던 제품에 이미 있으면 추천하지 않는다", () => {
  const r = run({ ownedIds: [TORRIDEN], wantedIds: [LAROCHE], goals: ["수분·보습"] });
  assert.deepEqual(verdicts(r), { [LAROCHE]: "보류/이미 있는 역할" });
  assert.match(r.items[0].reason, /이미 있어요: 히알루론산, 장벽·판테놀\(판테놀\)/);
  assert.equal(r.headline, "지금 있는 것으로 충분해요");
  assert.equal(r.savings.amount, 59000);
});

test("이미 있는 것과 새로 더해지는 것을 나눈다", () => {
  const [item] = run({ ownedIds: [ROUNDLAB], wantedIds: [TORRIDEN], goals: ["피지·모공"] }).items;
  assert.deepEqual(item.comparison, {
    owned: [{ label: "시카·식물 추출물", ingredients: ["소나무잎추출물", "병풀추출물"], inThisProduct: [] },
      { label: "히알루론산", ingredients: ["히알루론산"], inThisProduct: ["히알루론산"] }],
    added: [
      { label: "톤·피지", ingredients: ["나이아신아마이드"], forGoals: ["피지·모공"], ownedElsewhere: null },
      { label: "장벽·판테놀", ingredients: ["판테놀"], forGoals: [], ownedElsewhere: null },
    ],
  });
  const [held] = run({ ownedIds: [MEDIHEAL], wantedIds: [DRG] }).items;
  assert.deepEqual(held.comparison?.added, []);
  assert.deepEqual(held.comparison?.owned.map((o) => o.inThisProduct), [["나이아신아마이드"], ["판테놀"], ["히알루론산"]]);
});

test("쓰던 제품의 뒤쪽에 있거나 위치를 모르면 새 성분이라고만 하지 않는다", () => {
  const elsewhere = (ownedIds: string[]) =>
    run({ ownedIds, wantedIds: [ROUNDLAB] }).items[0].comparison?.added[0].ownedElsewhere;
  assert.equal(elsewhere([MEDIHEAL]), "1% 이하");
  assert.equal(elsewhere([ANUA]), "알 수 없음");
});

test("비교하지 못한 제품에는 비교표가 없다", () => {
  assert.equal(run({ ownedIds: [SNATURE], wantedIds: [TORRIDEN] }).items[0].comparison, null);
});

test("향료 제외는 가장 먼저 보고, 착색제는 향료로 세지 않는다", () => {
  const r = run({ ownedIds: [LAROCHE], wantedIds: [LAROCHE], avoidFragrance: true });
  assert.deepEqual(verdicts(r), { [LAROCHE]: "보류/향료" });
  const colored = runWith([example("가", { ingredients: ["판테놀(2%)", "황색4호"] })], {
    wantedIds: ["가"], avoidFragrance: true,
  });
  assert.equal(colored.items[0].verdict, "추천");
});

test("사려는 것끼리 처방이 같으면 정가가 낮은 것만 남긴다", () => {
  const products = [
    example("비싼것", { formula_id: "F", regular_price: 20000 }),
    example("싼것", { formula_id: "F", regular_price: 10000 }),
    example("모름", { formula_id: "F", regular_price: null }),
  ];
  const r = runWith(products, { wantedIds: ["비싼것", "싼것", "모름"] });
  assert.deepEqual(verdicts(r), {
    비싼것: "보류/사려는 것끼리 같은 처방",
    싼것: "추천/목적에 맞음",
    모름: "보류/사려는 것끼리 같은 처방",
  });
  assert.deepEqual(r.savings, { amount: 20000, unknownPriceCount: 1 });
});

test("향료로 보류된 제품은 남길 하나로 고르지 않는다", () => {
  const products = [
    example("향료있음", { formula_id: "F", regular_price: 1000, ingredients: ["판테놀(2%)", "향료"] }),
    example("향료없음", { formula_id: "F" }),
  ];
  const r = runWith(products, { wantedIds: ["향료있음", "향료없음"], avoidFragrance: true });
  assert.equal(verdicts(r)["향료없음"], "추천/목적에 맞음");
});

test("일부 확인 제품은 추천하지 않고 더 확인으로 알린다", () => {
  const r = runWith([example("일부", { ingredient_status: "일부 확인" })], { wantedIds: ["일부"] });
  assert.equal(r.items[0].verdict, "더 확인");
  assert.deepEqual(r.items[0].notes, ["일부 성분만 보고 비교했어요"]);
});

test("추정한 위치로 판단했으면 추정이라고 알린다", () => {
  const estimated = run({ ownedIds: [TORRIDEN], wantedIds: [DRG] });
  assert.deepEqual(estimated.items[0].notes, ["성분이 앞쪽인지는 적힌 순서로 추정했어요"]);
  const disclosed = run({ wantedIds: [ANUA], goals: ["톤·잡티"] });
  assert.deepEqual(disclosed.items[0].notes, []);
  // 추출물의 함량은 물까지 더한 양일 수 있어, 많이 적혀 있어도 추정이다
  const extract = run({ wantedIds: [ROUNDLAB], goals: ["진정·붉은기"] });
  assert.deepEqual(extract.items[0].notes, ["성분이 앞쪽인지는 적힌 순서로 추정했어요"]);
});

test("사려는 것이 없으면 목적의 역할을 모두 채웠을 때만 충분해요다", () => {
  const goals = ["진정·붉은기", "피부 장벽"];
  assert.equal(run({ ownedIds: [LAROCHE], goals }).conclusion, "충분해요");
  assert.equal(run({ ownedIds: [TORRIDEN], goals }).conclusion, "목록에서 찾기");
  assert.equal(run({}).conclusion, "목록에서 찾기");
});

test("쓰던 것이 없으면 모두 보류여도 지금 있는 것으로 충분하다고 하지 않는다", () => {
  const r = run({ wantedIds: [LAROCHE], avoidFragrance: true });
  assert.equal(r.conclusion, "찾지 못함");
});

test("가격을 모르는 제품은 금액에서 빼고 센다", () => {
  assert.deepEqual(sumSavings([example("가"), example("나", { regular_price: null })]), {
    amount: 10000, unknownPriceCount: 1,
  });
  assert.deepEqual(sumSavings([]), { amount: 0, unknownPriceCount: 0 });
});

test("모르는 제품이나 목적은 오류로 알린다", () => {
  assert.throws(() => run({ wantedIds: ["없는제품"] }));
  assert.throws(() => run({ goals: ["없는목적"] }));
});

test("기준값의 역할은 모두 성분 사전에 있다", () => {
  for (const role of Object.values(data.goalRoles).flat()) assert.ok(data.roleLabels[role], role);
  for (const entry of data.index.values()) assert.ok(data.roleLabels[entry.role], entry.role);
});

test("히알루론산은 뒤쪽에 있어도 있는 것으로 보지만, 그것만으로 보류 개수를 채우지 않는다", () => {
  const front = ["정제수", "판테놀(2%)"];
  const products = [
    example("쓰던것", { ingredients: [...front, "소듐하이알루로네이트(0.1%)"] }),
    example("둘다있음", { ingredients: [...front, "나이아신아마이드(2%)", "하이알루로닉애씨드(0.01%)"] }),
    example("히알만", { ingredients: ["정제수", "글리세린(5%)", "하이알루로닉애씨드(0.1%)"] }),
  ];
  const r = runWith(products, { ownedIds: ["쓰던것"], wantedIds: ["둘다있음", "히알만"], goals: ["수분·보습"] });
  assert.deepEqual(verdicts(r), { 둘다있음: "보류/이미 있는 역할", 히알만: "보류/이미 있는 역할" });
  const fresh = runWith(products, { wantedIds: ["히알만"], goals: ["수분·보습"] });
  assert.deepEqual(verdicts(fresh), { 히알만: "추천/목적에 맞음" });
});

test("핵심 성분과 보지 않는 성분은 모두 성분 사전에 있는 이름이다", () => {
  const names = new Set([...data.index.values()].map((entry) => entry.name));
  for (const list of [data.enoughIngredients, data.ignoredIngredients]) {
    for (const [goal, ingredients] of Object.entries(list)) {
      assert.ok(data.goalRoles[goal], goal);
      for (const name of ingredients) assert.ok(names.has(name), name);
    }
  }
});

const SUNSCREEN = { category: "선크림" };
const held = [
  { rule: "역할 겹침", ingredients: ["정제수", "판테놀(2%)", "나이아신아마이드(2%)"], goals: ["피부 장벽"], conclusion: "충분해요" },
  { rule: "이미 있는 역할", ingredients: ["정제수", "판테놀(2%)"], goals: ["피부 장벽"], conclusion: "충분해요" },
  // 겹쳐서가 아니라 목적과 달라서 보류한 것이므로 충분하다고 하지 않는다(2026-12-29)
  { rule: "목적과 다름", ingredients: ["정제수", "판테놀(2%)"], goals: ["톤·잡티"], conclusion: "조건과 다름" },
];

test("쓰던 것에 선크림이 없으면, 성분만 보고 선크림을 보류하지 않는다", () => {
  for (const { rule, ingredients, goals, conclusion } of held) {
    const serum = example("세럼", { ingredients });
    const part = { ownedIds: ["세럼"], wantedIds: ["사려는 것"], goals };
    // 선크림이 아니면 지금처럼 보류한다
    const cream = runWith([serum, example("사려는 것", { ingredients, category: "크림" })], part);
    assert.deepEqual(verdicts(cream), { "사려는 것": `보류/${rule}` });
    assert.equal(cream.conclusion, conclusion);

    const sun = runWith([serum, example("사려는 것", { ingredients, ...SUNSCREEN })], part);
    assert.deepEqual(verdicts(sun), { "사려는 것": "추천/자외선 차단" }, rule);
    assert.notEqual(sun.conclusion, "충분해요");
    assert.equal(sun.savings.amount, 0);
    assert.ok(sun.items[0].comparison);
  }
});

test("쓰던 것에 선크림이 있으면 선크림끼리 비교해 보류한다", () => {
  for (const { rule, ingredients, goals, conclusion } of held) {
    const r = runWith(
      [example("쓰던 선크림", { ingredients, ...SUNSCREEN }), example("사려는 것", { ingredients, ...SUNSCREEN })],
      { ownedIds: ["쓰던 선크림"], wantedIds: ["사려는 것"], goals },
    );
    assert.deepEqual(verdicts(r), { "사려는 것": `보류/${rule}` });
    assert.equal(r.conclusion, conclusion);
  }
});

test("향료 때문에 선크림을 보류해도 지금 있는 것으로 충분하다고 하지 않는다", () => {
  const r = runWith(
    [example("세럼"), example("사려는 것", { ingredients: ["정제수", "판테놀(2%)", "향료"], ...SUNSCREEN })],
    { ownedIds: ["세럼"], wantedIds: ["사려는 것"], avoidFragrance: true },
  );
  assert.deepEqual(verdicts(r), { "사려는 것": "보류/향료" });
  assert.notEqual(r.conclusion, "충분해요");
});

test("앱의 모든 제품에서, 선크림 없이 쓰다가 선크림을 사려 할 때 충분하다고 하지 않는다", () => {
  const isSun = (p: { category: string }) => p.category === "선크림";
  const suns = data.products.filter(isSun);
  assert.ok(suns.length > 0);
  for (const goal of Object.keys(data.goalRoles)) {
    for (const o of data.products.filter((p) => !isSun(p))) {
      for (const s of suns) {
        const r = run({ ownedIds: [o.id], wantedIds: [s.id], goals: [goal] });
        assert.notEqual(r.conclusion, "충분해요", `${goal} ${o.id} ${s.id}`);
      }
    }
  }
});
