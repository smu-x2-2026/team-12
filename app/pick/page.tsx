import type { Metadata } from "next";
import { getPickOptions } from "@/lib/server/check";
import { PickAndCheck } from "./pick-and-check";

export const metadata: Metadata = { title: "제품 담기 | 성분 바탕 추천 서비스" };

export default function PickPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <PickAndCheck {...getPickOptions()} />
    </main>
  );
}
