"use client";

// 휴대폰 모형 안에 넣는 화면. 앱 화면(app/page.tsx, app/pick/)을 같은 부품과 같은 말로 다시 그린 것이다.
// 담기는 앱처럼 내 조건, 쓰던 것, 사려는 것의 세 화면이다.
// 앱 화면을 고치면 여기도 같이 고친다.

import type { ReactNode } from "react";
import type { CheckRequest, CheckResult, IngredientInfo, ProductSummary } from "@/lib/check-types";
import { countInConditions } from "@/lib/conditions";
import { Badge, BottomDock, Icon, optionOff, optionOn, OverlapMark, primaryButton, secondaryButton, TopBar } from "../ui/app-frame";
import { IngredientNames } from "../ui/ingredient-name";
import { KindTile } from "../ui/kind-tile";
import { MarketInfo } from "../ui/market-info";
import { Brand, Price, ProductName } from "../ui/product-info";
import { ProductPhoto } from "../ui/product-photo";
import { Shelf } from "../ui/shelf";
import { Conditions } from "../pick/conditions";
import { nextLabel, PickTabs, type Step } from "../pick/pick-tabs";
import { ResultLinks, SkipSheet } from "../pick/result-view-v2";
import { ResultTop } from "../pick/result-top";

const noop = () => {};

/** 칸 제목 옆의 ? */
const Help = () => (
  <span className="flex size-11 shrink-0 items-center justify-center text-ink-sub">
    <Icon name="help" className="size-6" />
  </span>
);

const countOf = (request: CheckRequest) => request.ownedIds.length + request.wantedIds.length;

export function CoverScreen() {
  return (
    <div className="flex flex-1 flex-col px-6 pb-2">
      <div className="flex flex-1 flex-col justify-center py-14">
        <OverlapMark className="mb-10 w-44" />
        <p className="text-5xl leading-[1.15] font-extrabold tracking-tight">
          성분 바탕
          <br />
          추천 서비스
        </p>
        <p className="mt-5 text-lg leading-relaxed text-ink-sub">
          쓰던 화장품과 비교해
          <br />
          필요한 것만 추천해요
        </p>
      </div>
      <span className={primaryButton}>시작하기</span>
      <span className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold text-ink-sub underline underline-offset-4">
        서비스 소개 보기
      </span>
      <p className="mt-1 text-xs leading-relaxed text-ink-sub">
        수업에서 만든 비공식 서비스예요. 공개된 전성분을 바탕으로 한 참고 정보예요. 제품 사진과 제품 정보의 저작권은 각 브랜드에 있어요.
      </p>
    </div>
  );
}

export type PickOptions = {
  products: ProductSummary[];
  categories: string[];
  goals: string[];
  maxGoals: number;
  budgets: number[];
};

/** 담기의 첫 화면. 관리 목적, 예산, 종류를 한곳에서 맞춘다 */
export function ConditionScreen({ products, request, ...options }: PickOptions & { request: CheckRequest }) {
  return (
    <>
      <PickBar request={request} current="conditions" />
      <div className="flex-1 overflow-hidden">
        <div data-demo="scroll" className="about-scroll about-scroll-quick px-5 pt-4">
          <Conditions framed {...options} request={request} onChange={noop} />
        </div>
      </div>
      <PickDock label={nextLabel("conditions", request)}>
        <p className="mb-2 text-center text-sm text-ink-sub">
          예산과 종류에 맞는 제품 <strong className="text-brand">{countInConditions(products, request)}개</strong>
        </p>
      </PickDock>
    </>
  );
}

export type Tab = "owned" | "wanted";
type PickScreenProps = {
  /** 목록에 보일 제품. 앱에는 모두 나오지만 여기서는 이번에 담을 것만 보여 준다 */
  rows: ProductSummary[];
  kinds: string[];
  request: CheckRequest;
  tab: Tab;
  /** 결과 보기를 누른 뒤 */
  pending: boolean;
};

/** 담기의 둘째, 셋째 화면. 쓰던 것과 사려는 것을 담는다 */
export function PickScreen({ rows, kinds, request, tab, pending }: PickScreenProps) {
  const isOwned = tab === "owned";
  const listKey = isOwned ? "ownedIds" : "wantedIds";
  return (
    <>
      <PickBar request={request} current={listKey} />
      <div className="flex-1 overflow-hidden">
        {/* 하나를 담으면 위로 밀어 다음 제품이 아래 버튼에 가리지 않게 한다 */}
        <div data-demo="scroll" className="about-scroll about-scroll-quick px-5 pt-4">
          <div className="-mr-2 flex items-center gap-1">
            <div className="relative flex min-h-12 flex-1 items-center rounded-xl bg-muted pr-3 pl-11 text-sm text-ink-sub">
              <Icon name="search" className="absolute top-3.5 left-3.5 size-5" />
              브랜드나 제품 이름
            </div>
            <Help />
          </div>
          <div className="mt-3 mb-1 grid grid-cols-4 gap-2">
            {[null, ...kinds].map((name) => (
              <KindTile key={name ?? "all"} name={name} on={name === null} size="md" />
            ))}
          </div>
          <PickRows rows={rows} request={request} tab={tab} />
        </div>
      </div>
      <PickDock label={pending ? "비교하고 있어요…" : nextLabel(listKey, request)} pending={pending}>
        <Shelf title={isOwned ? "쓰던 것" : "사려는 것"} products={rows.filter(({ id }) => request[listKey].includes(id))} onRemove={noop} />
      </PickDock>
    </>
  );
}

