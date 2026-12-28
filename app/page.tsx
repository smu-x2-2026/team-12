import Link from "next/link";
import { AppFrame, OverlapMark } from "./ui/app-frame";

/** 표지. 이름과 시작하기만 둔다. 설명과 예시는 사용법(/help)에 있다 */
export default function Home() {
  return (
    <AppFrame>
      <main className="on-navy flex flex-1 flex-col bg-navy px-6 pb-6 text-white">
        <div className="flex flex-1 flex-col justify-center py-14">
          <OverlapMark className="mb-10 w-44" />
          <h1 className="text-5xl leading-[1.15] font-extrabold tracking-tight">
            성분 바탕
            <br />
            추천 서비스
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-brand-line">
            쓰던 화장품과 비교해
            <br />
            필요한 것만 추천해요
          </p>
        </div>
        <Link href="/pick" className="flex min-h-14 items-center justify-center rounded-lg bg-white text-lg font-bold text-navy hover:bg-brand-soft">
          시작하기
        </Link>
        <Link href="/about" className="mt-1 flex min-h-11 items-center justify-center font-bold underline underline-offset-4">
          서비스 소개 보기
        </Link>
        <p className="mt-1 text-xs leading-relaxed text-line-strong">
          수업에서 만든 비공식 서비스예요. 공개된 전성분을 바탕으로 한 참고 정보예요.
        </p>
      </main>
    </AppFrame>
  );
}
