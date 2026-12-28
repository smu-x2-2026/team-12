export function formatWon(price: number | null): string {
  return price === null ? "가격 미확인" : `${price.toLocaleString("ko-KR")}원`;
}

/** 가격은 바뀔 수 있어 확인한 날짜와 함께 보여 준다 */
export function formatRegularPrice(price: number | null, checkedAt: string | null): string {
  if (price === null) return "가격 미확인";
  return `정가 ${formatWon(price)}${checkedAt ? `(${checkedAt} 확인)` : ""}`;
}
