"use client";

import { useEffect, useRef } from "react";
import type { CheckResult, ResultCard } from "@/lib/check-types";
import { formatRegularPrice, formatWon } from "@/lib/format";
import type { Comparison, Rule, Verdict } from "@/lib/judge/overlap";

const BADGE: Record<Verdict, string> = {
  추천: "bg-emerald-800 text-white",
  보류: "bg-neutral-200 text-neutral-900",
  "비교 못 함": "bg-amber-100 text-amber-950",
  "더 확인": "bg-amber-100 text-amber-950",
};

/** 카드 맨 위에 보이는 한 문장 */
const TITLE: Record<Rule, string> = {
  "목적에 맞음": "새로 더해지는 성분이 있어요",
  "역할 겹침": "이미 비슷한 게 있어요",
  "이미 있는 역할": "이미 비슷한 게 있어요",
  "쓰던 것과 같은 처방": "이미 같은 게 있어요",
  "사려는 것끼리 같은 처방": "하나만 있으면 돼요",
  "목적과 다름": "고른 목적과 달라요",
  향료: "향료를 빼기로 했어요",
  "전성분 미확인": "아직 비교할 수 없어요",
  "위치 모름": "아직 비교할 수 없어요",
};

type Props = { result: CheckResult; goal: string; onBack: () => void };

