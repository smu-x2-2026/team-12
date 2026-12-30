import { useEffect, useRef } from "react";
import type { ProductSummary } from "@/lib/check-types";
import { ProductPhoto } from "./product-photo";

type Props = {
  /** 쓰던 것, 사려는 것 */
  title: string;
  /** 담은 순서대로 */
  products: ProductSummary[];
  onRemove: (product: ProductSummary) => void;
};

/** 담은 제품이 사진으로 올라가는 선반. 아래 버튼 바로 위에 있어 목록을 어디까지 내려도 보인다. 사진을 누르면 빠진다 */
export function Shelf({ title, products, onRemove }: Props) {
  const rowRef = useRef<HTMLUListElement>(null);
  const count = products.length;
  // 방금 올린 병이 보이게 끝으로 민다
  useEffect(() => {
    const row = rowRef.current;
    if (row) row.scrollLeft = row.scrollWidth;
  }, [count]);

  if (count === 0) return null;
  return (
    <div className="relative mb-3">
      <span aria-hidden="true" className="absolute inset-x-0 bottom-5 h-1 rounded-full bg-line" />
      <ul ref={rowRef} aria-label={`${title}에 담은 제품`} className="relative flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {products.map((product) => (
          <li key={product.id} className="shelf-item shrink-0">
            <button
              type="button"
              aria-label={`${product.brand} ${product.name}, ${title}에서 빼기`}
              onClick={() => onRemove(product)}
              className="group relative flex w-[68px] flex-col items-center rounded-lg -outline-offset-2"
            >
              <ProductPhoto product={product} size="shelf" />
              <span
                aria-hidden="true"
                className="absolute top-0 right-1.5 flex size-[18px] items-center justify-center rounded-full bg-ink-sub text-xs leading-none text-white group-hover:bg-ink"
              >
                ×
              </span>
              <span className="mt-1 h-5 w-full truncate px-0.5 pt-0.5 text-center text-xs font-semibold text-ink-sub">{product.brand}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
