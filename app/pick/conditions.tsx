import type { ReactNode } from "react";
import type { CheckRequest } from "@/lib/check-types";
import { Icon } from "../ui/app-frame";
import { BudgetSlider } from "../ui/budget-slider";
import { GoalPicker } from "../ui/goal-picker";
import { BudgetArt, GoalArt, HelpTip, Key, KindArt } from "../ui/guide";
import { KindTile } from "../ui/kind-tile";

type Props = {
  goals: string[];
  maxGoals: number;
  budgets: number[];
  categories: string[];
  request: CheckRequest;
  onChange: (request: CheckRequest) => void;
  /** 소개 화면 속 휴대폰. 가로 375px로 묶여 있어 화면 크기에 따라 바뀌는 모양을 쓰지 않는다 */
  framed?: boolean;
};

/** 내 조건. 관리 목적, 예산, 종류를 한 화면에서 맞춘다 */
export function Conditions({ goals, maxGoals, budgets, categories, request, onChange, framed = false }: Props) {
  const kinds = request.categories ?? [];
  const help = (tip: ReactNode) =>
    framed ? (
      <span className="flex size-11 shrink-0 items-center justify-center text-ink-sub">
        <Icon name="help" className="size-6" />
      </span>
    ) : (
      tip
    );
  return (
    <div className="space-y-6">
      <Block
        title="관리 목적"
        note={`${maxGoals}개까지`}
        help={help(
          <HelpTip topic="관리 목적" art={<GoalArt goals={goals} />}>
            <p>
              <Key>가장 신경 쓰이는 것</Key>부터 눌러요. 먼저 누른 것이 1순위예요.
            </p>
            <p>다시 누르면 빠져요.</p>
          </HelpTip>,
        )}
      >
        <div
          role="group"
          aria-label="관리 목적"
          data-demo="goals"
          className={`grid grid-cols-3 gap-x-2 gap-y-3 ${framed ? "" : "md:gap-x-4 lg:grid-cols-6 lg:gap-x-3"}`}
        >
          <GoalPicker
            tile={framed ? "lg" : "page"}
            goals={goals}
            maxGoals={maxGoals}
            picked={request.goals}
            onChange={(picked) => onChange({ ...request, goals: picked })}
          />
        </div>
      </Block>

      <Block
        demo="budget"
        title="예산"
        note="제품 1개 기준"
        help={help(
          <HelpTip topic="예산" art={<BudgetArt budgets={budgets} value={30000} />}>
            <p>
              <Key>막대를 옆으로</Key> 밀어요. −와 +를 누르면 1,000원씩 바뀌어요.
            </p>
            <p>제품 1개에 쓸 수 있는 돈이에요. 추천받을 때만 써요.</p>
          </HelpTip>,
        )}
      >
        <BudgetSlider budgets={budgets} value={request.budget} onChange={(budget) => onChange({ ...request, budget })} />
      </Block>

      <Block
        title="사고 싶은 종류"
        help={help(
          <HelpTip topic="종류" art={<KindArt categories={categories} picked={0} />}>
            <p>
              <Key>사고 싶은 종류</Key>를 모두 눌러요. 다시 누르면 빠져요.
            </p>
            <p>정하지 않았으면 전체로 두세요.</p>
          </HelpTip>,
        )}
      >
        <div role="group" aria-label="사고 싶은 종류" className={`grid grid-cols-4 gap-2 ${framed ? "" : "md:grid-cols-8"}`}>
          {[null, ...categories].map((name) => {
            // 하나도 안 고른 것이 전체다
            const on = name === null ? kinds.length === 0 : kinds.includes(name);
            return (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...request,
                    // 고른 순서와 상관없이 화면에 적힌 순서로 둔다
                    categories: name === null ? [] : categories.filter((c) => kinds.includes(c) !== (c === name)),
                  })
                }
                className="group flex flex-col rounded-lg *:w-full"
              >
                <KindTile name={name} on={on} size="md" />
              </button>
            );
          })}
        </div>
      </Block>
    </div>
  );
}

type BlockProps = { title: string; note?: string; help: ReactNode; demo?: string; children: ReactNode };

function Block({ title, note, help, demo, children }: BlockProps) {
  return (
    <section data-demo={demo}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">
          {title} {note && <span className="ml-0.5 text-[13px] font-normal text-ink-sub">{note}</span>}
        </h2>
        {help}
      </div>
      {children}
    </section>
  );
}
