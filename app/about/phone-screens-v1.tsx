"use client";

// 휴대폰 모형 안에 넣는 화면. 앱 화면(app/page.tsx, app/pick/)을 같은 부품과 같은 말로 다시 그린 것이다.
// 앱 화면을 고치면 여기도 같이 고친다.
import type { ReactNode } from "react";
import type { CheckRequest, CheckResult, IngredientInfo, ProductSummary, ResultCard } from "@/lib/check-types";
import { explain } from "@/lib/explain";
import { formatBudget, formatGoals, formatWon } from "@/lib/format";
import type { Verdict } from "@/lib/judge/overlap";
import { Badge, BottomDock, Icon, OverlapMark, primaryButton, secondaryButton, TopBar } from "../ui/app-frame";
import { GoalPicker } from "../ui/goal-picker";
import { IngredientNames } from "../ui/ingredient-name";
import { IngredientRows } from "../ui/ingredient-rows";
import { Brand, Price, ProductName } from "../ui/product-info";

const TAG: Record<Verdict, string> = {
  추천: "text-brand",
  보류: "text-hold",
  "비교 못 함": "text-ink-sub",
  "더 확인": "text-ink-sub",
};
const noop = () => {};

/** 칸 제목 옆의 ? */
const Help = () => (
  <span className="flex size-11 shrink-0 items-center justify-center text-brand">
    <Icon name="help" className="size-6" />
  </span>
);

const countOf = (request: CheckRequest) => request.ownedIds.length + request.wantedIds.length;

export function CoverScreen() {
  return (
    <div className="flex flex-1 flex-col bg-navy px-6 pb-2 text-white">
      <div className="flex flex-1 flex-col justify-center py-14">
        <OverlapMark className="mb-10 w-44" />
        <p className="text-5xl leading-[1.15] font-extrabold tracking-tight">
          성분 바탕
          <br />
          추천 서비스
        </p>
        <p className="mt-5 text-lg leading-relaxed text-brand-line">
          쓰던 화장품과 비교해
          <br />
          필요한 것만 추천해요
        </p>
      </div>
      <span className="flex min-h-14 items-center justify-center rounded-lg bg-white text-lg font-bold text-navy">시작하기</span>
      <span className="mt-1 flex min-h-11 items-center justify-center font-bold underline underline-offset-4">
        서비스 소개 보기
      </span>
      <p className="mt-1 text-xs leading-relaxed text-line-strong">
        수업에서 만든 비공식 서비스예요. 공개된 전성분을 바탕으로 한 참고 정보예요.
      </p>
    </div>
  );
}

export type PickOptions = { products: ProductSummary[]; goals: string[]; maxGoals: number; budgets: number[] };

/** 담기 화면의 위쪽. 관리 목적과 예산을 고른다 */
export function GoalScreen({ products, goals, maxGoals, budgets, request }: PickOptions & { request: CheckRequest }) {
  const brands = [...new Set(products.map((p) => p.brand))];
  return (
    <>
      <PickBar request={request} />
      <div className="flex-1 space-y-10 overflow-hidden px-5 pt-6">
        <Group title="관리 목적">
          <div data-demo="goals" className="contents">
            <GoalPicker goals={goals} maxGoals={maxGoals} picked={request.goals} onChange={noop} />
          </div>
          <p className="w-full text-sm font-semibold text-brand-dark empty:hidden">
            {request.goals.length > 0 && formatGoals(request.goals)}
          </p>
        </Group>
        <Group title="예산">
          {[...budgets, null].map((budget) => (
            <Pill key={budget ?? "none"} checked={request.budget === budget}>
              {formatBudget(budget)}
            </Pill>
          ))}
        </Group>
        <section>
          <PickTabs request={request} tab="owned" />
          <div className="relative mt-3 flex min-h-12 items-center rounded-lg border border-brand-line bg-brand-soft pr-3 pl-11 text-ink-sub">
            <Icon name="search" className="absolute top-3.5 left-3.5 size-5" />
            브랜드나 제품 이름
          </div>
          <div className="-mx-5 mt-2 flex gap-2 overflow-hidden px-5 py-1">
            {["전체", ...brands].map((name, i) => (
              <span
                key={name}
                className={`flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${
                  i === 0 ? "border-navy bg-navy text-white" : "border-line-strong bg-white text-ink-sub"
                }`}
              >
                {name}
              </span>
            ))}
          </div>
        </section>
      </div>
      <PickDock isEmpty={countOf(request) === 0} pending={false} />
    </>
  );
}

