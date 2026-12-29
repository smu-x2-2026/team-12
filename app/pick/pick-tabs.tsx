import type { CheckRequest } from "@/lib/check-types";

/** 담기의 세 화면. 적힌 순서대로 이어지고, 탭을 누르면 바로 오간다 */
export const STEPS = ["conditions", "ownedIds", "wantedIds"] as const;
export type Step = (typeof STEPS)[number];

export const TAB_TITLE = { conditions: "내 조건", ownedIds: "쓰던 것", wantedIds: "사려는 것" } as const;

type Props = { current: Step; request: CheckRequest; onPick: (step: number) => void };

/** 위쪽 막대 바로 밑의 탭. 담은 개수가 바로 보인다. 소개 화면 속 휴대폰에서도 쓴다 */
export function PickTabs({ current, request, onPick }: Props) {
  return (
    <nav aria-label="담기" className="sticky top-14 z-10 grid grid-cols-3 border-b border-line bg-white px-5">
      {STEPS.map((step, i) => {
        const count = step === "conditions" ? 0 : request[step].length;
        const on = step === current;
        return (
          <button
            key={step}
            type="button"
            aria-current={on ? "page" : undefined}
            aria-label={count > 0 ? `${TAB_TITLE[step]}, ${count}개 담음` : TAB_TITLE[step]}
            onClick={() => !on && onPick(i)}
            className={`-mb-px flex min-h-12 items-center justify-center gap-1 border-b-2 text-[15px] -outline-offset-2 ${
              on ? "border-brand font-bold text-brand" : "border-transparent font-semibold text-ink-sub hover:text-ink"
            }`}
          >
            {TAB_TITLE[step]}
            {count > 0 && <span className="text-brand">{count}</span>}
          </button>
        );
      })}
    </nav>
  );
}

/** 화면마다 맨 아래 큰 버튼의 글. 누르면 일어날 일을 적는다. 비워 두어도 되는 것은 버튼이 알려 준다 */
export function nextLabel(current: Step, { ownedIds, wantedIds }: CheckRequest): string {
  if (current === "conditions") return "쓰던 것 담기";
  if (current === "ownedIds") return ownedIds.length > 0 ? "사려는 것 담기" : "쓰던 것 없이 계속";
  if (wantedIds.length > 0) return "결과 보기";
  return ownedIds.length > 0 ? "맞는 제품 추천받기" : "제품 없이 추천받기";
}
