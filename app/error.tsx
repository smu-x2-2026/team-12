"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <h1 className="text-2xl font-bold">화면을 불러오지 못했어요</h1>
      <button
        type="button"
        onClick={reset}
        className="min-h-13 rounded-lg bg-emerald-800 px-5 text-lg font-bold text-white hover:bg-emerald-900"
      >
        다시 시도
      </button>
    </main>
  );
}
