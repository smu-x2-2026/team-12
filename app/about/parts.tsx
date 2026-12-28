import Link from "next/link";
import type { ReactNode } from "react";

/** 소개 페이지의 가로 폭. 장면마다 같은 자리에서 글이 시작한다 */
export const container = "mx-auto w-full max-w-5xl px-5 sm:px-8";

/** 글자와 동그란 화살표. 남색 바탕에서 앱으로 이어지는 곳에 쓴다 */
export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-14 items-center gap-4 rounded-lg bg-white pr-2 pl-5 text-lg font-bold text-navy hover:bg-brand-soft"
    >
      {children}
      <span className="flex size-10 items-center justify-center rounded-full bg-navy text-white">
        <Arrow className="size-5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export function Arrow({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** 실제 계산 결과이지만 지어낸 상황이라는 표시 */
export function SampleTag() {
  return <span className="rounded-md bg-muted px-2 py-1 text-xs font-bold text-ink-sub">예시</span>;
}

/**
 * 겹친 두 원. app/ui/app-frame.tsx의 OverlapMark와 같은 모양이고, 겹친 정도(--gap)를 바꿀 수 있다.
 * 흰 부분은 왼쪽 원 모양으로 잘라 낸 자리에 오른쪽 원과 똑같이 움직이는 흰 원을 넣어 만든다.
 */
export function Circles({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`about-circles ${className}`}>
      <span className="about-circle bg-brand" />
      <span className="about-circle about-moving bg-brand-line" />
      <span className="about-circle overflow-hidden">
        <span className="about-moving bg-white" />
      </span>
    </div>
  );
}
