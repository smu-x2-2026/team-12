import type { Metadata } from "next";
import { getPickOptions } from "@/lib/server/check";
import { getIngredientInfo } from "@/lib/server/ingredient-info";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { PickAndCheck } from "./pick-and-check-v2";

export const metadata: Metadata = { title: "제품 담기 | 성분 바탕 추천 서비스" };

export default function PickPage() {
  const { products, brands, hiddenProducts, kinds, detailOrder, goals, maxGoals, budgets, sample } = getPickOptions();
  return (
    <IngredientInfoProvider info={getIngredientInfo()}>
      <PickAndCheck products={products} brands={brands} hiddenProducts={hiddenProducts} kinds={kinds} detailOrder={detailOrder} goals={goals} maxGoals={maxGoals} budgets={budgets} sample={sample} />
    </IngredientInfoProvider>
  );
}
