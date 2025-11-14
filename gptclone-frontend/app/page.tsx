// 🔽 クライアントコンポーネントとして動作させるための宣言

// 🔽 必要なReactフック・Next.jsルーター・UIコンポーネント・APIクライアントを読み込む
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiClient, authUtils } from "@/lib/api-client"

export default function HomePage() {
  // 🔽 ログイン/登録フォームで使用する状態変数を定義
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  // 🔽 ページ読み込み時：既にJWTトークンがある（=ログイン済み）場合はチャットページへ自動リダイレクト
  useEffect(() => {
    if (authUtils.isAuthenticated()) {
      router.replace("/chat")
    }
  }, [router])

  // 🔽 ログイン or 新規登録の認証処理を実行するメイン関数
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      // 🔽 ログインモードの場合の処理
      if (isLogin) {
        const response = await apiClient.login(username, password)
        
        if (!response.success) {
          setError(response.error || "Login failed")
          return
        }

        if (response.data?.access_token) {
          authUtils.setToken(response.data.access_token)
          router.push("/chat")
        }
      } else {
        // 🔽 新規登録モードの場合の処理
        const response = await apiClient.register(username, password)
        
        if (!response.success) {
          setError(response.error || "Registration failed")
          return
        }

        if (response.data?.message) {
          // 登録成功時は自動的にログインモードに切り替え
          setIsLogin(true)
          setError("")
          setUsername("")
          setPassword("")
          alert("Registration successful! Please log in.")
        }
      }
    } catch (err) {
      setError("An error occurred during authentication")
      console.error("Auth error:", err)
    } finally {
      setLoading(false)
    }
  }

  // 🔽 ここから画面の描画部分（フォームUI）
  return (
    <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">💬</div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            GPT Clone
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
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