"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CheckRequest, HiddenProduct, ProductSummary } from "@/lib/check-types";
import { formatBudget } from "@/lib/format";
import { CartButton } from "../ui/cart";
import { GoalPicker } from "../ui/goal-picker";
import { ChoiceArt, GoalArt, HelpTip, Key, PickArt } from "../ui/guide";
import { AppFrame, BackLink, Badge, BarLink, BottomDock, Icon, primaryButton, TopBar } from "../ui/app-frame";
import { LIST_TITLE, ProductStep, type ListKey } from "./product-step-v2";

/** 한 창에 하나씩 묻는다. 적힌 순서대로 넘어간다 */
export const STEPS = ["goals", "budget", "categories", "ownedIds", "wantedIds"] as const;

type Props = {
  products: ProductSummary[];
  hiddenProducts: HiddenProduct[];
  categories: string[];
  goals: string[];
  goalHints: Record<string, string>;
  maxGoals: number;
  budgets: number[];
  request: CheckRequest;
  /** STEPS의 몇 번째 창인지. 0부터 센다 */
  step: number;
  onStep: (step: number) => void;
  onBack: () => void;
  isSample: boolean;
  onLeaveSample: () => void;
  onChange: (request: CheckRequest) => void;
  onSubmit: () => void;
  isPending: boolean;
  failed: boolean;
};

