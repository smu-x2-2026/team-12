"use client";

import { useState } from "react";
import type { CheckRequest, ProductSummary } from "@/lib/check-types";
import { formatRegularPrice } from "@/lib/format";
import { searchProducts } from "@/lib/search";

type ListKey = "ownedIds" | "wantedIds";

type Props = {
  products: ProductSummary[];
  goals: string[];
  budgets: number[];
  request: CheckRequest;
  onChange: (request: CheckRequest) => void;
  onSubmit: () => void;
  isPending: boolean;
  failed: boolean;
};

const LISTS: { key: ListKey; title: string; empty: string }[] = [
  { key: "ownedIds", title: "쓰던 것", empty: "지금 쓰는 에센스나 세럼을 담아 주세요." },
  { key: "wantedIds", title: "사려는 것", empty: "비워 두면 쓰던 제품에 없거나 적은 성분이 든 제품을 찾아요." },
];

const choiceClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 px-3 has-checked:border-emerald-800 has-checked:bg-emerald-50 has-checked:font-semibold";

export function PickForm(props: Props) {
  const { products, goals, budgets, request, onChange, onSubmit, isPending, failed } = props;
  const [query, setQuery] = useState("");
  const [askToPick, setAskToPick] = useState(false);
  const found = searchProducts(products, query);
  const isEmpty = request.ownedIds.length + request.wantedIds.length === 0;

  const toggle = (key: ListKey, id: string) => {
    const ids = request[key];
    setAskToPick(false);
    onChange({ ...request, [key]: ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id] });
  };

  const brandButtons = (
    <ul className="mt-3 flex flex-wrap gap-2">
      {[...new Set(products.map((p) => p.brand))].map((brand) => (
        <li key={brand}>
          <button
            type="button"
            onClick={() => setQuery(brand)}
            className="min-h-11 rounded-lg border border-neutral-300 px-3 hover:bg-neutral-100"
          >
            {brand}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (isEmpty) setAskToPick(true);
        else onSubmit();
      }}
      className="space-y-10"
    >
      <h1 className="text-2xl font-bold">어떤 제품을 비교할까요?</h1>

      <section aria-labelledby="search-title">
        <h2 id="search-title" className="text-lg font-bold">
          <label htmlFor="search">제품 찾기</label>
        </h2>
        <input
          id="search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // 검색칸의 Enter로 결과 화면에 넘어가지 않게 한다
            if (event.key === "Enter") event.preventDefault();
          }}
          placeholder="브랜드나 제품 이름"
          autoComplete="off"
          className="mt-2 min-h-12 w-full rounded-lg border border-neutral-400 px-4 text-base"
        />
        <p role="status" className="sr-only">
          {query.trim() ? `제품 ${found.length}개를 찾았어요` : ""}
        </p>

        {!query.trim() && (
          <>
            <p className="mt-3 text-sm text-neutral-600">브랜드를 눌러도 찾을 수 있어요.</p>
            {brandButtons}
          </>
        )}

        {query.trim() && found.length === 0 && (
          <div className="mt-3 rounded-lg bg-neutral-100 p-4">
            <p className="font-semibold">아직 없는 제품이에요</p>
            <p className="mt-1 text-sm text-neutral-700">
              지금은 아래 브랜드 {new Set(products.map((p) => p.brand)).size}개만 다뤄요.
            </p>
            {brandButtons}
          </div>
        )}

        {found.length > 0 && (
          <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
            {found.map((product) => (
              <li key={product.id} className="py-4">
                <ProductLine product={product} />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {LISTS.map(({ key, title }) => {
                    const picked = request[key].includes(product.id);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={picked}
                        aria-label={`${product.brand} ${product.name}, ${title}에 담기`}
                        onClick={() => toggle(key, product.id)}
                        className="min-h-11 rounded-lg border border-emerald-800 px-2 font-semibold text-emerald-900 aria-pressed:bg-emerald-800 aria-pressed:text-white"
                      >
                        {picked ? `✓ ${title}에 담음` : `${title}에 담기`}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 sm:grid-cols-2">
        {LISTS.map(({ key, title, empty }) => (
          <section key={key} aria-label={title}>
            <h2 className="text-lg font-bold">
              {title} {request[key].length}개
            </h2>
            {request[key].length === 0 ? (
              <p className="mt-2 text-neutral-600">{empty}</p>
            ) : (
              <ul className="mt-1 divide-y divide-neutral-200">
                {products
                  .filter((p) => request[key].includes(p.id))
                  .map((product) => (
                    <li key={product.id} className="flex items-start justify-between gap-3 py-3">
                      <ProductLine product={product} />
                      <button
                        type="button"
                        aria-label={`${product.brand} ${product.name}, ${title}에서 빼기`}
                        onClick={() => toggle(key, product.id)}
                        className="min-h-11 shrink-0 rounded-lg px-3 underline underline-offset-4 hover:bg-neutral-100"
                      >
                        빼기
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <fieldset>
        <legend className="text-lg font-bold">관리 목적</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {goals.map((goal) => (
            <label key={goal} className={choiceClass}>
              <input
                type="radio"
                name="goal"
                checked={request.goal === goal}
                onChange={() => onChange({ ...request, goal })}
                className="accent-emerald-800"
              />
              {goal}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-lg font-bold">예산</legend>
        <p className="mt-1 text-sm text-neutral-600">추천받을 때만 써요. 제품 1개의 정가 기준이에요.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[...budgets, null].map((budget) => (
            <label key={budget ?? "none"} className={choiceClass}>
              <input
                type="radio"
                name="budget"
                checked={request.budget === budget}
                onChange={() => onChange({ ...request, budget })}
                className="accent-emerald-800"
              />
              {budget === null ? "제한 없음" : `${budget / 10000}만 원 이하`}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={choiceClass}>
        <input
          type="checkbox"
          checked={request.avoidFragrance}
          onChange={(event) => onChange({ ...request, avoidFragrance: event.target.checked })}
          className="size-4 accent-emerald-800"
        />
        향료가 있는 제품은 빼기
      </label>

      <div>
        <div role="alert">
          {askToPick && isEmpty && (
            <p className="mb-3 rounded-lg bg-amber-50 p-4 text-amber-950">
              아직 담은 제품이 없어요. 위에서 제품을 찾아 쓰던 것이나 사려는 것을 1개 이상 담아 주세요.
            </p>
          )}
          {failed && (
            <p className="mb-3 rounded-lg bg-red-50 p-4 text-red-950">
              결과를 불러오지 못했어요. 담은 제품은 그대로 있어요.
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-13 w-full rounded-lg bg-emerald-800 px-5 text-lg font-bold text-white hover:bg-emerald-900 disabled:bg-neutral-500"
        >
          {isPending ? "비교하고 있어요…" : failed ? "다시 시도" : "결과 보기"}
        </button>
      </div>
    </form>
  );
}

function ProductLine({ product }: { product: ProductSummary }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-neutral-600">{product.brand}</p>
      <p className="font-semibold">{product.name}</p>
      <p className="mt-1 text-sm text-neutral-700">
        {formatRegularPrice(product.price, product.priceCheckedAt)} · 전성분 {product.status}
      </p>
      {product.status === "미확인" && (
        <p className="mt-1 text-sm text-amber-900">전성분을 확인하지 못해 비교할 수 없어요</p>
      )}
    </div>
  );
}
