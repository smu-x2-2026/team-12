// 화면과 서버가 주고받는 값의 모양. 화면에서도 쓰므로 데이터를 읽지 않는다.
import type { FoundCombination } from "./judge/combinations.ts";
import type { Level } from "./judge/coverage.ts";
import type { GoalGap } from "./judge/recommend.ts";
import type { Comparison, Product, Rule, Savings, Verdict } from "./judge/overlap.ts";

/** 비교할 수 없어 목록에서 뺀 제품. 찾았을 때 까닭을 알리려고 이름만 쓴다 */
export type HiddenProduct = { brand: string; name: string };

/** 글로우픽(없으면 브랜드 공식몰)에서 확인한 정보. 보여 주기만 하고 계산에는 쓰지 않는다 */
export type MarketInfo = {
  source: string;
  url: string;
  /** 사진을 끄면 null */
  imageUrl: string | null;
  price: number;
  /** 이 가격의 용량. 앱의 제품과 다를 수 있다 */
  volume: string;
  ingredients: string[];
  note: string | null;
  checkedAt: string;
};

/** 담기 화면에 필요한 제품 정보 */
export type ProductSummary = {
  id: string;
  brand: string;
  name: string;
  /** 제품 종류 */
  category: string;
  /** 담기 화면에서 들어가는 칸. 패드는 토너와 다른 칸이다. 찾을 때와 사고 싶은 종류로 거를 때 쓴다 */
  kind: string;
  /** 칸 안에서 더 나눈 종류(세럼, 앰플 등). 모르면 null. 찾을 때만 쓴다 */
  detail: string | null;
  price: number | null;
  priceCheckedAt: string | null;
  status: Product["ingredient_status"];
  /** 전성분에 향료가 적혀 있는지 */
  hasFragrance: boolean;
  /** 비교할 때 보는 주요 성분. 찾지 못했으면 비어 있다 */
  mainIngredients: string[];
  /** 글로우픽에서 확인한 사진, 가격, 전성분. 조사하지 않았으면 null */
  market: MarketInfo | null;
  /** 이 제품을 파는 곳의 주소. 모르면 null */
  shopUrl: string | null;
  /** 이름을 누르면 나오는 짧은 설명. 없으면 이름을 누를 수 없다 */
  about: string | null;
};

/** 성분을 누르면 나오는 짧은 설명 */
export type IngredientInfo = {
  /** 이 성분을 쓰는 관리 목적 */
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
  /** 사고 싶은 종류로 고른 칸(kind). 비어 있으면 모든 종류 */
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
  /** 성분이 겹쳐 보류했지만 쓰던 것에 없는 종류일 때, 쓰던 것의 종류. 아니면 비어 있다 */
  otherKindFrom: string[];
  /** 쓰던 제품과 함께 쓸 때 생기는 성분 조합 */
  combinations: FoundCombination[];
};

/** 쓰던 제품과 겹치거나 고른 목적과 달라서 사지 않아도 되는 제품 */
export type NeedlessProduct = ProductSummary & {
  why: "같은 처방" | "겹침" | "목적과 다름";
  /** 겹치는 성분. "겹침"일 때만 있다 */
  ingredients: string[];
};

/** 쓰던 제품 하나 대신 쓸 만한 같은 종류의 제품 */
export type SwitchProduct = ProductDetail & {
  /** 바꿀 쓰던 제품 */
  insteadOf: ProductSummary;
  /** 그 제품과 같거나 비슷한 주요 성분 */
  kept: string[];
  /** 그 제품에 없던 성분 */
  added: string[];
  /** 그 제품에는 있지만 이 제품의 주요 성분에는 없는 것 */
  lost: string[];
  /** 사려는 것으로 담은 제품인지 */
  wanted: boolean;
};

/** 꼭 필요하지는 않지만, 하나 더 산다면 그나마 맞는 제품 */
export type ExtraProduct = ProductDetail & {
  /** 쓰던 제품에 없는 성분 */
  added: string[];
  /** 고른 목적과 관련된 성분 중 쓰던 제품에도 같거나 비슷한 것이 있는 것 */
  related: string[];
  /** 쓰던 것에 없는 종류인지 */
  newKind: boolean;
};

/** 결과 맨 위에서 추천하고 육각형으로 보여 주는 제품 */
export type GraphPick = {
  id: string;
  /** 새로 추천, 살 것이 없을 때 하나 더, 쓰던 것과 바꾸기 */
  kind: "추천" | "하나 더" | "바꾸기";
  /** 이 제품에 성분이 있는 정도. graph.goals와 순서가 같다 */
  levels: Level[];
  /** 내 화장품보다 성분이 더 있는 목적. 쓰던 것이 없으면 성분이 있는 목적 */
  gained: string[];
  /** 더해지는 성분. gained에 해당하는 성분이 먼저 나온다 */
  added: string[];
  /** 쓰던 것에 없는 종류인지 */
  newKind: boolean;
};

export type CheckResult = {
  /** 결과 맨 위의 추천 제품과 육각형. 판정한 뒤에 만들고, 판정에는 쓰지 않는다 */
  graph: {
    goals: string[];
    /** 쓰던 것이 없으면 null */
    mine: Level[] | null;
    picks: GraphPick[];
  };
  mode: "판정" | "추천";
  enough: boolean;
  headline: string;
  /** 충분하지만, 보류한 것 중에 쓰던 것에 없는 종류가 있다 */
  otherKind: boolean;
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
  /** 살 것이 없을 때만. 쓰던 것 대신 갈아탈 만한 제품 */
  switches: SwitchProduct[];
  /** 살 것이 없을 때만. 그래도 하나 더 산다면 고를 만한 제품 */
  extras: ExtraProduct[];
  /** 쓰던 것이 없을 때, 담았지만 추천하지 않은 제품과 까닭. 비교할 것이 없으므로 보류라고 하지 않는다 */
  leftOut: { name: string; reason: string }[];
  /** 보류한 제품이 있을 때만 */
  savings: (Savings & { checkedAt: string | null }) | null;
};
