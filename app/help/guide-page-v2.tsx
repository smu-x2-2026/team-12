import Link from "next/link";
import type { ProductSummary } from "@/lib/check-types";
import { AppFrame, BackLink, BottomDock, primaryButton, TopBar } from "../ui/app-frame";
import { BudgetArt, GoalArt, Key, KindArt, PickArt, SubmitArt, VerdictList } from "../ui/guide";

type Props = { goals: string[]; budgets: number[]; categories: string[]; owned: ProductSummary; wanted: ProductSummary };

/** 한눈에 보는 사용법. 담기 화면에서 고르는 다섯 가지와 순서가 같고, 그림과 짧은 문장뿐이다. 칸마다 더 궁금한 것은 담기 화면의 ?에서 알려 준다 */
export function GuidePage({ goals, budgets, categories, owned, wanted }: Props) {
  return (
    <AppFrame>
      <TopBar title="사용법" left={<BackLink href="/pick" label="제품 담기로" />} />
      <main className="flex-1 px-5 pt-7 pb-10">
        <h1 className="text-3xl leading-snug font-extrabold tracking-tight">다섯 가지만 고르면 끝나요</h1>
        <GuideSteps
          goals={goals}
          budgets={budgets}
          categories={categories}
          owned={owned}
          wanted={wanted}
          className="mt-3 divide-y divide-line"
        />
        <h2 className="mt-4 mb-3 text-lg font-extrabold">결과는 이런 뜻이에요</h2>
        <VerdictList />
        <p className="mt-4">
          결과에서 <Key>제품 보러 가기</Key>를 누르면 파는 곳이 새 창으로 열려요. 가격과 재고는 그곳에서 확인하세요. 리뷰는 글로우픽에서 볼 수 있어요.
        </p>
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

type StepsProps = Omit<Props, "budgets" | "categories"> &
  Partial<Pick<Props, "budgets" | "categories">> & { wide?: boolean; className: string };

/**
 * 그림으로 된 사용 순서. 소개 페이지(app/about)에서도 쓰고, 거기서는 넓은 화면에서 옆으로 늘어놓는다.
 * 예산과 종류를 주면 담기 화면에서 고르는 다섯 가지를 모두 보여 주고, 안 주면 그 둘을 뺀 짧은 네 단계만 보여 준다.
 */
export function GuideSteps({ goals, budgets, categories, owned, wanted, wide = false, className }: StepsProps) {
  const goal = { art: <GoalArt goals={goals} />, text: <><Key>관리 목적</Key>을 눌러요.</> };
  const own = { art: <PickArt product={owned} list="쓰던 것" />, text: <><Key>지금 쓰는 제품</Key>을 담아요. 패드, 앰플처럼 나눠 찾을 수 있어요.</> };
  const want = <PickArt product={wanted} list="사려는 것" />;
  const steps =
    budgets && categories
      ? [
          goal,
          {
            art: <BudgetArt budgets={budgets} value={30000} />,
            text: <>막대를 밀어 <Key>예산</Key>을 골라요. 제품 1개 값이에요.</>,
          },
          {
            art: <KindArt categories={categories} picked={0} />,
            text: <><Key>사고 싶은 종류</Key>를 골라요. 여러 개도 돼요.</>,
          },
          own,
          {
            art: want,
            text: <><Key>살까 고민하는 제품</Key>을 담고 <Key>결과 보기</Key>를 눌러요. 없으면 비워 두세요.</>,
          },
        ]
      : [
          goal,
          own,
          { art: want, text: <><Key>살까 고민하는 제품</Key>을 담아요. 없으면 비워 두세요.</> },
          { art: <SubmitArt />, text: <><Key>결과 보기</Key>를 누르면 끝이에요.</> },
        ];
  return (
    <ol className={className}>
      {steps.map(({ art, text }, i) => (
        <li key={i} className={`grid grid-cols-[1.15fr_1fr] items-center gap-4 py-6 ${wide ? "lg:grid-cols-1 lg:content-start lg:py-0" : ""}`}>
          <div className={`relative min-w-0 pt-3 pl-3 ${wide ? "lg:min-h-40" : ""}`}>
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 z-10 flex size-8 items-center justify-center rounded-full bg-brand text-base font-extrabold text-white"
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
