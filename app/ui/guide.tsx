// 막히는 칸의 ? 창과 사용법 화면에서 함께 쓰는 작은 그림. 앱 화면의 한 부분을 줄여 그리고 누를 곳에 손가락을 둔다.
// 누를 수 없는 그림이라 화면 낭독기는 건너뛴다. 뜻은 옆에 있는 글이 전한다.
import type { ReactNode } from "react";
import type { ProductSummary } from "@/lib/check-types";
import { formatBudget } from "@/lib/format";
import { Icon } from "./app-frame";
import { GoalTile } from "./goal-picker";
import { KindTile } from "./kind-tile";
import { Tip } from "./tip";

/** 칸 제목 옆의 ? 버튼. 누르면 그 칸에서 할 일을 그림과 짧은 글로 알려 준다 */
export function HelpTip({ topic, art, children }: { topic: string; art?: ReactNode; children: ReactNode }) {
  return (
    <Tip
      label={`${topic} 도움말`}
      triggerLabel={`${topic} 도움말`}
      trigger={<Icon name="help" className="size-6" />}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-sub hover:bg-muted"
    >
      <p className="font-extrabold">{topic}</p>
      {art && <div className="clear-both mt-2">{art}</div>}
      <div className="mt-3 space-y-1.5 leading-relaxed">{children}</div>
    </Tip>
  );
}

/** 글에서 꼭 볼 낱말 */
export function Key({ children }: { children: ReactNode }) {
  return <strong className="font-extrabold text-brand">{children}</strong>;
}

function Art({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="rounded-xl border border-line-strong bg-white p-3 text-xs select-none">
      {children}
    </div>
  );
}

/** 누를 곳을 가리키는 손가락 */
function Finger({ top = "top-[62%]" }: { top?: string }) {
  return (
    <svg viewBox="0 0 24 28" className={`absolute ${top} left-[72%] z-10 w-7`}>
      <path
        d="M8 14V4a2.2 2.2 0 0 1 4.4 0v7l6.2 1.4A3 3 0 0 1 21 15.300c0 4-.8 6.700-2.500 10.200H9.500C8 23 5.200 20 3.300 17.700c-1.500-2 .9-3.900 2.700-2.300z"
        className="fill-white stroke-ink"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 관리 목적을 차례로 누르는 모습 */
export function GoalArt({ goals }: { goals: string[] }) {
  return (
    <Art>
      <div className="grid grid-cols-3 gap-x-1.5 gap-y-2 pb-1">
        {goals.map((goal, i) => (
          <GoalTile key={goal} name={goal} rank={i < 2 ? i + 1 : 0} size="sm">
            {/* 아래에 있는 이름을 가리지 않게 올려 둔다 */}
            {i === 1 && <Finger top="top-[28%]" />}
          </GoalTile>
        ))}
      </div>
    </Art>
  );
}

/** 예산 막대를 미는 모습 */
export function BudgetArt({ budgets, value }: { budgets: number[]; value: number }) {
  const at = `${(budgets.indexOf(value) / budgets.length) * 100}%`;
  return (
    <Art>
      <p className="text-base font-extrabold">{formatBudget(value)}</p>
      <div className="relative mx-2 mt-3 h-1 rounded-full bg-line-strong">
        <span className="absolute inset-y-0 left-0 rounded-full bg-brand" style={{ width: at }} />
        <span className="absolute top-1/2 size-4 -translate-1/2 rounded-full border-2 border-white bg-brand ring-1 ring-brand" style={{ left: at }}>
          <Finger />
        </span>
      </div>
      <p className="mt-4 flex justify-between pb-2 font-semibold text-ink-sub">
        <span>{budgets[0] / 10000}만</span>
        <span>제한 없음</span>
      </p>
    </Art>
  );
}

/** 종류 그림 중 하나를 누르는 모습. picked는 categories의 몇 번째인지 */
export function KindArt({ categories, picked }: { categories: string[]; picked: number }) {
  return (
    <Art>
      <div className="grid grid-cols-3 gap-x-1.5 gap-y-2 pb-1">
        {[null, ...categories].map((name, i) => (
          <KindTile key={name ?? "all"} name={name} on={i === picked + 1} size="sm">
            {/* 아래에 있는 이름을 가리지 않게 올려 둔다 */}
            {i === picked + 1 && <Finger top="top-[28%]" />}
          </KindTile>
        ))}
      </div>
    </Art>
  );
}

/** 브랜드를 적고 담기를 누르는 모습 */
export function PickArt({ product, list }: { product: ProductSummary; list: "쓰던 것" | "사려는 것" }) {
  return (
    <Art>
      <p className="border-b-2 border-brand pb-1.5 font-bold text-brand">{list}</p>
      <p className="mt-2.5 flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5 font-semibold">
        <Icon name="search" className="size-3.5 text-ink-sub" />
        {product.brand}
      </p>
      <div className="mt-2.5 flex items-center justify-between gap-2 pb-3">
        <span className="min-w-0">
          <span className="block font-semibold text-ink-sub">{product.brand}</span>
          <span className="block truncate font-extrabold">{product.name}</span>
        </span>
        <span className="relative shrink-0 rounded-md border border-brand bg-brand px-2 py-1 font-bold text-white">
          담기
          <Finger />
        </span>
      </div>
    </Art>
  );
}

export function SubmitArt() {
  return (
    <Art>
      <p className="relative mb-3 rounded-md bg-brand py-2.5 text-center text-sm font-bold text-white">
        결과 보기
        <Finger />
      </p>
    </Art>
  );
}

const VERDICTS = [
  { name: "보류", color: "text-hold", text: "쓰던 것과 성분이 겹치거나 고른 목적과 안 맞아요" },
  { name: "추천", color: "text-brand", text: "없는 성분을 더해 줘요. 육각형에서 내 화장품과 견줘 보세요" },
  { name: "충분해요", color: "text-good", text: "지금 있는 것으로 돼요" },
  { name: "없는 종류만", color: "text-good", text: "성분은 이미 있어요. 쓰던 것에 없는 종류가 필요할 때만 사요" },
];

/** 결과에 나오는 말의 뜻 */
export function VerdictList() {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {VERDICTS.map(({ name, color, text }) => (
        <div key={name} className="flex items-baseline gap-3 py-2">
          <dt className={`w-24 shrink-0 font-extrabold ${color}`}>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
