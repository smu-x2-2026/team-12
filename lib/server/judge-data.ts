// data/를 읽는 곳. 서버에서만 쓴다. "use client" 파일에서 부르지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildIngredientIndex } from "../judge/ingredients.ts";
import type { Product } from "../judge/overlap.ts";
import type { RecommendData } from "../judge/recommend.ts";

export type CatalogProduct = Product & {
  price_checked_at: string | null;
  ingredient_source_url: string | null;
  ingredient_source_type: string | null;
  ingredient_checked_at: string | null;
};

export type ServerData = Omit<RecommendData, "products"> & {
  products: CatalogProduct[];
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
  cached = {
    products: products.products,
    index: buildIngredientIndex(dictionary.ingredients),
    roleLabels: dictionary.roles,
    lowContentPercent: rules.low_content_percent,
    overlapMinRoles: rules.overlap_min_roles,
    goalRoles: rules.goal_roles,
    lowDoseRoles: rules.low_dose_roles.map(({ role }: { role: string }) => role),
    enoughIngredients: Object.fromEntries(
      Object.entries<{ any_of: string[] }>(rules.goal_enough).map(([goal, { any_of }]) => [goal, any_of]),
    ),
    ignoredIngredients: rules.goal_ignored_ingredients,
    goalWeights: rules.goal_weights,
    recommendMax: rules.recommend_max,
    budgetOptions: rules.budget_options,
    practiceIds: rules.practice_ids,
    sample: {
      ownedIds: rules.sample.owned_ids,
      wantedIds: rules.sample.wanted_ids,
      goals: rules.sample.goals,
    },
  };
  return cached;
}
