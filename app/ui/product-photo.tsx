"use client";

import { useId, useState, type ReactNode } from "react";
import type { ProductSummary } from "@/lib/check-types";
import { KindArtwork } from "./kind-tile";

/** row는 제품 이름 옆(누르면 크게 보인다), shelf는 담은 제품이 올라가는 선반(누르면 빠진다) */
const SIZE = {
  row: { box: "size-16 rounded-lg border border-line", art: "h-10" },
  shelf: { box: "size-12", art: "h-11" },
};

/** 제품 사진. 불러오는 동안과 사진이 없거나 불러오지 못할 때는 직접 그린 종류 그림을 보여 준다 */
export function ProductPhoto({ product, size = "row" }: { product: ProductSummary; size?: keyof typeof SIZE }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const url = product.market?.imageUrl;
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-white ${SIZE[size].box}`}>
      {(!url || state !== "ready") && <KindArtwork name={product.category} className={SIZE[size].art} />}
      {url && state !== "failed" && (
        // 다른 사이트의 주소를 그대로 보여 주므로 next/image로 복사본을 만들지 않는다
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState("ready")}
          onError={() => setState("failed")}
          className={`absolute inset-0 size-full object-contain ${state === "ready" ? "" : "opacity-0"}`}
        />
      )}
      {url && state === "ready" && size === "row" && <Zoom product={product} url={url} />}
    </span>
  );
}

/** 사진 위에 겹쳐 둔 투명한 버튼과, 누르면 화면 가운데에 뜨는 큰 사진. 바깥이나 Esc를 누르면 닫힌다 */
function Zoom({ product, url }: { product: ProductSummary; url: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const name = `${product.brand} ${product.name}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-label={`${name} 사진 크게 보기`}
        className="absolute inset-0 z-1 cursor-zoom-in rounded-lg -outline-offset-2"
      />
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label={`${name} 사진`}
        onToggle={(event) => setOpen(event.newState === "open")}
        className="fixed inset-0 m-auto h-fit w-[min(calc(100vw-40px),440px)] rounded-2xl bg-white p-4 text-left text-ink backdrop:bg-black/60"
      >
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          aria-label="닫기"
          className="absolute top-1 right-1 z-1 size-11 rounded-lg text-2xl hover:bg-muted"
        >
          ×
        </button>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={name} referrerPolicy="no-referrer" className="aspect-square max-h-[70vh] w-full object-contain" />
        )}
        <p className="mt-3 text-[13px] font-semibold text-ink-sub">{product.brand}</p>
        <p className="font-bold break-keep">{product.name}</p>
        {product.market && <p className="mt-1 text-xs text-ink-sub">사진 출처: {product.market.source}</p>}
      </div>
    </>
  );
}

/** 사진 옆에 브랜드, 이름, 정가를 놓는다 */
export function WithPhoto({ product, children }: { product: ProductSummary; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <ProductPhoto product={product} />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}
