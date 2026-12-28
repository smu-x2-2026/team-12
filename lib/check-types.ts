// 화면과 서버가 주고받는 값의 모양. 화면에서도 쓰므로 데이터를 읽지 않는다.
import type { GoalGap } from "./judge/recommend.ts";
import type { Comparison, Product, Rule, Savings, Verdict } from "./judge/overlap.ts";

/** 담기 화면에 필요한 제품 정보 */
export type ProductSummary = {
  id: string;
  brand: string;
  name: string;
  price: number | null;
  priceCheckedAt: string | null;
  status: Product["ingredient_status"];
};

/** 성분을 누르면 나오는 짧은 설명 */
export type IngredientInfo = {
  /** 이 성분을 쓰는 피부 고민 */
  goodFor: string[];
  summary: string;
  evidence: string;
  sources: string[];
};

export type CheckRequest = {
  ownedIds: string[];
  wantedIds: string[];
  /** 고른 관리 목적. 앞에 있을수록 순위가 높다 */
  goals: string[];
  avoidFragrance: boolean;
  budget: number | null;
};

/** 제품 하나의 성분을 나눠 읽은 결과 */
export type ProductDetail = ProductSummary & {
  ingredients: {
    front: string[];
    frontEstimated: boolean;
    low: string[];
    separate: string[];
    unknownCount: number;
    notInDictionaryCount: number;
  };
  source: { url: string; type: string; checkedAt: string } | null;
};

export type ResultCard = ProductDetail & {
  verdict: Verdict;
  rule: Rule;
  reason: string;
  notes: string[];
  /** 비교를 막은 제품 이름 */
  blockedBy: string[];
  /** 함께 추천했지만 서로 겹치는 제품 이름 */
  chooseOneWith: string[];
  comparison: Comparison | null;
};

export type CheckResult = {
  mode: "판정" | "추천";
  enough: boolean;
  headline: string;
  cards: ResultCard[];
  /** 담은 "쓰던 것"의 성분 */
  owned: ProductDetail[];
  /** 추천할 때, 고른 목적과 관련된 성분 중 쓰던 제품에 이미 있는 것 */
  alreadyOwned: string[];
  /** 어디에 적혀 있든 비교한 소량 성분 이름 */
  lowDoseNames: string[];
  /** 추천할 때, 추천한 제품이 채워 주지 못한 목적 */
  gaps: GoalGap[];
  /** 추천할 때 비교하지 못해 뺀 제품 */
  notCompared: ResultCard[];
  /** 보류한 제품이 있을 때만 */
  savings: (Savings & { checkedAt: string | null }) | null;
};
