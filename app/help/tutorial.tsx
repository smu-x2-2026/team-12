"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { CheckResult, ProductSummary, ResultCard } from "@/lib/check-types";
import { explain } from "@/lib/explain";
import { formatWon } from "@/lib/format";
import type { Verdict } from "@/lib/judge/overlap";
import { runCheck } from "../pick/actions";
import { AppFrame, BackLink, BarLink, BottomDock, primaryButton, secondaryButton, TopBar } from "../ui/app-frame";
import { GoalPicker } from "../ui/goal-picker";
import { IngredientRows } from "../ui/ingredient-rows";
import { Brand, Price, ProductName } from "../ui/product-info";

const VERDICTS: { name: string; color: string; text: string }[] = [
  { name: "보류", color: "text-hold", text: "쓰던 제품과 겹치거나 목적에 맞지 않아요. 지금은 안 사도 돼요." },
  { name: "추천", color: "text-brand", text: "쓰던 제품에 없는 성분을 더해 줘요." },
  { name: "충분해요", color: "text-good", text: "고른 목적과 관련된 성분이 이미 있어서 더 살 것이 없어요." },
];
const TAG: Record<Verdict, string> = {
  추천: "text-brand",
  보류: "text-hold",
  "비교 못 함": "text-ink-sub",
  "더 확인": "text-ink-sub",
};
const STEP_COUNT = 6;
/** 결과를 읽는 화면. 여기로 갈 때 실제로 비교한다 */
const RESULT_STEP = 4;

type Props = { products: ProductSummary[]; goals: string[]; maxGoals: number };

