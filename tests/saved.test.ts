// 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatBudget, ingredientNotice, splitVolume, trimRoleLabel } from "../lib/format.ts";
import { EMPTY_REQUEST, readSaved } from "../lib/saved.ts";

const options = { productIds: ["가", "나"], goals: ["수분", "진정", "톤", "피지"], maxGoals: 3, budgets: [20000, 30000], categories: ["토너", "크림"] };
const read = (value: unknown) => readSaved(JSON.stringify(value), options);

test("저장한 것을 그대로 다시 읽는다. 목적의 순위도 지킨다", () => {
  const saved = { ownedIds: ["나"], wantedIds: ["가"], goals: ["톤", "수분"], avoidFragrance: true, categories: ["크림"], budget: 30000 };
  assert.deepEqual(read(saved), saved);
});

test("저장한 것이 없거나 망가졌으면 빈 장바구니로 시작한다", () => {
  for (const raw of [null, "", "{", "null", "3", "[]"]) assert.deepEqual(readSaved(raw, options), EMPTY_REQUEST);
});

test("목록에서 사라진 제품, 겹친 값, 모르는 목적과 예산은 버린다", () => {
  assert.deepEqual(
    read({ ownedIds: ["없는것", "가", "가", 3], wantedIds: "가", goals: ["수분", "모름", "진정", "톤", "피지"], avoidFragrance: "예", categories: ["토너", "없는 종류", "토너"], budget: 1 }),
    { ownedIds: ["가"], wantedIds: [], goals: ["수분", "진정", "톤"], avoidFragrance: false, categories: ["토너"], budget: null },
  );
});

test("제품 이름에서 끝에 적힌 용량만 뗀다", () => {
  assert.deepEqual(splitVolume("히알루 B5 세럼 30ml"), { name: "히알루 B5 세럼", volume: "30ml" });
  assert.deepEqual(splitVolume("마데카소사이드 흔적 패드 100매"), { name: "마데카소사이드 흔적 패드", volume: "100매" });
  assert.deepEqual(splitVolume("이름만 있음"), { name: "이름만 있음", volume: null });
});

test("성분 이름과 같은 말은 역할 이름에서 뺀다", () => {
  assert.equal(trimRoleLabel("히알루론산", ["히알루론산"]), "");
  assert.equal(trimRoleLabel("장벽·판테놀", ["판테놀"]), "장벽");
  assert.equal(trimRoleLabel("톤·피지", ["나이아신아마이드"]), "톤·피지");
});

test("전성분을 다 아는 제품에는 안내를 붙이지 않는다", () => {
  assert.equal(ingredientNotice("전체 확인"), null);
  assert.equal(ingredientNotice("일부 확인"), "전성분을 일부만 알아요");
  assert.equal(ingredientNotice("미확인"), "전성분을 몰라요");
});

test("예산은 천 원 자리까지 한글로 읽기 쉽게 쓴다", () => {
  assert.deepEqual([20000, 25000, null].map(formatBudget), ["2만 원 이하", "2만 5천 원 이하", "제한 없음"]);
});
