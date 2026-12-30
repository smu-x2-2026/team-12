// 쓰던 제품과 사려는 제품의 성분이 만나 생기는 조합(spec.md F6). 안내만 하고 추천과 보류는 바꾸지 않는다.
import type { ReadIngredient } from "./ingredients.ts";

export type CombinationSide = {
  label: string;
  /** 이 중 하나가 있으면 된다 */
  names?: string[];
  /** 이름 대신 역할로 찾을 때 */
  role?: string;
  /** 앞쪽에 있을 때만 센다 */
  frontOnly: boolean;
};

export type Combination = {
  kind: "함께 쓴 연구" | "알아 둘 점";
  pair: [CombinationSide, CombinationSide];
  summary: string;
  limit: string;
  sources: string[];
};

export type FoundCombination = Omit<Combination, "pair"> & {
  /** 쓰던 제품에 있는 쪽 */
  owned: string;
  /** 이 제품에 있는 쪽 */
  added: string;
};

const has = (items: ReadIngredient[], { names, role, frontOnly }: CombinationSide) =>
  items.some(
    (i) =>
      (names?.includes(i.name) || (role !== undefined && i.role === role && i.mainRole)) &&
      (!frontOnly || i.zone === "앞쪽"),
  );

/** 쓰던 제품에는 한쪽만 있고, 이 제품이 나머지 한쪽을 더해 새로 생기는 조합만 찾는다 */
export function findCombinations(
  owned: ReadIngredient[],
  candidate: ReadIngredient[],
  combinations: Combination[],
): FoundCombination[] {
  return combinations.flatMap(({ pair, ...rest }) => {
    const [first, second] = pair;
    const [hasFirst, hasSecond] = [has(owned, first), has(owned, second)];
    if (hasFirst === hasSecond) return [];
    const [kept, missing] = hasFirst ? [first, second] : [second, first];
    return has(candidate, missing) ? [{ ...rest, owned: kept.label, added: missing.label }] : [];
  });
}
