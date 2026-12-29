"use client";

import { useRef, useState, type ReactNode } from "react";

const rowClass = "flex min-h-13 w-full items-center justify-between gap-3 py-2 text-left font-semibold text-ink hover:text-brand-dark";

/** 한 줄 링크의 모양. 오른쪽에 짧은 값과 화살표를 놓는다 */
export function LinkRow({ label, value, tone = "text-ink-sub" }: { label: string; value?: string; tone?: string }) {
  return (
    <>
      {label}
      <span className="flex shrink-0 items-center gap-2">
        {value && <span className={`text-sm font-bold ${tone}`}>{value}</span>}
        <svg viewBox="0 0 8 14" aria-hidden="true" className="h-3 w-2 fill-none stroke-ink-sub" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 1l6 6-6 6" />
        </svg>
      </span>
    </>
  );
}

type Props = { label: string; value?: string; tone?: string; demo?: string; children: ReactNode };

/** 궁금할 때만 눌러서 들어가 보는 한 줄. 누르면 아래에서 창이 올라온다 */
export function SheetLink({ label, value, tone, demo, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialogRef.current?.close();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        data-demo={demo}
        onClick={() => {
          setOpen(true);
          dialogRef.current?.showModal();
        }}
        className={rowClass}
      >
        <LinkRow label={label} value={value} tone={tone} />
      </button>
      <dialog
        ref={dialogRef}
        aria-label={label}
        onClose={() => setOpen(false)}
        // 바깥의 어두운 곳을 누르면 닫는다
        onClick={(event) => event.target === event.currentTarget && close()}
        className="mx-auto mt-auto mb-0 h-[90dvh] w-full max-w-lg overflow-hidden rounded-t-2xl bg-white p-0 text-ink backdrop:bg-black/40 sm:mb-auto sm:h-fit sm:max-h-[85dvh] sm:rounded-2xl"
      >
        {/* 안 보일 때는 만들지 않아야 사진을 미리 불러오지 않는다 */}
        {open && (
          <div className="flex h-full max-h-[90dvh] flex-col sm:max-h-[85dvh]">
            <div className="flex items-center justify-between border-b border-line px-5 py-2">
              <h2 className="text-lg font-extrabold">{label}</h2>
              <button type="button" aria-label="닫기" onClick={close} className="-mr-3 size-11 rounded-lg text-2xl hover:bg-muted">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pt-4 pb-8">{children}</div>
          </div>
        )}
      </dialog>
    </>
  );
}

export { rowClass as linkRowClass };
