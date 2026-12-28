"use client";

import { useState, type ReactNode } from "react";
import type { CheckRequest, ProductSummary } from "@/lib/check-types";
import { formatBudget, formatGoals } from "@/lib/format";
import { searchProducts } from "@/lib/search";
import { CartButton } from "../ui/cart";
import { GoalPicker } from "../ui/goal-picker";
import { ChoiceArt, GoalArt, HelpTip, Key, PickArt } from "../ui/guide";
import { Brand, IngredientNotice, Price, ProductName } from "../ui/product-info";
import { AppFrame, BackLink, Badge, BarLink, BottomDock, Icon, primaryButton, secondaryButton, TopBar } from "../ui/app-frame";
import { BrandSlider } from "./brand-slider";

type ListKey = "ownedIds" | "wantedIds";

type Props = {
  products: ProductSummary[];
  goals: string[];
  maxGoals: number;
  budgets: number[];
  request: CheckRequest;
  isSample: boolean;
  onLeaveSample: () => void;
  onChange: (request: CheckRequest) => void;
  onSubmit: () => void;
  isPending: boolean;
  failed: boolean;
};

const LISTS: { key: ListKey; title: "쓰던 것" | "사려는 것"; help: string }[] = [
  { key: "ownedIds", title: "쓰던 것", help: "지금 쓰는 에센스나 세럼을 담아 주세요." },
  { key: "wantedIds", title: "사려는 것", help: "살까 고민하는 제품을 담아 주세요." },
];

