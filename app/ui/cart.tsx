"use client";

import { useRef, useState } from "react";
import type { CheckRequest, ProductSummary } from "@/lib/check-types";
import { formatGoals, formatWon } from "@/lib/format";
import { Icon, secondaryButton } from "./app-frame";
import { Brand, Price, ProductName } from "./product-info";
import { WithPhoto } from "./product-photo";
import { useSaveBlocked } from "./saved-store";

const countOf = (request: CheckRequest) => request.ownedIds.length + request.wantedIds.length;
const markClass = "relative -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted";

function CartMark({ count }: { count: number }) {
  return (
    <>
      <Icon name="cart" className="size-6" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-extrabold text-white"
        >
          {count}
        </span>
      )}
    </>
  );
}

type Props = {
  products: ProductSummary[];
  request: CheckRequest;
  isSample: boolean;
  /** 없으면 보기만 한다 */
  onChange?: (request: CheckRequest) => void;
};

export function CartButton({ products, request, isSample, onChange }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [cleared, setCleared] = useState<CheckRequest | null>(null);
  const blocked = useSaveBlocked();
  const count = countOf(request);

  const close = () => dialogRef.current?.close();
  const picked = (ids: string[]) => products.filter((p) => ids.includes(p.id));
  const wanted = picked(request.wantedIds);
  const total = wanted.reduce((sum, p) => sum + (p.price ?? 0), 0);
  const unknown = wanted.filter((p) => p.price === null).length;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`장바구니 보기, ${count}개 담음`}
        onClick={() => dialogRef.current?.showModal()}
        className={markClass}
      >
        <CartMark count={count} />
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="cart-title"
        onClose={() => setCleared(null)}
        // 바깥의 어두운 곳을 누르면 닫는다
        onClick={(event) => event.target === event.currentTarget && close()}
        className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-lg overflow-hidden rounded-t-2xl bg-white p-0 text-ink backdrop:bg-black/40 sm:mb-auto sm:rounded-2xl"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-2">
            <h2 id="cart-title" className="flex items-center gap-2 text-lg font-extrabold">
              <Icon name="cart" />
              장바구니 {count}개
            </h2>
            <button type="button" aria-label="장바구니 닫기" onClick={close} className="-mr-3 size-11 rounded-lg text-2xl hover:bg-muted">
              ×
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            <p className={`rounded-lg px-3 py-2 text-sm font-semibold ${isSample || blocked ? "bg-hold-soft text-hold" : "bg-good-soft text-good"}`}>
              {isSample
                ? "예시로 담은 제품이라 저장하지 않아요."
                : blocked
                  ? "이 브라우저에서는 저장할 수 없어요. 창을 닫으면 사라져요."
                  : "✓ 이 기기에 자동으로 저장돼요. 창을 닫아도 남아 있어요."}
            </p>
            {count === 0 && (
              <div className="py-4 text-center">
                <p className="font-bold">아직 담은 제품이 없어요</p>
                {cleared && onChange && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ ...request, ownedIds: cleared.ownedIds, wantedIds: cleared.wantedIds });
                      setCleared(null);
                    }}
                    className={`${secondaryButton} mx-auto mt-3`}
                  >
                    비운 제품 되돌리기
                  </button>
                )}
              </div>
            )}
            {(["ownedIds", "wantedIds"] as const).map((key) => {
              const items = picked(request[key]);
              if (items.length === 0) return null;
              const title = key === "ownedIds" ? "쓰던 것" : "사려는 것";
              return (
                <section key={key}>
                  <h3 className="font-extrabold">
                    {title} {items.length}개
                  </h3>
                  <ul className="mt-2 divide-y divide-line border-y border-line">
                    {items.map((product) => (
                      <li key={product.id} className="relative flex items-center justify-between gap-3 py-4">
                        <WithPhoto product={product}>
                          <Brand product={product} />
                          <ProductName product={product} />
                          <Price product={product} />
                        </WithPhoto>
                        {/* 담기 목록처럼 누르는 자리를 줄 전체로 넓힌다. 이름과 사진은 그 위에서 따로 눌린다 */}
                        {onChange && (
                          <button
                            type="button"
                            aria-label={`${product.brand} ${product.name}, ${title}에서 빼기`}
                            onClick={() => onChange({ ...request, [key]: request[key].filter((id) => id !== product.id) })}
                            className="min-h-11 shrink-0 rounded-lg border border-line-strong px-3 text-sm font-bold text-ink-sub after:absolute after:inset-0 after:rounded-lg hover:border-bad hover:text-bad active:after:bg-ink/5"
                          >
                            빼기
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {wanted.length > 0 && (
              <p className="flex items-baseline justify-between font-bold">
                <span>사려는 것 정가 합계</span>
                <span className="text-xl font-extrabold">{formatWon(total)}</span>
              </p>
            )}
            {unknown > 0 && <p className="text-sm text-ink-sub">가격을 모르는 제품 {unknown}개는 뺐어요.</p>}
            {request.goals.length > 0 && <p className="text-sm text-ink-sub">관리 목적: {formatGoals(request.goals)}</p>}
          </div>

          <div className="flex gap-2 border-t border-line px-5 py-3">
            {onChange && count > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCleared(request);
                  onChange({ ...request, ownedIds: [], wantedIds: [] });
                }}
                className={secondaryButton}
              >
                비우기
              </button>
            )}
            <button type="button" onClick={close} className="min-h-11 flex-1 rounded-lg bg-brand font-bold text-white hover:bg-brand-dark">
              {onChange ? "계속 담기" : "닫기"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
