import type { ReactNode } from "react";
import { OverlapMark } from "../ui/app-frame";

type Props = {
  /** 화면 맨 위와 맨 아래 바탕. navy는 보관해 둔 v1의 표지만 쓴다 */
  bottom?: "navy" | "white";
  className?: string;
  children: ReactNode;
};

const sideButton = "absolute w-[4px] bg-line-strong";
/** 옆면 두께. 얇은 판을 앞뒤로 겹쳐 둔다 */
const EDGE = [-7, -5, -3, -1, 1, 3, 5, 7];

/**
 * 휴대폰 모형. 그림 파일 없이 그린다.
 * 속 화면은 앱과 같은 가로 375px로 만들고 통째로 줄여서 보여 준다. 누를 수 없고 화면 읽기는 건너뛴다.
 */
export function Phone({ bottom = "white", className = "", children }: Props) {
  return (
    <div aria-hidden="true" inert className={`about-phone about-3d relative w-fit ${className}`}>
      {EDGE.map((z) => (
        <span key={z} className="absolute inset-0 rounded-[64px] bg-line-strong" style={{ transform: `translateZ(${z}px)` }} />
      ))}
      <span className={`${sideButton} top-[158px] -left-[3px] h-[32px] rounded-l-[3px]`} />
      <span className={`${sideButton} top-[218px] -left-[3px] h-[62px] rounded-l-[3px]`} />
      <span className={`${sideButton} top-[294px] -left-[3px] h-[62px] rounded-l-[3px]`} />
      <span className={`${sideButton} top-[262px] -right-[3px] h-[98px] rounded-r-[3px]`} />

      <div className="about-face absolute inset-0 flex [transform:rotateY(180deg)_translateZ(9px)] items-center justify-center rounded-[64px] border-[4px] border-line-strong bg-brand-soft shadow-2xl shadow-ink/20">
        <OverlapMark className="w-36" />
      </div>
      <div className="about-face relative [transform:translateZ(9px)] rounded-[64px] bg-linear-to-br from-line-strong via-white to-line-strong p-[4px] shadow-2xl ring-1 shadow-ink/20 ring-ink/20">
        <div className="rounded-[60px] bg-ink p-[11px]">
          <div className="relative flex h-[812px] w-[375px] flex-col overflow-hidden rounded-[49px] bg-white">
            <div className={`flex h-[54px] shrink-0 items-end justify-between px-9 pb-[11px] ${bottom === "navy" ? "bg-navy text-white" : "bg-white"}`}>
              <span className="text-[17px] leading-none font-bold tracking-tight">9:41</span>
              <span className="flex items-center gap-[7px]">
                <span className="flex items-end gap-[2px]">
                  <span className="h-[5px] w-[3px] rounded-[1px] bg-current" />
                  <span className="h-[7px] w-[3px] rounded-[1px] bg-current" />
                  <span className="h-[9px] w-[3px] rounded-[1px] bg-current" />
                  <span className="h-[11px] w-[3px] rounded-[1px] bg-current" />
                </span>
                <span className="flex h-[13px] w-[26px] rounded-[4px] border border-current/50 p-[1.5px]">
                  <span className="flex-1 rounded-[2px] bg-current" />
                </span>
              </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>

            <div className={`flex h-[26px] shrink-0 items-center justify-center ${bottom === "navy" ? "bg-navy" : "bg-white"}`}>
              <span className={`h-[5px] w-[134px] rounded-full ${bottom === "navy" ? "bg-white" : "bg-ink"}`} />
            </div>

            <span className="absolute top-[11px] left-1/2 h-[34px] w-[118px] -translate-x-1/2 rounded-full bg-ink" />
          </div>
        </div>
      </div>
    </div>
  );
}
