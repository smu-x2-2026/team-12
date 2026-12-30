type Item = { price: number | null; category: string; kind?: string };
type Conditions = { budget: number | null; categories?: string[] };

/** 예산과 종류에 맞는 제품 수. 추천(lib/judge/recommend.ts)과 같은 기준이라, 예산을 정하면 가격을 모르는 제품은 뺀다 */
export function countInConditions(products: Item[], { budget, categories = [] }: Conditions): number {
  return products.filter(
    ({ price, category, kind = category }) =>
      (budget === null || (price !== null && price <= budget)) && (categories.length === 0 || categories.includes(kind)),
  ).length;
}
