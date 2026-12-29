// data/product-about.json을 읽는 곳. 서버에서만 쓴다. 보여 주기만 하고 추천과 보류 계산에는 쓰지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";

let cached: Record<string, string> | null = null;

/** 제품이 무엇이고 언제 쓰는지. 조사하지 않은 제품이면 null */
export function getProductAbout(productId: string): string | null {
  cached ??= (JSON.parse(readFileSync(join(process.cwd(), "data", "product-about.json"), "utf8")) as { products: Record<string, string> }).products;
  return cached[productId] ?? null;
}
