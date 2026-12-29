import Link from "next/link";
import type { ReactNode } from "react";

export const primaryButton =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark disabled:bg-ink-sub";
export const secondaryButton =
  "flex min-h-11 items-center justify-center rounded-lg border border-line-strong bg-white px-4 font-bold text-ink hover:border-brand hover:text-brand";

/** 고르는 버튼의 모양. 고른 것은 어디서나 얇은 파란 테두리와 굵은 파란 글씨로 보여 준다 */
export const optionOff = "border-line-strong bg-white font-semibold text-ink-sub";
export const optionOn = "border-brand bg-white font-bold text-brand";

/** 고른 그림 칸에 붙이는 표시 */
export function CheckMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="10" cy="10" r="10" className="fill-brand" />
      <path d="M5.500 10.300l3 3 6-6.300" className="stroke-white" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 화면마다 같은 틀. 태블릿(768px부터)은 가득 채우고, PC(1024px부터)는 가운데에 896px 너비로 보여 준다 */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-white sm:border-x sm:border-line md:max-w-3xl lg:max-w-4xl">
      {children}
    </div>
  );
}

/** 우리 앱의 표시. 쓰던 제품과 사려는 제품의 성분이 겹치는 모습 */
export function OverlapMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 176 112" aria-hidden="true" className={className}>
      <circle cx="56" cy="56" r="56" className="fill-brand" />
      <circle cx="120" cy="56" r="56" className="fill-brand-line" />
      <path d="M88 10.04a56 56 0 0 1 0 91.92a56 56 0 0 1 0-91.92z" className="fill-white" />
    </svg>
  );
}

type BarProps = { title: string; left: ReactNode; right?: ReactNode };

export function TopBar({ title, left, right }: BarProps) {
  return (
    <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2 border-b border-line bg-white px-4">
      <div className="flex min-w-0 items-center gap-2">
        {left}
        <p className="font-bold">{title}</p>
      </div>
      {right}
    </header>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="-ml-3 flex size-11 items-center justify-center rounded-lg hover:bg-muted"
    >
      <Icon name="back" />
    </Link>
  );
}

/** 위쪽 막대 오른쪽에 두는 글자 버튼 */
export function BarLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold hover:bg-muted"
    >
      {children}
    </Link>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-bold">{children}</span>
  );
}

/** 화면 아래에 붙어 있는 버튼 자리 */
export function BottomDock({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 border-t border-line bg-white px-5 pt-3 pb-4">{children}</div>;
}

const ICONS = {
  back: "M15 18l-6-6 6-6",
  search: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM21 21l-5-5",
  cart: "M3 4h2.2l2.3 11h10l2-8H6M9.5 20h.01M16.5 20h.01",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8h.01",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
