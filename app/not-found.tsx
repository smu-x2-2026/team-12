import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "없는 주소 | 성분 바탕 추천 서비스" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <h1 className="text-2xl font-bold">없는 주소예요</h1>
      <p className="text-neutral-700">주소가 바뀌었거나 잘못 적었을 수 있어요.</p>
      <Link
        href="/"
        className="flex min-h-13 items-center justify-center rounded-lg bg-emerald-800 px-5 text-lg font-bold text-white hover:bg-emerald-900"
      >
        첫 화면으로 가기
      </Link>
    </main>
  );
}
