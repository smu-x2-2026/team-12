// data/shop-links.json을 읽는 곳. 서버에서만 쓴다. 링크에만 쓰고 추천과 보류 계산에는 쓰지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";

type ShopLinks = { review_sites: string[]; products: Record<string, string> };

let cached: ShopLinks | null = null;

/** 이 제품을 파는 곳의 주소. 리뷰만 보는 사이트밖에 모르면 null */
export function getShopUrl(productId: string, productUrl: string): string | null {
  cached ??= JSON.parse(readFileSync(join(process.cwd(), "data", "shop-links.json"), "utf8")) as ShopLinks;
  const url = cached.products[productId] ?? productUrl;
  const { hostname } = new URL(url);
  return cached.review_sites.some((site) => hostname === site || hostname.endsWith(`.${site}`)) ? null : url;
}
