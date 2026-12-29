type Props = {
  goals: string[];
  maxGoals: number;
  /** 누른 순서가 순위다 */
  picked: string[];
  onChange: (picked: string[]) => void;
  /** 목적마다 붙이는 쉬운 설명. 주면 한 줄에 하나씩 크게 보여 준다 */
  hints?: Record<string, string>;
};

/** 관리 목적 버튼. 담기와 사용법에서 똑같이 쓴다 */
export function GoalPicker({ goals, maxGoals, picked, onChange, hints }: Props) {
  const large = hints !== undefined;
  return goals.map((goal) => {
    const rank = picked.indexOf(goal) + 1;
    return (
      <button
        key={goal}
        type="button"
        aria-pressed={rank > 0}
        aria-label={rank > 0 ? `${goal}, ${rank}순위` : goal}
        disabled={rank === 0 && picked.length >= maxGoals}
        onClick={() => onChange(rank > 0 ? picked.filter((g) => g !== goal) : [...picked, goal])}
        className={`flex items-center rounded-lg border border-line-strong bg-white hover:border-brand disabled:border-line disabled:bg-muted aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white ${
          large ? "min-h-16 w-full gap-3 px-5 text-lg font-bold text-ink" : "min-h-11 gap-2 px-3.5 text-sm font-semibold text-ink-sub"
        }`}
      >
        {rank > 0 && (
          <span
            className={`flex items-center justify-center rounded-full bg-white font-extrabold text-brand-dark ${large ? "size-7 text-base" : "size-5 text-xs"}`}
          >
            {rank}
          </span>
        )}
        {hints ? (
          <span className="text-left">
            {goal}
            <span className="block text-sm font-normal">{hints[goal]}</span>
          </span>
        ) : (
          goal
        )}
      </button>
    );
  });
}
