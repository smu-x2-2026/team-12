import type { CSSProperties } from "react";
import { formatBudget, formatWon } from "@/lib/format";

type Props = {
  /** 고를 수 있는 금액. 작은 값부터 같은 간격으로 */
  budgets: number[];
  /** null이면 제한 없음 */
  value: number | null;
  onChange: (budget: number | null) => void;
};

/** 막대 아래에 금액을 적는 간격(원) */
const LABEL_EVERY = 10000;
/** 양 끝 글자와 겹치지 않게 비워 두는 폭(막대 길이에 대한 비율) */
const LABEL_GAP = 0.15;

/** 예산을 좌우로 밀어서 고르는 막대. 양옆 버튼으로 한 칸씩 맞춘다. 맨 오른쪽은 제한 없음이다 */
export function BudgetSlider({ budgets, value, onChange }: Props) {
  const steps = [...budgets, null];
  const last = steps.length - 1;
  const at = Math.max(steps.indexOf(value), 0);
  const unit = formatWon(budgets[1] - budgets[0]);
  const labels = steps
    .map((step, i) => ({ step, place: i / last }))
    .filter(
      ({ step, place }) =>
        place === 0 || place === 1 || (step !== null && step % LABEL_EVERY === 0 && place > LABEL_GAP && place < 1 - LABEL_GAP),
    );
  const nudge = (label: string, sign: string, to: number) => (
    <button
      type="button"
      aria-label={label}
      disabled={to < 0 || to > last}
      onClick={() => onChange(steps[to])}
      className="group flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-35"
    >
      {/* 보이는 동그라미는 작게, 누르는 자리는 44px로 둔다 */}
      <span className="flex size-7 items-center justify-center rounded-full border border-line-strong text-base leading-none font-semibold text-brand group-enabled:group-hover:border-brand">
        {sign}
      </span>
    </button>
  );
  return (
    <div>
      <div className="flex items-center">
        {/* 금액 글자 수가 달라져도 버튼이 움직이지 않게 폭을 정해 둔다 */}
        <p aria-hidden="true" className="min-w-32 text-lg font-bold text-ink tabular-nums">
          {formatBudget(value)}
        </p>
        {nudge(`${unit} 낮추기`, "−", at - 1)}
        {nudge(`${unit} 높이기`, "+", at + 1)}
      </div>
      <input
        type="range"
        aria-label="예산"
        aria-valuetext={formatBudget(value)}
        min={0}
        max={last}
        step={1}
        value={at}
        onChange={(event) => onChange(steps[Number(event.target.value)])}
        className="budget-range"
        style={{ "--at": at / last } as CSSProperties}
      />
      {/* 막대를 밀지 않고 금액을 눌러도 된다. 키보드와 화면 낭독기는 막대를 쓴다 */}
      <div aria-hidden="true" className="relative h-11">
        {labels.map(({ step, place }) => (
          <button
            key={step ?? "none"}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(step)}
            className={`absolute top-0 flex h-11 min-w-11 pt-0.5 text-xs whitespace-nowrap ${
              place === 0 ? "left-0" : place === 1 ? "right-0 justify-end" : "-translate-x-1/2 justify-center"
            } ${step === value ? "font-extrabold text-ink" : "font-semibold text-ink-sub"}`}
            style={place > 0 && place < 1 ? { left: `calc(9px + (100% - 18px) * ${place})` } : undefined}
          >
            {step === null ? "제한 없음" : `${step / 10000}만`}
          </button>
        ))}
      </div>
    </div>
  );
}
