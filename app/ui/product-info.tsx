import type { ProductSummary } from "@/lib/check-types";
import { ingredientNotice, splitVolume } from "@/lib/format";
import { Tip } from "./tip";

/** 브랜드. 어디서나 같은 회색으로 보여 준다 */
export function Brand({ product }: { product: ProductSummary }) {
  return <span className="block text-[13px] font-semibold text-ink-sub">{product.brand}</span>;
}

const nameStyle = "text-[15px] leading-snug font-semibold break-keep wrap-anywhere text-ink";

/** 제품 이름과 용량. 용량은 줄 가운데서 끊기지 않게 한다. 설명이 있으면 누를 때 작은 창이 열린다 */
export function ProductName({ product }: { product: ProductSummary }) {
  const { name, volume } = splitVolume(product.name);
  const text = (
    <>
      {name}
      {volume && <span className="whitespace-nowrap"> {volume}</span>}
    </>
  );
  if (!product.about) return <span className={`block ${nameStyle}`}>{text}</span>;
  return (
    <span className="block">
      <Tip
        label={`${product.name} 설명`}
        trigger={text}
        className={`relative z-1 -my-1 py-1 text-left ${nameStyle} cursor-pointer`}
      >
        <p className="text-[13px] font-semibold text-ink-sub">{product.brand}</p>
        <p className="text-lg leading-snug font-extrabold break-keep">{product.name}</p>
        <p className="mt-2 leading-relaxed break-keep">{product.about}</p>
        {product.mainIngredients.length > 0 && (
          <p className="mt-2 text-sm">
            <strong>주요 성분</strong> {product.mainIngredients.join(", ")}
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-ink-sub">브랜드 소개를 짧게 줄인 글이에요. 효과를 확인한 것은 아니에요.</p>
        {product.market && (
          <a
            href={product.market.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
          >
            {product.market.source}에서 보기(새 창)
          </a>
        )}
      </Tip>
    </span>
  );
}

/** 정가는 숫자를 크게 보여 준다. 확인한 날짜는 결과의 "근거 보기"에 적는다 */
export function Price({ product }: { product: ProductSummary }) {
  if (product.price === null) return <span className="block text-sm font-semibold text-ink-sub">가격 미확인</span>;
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="text-xs font-semibold text-ink-sub">정가</span>
      <span className="text-sm font-extrabold whitespace-nowrap text-ink">
        <span className="text-base tabular-nums">{product.price.toLocaleString("ko-KR")}</span>원
      </span>
    </span>
  );
}

/** 전성분을 다 알지 못하는 제품에만 나온다 */
export function IngredientNotice({ product }: { product: ProductSummary }) {
  const notice = ingredientNotice(product.status);
  return notice && <span className="block text-sm font-semibold text-hold">{notice}</span>;
}
