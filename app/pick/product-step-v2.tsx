import { useState } from "react";
import type { CheckRequest, HiddenProduct, ProductSummary } from "@/lib/check-types";
import { searchProducts } from "@/lib/search";
import { Icon } from "../ui/app-frame";
import { Brand, IngredientNotice, Price, ProductName } from "../ui/product-info";
import { IngredientNames } from "../ui/ingredient-name";
import { ChipSlider } from "./brand-slider";

export type ListKey = "ownedIds" | "wantedIds";

export const LIST_TITLE = { ownedIds: "쓰던 것", wantedIds: "사려는 것" } as const;

type Props = {
  listKey: ListKey;
  products: ProductSummary[];
  hiddenProducts: HiddenProduct[];
  categories: string[];
  request: CheckRequest;
  onChange: (request: CheckRequest) => void;
};

const HIDDEN_SHOWN = 3;

/** 찾은 제품을 목록에서 왜 뺐는지 알린다 */
function hiddenText(hidden: HiddenProduct[]): string {
  const names = hidden.slice(0, HIDDEN_SHOWN).map(({ brand, name }) => `${brand} ${name}`).join(", ");
  const more = hidden.length > HIDDEN_SHOWN ? ` 외 ${hidden.length - HIDDEN_SHOWN}개` : "";
  return `어떤 성분이 많이 들었는지 알 수 없어 목록에서 뺐어요: ${names}${more}`;
}

