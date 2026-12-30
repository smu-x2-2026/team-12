import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { CheckRequest, CheckResult } from "@/lib/check-types";
import { explain } from "@/lib/explain";
import { check, getPickOptions } from "@/lib/server/check";
import { getIngredientInfo } from "@/lib/server/ingredient-info";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { IngredientRows } from "../ui/ingredient-rows";
import "./about.css";
import { GuideSteps } from "../help/guide-page-v2";
import { VerdictList } from "../ui/guide";
import { ENOUGH_SAMPLE, RECOMMEND_SAMPLE } from "./examples";
import { CountUp, HeroPhone, ProgressMark, Reveal } from "./motion";
import { Arrow, ArrowLink, Circles, container, SampleTag } from "./parts";
import { Phone } from "./phone";
import { CoverScreen } from "./phone-screens-v2";
import { Preview, type PreviewExample } from "./preview-v2";
import { Stage } from "./stage-v2";

export const metadata: Metadata = { title: "서비스 소개 | 성분 바탕 추천 서비스" };

const TITLE = [
  ["쓰던", "화장품과", "비교해"],
  ["필요한", "것만", "추천해요"],
];

/** 마지막 장면에서 번갈아 나오는 말. 앱에서 나오는 결과이고, 마지막 물음표는 움직임을 줄였을 때도 보인다 */
const GUESSES = [
  { word: "추천", color: "text-brand" },
  { word: "보류", color: "text-hold" },
  { word: "충분해요", color: "text-good" },
  { word: "?", color: "text-ink" },
];

const heading = "text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]";