export function PickForm(props: Props) {
  const { products, hiddenProducts, categories, goals, goalHints, maxGoals, budgets, request, step, onStep, onBack } = props;
  const { isSample, onLeaveSample, onChange, onSubmit, isPending, failed } = props;
  const [askGoal, setAskGoal] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  // 다음 창으로 넘어간 것을 키보드와 화면 낭독기 사용자도 알 수 있게 한다
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const wantedKinds = request.categories ?? [];
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const isEmpty = request.ownedIds.length + request.wantedIds.length === 0;
  const screens: Record<(typeof STEPS)[number], { title: string; text: string; help: ReactNode; body: ReactNode }> = {
    goals: {
      title: "무엇이 가장 신경 쓰이나요?",
      text: `먼저 누른 것이 1순위예요. ${maxGoals}개까지 고를 수 있어요.`,
      help: (
        <HelpTip topic="관리 목적" art={<GoalArt goals={goals} />}>
          <p>
            <Key>가장 신경 쓰이는 것</Key>부터 눌러요. 먼저 누른 것이 1순위예요.
          </p>
          <p>다시 누르면 빠져요.</p>
        </HelpTip>
      ),
      body: (
        <div role="group" aria-label="관리 목적" className="space-y-3">
          <GoalPicker
            hints={goalHints}
            goals={goals}
            maxGoals={maxGoals}
            picked={request.goals}
            onChange={(picked) => {
              setAskGoal(false);
              onChange({ ...request, goals: picked });
            }}
          />
        </div>
      ),
    },
    budget: {
      title: "예산은 얼마인가요?",
      text: "제품 1개에 쓸 수 있는 돈이에요.",
      help: (
        <HelpTip topic="예산" art={<ChoiceArt options={[...budgets, null].map(formatBudget)} picked={1} />}>
          <p>
            <Key>제품 1개</Key>에 쓸 수 있는 돈이에요. 추천받을 때만 써요.
          </p>
        </HelpTip>
      ),
      body: (
        <div role="group" aria-label="예산" className="grid grid-cols-2 gap-3">
          {[...budgets, null].map((budget) => (
            <Choice
              key={budget ?? "none"}
              name="budget"
              checked={request.budget === budget}
              onSelect={() => onChange({ ...request, budget })}
            >
              {formatBudget(budget)}
            </Choice>
          ))}
        </div>
      ),
    },
    categories: {
      title: "어떤 종류를 사고 싶나요?",
      text: "여러 개 골라도 돼요. 안 고르면 모든 종류에서 찾아요.",
      help: (
        <HelpTip topic="종류" art={<ChoiceArt options={categories} picked={1} />}>
          <p>
            <Key>사고 싶은 종류</Key>를 모두 눌러요. 다시 누르면 빠져요.
          </p>
        </HelpTip>
      ),
      body: (
        <div role="group" aria-label="종류" className="grid grid-cols-2 gap-3">
          {categories.map((name) => (
            <Choice
              key={name}
              multiple
              name="category"
              checked={wantedKinds.includes(name)}
              onSelect={() =>
                onChange({
                  ...request,
                  // 고른 순서와 상관없이 화면에 적힌 순서로 둔다
                  categories: categories.filter((c) => wantedKinds.includes(c) !== (c === name)),
                })
              }
            >
              {name}
            </Choice>
          ))}
        </div>
      ),
    },
    ownedIds: {
      title: "지금 무엇을 쓰고 있나요?",
      text: "담으면 겹치는 제품을 빼 드려요. 없으면 비워 두세요. 추천만 해 드려요.",
      ...productScreen("ownedIds"),
    },
    wantedIds: {
      title: "살까 고민하는 제품이 있나요?",
      text: `${wantedKinds.length > 0 ? `${wantedKinds.join(", ")}만 보여요. ` : ""}비워 두면 맞는 제품을 찾아 드려요.`,
      ...productScreen("wantedIds"),
    },
  };

  function productScreen(listKey: ListKey) {
    // 도움말 그림에 예로 보여 줄 제품. 아직 담지 않은 것이 좋다
    const example = products.find((p) => !request[listKey].includes(p.id)) ?? products[0];
    return {
      help: (
        <HelpTip topic={`${LIST_TITLE[listKey]} 담기`} art={<PickArt product={example} list={LIST_TITLE[listKey]} />}>
          <p>
            <Key>브랜드 이름만</Key> 적어도 찾을 수 있어요. 찾으면 <Key>담기</Key>를 눌러요.
          </p>
        </HelpTip>
      ),
      body: (
        // 창이 바뀌면 검색어와 고른 브랜드를 새로 시작한다
        <ProductStep key={listKey} listKey={listKey} products={products} hiddenProducts={hiddenProducts} categories={categories} request={request} onChange={onChange} />
      ),
    };
  }

  const next = () => {
    if (request.goals.length === 0 && (step === 0 || isLast)) {
      setAskGoal(true);
      if (isLast) onStep(0);
    } else if (isLast) onSubmit();
    else onStep(step + 1);
  };

  const { title, text, help, body } = screens[current];
  return (
    <AppFrame>
      <TopBar
        title="제품 담기"
        left={
          step === 0 ? (
            <BackLink href="/" label="표지로" />
          ) : (
            <button
              type="button"
              aria-label="앞 단계로"
              onClick={onBack}
              className="-ml-3 flex size-11 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <Icon name="back" />
            </button>
          )
        }
        right={
          <div className="flex items-center gap-1">
            {isSample && <Badge>예시</Badge>}
            <BarLink href="/help">
              <Icon name="help" className="size-4" />
              사용법
            </BarLink>
            <CartButton products={products} request={request} isSample={isSample} onChange={onChange} />
          </div>
        }
      />
      {isSample && (
        <div className="mx-5 mt-3 flex items-center justify-between gap-3 rounded-xl bg-hold-soft py-1 pr-1 pl-3.5 text-sm text-hold">
          <p>예시로 담은 제품이에요. 저장하지 않아요.</p>
          <button type="button" onClick={onLeaveSample} className="min-h-11 shrink-0 rounded-lg px-3 font-bold underline underline-offset-4">
            내 제품 담기
          </button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
        className="flex flex-1 flex-col"
      >
        <main className="flex-1 px-5 pt-5 pb-10">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="flex flex-1 gap-1.5">
              {STEPS.map((name, i) => (
                <span key={name} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />
              ))}
            </div>
            <p className="text-sm font-bold text-ink-sub">
              <span className="sr-only">단계 </span>
              {step + 1}/{STEPS.length}
            </p>
          </div>
          <div className="mt-6 flex items-start justify-between gap-1">
            <h1 ref={headingRef} tabIndex={-1} className="pt-1.5 text-2xl leading-snug font-extrabold tracking-tight outline-none">
              {title}
            </h1>
            {help}
          </div>
          <p className="mt-1 mb-6 text-ink-sub">{text}</p>
          {body}
        </main>

        <BottomDock>
          <div role="alert">
            {askGoal && request.goals.length === 0 && (
              <p className="mb-3 rounded-lg bg-hold-soft p-3 text-sm text-hold">1개 이상 골라 주세요.</p>
            )}
            {failed && isLast && (
              <p className="mb-3 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                결과를 불러오지 못했어요. 담은 제품은 그대로 있어요.
              </p>
            )}
          </div>
          <button type="submit" disabled={isPending} className={primaryButton}>
            {isPending
              ? "비교하고 있어요…"
              : !isLast
                ? "다음"
                : failed
                  ? "다시 시도"
                  : isEmpty
                    ? "제품 없이 추천받기"
                    : "결과 보기"}
          </button>
        </BottomDock>
      </form>
    </AppFrame>
  );
}

type ChoiceProps = { multiple?: boolean; name: string; checked: boolean; onSelect: () => void; children: ReactNode };

function Choice({ multiple = false, name, checked, onSelect, children }: ChoiceProps) {
  return (
    <label className="relative flex min-h-16 last:odd:col-span-2 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-white px-2 text-center font-bold text-ink hover:border-brand has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
      <input type={multiple ? "checkbox" : "radio"} name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
    </label>
  );
}
