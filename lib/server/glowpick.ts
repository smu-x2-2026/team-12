// data/glowpick.json을 읽는 곳. 서버에서만 쓴다. 보여 주기만 하고 추천과 보류 계산에는 쓰지 않는다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MarketInfo } from "../check-types.ts";

type GlowpickFile = {
  guide: { checked_at: string };
  /** 끄면 사진 대신 직접 그린 종류 그림이 나온다 */
  show_photos: boolean;
  products: Record<
    string,
    {
      source: string;
      name: string;
      url: string;
      image_url: string;
      price: number;
      volume: string;
      ingredients: string[];
      discontinued: boolean;
      note: string | null;
    }
  >;
};

let cached: GlowpickFile | null = null;

/** 조사하지 않은 제품이면 null */
export function getMarketInfo(productId: string): MarketInfo | null {
  cached ??= JSON.parse(readFileSync(join(process.cwd(), "data", "glowpick.json"), "utf8")) as GlowpickFile;
  const found = cached.products[productId];
  if (!found) return null;
  return {
    source: found.source,
    url: found.url,
    imageUrl: cached.show_photos ? found.image_url : null,
    price: found.price,
    volume: found.volume,
    ingredients: found.ingredients,
    note: found.note,
    checkedAt: cached.guide.checked_at,
  };
}
