// 화면과 서버가 주고받는 값의 모양. 화면에서도 쓰므로 데이터를 읽지 않는다.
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

export type CheckRequest = {
  ownedIds: string[];
  wantedIds: string[];
  goal: string;
  avoidFragrance: boolean;
  budget: number | null;
};

export type ResultCard = ProductSummary & {
  verdict: Verdict;
  rule: Rule;
  reason: string;
  notes: string[];
  /** 비교를 막은 제품 이름 */
  blockedBy: string[];
  /** 함께 추천했지만 서로 겹치는 제품 이름 */
  chooseOneWith: string[];
  comparison: Comparison | null;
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

export type CheckResult = {
  mode: "판정" | "추천";
  enough: boolean;
  headline: string;
  cards: ResultCard[];
  /** 추천할 때, 고른 목적과 관련된 성분 중 쓰던 제품에 이미 있는 것 */
  alreadyOwned: string[];
  /** 추천할 때 비교하지 못해 뺀 제품 */
  notCompared: ResultCard[];
  /** 보류한 제품이 있을 때만 */
  savings: (Savings & { checkedAt: string | null }) | null;
};
