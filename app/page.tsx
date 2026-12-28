import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <h1 className="text-3xl leading-snug font-bold">
        비슷한 제품을 또 사지 않게 도와드려요
      </h1>
      <p className="text-lg text-neutral-700">쓰던 화장품에 이미 있는 성분과 새로 더해지는 성분을 나눠서 보여 드려요.</p>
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
