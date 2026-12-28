// 막히는 칸의 ? 창과 사용법 화면에서 함께 쓰는 작은 그림. 앱 화면의 한 부분을 줄여 그리고 누를 곳에 손가락을 둔다.
// 누를 수 없는 그림이라 화면 낭독기는 건너뛴다. 뜻은 옆에 있는 글이 전한다.
import type { ReactNode } from "react";
import type { ProductSummary } from "@/lib/check-types";
import { Icon } from "./app-frame";
import { Tip } from "./tip";

/** 칸 제목 옆의 ? 버튼. 누르면 그 칸에서 할 일을 그림과 짧은 글로 알려 준다 */
export function HelpTip({ topic, art, children }: { topic: string; art?: ReactNode; children: ReactNode }) {
  return (
    <Tip
      label={`${topic} 도움말`}
      triggerLabel={`${topic} 도움말`}
      trigger={<Icon name="help" className="size-6" />}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-brand hover:bg-brand-soft"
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
    <div aria-hidden="true" className="rounded-lg border border-line-strong bg-white p-3 text-xs select-none">
      {children}
    </div>
  );
}

/** 누를 곳을 가리키는 손가락 */
function Finger() {
  return (
    <svg viewBox="0 0 24 28" className="absolute top-[62%] left-[72%] z-10 w-7">
      <path
        d="M8 14V4a2.2 2.2 0 0 1 4.4 0v7l6.2 1.4A3 3 0 0 1 21 15.300c0 4-.8 6.700-2.500 10.200H9.500C8 23 5.200 20 3.300 17.700c-1.500-2 .9-3.900 2.700-2.300z"
        className="fill-white stroke-ink"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type ChipProps = { on?: boolean; finger?: boolean; children: ReactNode };

function Chip({ on, finger, children }: ChipProps) {
  return (
    <span
      className={`relative inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-semibold ${
        on ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink-sub"
      }`}
    >
      {children}
      {finger && <Finger />}
    </span>
  );
}

const Rank = ({ children }: { children: number }) => (
  <span className="flex size-4 items-center justify-center rounded-full bg-white font-extrabold text-brand-dark">{children}</span>
);

export function GoalArt({ goals }: { goals: string[] }) {
  return (
    <Art>
      <div className="flex flex-wrap gap-1.5 pb-3">
        {goals.map((goal, i) => (
          <Chip key={goal} on={i < 2} finger={i === 1}>
            {i < 2 && <Rank>{i + 1}</Rank>}
            {goal}
          </Chip>
        ))}
      </div>
    </Art>
  );
}

/** 고르는 버튼 중 하나를 누르는 모습 */
export function ChoiceArt({ options, picked }: { options: string[]; picked: number }) {
  return (
    <Art>
      <div className="flex flex-wrap gap-1.5 pb-3">
        {options.map((option, i) => (
          <Chip key={option} on={i === picked} finger={i === picked}>
            {option}
          </Chip>
        ))}
      </div>
    </Art>
  );
}

/** 브랜드를 적고 담기를 누르는 모습 */
export function PickArt({ product, list }: { product: ProductSummary; list: "쓰던 것" | "사려는 것" }) {
  return (
    <Art>
      <div className="grid grid-cols-2 border-b border-line text-center font-bold text-ink-sub">
        {["쓰던 것", "사려는 것"].map((title) => (
          <span key={title} className={`-mb-px border-b-2 pb-1.5 ${title === list ? "border-brand text-brand-dark" : "border-transparent"}`}>
            {title}
          </span>
        ))}
      </div>
      <p className="mt-2.5 flex items-center gap-1.5 rounded-md border border-brand-line bg-brand-soft px-2 py-1.5 font-semibold">
        <Icon name="search" className="size-3.5 text-ink-sub" />
        {product.brand}
      </p>
      <div className="mt-2.5 flex items-center justify-between gap-2 pb-3">
        <span className="min-w-0">
          <span className="block font-bold text-brand-dark">{product.brand}</span>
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
  { name: "보류", color: "text-hold", text: "안 사도 돼요" },
  { name: "추천", color: "text-brand", text: "없는 성분을 더해 줘요" },
  { name: "충분해요", color: "text-good", text: "지금 있는 것으로 돼요" },
];

/** 결과에 나오는 세 가지 말의 뜻 */
export function VerdictList() {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {VERDICTS.map(({ name, color, text }) => (
        <div key={name} className="flex items-baseline gap-3 py-2">
          <dt className={`w-20 shrink-0 font-extrabold ${color}`}>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
