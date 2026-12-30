// 화면이 보낸 선택을 판정하고, 화면에 보여 줄 값으로 바꾼다. 서버에서만 쓴다.
import type { CheckRequest, CheckResult, ExtraProduct, GraphPick, NeedlessProduct, ProductDetail, ProductSummary, ResultCard, SwitchProduct } from "../check-types.ts";
import { explain } from "../explain.ts";
import { findCombinations } from "../judge/combinations.ts";
import { goalLevels, isMore } from "../judge/coverage.ts";
import { FRAGRANCE_ROLE, readIngredients } from "../judge/ingredients.ts";
import { ENOUGH_OTHER_KIND, findOwnedForGoals, isComparable, judge, listOwnedIngredients, type JudgedProduct, type Verdict } from "../judge/overlap.ts";
import { findExtras, findNeedless, findSwitches, recommend } from "../judge/recommend.ts";
import { loadCombinations } from "./combinations.ts";
import { getMarketInfo } from "./glowpick.ts";
import { loadJudgeData, type CatalogProduct } from "./judge-data.ts";
import { getProductAbout } from "./product-about.ts";
import { getDetailOrder, getPickKinds, getProductKind } from "./product-kinds.ts";
import { getShopUrl } from "./shop-links.ts";

const VERDICT_ORDER: Verdict[] = ["추천", "더 확인", "비교 못 함", "보류"];

const readProduct = (p: CatalogProduct) => {
  const { index, lowContentPercent } = loadJudgeData();
  return readIngredients(p.ingredients, index, lowContentPercent);
};

/** 제품 데이터는 바뀌지 않으므로 한 번 만든 것을 다시 쓴다 */
const summaries = new WeakMap<CatalogProduct, ProductSummary>();
function summarize(p: CatalogProduct): ProductSummary {
  const saved = summaries.get(p);
  if (saved) return saved;
  const summary = {
    id: p.id,
    brand: p.brand,
    name: p.name,
    category: p.category,
    ...getProductKind(p.id, p.category),
    price: p.regular_price,
    priceCheckedAt: p.price_checked_at,
    status: p.ingredient_status,
    hasFragrance: readProduct(p).some((i) => i.role === FRAGRANCE_ROLE),
    mainIngredients: listOwnedIngredients([p.id], loadJudgeData()).map(({ name }) => name),
    market: getMarketInfo(p.id),
    shopUrl: getShopUrl(p.id, p.product_url),
    about: getProductAbout(p.id),
  };
  summaries.set(p, summary);
  return summary;
}

