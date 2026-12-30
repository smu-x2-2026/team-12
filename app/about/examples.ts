import type { CheckRequest } from "@/lib/check-types";

/** 소개 페이지에서 보여 주는 추천 예시. docs/5-spec/handover.md의 예시 2와 같다 */
export const RECOMMEND_SAMPLE: CheckRequest = {
  ownedIds: ["RLB-PINE-30"],
  wantedIds: [],
  goals: ["피지·모공"],
  avoidFragrance: false,
  budget: 30000,
};

/** 쓰던 것만으로 되는 예시. docs/5-spec/handover.md의 예시 3과 같다 */
export const ENOUGH_SAMPLE: CheckRequest = {
  ownedIds: ["MDH-MADECA-50"],
  wantedIds: [],
  goals: ["피지·모공"],
  avoidFragrance: false,
  budget: null,
};
