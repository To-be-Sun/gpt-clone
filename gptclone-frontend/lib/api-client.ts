// バックエンドのAPIクライアント - FastAPI対応

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

interface ApiResponse<T> {
  data?: T
  message?: string
  error?: string
  success: boolean
}

interface LoginResponse {
  access_token: string
  token_type: string
}

interface RegisterResponse {
  message: string
}

interface ChatResponse {
  user: string
  response: string
  conversation_id?: string
  chat_id?: number
  title?: string
}

export const apiClient = {
  // 認証系API
  async login(username: string, password: string): Promise<ApiResponse<LoginResponse>> {
    try {
      const formData = new FormData()
      formData.append("username", username)
      formData.append("password", password)

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Login failed" }
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  },

  async register(username: string, password: string): Promise<ApiResponse<RegisterResponse>> {
    try {
      const formData = new FormData()
      formData.append("username", username)
      formData.append("password", password)

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Registration failed" }
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  },

  // チャット系API
  async sendMessage(message: string, conversationId?: string, conversationHistory?: Array<{ role: string; content: string }>): Promise<ApiResponse<ChatResponse>> {
    try {
      const token = authUtils.getToken()
      if (!token) {
        return { success: false, error: "No authentication token" }
      }

      const formData = new FormData()
      formData.append("message", message)
      formData.append("token", token)
      if (conversationId) {
        formData.append("conversation_id", conversationId)
      }
      // 会話履歴をJSONとして送信
      if (conversationHistory && conversationHistory.length > 0) {
        formData.append("conversation_history", JSON.stringify(conversationHistory))
      }

      const response = await fetch(`${API_BASE_URL}/chat/`, {
        method: "POST",
        body: formData,
      })

      if (response.status === 401) {
        authUtils.clearToken()
        if (typeof window !== "undefined") {
          window.location.href = "/"
        }
        return { success: false, error: "Unauthorized" }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Chat request failed" }
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  },

  // 汎用メソッド
  async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    try {
      const token = authUtils.getToken()
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      }

      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers,
      })

      if (response.status === 401) {
        authUtils.clearToken()
        if (typeof window !== "undefined") {
          window.location.href = "/"
        }
        return { success: false, error: "Unauthorized" }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Request failed" }
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  },
}

// 認証用ユーティリティ
export const authUtils = {
  setToken(token: string) {
    if (typeof window !== "undefined") {
      localStorage.setItem("access_token", token)
    }
  },

  getToken() {
    if (typeof window !== "undefined") {
      return localStorage.getItem("access_token")
    }
    return null
  },

  clearToken() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token")
    }
  },

  isAuthenticated() {
    return this.getToken() !== null
  },
}
