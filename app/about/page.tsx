import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { explain } from "@/lib/explain";
import { check, getPickOptions } from "@/lib/server/check";
import { getIngredientInfo } from "@/lib/server/ingredient-info";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { IngredientRows } from "../ui/ingredient-rows";
import "./about.css";
import { RECOMMEND_SAMPLE } from "./examples";
import { CountUp, HeroPhone, ProgressMark, Reveal } from "./motion";
import { Arrow, ArrowLink, Circles, container, SampleTag } from "./parts";
import { Phone } from "./phone";
import { CoverScreen } from "./phone-screens";
import { Stage } from "./stage";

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
  { word: "?", color: "text-navy" },
];

const heading = "text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]";

/** 서비스 소개. 휴대폰 속 화면, 성분, 금액은 앱과 같은 계산으로 만든다 */
export default function AboutPage() {
  const { products, goals, maxGoals, budgets, sample } = getPickOptions();
  const info = getIngredientInfo();
  const held = check(sample);
  const picked = check(RECOMMEND_SAMPLE);
  // 쓰던 것과 성분이 겹쳐 보류한 제품
  const overlapCard = held.cards.find((card) => explain(card, sample.goals, true).ingredients.length > 0);

  return (
    <div className="about bg-white">
      <header className="on-navy sticky top-0 z-20 bg-navy text-white">
        <div className={`${container} flex min-h-14 items-center justify-between gap-3`}>
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-bold">
            <ProgressMark />
            성분 바탕 추천 서비스
          </Link>
          <Link
            href="/pick"
            className="flex min-h-11 shrink-0 items-center rounded-lg bg-white px-4 text-sm font-bold text-navy hover:bg-brand-soft"
          >
            시작하기
          </Link>
        </div>
      </header>

      <main>
        <section className="on-navy overflow-x-clip bg-navy text-white">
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
              </div>
            </div>
            <HeroPhone>
              <Phone bottom="navy" className="mx-auto lg:mx-0">
                <CoverScreen />
              </Phone>
            </HeroPhone>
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
              options={{ products, goals, maxGoals, budgets }}
              held={{ request: sample, result: held }}
              picked={{ request: RECOMMEND_SAMPLE, result: picked }}
              info={info}
            >
              <ol>
                <Step title="고민을 고르고" />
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
                <Step title="모르는 성분은 눌러 보세요" />
              </ol>
            </Stage>
          </div>
        </section>

        <section className="on-navy relative z-10 overflow-x-clip bg-navy text-white">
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
              className="group mt-12 flex w-full max-w-xl items-center justify-between gap-4 rounded-lg bg-white py-3 pr-3 pl-6 text-xl font-extrabold text-navy hover:bg-brand-soft sm:py-4 sm:pr-4 sm:pl-8 sm:text-3xl"
            >
              지금 확인해 보기
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy text-white sm:size-16">
                <Arrow className="about-nudge size-7" />
              </span>
            </Link>
            <Link href="/help" className="mt-4 flex min-h-11 items-center self-start font-bold underline underline-offset-4">
              사용법 보기
            </Link>
            <p className="mt-10 text-xs leading-relaxed text-line-strong">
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
        <h2 className="max-w-md text-balance text-2xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]">{title}</h2>
        {children && <div className="mt-4 sm:mt-8">{children}</div>}
      </div>
    </li>
  );
}
