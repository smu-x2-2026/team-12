import type { Metadata } from "next";
import { getPickOptions } from "@/lib/server/check";
import { getIngredientInfo } from "@/lib/server/ingredient-info";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { PickAndCheck } from "./pick-and-check";

export const metadata: Metadata = { title: "제품 담기 | 성분 바탕 추천 서비스" };

export default function PickPage() {
  const { products, categories, goals, goalHints, maxGoals, budgets, sample } = getPickOptions();
  return (
    <IngredientInfoProvider info={getIngredientInfo()}>
      <PickAndCheck products={products} categories={categories} goals={goals} goalHints={goalHints} maxGoals={maxGoals} budgets={budgets} sample={sample} />
    </IngredientInfoProvider>
  );
}
