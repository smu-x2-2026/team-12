"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const GAP = 8;
const EDGE = 12;
const MAX_WIDTH = 320;

type Props = {
  /** 작은 창의 이름. 화면 낭독기가 읽는다 */
  label: string;
  /** 누르는 글자나 그림 */
  trigger: ReactNode;
  triggerLabel?: string;
  className: string;
  children: ReactNode;
};

/** 누른 곳 바로 옆에 열리는 작은 창. 바깥이나 Esc를 누르거나 화면을 내리면 닫힌다 */
export function Tip({ label, trigger, triggerLabel, className, children }: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // 창은 누른 곳에 맞춰 둔다. 화면이 움직이면 자리가 어긋나므로 닫는다
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      // 작은 창 안의 글을 내려 읽을 때는 닫지 않는다
      if (event.target !== boxRef.current) boxRef.current?.hidePopover();
    };
    // 제품 목록처럼 화면 안에서 따로 움직이는 칸도 알아채야 한다
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const place = () => {
    const box = boxRef.current;
    const at = buttonRef.current?.getBoundingClientRect();
    if (!box || !at) return;
    const { clientWidth, clientHeight } = document.documentElement;
    const width = Math.min(MAX_WIDTH, clientWidth - EDGE * 2);
    const above = at.top > clientHeight - at.bottom;
    Object.assign(box.style, {
      width: `${width}px`,
      left: `${Math.min(Math.max(at.left - EDGE, EDGE), clientWidth - width - EDGE)}px`,
      top: above ? "auto" : `${at.bottom + GAP}px`,
      bottom: above ? `${clientHeight - at.top + GAP}px` : "auto",
      maxHeight: `${(above ? at.top : clientHeight - at.bottom) - GAP - EDGE}px`,
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        className={className}
      >
        {trigger}
      </button>
      <div
        ref={boxRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        onBeforeToggle={(event) => event.newState === "open" && place()}
        onToggle={(event) => setOpen(event.newState === "open")}
        className="fixed right-auto m-0 overflow-y-auto rounded-xl border border-line-strong bg-white p-4 shadow-lg text-left text-base font-normal whitespace-normal text-ink"
      >
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          aria-label="닫기"
          className="float-right -mt-3 -mr-3 size-11 rounded-lg text-2xl hover:bg-muted"
        >
          ×
        </button>
        {children}
      </div>
    </>
  );
}
