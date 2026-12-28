import Link from "next/link";
import type { ReactNode } from "react";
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
        <ol className="mt-3 divide-y divide-line">
          <Step number={1} art={<GoalArt goals={goals} />}>
            <Key>피부 고민</Key>을 눌러요.
          </Step>
          <Step number={2} art={<PickArt product={owned} list="쓰던 것" />}>
            <Key>지금 쓰는 제품</Key>을 담아요.
          </Step>
          <Step number={3} art={<PickArt product={wanted} list="사려는 것" />}>
            <Key>살까 고민하는 제품</Key>을 담아요. 없으면 비워 두세요.
          </Step>
          <Step number={4} art={<SubmitArt />}>
            <Key>결과 보기</Key>를 누르면 끝이에요.
          </Step>
        </ol>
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

function Step({ number, art, children }: { number: number; art: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.15fr_1fr] items-center gap-4 py-6">
      <div className="relative min-w-0 pt-3 pl-3">
        <span
          aria-hidden="true"
          className="absolute top-0 left-0 z-10 flex size-8 items-center justify-center rounded-full bg-navy text-base font-extrabold text-white"
        >
          {number}
        </span>
        {art}
      </div>
      <p className="text-lg leading-relaxed font-bold">{children}</p>
    </li>
  );
}
