import { useState, type ReactNode } from "react";
import type { CheckRequest, HiddenProduct, ProductSummary } from "@/lib/check-types";
import { brandsIn, detailsIn, inKind } from "@/lib/kinds";
import { searchProducts } from "@/lib/search";
import { Icon, optionOff, optionOn, secondaryButton } from "../ui/app-frame";
import { Brand, IngredientNotice, Price, ProductName } from "../ui/product-info";
import { IngredientNames } from "../ui/ingredient-name";
import { KindTile } from "../ui/kind-tile";
import { MarketInfo } from "../ui/market-info";
import { ProductPhoto } from "../ui/product-photo";
import { BrandPicker } from "./brand-slider";
import { TAB_TITLE as LIST_TITLE } from "./pick-tabs";

export type ListKey = "ownedIds" | "wantedIds";

type Props = {
  listKey: ListKey;
  products: ProductSummary[];
  /** 보여 줄 순서대로 적은 브랜드 */
  brands: string[];
  hiddenProducts: HiddenProduct[];
  /** 제품을 찾을 때 쓰는 칸 */
  kinds: string[];
  /** 세부 종류를 보여 줄 순서 */
  detailOrder: string[];
  request: CheckRequest;
  onChange: (request: CheckRequest) => void;
  /** 검색칸 옆의 ? */
  help: ReactNode;
};

const HIDDEN_SHOWN = 3;
/** 한 번에 보여 주는 제품 수. 더 보기를 누를 때마다 이만큼 더 나온다 */
const PAGE = 20;

/** 찾은 제품을 목록에서 왜 뺐는지 알린다 */
function hiddenText(hidden: HiddenProduct[]): string {
  const names = hidden.slice(0, HIDDEN_SHOWN).map(({ brand, name }) => `${brand} ${name}`).join(", ");
  const more = hidden.length > HIDDEN_SHOWN ? ` 외 ${hidden.length - HIDDEN_SHOWN}개` : "";
  return `어떤 성분이 많이 들었는지 알 수 없어 목록에서 뺐어요: ${names}${more}`;
}

