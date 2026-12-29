// 이 기기에 저장한 담은 제품을 읽는다. 계산만 한다. 저장소를 만지지 않는다.
import type { CheckRequest } from "./check-types.ts";

export const EMPTY_REQUEST: CheckRequest = {
  ownedIds: [],
  wantedIds: [],
  // 미리 골라 두면 원하지 않은 목적이 1순위가 되므로 비워 둔다
  goals: [],
  avoidFragrance: false,
  categories: [],
  budget: null,
};

export type SavedOptions = {
  productIds: string[];
  goals: string[];
  maxGoals: number;
  budgets: number[];
  categories: string[];
};

/** 저장된 글을 담은 상태로 바꾼다. 목록에서 사라진 제품이나 잘못된 값은 버린다 */
export function readSaved(raw: string | null, options: SavedOptions): CheckRequest {
  let saved: unknown = null;
  try {
    saved = raw === null ? null : JSON.parse(raw);
  } catch {
    return EMPTY_REQUEST;
  }
  if (typeof saved !== "object" || saved === null) return EMPTY_REQUEST;
  const { ownedIds, wantedIds, goals, avoidFragrance, categories, budget } = saved as Record<string, unknown>;
  const keep = (value: unknown, allowed: string[]) =>
    Array.isArray(value) ? [...new Set(value)].filter((v): v is string => allowed.includes(v)) : [];
  return {
    ownedIds: keep(ownedIds, options.productIds),
    wantedIds: keep(wantedIds, options.productIds),
    goals: keep(goals, options.goals).slice(0, options.maxGoals),
    avoidFragrance: avoidFragrance === true,
    categories: keep(categories, options.categories),
    budget: options.budgets.find((b) => b === budget) ?? null,
  };
}
