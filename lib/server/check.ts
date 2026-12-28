// 화면이 보낸 선택을 판정하고, 화면에 보여 줄 값으로 바꾼다. 서버에서만 쓴다.
import type { CheckRequest, CheckResult, ProductDetail, ProductSummary, ResultCard } from "../check-types.ts";
import { readIngredients } from "../judge/ingredients.ts";
import { judge, type JudgedProduct, type Verdict } from "../judge/overlap.ts";
import { recommend } from "../judge/recommend.ts";
import { loadJudgeData, type CatalogProduct } from "./judge-data.ts";

const VERDICT_ORDER: Verdict[] = ["추천", "더 확인", "비교 못 함", "보류"];

const summarize = (p: CatalogProduct): ProductSummary => ({
  id: p.id,
  brand: p.brand,
  name: p.name,
  price: p.regular_price,
  priceCheckedAt: p.price_checked_at,
  status: p.ingredient_status,
});

export function getPickOptions() {
  const data = loadJudgeData();
  return {
    products: data.products.map(summarize),
    goals: Object.keys(data.goalRoles),
    maxGoals: data.goalWeights.length,
    budgets: data.budgetOptions,
    practiceIds: data.practiceIds,
    sample: { ...data.sample, avoidFragrance: false, budget: null } satisfies CheckRequest,
  };
}

/** 브라우저에서 온 값은 모양을 믿지 않고 확인한다 */
export function parseRequest(input: unknown): CheckRequest {
  const value = (input ?? {}) as Record<string, unknown>;
  const isIds = (ids: unknown): ids is string[] =>
    Array.isArray(ids) && ids.length <= 50 && ids.every((id) => typeof id === "string");
  const { goalRoles, goalWeights } = loadJudgeData();
  // 순위가 있으므로 같은 목적을 두 번 받지 않는다
  const isGoals = (goals: unknown): goals is string[] =>
    Array.isArray(goals) &&
    goals.length >= 1 &&
    goals.length <= goalWeights.length &&
    new Set(goals).size === goals.length &&
    goals.every((goal) => typeof goal === "string" && Object.hasOwn(goalRoles, goal));
  const { ownedIds, wantedIds, goals, avoidFragrance, budget } = value;
  if (
    !isIds(ownedIds) ||
    !isIds(wantedIds) ||
    !isGoals(goals) ||
    typeof avoidFragrance !== "boolean" ||
    !(budget === null || (typeof budget === "number" && Number.isFinite(budget)))
  ) {
    throw new Error("선택한 내용을 읽지 못했어요");
  }
  return { ownedIds, wantedIds, goals, avoidFragrance, budget };
}

export function check(request: CheckRequest): CheckResult {
  const data = loadJudgeData();
  const find = (id: string) => data.products.find((p) => p.id === id) as CatalogProduct;
  const toName = (id: string) => `${find(id).brand} ${find(id).name}`;

  const lowDoseNames = data.lowDoseRoles.map((role) => data.roleLabels[role] ?? role);

  const toDetail = (id: string): ProductDetail => {
    const product = find(id);
    const read = readIngredients(product.ingredients, data.index, data.lowContentPercent);
    const front = read.filter((i) => i.zone === "앞쪽");
    return {
      ...summarize(product),
      ingredients: {
        front: front.map((i) => i.name),
        frontEstimated: front.some((i) => i.basis === "추정"),
        low: read.filter((i) => i.zone === "1% 이하").map((i) => i.name),
        separate: read.filter((i) => i.zone === "따로 표시").map((i) => i.name),
        unknownCount: read.filter((i) => i.zone === "알 수 없음").length,
        notInDictionaryCount: read.filter((i) => i.status === "확인 필요").length,
      },
      source:
        product.ingredient_source_url && product.ingredient_checked_at
          ? {
              url: product.ingredient_source_url,
              type: product.ingredient_source_type ?? "출처",
              checkedAt: product.ingredient_checked_at,
            }
          : null,
    };
  };

  const toCard = (item: JudgedProduct, chooseOneWith: string[] = []): ResultCard => ({
    ...toDetail(item.productId),
    verdict: item.verdict,
    rule: item.rule,
    reason: item.reason,
    notes: item.notes,
    blockedBy: item.blockedBy.map(toName),
    chooseOneWith: chooseOneWith.map(toName),
    comparison: item.comparison,
  });

  if (request.wantedIds.length === 0) {
    const result = recommend(request, data);
    return {
      mode: "추천",
      enough: result.conclusion === "충분해요",
      headline: result.headline,
      cards: result.items.map((item) => toCard(item, item.chooseOneWith)),
      owned: request.ownedIds.map(toDetail),
      alreadyOwned: result.alreadyOwned,
      lowDoseNames,
      gaps: result.gaps,
      notCompared: result.notCompared.map((item) => toCard(item)),
      savings: null,
    };
  }

  const result = judge(request, data);
  const held = result.items.filter((item) => item.verdict === "보류");
  // 가격을 확인한 날이 다르면 가장 오래된 날을 적는다
  const checkedAt = held
    .map((item) => find(item.productId).price_checked_at)
    .filter((date): date is string => date !== null)
    .sort()[0];
  return {
    mode: "판정",
    enough: result.conclusion === "충분해요",
    headline: result.headline ?? "",
    cards: result.items
      .toSorted((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict))
      .map((item) => toCard(item)),
    owned: request.ownedIds.map(toDetail),
    alreadyOwned: [],
    lowDoseNames,
    gaps: [],
    notCompared: [],
    savings: held.length > 0 ? { ...result.savings, checkedAt: checkedAt ?? null } : null,
  };
}