/** 서비스 소개 v2. 제품 100개로 늘어난 앱에 맞췄다. 휴대폰 속 화면, 성분, 금액은 앱과 같은 계산으로 만든다 */
export default function AboutPage() {
  const { products, categories, kinds, goals, maxGoals, budgets, sample, practiceIds } = getPickOptions();
  const info = getIngredientInfo();
  const held = check(sample);
  const picked = check(RECOMMEND_SAMPLE);
  // 쓰던 것과 성분이 겹쳐 보류한 제품
  const overlapCard = held.cards.find((card) => explain(card, sample.goals, true).ingredients.length > 0);


  const [guideOwned, , guideWanted] = practiceIds.map((id) => products.find((p) => p.id === id)!);
  // 같은 브랜드를 여러 개 담아도 이름은 한 번만 적는다
  const brands = (ids: string[]) =>
    [...new Set(ids.map((id) => products.find((p) => p.id === id)!.brand))].join(", ") || "아직 없음";
  const brandCount = new Set(products.map((p) => p.brand)).size;
  const toExample = (title: string, request: CheckRequest, result: CheckResult): PreviewExample => ({
    title,
    facts: [
      { label: "관리 목적", value: request.goals.join(", ") },
      { label: "쓰던 것", value: brands(request.ownedIds) },
      { label: "사려는 것", value: brands(request.wantedIds) },
    ],
    request,
    result,
  });
  const examples = [
    toExample("비슷한 걸 또 살 때", sample, held),
    toExample("뭘 살지 모를 때", RECOMMEND_SAMPLE, picked),
    toExample("더 사야 할지 모를 때", ENOUGH_SAMPLE, check(ENOUGH_SAMPLE)),
  ];
  // 가격을 확인한 날이 다르면 가장 오래된 날을 적는다
  const priceDate = products.map((p) => p.priceCheckedAt).filter((date) => date !== null).sort()[0];
  const questions = [
    {
      q: "어떤 제품을 비교할 수 있나요?",
      a: `${kinds.join(", ")} ${products.length}개예요. 브랜드는 ${brandCount}곳이에요: ${brands(products.map((p) => p.id))}`,
    },
    { q: "쓰던 화장품이 없어도 되나요?", a: "네. 비워 두면 고른 관리 목적과 예산에 맞는 제품을 추천해요." },
    { q: "지금 쓰는 것으로 충분하면 어떻게 되나요?", a: "충분하다고 알려 드려요. 그래도 하나 더 사거나 다른 제품으로 갈아타고 싶을 때 볼 제품도 함께 보여 드려요." },
    { q: "토너를 쓰는데 크림을 사도 되나요?", a: "성분이 겹치면 보류하고 “성분은 이미 있어요. 종류가 필요할 때만 사세요”라고 알려 드려요. 쓰던 크림이 없다면 사도 괜찮아요." },
    { q: "결과는 어떻게 정하나요?", a: "공개된 전성분에서 앞쪽에 적힌 성분을 주로 비교해요. AI가 아니라 정해 둔 규칙으로 계산해요." },
    { q: "추천하면 효과가 있다는 뜻인가요?", a: "아니요. 어떤 성분이 들어 있는지만 비교해요. 효과는 사람마다 달라요." },
    { q: "가격은 지금 가격인가요?", a: `${priceDate}에 확인한 정가예요. 지금은 다를 수 있어요.` },
    { q: "추천한 제품은 어디서 사나요?", a: "결과에서 [제품 보러 가기]를 누르면 파는 곳이 새 창으로 열려요. 우리가 파는 것은 아니에요. 가격과 재고는 그곳에서 확인해 주세요." },
    { q: "담은 제품은 어디에 저장되나요?", a: "쓰고 있는 기기의 브라우저에만 저장돼요. 가입은 하지 않아요." },
  ];

  return (
    <div className="about bg-white">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className={`${container} flex min-h-14 items-center justify-between gap-3`}>
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-bold">
            <ProgressMark />
            성분 바탕 추천 서비스
          </Link>
          <Link
            href="/pick"
            className="flex min-h-11 shrink-0 items-center rounded-lg bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
          >
            시작하기
          </Link>
        </div>
      </header>

      <main>
        <section className="overflow-x-clip border-b border-line">
          <div className={`${container} grid min-h-[calc(100dvh-3.5rem)] items-center gap-14 py-14 lg:grid-cols-[1fr_auto]`}>
            <div>
              <div className="about-meet mb-10 w-36 [--gap:57.14%] sm:w-44">
                <Circles />
              </div>
              <h1 className="text-4xl leading-[1.2] font-extrabold tracking-tight sm:text-6xl sm:leading-[1.15]">
                {TITLE.map((words, line) => (
                  <span key={line} className="block">
                    {words.map((word, i) => (
                      <Fragment key={word}>
                        <span className="about-word inline-block" style={{ "--i": line * 3 + i } as CSSProperties}>
                          {word}
                        </span>{" "}
                      </Fragment>
                    ))}
                  </span>
                ))}
              </h1>
              <div className="about-late mt-10">
                <ArrowLink href="/pick">내 화장품으로 해 보기</ArrowLink>
                <a href="#preview" className="mt-3 flex min-h-11 w-fit items-center font-bold underline underline-offset-4">
                  예시로 먼저 보기
                </a>
              </div>
            </div>
            <HeroPhone>
              <Phone className="mx-auto lg:mx-0">
                <CoverScreen />
              </Phone>
            </HeroPhone>
          </div>
        </section>

        <section className="border-b border-line py-20 sm:py-28">
          <div className={container}>
            <Reveal motion="up">
              <h2 className={heading}>
                화장품을 사기 전에,
                <br />
                이미 있는 성분인지
                <br className="sm:hidden" /> 확인하는 서비스예요
              </h2>
            </Reveal>
            <dl className="mt-10 grid gap-x-10 gap-y-6 sm:mt-14 sm:grid-cols-3">
              {[
                { label: "이럴 때", value: "비슷한 화장품을 또 사는 것 같을 때" },
                { label: "비교하는 것", value: `${categories[0]}부터 ${categories.at(-1)}까지 화장품 ${products.length}개의 공개된 전성분` },
                { label: "시작하기", value: "가입과 설치 없이 바로" },
              ].map(({ label, value }) => (
                <div key={label} className="border-t-2 border-brand pt-3">
                  <dt className="font-bold text-brand">{label}</dt>
                  <dd className="mt-1 text-lg font-bold text-balance break-keep sm:text-xl">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="py-24 sm:py-36">
          <div className={`${container} grid items-center gap-12 lg:grid-cols-[1.3fr_1fr]`}>
            <Reveal motion="up">
              <h2 className={heading}>
                이름은 달라도
                <br />
                성분은 겹칠 수 있어요
              </h2>
            </Reveal>
            {overlapCard && (
              <div>
                <p className="flex items-center gap-2 font-bold">
                  쓰던 제품과 겹치는 성분
                  <SampleTag />
                </p>
                <Reveal motion="rows" className="mt-3">
                  <IngredientInfoProvider info={info}>
                    <IngredientRows names={explain(overlapCard, sample.goals, true).ingredients} label="이미 있음" tone="have" />
                  </IngredientInfoProvider>
                </Reveal>
              </div>
            )}
          </div>
        </section>

        <section className="border-t border-line lg:py-20">
          <div className={container}>
            <Stage
              options={{ products, categories: kinds, goals, maxGoals, budgets }}
              held={{ request: sample, result: held }}
              picked={{ request: RECOMMEND_SAMPLE, result: picked }}
              info={info}
            >
              <ol>
                <Step title="관리 목적을 고르고" />
                <Step title="화장품을 담으면" />
                <Step title="안 사도 되는 것을 알려드려요" gap="[--gap:22%]">
                  {held.savings && held.savings.amount > 0 && (
                    <>
                      <p className="flex items-center gap-2 font-bold">
                        아낄 돈(정가 기준)
                        <SampleTag />
                      </p>
                      <p className="text-5xl font-extrabold tracking-tight text-good tabular-nums sm:text-7xl">
                        <CountUp amount={held.savings.amount} />
                      </p>
                    </>
                  )}
                </Step>
                <Step title="필요한 것만 추천해요" gap="[--gap:84%]" />
                <Step title={"모르는 성분은 눌러\u00a0보세요"} />
              </ol>
            </Stage>
          </div>
        </section>

        <section id="preview" className="relative z-10 scroll-mt-14 border-t border-line bg-white py-16 sm:py-24">
          <div className={container}>
            <Preview examples={examples} info={info} />
          </div>
        </section>

        <section id="guide" className="scroll-mt-14 border-t border-line py-20 sm:py-28">
          <div className={container}>
            <h2 className={heading}>다섯 가지만 고르면 끝나요</h2>
            <GuideSteps
              goals={goals}
              budgets={budgets}
              categories={kinds}
              owned={guideOwned}
              wanted={guideWanted}
              wide
              className="mt-4 max-w-lg divide-y divide-line lg:mt-12 lg:grid lg:max-w-none lg:grid-cols-5 lg:gap-5 lg:divide-y-0"
            />
            <div className="mt-14 grid items-start gap-x-16 gap-y-14 lg:mt-20 lg:grid-cols-2">
              <div>
                <h3 className="mb-4 text-2xl font-extrabold">결과는 이런 뜻이에요</h3>
                <VerdictList />
              </div>
              <div>
                <h3 className="mb-4 text-2xl font-extrabold">궁금할 수 있어요</h3>
                <div className="divide-y divide-line border-y border-line">
                  {questions.map(({ q, a }) => (
                    <details key={q}>
                      <summary className="min-h-11 cursor-pointer py-3 font-bold">{q}</summary>
                      <p className="pb-4 leading-relaxed">{a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative z-10 overflow-x-clip bg-brand-soft">
          <div className={`${container} flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-16`}>
            <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-2">
              <h2 className="text-4xl leading-[1.2] font-extrabold tracking-tight sm:text-6xl sm:leading-[1.15]">
                내 화장품은
                <br />
                어떤 결과가
                <br />
                나올까요?
              </h2>
              <Reveal motion="circles" className="relative w-full max-w-72 [--gap:40%] sm:max-w-md">
                <Circles />
                <p aria-hidden="true" className="about-guess text-2xl font-extrabold sm:text-4xl">
                  {GUESSES.map(({ word, color }, i) => (
                    <span key={word} className={color} style={{ "--i": i } as CSSProperties}>
                      {word}
                    </span>
                  ))}
                </p>
              </Reveal>
            </div>
            <Link
              href="/pick"
              className="group mt-12 flex w-full max-w-xl items-center justify-between gap-4 rounded-xl bg-brand py-3 pr-3 pl-6 text-xl font-extrabold text-white hover:bg-brand-dark sm:py-4 sm:pr-4 sm:pl-8 sm:text-3xl"
            >
              지금 확인해 보기
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-brand sm:size-16">
                <Arrow className="about-nudge size-7" />
              </span>
            </Link>
            <Link href="/help" className="mt-4 flex min-h-11 items-center self-start font-bold underline underline-offset-4">
              사용법 보기
            </Link>
            <p className="mt-10 text-xs leading-relaxed text-ink-sub">
              수업에서 만든 비공식 서비스예요. 공개된 전성분을 바탕으로 한 참고 정보예요.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

type StepProps = {
  title: string;
  /** 두 원이 겹친 정도. 많이 겹치면 이미 있는 것, 조금 겹치면 새로 더해지는 것이다 */
  gap?: string;
  children?: ReactNode;
};

function Step({ title, gap, children }: StepProps) {
  return (
    <li data-step className="about-step">
      <div className="about-step-text">
        {gap && (
          <div className={`mb-6 hidden w-28 lg:block ${gap}`}>
            <Circles />
          </div>
        )}
        <h2 className="max-w-md text-2xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]">{title}</h2>
        {children && <div className="mt-4 sm:mt-8">{children}</div>}
      </div>
    </li>
  );
}
