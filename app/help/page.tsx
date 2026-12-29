import type { Metadata } from "next";
import { getPickOptions } from "@/lib/server/check";
import { GuidePage } from "./guide-page-v2";

export const metadata: Metadata = { title: "사용법 | 성분 바탕 추천 서비스" };

export default function HelpPage() {
  const { products, goals, budgets, categories, practiceIds } = getPickOptions();
  const [owned, , wanted] = practiceIds.map((id) => products.find((p) => p.id === id)!);
  return <GuidePage goals={goals} budgets={budgets} categories={categories} owned={owned} wanted={wanted} />;
}
