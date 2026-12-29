"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CheckRequest, CheckResult, ProductDetail, ProductSummary, ResultCard } from "@/lib/check-types";
import { explain } from "@/lib/explain";
import { formatBudget, formatGoals, formatRegularPrice, formatWon, splitVolume } from "@/lib/format";
import { NOTE_ESTIMATED, type Comparison, type Verdict } from "@/lib/judge/overlap";
import type { GoalGap } from "@/lib/judge/recommend";
import { CartButton } from "../ui/cart";
import { Brand, IngredientNotice, Price, ProductName } from "../ui/product-info";
import { HelpTip, Key, VerdictList } from "../ui/guide";
import { IngredientName, IngredientNames } from "../ui/ingredient-name";
import { IngredientRows } from "../ui/ingredient-rows";
import { AppFrame, Badge, BottomDock, Icon, secondaryButton, TopBar } from "../ui/app-frame";

const TAG: Record<Verdict, string> = {
  추천: "text-brand",
  보류: "text-hold",
  "비교 못 함": "text-ink-sub",
  "더 확인": "text-ink-sub",
};

type Props = {
  products: ProductSummary[];
  result: CheckResult;
  request: CheckRequest;
  isSample: boolean;
  onBack: () => void;
};

export function ResultView({ products, result, request, isSample, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [tab, setTab] = useState<"result" | "owned">("result");
  const [copyMessage, setCopyMessage] = useState("");
  useEffect(() => {
    // 화면이 바뀐 것을 키보드와 화면 낭독기 사용자도 알 수 있게 한다
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const { goals } = request;
  const { cards, owned, savings, gaps, leftOut } = result;
  const held = cards.filter((card) => card.verdict === "보류");
  const others = cards.filter((card) => card.verdict !== "보류");
  // 추천끼리 모두 비슷하면 카드마다 되풀이하지 않고 맨 위에서 한 번만 알린다
  const chooseOnlyOne =
    cards.length > 1 && cards.every((card) => card.chooseOneWith.length === cards.length - 1);
  const missingKinds = (request.categories ?? []).filter((name) => !cards.some((card) => card.category === name));
  const copy = async () => {
    const done = await copyText(toText(result, goals, isSample));
    setCopyMessage(done ? "결과를 복사했어요" : "복사하지 못했어요. 화면을 캡처해 주세요.");
  };

  return (
    <AppFrame>
      <TopBar
        title="비교 결과"
        left={
          <button
            type="button"
            aria-label="담은 제품 바꾸기로 돌아가기"
            onClick={onBack}
            className="-ml-3 flex size-11 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <Icon name="back" />
          </button>
        }
        right={
          <div className="flex items-center gap-1">
            {isSample && <Badge>예시</Badge>}
            <button
              type="button"
              onClick={copy}
              className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-bold hover:bg-white/10"
            >
              <Icon name="copy" className="size-4" />
              결과 복사
            </button>
            <CartButton products={products} request={request} isSample={isSample} />
          </div>
        }
      />
      <p role="status" className={copyMessage ? "mx-5 my-3 rounded-lg bg-good-soft px-3 py-2 text-sm font-semibold text-good" : "sr-only"}>
        {copyMessage}
      </p>

      <main className="flex-1 px-5 pb-8">
        <section className={`-mx-5 px-5 pt-6 pb-1 ${result.enough ? "bg-good-soft" : "bg-brand-soft"}`}>
          <div className="flex items-start justify-between gap-2">
            <h1 ref={headingRef} tabIndex={-1} className="text-3xl leading-snug font-extrabold tracking-tight outline-none">
              {result.headline}
            </h1>
            <HelpTip topic="결과 읽는 법">
              <VerdictList />
              <p>
                <Key>파란 성분 이름</Key>을 누르면 무엇에 좋은지 나와요.
              </p>
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">어떻게 비교했나요?</summary>
                <p className="text-sm">
                  전성분의 앞쪽에 적힌 주요 성분끼리 비교했어요. {result.lowDoseNames.join(", ")}은 적은 양으로도 쓰는
                  성분이라 어디에 적혀 있든 비교했어요.
                </p>
              </details>
            </HelpTip>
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
            {result.sunscreenCount > 1 && (
              <p>
                선크림이 {result.sunscreenCount}개예요. 모두 살 필요 없이 <strong className="text-ink">하나만 고르세요.</strong>
              </p>
            )}
            {result.mode === "추천" && result.enough && (
              <div>
                {goals.length === 1
                  ? `‘${goals[0]}’ 관련 성분이 쓰던 제품에 이미 있어요: `
                  : `고른 목적 ${goals.length}개와 관련된 성분이 모두 쓰던 제품에 이미 있어요: `}
                <strong className="text-ink">
                  <IngredientNames names={result.alreadyOwned} />
                </strong>
              </div>
            )}
            {leftOut.length > 0 && (
              <div>
                <p>담은 제품 중 {leftOut.length}개는 추천에서 뺐어요.</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                  {leftOut.map(({ name, reason }) => (
                    <li key={name}>
                      {name}: {reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {gaps
              // 목적이 하나인데 못 찾은 것은 제목에서 이미 알렸다
              .filter((gap) => goals.length > 1 || gap.why === "이미 있음")
              .map((gap) => (
                <GapLine key={gap.goal} gap={gap} showRank={goals.length > 1} />
              ))}
            {result.mode === "추천" && cards.length > 0 && missingKinds.length > 0 && (
              <p>{missingKinds.join(", ")}에는 추천할 제품이 없어요. {owned.length > 0 && "쓰던 제품과 성분이 겹치거나 "}조건에 맞지 않아요.</p>
            )}
            {result.mode === "추천" && !result.enough && cards.length === 0 && (
              <p>관리 목적, 예산, 종류를 바꿔 다시 찾아볼 수 있어요.</p>
            )}
          </div>
          <Summary result={result} request={request} />
        </section>

        {owned.length > 0 && (
          <div role="group" aria-label="볼 내용" className="mt-3 grid grid-cols-2 border-b border-line">
            {(["result", "owned"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
                className="-mb-px min-h-11 border-b-2 border-transparent text-sm font-bold text-ink-sub aria-pressed:border-brand aria-pressed:text-brand-dark"
              >
                {key === "result" ? "비교 결과" : `쓰던 제품 성분 ${owned.length}개`}
              </button>
            ))}
          </div>
        )}

        {tab === "owned" ? (
          <ul className="divide-y divide-line">
            {owned.map((product) => (
              <li key={product.id} className="py-6">
                <ProductHead product={product} tag="쓰던 것" tagClass="text-ink-sub" />
                <Ingredients product={product} />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <Needless result={result} heldCount={held.length} />
            {/* 담은 제품을 왜 보류했는지가 가장 궁금하므로, 다른 제품을 권하기 전에 보여 준다 */}
            {[others, held].map(
              (group) =>
                group.length > 0 && (
                  <ul key={group === held ? "held" : "others"} id={group === held ? "held" : undefined} className="scroll-mt-14 divide-y divide-line border-b border-line last:border-b-0">
                    {group.map((card) => (
                      <Card key={card.id} card={card} goals={goals} hasOwned={owned.length > 0} showChooseOne={!chooseOnlyOne} />
                    ))}
                  </ul>
                ),
            )}
            <Switches items={result.switches} />
            <Extras items={result.extras} enough={result.enough} />
          </>
        )}
        <section className="mt-6 border-t border-line pt-5">
          <h2 className="font-bold">결과가 잘 이해되지 않나요?</h2>
          <Link href="/help" className={`${secondaryButton} mt-2`}>
            사용법 보기
          </Link>
        </section>
      </main>

      <BottomDock>
        <button type="button" onClick={onBack} className={`${secondaryButton} w-full`}>
          담은 제품 바꾸기
        </button>
        <p className="mt-2 text-xs leading-relaxed text-ink-sub">
          공개된 전성분을 비교한 참고 정보이고, 제품의 효과를 뜻하지 않아요. 피부에 이상 반응이 이어지면 사용을 멈추고
          피부과에서 상담하세요.
        </p>
      </BottomDock>
    </AppFrame>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 새 복사 기능을 막아 둔 브라우저에서는 예전 방법으로 복사한다
    const focused = document.activeElement;
    const area = document.createElement("textarea");
    area.value = text;
    area.className = "fixed top-0 opacity-0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    return done;
  }
}

/** 복사해서 붙여 넣을 글 */
function toText(result: CheckResult, goals: string[], isSample: boolean): string {
  const { savings } = result;
  return [
    `[성분 바탕 추천 서비스${isSample ? " · 예시" : ""}]`,
    result.headline,
    `관리 목적: ${formatGoals(goals)}`,
    ...result.cards.map((card) => {
      const { kindNote } = explain(card, goals, result.owned.length > 0);
      return `- ${card.verdict}: ${card.brand} ${card.name} (${formatWon(card.price)}) ${card.reason}${kindNote ? `. ${kindNote}` : ""}`;
    }),
    ...(result.ownedIngredients.length > 0 ? [`이미 쓰고 있는 성분: ${result.ownedIngredients.map(({ name }) => name).join(", ")}`] : []),
    ...result.switches.map((s) => `- 갈아탄다면: ${s.insteadOf.brand} ${s.insteadOf.name} 대신 ${s.brand} ${s.name} (${formatWon(s.price)})`),
    ...result.extras.map((extra) => `- ${extrasTitle(result.enough)}: ${extra.brand} ${extra.name} (${formatWon(extra.price)})`),
    ...(result.needless.length > 0 ? [`사지 않아도 되는 제품: ${result.needless.length}개`] : []),
    ...(savings ? [`아낄 수 있는 금액: ${formatWon(savings.amount)} (정가 기준)`] : []),
    "공개된 전성분을 비교한 참고 정보예요.",
  ].join("\n");
}

/** 맨 위 요약. "더 살 것: 충분해요"처럼 항목을 먼저, 답을 나중에 쓴다 */
function Summary({ result, request }: { result: CheckResult; request: CheckRequest }) {
  const { savings, cards, enough, otherKind, mode } = result;
  const count = (verdict: Verdict) => cards.filter((card) => card.verdict === verdict).length;
  const held = count("보류");
  const rows = [
    enough
      ? { label: "더 살 것", value: otherKind ? "없는 종류만" : "충분해요", color: "text-good" }
      : {
          label: "비교 결과",
          value: `추천 ${count("추천")}개${held > 0 ? `, 보류 ${held}개` : ""}`,
          color: "text-brand-dark",
        },
    { label: "관리 목적", value: request.goals.length === 1 ? request.goals[0] : request.goals.map((goal, i) => `${i + 1}순위 ${goal}`).join("\n"), color: "text-ink" },
    ...(mode === "추천" && request.categories?.length ? [{ label: "사고 싶은 종류", value: request.categories.join(", "), color: "text-ink" }] : []),
    ...(mode === "추천" ? [{ label: "예산", value: formatBudget(request.budget), color: "text-ink" }] : []),
    ...(savings ? [{ label: "아낄 돈(정가 기준)", value: formatWon(savings.amount), color: "text-good" }] : []),
  ];
  return (
    <div className="mt-5 border-t border-navy/15 py-3">
      <dl>
        {rows.map(({ label, value, color }) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
            <dt className="shrink-0 text-ink-sub">{label}</dt>
            <dd className={`text-right font-extrabold whitespace-pre-line ${color}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {savings && savings.unknownPriceCount > 0 && (
        <p className="mt-1 text-right text-xs text-ink-sub">
          가격을 모르는 제품 {savings.unknownPriceCount}개는 뺐어요
        </p>
      )}
    </div>
  );
}

/** 비교를 막은 것이 이 제품이 아니라 쓰던 제품일 때 이름을 알린다 */
function BlockedBy({ card }: { card: ResultCard }) {
  const others = card.blockedBy.filter((name) => name !== `${card.brand} ${card.name}`);
  if (others.length === 0) return null;
  return <p className="mt-1 text-sm text-ink-sub">확인이 필요한 쓰던 제품: {others.join(", ")}</p>;
}

/** 추천한 제품이 채워 주지 못한 목적을 알린다 */
function GapLine({ gap, showRank }: { gap: GoalGap; showRank: boolean }) {
  const name = `${showRank ? `${gap.rank}순위 ` : ""}‘${gap.goal}’`;
  if (gap.why === "이미 있음") {
    return (
      <div>
        {name} 관련 성분이 쓰던 제품에 이미 있어요:{" "}
        <strong className="text-ink">
          <IngredientNames names={gap.owned} />
        </strong>
      </div>
    );
  }
  return (
    <p>
      {gap.why === "찾지 못함"
        ? `${name}에 맞는 제품은 찾지 못했어요.`
        : `${name} 관련 제품은 순위에서 밀려 보이지 않아요. 순위를 바꾸면 볼 수 있어요.`}
    </p>
  );
}

/** 쓰던 제품이 있어 사지 않아도 되는 성분과 제품. 우리 앱이 가장 잘하는 일이라 추천보다 먼저 보여 준다 */
export function Needless({ result, heldCount }: { result: CheckResult; heldCount: number }) {
  const { ownedIngredients, needless, owned, cards, extras, switches } = result;
  // 보여 줄 제품 카드가 있으면 카드가 밀려나지 않게 짧게 줄인다
  const short = cards.length + extras.length + switches.length > 0;
  if (owned.length === 0) return null;
  const overlapping = needless.filter(({ why }) => why !== "목적과 다름");
  const offGoal = needless.filter(({ why }) => why === "목적과 다름");
  return (
    <section aria-labelledby="needless-title" className="mt-5 rounded-xl border border-hold-line bg-hold-soft px-4 pt-4 pb-2">
      <h2 id="needless-title" className="text-xl font-extrabold text-hold">
        이런 건 안 사도 돼요
      </h2>
      {heldCount > 0 && (
        <p className="mt-2">
          사려는 것 중 <strong>{heldCount}개</strong>를 보류했어요.{" "}
          {/* 주소 뒤에 #을 붙이면 고르던 창으로 돌아가 버리므로 화면만 내린다 */}
          <button
            type="button"
            onClick={() => document.getElementById("held")?.scrollIntoView()}
            className="min-h-11 font-bold text-brand-dark"
          >
            이유 보기
          </button>
        </p>
      )}
      <h3 className="mt-3 font-bold">이 성분 때문이라면 안 사도 돼요</h3>
      <p className="text-sm text-ink-sub">
        {ownedIngredients.length > 0
          ? "쓰던 제품에 이미 있는 성분이에요."
          : "쓰던 제품에서 비교할 주요 성분을 찾지 못했어요."}
      </p>
      {short ? (
        // 성분 설명 창이 칸(div)이라 문단(p) 안에 넣을 수 없다
        <div className="mt-2 leading-loose font-bold">
          <IngredientNames names={ownedIngredients.map(({ name }) => name)} />
        </div>
      ) : (
        <ul className="mt-1 divide-y divide-hold-line">
          {ownedIngredients.map(({ name, products }) => (
            <li key={name} className="py-2.5">
              <span className="font-bold">
                <IngredientName name={name} />
              </span>
              {owned.length > 1 && <span className="mt-1 block text-sm text-ink-sub">{products.join(", ")}</span>}
            </li>
          ))}
        </ul>
      )}
      <NeedlessList title="쓰던 제품과 겹치는 제품" items={overlapping} folded={short} />
      <NeedlessList title="고른 목적과 맞지 않는 제품" items={offGoal} folded={short} />
    </section>
  );
}

/** 갈아탈지 정할 때 가장 먼저 볼 한 줄 */
function switchSummary({ added, lost }: CheckResult["switches"][number]): string {
  if (lost.length === 0) {
    return added.length > 0
      ? "지금 쓰는 주요 성분과 같거나 비슷한 성분이 모두 있고, 새 성분이 더해져요."
      : "지금 쓰는 것과 주요 성분이 비슷해요. 가격과 용량을 보고 고르세요.";
  }
  return added.length > 0 ? "새 성분이 더해지는 대신 빠지는 성분이 있어요." : "빠지는 성분이 있어요.";
}

/** 용량이 다르면 정가만 견주어 싸다고 할 수 없으므로 함께 적는다 */
function priceChange(from: ProductSummary, to: ProductSummary): string {
  const [a, b] = [splitVolume(from.name).volume, splitVolume(to.name).volume];
  const volume = a && b && a !== b ? ` 용량은 ${a} → ${b}로 달라요.` : "";
  if (from.price === null || to.price === null) return `가격을 몰라 견주지 못했어요.${volume}`;
  const gap = to.price - from.price;
  const price = gap === 0 ? "정가가 같아요." : `정가가 ${formatWon(Math.abs(gap))} ${gap > 0 ? "더 비싸요" : "더 싸요"}.`;
  return price + volume;
}

/** 충분해도 갈아타려는 사람에게 보여 준다. 고르는 것을 도우려고 바꾸면 달라지는 것을 나란히 적는다 */
export function Switches({ items }: { items: CheckResult["switches"] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="switch-title" className="mt-5 rounded-xl border border-brand-line bg-brand-soft px-4 pt-4 pb-1">
      <h2 id="switch-title" className="text-xl font-extrabold text-brand-dark">
        갈아타고 싶다면
      </h2>
      <p className="mt-1 text-sm text-ink-sub">바꿔도 고른 목적과 관련된 성분은 남아요. 지금 것을 다 쓰고 바꿔도 늦지 않아요.</p>
      <ul className="mt-1 divide-y divide-brand-line">
        {items.map((product) => {
          const { id, insteadOf, kept, added, lost, wanted } = product;
          const rows = [
            { title: "그대로", names: kept, color: "" },
            { title: "더해져요", names: added, color: "text-brand-dark" },
            { title: "빠져요", names: lost, color: "text-hold" },
          ];
          return (
            <li key={id} className="py-4">
              <p className="text-sm text-ink-sub">
                지금 쓰는 <strong className="text-ink">{insteadOf.brand} {insteadOf.name}</strong> 대신
              </p>
              <h3 className="mt-2 space-y-1">
                <Brand product={product} />
                <ProductName product={product} />
              </h3>
              <div className="mt-1">
                <Price product={product} />
              </div>
              {wanted && <p className="mt-1 text-sm font-bold text-brand-dark">사려는 것에 담은 제품이에요</p>}
              <p className="mt-2 font-bold">{switchSummary(product)}</p>
              <dl className="mt-2 divide-y divide-brand-line border-y border-brand-line bg-white px-3 text-sm">
                {rows.map(({ title, names, color }) => (
                  <div key={title} className="flex gap-3 py-2.5">
                    <dt className={`w-16 shrink-0 font-bold ${color}`}>{title}</dt>
                    <dd className="min-w-0 leading-loose font-semibold wrap-anywhere">
                      {names.length > 0 ? <IngredientNames names={names} /> : <span className="text-ink-sub">없음</span>}
                    </dd>
                  </div>
                ))}
                <div className="flex gap-3 py-2.5">
                  <dt className="w-16 shrink-0 font-bold">가격</dt>
                  <dd className="min-w-0">{priceChange(insteadOf, product)}</dd>
                </div>
              </dl>
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-brand-dark">근거 보기</summary>
                <Ingredients product={product} />
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const extrasTitle = (enough: boolean) => (enough ? "그래도 하나 더 산다면" : "고른 목적에 맞는 걸 찾는다면");

/** 추천할 것이 없을 때만 나온다. 결론이 "충분해요"면 꼭 필요한 것은 아니라고 먼저 말한다 */
export function Extras({ items, enough }: { items: CheckResult["extras"]; enough: boolean }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="extras-title" className="mt-5 rounded-xl border border-brand-line bg-white px-4 pt-4 pb-1">
      <h2 id="extras-title" className="text-xl font-extrabold text-brand-dark">
        {extrasTitle(enough)}
      </h2>
      <p className="mt-1 text-sm text-ink-sub">
        {enough ? "꼭 필요하진 않아요. 고른 목적에 그나마 맞는 제품이에요." : "담은 제품 대신 볼 만한, 고른 목적과 관련된 성분이 있는 제품이에요."}
      </p>
      <ul className="mt-1 divide-y divide-line">
        {items.map((product) => {
          const { id, category, added, related, newKind } = product;
          return (
            <li key={id} className="py-4">
              <h3 className="space-y-1">
                <Brand product={product} />
                <ProductName product={product} />
              </h3>
              <div className="mt-1 mb-2">
                <Price product={product} />
              </div>
              {added.length > 0 && <IngredientRows names={added} label="새로 더해짐" tone="new" />}
              {related.length > 0 && (
                <div className={added.length > 0 ? "-mt-px" : ""}>
                  <IngredientRows names={related} label="쓰던 것과 비슷" tone="have" />
                </div>
              )}
              {newKind && <p className="mt-2 text-sm font-semibold">쓰던 것에 없는 종류예요: {category}</p>}
              <details className="mt-1">
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-brand-dark">근거 보기</summary>
                <Ingredients product={product} />
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const NEEDLESS_SHOWN = 3;

type NeedlessListProps = { title: string; items: CheckResult["needless"]; folded: boolean };

/** folded면 제목만 보이고, 눌러야 제품이 나온다 */
function NeedlessList({ title, items, folded }: NeedlessListProps) {
  const [showAll, setShowAll] = useState(false);
  if (items.length === 0) return null;
  const shown = showAll ? items : items.slice(0, NEEDLESS_SHOWN);
  return (
    <details open={!folded} className="mt-1">
      <summary className="min-h-11 cursor-pointer py-3 font-bold">
        {title} {items.length}개
      </summary>
      <ul className="mt-1 divide-y divide-hold-line">
        {shown.map((product) => (
          <li key={product.id} className="space-y-1 py-3">
            <Brand product={product} />
            <ProductName product={product} />
            <Price product={product} />
            {product.why === "같은 처방" && <p className="text-sm font-bold text-hold">쓰던 것과 처방이 같아요</p>}
            {product.why === "겹침" && (
              <p className="text-sm">
                <strong className="text-hold">겹침</strong> {product.ingredients.join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
      {items.length > NEEDLESS_SHOWN && (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
          className="min-h-11 w-full text-sm font-bold text-hold underline underline-offset-4"
        >
          {showAll ? "접기" : `나머지 ${items.length - NEEDLESS_SHOWN}개도 보기`}
        </button>
      )}
    </details>
  );
}

/** 이미 있는 성분과 새로 더해지는 성분. 이름만 보여 주고, 무엇에 좋은지는 이름을 누르면 나온다 */
function CompareTable({ comparison, hasOwned }: { comparison: Comparison; hasOwned: boolean }) {
  const columns = [
    ...(hasOwned ? [{ title: "이미 있어요", items: comparison.owned, line: "border-line-strong", color: "" }] : []),
    {
      title: hasOwned ? "새로 더해져요" : "이 제품의 주요 성분",
      items: comparison.added,
      line: "border-brand",
      color: "text-brand-dark",
    },
  ];
  return (
    <div className={`mt-2 mb-5 grid gap-5 ${hasOwned ? "grid-cols-2" : ""}`}>
      {columns.map(({ title, items, line, color }) => (
        <section key={title}>
          <h3 className={`border-b-2 pb-2 text-sm font-bold ${line} ${color}`}>{title}</h3>
          {items.length === 0 && <p className="mt-2 text-sm text-ink-sub">없음</p>}
          <ul className="mt-3 space-y-3">
            {items.map(({ label, ingredients }) => (
              <li key={label} className="font-semibold wrap-anywhere">
                <IngredientNames names={ingredients} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** 성분마다 어떻게 비교했는지. 근거 보기를 눌러야 나온다 */
function comparisonNotes({ owned, added }: Comparison): string[] {
  return [
    ...owned
      .filter((o) => o.inThisProduct.length > 0)
      .map((o) =>
        o.inThisProduct.every((name) => o.ingredients.includes(name))
          ? `${o.inThisProduct.join(", ")}: 쓰던 제품과 이 제품에 모두 있어요`
          : `${o.inThisProduct.join(", ")}: 쓰던 제품의 ${o.ingredients.join(", ")}과(와) 비슷한 성분이에요`,
      ),
    ...added.flatMap(({ ingredients, forGoals, ownedElsewhere }) => [
      ...(forGoals.length > 0 ? [`${ingredients.join(", ")}: ${forGoals.join(", ")} 관련`] : []),
      ...(ownedElsewhere
        ? [
            ownedElsewhere === "1% 이하"
              ? `${ingredients.join(", ")}: 비슷한 성분이 쓰던 제품에도 조금 있어요(1% 이하로 보임)`
              : `${ingredients.join(", ")}: 비슷한 성분이 쓰던 제품에도 있지만 얼마나인지 몰라요`,
          ]
        : []),
    ]),
  ];
}

function ProductHead({ product, tag, tagClass }: { product: ProductDetail; tag: string; tagClass: string }) {
  return (
    <>
      <p className={`text-lg font-extrabold ${tagClass}`}>{tag}</p>
      <h2 className="mt-3 space-y-1">
        <Brand product={product} />
        <ProductName product={product} />
      </h2>
      <div className="mt-1 space-y-1">
        <Price product={product} />
        <IngredientNotice product={product} />
      </div>
    </>
  );
}

/** 대충 봐도 알 수 있게, 이유가 되는 성분을 제품 이름 바로 밑에 크게 보여 준다 */
function Why({ card, goals, hasOwned }: { card: ResultCard; goals: string[]; hasOwned: boolean }) {
  const { title, ingredients, byGoal, text, kindNote } = explain(card, goals, hasOwned);
  if (ingredients.length === 0) {
    return (
      <div className="mt-3">
        <p className="text-lg font-extrabold">{title}</p>
        <p className="mt-1 text-sm">{text}</p>
      </div>
    );
  }
  const row =
    card.verdict === "보류"
      ? ({ label: "이미 있음", tone: "have" } as const)
      : ({ label: hasOwned ? "새로 더해짐" : "들어 있음", tone: "new" } as const);
  return (
    <div className="mt-3">
      <p className="text-sm font-bold">{title}</p>
      {byGoal.length > 0 ? (
        <ul className="mt-1.5 space-y-2">
          {byGoal.map(({ rank, goal, ingredients: names }) => (
            <li key={goal}>
              <p className="mb-1 text-sm text-ink-sub">
                {rank}순위 {goal}
              </p>
              <IngredientRows names={names} {...row} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-1.5">
          <IngredientRows names={ingredients} {...row} />
        </div>
      )}
      <p className="mt-2">{text}</p>
      {kindNote && <p className="mt-2 rounded-lg bg-brand-soft px-3 py-2 font-bold text-brand-dark">{kindNote}</p>}
    </div>
  );
}

/** 쓰던 제품과 함께 쓸 때의 성분 조합. 누르면 연구 내용이 나온다 */
function Combinations({ items }: { items: ResultCard["combinations"] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-sm font-bold">쓰던 제품과 함께 쓸 때</p>
      <ul className="mt-1.5 divide-y divide-line border-y border-line">
        {items.map(({ kind, owned, added, summary, limit, sources }) => (
          <li key={owned + added}>
            <p className="pt-3 font-bold">
              <IngredientName name={owned} /> + <IngredientName name={added} />
            </p>
            <details>
              <summary
                className={`min-h-11 cursor-pointer py-3 text-sm font-bold ${kind === "알아 둘 점" ? "text-hold" : "text-ink"}`}
              >
                {kind} 보기
              </summary>
              <p className="text-sm">{summary}</p>
              <p className="mt-1 text-sm text-ink-sub">{limit}</p>
              <p className="flex flex-wrap gap-x-4 pb-1">
                {sources.map((url, i) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center text-sm font-bold text-brand-dark underline underline-offset-4"
                  >
                    출처{sources.length > 1 && ` ${i + 1}`}(새 창)
                  </a>
                ))}
              </p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

type CardProps = { card: ResultCard; goals: string[]; hasOwned: boolean; showChooseOne: boolean };

function Card({ card, goals, hasOwned, showChooseOne }: CardProps) {
  // 순서로 추정했다는 말은 근거 보기의 "많이 든 성분"에 적혀 있다
  const notes = card.notes.filter((note) => note !== NOTE_ESTIMATED || card.ingredients.front.length === 0);
  return (
    <li className="py-6">
      <ProductHead product={card} tag={card.verdict} tagClass={TAG[card.verdict]} />
      <Why card={card} goals={goals} hasOwned={hasOwned} />
      <BlockedBy card={card} />
      <Combinations items={card.combinations} />
      {showChooseOne && card.chooseOneWith.length > 0 && (
        <p className="mt-2 text-sm font-semibold">
          ‘{card.chooseOneWith.join("’, ‘")}’ 제품과 역할이 겹치니 하나만 고르세요.
        </p>
      )}
      {notes.map((note) => (
        <p key={note} className="mt-2 text-sm text-ink-sub">
          {note}
        </p>
      ))}
      {card.status !== "미확인" && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-brand-dark">근거 보기</summary>
          {card.comparison && <CompareTable comparison={card.comparison} hasOwned={hasOwned} />}
          <Ingredients product={card} reason={card.reason} notes={card.comparison ? comparisonNotes(card.comparison) : []} />
        </details>
      )}
    </li>
  );
}

function Ingredients({ product, reason, notes = [] }: { product: ProductDetail; reason?: string; notes?: string[] }) {
  const { front, frontEstimated, low, separate, unknownCount, notInDictionaryCount } = product.ingredients;
  // 모른다는 안내는 제품 이름 밑에 이미 있다
  if (product.status === "미확인") return null;
  return (
    <dl className="mt-3 space-y-3 text-sm leading-relaxed">
      {reason && <Row title="판단한 이유">{reason}</Row>}
      {notes.length > 0 && (
        <Row title="성분 비교">
          {notes.map((note) => (
            <span key={note} className="block">
              {note}
            </span>
          ))}
        </Row>
      )}
      {front.length > 0 && (
        <Row title={frontEstimated ? "많이 든 성분(적힌 순서로 추정)" : "많이 든 성분"}>
          <IngredientNames names={front} />
        </Row>
      )}
      {separate.length > 0 && <Row title="향료와 착색제">{separate.join(", ")}</Row>}
      {low.length + unknownCount + notInDictionaryCount > 0 && (
        <OtherIngredients low={low} unknownCount={unknownCount} notInDictionaryCount={notInDictionaryCount} />
      )}
      <Row title="가격">{formatRegularPrice(product.price, product.priceCheckedAt)}</Row>
      {product.source && (
        <Row title="전성분 출처">
          <a
            href={product.source.url}
            target="_blank"
            rel="noreferrer"
            className="text-brand-dark underline underline-offset-4"
          >
            {product.source.type} 페이지(새 창)
          </a>{" "}
          · {product.source.checkedAt} 확인 · 포장과는 아직 대조하지 않았어요
        </Row>
      )}
    </dl>
  );
}

type OtherProps = Pick<ProductDetail["ingredients"], "low" | "unknownCount" | "notInDictionaryCount">;

/** 이름이 길게 이어져 읽기 어려운 성분은 접어 두고, 확대하기를 눌러야 보여 준다 */
function OtherIngredients({ low, unknownCount, notInDictionaryCount }: OtherProps) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <dt className="flex items-center justify-between gap-3 font-semibold">
        기타 성분{low.length > 0 && ` ${low.length}개`}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "기타 성분 접기" : "기타 성분 확대하기"}
          onClick={() => setOpen(!open)}
          className="min-h-11 shrink-0 rounded-lg border border-line-strong bg-white px-3.5 font-bold text-brand-dark hover:border-brand"
        >
          {open ? "접기" : "확대하기"}
        </button>
      </dt>
      {open && (
        <dd className="mt-2 space-y-2 wrap-anywhere">
          {low.length > 0 && (
            <>
              <p className="text-ink-sub">1% 이하로 조금 든 것으로 보이는 성분이에요.</p>
              <p>{low.join(", ")}</p>
            </>
          )}
          {unknownCount > 0 && <p className="text-ink-sub">얼마나 들었는지 모르는 성분이 {unknownCount}개 있어요.</p>}
          {notInDictionaryCount > 0 && (
            <p className="text-ink-sub">우리 사전에 없는 성분 {notInDictionaryCount}개는 비교하지 않았어요.</p>
          )}
        </dd>
      )}
    </div>
  );
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-semibold">{title}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}
