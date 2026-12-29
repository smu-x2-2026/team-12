// 추천(spec.md F4). 사려는 제품이 없을 때 목록에서 고른다. 계산만 한다.
import {
  findOwnedForGoals,
  isComparable,
  judge,
  type JudgeData,
  type JudgedProduct,
  type Product,
  type Rule,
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
  /** 사고 싶은 제품 종류. 비어 있으면 모든 종류 */
  categories?: string[];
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
 * 추천 순서를 정할 때만 쓰고 화면에는 보여 주지 않는다.
 * - served: 새로 채워 주는 역할이 하나라도 있는 목적의 순위 점수를 더한 것
 * - filled: 그 점수에 목적의 역할 중 채워 주는 비율을 곱해 더한 것. served가 같을 때만 본다
 * 비율만 보면 역할이 하나뿐인 2순위 목적이, 역할이 둘인 1순위 목적보다 앞선다.
 */
export function scoreByGoals(newRoles: string[], goals: string[], data: RecommendData): { served: number; filled: number } {
  const parts = goals.map((goal, i) => {
    const roles = data.goalRoles[goal];
    return { weight: data.goalWeights[i] ?? 0, share: roles.filter((role) => newRoles.includes(role)).length / roles.length };
  });
  const filled = parts.reduce((sum, { weight, share }) => sum + weight * share, 0);
  return {
    served: parts.reduce((sum, { weight, share }) => sum + (share > 0 ? weight : 0), 0),
    // 1/3처럼 딱 떨어지지 않는 값 때문에 같은 점수가 다르게 보이지 않게 한다
    filled: Math.round(filled * 1e6) / 1e6,
  };
}

/** 바로 앞에 구한 것. 쓰던 것과 목적이 같으면 사려는 것만 바꿔도 다시 계산하지 않는다 */
const lastHeld = new WeakMap<RecommendData, { key: string; items: JudgedProduct[] }>();

/** 우리 목록에서 쓰던 제품과 겹치거나 목적과 다른 제품을 모두 찾는다 */
function heldInList(ownedIds: string[], goals: string[], data: RecommendData): JudgedProduct[] {
  const key = JSON.stringify([ownedIds, goals]);
  const last = lastHeld.get(data);
  if (last?.key === key) return last.items;
  const wantedIds = data.products.filter((p) => !ownedIds.includes(p.id) && isComparable(p, data)).map((p) => p.id);
  // 향료 때문에 뺀 것과 겹쳐서 뺀 것이 섞이지 않게 향료는 보지 않는다
  const items = judge({ ownedIds, wantedIds, goals, avoidFragrance: false }, data).items.filter(
    ({ rule, verdict }) => verdict === "보류" && NEEDLESS_RULES.includes(rule),
  );
  lastHeld.set(data, { key, items });
  return items;
}

const NEEDLESS_RULES: Rule[] = ["쓰던 것과 같은 처방", "역할 겹침", "이미 있는 역할", "목적과 다름"];

/**
 * 우리 목록에서 사지 않아도 되는 제품. 쓰던 제품과 겹치거나 고른 목적과 다른 것이다. 사려는 것으로 담은 제품은 카드로 따로 알리므로 뺀다.
 * 고른 예산과 종류에서 찾고, 하나도 없으면 전체에서 찾는다.
 * 처방이 같은 것, 많이 겹치는 것, 목적과 다른 것 순서이고, 같으면 정가가 높은 것부터
 */
export function findNeedless(request: RecommendRequest & { wantedIds: string[] }, data: RecommendData): JudgedProduct[] {
  const { budget, categories = [], wantedIds, ownedIds, goals } = request;
  if (ownedIds.length === 0) return [];
  const products = new Map(data.products.map((p) => [p.id, p]));
  const held = heldInList(ownedIds, goals, data).filter(({ productId }) => !wantedIds.includes(productId));
  const price = ({ productId }: JudgedProduct) => products.get(productId)?.regular_price ?? 0;
  const inChoice = held.filter(({ productId }) => {
    const { regular_price, category = "" } = products.get(productId) as Product;
    return (
      (budget === null || (regular_price !== null && regular_price <= budget)) &&
      (categories.length === 0 || categories.includes(category))
    );
  });
  const rank = ({ rule }: JudgedProduct) => (rule === "쓰던 것과 같은 처방" ? 0 : rule === "목적과 다름" ? 2 : 1);
  return (inChoice.length > 0 ? inChoice : held).sort(
    (a, b) =>
      rank(a) - rank(b) ||
      b.evidence.length - a.evidence.length ||
      price(b) - price(a) ||
      (a.productId < b.productId ? -1 : 1),
  );
}

export function recommend(request: RecommendRequest, data: RecommendData): RecommendResult {
  const { budget, categories = [], ...conditions } = request;
  const current = judge({ ...conditions, wantedIds: [] }, data);
  const alreadyOwned = findOwnedForGoals(conditions.ownedIds, conditions.goals, data);
  const findProduct = (id: string) => data.products.find((p) => p.id === id) as Product;
  // 선크림을 사고 싶은데 쓰던 것에 없으면, 다른 성분이 충분해도 선크림은 찾아 준다
  const isSunscreen = (id: string) => findProduct(id).category === data.uvCategory;
  const ownsSunscreen = conditions.ownedIds.some(isSunscreen);
  const needsSunscreen = categories.includes(data.uvCategory) && !ownsSunscreen;
  // 가격을 모르면 예산에 맞는지 알 수 없으므로 뺀다
  const inBudget = (p: Product) =>
    budget === null || (p.regular_price !== null && p.regular_price <= budget);
  const candidates = data.products.filter(
    (p) =>
      !conditions.ownedIds.includes(p.id) &&
      inBudget(p) &&
      (categories.length === 0 || categories.includes(p.category ?? "")),
  );
  const judged = judge({ ...conditions, wantedIds: candidates.map((p) => p.id) }, data).items;

  const price = (item: JudgedProduct) =>
    findProduct(item.productId).regular_price ?? Number.MAX_SAFE_INTEGER;
  if (current.conclusion === "충분해요" && current.headline && !needsSunscreen) {
    return {
      conclusion: "충분해요", headline: current.headline, items: [], alreadyOwned, gaps: [], notCompared: [],
    };
  }

  const score = (item: JudgedProduct) =>
    scoreByGoals(item.evidence.map((e) => e.role), conditions.goals, data);
  // 목적과 상관없이 보류하지 않은 선크림은, 선크림을 사고 싶다고 골랐을 때만 넣는다
  const matched = judged.filter(
    (item) => item.verdict === "추천" && (item.rule !== "자외선 차단" || needsSunscreen),
  );
  // 순위 점수가 높은 것, 추정 없이 확인된 것, 정가가 낮은 것 순서
  const ranked = matched.toSorted(
    (a, b) =>
      score(b).served - score(a).served ||
      score(b).filled - score(a).filled ||
      a.notes.length - b.notes.length ||
      price(a) - price(b) ||
      (a.productId < b.productId ? -1 : 1),
  );
  // 종류를 여러 개 골랐으면 한 종류로 몰리지 않게, 종류마다 가장 앞선 것부터 하나씩 넣는다
  const turn = (item: JudgedProduct) => {
    const category = findProduct(item.productId).category;
    return ranked.filter((other) => findProduct(other.productId).category === category).indexOf(item);
  };
  const picked = (categories.length > 1 ? ranked.toSorted((a, b) => turn(a) - turn(b)) : ranked).slice(
    0,
    // 고른 종류가 더 많으면 종류마다 하나씩은 보여 준다
    Math.max(data.recommendMax, categories.length),
  );

  // 하나를 사면 다른 하나는 살 필요가 없는 사이인지
  const makesNeedless = (a: string, b: string) =>
    ["역할 겹침", "이미 있는 역할"].includes(
      judge({ ownedIds: [a], wantedIds: [b], goals: conditions.goals, avoidFragrance: false }, data)
        .items[0].rule,
    );
  // 쓰던 것에 선크림이 없으면, 선크림과 다른 종류는 둘 중 하나만 고르면 되는 사이가 아니다
  const overlaps = (a: string, b: string) =>
    (ownsSunscreen || isSunscreen(a) === isSunscreen(b)) && (makesNeedless(a, b) || makesNeedless(b, a));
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
  const found = items.some((item) => item.rule === "자외선 차단")
    ? "사고 싶은 종류에서 찾은 제품이에요"
    : allMissing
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
