// 추천(spec.md F4). 사려는 제품이 없을 때 목록에서 고른다. 계산만 한다.
import {
  findOwnedForGoal,
  judge,
  type JudgeData,
  type JudgedProduct,
  type Product,
  type Selection,
} from "./overlap.ts";

export type RecommendData = JudgeData & { recommendMax: number };

export type RecommendRequest = Omit<Selection, "wantedIds"> & {
  /** 제품 1개의 정가 기준. 제한이 없으면 null */
  budget: number | null;
};

export type RecommendedProduct = JudgedProduct & {
  /** 함께 추천한 제품 중 서로 역할이 겹치는 것. 이 중 하나만 고르면 된다 */
  chooseOneWith: string[];
};

export type RecommendResult = {
  conclusion: "충분해요" | "추천 있음" | "찾지 못함";
  headline: string;
  items: RecommendedProduct[];
  /** 고른 목적과 관련된 성분 중 쓰던 제품의 앞쪽에 이미 있는 것 */
  alreadyOwned: string[];
  /** 조건에는 맞지만 비교하지 못한 제품. 왜 추천이 적은지 알릴 때 쓴다 */
  notCompared: JudgedProduct[];
};

export function recommend(request: RecommendRequest, data: RecommendData): RecommendResult {
  const { budget, ...conditions } = request;
  const current = judge({ ...conditions, wantedIds: [] }, data);
  const alreadyOwned = findOwnedForGoal(conditions.ownedIds, conditions.goal, data);
  if (current.conclusion === "충분해요" && current.headline) {
    return {
      conclusion: "충분해요", headline: current.headline, items: [], alreadyOwned, notCompared: [],
    };
  }

  const findProduct = (id: string) => data.products.find((p) => p.id === id) as Product;
  // 가격을 모르면 예산에 맞는지 알 수 없으므로 뺀다
  const inBudget = (p: Product) =>
    budget === null || (p.regular_price !== null && p.regular_price <= budget);
  const candidates = data.products.filter(
    (p) => !conditions.ownedIds.includes(p.id) && inBudget(p),
  );
  const judged = judge({ ...conditions, wantedIds: candidates.map((p) => p.id) }, data).items;

  const price = (item: JudgedProduct) =>
    findProduct(item.productId).regular_price ?? Number.MAX_SAFE_INTEGER;
  // 목적에 맞는 역할이 많은 것, 추정 없이 확인된 것, 정가가 낮은 것 순서
  const picked = judged
    .filter((item) => item.verdict === "추천")
    .sort(
      (a, b) =>
        b.evidence.length - a.evidence.length ||
        a.notes.length - b.notes.length ||
        price(a) - price(b) ||
        (a.productId < b.productId ? -1 : 1),
    )
    .slice(0, data.recommendMax);

  // 하나를 사면 다른 하나는 살 필요가 없는 사이인지
  const makesNeedless = (a: string, b: string) =>
    ["역할 겹침", "이미 있는 역할"].includes(
      judge({ ownedIds: [a], wantedIds: [b], goal: conditions.goal, avoidFragrance: false }, data)
        .items[0].rule,
    );
  const overlaps = (a: string, b: string) => makesNeedless(a, b) || makesNeedless(b, a);
  const items = picked.map((item) => ({
    ...item,
    chooseOneWith: picked
      .map((other) => other.productId)
      .filter((id) => id !== item.productId && overlaps(item.productId, id)),
  }));

  // 쓰던 제품의 뒤쪽에라도 있으면 "없는 성분"이라고 하지 않는다
  const allMissing =
    conditions.ownedIds.length > 0 &&
    items.every((item) =>
      item.comparison?.added.every((a) => !a.forGoal || a.ownedElsewhere === null),
    );
  const found = allMissing
    ? "쓰던 제품에 없는 성분을 더해 줄 제품이에요"
    : "고른 목적과 관련된 성분을 더해 줄 제품이에요";

  return {
    conclusion: items.length > 0 ? "추천 있음" : "찾지 못함",
    headline: items.length > 0 ? found : "조건에 맞는 제품을 찾지 못했어요",
    items,
    alreadyOwned,
    notCompared: judged.filter((item) => item.verdict === "비교 못 함"),
  };
}
