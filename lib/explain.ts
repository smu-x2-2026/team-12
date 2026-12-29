// 결과 카드에서 가장 먼저 보이는 이유. 핵심 성분과 쉬운 문장을 만든다. 데이터를 읽지 않는다.
import type { CheckResult, ResultCard } from "./check-types.ts";
import type { Rule } from "./judge/overlap.ts";

export type Explanation = {
  title: string;
  /** 굵게 보여 줄 성분. 없으면 제목만 보여 준다 */
  ingredients: string[];
  /** 목적을 여러 개 골랐을 때, 순위마다 새로 더해지는 성분 */
  byGoal: { rank: number; goal: string; ingredients: string[] }[];
  text: string;
  /** 성분은 겹치지만 종류가 다를 때 덧붙이는 말 */
  kindNote?: string;
};

const TITLE: Record<Rule, string> = {
  "역할 겹침": "쓰던 제품과 겹치는 성분",
  "이미 있는 역할": "쓰던 제품과 겹치는 성분",
  "목적에 맞음": "새로 더해지는 성분",
  "쓰던 것과 같은 처방": "이미 같은 게 있어요",
  "사려는 것끼리 같은 처방": "하나만 있으면 돼요",
  "목적과 다름": "고른 목적과 달라요",
  향료: "향료를 빼기로 했어요",
  "전성분 미확인": "아직 비교할 수 없어요",
  "위치 모름": "아직 비교할 수 없어요",
  "자외선 차단": "쓰던 것에 선크림이 없어요",
};

/** 결과 맨 위의 제목. 추천할 제품이 하나도 없을 때만 결론(headline)을 크게 보여 준다 */
export function resultTitle({ graph, headline }: Pick<CheckResult, "graph" | "headline">): string {
  if (graph.picks.length === 0) return headline;
  return graph.picks[0].kind === "바꾸기" ? "바꾼다면 이 제품을 추천해요" : "이 제품을 추천해요";
}

type Input = Pick<ResultCard, "rule" | "verdict" | "reason" | "comparison"> & Partial<Pick<ResultCard, "category" | "otherKindFrom">>;

/** 받침이 있으면 "이", 없으면 "가" */
const withSubject = (word: string) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? "이" : "가");

export function explain(card: Input, goals: string[], hasOwned: boolean): Explanation {
  const { rule, verdict, reason, comparison } = card;
  const title = TITLE[rule];
  const related = goals.length === 1 ? `‘${goals[0]}’ 관련 성분` : "고른 목적과 관련된 성분";

  if (comparison && (rule === "역할 겹침" || rule === "이미 있는 역할")) {
    const shared = comparison.owned.filter((o) => o.inThisProduct.length > 0);
    const same = (o: (typeof shared)[number]) => o.inThisProduct.filter((name) => o.ingredients.includes(name));
    // 같은 성분이 있으면 그것만 "이미 있음"으로 보여 준다. 역할만 비슷한 성분까지 있다고 쓰면 틀린 말이 된다
    const ingredients = shared.flatMap((o) => (same(o).length > 0 ? same(o) : o.inThisProduct));
    // 이름은 다르지만 역할이 같은 성분뿐이면, 쓰던 제품의 성분 이름도 알려 준다
    const similar = shared.filter((o) => same(o).length === 0).flatMap((o) => o.ingredients);
    const onlyHere = shared
      .filter((o) => same(o).length > 0)
      .flatMap((o) => o.inThisProduct.filter((name) => !o.ingredients.includes(name)));
    const why =
      (similar.length === 0
        ? "쓰던 제품에도 이미 들어 있어요."
        : `쓰던 제품에도 같거나 비슷한 성분이 있어요(${similar.join(", ")}).`) +
      (onlyHere.length > 0 ? ` 쓰던 제품에 없는 비슷한 성분도 있어요(${onlyHere.join(", ")}).` : "");
    const { category, otherKindFrom = [] } = card;
    if (category && otherKindFrom.length > 0) {
      const kindNote = `성분은 겹치지만 종류가 달라요(${otherKindFrom.join(", ")} → ${category}). ${withSubject(category)} 없다면 사도 괜찮아요.`;
      return { title, ingredients, byGoal: [], text: why, kindNote };
    }
    return { title, ingredients, byGoal: [], text: `${why} 그래서 지금은 사지 않아도 괜찮아요.` };
  }

  if (comparison && rule === "목적에 맞음") {
    const added = comparison.added.filter((a) => a.forGoals.length > 0);
    const elsewhere = added.map((a) => a.ownedElsewhere);
    const text =
      verdict === "더 확인"
        ? reason
        : !hasOwned
          ? `${related}이에요.`
          : elsewhere.includes("알 수 없음")
            ? `${related}이에요. 비슷한 성분이 쓰던 제품에도 있지만 얼마나인지 몰라요.`
            : elsewhere.includes("1% 이하")
              ? `${related}이에요. 비슷한 성분이 쓰던 제품에는 조금만 든 것으로 보여요.`
              : `${related}인데, 쓰던 제품에는 없어요.`;
    return {
      title: hasOwned ? title : "목적과 관련된 성분",
      ingredients: added.flatMap((a) => a.ingredients),
      byGoal:
        goals.length === 1
          ? []
          : goals
              .map((goal, i) => ({
                rank: i + 1,
                goal,
                ingredients: added.filter((a) => a.forGoals.includes(goal)).flatMap((a) => a.ingredients),
              }))
              .filter((g) => g.ingredients.length > 0),
      text,
    };
  }

  if (rule === "목적과 다름") {
    return { title, ingredients: [], byGoal: [], text: `비교한 주요 성분 중에는 ${related}이 없어요.` };
  }
  if (rule === "위치 모름") {
    return { title, ingredients: [], byGoal: [], text: "성분이 얼마나 들었는지 알 단서가 없어 비교하지 못했어요." };
  }
  if (rule === "자외선 차단") {
    return { title, ingredients: [], byGoal: [], text: "자외선을 막는 일은 세럼이나 크림이 대신하지 못해요. 그래서 성분이 겹치거나 고른 목적과 달라도 보류하지 않았어요." };
  }
  return { title, ingredients: [], byGoal: [], text: reason };
}
