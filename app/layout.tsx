import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// 화장품 앱에서 흔히 쓰는 반듯한 한글 글꼴. 빌드할 때 받아 우리 앱과 함께 배포한다
const noto = Noto_Sans_KR({ preload: false, variable: "--font-noto" });

export const metadata: Metadata = {
  title: "성분 바탕 추천 서비스",
  description: "쓰던 화장품과 성분이 겹치면 빼고, 필요한 것만 추천해요",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={noto.variable}>
      <body className="min-h-dvh bg-desk text-ink antialiased">{children}</body>
    </html>
  );
}
