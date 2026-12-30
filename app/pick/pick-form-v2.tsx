"use client";

import { useEffect, useRef, useState } from "react";
import type { CheckRequest, HiddenProduct, ProductSummary } from "@/lib/check-types";
import { countInConditions } from "@/lib/conditions";
import { AppFrame, BackLink, Badge, BarLink, BottomDock, Icon, primaryButton, TopBar } from "../ui/app-frame";
import { CartButton } from "../ui/cart";
import { HelpTip, Key, PickArt } from "../ui/guide";
import { useSaveBlocked } from "../ui/saved-store";
import { Shelf } from "../ui/shelf";
import { Conditions } from "./conditions";
import { nextLabel, PickTabs, STEPS, TAB_TITLE } from "./pick-tabs";
import { ProductStep, type ListKey } from "./product-step-v2";

type Props = {
  products: ProductSummary[];
  /** 보여 줄 순서대로 적은 브랜드 */
  brands: string[];
  hiddenProducts: HiddenProduct[];
  /** 사고 싶은 종류를 고르고 제품을 찾을 때 쓰는 칸 */
  kinds: string[];
  /** 세부 종류를 보여 줄 순서 */
  detailOrder: string[];
  goals: string[];
  maxGoals: number;
  budgets: number[];
  request: CheckRequest;
  /** STEPS의 몇 번째 화면인지. 0부터 센다 */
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
  const { products, brands, hiddenProducts, kinds, detailOrder, goals, maxGoals, budgets, request, step, onStep, onBack } = props;
  const { isSample, onLeaveSample, onChange, onSubmit, isPending, failed } = props;
  const [askGoal, setAskGoal] = useState(false);
  const saveBlocked = useSaveBlocked();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  // 다른 화면으로 넘어간 것을 키보드와 화면 낭독기 사용자도 알 수 있게 한다
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const current = STEPS[step];
  const listKey: ListKey | null = current === "conditions" ? null : current;
  const isLast = step === STEPS.length - 1;
  const matching = countInConditions(products, request);
  // 도움말 그림에 예로 보여 줄 제품. 아직 담지 않은 것이 좋다
  const example = (listKey && products.find((p) => !request[listKey].includes(p.id))) ?? products[0];

  const next = () => {
    if (request.goals.length === 0 && (step === 0 || isLast)) {
      setAskGoal(true);
      if (isLast) onStep(0);
      else window.scrollTo(0, 0);
    } else if (isLast) onSubmit();
    else onStep(step + 1);
  };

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
              className="-ml-3 flex size-11 items-center justify-center rounded-lg hover:bg-muted"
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
        <PickTabs current={current} request={request} onPick={onStep} />
        <main className="flex-1 px-5 pt-4 pb-10">
          <h1 ref={headingRef} tabIndex={-1} className="sr-only">
            {TAB_TITLE[current]}
          </h1>
          {listKey ? (
            // 화면이 바뀌면 검색어와 고른 브랜드를 새로 시작한다
            <ProductStep
              key={listKey}
              listKey={listKey}
              products={products}
              brands={brands}
              hiddenProducts={hiddenProducts}
              kinds={kinds}
              detailOrder={detailOrder}
              request={request}
              onChange={onChange}
              help={
                <HelpTip topic={`${TAB_TITLE[listKey]} 담기`} art={<PickArt product={example} list={TAB_TITLE[listKey]} />}>
                  <p>
                    <Key>브랜드 이름만</Key> 적어도 찾을 수 있어요. 찾으면 <Key>담기</Key>를 눌러요.
                  </p>
                  <p>
                    <Key>종류 그림</Key>을 누르면 패드, 앰플처럼 나눠서 볼 수 있어요.
                  </p>
                  <p>담은 제품은 아래 선반에 올라가요. 병을 누르면 빠져요.</p>
                  <p>{listKey === "ownedIds" ? "비워 두면 비교하지 않고 추천만 해 드려요." : "비워 두면 맞는 제품을 찾아 드려요."}</p>
                </HelpTip>
              }
            />
          ) : (
            <Conditions
              goals={goals}
              maxGoals={maxGoals}
              budgets={budgets}
              categories={kinds}
              request={request}
              onChange={(changed) => {
                setAskGoal(false);
                onChange(changed);
              }}
            />
          )}
          {/* 저장되지 않을 때만 알린다. 예시는 저장하지 않는다고 화면 위에서 이미 알린다 */}
          {!listKey && !isSample && saveBlocked && (
            <p className="mt-6 text-[13px] text-ink-sub">이 브라우저에서는 저장할 수 없어요. 창을 닫으면 사라져요.</p>
          )}
        </main>

        <BottomDock>
          {listKey ? (
            <Shelf
              key={listKey}
              title={TAB_TITLE[listKey]}
              products={request[listKey].flatMap((id) => products.find((p) => p.id === id) ?? [])}
              onRemove={({ id }) => onChange({ ...request, [listKey]: request[listKey].filter((other) => other !== id) })}
            />
          ) : (
            <p role="status" className={`mb-2 text-center text-sm ${matching > 0 ? "text-ink-sub" : "text-hold"}`}>
              {matching > 0 ? (
                <>
                  예산과 종류에 맞는 제품 <strong className="text-brand">{matching}개</strong>
                </>
              ) : (
                "예산과 종류에 맞는 제품이 없어요. 조건을 바꿔 보세요."
              )}
            </p>
          )}
          <div role="alert">
            {askGoal && request.goals.length === 0 && (
              <p className="mb-3 rounded-lg bg-hold-soft p-3 text-sm text-hold">관리 목적을 1개 이상 골라 주세요.</p>
            )}
            {failed && isLast && (
              <p className="mb-3 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                결과를 불러오지 못했어요. 담은 제품은 그대로 있어요.
              </p>
            )}
          </div>
          <button type="submit" disabled={isPending} className={primaryButton}>
            {isPending ? "비교하고 있어요…" : failed && isLast ? "다시 시도" : nextLabel(current, request)}
          </button>
        </BottomDock>
      </form>
    </AppFrame>
  );
}
