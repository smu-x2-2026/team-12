import type { Metadata } from "next";
import { getPickOptions } from "@/lib/server/check";
import { Tutorial } from "./tutorial";

export const metadata: Metadata = { title: "사용법 | 성분 바탕 추천 서비스" };

export default function HelpPage() {
  const { products, goals, maxGoals, practiceIds } = getPickOptions();
  return (
    <Tutorial products={products.filter((p) => practiceIds.includes(p.id))} goals={goals} maxGoals={maxGoals} />
  );
}
