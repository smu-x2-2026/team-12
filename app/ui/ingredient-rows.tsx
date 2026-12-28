import { IngredientName } from "./ingredient-name";

type Props = { names: string[]; label: string; tone: "have" | "new" };

/** 성분 이름 옆에 "이미 있음"이나 "새로 더해짐"을 적은 목록. 표지와 결과에서 같은 모양으로 쓴다 */
export function IngredientRows({ names, label, tone }: Props) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {names.map((name) => (
        <li key={name} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0 text-lg leading-snug font-extrabold wrap-anywhere">
            <IngredientName name={name} />
          </div>
          <span className={`shrink-0 rounded-md px-2 py-1 text-sm font-bold ${
              tone === "new" ? "bg-brand-soft text-brand-dark" : "bg-hold-soft text-hold"
            }`}>{label}</span>
        </li>
      ))}
    </ul>
  );
}
