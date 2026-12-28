type Props = {
  goals: string[];
  maxGoals: number;
  /** 누른 순서가 순위다 */
  picked: string[];
  onChange: (picked: string[]) => void;
};

/** 관리 목적 버튼. 담기와 사용법에서 똑같이 쓴다 */
export function GoalPicker({ goals, maxGoals, picked, onChange }: Props) {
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
        className="flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink-sub hover:border-brand disabled:border-line disabled:bg-muted aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
      >
        {rank > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-white text-xs font-extrabold text-brand-dark">
            {rank}
          </span>
        )}
        {goal}
      </button>
    );
  });
}