/** 목록에서 제품을 찾아 담는 단계. 쓰던 것과 사려는 것에 똑같이 쓴다 */
export function ProductStep({ listKey, products: all, hiddenProducts, categories: allCategories, request, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const title = LIST_TITLE[listKey];
  const otherKey = listKey === "ownedIds" ? "wantedIds" : "ownedIds";
  const ids = request[listKey];
  // 사려는 것은 앞에서 고른 종류만 보여 준다. 쓰던 것은 모든 종류에서 담는다
  const kinds = listKey === "wantedIds" ? (request.categories ?? []) : [];
  const products = kinds.length > 0 ? all.filter((p) => kinds.includes(p.category)) : all;
  const categories = kinds.length > 0 ? kinds : allCategories;
  const brands = [...new Set(products.map((p) => p.brand))];
  const searching = query.trim() !== "";
  // 향료는 새로 살 것에서만 뺀다. 쓰던 것은 향료가 있어도 담아야 비교할 수 있다
  const hidesFragrance = listKey === "wantedIds" && request.avoidFragrance;
  const matched = searching
    ? searchProducts(products, query)
    : products.filter((p) => (brand === null || p.brand === brand) && (category === null || p.category === category));
  const found = matched.filter((p) => !(hidesFragrance && p.hasFragrance));

  const hidden = searchProducts(hiddenProducts, query);
  const inOtherKind = searching && matched.length === 0 && searchProducts(all, query).length > 0;
  /** 하나도 못 찾았을 때 알리는 말. 있는 제품을 "없는 제품"이라고 하지 않는다 */
  const emptyNotice = () => {
    if (matched.length > 0) return { title: "향료가 있는 제품뿐이에요", text: "‘향료 있는 제품 빼기’를 끄면 볼 수 있어요." };
    if (inOtherKind) return { title: "고른 종류가 아닌 제품이에요", text: `지금은 ${kinds.join(", ")}만 보여요. 뒤로 가서 종류를 바꾸면 담을 수 있어요.` };
    if (hidden.length > 0) return { title: "비교할 수 없는 제품이에요", text: hiddenText(hidden) };
    return {
      title: "아직 없는 제품이에요",
      text: searching ? `지금은 위에 있는 브랜드 ${brands.length}개만 다뤄요.` : "다른 종류나 브랜드를 골라 보세요.",
    };
  };

  const toggle = (product: ProductSummary) => {
    const picked = ids.includes(product.id);
    // 검색어가 남아 있으면 다음 제품 이름이 뒤에 붙어 못 찾는다
    if (!picked) setQuery("");
    setMessage(`${title}에${picked ? "서 뺐어요" : " 담았어요"}: ${product.brand} ${product.name}`);
    onChange({ ...request, [listKey]: picked ? ids.filter((id) => id !== product.id) : [...ids, product.id] });
  };

  return (
    <>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-ink-sub" />
        <input
          type="search"
          aria-label="제품 찾기"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setBrand(null);
            setCategory(null);
            setMessage("");
          }}
          onKeyDown={(event) => {
            // 검색칸의 Enter로 다음 단계에 넘어가지 않게 한다
            if (event.key === "Enter") event.preventDefault();
          }}
          placeholder="브랜드나 제품 이름"
          autoComplete="off"
          className="min-h-12 w-full rounded-lg border border-brand-line bg-brand-soft pr-3 pl-11 text-base placeholder:text-ink-sub"
        />
      </div>

      {categories.length > 1 && (
        <ChipSlider
          label="종류"
          options={categories}
          picked={searching ? undefined : category}
          onPick={(name) => {
            setCategory(name);
            setQuery("");
            setMessage("");
          }}
        />
      )}
      <ChipSlider
        label="브랜드"
        options={brands}
        picked={searching ? undefined : brand}
        onPick={(name) => {
          setBrand(name);
          setQuery("");
          setMessage("");
        }}
      />

      {listKey === "wantedIds" && (
        <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-ink-sub">
          <input
            type="checkbox"
            checked={request.avoidFragrance}
            onChange={(event) => {
              setMessage("");
              onChange({ ...request, avoidFragrance: event.target.checked });
            }}
            className="size-5 accent-brand"
          />
          향료 있는 제품 빼기
        </label>
      )}

      <p role="status" className={message ? "mt-2 rounded-lg bg-good-soft px-3 py-2 text-sm font-semibold text-good" : "sr-only"}>
        {message || (searching ? `제품 ${found.length}개를 찾았어요` : "")}
      </p>

      {found.length === 0 ? (
        <div className="mt-2 border-y border-line py-5">
          <p className="font-bold">{emptyNotice().title}</p>
          <p className="mt-1 text-sm text-ink-sub">{emptyNotice().text}</p>
        </div>
      ) : (
        <ul className="mt-2 max-h-96 divide-y divide-line overflow-y-auto border-y border-line">
          {found.map((product) => (
            <PickRow
              key={product.id}
              product={product}
              title={title}
              picked={ids.includes(product.id)}
              alsoIn={request[otherKey].includes(product.id) ? LIST_TITLE[otherKey] : undefined}
              onToggle={() => toggle(product)}
            />
          ))}
        </ul>
      )}
      {found.length > 0 && hidden.length > 0 && <p className="mt-2 text-sm text-ink-sub">{hiddenText(hidden)}</p>}

      {ids.length > 0 && (
        <div className="mt-4">
          <h2 className="text-sm font-bold">
            담은 {title} {ids.length}개
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {all
              .filter((p) => ids.includes(p.id))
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
                    onClick={() => toggle(product)}
                    className="size-11 shrink-0 rounded-lg text-lg"
                  >
                    ×
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </>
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
        className="flex w-full items-center justify-between gap-3 pt-4 pr-2 pb-1 text-left -outline-offset-2"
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
      {/* 성분 이름을 누르면 설명이 나와야 해서 담기 버튼 밖에 둔다 */}
      <div className="pr-2 pb-4 text-sm leading-loose">
        <span className="font-semibold text-ink-sub">주요 성분</span>{" "}
        {product.mainIngredients.length > 0 ? (
          <strong>
            <IngredientNames names={product.mainIngredients} />
          </strong>
        ) : (
          <span className="text-ink-sub">비교할 주요 성분을 찾지 못했어요</span>
        )}
      </div>
    </li>
  );
}
