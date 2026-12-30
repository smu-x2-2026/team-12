export function formatWon(price: number | null): string {
  return price === null ? "가격 미확인" : `${price.toLocaleString("ko-KR")}원`;
}

/** 이름 끝에 적힌 용량을 뗀다 */
export function splitVolume(fullName: string): { name: string; volume: string | null } {
  const match = fullName.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*(?:ml|g|매))$/i);
  return match ? { name: match[1], volume: match[2] } : { name: fullName, volume: null };
}

/** 가격은 바뀔 수 있어 확인한 날짜와 함께 보여 준다 */
export function formatRegularPrice(price: number | null, checkedAt: string | null): string {
  if (price === null) return "가격 미확인";
  return `정가 ${formatWon(price)}${checkedAt ? `(${checkedAt} 확인)` : ""}`;
}

/** 전성분을 모르거나 일부만 알 때만 알린다. 다 알면 null */
export function ingredientNotice(status: "전체 확인" | "일부 확인" | "미확인"): string | null {
  if (status === "미확인") return "전성분을 몰라요";
  return status === "일부 확인" ? "전성분을 일부만 알아요" : null;
}

/** 역할 이름에서 바로 위에 적힌 성분 이름과 같은 말을 뺀다. 남는 말이 없으면 빈 글 */
export function trimRoleLabel(label: string, ingredients: string[]): string {
  return label
    .split("·")
    .filter((part) => !ingredients.includes(part))
    .join("·");
}

export function formatBudget(budget: number | null): string {
  if (budget === null) return "제한 없음";
  const thousands = (budget % 10000) / 1000;
  return `${Math.floor(budget / 10000)}만 ${thousands > 0 ? `${thousands}천 ` : ""}원 이하`;
}

/** 하나면 이름만, 여러 개면 순위를 붙인다 */
export function formatGoals(goals: string[]): string {
  return goals.length === 1 ? goals[0] : goals.map((goal, i) => `${i + 1}순위 ${goal}`).join(" → ");
}
