"use client";

import { useState, type Ref } from "react";
import type { CheckRequest, CheckResult, GraphPick, ProductSummary } from "@/lib/check-types";
import { formatBudget, formatGoals } from "@/lib/format";
import { groupByKind } from "@/lib/kinds";
import { resultTitle } from "@/lib/explain";
import { IngredientNames } from "../ui/ingredient-name";
import { Brand, IngredientNotice, Price, ProductName } from "../ui/product-info";
import { ProductLink } from "../ui/product-link";
import { ProductPhoto } from "../ui/product-photo";
import { Radar } from "../ui/radar";
import { optionOff, optionOn } from "../ui/app-frame";
import { KindHeading } from "./kind-heading";

type Props = {
  result: CheckResult;
  request: CheckRequest;
  titleRef?: Ref<HTMLHeadingElement>;
  /** 제목 오른쪽에 놓을 도움말 */
  help?: React.ReactNode;
};

/** 결과의 맨 위. 추천 제품을 바로 보여 주고, 고른 제품을 내 화장품과 육각형으로 견준다 */
export function ResultTop({ result, request, titleRef, help }: Props) {
  const { graph, mode } = result;
  const products = new Map<string, ProductSummary>([...result.cards, ...result.extras, ...result.switches].map((p) => [p.id, p]));
  // 종류별로 나눠 보여 준다. 제품이 없는 종류는 묶음이 생기지 않는다
  const groups = groupByKind(graph.picks.map(({ id }) => products.get(id) as ProductSummary));
  const [pickedId, setPickedId] = useState(graph.picks[0]?.id);
  const picked = graph.picks.find(({ id }) => id === pickedId);
  const conditions = [
    formatGoals(request.goals),
    ...(mode === "추천" && request.categories?.length ? [request.categories.join(", ")] : []),
    ...(mode === "추천" && request.budget !== null ? [formatBudget(request.budget)] : []),
  ];

  return (
    <section className="pt-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 ref={titleRef} tabIndex={-1} className="text-2xl leading-snug font-extrabold tracking-tight outline-none">
            {resultTitle(result)}
          </h1>
          <p className="mt-1 text-sm text-ink-sub">{conditions.join(" / ")}</p>
        </div>
        {help}
      </div>

      {picked && (
        <>
          {groups.map(({ kind, items }) => (
            <div key={kind} data-kind={kind} className="mt-5">
              <KindHeading kind={kind} count={items.length} />
              <ul className="divide-y divide-line border-y border-line">
                {items.map((product) => (
                  <PickedRow
                    key={product.id}
                    product={product}
                    on={product.id === pickedId}
                    onPick={graph.picks.length > 1 ? () => setPickedId(product.id) : undefined}
                  />
                ))}
              </ul>
            </div>
          ))}
          <div data-demo="chart" className="pt-7">
            <Point pick={picked} hasMine={graph.mine !== null} total={graph.goals.length} />
            <div className="mt-4">
              <Radar goals={graph.goals} product={picked.levels} mine={graph.mine} />
            </div>
            {picked.added.length > 0 && (
              <div data-demo="added" className="mt-4 leading-loose">
                <span className="mr-1 text-sm text-ink-sub">{graph.mine ? "더해지는 성분" : "주요 성분"}</span>{" "}
                <strong>
                  <IngredientNames names={picked.added} />
                </strong>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** 육각형에서 무엇을 보면 되는지. 점수가 아니라 내 화장품보다 성분이 더 있는 목적의 수다 */
function Point({ pick, hasMine, total }: { pick: GraphPick; hasMine: boolean; total: number }) {
  const { gained, newKind } = pick;
  if (gained.length === 0) {
    return (
      <p className="text-center text-lg font-bold">
        {newKind ? "성분은 비슷하고 종류가 달라요" : "내 화장품과 비슷해요"}
      </p>
    );
  }
  return (
    <div role="status" className="text-center">
      <p className="text-3xl font-extrabold">
        {!hasMine && <span className="text-2xl">{total}가지 중 </span>}
        <span className="text-brand tabular-nums">{gained.length}</span>
        <span className="text-2xl">{hasMine ? "곳을 채워요" : "가지"}</span>
      </p>
      <p className="mt-1 break-keep">
        {gained.join(", ")} 성분이 {hasMine ? "더 있어요" : "들어 있어요"}
      </p>
    </div>
  );
}

function PickedRow({ product, on, onPick }: { product: ProductSummary; on: boolean; onPick?: () => void }) {
  return (
    <li className="relative flex items-center gap-3 py-3">
      <ProductPhoto product={product} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <Brand product={product} />
        <ProductName product={product} />
        <Price product={product} />
        <IngredientNotice product={product} />
        <ProductLink product={product} />
      </div>
      {/* 담기 목록처럼 줄 어디를 눌러도 아래 육각형이 이 제품으로 바뀐다 */}
      {onPick && (
        <button
          type="button"
          aria-pressed={on}
          aria-label={`${product.brand} ${product.name}, 내 화장품과 비교`}
          onClick={onPick}
          className={`shrink-0 rounded-lg border px-3 py-2 text-sm after:absolute after:inset-0 after:rounded-lg active:after:bg-ink/5 ${on ? optionOn : optionOff}`}
        >
          {on ? "비교 중" : "비교"}
        </button>
      )}
    </li>
  );
}