type ResultScreenProps = {
  result: CheckResult;
  request: CheckRequest;
  /** 성분 이름을 눌렀을 때 열리는 설명 창 */
  info?: { name: string; info: IngredientInfo };
  /** 안 사도 되는 것 창을 연 모습 */
  sheet?: boolean;
};

/** 결과 화면. data-demo="scroll"인 곳을 위로 밀어 아래쪽(육각형은 chart, 더 보기 링크는 more)을 보여 준다. 앱의 결과 화면과 같은 부품이고, 휴대폰 모형은 누를 수 없다 */
export function ResultScreen({ result, request, info, sheet = false }: ResultScreenProps) {
  const { goals } = request;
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
          <ResultTop result={result} request={request} help={<Help />} />
          <ResultLinks result={result} goals={goals} showChooseOne />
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
      {sheet && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40">
          <div data-demo="sheet" className="about-pop flex h-[88%] flex-col rounded-t-2xl bg-white">
            <p className="flex items-center justify-between border-b border-line px-5 py-2 text-lg font-extrabold">
              안 사도 되는 것 <span className="text-2xl font-normal">×</span>
            </p>
            <div className="min-h-0 flex-1 overflow-hidden px-5 pt-4">
              <SkipSheet result={result} goals={goals} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 앱의 작은 설명 창(app/ui/ingredient-name.tsx)과 같은 모양. 자리는 stage.tsx가 누른 이름 바로 아래로 잡는다 */
function InfoBox({ name, info }: { name: string; info: IngredientInfo }) {
  return (
    <div data-demo="info" className="about-pop absolute left-2 z-20 w-80 rounded-xl border border-line-strong bg-white p-4 shadow-lg">
      <span className="absolute top-2 right-4 text-2xl">×</span>
      <p className="text-lg font-extrabold">{name}</p>
      <p className="mt-1 font-bold">{info.goodFor.join(", ")} 관리에 써요</p>
      <p className="mt-2 leading-relaxed">{info.summary}</p>
      <p className="mt-1 py-3 text-sm font-bold">▶ 연구 내용 보기</p>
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

function PickBar({ request, current }: { request: CheckRequest; current: Step }) {
  return (
    <>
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
      <PickTabs current={current} request={request} onPick={noop} />
    </>
  );
}

function PickRows({ rows, request, tab }: { rows: ProductSummary[]; request: CheckRequest; tab: Tab }) {
  const [here, there, thereTitle] =
    tab === "owned"
      ? [request.ownedIds, request.wantedIds, "사려는 것"]
      : [request.wantedIds, request.ownedIds, "쓰던 것"];
  return (
    <ul data-demo="rows" className="mt-2 divide-y divide-line border-y border-line">
      {rows.map((product, i) => {
        const picked = here.includes(product.id);
        return (
          <li key={product.id}>
            <div className="flex items-center justify-between gap-3 pt-3 pr-2 pb-0.5">
              <ProductPhoto product={product} />
              <span className="min-w-0 flex-1 space-y-0.5">
                <Brand product={product} />
                <ProductName product={product} />
                <Price product={product} />
                {there.includes(product.id) && (
                  <span className="block text-xs font-bold text-brand-dark">{thereTitle}에도 담음</span>
                )}
              </span>
              <span
                data-demo={`row-${i}`}
                className={`flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-sm ${picked ? optionOn : optionOff}`}
              >
                {picked ? "담음" : "담기"}
              </span>
            </div>
            <div className="pr-2 pb-3 text-[13px] leading-loose">
              <span className="font-semibold text-ink-sub">주요 성분</span>{" "}
              <strong>
                <IngredientNames names={product.mainIngredients} />
              </strong>
              <MarketInfo product={product} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type PickDockProps = { label: string; pending?: boolean; children: ReactNode };

function PickDock({ label, pending = false, children }: PickDockProps) {
  return (
    <BottomDock>
      {children}
      <button type="button" disabled={pending} data-demo="submit" className={primaryButton}>
        {label}
      </button>
    </BottomDock>
  );
}