export function PickForm(props: Props) {
  const { products, goals, maxGoals, budgets, request, isSample, onLeaveSample, onChange, onSubmit, isPending, failed } = props;
  const [listKey, setListKey] = useState<ListKey>("ownedIds");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [askToPick, setAskToPick] = useState(false);
  const [askGoal, setAskGoal] = useState(false);

  const list = LISTS.find(({ key }) => key === listKey)!;
  const brands = [...new Set(products.map((p) => p.brand))];
  // 도움말 그림에 예로 보여 줄 제품. 지금 보고 있는 칸에 아직 없는 것이 좋다
  const helpProduct = products.find((p) => !request[listKey].includes(p.id)) ?? products[0];
  const isEmpty = request.ownedIds.length + request.wantedIds.length === 0;
  const found = query.trim()
    ? searchProducts(products, query)
    : products.filter((p) => brand === null || p.brand === brand);

  const toggle = (key: ListKey, product: ProductSummary) => {
    const ids = request[key];
    const picked = ids.includes(product.id);
    const title = LISTS.find((l) => l.key === key)!.title;
    setAskToPick(false);
    // 검색어가 남아 있으면 다음 제품 이름이 뒤에 붙어 못 찾는다
    if (!picked) setQuery("");
    setMessage(`${title}에${picked ? "서 뺐어요" : " 담았어요"}: ${product.brand} ${product.name}`);
    onChange({ ...request, [key]: picked ? ids.filter((id) => id !== product.id) : [...ids, product.id] });
  };

  const submit = () => {
    if (request.goals.length === 0) {
      setAskGoal(true);
      // 관리 목적이 맨 위에 있어, 아래에서 누르면 안 보일 수 있다
      document.getElementById("goals")?.scrollIntoView({ block: "start" });
    } else onSubmit();
  };

  return (
    <AppFrame>
      <TopBar
        title="제품 담기"
        left={<BackLink href="/" label="표지로" />}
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
          if (isEmpty) setAskToPick(true);
          else submit();
        }}
        className="flex flex-1 flex-col"
      >
        <main className="flex-1 space-y-10 px-5 pt-6 pb-10">
          <h1 className="sr-only">제품 담기</h1>

          <Choices
            id="goals"
            title="관리 목적"
            help={
              <HelpTip topic="관리 목적" art={<GoalArt goals={goals} />}>
                <p>
                  <Key>가장 신경 쓰이는 것</Key>부터 눌러요. 먼저 누른 것이 1순위예요.
                </p>
                <p>{maxGoals}개까지 고를 수 있고, 다시 누르면 빠져요.</p>
              </HelpTip>
            }
          >
            <GoalPicker
              goals={goals}
              maxGoals={maxGoals}
              picked={request.goals}
              onChange={(picked) => {
                setAskGoal(false);
                onChange({ ...request, goals: picked });
              }}
            />
            <p role="status" className="w-full text-sm font-semibold text-brand-dark empty:hidden">
              {request.goals.length > 0 && formatGoals(request.goals)}
            </p>
          </Choices>

          <Choices
            title="예산"
            help={
              <HelpTip topic="예산" art={<ChoiceArt options={[...budgets, null].map(formatBudget)} picked={1} />}>
                <p>
                  <Key>제품 1개</Key>에 쓸 수 있는 돈이에요. 추천받을 때만 써요.
                </p>
              </HelpTip>
            }
          >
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
          </Choices>

          <section aria-labelledby="pick-title">
            <div className="flex items-center gap-1">
              <h2 id="pick-title" className="text-lg font-extrabold">
                어떤 제품을 비교할까요?
              </h2>
              <HelpTip topic={`${list.title} 담기`} art={<PickArt product={helpProduct} list={list.title} />}>
                <p>
                  <Key>브랜드 이름만</Key> 적어도 찾을 수 있어요. 찾으면 <Key>담기</Key>를 눌러요.
                </p>
                <p>
                  {listKey === "ownedIds"
                    ? "쓰는 제품을 모두 담을수록 더 잘 찾아요."
                    : "살 것을 못 정했으면 비워 두세요. 맞는 제품을 찾아 드려요."}
                </p>
              </HelpTip>
            </div>

            <div role="group" aria-label="담을 곳" className="grid grid-cols-2 border-b border-line">
              {LISTS.map(({ key, title }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={listKey === key}
                  onClick={() => {
                    setListKey(key);
                    setMessage("");
                  }}
                  className="-mb-px min-h-12 border-b-2 border-transparent font-bold text-ink-sub aria-pressed:border-brand aria-pressed:text-brand-dark"
                >
                  {title} {request[key].length}개
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-ink-sub">{list.help}</p>

            <div className="relative mt-3">
              <Icon name="search" className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-ink-sub" />
              <input
                type="search"
                aria-label="제품 찾기"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setBrand(null);
                  setMessage("");
                }}
                onKeyDown={(event) => {
                  // 검색칸의 Enter로 결과 화면에 넘어가지 않게 한다
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="브랜드나 제품 이름"
                autoComplete="off"
                className="min-h-12 w-full rounded-lg border border-brand-line bg-brand-soft pr-3 pl-11 text-base placeholder:text-ink-sub"
              />
            </div>

            <BrandSlider
              brands={brands}
              picked={query.trim() ? undefined : brand}
              onPick={(name) => {
                setBrand(name);
                setQuery("");
                setMessage("");
              }}
            />

            <p role="status" className={message ? "mt-2 rounded-lg bg-good-soft px-3 py-2 text-sm font-semibold text-good" : "sr-only"}>
              {message || (query.trim() ? `제품 ${found.length}개를 찾았어요` : "")}
            </p>

            {found.length === 0 ? (
              <div className="mt-2 border-y border-line py-5">
                <p className="font-bold">아직 없는 제품이에요</p>
                <p className="mt-1 text-sm text-ink-sub">지금은 위에 있는 브랜드 {brands.length}개만 다뤄요.</p>
              </div>
            ) : (
              <ul className="mt-2 max-h-96 divide-y divide-line overflow-y-auto border-y border-line">
                {found.map((product) => (
                  <PickRow
                    key={product.id}
                    product={product}
                    title={list.title}
                    picked={request[listKey].includes(product.id)}
                    alsoIn={LISTS.find(({ key }) => key !== listKey && request[key].includes(product.id))?.title}
                    onToggle={() => toggle(listKey, product)}
                  />
                ))}
              </ul>
            )}

            {LISTS.filter(({ key }) => request[key].length > 0).map(({ key, title }) => (
              <div key={key} className="mt-4">
                <h3 className="text-sm font-bold">담은 {title}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {products
                    .filter((p) => request[key].includes(p.id))
                    .map((product) => (
                      <li
                        key={product.id}
                        className="flex max-w-full items-center rounded-lg border border-line-strong bg-white pl-3 text-sm font-semibold"
                      >
                        <span className="min-w-0 truncate">
                          {product.brand} {product.name}
                        </span>
                        <button
                          type="button"
                          aria-label={`${product.brand} ${product.name}, ${title}에서 빼기`}
                          onClick={() => toggle(key, product)}
                          className="size-11 shrink-0 rounded-lg text-lg"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </section>

          <Choices
            title="향료"
            help={
              <HelpTip topic="향료" art={<ChoiceArt options={["상관없어요", "향료 있는 제품 빼기"]} picked={1} />}>
                <p>
                  향이 싫다면 <Key>빼기</Key>를 눌러요. 잘 모르면 그대로 두세요.
                </p>
              </HelpTip>
            }
          >
            {[false, true].map((avoidFragrance) => (
              <Choice
                key={String(avoidFragrance)}
                name="fragrance"
                checked={request.avoidFragrance === avoidFragrance}
                onSelect={() => onChange({ ...request, avoidFragrance })}
              >
                {avoidFragrance ? "향료 있는 제품 빼기" : "상관없어요"}
              </Choice>
            ))}
          </Choices>
        </main>

        <BottomDock>
          <div role="alert">
            {askToPick && isEmpty && (
              <p className="mb-3 rounded-lg bg-hold-soft p-3 text-sm text-hold">
                아직 담은 제품이 없어요. 위 목록에서 1개 이상 담아 주세요.
              </p>
            )}
            {askGoal && request.goals.length === 0 && (
              <p className="mb-3 rounded-lg bg-hold-soft p-3 text-sm text-hold">
                관리 목적을 1개 이상 골라 주세요. 중요한 것부터 누르면 돼요.
              </p>
            )}
            {failed && (
              <p className="mb-3 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                결과를 불러오지 못했어요. 담은 제품은 그대로 있어요.
              </p>
            )}
          </div>
          <button type="submit" disabled={isPending} className={primaryButton}>
            {isPending ? "비교하고 있어요…" : failed ? "다시 시도" : "결과 보기"}
          </button>
          {isEmpty && (
            <button type="button" disabled={isPending} onClick={submit} className={`${secondaryButton} mt-2 w-full`}>
              제품 없이 목적으로 추천받기
            </button>
          )}
        </BottomDock>
      </form>
    </AppFrame>
  );
}

type RowProps = {
  product: ProductSummary;
  title: string;
  picked: boolean;
  /** 다른 칸에도 담았으면 그 칸 이름 */
  alsoIn?: string;
  onToggle: () => void;
};

function PickRow({ product, title, picked, alsoIn, onToggle }: RowProps) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={picked}
        aria-label={`${product.brand} ${product.name}, ${title}에 담기`}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 py-4 pr-2 text-left -outline-offset-2"
      >
        <span className="min-w-0 space-y-1">
          <Brand product={product} />
          <ProductName product={product} />
          <Price product={product} />
          <IngredientNotice product={product} />
          {alsoIn && <span className="block text-xs font-bold text-brand-dark">{alsoIn}에도 담음</span>}
        </span>
        <span
          className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-sm font-bold ${
            picked ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink"
          }`}
        >
          {picked ? "담음" : "담기"}
        </span>
      </button>
    </li>
  );
}

type ChoicesProps = { id?: string; title: string; help: ReactNode; children: ReactNode };

function Choices({ id, title, help, children }: ChoicesProps) {
  return (
    <section id={id} role="group" aria-label={title}>
      <div className="flex items-center gap-1">
        <h2 className="text-lg font-extrabold">{title}</h2>
        {help}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

type ChoiceProps = { name: string; checked: boolean; onSelect: () => void; children: ReactNode };

function Choice({ name, checked, onSelect, children }: ChoiceProps) {
  return (
    <label className="relative flex min-h-11 cursor-pointer items-center rounded-lg border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink-sub hover:border-brand has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
    </label>
  );
}
