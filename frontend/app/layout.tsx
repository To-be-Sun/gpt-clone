// Next.js App Routerのルートレイアウトコンポーネント
// アプリケーション全体の共通レイアウト、メタデータ、グローバルスタイルを定義

import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
// import { Analytics } from "@vercel/analytics/next"  // Vercel Analytics（オプション）
import "./globals.css"  // グローバルCSSスタイル（TailwindCSS含む）
import { SidebarProvider } from "@/components/ui/sidebar"  // サイドバーコンテキスト提供者

// Google Fontsの読み込み設定
const _geist = Geist({ subsets: ["latin"] })          // メインフォント（Geist）
const _geistMono = Geist_Mono({ subsets: ["latin"] }) // モノスペースフォント（Geist Mono）

// アプリケーションのメタデータ設定（SEO、PWA対応）
export const metadata: Metadata = {
  title: "GPT Clone",
  description: "A GPT Clone application with FastAPI backend and Next.js frontend",
}

/**
 * ルートレイアウトコンポーネント
 * アプリケーション全体のHTML構造を定義し、共通プロバイダーを設定
 * 
 * @param children - 各ページコンポーネントの内容
 * @returns JSX.Element - HTML構造全体
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode  // ページコンテンツの型定義
}>) {
  return (
    <html lang="en">  {/* HTML言語属性（SEO対応） */}
      <body className={`font-sans antialiased h-screen overflow-hidden`}>
        {/* サイドバー状態管理プロバイダー（チャット画面のサイドバー制御用） */}
        <SidebarProvider>
          {children}  {/* 各ページの実際のコンテンツがここに挿入される */}
        </SidebarProvider>
        
        {/* Vercel Analytics（デプロイ時のアクセス解析用、コメントアウト中） */}
        {/* <Analytics /> */}
      </body>
    </html>
  )
}
