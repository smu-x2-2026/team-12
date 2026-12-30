import { useEffect, useRef } from "react";
import { CheckMark, optionOff, optionOn } from "../ui/app-frame";

type Props = {
  /** 이름과 고를 수 있는 제품 수. 앞에 있는 것이 먼저 보인다 */
  brands: { name: string; count: number }[];
  /** null은 전체, undefined는 고른 것 없음(검색 중) */
  picked: string | null | undefined;
  onPick: (brand: string | null) => void;
};

const ALL = "모든 브랜드";

/** 브랜드를 한 줄로 두고 옆으로 밀어 본다. [모두 보기]를 누르면 아래에서 올라오는 창에 전부 나온다 */
export function BrandPicker({ brands, picked, onPick }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // 창에서 고른 브랜드가 줄에서도 보이게 옆으로 옮긴다. 선택을 풀 때는 보던 자리에 그대로 둔다
  useEffect(() => {
    if (!picked) return;
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [picked]);

  const total = brands.reduce((sum, { count }) => sum + count, 0);
  const close = () => dialogRef.current?.close();
  /** 고른 브랜드를 다시 누르면 선택이 풀린다 */
  const toggle = (name: string | null) => onPick(name === picked ? null : name);
  return (
    <div className="-mr-5 mt-2 flex items-center">
      <div ref={rowRef} role="group" aria-label="브랜드" className="relative -ml-1 flex min-w-0 flex-1 gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
        {[null, ...brands.map(({ name }) => name)].map((name) => (
          <button
            key={name ?? "all"}
            type="button"
            aria-pressed={picked === name}
            onClick={() => toggle(name)}
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] ${picked === name ? optionOn : optionOff}`}
          >
            {name ?? "전체"}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-11 shrink-0 border-l border-line bg-white pr-5 pl-3 text-[13px] font-bold text-brand hover:text-brand-dark -outline-offset-2"
      >
        모두 보기
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="brands-title"
        // 바깥의 어두운 곳을 누르면 닫는다
        onClick={(event) => event.target === event.currentTarget && close()}
        className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-lg overflow-hidden rounded-t-2xl bg-white p-0 text-ink backdrop:bg-black/40 sm:mb-auto sm:rounded-2xl"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-2">
            <h2 id="brands-title" className="text-base font-extrabold">
              브랜드 {brands.length}개
            </h2>
            <button type="button" aria-label="브랜드 창 닫기" onClick={close} className="-mr-3 size-11 rounded-lg text-2xl hover:bg-muted">
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-6 overflow-y-auto px-5 pb-6">
            {[{ name: null, count: total }, ...brands].map(({ name, count }) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={picked === name}
                onClick={() => {
                  toggle(name);
                  close();
                }}
                className={`flex min-h-12 items-center justify-between gap-2 border-b border-line text-left text-sm -outline-offset-2 hover:text-brand ${
                  picked === name ? "font-bold text-brand" : ""
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {name ?? ALL}
                  {picked === name && <CheckMark className="size-4" />}
                </span>
                <span className="shrink-0 text-xs font-normal text-ink-sub">{count}개</span>
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
