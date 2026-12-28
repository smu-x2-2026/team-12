import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "성분 바탕 추천 서비스",
  description: "쓰던 화장품과 성분이 겹치면 빼고, 필요한 것만 추천해요",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-white text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