/** 직접 골라 보며 배우는 사용법. 고른 것은 저장하지 않아 내 장바구니와 섞이지 않는다 */
export function Tutorial({ products, goals, maxGoals }: Props) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [ownedId, setOwnedId] = useState<string | null>(null);
  const [wantedId, setWantedId] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  // 고른 것을 바꾸면 결과를 다시 봐야 하므로, 그 전 화면에 둔다
  const shown = step >= RESULT_STEP && !result ? RESULT_STEP - 1 : step;

  // 화면마다 방문 기록을 한 칸씩 쌓아, 뒤로 가기를 누르면 앞 화면으로 간다
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      moved.current = true;
      setMessage("");
      setStep(event.state?.helpStep ?? 0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [shown]);

  const goTo = (next: number) => {
    moved.current = true;
    window.history.pushState({ helpStep: next }, "");
    setMessage("");
    setStep(next);
  };

  const next = () => {
    const missing =
      (shown === 1 && picked.length === 0 && "관리 목적을 1개 이상 눌러 보세요.") ||
      (shown === 2 && !ownedId && "쓰던 것을 하나 눌러 보세요.") ||
      (shown === 3 && !wantedId && "사려는 것을 하나 눌러 보세요.");
    if (missing) return setMessage(missing);
    if (shown !== RESULT_STEP - 1 || !ownedId || !wantedId) return goTo(shown + 1);
    startTransition(async () => {
      try {
        const request = { ownedIds: [ownedId], wantedIds: [wantedId], goals: picked, avoidFragrance: false, budget: null };
        setResult(await runCheck(request));
        goTo(RESULT_STEP);
      } catch {
        setMessage("결과를 불러오지 못했어요. 다시 눌러 주세요.");
      }
    });
  };

  const change = (update: () => void) => {
    update();
    setMessage("");
    setResult(null);
  };

  const heading = (text: string) => (
    <h1 ref={headingRef} tabIndex={-1} className="text-3xl leading-snug font-extrabold tracking-tight outline-none">
      {text}
    </h1>
  );

  const screens = [
    <Screen key="about" heading={heading("비슷한 화장품을 또 사지 않게 도와드려요")}>
      <p>
        화장품은 이름이 달라도 주요 성분이 비슷할 수 있어요. 이 앱은 지금 쓰는 제품과 사려는 제품의 전성분을 비교해서, 셋
        중 하나로 알려 드려요.
      </p>
      <dl className="divide-y divide-line border-y border-line">
        {VERDICTS.map(({ name, color, text }) => (
          <div key={name} className="grid grid-cols-[5.5rem_1fr] gap-3 py-4">
            <dt className={`text-lg leading-snug font-extrabold ${color}`}>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="font-bold">다음 화면부터 직접 눌러 보며 배워요. 여기서 고른 것은 내 장바구니에 들어가지 않아요.</p>
    </Screen>,

    <Screen key="goal" heading={heading("먼저 관리 목적을 골라요")}>
      <p>피부에서 가장 신경 쓰이는 것을 눌러 보세요. 고른 목적에 맞는 성분이 있는지 살펴봐요.</p>
      <div role="group" aria-label="관리 목적" className="flex flex-wrap gap-2">
        <GoalPicker goals={goals} maxGoals={maxGoals} picked={picked} onChange={(value) => change(() => setPicked(value))} />
      </div>
      <Points
        items={[
          `${maxGoals}개까지 고를 수 있어요.`,
          "먼저 누른 것이 1순위예요. 제품을 추천받을 때 1순위에 맞는 제품을 더 앞에 둬요.",
          "한 번 더 누르면 빠져요.",
        ]}
      />
    </Screen>,

    <Screen key="owned" heading={heading("지금 쓰는 제품을 담아요")}>
      <p>아래 제품 중 하나를 쓰고 있다고 생각하고 눌러 보세요.</p>
      <ProductPicker
        label="쓰던 것"
        products={products}
        pickedId={ownedId}
        onPick={(id) => change(() => setOwnedId(id))}
      />
      <Points
        items={[
          "실제 화면에서는 여러 개를 담을 수 있어요.",
          "쓰는 제품을 모두 담을수록 겹치는 성분을 더 잘 찾아요.",
          "브랜드나 제품 이름으로 찾을 수도 있어요.",
        ]}
      />
    </Screen>,

    <Screen key="wanted" heading={heading("사려는 제품을 담아요")}>
      <p>살까 고민하는 제품을 하나 눌러 보세요. 방금 고른 제품을 또 골라도 돼요.</p>
      <ProductPicker
        label="사려는 것"
        products={products}
        pickedId={wantedId}
        onPick={(id) => change(() => setWantedId(id))}
      />
      <Points
        items={[
          "사려는 것이 없으면 비워 두세요. 그러면 목적에 맞는 제품을 찾아 드려요.",
          "예산은 제품을 추천받을 때만 써요. 제품 1개의 정가와 비교해요.",
        ]}
      />
    </Screen>,

    <Screen key="result" heading={heading("결과는 이렇게 읽어요")}>
      {result && <ResultGuide result={result} goals={picked} onRetry={() => window.history.back()} />}
    </Screen>,

    <Screen key="more" heading={heading("이것도 알아 두면 좋아요")}>
      <dl className="divide-y divide-line border-y border-line">
        {[
          ["장바구니", "오른쪽 위 장바구니를 누르면 담은 제품을 볼 수 있어요. 이 기기에 저장돼서 창을 닫아도 남아 있어요."],
          ["근거 보기", "결과 카드에서 누르면 판단한 이유와 전성분 출처가 나와요."],
          ["많이 든 성분", "전성분은 많이 든 순서로 적어요. 앞쪽에 적힌 성분을 주로 비교해요."],
          ["기타 성분", "1% 이하로 조금 든 것으로 보이는 성분이에요. 확대하기를 누르면 볼 수 있어요."],
          ["히알루론산", "적은 양으로도 쓰는 성분이라 어디에 적혀 있든 비교해요."],
          ["향료", "향료가 싫다면 ‘향료 있는 제품 빼기’를 고르세요."],
          ["꼭 기억하세요", "성분만 비교한 참고 정보예요. 효과를 뜻하지 않고, 우리 목록에 있는 제품만 비교해요."],
        ].map(([title, text]) => (
          <div key={title} className="py-4">
            <dt className="text-lg font-extrabold">{title}</dt>
            <dd className="mt-1">{text}</dd>
          </div>
        ))}
      </dl>
      <Link
        href="/pick#sample"
        className="inline-flex min-h-11 items-center font-bold text-brand-dark underline underline-offset-4"
      >
        여러 제품을 담은 결과 예시 보기
      </Link>
    </Screen>,
  ];

  return (
    <AppFrame>
      <TopBar
        title={`사용법 ${shown + 1}/${STEP_COUNT}`}
        left={<BackLink href="/pick" label="제품 담기로" />}
        right={<BarLink href="/pick">바로 써 보기</BarLink>}
      />
      <main className="flex-1 px-6 pt-7 pb-10">{screens[shown]}</main>
      <BottomDock>
        <p role="alert" className="mb-3 rounded-lg bg-hold-soft p-3 text-sm font-semibold text-hold empty:hidden">
          {message}
        </p>
        <div className="flex gap-2">
          {shown > 0 && (
            <button type="button" onClick={() => (step === shown ? window.history.back() : goTo(shown - 1))} className={`${secondaryButton} shrink-0 px-6`}>
              이전
            </button>
          )}
          {shown < STEP_COUNT - 1 ? (
            <button type="button" disabled={isPending} onClick={next} className={primaryButton}>
              {isPending ? "비교하고 있어요…" : shown === 0 ? "직접 해 보기" : shown === RESULT_STEP - 1 ? "결과 보기" : "다음"}
            </button>
          ) : (
            <Link href="/pick" className={primaryButton}>
              내 화장품으로 해 보기
            </Link>
          )}
        </div>
      </BottomDock>
    </AppFrame>
  );
}

function Screen({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-6 leading-relaxed">
      {heading}
      {children}
    </div>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 rounded-lg bg-brand-soft p-4">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span aria-hidden="true" className="font-extrabold text-brand">
            ·
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

type PickerProps = {
  label: string;
  products: ProductSummary[];
  pickedId: string | null;
  onPick: (id: string) => void;
};

function ProductPicker({ label, products, pickedId, onPick }: PickerProps) {
  return (
    <ul aria-label={label} className="space-y-2">
      {products.map((product) => (
        <li key={product.id}>
          <button
            type="button"
            aria-pressed={pickedId === product.id}
            onClick={() => onPick(product.id)}
            className="group flex w-full items-center justify-between gap-3 rounded-lg border border-line-strong p-3.5 text-left hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft"
          >
            <span className="min-w-0 space-y-1">
              <Brand product={product} />
              <ProductName product={product} />
            </span>
            <span className="shrink-0 rounded-lg border border-line-strong bg-white px-2.5 py-1.5 text-sm font-bold group-aria-pressed:border-brand group-aria-pressed:bg-brand group-aria-pressed:text-white">
              {pickedId === product.id ? "담음" : "담기"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 이 결과가 왜 나왔는지 풀어 준다. 이유는 실제 판정에서 가져온다 */
function howToRead(card: ResultCard): string {
  switch (card.rule) {
    case "쓰던 것과 같은 처방":
      return "같은 제품을 골랐어요. 다 쓰기 전이라면 하나 더 살 필요가 없어서 ‘보류’예요.";
    case "역할 겹침":
      return "‘이미 있음’은 쓰던 제품에도 같거나 비슷한 성분이 있다는 뜻이에요. 비슷한 역할이 여러 개 겹쳐서 ‘보류’예요.";
    case "이미 있는 역할":
      return "‘이미 있음’은 쓰던 제품에도 같거나 비슷한 성분이 있다는 뜻이에요. 고른 목적에 맞는 성분이 이미 있어서 ‘보류’예요.";
    case "목적에 맞음":
      return "‘새로 더해짐’은 쓰던 제품에서 찾지 못했거나 조금만 든 성분이라는 뜻이에요. 고른 목적에 맞는 성분이 더해져서 ‘추천’이에요.";
    case "목적과 다름":
      return "많이 겹치지는 않지만 고른 목적과 관련된 성분이 없어서 ‘보류’예요. 목적을 바꾸면 결과가 달라질 수 있어요.";
    default:
      return card.reason;
  }
}

function ResultGuide({ result, goals, onRetry }: { result: CheckResult; goals: string[]; onRetry: () => void }) {
  const [card] = result.cards;
  const [owned] = result.owned;
  const { title, ingredients, text } = explain(card, goals, true);
  const isNew = card.verdict === "추천";
  return (
    <>
      <p>
        <strong>{owned.brand}</strong> 제품을 쓰면서 <strong>{card.brand}</strong> 제품을 사려고 할 때의 결과예요.
      </p>
      <section aria-label="결과" className="rounded-lg border-2 border-navy p-4">
        <p className={`text-xl font-extrabold ${TAG[card.verdict]}`}>{card.verdict}</p>
        <div className="mt-2 space-y-1">
          <Brand product={card} />
          <ProductName product={card} />
          <Price product={card} />
        </div>
        <p className="mt-4 mb-1.5 text-sm font-bold">{title}</p>
        {ingredients.length > 0 && (
          <IngredientRows names={ingredients} label={isNew ? "새로 더해짐" : "이미 있음"} tone={isNew ? "new" : "have"} />
        )}
        <p className="mt-3">{text}</p>
      </section>
      <section>
        <h2 className="text-lg font-extrabold">왜 이런 결과가 나왔나요?</h2>
        <p className="mt-2">{howToRead(card)}</p>
        {result.savings && result.savings.amount > 0 && (
          <p className="mt-3">
            이 제품을 안 사면 <strong className="text-good">{formatWon(result.savings.amount)}</strong>을 아낄 수 있어요. 보류한
            제품의 정가를 더한 금액이에요.
          </p>
        )}
      </section>
      <button type="button" onClick={onRetry} className={`${secondaryButton} w-full`}>
        다른 제품으로 바꿔 보기
      </button>
    </>
  );
}