export type Tab = "owned" | "wanted";
type PickScreenProps = {
  /** 목록에 보일 제품. 앱에는 모두 나오지만 여기서는 이번에 담을 것만 보여 준다 */
  rows: ProductSummary[];
  products: ProductSummary[];
  request: CheckRequest;
  tab: Tab;
  /** 결과 보기를 누른 뒤 */
  pending: boolean;
};

/** 담기 화면을 아래로 내린 모습. 쓰던 것과 사려는 것을 담는다 */
export function PickScreen({ rows, products, request, tab, pending }: PickScreenProps) {
  const lists = [
    { title: "쓰던 것", ids: request.ownedIds },
    { title: "사려는 것", ids: request.wantedIds },
  ];
  return (
    <>
      <PickBar request={request} />
      <div className="flex-1 overflow-hidden px-5 pt-6">
        <PickTabs request={request} tab={tab} />
        <PickRows rows={rows} request={request} tab={tab} />
        {lists
          .filter(({ ids }) => ids.length > 0)
          .map(({ title, ids }) => (
            <div key={title} className="mt-4">
              <p className="text-sm font-bold">담은 {title}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {products
                  .filter((p) => ids.includes(p.id))
                  .map((product) => (
                    <li
                      key={product.id}
                      className="about-pop flex max-w-full items-center rounded-lg border border-line-strong bg-white pl-3 text-sm font-semibold"
                    >
                      <span className="min-w-0 truncate">
                        {product.brand} {product.name}
                      </span>
                      <span className="flex size-11 shrink-0 items-center justify-center text-lg">×</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
      </div>
      <PickDock isEmpty={countOf(request) === 0} pending={pending} />
    </>
  );
}

type ResultScreenProps = {
  result: CheckResult;
  request: CheckRequest;
  /** 성분 이름을 눌렀을 때 열리는 설명 창 */
  info?: { name: string; info: IngredientInfo };
};

/** 결과 화면. data-demo="scroll"인 곳을 위로 밀어 아래쪽을 보여 준다 */
export function ResultScreen({ result, request, info }: ResultScreenProps) {
  const { goals } = request;
  const { cards, owned, savings } = result;
  const chooseOnlyOne = cards.length > 1 && cards.every((card) => card.chooseOneWith.length === cards.length - 1);
  return (
    <>
      <TopBar
        title="비교 결과"
        left={<BackMark />}
        right={
          <div className="flex items-center gap-1">
            <Badge>예시</Badge>
            <span className="flex min-h-11 items-center gap-1.5 px-2 text-sm font-bold">
              <Icon name="copy" className="size-4" />
              결과 복사
            </span>
            <CartMark count={countOf(request)} />
          </div>
        }
      />
      <div className="flex-1 overflow-hidden">
        <div data-demo="scroll" className="about-scroll px-5">
        <section className={`-mx-5 px-5 pt-6 pb-1 ${result.enough ? "bg-good-soft" : "bg-brand-soft"}`}>
          <div className="flex items-start justify-between gap-2">
            <p className="text-3xl leading-snug font-extrabold tracking-tight">{result.headline}</p>
            <Help />
          </div>
          <div className="mt-2 space-y-2 text-ink-sub empty:hidden">
            {savings && (
              <p>
                보류한 제품을 사지 않으면 <strong className="text-good">{formatWon(savings.amount)}</strong>을 아낄 수 있어요.
              </p>
            )}
            {chooseOnlyOne && (
              <p>
                추천한 {cards.length}개는 서로 비슷하니 <strong className="text-ink">하나만 고르세요.</strong>
              </p>
            )}
            {result.mode === "추천" && result.enough && (
              <p>
                ‘{goals[0]}’ 관련 성분이 쓰던 제품에 이미 있어요:{" "}
                <strong className="text-ink">
                  <IngredientNames names={result.alreadyOwned} />
                </strong>
              </p>
            )}
          </div>
          <Summary result={result} request={request} />
        </section>

        <div className="mt-3 grid grid-cols-2 border-b border-line">
          {["추천·보류 결과", `쓰던 제품 성분 ${owned.length}개`].map((title, i) => (
            <span
              key={title}
              className={`-mb-px flex min-h-11 items-center justify-center border-b-2 text-sm font-bold ${
                i === 0 ? "border-brand text-brand-dark" : "border-transparent text-ink-sub"
              }`}
            >
              {title}
            </span>
          ))}
        </div>
        <ul data-demo="cards" className="divide-y divide-line">
          {cards.map((card) => (
            <li key={card.id} className="py-6">
              <p className={`text-lg font-extrabold ${TAG[card.verdict]}`}>{card.verdict}</p>
              <div className="mt-3 space-y-1">
                <Brand product={card} />
                <ProductName product={card} />
              </div>
              <div className="mt-1">
                <Price product={card} />
              </div>
              <Why card={card} goals={goals} hasOwned={owned.length > 0} />
              <p className="mt-2 py-3 text-sm font-bold text-brand-dark">▶ 근거 보기</p>
            </li>
          ))}
        </ul>
        {info && <InfoBox {...info} />}
        </div>
      </div>
      <BottomDock>
        <span className={`${secondaryButton} w-full`}>담은 제품 바꾸기</span>
        <p className="mt-2 text-xs leading-relaxed text-ink-sub">
          공개된 전성분을 비교한 참고 정보이고, 제품의 효과를 뜻하지 않아요. 피부에 이상 반응이 이어지면 사용을 멈추고
          피부과에서 상담하세요.
        </p>
      </BottomDock>
    </>
  );
}

/** 앱의 작은 설명 창(app/ui/ingredient-name.tsx)과 같은 모양. 자리는 stage.tsx가 누른 이름 바로 아래로 잡는다 */
function InfoBox({ name, info }: { name: string; info: IngredientInfo }) {
  return (
    <div data-demo="info" className="about-pop absolute left-2 z-20 w-80 rounded-lg border-2 border-navy bg-white p-4">
      <span className="absolute top-2 right-4 text-2xl">×</span>
      <p className="text-lg font-extrabold">{name}</p>
      <p className="mt-1 font-bold text-brand-dark">{info.goodFor.join(", ")} 고민에 써요</p>
      <p className="mt-2 leading-relaxed">{info.summary}</p>
      <p className="mt-1 py-3 text-sm font-bold">▶ 연구 내용 보기</p>
    </div>
  );
}

function Summary({ result, request }: { result: CheckResult; request: CheckRequest }) {
  const { savings, cards, enough, mode } = result;
  const count = (verdict: Verdict) => cards.filter((card) => card.verdict === verdict).length;
  const held = count("보류");
  const rows = [
    enough
      ? { label: "더 살 것", value: "충분해요", color: "text-good" }
      : { label: "비교 결과", value: `추천 ${count("추천")}개${held > 0 ? `, 보류 ${held}개` : ""}`, color: "text-brand-dark" },
    { label: "관리 목적", value: formatGoals(request.goals), color: "text-ink" },
    ...(mode === "추천" ? [{ label: "예산", value: formatBudget(request.budget), color: "text-ink" }] : []),
    ...(savings ? [{ label: "아낄 돈(정가 기준)", value: formatWon(savings.amount), color: "text-good" }] : []),
  ];
  return (
    <dl className="mt-5 border-t border-navy/15 py-3">
      {rows.map(({ label, value, color }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="shrink-0 text-ink-sub">{label}</dt>
          <dd className={`text-right font-extrabold ${color}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Why({ card, goals, hasOwned }: { card: ResultCard; goals: string[]; hasOwned: boolean }) {
  const { title, ingredients, text } = explain(card, goals, hasOwned);
  if (ingredients.length === 0) {
    return (
      <div className="mt-3">
        <p className="text-lg font-extrabold">{title}</p>
        <p className="mt-1 text-sm">{text}</p>
      </div>
    );
  }
  const isNew = card.verdict === "추천";
  return (
    <div className="mt-3">
      <p className="text-sm font-bold">{title}</p>
      <div className="mt-1.5">
        <IngredientRows names={ingredients} label={isNew ? "새로 더해짐" : "이미 있음"} tone={isNew ? "new" : "have"} />
      </div>
      <p className="mt-2">{text}</p>
    </div>
  );
}

function BackMark() {
  return (
    <span className="-ml-3 flex size-11 items-center justify-center">
      <Icon name="back" />
    </span>
  );
}

function CartMark({ count }: { count: number }) {
  return (
    <span className="relative -mr-2 flex size-11 shrink-0 items-center justify-center">
      <Icon name="cart" className="size-6" />
      {count > 0 && (
        <span className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-extrabold text-white">
          {count}
        </span>
      )}
    </span>
  );
}

function PickBar({ request }: { request: CheckRequest }) {
  return (
    <TopBar
      title="제품 담기"
      left={<BackMark />}
      right={
        <div className="flex items-center gap-1">
          <Badge>예시</Badge>
          <span className="flex min-h-11 items-center gap-1 px-2 text-sm font-bold">
            <Icon name="help" className="size-4" />
            사용법
          </span>
          <CartMark count={countOf(request)} />
        </div>
      }
    />
  );
}

function PickTabs({ request, tab }: { request: CheckRequest; tab: Tab }) {
  const tabs = [
    { key: "owned", title: "쓰던 것", count: request.ownedIds.length },
    { key: "wanted", title: "사려는 것", count: request.wantedIds.length },
  ];
  return (
    <>
      <div className="flex items-center gap-1">
        <p className="text-lg font-extrabold">어떤 제품을 비교할까요?</p>
        <Help />
      </div>
      <div className="grid grid-cols-2 border-b border-line">
        {tabs.map(({ key, title, count }) => (
          <span
            key={key}
            data-demo={`tab-${key}`}
            className={`-mb-px flex min-h-12 items-center justify-center border-b-2 font-bold ${
              key === tab ? "border-brand text-brand-dark" : "border-transparent text-ink-sub"
            }`}
          >
            {title} {count}개
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-sub">
        {tab === "owned" ? "지금 쓰는 에센스나 세럼을 담아 주세요." : "살까 고민하는 제품을 담아 주세요."}
      </p>
    </>
  );
}

function PickRows({ rows, request, tab }: { rows: ProductSummary[]; request: CheckRequest; tab: Tab }) {
  const [here, there, thereTitle] =
    tab === "owned"
      ? [request.ownedIds, request.wantedIds, "사려는 것"]
      : [request.wantedIds, request.ownedIds, "쓰던 것"];
  return (
    <ul className="mt-2 divide-y divide-line border-y border-line">
      {rows.map((product, i) => {
        const picked = here.includes(product.id);
        return (
          <li key={product.id} className="flex items-center justify-between gap-3 py-4 pr-2">
            <span className="min-w-0 space-y-1">
              <Brand product={product} />
              <ProductName product={product} />
              <Price product={product} />
              {there.includes(product.id) && (
                <span className="block text-xs font-bold text-brand-dark">{thereTitle}에도 담음</span>
              )}
            </span>
            <span
              data-demo={`row-${i}`}
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-sm font-bold ${
                picked ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink"
              }`}
            >
              {picked ? "담음" : "담기"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function PickDock({ isEmpty, pending }: { isEmpty: boolean; pending: boolean }) {
  return (
    <BottomDock>
      <button type="button" disabled={pending} data-demo="submit" className={primaryButton}>
        {pending ? "비교하고 있어요…" : "결과 보기"}
      </button>
      {isEmpty && <span className={`${secondaryButton} mt-2 w-full`}>제품 없이 목적으로 추천받기</span>}
    </BottomDock>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1">
        <p className="text-lg font-extrabold">{title}</p>
        <Help />
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Pill({ checked, children }: { checked: boolean; children: ReactNode }) {
  return (
    <span
      className={`flex min-h-11 items-center rounded-lg border px-3.5 text-sm font-semibold ${
        checked ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink-sub"
      }`}
    >
      {children}
    </span>
  );
}
