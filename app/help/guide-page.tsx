import Link from "next/link";
import type { ProductSummary } from "@/lib/check-types";
import { AppFrame, BackLink, BottomDock, primaryButton, TopBar } from "../ui/app-frame";
import { GoalArt, Key, PickArt, SubmitArt, VerdictList } from "../ui/guide";

type Props = { goals: string[]; owned: ProductSummary; wanted: ProductSummary };

/** 한눈에 보는 사용법. 그림 네 개와 짧은 문장뿐이다. 칸마다 더 궁금한 것은 담기 화면의 ?에서 알려 준다 */
export function GuidePage({ goals, owned, wanted }: Props) {
  return (
    <AppFrame>
      <TopBar title="사용법" left={<BackLink href="/pick" label="제품 담기로" />} />
      <main className="flex-1 px-5 pt-7 pb-10">
        <h1 className="text-3xl leading-snug font-extrabold tracking-tight">네 번이면 끝나요</h1>
        <GuideSteps goals={goals} owned={owned} wanted={wanted} className="mt-3 divide-y divide-line" />
        <h2 className="mt-4 mb-3 text-lg font-extrabold">결과는 이런 뜻이에요</h2>
        <VerdictList />
        <Link
          href="/pick#sample"
          className="mt-4 inline-flex min-h-11 items-center font-bold text-brand-dark underline underline-offset-4"
        >
          결과 예시 보기
        </Link>
      </main>
      <BottomDock>
        <Link href="/pick" className={primaryButton}>
          내 화장품으로 해 보기
        </Link>
      </BottomDock>
    </AppFrame>
  );
}

/** 그림 네 개로 된 사용 순서. 소개 페이지(app/about)에서도 쓰고, 거기서는 넓은 화면에서 옆으로 늘어놓는다 */
export function GuideSteps({ goals, owned, wanted, wide = false, className }: Props & { wide?: boolean; className: string }) {
  const steps = [
    { art: <GoalArt goals={goals} />, text: <><Key>피부 고민</Key>을 눌러요.</> },
    { art: <PickArt product={owned} list="쓰던 것" />, text: <><Key>지금 쓰는 제품</Key>을 담아요.</> },
    {
      art: <PickArt product={wanted} list="사려는 것" />,
      text: <><Key>살까 고민하는 제품</Key>을 담아요. 없으면 비워 두세요.</>,
    },
    { art: <SubmitArt />, text: <><Key>결과 보기</Key>를 누르면 끝이에요.</> },
  ];
  return (
    <ol className={className}>
      {steps.map(({ art, text }, i) => (
        <li key={i} className={`grid grid-cols-[1.15fr_1fr] items-center gap-4 py-6 ${wide ? "lg:grid-cols-1 lg:content-start lg:py-0" : ""}`}>
          <div className={`relative min-w-0 pt-3 pl-3 ${wide ? "lg:min-h-40" : ""}`}>
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 z-10 flex size-8 items-center justify-center rounded-full bg-navy text-base font-extrabold text-white"
            >
              {i + 1}
            </span>
            {art}
          </div>
          <p className={`text-lg leading-relaxed font-bold ${wide ? "lg:pl-3" : ""}`}>{text}</p>
        </li>
      ))}
    </ol>
  );
}
