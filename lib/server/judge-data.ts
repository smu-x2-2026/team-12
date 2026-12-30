// data/를 읽는 곳. 서버에서만 쓴다. "use client" 파일에서 부르지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildIngredientIndex } from "../judge/ingredients.ts";
import type { Product } from "../judge/overlap.ts";
import type { RecommendData } from "../judge/recommend.ts";
import { getProductKind } from "./product-kinds.ts";

export type CatalogProduct = Product & {
  category: string;
  price_checked_at: string | null;
  product_url: string;
  ingredient_source_url: string | null;
  ingredient_source_type: string | null;
  ingredient_checked_at: string | null;
};

export type ServerData = Omit<RecommendData, "products"> & {
  products: CatalogProduct[];
  /** 담기 화면에서 고르는 제품 종류 */
  categories: string[];
  /** 담기 화면에서 먼저 보여 줄 브랜드 */
  brandOrder: string[];
  /** 고를 수 있는 예산. 작은 값부터 같은 간격이다 */
  budgetOptions: number[];
  /** 사용법에서 골라 보는 제품 */
  practiceIds: string[];
  sample: { ownedIds: string[]; wantedIds: string[]; goals: string[] };
};

let cached: ServerData | null = null;

export function loadJudgeData(): ServerData {
  if (cached) return cached;
  const products = JSON.parse(readFileSync(join(process.cwd(), "data", "products.json"), "utf8"));
  const dictionary = JSON.parse(readFileSync(join(process.cwd(), "data", "ingredients.json"), "utf8"));
  const rules = JSON.parse(readFileSync(join(process.cwd(), "data", "rules.json"), "utf8"));
  const { min, max, step } = rules.budget_range;
  cached = {
    products: products.products.map((p: CatalogProduct) => ({ ...p, kind: getProductKind(p.id, p.category).kind })),
    index: buildIngredientIndex(dictionary.ingredients),
    roleLabels: dictionary.roles,
    lowContentPercent: rules.low_content_percent,
    overlapMinRoles: rules.overlap_min_roles,
    goalRoles: rules.goal_roles,
    uvCategory: rules.uv_category,
    lowDoseRoles: rules.low_dose_roles.map(({ role }: { role: string }) => role),
    enoughIngredients: Object.fromEntries(
      Object.entries<{ any_of: string[] }>(rules.goal_enough).map(([goal, { any_of }]) => [goal, any_of]),
    ),
    ignoredIngredients: rules.goal_ignored_ingredients,
    goalWeights: rules.goal_weights,
    recommendMax: rules.recommend_max,
    extraMax: rules.extra_max,
    switchMax: rules.switch_max,
    categories: rules.categories,
    brandOrder: rules.brand_order,
    budgetOptions: Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step),
    practiceIds: rules.practice_ids,
    sample: {
      ownedIds: rules.sample.owned_ids,
      wantedIds: rules.sample.wanted_ids,
      goals: rules.sample.goals,
    },
  };
  return cached;
}
