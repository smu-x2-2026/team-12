import type { ProductSummary } from "@/lib/check-types";
import { splitVolume } from "@/lib/format";

/** 글로우픽(없으면 브랜드 공식몰)에서 확인한 가격과 전성분. 접어 두고 누르면 펼친다. 우리 정가나 용량과 다를 때만 가격을 밖에 적는다. 저작권 안내는 첫 화면(app/page.tsx)에 한 번만 적는다 */
export function MarketInfo({ product }: { product: ProductSummary }) {
  const info = product.market;
  if (!info) return null;
  const differs = info.price !== product.price || info.volume !== splitVolume(product.name).volume;
  const price = (
    <>
      {info.source} <span className="whitespace-nowrap text-ink tabular-nums">{info.price.toLocaleString("ko-KR")}원</span>
      <span className="whitespace-nowrap"> ({info.volume})</span>
    </>
  );
  return (
    <details className="mt-1 text-[13px] leading-relaxed">
      <summary className="relative z-1 min-h-8 w-fit cursor-pointer py-1 font-semibold text-ink-sub">
        <span className="text-brand-dark">전성분 {info.ingredients.length}개 보기</span>
        {differs && <> · {price}</>}
      </summary>
      <div className="relative z-1 mt-1 space-y-2 rounded-lg bg-muted p-3">
        {info.note && <p className="font-semibold text-hold">{info.note}</p>}
        <p className="wrap-anywhere">{info.ingredients.join(", ")}</p>
        {!differs && <p className="text-ink-sub">{price}</p>}
        <p className="text-ink-sub">{info.checkedAt} 확인</p>
      </div>
    </details>
  );
}
