// Next.js App Routerでのメインランディングページ（認証画面）
// ユーザー登録とログイン機能を提供し、認証後はチャット画面にリダイレクト

// クライアントサイドレンダリング指定（状態管理とブラウザAPIを使用するため）
"use client"

// React関連のインポート
import { useState, useEffect } from "react"    // 状態管理とライフサイクル管理
import { useRouter } from "next/navigation"     // Next.jsのプログラマティックナビゲーション

// UI コンポーネントのインポート（shadcn/ui）
import { Button } from "@/components/ui/button"  // スタイル付きボタンコンポーネント
import { Input } from "@/components/ui/input"    // スタイル付き入力フィールドコンポーネント

// カスタムAPI関連のインポート
import { apiClient, authUtils } from "@/lib/api-client"  // バックエンドAPIクライアントと認証ユーティリティ

/**
 * ホームページコンポーネント（認証画面）
 * 
 * 機能:
 * - ユーザー登録とログインフォームの表示
 * - 既存ユーザーの自動ログイン判定とリダイレクト
 * - 認証成功後のチャット画面への遷移
 * - エラーハンドリングとローディング状態の管理
 * 
 * @returns JSX.Element 認証画面のUIコンポーネント
 */
export default function HomePage() {
  // 🔽 認証フォームの状態管理
  const [isLogin, setIsLogin] = useState(true)      // ログイン/登録モードの切り替えフラグ
  const [username, setUsername] = useState("")      // 入力されたユーザー名
  const [password, setPassword] = useState("")      // 入力されたパスワード
  const [error, setError] = useState("")            // エラーメッセージの表示制御
  const [loading, setLoading] = useState(false)     // API処理中のローディング状態
  
  // Next.js のプログラマティックナビゲーション（画面遷移制御）
  const router = useRouter()

  // 🔽 ページ初期化時の自動ログイン判定
  // ブラウザのlocalStorageにJWTトークンが保存されている場合、
  // 既にログイン済みと判断してチャット画面へ自動リダイレクト
  useEffect(() => {
    if (authUtils.isAuthenticated()) {
      router.replace("/chat")  // replace()で履歴に残さずリダイレクト
    }
  }, [router])  // routerが変更された時のみ実行

  /**
   * 認証フォーム送信時のハンドラー関数
   * ログインモードまたは新規登録モードに応じて適切なAPI呼び出しを実行
   * 
   * @param e - フォーム送信イベント
   */
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()  // ブラウザデフォルトのフォーム送信を阻止
    setError("")        // 前回のエラーメッセージをクリア
    setLoading(true)    // ローディング状態を開始

    try {
      // 🔽 ログインモードの処理フロー
      if (isLogin) {
        // バックエンドAPIにログイン要求を送信
        const response = await apiClient.login(username, password)
        
        // API呼び出し失敗時のエラーハンドリング
        if (!response.success) {
          setError(response.error || "Login failed")
          return
        }

        // ログイン成功：JWTトークンをlocalStorageに保存してチャット画面へ遷移
        if (response.data?.access_token) {
          authUtils.setToken(response.data.access_token)  // トークンをブラウザに保存
          router.push("/chat")                            // チャット画面にリダイレクト
        }
      } else {
        // 🔽 新規登録モードの処理フロー
        // バックエンドAPIに新規登録要求を送信
        const response = await apiClient.register(username, password)
        
        // API呼び出し失敗時のエラーハンドリング
        if (!response.success) {
          setError(response.error || "Registration failed")
          return
        }

        // 登録成功：フォームをリセットしてログインモードに切り替え
        if (response.data?.message) {
          setIsLogin(true)     // ログインモードに自動切り替え
          setError("")         // エラーメッセージをクリア
          setUsername("")      // フォーム入力値をリセット
          setPassword("")      // フォーム入力値をリセット
          alert("Registration successful! Please log in.")  // 成功通知
        }
      }
    } catch (err) {
      // ネットワークエラーや予期しないエラーのハンドリング
      setError("An error occurred during authentication")
      console.error("Auth error:", err)
    } finally {
      setLoading(false)  // ローディング状態を終了
    }
  }

  // 🔽 ここから画面の描画部分（フォームUI）
  return (
    // w-full: 親の SidebarProvider(flex コンテナ) を満たして中央寄せを効かせる（これが無いと内容幅に縮んで左寄りになる）
    // 位置: モバイルは上寄せ(items-start)、sm以上は縦中央(items-center)。余白もメディアクエリで調整
    <div className="min-h-screen w-full bg-white dark:bg-black flex items-start sm:items-center justify-center px-4 pt-12 pb-8 sm:py-12">
      {/* 幅: max-w をブレークポイントごとに拡大 */}
      <div className="w-full max-w-sm sm:max-w-md lg:max-w-lg mx-auto">
        {/* Logo & Title */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">💬</div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            GPT Clone
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            {isLogin ? "Welcome back" : "Create your account"}
          </p>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleAuth} className="space-y-4">
          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Username Input */}
          <div>
            <Input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
            />
          </div>

          {/* Password Input */}
          <div>
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={loading || !username || !password}
            className="w-full bg-gray-900 dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 rounded-lg font-medium py-2.5"
          >
            {loading ? "Loading..." : isLogin ? "Login" : "Sign up"}
          </Button>
        </form>

        {/* Toggle Login/Signup */}
        <div className="mt-6 text-center">
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setError("")
              }}
              className="text-gray-900 dark:text-white font-semibold hover:underline"
            >
              {isLogin ? "Sign up" : "Login"}
            </button>
          </p>
        </div>

        {/* Info Text */}
        <div className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
          <p>This is a demo application.</p>
          <p className="mt-1">Use any username and password to get started.</p>
        </div>
      </div>
    </div>
  )
}