export function getPickOptions() {
  const data = loadJudgeData();
  // 비교할 수 없는 제품은 담아도 결과가 나오지 않으므로 처음부터 보여 주지 않는다
  const products = data.products.filter((p) => isComparable(p, data)).map(summarize);
  return {
    products,
    // 많이 알려진 브랜드를 먼저, 나머지는 제품 데이터에 적힌 순서로 둔다
    brands: [...new Set([...data.brandOrder, ...products.map((p) => p.brand)])],
    // 검색했을 때 "없는 제품"이라고 잘못 알리지 않으려고 이름만 보낸다
    hiddenProducts: data.products.filter((p) => !isComparable(p, data)).map(({ brand, name }) => ({ brand, name })),
    categories: data.categories,
    // 사고 싶은 종류를 고르고 제품을 찾을 때 쓰는 칸. 패드처럼 따로 둔 것이 있어 categories보다 많다
    kinds: getPickKinds(data.categories),
    detailOrder: getDetailOrder(),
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
    Array.isArray(ids) && ids.length <= products.length && ids.every((id) => typeof id === "string");
  const { products, goalRoles, goalWeights, categories: allCategories } = loadJudgeData();
  const allKinds = getPickKinds(allCategories);
  // 순위가 있으므로 같은 목적을 두 번 받지 않는다
  const isGoals = (goals: unknown): goals is string[] =>
    Array.isArray(goals) &&
    goals.length >= 1 &&
    goals.length <= goalWeights.length &&
    new Set(goals).size === goals.length &&
    goals.every((goal) => typeof goal === "string" && Object.hasOwn(goalRoles, goal));
  const { ownedIds, wantedIds, goals, avoidFragrance, budget, categories = [] } = value;
  const isCategories = (names: unknown): names is string[] =>
    Array.isArray(names) && new Set(names).size === names.length && names.every((name) => allKinds.includes(name));
  if (
    !isIds(ownedIds) ||
    !isIds(wantedIds) ||
    !isGoals(goals) ||
    !isCategories(categories) ||
    typeof avoidFragrance !== "boolean" ||
    !(budget === null || (typeof budget === "number" && Number.isFinite(budget)))
  ) {
    throw new Error("선택한 내용을 읽지 못했어요");
  }
  return { ownedIds, wantedIds, goals, avoidFragrance, budget, categories };
}

export function check(request: CheckRequest): CheckResult {
  const result = compare(request);
  return { ...result, graph: toGraph(result, request) };
}

type Compared = Omit<CheckResult, "graph">;

/** 맨 위에서 추천할 제품을 고른다. 새로 추천한 것, 없으면 하나 더 산다면, 그것도 없으면 바꿀 제품이다 */
function toGraph({ cards, extras, switches }: Compared, { ownedIds }: CheckRequest): CheckResult["graph"] {
  const data = loadJudgeData();
  const goals = Object.keys(data.goalRoles);
  const mine = ownedIds.length > 0 ? goalLevels(ownedIds, data) : null;
  const kinds = new Set(data.products.filter((p) => ownedIds.includes(p.id)).map((p) => p.category));
  const toPick = (kind: GraphPick["kind"], { id, category }: ProductSummary, added: string[]): GraphPick => {
    const levels = goalLevels([id], data);
    const gained = goals.filter((_, i) => (mine ? isMore(levels[i], mine[i]) : levels[i] === "있음"));
    return {
      id,
      kind,
      levels,
      gained,
      // 육각형에서 튀어나온 까닭이 되는 성분을 먼저 적는다. 쓰던 것에 조금 있던 성분도 여기에 들어간다
      added: [...new Set([...(gained.length > 0 ? findOwnedForGoals([id], gained, data) : []), ...added])],
      newKind: mine !== null && !kinds.has(category),
    };
  };
  const recommended = cards.filter(({ verdict }) => verdict === "추천");
  const picks =
    recommended.length > 0
      ? recommended.map((card) => toPick("추천", card, card.comparison?.added.flatMap(({ ingredients }) => ingredients) ?? []))
      : extras.length > 0
        ? extras.map((extra) => toPick("하나 더", extra, extra.added))
        : switches.map((change) => toPick("바꾸기", change, change.added));
  return { goals, mine, picks };
}

function compare(request: CheckRequest): Compared {
  const data = loadJudgeData();
  const find = (id: string) => data.products.find((p) => p.id === id) as CatalogProduct;
  const toName = (id: string) => `${find(id).brand} ${find(id).name}`;

  const lowDoseNames = data.lowDoseRoles.map((role) => data.roleLabels[role] ?? role);

  const read = (id: string) => readProduct(find(id));
  const ownedIngredients = request.ownedIds.flatMap(read);
  // 사지 않아도 된다고 한 제품에 "함께 쓴 연구가 있다"고 하면 헷갈리므로, 보류에는 알아 둘 점만 보낸다
  const combinationsOf = ({ productId, verdict }: JudgedProduct) =>
    findCombinations(ownedIngredients, read(productId), loadCombinations()).filter(
      ({ kind }) => kind === "알아 둘 점" || verdict !== "보류",
    );

  const toDetail = (id: string): ProductDetail => {
    const product = find(id);
    const items = read(id);
    const front = items.filter((i) => i.zone === "앞쪽");
    return {
      ...summarize(product),
      ingredients: {
        front: front.map((i) => i.name),
        frontEstimated: front.some((i) => i.basis === "추정"),
        low: items.filter((i) => i.zone === "1% 이하").map((i) => i.name),
        separate: items.filter((i) => i.zone === "따로 표시").map((i) => i.name),
        unknownCount: items.filter((i) => i.zone === "알 수 없음").length,
        notInDictionaryCount: items.filter((i) => i.status === "확인 필요").length,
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

  const ownedKinds = [...new Set(request.ownedIds.map((id) => find(id).category ?? ""))].filter(Boolean);
  /** 화면에 적는 이름. 따질 때는 패드를 토너로 보지만, 적을 때는 패드라고 한다 */
  const ownedKindNames = [...new Set(request.ownedIds.map((id) => summarize(find(id)).kind))];
  /** 성분만 겹치고 종류는 다른 제품. 토너가 크림을 대신하지는 못하므로 따로 알린다 */
  const otherKindFrom = ({ productId, verdict, rule }: JudgedProduct) =>
    verdict === "보류" && (rule === "역할 겹침" || rule === "이미 있는 역할") && !ownedKinds.includes(find(productId).category ?? "")
      ? ownedKindNames
      : [];

  const toCard = (item: JudgedProduct, chooseOneWith: string[] = []): ResultCard => ({
    ...toDetail(item.productId),
    verdict: item.verdict,
    rule: item.rule,
    reason: item.reason,
    notes: item.notes,
    blockedBy: item.blockedBy.map(toName),
    chooseOneWith: chooseOneWith.map(toName),
    comparison: item.comparison,
    otherKindFrom: otherKindFrom(item),
    combinations: combinationsOf(item),
  });

  const needless = findNeedless(request, data).map((item): NeedlessProduct => ({
    ...summarize(find(item.productId)),
    why: item.rule === "쓰던 것과 같은 처방" ? "같은 처방" : item.rule === "목적과 다름" ? "목적과 다름" : "겹침",
    ingredients: explain(item, request.goals, true).ingredients,
  }));
  const ownedMain = listOwnedIngredients(request.ownedIds, data).map(({ name, productIds }) => ({
    name,
    products: productIds.map(toName),
  }));

  /** 살 것이 없을 때만 부른다. 여기서 보여 준 제품은 "안 사도 되는 제품"에 넣지 않는다 */
  const withExtras = (): Pick<CheckResult, "switches" | "extras" | "needless"> => {
    const switches = findSwitches(request, data).map(
      ({ productId, insteadOf, ...change }): SwitchProduct => ({
        ...toDetail(productId), insteadOf: summarize(find(insteadOf)), ...change,
      }),
    );
    const switchIds = switches.map(({ id }) => id);
    const extras = findExtras({ ...request, wantedIds: [...request.wantedIds, ...switchIds] }, data).map(
      ({ productId, ...why }): ExtraProduct => ({ ...toDetail(productId), ...why }),
    );
    const shown = [...switches, ...extras].map(({ id }) => id);
    return { switches, extras, needless: needless.filter(({ id }) => !shown.includes(id)) };
  };

  const recommendFrom = (leftOut: CheckResult["leftOut"]): Compared => {
    const result = recommend(request, data);
    return {
      mode: "추천",
      enough: result.conclusion === "충분해요",
      headline: result.headline,
      otherKind: false,
      cards: result.items.map((item) => toCard(item, item.chooseOneWith)),
      owned: request.ownedIds.map(toDetail),
      alreadyOwned: result.alreadyOwned,
      lowDoseNames,
      gaps: result.gaps,
      sunscreenCount: 0,
      ownedIngredients: ownedMain,
      ...(result.items.length === 0 ? withExtras() : { switches: [], extras: [], needless }),
      leftOut,
      savings: null,
    };
  };
  if (request.wantedIds.length === 0) return recommendFrom([]);

  const result = judge(request, data);
  // 쓰던 것이 없으면 겹칠 것도 없다. 보류하지 않고 추천만 하고, 뺀 제품은 까닭만 알린다
  const recommendOnly = request.ownedIds.length === 0;
  const leftOut = recommendOnly
    ? result.items
        .filter((item) => item.verdict === "보류")
        .map((item) => ({ name: toName(item.productId), reason: item.reason }))
    : [];
  if (leftOut.length > 0 && leftOut.length === result.items.length) return recommendFrom(leftOut);
  const held = result.items.filter((item) => item.verdict === "보류");
  // 선크림은 성분이 겹쳐도 보류하지 않으므로, 여러 개를 담으면 하나면 된다고 따로 알린다
  const suns = result.items.filter(
    (item) => item.verdict !== "보류" && find(item.productId).category === data.uvCategory,
  );
  const notesOf = (item: JudgedProduct) =>
    suns.length > 1 && suns.includes(item) ? [...item.notes, `담은 선크림 ${suns.length}개를 모두 살 필요는 없어요. 하나만 골라도 돼요`] : item.notes;
  // 가격을 확인한 날이 다르면 가장 오래된 날을 적는다
  const checkedAt = held
    .map((item) => find(item.productId).price_checked_at)
    .filter((date): date is string => date !== null)
    .sort()[0];
  const enough = result.conclusion === "충분해요";
  // 카드에서 "크림이 없다면 사도 괜찮아요"라고 하면서 맨 위에서 충분하다고 하면 말이 어긋난다
  const otherKind = enough && result.items.some((item) => otherKindFrom(item).length > 0);
  return {
    mode: "판정",
    enough,
    headline: otherKind ? ENOUGH_OTHER_KIND : (result.headline ?? ""),
    otherKind,
    cards: result.items
      .filter((item) => !(recommendOnly && item.verdict === "보류"))
      .toSorted((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict))
      .map((item) => toCard({ ...item, notes: notesOf(item) })),
    owned: request.ownedIds.map(toDetail),
    alreadyOwned: [],
    lowDoseNames,
    gaps: [],
    sunscreenCount: suns.length,
    ownedIngredients: ownedMain,
    ...(result.conclusion === "충분해요" || result.conclusion === "조건과 다름" ? withExtras() : { switches: [], extras: [], needless }),
    leftOut,
    savings: held.length > 0 && !recommendOnly ? { ...result.savings, checkedAt: checkedAt ?? null } : null,
  };
}
