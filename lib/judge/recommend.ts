// 추천(spec.md F4). 사려는 제품이 없을 때 목록에서 고른다. 계산만 한다.
import {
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
  /** 조건에는 맞지만 비교하지 못한 제품. 왜 추천이 적은지 알릴 때 쓴다 */
  notCompared: JudgedProduct[];
};

export function recommend(request: RecommendRequest, data: RecommendData): RecommendResult {
  const { budget, ...conditions } = request;
  const current = judge({ ...conditions, wantedIds: [] }, data);
  if (current.conclusion === "충분해요" && current.headline) {
    return { conclusion: "충분해요", headline: current.headline, items: [], notCompared: [] };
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

  const overlaps = (a: string, b: string) =>
    judge({ ownedIds: [a], wantedIds: [b], goal: conditions.goal, avoidFragrance: false }, data)
      .items[0].rule === "역할 겹침";
  const items = picked.map((item) => ({
    ...item,
    chooseOneWith: picked
      .map((other) => other.productId)
      .filter((id) => id !== item.productId && overlaps(item.productId, id)),
  }));

  return {
    conclusion: items.length > 0 ? "추천 있음" : "찾지 못함",
    headline:
      items.length > 0 ? "조건에 맞는 제품을 찾았어요" : "조건에 맞는 제품을 찾지 못했어요",
    items,
    notCompared: judged.filter((item) => item.verdict === "비교 못 함"),
  };
}
