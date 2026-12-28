import type { Metadata } from "next";
import { Nanum_Gothic } from "next/font/google";
import "./globals.css";

// 끝이 둥근 한글 글꼴. 빌드할 때 받아 우리 앱과 함께 배포한다
const nanum = Nanum_Gothic({ weight: ["400", "700", "800"], preload: false, variable: "--font-nanum" });

export const metadata: Metadata = {
  title: "성분 바탕 추천 서비스",
  description: "쓰던 화장품과 성분이 겹치면 빼고, 필요한 것만 추천해요",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={nanum.variable}>
      <body className="min-h-dvh bg-desk text-ink antialiased">{children}</body>
    </html>
  );
}
