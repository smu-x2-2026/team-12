import type { ProductSummary } from "@/lib/check-types";
import { ingredientNotice, splitVolume } from "@/lib/format";

/** 브랜드. 어디서나 같은 색과 굵기로 보여 준다 */
export function Brand({ product }: { product: ProductSummary }) {
  return <span className="block text-sm font-bold text-brand-dark">{product.brand}</span>;
}

/** 제품 이름과 용량을 모두 굵게 보여 준다. 용량은 줄 가운데서 끊기지 않게 한다 */
export function ProductName({ product }: { product: ProductSummary }) {
  const { name, volume } = splitVolume(product.name);
  return (
    <span className="block text-base leading-snug font-extrabold break-keep wrap-anywhere text-ink">
      {name}
      {volume && <span className="whitespace-nowrap"> {volume}</span>}
    </span>
  );
}

/** 정가는 숫자를 크게 보여 준다. 확인한 날짜는 결과의 "근거 보기"에 적는다 */
export function Price({ product }: { product: ProductSummary }) {
  if (product.price === null) return <span className="block text-sm font-semibold text-ink-sub">가격 미확인</span>;
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="text-xs font-semibold text-ink-sub">정가</span>
      <span className="font-extrabold whitespace-nowrap text-ink">
        <span className="text-lg tabular-nums">{product.price.toLocaleString("ko-KR")}</span>원
      </span>
    </span>
  );
}

/** 전성분을 다 알지 못하는 제품에만 나온다 */
export function IngredientNotice({ product }: { product: ProductSummary }) {
  const notice = ingredientNotice(product.status);
  return notice && <span className="block text-sm font-semibold text-hold">{notice}</span>;
}
