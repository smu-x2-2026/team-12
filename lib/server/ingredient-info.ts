// 성분 설명을 읽는 곳. 화면에 보여 주기만 하고 판정에는 쓰지 않는다. 서버에서만 쓴다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { IngredientInfo } from "../check-types.ts";

type Entry = { name: string; good_for: string[]; summary: string; evidence: string; source_urls: string[] };

/** 결과 화면에 나오는 성분 이름마다 짧은 설명 */
export function getIngredientInfo(): Record<string, IngredientInfo> {
  const { ingredients } = JSON.parse(readFileSync(join(process.cwd(), "data", "ingredient-info.json"), "utf8"));
  return Object.fromEntries(
    ingredients.map((i: Entry) => [
      i.name,
      { goodFor: i.good_for, summary: i.summary, evidence: i.evidence, sources: i.source_urls },
    ]),
  );
}