/** 목록에서 제품을 찾아 담는 단계. 쓰던 것과 사려는 것에 똑같이 쓴다 */
export function ProductStep({ listKey, products: all, brands: allBrands, hiddenProducts, kinds: allKinds, detailOrder, request, onChange, help }: Props) {
  const [query, setQuery] = useState("");
  const [pickedBrand, setBrand] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [pickedDetail, setDetail] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [shown, setShown] = useState(PAGE);

  const title = LIST_TITLE[listKey];
  const otherKey = listKey === "ownedIds" ? "wantedIds" : "ownedIds";
  const ids = request[listKey];
  // 사려는 것은 앞에서 고른 종류만 보여 준다. 쓰던 것은 모든 종류에서 담는다
  const wantedKinds = listKey === "wantedIds" ? (request.categories ?? []) : [];
  const products = wantedKinds.length > 0 ? all.filter((p) => wantedKinds.includes(p.kind)) : all;
  const kinds = allKinds.filter((name) => products.some((p) => p.kind === name));
  const searching = query.trim() !== "";
  // 향료는 새로 살 것에서만 뺀다. 쓰던 것은 향료가 있어도 담아야 비교할 수 있다
  const hidesFragrance = listKey === "wantedIds" && request.avoidFragrance;
  const available = products.filter((p) => !(hidesFragrance && p.hasFragrance));
  // 칸이 하나뿐이면 칸을 보여 주지 않고 바로 세부 종류를 고르게 한다
  const details = detailsIn(available, kinds.length === 1 ? kinds[0] : kind, detailOrder);
  // 고른 것이 목록에서 사라졌으면 고르지 않은 것으로 본다. 눌러도 제품이 없는 칸은 보여 주지 않는다
  const detail = details.some(({ name }) => name === pickedDetail) ? pickedDetail : null;
  const brands = brandsIn(available, allBrands, kind, detail);
  const brand = brands.some(({ name }) => name === pickedBrand) ? pickedBrand : null;
  const matched = searching
    ? searchProducts(products, query)
    : products.filter((p) => (brand === null || p.brand === brand) && inKind(p, kind, detail));
  const found = matched.filter((p) => !(hidesFragrance && p.hasFragrance));

  const hidden = searchProducts(hiddenProducts, query);
  const inOtherKind = searching && matched.length === 0 && searchProducts(all, query).length > 0;
  /** 하나도 못 찾았을 때 알리는 말. 있는 제품을 "없는 제품"이라고 하지 않는다 */
  const emptyNotice = () => {
    if (matched.length > 0) return { title: "향료가 있는 제품뿐이에요", text: "‘향료 있는 제품 빼기’를 끄면 볼 수 있어요." };
    if (inOtherKind) return { title: "고른 종류가 아닌 제품이에요", text: `지금은 ${wantedKinds.join(", ")}만 보여요. 뒤로 가서 종류를 바꾸면 담을 수 있어요.` };
    if (hidden.length > 0) return { title: "비교할 수 없는 제품이에요", text: hiddenText(hidden) };
    return {
      title: "아직 없는 제품이에요",
      text: searching ? `지금은 위에 있는 브랜드 ${new Set(products.map((p) => p.brand)).size}개만 다뤄요.` : "다른 종류나 브랜드를 골라 보세요.",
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
      <div className="-mr-2 flex items-center gap-1">
      <div className="relative flex-1">
        <Icon name="search" className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-ink-sub" />
        <input
          type="search"
          aria-label="제품 찾기"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setBrand(null);
            setKind(null);
            setDetail(null);
            setShown(PAGE);
            setMessage("");
          }}
          onKeyDown={(event) => {
            // 검색칸의 Enter로 다음 단계에 넘어가지 않게 한다
            if (event.key === "Enter") event.preventDefault();
          }}
          placeholder="브랜드나 제품 이름"
          autoComplete="off"
          className="min-h-12 w-full rounded-xl bg-muted pr-3 pl-11 text-base placeholder:text-sm placeholder:text-ink-sub"
        />
      </div>
      {help}
      </div>

      {kinds.length > 1 && (
        // 휴대폰에서는 두 줄로 두어 옆으로 밀지 않아도 모두 보인다
        <div role="group" aria-label="종류" className="mt-3 mb-1 grid grid-cols-4 gap-2 md:grid-cols-8">
          {[null, ...kinds].map((name) => {
            const picked = !searching && kind === name;
            return (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={picked}
                onClick={() => {
                  setKind(name);
                  setDetail(null);
                  // 이 종류에 없는 브랜드는 선택을 풀어, 나중에 저절로 다시 골라지지 않게 한다
                  if (!brandsIn(available, allBrands, name, null).some((b) => b.name === brand)) setBrand(null);
                  setShown(PAGE);
                  setQuery("");
                  setMessage("");
                }}
                className="group flex flex-col rounded-lg *:w-full"
              >
                <KindTile name={name} on={picked} size="md" />
              </button>
            );
          })}
        </div>
      )}
      {!searching && details.length > 0 && (
        <div role="group" aria-label="세부 종류" className="mt-2 flex flex-wrap gap-x-4 border-t border-line">
          {[{ name: null, count: details.reduce((sum, { count }) => sum + count, 0) }, ...details].map(({ name, count }) => (
            <button
              key={name ?? "all"}
              type="button"
              aria-pressed={detail === name}
              onClick={() => {
                setDetail(name);
                if (!brandsIn(available, allBrands, kind, name).some((b) => b.name === brand)) setBrand(null);
                setShown(PAGE);
                setMessage("");
              }}
              className={`min-h-11 border-b-2 text-[13px] ${detail === name ? "border-brand font-bold text-brand" : "border-transparent font-semibold text-ink-sub"}`}
            >
              {name ?? "전체"} <span className="text-xs font-normal">{count}</span>
            </button>
          ))}
        </div>
      )}
      <BrandPicker
        brands={brands}
        picked={searching ? undefined : brand}
        onPick={(name) => {
          setBrand(name);
          setShown(PAGE);
          setQuery("");
          setMessage("");
        }}
      />

      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="text-[13px] font-bold">제품 {found.length}개</p>
        {listKey === "wantedIds" && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold text-ink-sub">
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
      </div>

      {/* 담은 것은 아래 버튼 위에 바로 보이므로 이 글은 화면 낭독기만 읽는다 */}
      <p role="status" className="sr-only">
        {message || (searching ? `제품 ${found.length}개를 찾았어요` : "")}
      </p>

      {found.length === 0 ? (
        <div className="mt-2 border-y border-line py-5">
          <p className="font-bold">{emptyNotice().title}</p>
          <p className="mt-1 text-sm text-ink-sub">{emptyNotice().text}</p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {found.slice(0, shown).map((product) => (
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
      {found.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className={`${secondaryButton} mt-4 w-full`}>
          제품 {found.length - shown}개 더 보기
        </button>
      )}
      {found.length > 0 && hidden.length > 0 && <p className="mt-2 text-sm text-ink-sub">{hiddenText(hidden)}</p>}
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
    <li className="relative">
      <div className="flex items-center justify-between gap-3 pt-3 pr-2 pb-0.5">
        <ProductPhoto product={product} />
        <span className="min-w-0 flex-1 space-y-0.5">
          <Brand product={product} />
          <ProductName product={product} />
          <Price product={product} />
          <IngredientNotice product={product} />
          {alsoIn && <span className="block text-xs font-bold text-brand-dark">{alsoIn}에도 담음</span>}
        </span>
        {/* 누르는 자리를 줄 전체로 넓혀 어디를 눌러도 담기게 한다. 제품 이름, 사진, 성분 이름, 전성분은 그 위에 올려 저마다 따로 눌린다 */}
        <button
          type="button"
          aria-pressed={picked}
          aria-label={`${product.brand} ${product.name}, ${title}에 담기`}
          onClick={onToggle}
          className={`flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-sm after:absolute after:inset-0 after:rounded-lg active:after:bg-ink/5 ${picked ? optionOn : optionOff}`}
        >
          {picked ? "담음" : "담기"}
        </button>
      </div>
      {/* 성분 이름을 누르면 설명이 나와야 해서 담기 버튼 밖에 둔다 */}
      <div className="pr-2 pb-3 text-[13px] leading-loose">
        <span className="font-semibold text-ink-sub">주요 성분</span>{" "}
        {product.mainIngredients.length > 0 ? (
          <strong>
            <IngredientNames names={product.mainIngredients} />
          </strong>
        ) : (
          <span className="text-ink-sub">비교할 주요 성분을 찾지 못했어요</span>
        )}
        <MarketInfo product={product} />
      </div>
    </li>
  );
}
