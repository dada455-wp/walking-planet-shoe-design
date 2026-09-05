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
  description: 'V2.22 · 设计稿修改分支与鞋舌、鞋口边缘硬锁定',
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
