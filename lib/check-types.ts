// 화면과 서버가 주고받는 값의 모양. 화면에서도 쓰므로 데이터를 읽지 않는다.
import type { FoundCombination } from "./judge/combinations.ts";
import type { GoalGap } from "./judge/recommend.ts";
import type { Comparison, Product, Rule, Savings, Verdict } from "./judge/overlap.ts";

/** 담기 화면에 필요한 제품 정보 */
export type ProductSummary = {
  id: string;
  brand: string;
  name: string;
  /** 제품 종류 */
  category: string;
  price: number | null;
  priceCheckedAt: string | null;
  status: Product["ingredient_status"];
  /** 전성분에 향료가 적혀 있는지 */
  hasFragrance: boolean;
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
  /** 사고 싶은 제품 종류. 비어 있으면 모든 종류 */
  categories?: string[];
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
  /** 쓰던 제품과 함께 쓸 때 생기는 성분 조합 */
  combinations: FoundCombination[];
};

/** 쓰던 제품과 겹치거나 고른 목적과 달라서 사지 않아도 되는 제품 */
export type NeedlessProduct = ProductSummary & {
  why: "같은 처방" | "겹침" | "목적과 다름";
  /** 겹치는 성분. "겹침"일 때만 있다 */
  ingredients: string[];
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
  /** 사려는 것 중 보류하지 않은 선크림 수. 여러 개면 하나만 고르라고 알린다 */
  sunscreenCount: number;
  /** 쓰던 제품에 이미 있는 주요 성분과, 그 성분이 든 제품 이름 */
  ownedIngredients: { name: string; products: string[] }[];
  /** 우리 목록에서 쓰던 제품과 겹치거나 고른 목적과 다른 제품. 사려는 것으로 담은 제품은 뺀다 */
  needless: NeedlessProduct[];
  /** 쓰던 것이 없을 때, 담았지만 추천하지 않은 제품과 까닭. 비교할 것이 없으므로 보류라고 하지 않는다 */
  leftOut: { name: string; reason: string }[];
  /** 보류한 제품이 있을 때만 */
  savings: (Savings & { checkedAt: string | null }) | null;
};
