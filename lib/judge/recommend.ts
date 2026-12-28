// 추천(spec.md F4). 사려는 제품이 없을 때 목록에서 고른다. 계산만 한다.
import {
  findOwnedForGoals,
  judge,
  type JudgeData,
  type JudgedProduct,
  type Product,
  type Selection,
} from "./overlap.ts";

export type RecommendData = JudgeData & {
  recommendMax: number;
  /** 1순위부터 차례로 적은 점수 */
  goalWeights: number[];
};

export type RecommendRequest = Omit<Selection, "wantedIds"> & {
  /** 제품 1개의 정가 기준. 제한이 없으면 null */
  budget: number | null;
};

export type RecommendedProduct = JudgedProduct & {
  /** 함께 추천한 제품 중 서로 역할이 겹치는 것. 이 중 하나만 고르면 된다 */
  chooseOneWith: string[];
};

/** 추천한 제품이 채워 주지 못한 목적과 그 까닭 */
export type GoalGap = {
  goal: string;
  /** 순위. 1부터 센다 */
  rank: number;
  why: "이미 있음" | "순위에서 밀림" | "찾지 못함";
  /** 이 목적과 관련된 성분 중 쓰던 제품의 앞쪽에 이미 있는 것 */
  owned: string[];
};

export type RecommendResult = {
  conclusion: "충분해요" | "추천 있음" | "찾지 못함";
  headline: string;
  items: RecommendedProduct[];
  /** 고른 목적과 관련된 성분 중 쓰던 제품의 앞쪽에 이미 있는 것 */
  alreadyOwned: string[];
  gaps: GoalGap[];
  /** 조건에는 맞지만 비교하지 못한 제품. 왜 추천이 적은지 알릴 때 쓴다 */
  notCompared: JudgedProduct[];
};

/**
 * 목적마다 (순위 점수 × 그 목적의 역할 중 새로 채워 주는 비율)을 구해 더한다.
 * 추천 순서를 정할 때만 쓰고 화면에는 보여 주지 않는다.
 */
export function scoreByGoals(newRoles: string[], goals: string[], data: RecommendData): number {
  const score = goals.reduce((sum, goal, i) => {
    const roles = data.goalRoles[goal];
    const filled = roles.filter((role) => newRoles.includes(role)).length;
    return sum + ((data.goalWeights[i] ?? 0) * filled) / roles.length;
  }, 0);
  // 1/3처럼 딱 떨어지지 않는 값 때문에 같은 점수가 다르게 보이지 않게 한다
  return Math.round(score * 1e6) / 1e6;
}

export function recommend(request: RecommendRequest, data: RecommendData): RecommendResult {
  const { budget, ...conditions } = request;
  const current = judge({ ...conditions, wantedIds: [] }, data);
  const alreadyOwned = findOwnedForGoals(conditions.ownedIds, conditions.goals, data);
  if (current.conclusion === "충분해요" && current.headline) {
    return {
      conclusion: "충분해요", headline: current.headline, items: [], alreadyOwned, gaps: [], notCompared: [],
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
  const score = (item: JudgedProduct) =>
    scoreByGoals(item.evidence.map((e) => e.role), conditions.goals, data);
  const matched = judged.filter((item) => item.verdict === "추천");
  // 순위 점수가 높은 것, 추정 없이 확인된 것, 정가가 낮은 것 순서
  const picked = matched
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        a.notes.length - b.notes.length ||
        price(a) - price(b) ||
        (a.productId < b.productId ? -1 : 1),
    )
    .slice(0, data.recommendMax);

  // 하나를 사면 다른 하나는 살 필요가 없는 사이인지
  const makesNeedless = (a: string, b: string) =>
    ["역할 겹침", "이미 있는 역할"].includes(
      judge({ ownedIds: [a], wantedIds: [b], goals: conditions.goals, avoidFragrance: false }, data)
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
      item.comparison?.added.every((a) => a.forGoals.length === 0 || a.ownedElsewhere === null),
    );
  const found = allMissing
    ? "쓰던 제품에 없는 성분을 더해 줄 제품이에요"
    : "고른 목적과 관련된 성분을 더해 줄 제품이에요";

  const serves = (goal: string) => (item: JudgedProduct) =>
    item.evidence.some((e) => data.goalRoles[goal].includes(e.role));
  const gaps = conditions.goals.flatMap((goal, i): GoalGap[] => {
    if (items.some(serves(goal))) return [];
    const owned = findOwnedForGoals(conditions.ownedIds, [goal], data);
    const why = matched.some(serves(goal))
      ? "순위에서 밀림"
      : owned.length > 0
        ? "이미 있음"
        : "찾지 못함";
    return [{ goal, rank: i + 1, why, owned }];
  });

  return {
    conclusion: items.length > 0 ? "추천 있음" : "찾지 못함",
    headline: items.length > 0 ? found : "조건에 맞는 제품을 찾지 못했어요",
    items,
    alreadyOwned,
    gaps,
    notCompared: judged.filter((item) => item.verdict === "비교 못 함"),
  };
}
