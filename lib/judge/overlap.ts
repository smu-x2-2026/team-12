// 겹침 판정과 아낄 수 있는 금액(spec.md F3, F5). 계산만 한다. 파일을 읽지 않고 화면도 모른다.
import {
  FRAGRANCE_ROLE,
  readIngredients,
  type IngredientIndex,
  type ReadIngredient,
} from "./ingredients.ts";

export type Product = {
  id: string;
  brand: string;
  name: string;
  /** 제품 종류 */
  category?: string;
  /** 고르는 칸. 패드는 종류(category)가 토너지만 칸은 따로다. 사고 싶은 종류로 거를 때만 쓰고, 없으면 category와 같다 */
  kind?: string;
  formula_id: string;
  ingredient_status: "전체 확인" | "일부 확인" | "미확인";
  ingredients: string[];
  regular_price: number | null;
};

export type JudgeData = {
  products: Product[];
  index: IngredientIndex;
  roleLabels: Record<string, string>;
  lowContentPercent: number;
  overlapMinRoles: number;
  goalRoles: Record<string, string[]>;
  /** 적은 양으로도 쓰는 역할. 전성분 어디에 있든 "있음"으로 본다 */
  lowDoseRoles: string[];
  /** 목적마다 이 중 하나가 앞쪽에 있으면 충분한 성분. 없는 목적은 goalRoles를 모두 채워야 한다 */
  enoughIngredients: Record<string, string[]>;
  /** 역할은 맞지만 그 목적에는 근거가 없어 보지 않는 성분 */
  ignoredIngredients: Record<string, string[]>;
  /** 자외선 차단을 위해 쓰는 제품 종류. 차단은 비교하지 않으므로 성분만 보고 보류하지 않는다 */
  uvCategory: string;
};

export type Selection = {
  ownedIds: string[];
  wantedIds: string[];
  /** 고른 관리 목적. 앞에 있을수록 순위가 높다 */
  goals: string[];
  avoidFragrance: boolean;
};

export type Verdict = "추천" | "보류" | "비교 못 함" | "더 확인";

export type Rule =
  | "향료"
  | "쓰던 것과 같은 처방"
  | "사려는 것끼리 같은 처방"
  | "전성분 미확인"
  | "역할 겹침"
  | "위치 모름"
  | "자외선 차단"
  | "목적에 맞음"
  | "이미 있는 역할"
  | "목적과 다름";

/** 쓰던 제품에 이미 있어서 보류하는 규칙 */
const OVERLAP_RULES: Rule[] = ["쓰던 것과 같은 처방", "역할 겹침", "이미 있는 역할"];

/** 판단에 쓴 역할과 성분 */
export type Evidence = { role: string; label: string; ingredients: string[] };

/** 쓰던 제품에 이미 있는 것과 이 제품으로 새로 더해지는 것. 앞쪽 주요 성분과 소량 성분을 본다 */
export type Comparison = {
  owned: { label: string; ingredients: string[]; inThisProduct: string[] }[];
  added: {
    label: string;
    ingredients: string[];
    /** 고른 목적 중 이 역할과 관련된 것. 순위 순서 */
    forGoals: string[];
    /** 쓰던 제품의 앞쪽에는 없지만 다른 곳에 같은 역할의 성분이 있을 때 */
    ownedElsewhere: "1% 이하" | "알 수 없음" | null;
  }[];
};

export type JudgedProduct = {
  productId: string;
  verdict: Verdict;
  rule: Rule;
  reason: string;
  evidence: Evidence[];
  /** 비교하지 못했거나 비교할 필요가 없으면 null */
  comparison: Comparison | null;
  /** 비교를 막은 제품. "비교 못 함"일 때만 있다 */
  blockedBy: string[];
  /** 추정이나 일부 확인처럼 함께 보여 줄 말 */
  notes: string[];
};

export type Savings = { amount: number; unknownPriceCount: number };

export type JudgeResult = {
  conclusion: "충분해요" | "추천 있음" | "비교 못 함" | "더 확인" | "찾지 못함" | "조건과 다름" | "목록에서 찾기";
  /** "목록에서 찾기"는 추천(F4)이 정하므로 비워 둔다 */
  headline: string | null;
  items: JudgedProduct[];
  savings: Savings;
};

