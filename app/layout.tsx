import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import './overrides.css';
import './workflow-v2.css';
import './workflow-v3.css';
import './workflow-v4.css';
import './library-dna.css';
import './upload-direction.css';
import './design-revision.css';
import './workbench-layout.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'SOLE/FORM · 鞋类定制设计工作台',
  description: '行走星球球鞋设计工作台，支持原鞋选区、设计主图和成品视图管理。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
