import { useEffect, useRef, useState } from "react";
import { Icon } from "../ui/app-frame";

type Props = {
  /** 무엇을 고르는 줄인지. "브랜드"면 첫 버튼이 "모든 브랜드"가 된다 */
  label: string;
  options: string[];
  /** null은 전체, undefined는 고른 것 없음(검색 중) */
  picked: string | null | undefined;
  onPick: (option: string | null) => void;
};

/** 브랜드나 제품 종류를 한 줄로 두고 옆으로 넘긴다. 더 있는 쪽에만 화살표를 보여 준다 */
export function ChipSlider({ label, options, picked, onPick }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () =>
      setMore({ left: row.scrollLeft > 4, right: row.scrollLeft + row.clientWidth < row.scrollWidth - 4 });
    // 처음 한 번과 화면 크기가 바뀔 때 불린다
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, []);

  const slide = (direction: 1 | -1) => {
    const row = rowRef.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <div className="relative -mx-5 mt-2">
      <div
        ref={rowRef}
        role="group"
        aria-label={label}
        className="flex scroll-px-16 gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]"
      >
        {[null, ...options].map((name) => (
          <button
            key={name ?? "all"}
            type="button"
            aria-pressed={picked === name}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
              onPick(name);
            }}
            className="min-h-11 shrink-0 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-ink-sub aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
          >
            {name ?? `모든 ${label}`}
          </button>
        ))}
      </div>
      {more.left && <Arrow side="left" onClick={() => slide(-1)} />}
      {more.right && <Arrow side="right" onClick={() => slide(1)} />}
    </div>
  );
}

/** 키보드와 화면 읽기에서는 버튼을 차례로 지나가면 되므로 화살표를 뺀다 */
function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const isLeft = side === "left";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 flex items-center from-white from-60% to-transparent ${
        isLeft ? "left-0 bg-linear-to-r pr-5 pl-2" : "right-0 bg-linear-to-l pr-2 pl-5"
      }`}
    >
      <button
        type="button"
        tabIndex={-1}
        onClick={onClick}
        className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-brand-line bg-brand-soft text-brand-dark hover:border-brand"
      >
        <Icon name="back" className={isLeft ? "size-5" : "size-5 rotate-180"} />
      </button>
    </div>
  );
}
