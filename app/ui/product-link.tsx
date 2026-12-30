import type { ProductSummary } from "@/lib/check-types";

/** 사진을 가져온 곳 이름. data/glowpick.json의 source와 같다 */
const REVIEW_SITE = "글로우픽";

// 줄 전체를 누르는 버튼 위에 올려 링크만 따로 눌리게 한다
const linkClass = "relative z-1 inline-flex min-h-11 items-center underline underline-offset-4";

/**
 * 결과의 제품마다, 그리고 제품 이름을 누르면 나오는 설명에 두는 링크. 모두 새 창으로 연다.
 * 파는 곳(data/shop-links.json)과 사진을 가져온 글로우픽을 나란히 둔다. 파는 곳을 모르면 글로우픽만 열고, 그렇다고 알린다.
 */
export function ProductLink({ product }: { product: ProductSummary }) {
  const { shopUrl, market } = product;
  const url = shopUrl ?? market?.url;
  if (!url) return null;
  const name = `${product.brand} ${product.name}`;
  return (
    <span className="block">
      <span className="flex flex-wrap gap-x-3">
        <a href={url} target="_blank" rel="noreferrer" aria-label={`${name} 제품 보러 가기(새 창)`} className={`${linkClass} text-[13px] font-bold text-brand hover:text-brand-dark`}>
          제품 보러 가기
        </a>
        {shopUrl && market?.source === REVIEW_SITE && (
          <a href={market.url} target="_blank" rel="noreferrer" aria-label={`${name} 글로우픽 리뷰(새 창)`} className={`${linkClass} text-[13px] text-ink-sub hover:text-ink`}>
            글로우픽 리뷰
          </a>
        )}
      </span>
      {!shopUrl && <span className="block text-xs text-ink-sub">글로우픽 리뷰 페이지로 가요. 파는 곳은 미확인이에요.</span>}
    </span>
  );
}
