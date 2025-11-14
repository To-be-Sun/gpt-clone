"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiClient, authUtils } from "@/lib/api-client"

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md p-8 bg-card rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold mb-6 text-center">{isLogin ? "Login" : "Sign Up"}</h1>

        {error && <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded">{error}</div>}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Username</label>
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              disabled={loading}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
              required
            />
          </div>

          <Button type="submit" disabled={loading || !username || !password} className="w-full">
            {loading ? "Loading..." : isLogin ? "Login" : "Sign Up"}
          </Button>
        </form>

        <div className="mt-4 text-center">
          <p className="text-sm text-muted-foreground">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => {
                setIsLogin(!isLogin)
                setError("")
                setUsername("")
                setPassword("")
              }}
              className="text-primary hover:underline"
              disabled={loading}
            >
              {isLogin ? "Sign Up" : "Login"}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
