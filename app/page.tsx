import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <h1 className="text-3xl leading-snug font-bold">
        쓰던 화장품과 겹치면 빼고, 필요한 것만 추천해요
      </h1>
      <p className="text-lg text-neutral-700">쓰던 것과 사려는 것을 담으면 성분을 비교해 드려요.</p>
      <Link
        href="/pick"
        className="flex min-h-13 items-center justify-center rounded-lg bg-emerald-800 px-5 text-lg font-bold text-white hover:bg-emerald-900"
      >
        시작하기
      </Link>
      <p className="border-t border-neutral-200 pt-6 text-sm leading-relaxed text-neutral-600">
        수업에서 만든 비공식 서비스예요. 공개된 전성분을 바탕으로 한 참고 정보예요.
      </p>
    </main>
  );
}
