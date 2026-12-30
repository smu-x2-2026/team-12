type Item = { kind: string; detail: string | null };

/** 고른 칸과 세부 종류에 드는 제품인지. null은 전체다 */
export const inKind = (p: Item, kind: string | null, detail: string | null) =>
  (kind === null || p.kind === kind) && (detail === null || p.detail === detail);

/** 고른 칸과 세부 종류에 제품이 있는 브랜드와 제품 수. 하나도 없는 브랜드는 뺀다 */
export function brandsIn(products: (Item & { brand: string })[], order: string[], kind: string | null, detail: string | null) {
  const found = products.filter((p) => inKind(p, kind, detail));
  return order.map((name) => ({ name, count: found.filter((p) => p.brand === name).length })).filter(({ count }) => count > 0);
}

/** 고른 칸을 더 잘게 나눌 세부 종류와 제품 수. 나눌 것이 하나뿐이면 고를 필요가 없으므로 비운다 */
export function detailsIn(products: Item[], kind: string | null, order: string[]): { name: string; count: number }[] {
  if (kind === null) return [];
  const items = products.filter((p) => p.kind === kind);
  const found = order
    .map((name) => ({ name, count: items.filter((p) => p.detail === name).length }))
    .filter(({ count }) => count > 0);
  return found.length > 1 ? found : [];
}

/** 추천 순서대로 받은 제품을 종류별로 묶는다. 순위가 높은 제품이 있는 종류가 먼저 나오고, 제품이 없는 종류는 묶음이 생기지 않는다 */
export function groupByKind<T extends { kind: string }>(products: T[]): { kind: string; items: T[] }[] {
  return [...new Set(products.map((p) => p.kind))].map((kind) => ({ kind, items: products.filter((p) => p.kind === kind) }));
}
