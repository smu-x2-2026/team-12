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
  /** 충분할 때 "그래도 하나 더 산다면"으로 보여 줄 제품 수 */
  extraMax: number;
  /** 충분할 때 "갈아타고 싶다면"으로 보여 줄 제품 수 */
  switchMax: number;
  /** 1순위부터 차례로 적은 점수 */
  goalWeights: number[];
};

export type RecommendRequest = Omit<Selection, "wantedIds"> & {
  /** 제품 1개의 정가 기준. 제한이 없으면 null */
  budget: number | null;
  /** 사고 싶은 제품 종류. 비어 있으면 모든 종류 */
  categories?: string[];
};

/** 사고 싶은 종류로 고른 칸에 드는 제품인지. 아무것도 안 골랐으면 모두 든다 */
const kindOfProduct = (p: Product) => p.kind ?? p.category ?? "";
const isChosen = (p: Product, chosen: string[]) => chosen.length === 0 || chosen.includes(kindOfProduct(p));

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
    const product = products.get(productId) as Product;
    return (
      (budget === null || (product.regular_price !== null && product.regular_price <= budget)) &&
      isChosen(product, categories)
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

/** 쓰던 제품 하나를 이 제품으로 바꿀 때 달라지는 것 */
export type SwitchPick = {
  productId: string;
  /** 바꿀 쓰던 제품 */
  insteadOf: string;
  /** 쓰던 그 제품과 같거나 비슷한 주요 성분 */
  kept: string[];
  /** 쓰던 그 제품의 어디에도 같은 역할이 없던 성분 */
  added: string[];
  /** 쓰던 그 제품에는 있지만 이 제품의 주요 성분에는 없는 것 */
  lost: string[];
  /** 사려는 것으로 담은 제품인지 */
  wanted: boolean;
};

/**
 * 충분해도 갈아타려는 사람에게 보여 줄 제품. 쓰던 제품마다 같은 종류에서 찾는다.
 * 바꾼 뒤에도 고른 목적과 관련된 역할이 하나도 빠지지 않는 것만 고른다. 빠지는 다른 성분은 숨기지 않고 알린다.
 * 사려는 것으로 담은 제품, 목적에 맞는 성분을 새로 더하는 것, 더해지는 것이 빠지는 것보다 많은 것, 정가가 낮은 것 순서
 */
export function findSwitches(request: RecommendRequest & { wantedIds: string[] }, data: RecommendData): SwitchPick[] {
  const { budget, categories = [], ownedIds, wantedIds, goals, avoidFragrance } = request;
  const isEnough = (ids: string[]) =>
    judge({ ownedIds: ids, wantedIds: [], goals, avoidFragrance }, data).conclusion === "충분해요";
  const enoughNow = isEnough(ownedIds);
  const used = new Set<string>();
  // 하나만 쓰고 있으면 비교해 볼 수 있게 두 개, 여러 개면 제품마다 하나씩
  const each = ownedIds.length === 1 ? 2 : 1;

  const picks = data.products
    .filter((p) => ownedIds.includes(p.id))
    .flatMap((current) => {
      const rest = ownedIds.filter((id) => id !== current.id);
      const candidates = data.products.filter((p) => {
        if (ownedIds.includes(p.id) || p.category !== current.category) return false;
        if (p.ingredient_status !== "전체 확인" || !isComparable(p, data)) return false;
        // 직접 담은 제품에는 예산과 종류를 다시 따지지 않는다
        if (wantedIds.includes(p.id)) return true;
        return (
          (budget === null || (p.regular_price !== null && p.regular_price <= budget)) &&
          isChosen(p, categories)
        );
      });
      const keepsGoals = (id: string) => {
        const after = [...rest, id];
        const [back] = judge({ ownedIds: after, wantedIds: [current.id], goals, avoidFragrance: false }, data).items;
        return !back.comparison?.added.some((a) => a.forGoals.length > 0) && (!enoughNow || isEnough(after));
      };
      return judge(
        { ownedIds: [current.id], wantedIds: candidates.map((p) => p.id), goals, avoidFragrance },
        data,
      )
        .items.flatMap(({ productId, comparison }) => {
          // 향료, 같은 처방은 비교한 내용이 없다. 쓰던 다른 제품과 처방이 같은 것으로도 바꾸지 않는다
          if (!comparison || rest.some((id) => formulaOf(id, data) === formulaOf(productId, data))) return [];
          const fresh = comparison.added.filter((a) => a.ownedElsewhere === null);
          return {
            productId,
            insteadOf: current.id,
            kept: comparison.owned.flatMap((o) => o.inThisProduct),
            added: fresh.flatMap((a) => a.ingredients),
            lost: comparison.owned.filter((o) => o.inThisProduct.length === 0).flatMap((o) => o.ingredients),
            wanted: wantedIds.includes(productId),
            forGoals: fresh.filter((a) => a.forGoals.length > 0).length,
            price: data.products.find((p) => p.id === productId)?.regular_price ?? Number.MAX_SAFE_INTEGER,
          };
        })
        .filter(({ productId }) => findOwnedForGoals([productId], goals, data).length > 0)
        // 빠지기만 하고 더해지는 것이 없으면 바꿀 까닭이 없다. 직접 담은 제품은 비교해 볼 수 있게 남긴다
        .filter(({ wanted, added, lost }) => wanted || added.length > 0 || lost.length === 0)
        .sort(
          (a, b) =>
            Number(b.wanted) - Number(a.wanted) ||
            b.forGoals - a.forGoals ||
            b.added.length - b.lost.length - (a.added.length - a.lost.length) ||
            a.lost.length - b.lost.length ||
            a.price - b.price ||
            (a.productId < b.productId ? -1 : 1),
        )
        .filter(({ productId }) => !used.has(productId) && keepsGoals(productId))
        .slice(0, each)
        .map(({ productId, insteadOf, kept, added, lost, wanted }) => {
          used.add(productId);
          return { productId, insteadOf, kept, added, lost, wanted };
        });
    });
  return picks.toSorted((a, b) => Number(b.wanted) - Number(a.wanted)).slice(0, data.switchMax);
}

const formulaOf = (id: string, data: RecommendData) => data.products.find((p) => p.id === id)?.formula_id;

/** 꼭 필요하지는 않지만, 하나 더 산다면 그나마 맞는 제품 */
export type ExtraPick = {
  productId: string;
  /** 쓰던 제품의 어디에도 같은 역할이 없는 성분 */
  added: string[];
  /** 고른 목적과 관련된 성분 중 쓰던 제품에 이미 있거나 비슷한 것이 있는 것 */
  related: string[];
  /** 쓰던 것에 없는 종류인지 */
  newKind: boolean;
};

/**
 * 살 것이 없을 때 "그래도 하나 더 산다면"으로 보여 줄 제품. 예산, 종류, 향료 조건은 그대로 지킨다.
 * 목적과 관련된 성분이 있으면서, 쓰던 것에 없는 성분이나 없는 종류인 것만 고른다. 그런 것이 없으면 비워 둔다.
 * 목적에 맞는 성분을 새로 더하는 것, 다른 성분이라도 새로 더하는 것, 종류만 다른 것 순서이고,
 * 같으면 없는 종류, 덜 겹치는 것, 정가가 낮은 것 순서
 */
export function findExtras(request: RecommendRequest & { wantedIds: string[] }, data: RecommendData): ExtraPick[] {
  const { budget, categories = [], ownedIds, wantedIds, goals, avoidFragrance } = request;
  if (ownedIds.length === 0) return [];
  const products = new Map(data.products.map((p) => [p.id, p]));
  const kindOf = (id: string) => products.get(id)?.category ?? "";
  const ownedKinds = ownedIds.map(kindOf);
  const candidates = data.products.filter(
    (p) =>
      !ownedIds.includes(p.id) &&
      !wantedIds.includes(p.id) &&
      p.ingredient_status === "전체 확인" &&
      isComparable(p, data) &&
      (budget === null || (p.regular_price !== null && p.regular_price <= budget)) &&
      isChosen(p, categories),
  );
  const judged = judge({ ownedIds, goals, avoidFragrance, wantedIds: candidates.map((p) => p.id) }, data).items;
  const ranked = judged
    .flatMap(({ productId, comparison }) => {
      // 향료, 같은 처방, 비교 못 함은 비교한 내용이 없다
      if (!comparison) return [];
      const fresh = comparison.added.filter((a) => a.ownedElsewhere === null);
      const added = fresh.flatMap((a) => a.ingredients);
      const forGoals = findOwnedForGoals([productId], goals, data);
      const newKind = !ownedKinds.includes(kindOf(productId));
      if (forGoals.length === 0 || (added.length === 0 && !newKind)) return [];
      return {
        productId,
        added,
        related: forGoals.filter((name) => !added.includes(name)),
        newKind,
        tier: fresh.some((a) => a.forGoals.length > 0) ? 0 : added.length > 0 ? 1 : 2,
        shared: comparison.owned.filter((o) => o.inThisProduct.length > 0).length,
        price: products.get(productId)?.regular_price ?? Number.MAX_SAFE_INTEGER,
      };
    })
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        Number(b.newKind) - Number(a.newKind) ||
        a.shared - b.shared ||
        a.price - b.price ||
        (a.productId < b.productId ? -1 : 1),
    );
  // 비슷한 것만 나란히 나오지 않게, 다른 종류를 먼저 넣는다
  const firstOfKind = ranked.filter((a, i) => ranked.findIndex((b) => kindOf(b.productId) === kindOf(a.productId)) === i);
  return [...firstOfKind, ...ranked.filter((a) => !firstOfKind.includes(a))]
    .slice(0, data.extraMax)
    .map(({ productId, added, related, newKind }) => ({ productId, added, related, newKind }));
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
      isChosen(p, categories),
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
    const kind = kindOfProduct(findProduct(item.productId));
    return ranked.filter((other) => kindOfProduct(findProduct(other.productId)) === kind).indexOf(item);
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
