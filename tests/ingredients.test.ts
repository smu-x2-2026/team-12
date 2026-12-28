// 실행: node --test "tests/*.test.ts"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  buildIngredientIndex,
  readAmount,
  readIngredients,
  splitIngredients,
} from "../lib/judge/ingredients.ts";

const load = (file: string) =>
  JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8"));

const index = buildIngredientIndex(load("ingredients.json").ingredients);
const { low_content_percent: LOW } = load("rules.json");
const { products } = load("products.json");

const read = (list: string[]) => readIngredients(list, index, LOW);
const zones = (list: string[]) => read(list).map((item) => item.zone);
const readProduct = (id: string) => {
  const items = read(products.find((p: { id: string }) => p.id === id).ingredients);
  return (name: string) => {
    const item = items.find((i) => i.name === name);
    assert.ok(item, `${id}에 ${name}이 없어요`);
    return item;
  };
};

test("이름과 함량 속 쉼표에서는 나누지 않는다", () => {
  assert.deepEqual(splitIngredients("정제수, 1,2-헥산다이올, 판테놀(11,000ppm), 카보머"), [
    "정제수", "1,2-헥산다이올", "판테놀(11,000ppm)", "카보머",
  ]);
});

test("띄어쓰기 없이 붙어 있어도 숫자로 끝난 성분과 숫자로 시작한 성분을 나눈다", () => {
  assert.deepEqual(splitIngredients("글리세레스-26,1,2-헥산다이올,다이펩타이드-2,3-O-에틸아스코빅애씨드"), [
    "글리세레스-26", "1,2-헥산다이올", "다이펩타이드-2", "3-O-에틸아스코빅애씨드",
  ]);
});

test("모든 제품의 전성분은 한 줄로 이어도 같은 목록으로 나뉜다", () => {
  for (const p of products) {
    assert.deepEqual(splitIngredients(p.ingredients.join(", ")), p.ingredients, p.id);
    assert.deepEqual(splitIngredients(p.ingredients.join(",")), p.ingredients, p.id);
  }
});

test("%, ppm, ppb를 %로 바꾼다", () => {
  assert.deepEqual(readAmount("나이아신아마이드(10%)"), { name: "나이아신아마이드", percent: 10 });
  assert.deepEqual(readAmount("마데카소사이드(1,080 ppm)"), { name: "마데카소사이드", percent: 0.108 });
  assert.deepEqual(readAmount("아시아티코사이드(3,610ppb)"), { name: "아시아티코사이드", percent: 0.000361 });
  assert.deepEqual(readAmount("판테놀 11,000ppm"), { name: "판테놀", percent: 1.1 });
  assert.deepEqual(readAmount("1,2-헥산다이올"), { name: "1,2-헥산다이올", percent: null });
});

test("다른 표기와 띄어쓰기를 같은 성분으로 읽는다", () => {
  const names = read(["1,2-헥산디올", "1,2 - 헥산다이올", "비타민 B5", "d-판테놀"]).map((i) => i.name);
  assert.deepEqual(names, ["1,2-헥산다이올", "1,2-헥산다이올", "판테놀", "판테놀"]);
});

test("사전에 없는 성분은 확인 필요로 남긴다", () => {
  const [item] = read(["예시없는성분"]);
  assert.equal(item.status, "확인 필요");
  assert.equal(item.role, null);
  assert.equal(item.mainRole, false);
});

test("단서가 없으면 모두 알 수 없음이다", () => {
  assert.deepEqual(zones(["정제수", "글리세린", "판테놀"]), ["알 수 없음", "알 수 없음", "알 수 없음"]);
  assert.deepEqual(read([]), []);
});

test("1%를 넘는 단서와 1% 이하 단서 사이는 알 수 없음이다", () => {
  assert.deepEqual(zones(["정제수", "판테놀(2%)", "베타인", "알란토인(0.1%)", "잔탄검"]), [
    "앞쪽", "앞쪽", "알 수 없음", "1% 이하", "1% 이하",
  ]);
});

test("딱 1%는 1% 이하다", () => {
  assert.deepEqual(zones(["판테놀(1%)"]), ["1% 이하"]);
});

test("사용 한도가 1% 이하인 성분부터 1% 이하로 추정한다", () => {
  const items = read(["정제수", "페녹시에탄올", "판테놀"]);
  assert.deepEqual(items.map((i) => [i.zone, i.basis]), [
    ["앞쪽", "추정"], ["1% 이하", "추정"], ["1% 이하", "추정"],
  ]);
});

test("향료와 착색제는 따로 두고 경계 단서로 쓰지 않는다", () => {
  assert.deepEqual(zones(["향료(0.1%)", "정제수", "CI 19140", "황색4호", "착향제"]), [
    "따로 표시", "알 수 없음", "따로 표시", "따로 표시", "따로 표시",
  ]);
});

test("사전에 같은 표기가 두 번 있으면 알린다", () => {
  const base = { role: "humectant", main_role: false, limit_percent: null };
  assert.throws(() =>
    buildIngredientIndex([
      { ...base, name: "가", aliases: ["다"] },
      { ...base, name: "나", aliases: ["다"] },
    ]),
  );
});

test("실제 제품: 메디힐, 토리든, 닥터지", () => {
  const mediheal = readProduct("MDH-MADECA-50");
  assert.equal(mediheal("판테놀").zone, "앞쪽");
  assert.equal(mediheal("판테놀").basis, "추정");
  assert.equal(mediheal("마데카소사이드").zone, "1% 이하");

  const torriden = readProduct("TRD-BAL-50");
  assert.equal(torriden("나이아신아마이드").basis, "순서");
  assert.equal(torriden("판테놀").basis, "공개 함량");
  assert.equal(torriden("병풀추출물").zone, "알 수 없음");
  assert.equal(torriden("아시아티코사이드").zone, "1% 이하");

  const drg = readProduct("DRG-HYAL-50");
  assert.equal(drg("나이아신아마이드").zone, "앞쪽");
  assert.equal(drg("소듐하이알루로네이트").zone, "1% 이하");
});

test("실제 제품: 에스네이처와 에스트라는 단서가 없어 모두 알 수 없음이다", () => {
  for (const id of ["SNT-SQUALANE-50", "AES-HYDRO-200"]) {
    const list = products.find((p: { id: string }) => p.id === id).ingredients;
    assert.ok(zones(list).every((zone) => zone === "알 수 없음"), id);
  }
});