export function ResultView({ result, goal, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // 화면이 바뀐 것을 키보드와 화면 낭독기 사용자도 알 수 있게 한다
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const { cards, savings, notCompared, alreadyOwned } = result;
  // 추천끼리 모두 비슷하면 카드마다 되풀이하지 않고 맨 위에서 한 번만 알린다
  const chooseOnlyOne =
    cards.length > 1 && cards.every((card) => card.chooseOneWith.length === cards.length - 1);
  return (
    <div className="space-y-8">
      <header>
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl leading-snug font-bold outline-none">
          {result.headline}
        </h1>
        {savings && (
          <div className="mt-4">
            <p className="text-lg">
              보류한 제품을 사지 않으면{" "}
              <strong className="text-emerald-900">{formatWon(savings.amount)}</strong>을 아낄 수 있어요.
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              정가 기준{savings.checkedAt && ` · ${savings.checkedAt} 확인`}
              {savings.unknownPriceCount > 0 &&
                ` · 가격을 모르는 제품 ${savings.unknownPriceCount}개는 뺐어요`}
            </p>
          </div>
        )}
        {chooseOnlyOne && (
          <p className="mt-4 text-lg">
            추천한 {cards.length}개는 서로 비슷하니 <strong>하나만 고르세요.</strong>
          </p>
        )}
        {result.mode === "추천" && result.enough && (
          <p className="mt-4 text-lg">쓰던 제품의 앞쪽에 ‘{goal}’ 관련 성분이 이미 있어요.</p>
        )}
        {result.mode === "추천" && !result.enough && cards.length === 0 && (
          <>
            {alreadyOwned.length > 0 && (
              <p className="mt-4 text-lg">
                ‘{goal}’ 관련 성분이 쓰던 제품에 이미 있어요:{" "}
                <strong>{alreadyOwned.join(", ")}</strong>
              </p>
            )}
            <p className="mt-4">관리 목적이나 예산을 바꿔 다시 찾아볼 수 있어요.</p>
          </>
        )}
      </header>

      {cards.some((card) => card.comparison) && (
        <p className="text-sm text-neutral-700">전성분의 앞쪽에 적힌 주요 성분끼리 비교했어요.</p>
      )}

      {cards.length > 0 && (
        <ul className="divide-y divide-neutral-300 border-y border-neutral-300">
          {cards.map((card) => (
            <Card key={card.id} card={card} goal={goal} showChooseOne={!chooseOnlyOne} />
          ))}
        </ul>
      )}

      {notCompared.length > 0 && (
        // 추천이 없으면 왜 없는지 바로 보이게 펼쳐 둔다
        <details open={cards.length === 0} className="rounded-lg bg-neutral-100 px-4">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">
            비교하지 못해 뺀 제품 {notCompared.length}개
          </summary>
          <ul className="space-y-3 pb-4">
            {notCompared.map((card) => (
              <li key={card.id}>
                <p className="font-semibold">
                  {card.brand} {card.name}
                </p>
                <p className="text-sm text-neutral-700">{card.reason}</p>
                <BlockedBy card={card} />
              </li>
            ))}
          </ul>
        </details>
      )}

      <button
        type="button"
        onClick={onBack}
        className="min-h-13 w-full rounded-lg border border-emerald-800 px-5 text-lg font-bold text-emerald-900 hover:bg-emerald-50"
      >
        담은 제품 바꾸기
      </button>

      <p className="text-sm leading-relaxed text-neutral-600">
        공개된 전성분을 비교한 참고 정보이고, 제품의 효과를 뜻하지 않아요. 피부에 이상 반응이 이어지면 사용을 멈추고 피부과에서
        상담하세요.
      </p>
    </div>
  );
}

/** 비교를 막은 것이 이 제품이 아니라 쓰던 제품일 때 이름을 알린다 */
function BlockedBy({ card }: { card: ResultCard }) {
  const others = card.blockedBy.filter((name) => name !== `${card.brand} ${card.name}`);
  if (others.length === 0) return null;
  return <p className="mt-1 text-sm text-neutral-700">확인이 필요한 쓰던 제품: {others.join(", ")}</p>;
}

/** 이미 있는 성분과 새로 더해지는 성분을 나란히 보여 준다 */
function CompareTable({ comparison, goal }: { comparison: Comparison; goal: string }) {
  const { owned, added } = comparison;
  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <section className="rounded-lg bg-neutral-100 p-3">
        <h3 className="text-sm font-bold">쓰던 제품에 이미 있어요</h3>
        {owned.length === 0 && <p className="mt-2 text-neutral-600">없음</p>}
        <ul className="mt-2 space-y-3">
          {owned.map(({ label, ingredients, inThisProduct }) => (
            <li key={label}>
              <p className="font-semibold wrap-anywhere">{ingredients.join(", ")}</p>
              <p className="text-sm text-neutral-600">{label}</p>
              {inThisProduct.length > 0 && (
                <p className="mt-1 text-sm text-amber-900 wrap-anywhere">
                  {inThisProduct.every((name) => ingredients.includes(name))
                    ? "이 제품에도 있어요"
                    : `이 제품에도 비슷한 성분이 있어요: ${inThisProduct.join(", ")}`}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-lg bg-emerald-50 p-3">
        <h3 className="text-sm font-bold">이 제품으로 새로 더해져요</h3>
        {added.length === 0 && <p className="mt-2 text-neutral-600">없음</p>}
        <ul className="mt-2 space-y-3">
          {added.map(({ label, ingredients, forGoal, ownedElsewhere }) => (
            <li key={label}>
              <p className="font-semibold wrap-anywhere">{ingredients.join(", ")}</p>
              <p className="text-sm text-neutral-600">{label}</p>
              {forGoal && <p className="mt-1 text-sm font-bold text-emerald-900">✓ {goal} 관련</p>}
              {ownedElsewhere && (
                <p className="mt-1 text-sm text-neutral-700">
                  {ownedElsewhere === "1% 이하"
                    ? "비슷한 성분이 쓰던 제품에도 조금 있어요(1% 이하로 보임)"
                    : "비슷한 성분이 쓰던 제품에도 있지만 얼마나인지 몰라요"}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type CardProps = { card: ResultCard; goal: string; showChooseOne: boolean };

function Card({ card, goal, showChooseOne }: CardProps) {
  const { front, frontEstimated, low, separate, unknownCount, notInDictionaryCount } = card.ingredients;
  return (
    <li className="py-6">
      <span className={`inline-block rounded px-2 py-1 text-sm font-bold ${BADGE[card.verdict]}`}>
        {card.verdict}
      </span>
      <h2 className="mt-2 text-lg font-bold">
        <span className="block text-sm font-normal text-neutral-600">{card.brand}</span>
        {card.name}
      </h2>
      <p className="mt-2 text-lg font-semibold">{TITLE[card.rule]}</p>
      {card.comparison ? (
        <CompareTable comparison={card.comparison} goal={goal} />
      ) : (
        card.reason !== TITLE[card.rule] && <p className="mt-1">{card.reason}</p>
      )}
      <BlockedBy card={card} />
      {showChooseOne && card.chooseOneWith.length > 0 && (
        <p className="mt-2 font-semibold">
          ‘{card.chooseOneWith.join("’, ‘")}’ 제품과 역할이 겹치니 하나만 고르세요.
        </p>
      )}
      {card.notes.map((note) => (
        <p key={note} className="mt-1 text-sm text-neutral-700">
          {note}
        </p>
      ))}
      <p className="mt-2 text-sm text-neutral-700">
        {formatRegularPrice(card.price, card.priceCheckedAt)} · 전성분 {card.status}
      </p>

      {card.status !== "미확인" && (
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">
            근거 보기
          </summary>
          <dl className="space-y-3 rounded-lg bg-neutral-100 p-4 text-sm leading-relaxed">
            <Row title="판단한 이유">{card.reason}</Row>
            {front.length > 0 && (
              <Row title={frontEstimated ? "앞쪽 성분(적힌 순서로 추정)" : "앞쪽 성분"}>{front.join(", ")}</Row>
            )}
            {low.length > 0 && <Row title="1% 이하로 보이는 성분">{low.join(", ")}</Row>}
            {separate.length > 0 && <Row title="향료와 착색제">{separate.join(", ")}</Row>}
            {unknownCount > 0 && <Row title="위치를 알 수 없는 성분">{unknownCount}개</Row>}
            {notInDictionaryCount > 0 && (
              <Row title="확인 필요">
                우리 사전에 없는 성분 {notInDictionaryCount}개는 비교하지 않았어요.
              </Row>
            )}
            {card.source && (
              <Row title="전성분 출처">
                <a
                  href={card.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  {card.source.type} 페이지(새 창)
                </a>{" "}
                · {card.source.checkedAt} 확인 · 포장과는 아직 대조하지 않았어요
              </Row>
            )}
          </dl>
        </details>
      )}
    </li>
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