export const ENOUGH = "지금 있는 것으로 충분해요";
/** 성분은 이미 있지만, 담은 제품이 쓰던 것에 없는 종류일 때 */
export const ENOUGH_OTHER_KIND = "성분은 이미 있어요. 종류가 필요할 때만 사세요";
export const POSITION_UNKNOWN = "위치를 몰라 비교하지 못했어요";
export const NEW_SUNSCREEN = "쓰던 것에 자외선을 막는 선크림이 없어서, 성분이 겹치거나 고른 목적과 달라도 보류하지 않았어요";
const NOTE_PARTIAL = "일부 성분만 보고 비교했어요";
export const NOTE_ESTIMATED = "성분이 앞쪽인지는 적힌 순서로 추정했어요";

type Analyzed = {
  product: Product;
  items: ReadIngredient[];
  /** 앞쪽에 있는 주요 역할과 그 성분 */
  frontRoles: Map<string, ReadIngredient[]>;
  /** 앞쪽 주요 역할에, 어디에 있든 세는 소량 성분을 더한 것 */
  roles: Map<string, ReadIngredient[]>;
  /** 성분은 있지만 어느 것이 앞쪽인지 알 단서가 하나도 없다 */
  positionUnknown: boolean;
};

const fullName = ({ brand, name }: Product) => `${brand} ${name}`;
const isUnread = ({ product }: Analyzed) =>
  product.ingredient_status === "미확인" || product.ingredients.length === 0;

/** 전성분은 바뀌지 않으므로 한 번 읽은 것을 다시 쓴다. 제품이 많으면 같은 제품을 수백 번 읽게 된다 */
const readOnce = new WeakMap<IngredientIndex, WeakMap<string[], { low: number; items: ReadIngredient[] }>>();
function read({ ingredients }: Product, { index, lowContentPercent: low }: JudgeData): ReadIngredient[] {
  const byList = readOnce.get(index) ?? new WeakMap();
  readOnce.set(index, byList);
  const saved = byList.get(ingredients);
  if (saved?.low === low) return saved.items;
  const items = readIngredients(ingredients, index, low);
  byList.set(ingredients, { low, items });
  return items;
}

function analyze(product: Product, goals: string[], data: JudgeData): Analyzed {
  const items = read(product, data);
  const frontRoles = new Map<string, ReadIngredient[]>();
  const roles: Analyzed["roles"] = new Map();
  const ignored = goals.flatMap((goal) => data.ignoredIngredients[goal] ?? []);
  const add = (map: Analyzed["roles"], role: string, item: ReadIngredient) =>
    map.set(role, [...(map.get(role) ?? []), item]);
  for (const item of items) {
    if (!item.mainRole || item.role === null || ignored.includes(item.name)) continue;
    if (item.zone === "앞쪽") add(frontRoles, item.role, item);
    if (item.zone === "앞쪽" || data.lowDoseRoles.includes(item.role)) add(roles, item.role, item);
  }
  return {
    product,
    items,
    frontRoles,
    roles,
    positionUnknown:
      items.length > 0 &&
      // 물까지 더한 함량은 그 성분이 적다는 것만 알려 주고, 다른 성분의 위치는 알려 주지 않는다
      items.every((i) => i.zone === "알 수 없음" || i.zone === "따로 표시" || (i.waterBased && i.basis === "공개 함량")),
  };
}

/** 전성분을 알고 위치 단서도 있어, 다른 제품과 비교할 수 있는 제품인지 */
export function isComparable(product: Product, data: JudgeData): boolean {
  const analyzed = analyze(product, [], data);
  return !isUnread(analyzed) && !analyzed.positionUnknown;
}

/** 보여 줄 성분 이름. 소량 성분은 종류가 많아 역할 이름 하나로 줄인다 */
function namesOf(role: string, items: ReadIngredient[], data: JudgeData): string[] {
  if (items.length === 0) return [];
  if (data.lowDoseRoles.includes(role)) return [data.roleLabels[role] ?? role];
  return [...new Set(items.map((i) => i.name))];
}

/** 보류한 제품의 정가를 더한다. 가격을 모르는 제품은 빼고 센다 */
export function sumSavings(held: Product[]): Savings {
  return {
    amount: held.reduce((sum, p) => sum + (p.regular_price ?? 0), 0),
    unknownPriceCount: held.filter((p) => p.regular_price === null).length,
  };
}

/** 고른 목적들의 역할을 모은다. 여러 목적에 걸친 역할은 한 번만 넣는다 */
function rolesOf(goals: string[], data: JudgeData): string[] {
  if (goals.length === 0) throw new Error("관리 목적을 고르지 않았어요");
  const roles = goals.flatMap((goal) => {
    if (!Object.hasOwn(data.goalRoles, goal)) throw new Error(`모르는 관리 목적이에요: ${goal}`);
    return data.goalRoles[goal];
  });
  return [...new Set(roles)];
}

