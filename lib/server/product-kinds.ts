// data/product-kinds.json을 읽는 곳. 서버에서만 쓴다. 제품을 찾을 때와 사고 싶은 종류로 거를 때 쓰고, 성분을 비교하는 계산에는 쓰지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";

type KindData = {
  /** 종류마다 고를 수 있는 세부 종류. 보여 줄 순서대로 적혀 있다 */
  details: Record<string, string[]>;
  /** 종류 그림 줄에 따로 칸을 만드는 세부 종류 */
  own_tile: string[];
  products: Record<string, string>;
};

let cached: KindData | null = null;
const load = (): KindData =>
  (cached ??= JSON.parse(readFileSync(join(process.cwd(), "data", "product-kinds.json"), "utf8")) as KindData);

/** 담기 화면에서 이 제품이 들어가는 칸과 세부 종류. 세부 종류를 모르면 null */
export function getProductKind(productId: string, category: string): { kind: string; detail: string | null } {
  const { own_tile, products } = load();
  const detail = products[productId] ?? null;
  return { kind: detail !== null && own_tile.includes(detail) ? detail : category, detail };
}

/** 담기 화면의 종류 칸. 따로 칸을 만드는 세부 종류는 원래 종류 바로 뒤에 둔다 */
export function getPickKinds(categories: string[]): string[] {
  const { details, own_tile } = load();
  return categories.flatMap((category) => [category, ...(details[category] ?? []).filter((name) => own_tile.includes(name))]);
}

/** 모든 세부 종류를 보여 줄 순서대로 */
export function getDetailOrder(): string[] {
  return Object.values(load().details).flat();
}
