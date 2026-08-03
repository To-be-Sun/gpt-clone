// Next.js プロジェクト設定ファイル（ES Module版）
// 開発・本番環境でのビルドとランタイム動作を制御

/** @type {import('next').NextConfig} */
const nextConfig = {
  // TypeScript設定
  typescript: {
    ignoreBuildErrors: true,  // TypeScriptエラーを無視してビルド続行（開発用）
  },
  
  // 画像最適化設定
  images: {
    unoptimized: true,  // Next.jsの画像最適化を無効化（静的サイト生成時に必要）
  },
  
  /*
   * その他の設定オプション例:
   * - output: 'standalone'     // Docker デプロイ用のスタンドアロンビルド
   * - basePath: '/app'         // サブディレクトリでのデプロイ用
   * - trailingSlash: true      // URL末尾のスラッシュを強制
   */
}

export default nextConfig