/** 고른 목적과 관련된 성분 중 쓰던 제품에 있는 것(앞쪽 성분과 소량 성분) */
export function findOwnedForGoals(ownedIds: string[], goals: string[], data: JudgeData): string[] {
  const names = data.products
    .filter((p) => ownedIds.includes(p.id))
    .flatMap((p) => {
      const { roles } = analyze(p, goals, data);
      return rolesOf(goals, data).flatMap((role) => namesOf(role, roles.get(role) ?? [], data));
    });
  return [...new Set(names)];
}

/** 이 제품들에 있는 역할을, 비교할 때 보는 주요 성분으로 있는 것과 그 밖의 자리에 있는 것으로 나눈다 */
export function findMainAndMinor(productIds: string[], goal: string, data: JudgeData): { main: Set<string>; minor: Set<string> } {
  const main = new Set<string>();
  const minor = new Set<string>();
  const ignored = data.ignoredIngredients[goal] ?? [];
  for (const product of data.products.filter((p) => productIds.includes(p.id))) {
    const { items, roles } = analyze(product, [goal], data);
    for (const role of roles.keys()) main.add(role);
    for (const { role, name, mainRole } of items) if (role !== null && mainRole && !ignored.includes(name)) minor.add(role);
  }
  return { main, minor };
}

/** 쓰던 제품에 이미 있는 주요 성분과 그 성분이 든 제품. 고른 목적과 상관없이 모두 모은다 */
export function listOwnedIngredients(ownedIds: string[], data: JudgeData): { name: string; productIds: string[] }[] {
  const found = new Map<string, string[]>();
  for (const product of data.products.filter((p) => ownedIds.includes(p.id))) {
    for (const [role, items] of analyze(product, [], data).roles) {
      for (const name of namesOf(role, items, data)) found.set(name, [...(found.get(name) ?? []), product.id]);
    }
  }
  return [...found].map(([name, productIds]) => ({ name, productIds }));
}

/** 처방이 같은 것 중 남길 하나. 정가가 낮은 것, 같으면 id 순서 */
function pickCheapest(products: Product[]): Product {
  const price = (p: Product) => p.regular_price ?? Number.MAX_SAFE_INTEGER;
  return products.reduce((best, p) =>
    price(p) < price(best) || (price(p) === price(best) && p.id < best.id) ? p : best,
  );
}

