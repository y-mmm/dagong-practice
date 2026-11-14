import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "大工刷题",
  description: "大连理工大学课程刷题平台",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
