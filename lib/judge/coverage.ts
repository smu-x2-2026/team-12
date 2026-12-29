// 결과 화면의 육각형에 쓰는 값(spec.md S3). 성분이 적힌 자리만 보고 계산하며, 추천과 보류에는 쓰지 않는다.
import { findMainAndMinor, type JudgeData } from "./overlap.ts";

/** 관리 목적과 관련된 성분이 있는 정도. 효과가 아니라 전성분에 적힌 자리를 뜻한다 */
export type Level = "없음" | "조금" | "있음";

/**
 * 관리 목적마다, 이 제품들에 관련된 성분이 있는지 본다.
 * - 있음: 비교할 때 보는 주요 성분으로 있다(앞쪽에 적힌 성분과, 적은 양으로도 쓰는 성분)
 * - 조금: 뒤쪽에 적혀 있거나 어디쯤인지 모른다
 */
export function goalLevels(productIds: string[], data: JudgeData): Level[] {
  return Object.entries(data.goalRoles).map(([goal, roles]) => {
    const { main, minor } = findMainAndMinor(productIds, goal, data);
    if (roles.some((role) => main.has(role))) return "있음";
    return roles.some((role) => minor.has(role)) ? "조금" : "없음";
  });
}

const ORDER: Level[] = ["없음", "조금", "있음"];
export const isMore = (a: Level, b: Level) => ORDER.indexOf(a) > ORDER.indexOf(b);