export function judge(selection: Selection, data: JudgeData): JudgeResult {
  const goalRoles = rolesOf(selection.goals, data);

  // 데이터에 적힌 순서로 골라, 담은 순서가 결과에 영향을 주지 않게 한다
  const pick = (ids: string[]) => {
    const missing = ids.find((id) => !data.products.some((p) => p.id === id));
    if (missing !== undefined) throw new Error(`목록에 없는 제품이에요: ${missing}`);
    return data.products.filter((p) => ids.includes(p.id)).map((p) => analyze(p, selection.goals, data));
  };
  const owned = pick(selection.ownedIds);
  const wanted = pick(selection.wantedIds);
  const ownedRoles = new Set(owned.flatMap((o) => [...o.roles.keys()]));
  const ownedFrontRoles = new Set(owned.flatMap((o) => [...o.frontRoles.keys()]));

  // 쓰던 것에 선크림이 없으면, 성분이 겹쳐도 선크림이 필요 없다고 말할 수 없다
  const ownsSunscreen = owned.some((o) => o.product.category === data.uvCategory);
  const isNewSunscreen = ({ product }: Analyzed) => product.category === data.uvCategory && !ownsSunscreen;

  const isEnough = (goal: string) => {
    const names = data.enoughIngredients[goal];
    return names
      ? owned.some((o) => o.items.some((i) => i.zone === "앞쪽" && names.includes(i.name)))
      : data.goalRoles[goal].every((role) => ownedRoles.has(role));
  };

  const findFragrances = (c: Analyzed) =>
    c.items.filter((i) => i.role === FRAGRANCE_ROLE).map((i) => i.name);
  const findSameOwned = (c: Analyzed) =>
    owned.find((o) => o.product.formula_id === c.product.formula_id);

  // 1, 2번에서 보류되지 않은 것끼리만 처방을 비교한다
  const remaining = wanted
    .filter((c) => !(selection.avoidFragrance && findFragrances(c).length > 0))
    .filter((c) => !findSameOwned(c))
    .map((c) => c.product);

  const compare = ({ roles }: Analyzed): Comparison => ({
    owned: [...ownedRoles].map((role) => ({
      label: data.roleLabels[role] ?? role,
      ingredients: namesOf(role, owned.flatMap((o) => o.roles.get(role) ?? []), data),
      inThisProduct: namesOf(role, roles.get(role) ?? [], data),
    })),
    added: [...roles.keys()]
      .filter((role) => !ownedRoles.has(role))
      .map((role) => {
        const zones = owned.flatMap((o) =>
          o.items.filter((i) => i.mainRole && i.role === role).map((i) => i.zone),
        );
        return {
          label: data.roleLabels[role] ?? role,
          ingredients: namesOf(role, roles.get(role) ?? [], data),
          forGoals: selection.goals.filter((goal) => data.goalRoles[goal].includes(role)),
          ownedElsewhere: zones.includes("알 수 없음")
            ? "알 수 없음"
            : zones.includes("1% 이하")
              ? "1% 이하"
              : null,
        };
      }),
  });

  const judgeOne = (candidate: Analyzed): JudgedProduct => {
    const { product, frontRoles, roles } = candidate;
    const result = (
      verdict: Verdict,
      rule: Rule,
      reason: string,
      extra: Partial<JudgedProduct> = {},
    ): JudgedProduct => ({
      productId: product.id, verdict, rule, reason,
      evidence: [], comparison: null, blockedBy: [], notes: [], ...extra,
    });

    // 1. 향료 제외
    const fragrances = findFragrances(candidate);
    if (selection.avoidFragrance && fragrances.length > 0) {
      return result("보류", "향료", `빼기로 한 향료 성분이 있어요: ${fragrances.join(", ")}`);
    }

    // 2. 쓰던 제품과 같은 처방
    const sameOwned = findSameOwned(candidate);
    if (sameOwned) {
      return result("보류", "쓰던 것과 같은 처방", `쓰던 ‘${fullName(sameOwned.product)}’ 제품과 처방이 같아요`);
    }

    // 3. 사려는 것끼리 같은 처방
    const keeper = pickCheapest(remaining.filter((p) => p.formula_id === product.formula_id));
    if (keeper.id !== product.id) {
      return result("보류", "사려는 것끼리 같은 처방", `사려는 ‘${fullName(keeper)}’ 제품과 처방이 같아 하나면 돼요`);
    }

    // 4. 전성분 미확인
    if (isUnread(candidate)) {
      return result("비교 못 함", "전성분 미확인", "전성분을 확인하지 못해 비교할 수 없어요", {
        blockedBy: [product.id],
      });
    }

    const hasPartial = [candidate, ...owned].some((a) => a.product.ingredient_status === "일부 확인");
    const support = (matchedRoles: string[], sources: Analyzed[]) => {
      const evidence = matchedRoles.map((role) => ({
        role,
        label: data.roleLabels[role] ?? role,
        ingredients: namesOf(role, roles.get(role) ?? [], data),
      }));
      const estimated = matchedRoles.some((role) =>
        sources.some((s) => s.frontRoles.get(role)?.some((i) => i.basis === "추정")),
      );
      const notes = [
        ...(estimated ? [NOTE_ESTIMATED] : []),
        ...(hasPartial ? [NOTE_PARTIAL] : []),
      ];
      const text = evidence
        .map((e) => (e.ingredients.join() === e.label ? e.label : `${e.label}(${e.ingredients.join(", ")})`))
        .join(", ");
      return { evidence, notes, text };
    };

    /** 성분만 보고 하는 보류. 새로 사려는 선크림은 자외선을 막는 일이 겹치지 않으므로 보류하지 않는다 */
    const holdByIngredients = (rule: Rule, reason: string, extra: Partial<JudgedProduct>) =>
      isNewSunscreen(candidate)
        ? result(product.ingredient_status === "전체 확인" ? "추천" : "더 확인", "자외선 차단", NEW_SUNSCREEN, {
            comparison: extra.comparison, notes: hasPartial ? [NOTE_PARTIAL] : [],
          })
        : result("보류", rule, reason, extra);

    // 5. 앞쪽 주요 역할이 겹침. 소량 성분은 흔해서 겹친 개수에 넣지 않고 이유에만 적는다
    const shared = [...roles.keys()].filter((role) => ownedRoles.has(role));
    const sharedFront = [...frontRoles.keys()].filter((role) => ownedFrontRoles.has(role));
    if (sharedFront.length >= data.overlapMinRoles) {
      const { evidence, notes, text } = support(sharedFront, [candidate, ...owned]);
      const alsoShared = shared.filter((role) => !sharedFront.includes(role));
      const also =
        alsoShared.length > 0
          ? `. 둘 다 든 소량 성분: ${alsoShared.map((role) => data.roleLabels[role] ?? role).join(", ")}`
          : "";
      return holdByIngredients("역할 겹침", `쓰던 제품과 역할 ${sharedFront.length}개가 겹쳐요: ${text}${also}`, {
        evidence, notes, comparison: compare(candidate),
      });
    }

    // 6. 겹치지 않는다고 말할 근거가 없음
    const unread = owned.filter(isUnread);
    if (unread.length > 0) {
      return result("비교 못 함", "전성분 미확인", "쓰던 제품의 전성분을 확인하지 못해 비교할 수 없어요", {
        blockedBy: unread.map((o) => o.product.id),
      });
    }
    // 쓰던 것이 없으면 겹칠 것도 없으니, 사려는 제품의 위치만 본다
    const unplaced = [candidate, ...owned].filter((a) => a.positionUnknown);
    if (unplaced.length > 0) {
      return result("비교 못 함", "위치 모름", POSITION_UNKNOWN, {
        blockedBy: unplaced.map((a) => a.product.id),
      });
    }

    // 7. 고른 목적과 관련된 역할이 새로 더해짐
    const comparison = compare(candidate);
    const matched = goalRoles.filter((role) => roles.has(role));
    const added = matched.filter((role) => !ownedRoles.has(role));
    if (added.length > 0) {
      const { evidence, notes, text } = support(added, [candidate]);
      if (product.ingredient_status !== "전체 확인") {
        return result("더 확인", "목적에 맞음", "많이 겹치지 않지만 전성분을 더 확인해야 해요", {
          evidence, notes, comparison,
        });
      }
      // 기준보다 적게 겹친 것을 "겹치지 않는다"고 쓰지 않는다
      const sharedLabels = shared.map((role) => data.roleLabels[role] ?? role).join(", ");
      const prefix =
        owned.length === 0
          ? ""
          : shared.length === 0
            ? "쓰던 제품과 겹치지 않고, "
            : `쓰던 제품과 역할 ${shared.length}개(${sharedLabels})만 겹치고, `;
      return result("추천", "목적에 맞음", `${prefix}고른 목적과 관련된 성분이 있어요: ${text}`, {
        evidence, notes, comparison,
      });
    }

    // 8. 목적과 관련된 역할이 있지만 모두 쓰던 제품에 있음
    if (matched.length > 0) {
      const { evidence, notes, text } = support(matched, [candidate, ...owned]);
      return holdByIngredients("이미 있는 역할", `고른 목적과 관련된 성분이 쓰던 제품에 이미 있어요: ${text}`, {
        evidence, notes, comparison,
      });
    }

    // 9. 많이 겹치지 않지만 목적과 다름
    return holdByIngredients("목적과 다름", "고른 목적과 달라요", {
      comparison,
      notes: hasPartial ? [NOTE_PARTIAL] : [],
    });
  };

  const items = wanted.map(judgeOne);
  const has = (verdict: Verdict) => items.some((i) => i.verdict === verdict);
  const conclude = (): Pick<JudgeResult, "conclusion" | "headline"> => {
    if (items.length === 0) {
      return selection.goals.every(isEnough)
        ? { conclusion: "충분해요", headline: ENOUGH }
        : { conclusion: "목록에서 찾기", headline: null };
    }
    if (has("추천")) return { conclusion: "추천 있음", headline: "필요한 것만 남겼어요" };
    if (has("비교 못 함")) return { conclusion: "비교 못 함", headline: "비교하지 못한 제품이 있어요" };
    if (has("더 확인")) return { conclusion: "더 확인", headline: "더 확인해야 할 제품이 있어요" };
    // 쓰던 것이 없는데 "지금 있는 것"이라고 말할 수는 없다
    // 향료 때문에 보류한 선크림도 "지금 있는 것"으로 대신할 수 있는 것은 아니다
    if (owned.length === 0 || wanted.some(isNewSunscreen)) {
      return { conclusion: "찾지 못함", headline: "조건에 맞는 제품을 찾지 못했어요" };
    }
    // 겹치는 것이 하나도 없으면, 고른 조건과 달라서 보류한 것이지 지금 있는 것으로 충분한 것은 아니다
    if (items.some(({ rule }) => OVERLAP_RULES.includes(rule)) || selection.goals.every(isEnough)) {
      return { conclusion: "충분해요", headline: ENOUGH };
    }
    return {
      conclusion: "조건과 다름",
      headline: items.some(({ rule }) => rule === "향료") ? "담은 제품은 고른 조건에 맞지 않아요" : "담은 제품은 고른 목적과 달라요",
    };
  };

  const heldIds = new Set(items.filter((i) => i.verdict === "보류").map((i) => i.productId));
  return {
    ...conclude(),
    items,
    savings: sumSavings(wanted.map((w) => w.product).filter((p) => heldIds.has(p.id))),
  };
}
