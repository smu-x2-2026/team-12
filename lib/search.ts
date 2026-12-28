import type { ProductSummary } from "./check-types.ts";

const toKey = (text: string) => text.normalize("NFKC").replace(/\s+/g, "").toLowerCase();

/** 띄어쓴 낱말이 브랜드나 제품 이름에 모두 있는 제품을 찾는다 */
export function searchProducts(products: ProductSummary[], query: string): ProductSummary[] {
  const words = query.split(/\s+/).map(toKey).filter(Boolean);
  if (words.length === 0) return [];
  return products.filter((p) => {
    const target = toKey(p.brand + p.name);
    return words.every((word) => target.includes(word));
  });
}
