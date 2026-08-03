// バックエンドAPIクライアントライブラリ
// FastAPI サーバーとの通信を抽象化し、型安全なAPI呼び出しを提供
// 認証、チャット、エラーハンドリングを統一的に管理

// バックエンドAPIのベースURL（環境変数から取得、デフォルトはlocalhost）
// 末尾スラッシュを除去: env に "https://api.example.com/" が入っても `//auth/...` の二重スラッシュ
// （Vercel が 308 リダイレクトを返し CORS でブロックされる）を防ぐ
const API_BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "")

// 共通APIレスポンス型定義
interface ApiResponse<T> {
  data?: T           // 成功時のデータペイロード
  message?: string   // 成功メッセージ
  error?: string     // エラーメッセージ
  success: boolean   // 処理成功/失敗フラグ
}

// ログインAPI応答の型定義
interface LoginResponse {
  access_token: string  // JWTアクセストークン
  token_type: string    // トークンタイプ（通常は "bearer"）
}

// 新規登録API応答の型定義
interface RegisterResponse {
  message: string  // 登録完了メッセージ
}

// チャットAPI応答の型定義
interface ChatResponse {
  user: string              // 送信ユーザー名
  response: string          // GPTからの応答内容
  conversation_id?: string  // 会話セッションID（新規作成時に付与）
  chat_id?: number         // チャットレコードの一意ID
  title?: string           // サイドバー表示用のタイトル
}

// メインAPIクライアントオブジェクト
// 全てのバックエンドAPI呼び出しを集約し、型安全性とエラーハンドリングを提供
export const apiClient = {
  /**
   * ユーザーログインAPI
   * ユーザー名とパスワードでバックエンド認証を実行し、JWTトークンを取得
   * 
   * @param username - ログインユーザー名
   * @param password - ログインパスワード
   * @returns Promise<ApiResponse<LoginResponse>> - JWTトークンを含む応答
   */
  async login(username: string, password: string): Promise<ApiResponse<LoginResponse>> {
    try {
      // FormData形式でリクエストボディを構築（FastAPIのForm(...)パラメーター対応）
      const formData = new FormData()
      formData.append("username", username)
      formData.append("password", password)

      // バックエンドの /auth/login エンドポイントに POST リクエスト
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,  // multipart/form-data として送信
      })

      // HTTP ステータスコードが200番台以外の場合のエラーハンドリング
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Login failed" }
      }

      // 成功時のレスポンスをパースしてJWTトークンを取得
      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      // ネットワークエラーやJSON解析エラーなどの例外処理
      return { success: false, error: (error as Error).message }
    }
  },

  /**
   * 新規ユーザー登録API
   * 新しいユーザーアカウントをバックエンドに作成
   * 
   * @param username - 登録するユーザー名
   * @param password - 登録するパスワード
   * @returns Promise<ApiResponse<RegisterResponse>> - 登録結果メッセージ
   */
  async register(username: string, password: string): Promise<ApiResponse<RegisterResponse>> {
    try {
      // FormData形式でリクエストボディを構築
      const formData = new FormData()
      formData.append("username", username)
      formData.append("password", password)

      // バックエンドの /auth/register エンドポイントに POST リクエスト
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        body: formData,  // multipart/form-data として送信
      })

      // HTTP エラー（400番台、500番台）の処理
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Registration failed" }
      }

      // 登録成功時のレスポンス処理
      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      // ネットワークエラーなどの例外処理
      return { success: false, error: (error as Error).message }
    }
  },

  /**
   * チャットメッセージ送信API
   * ユーザーメッセージをGPTに送信し、応答を取得
   * 会話履歴を含めてコンテキストを保持した対話が可能
   * 
   * @param message - 送信するユーザーメッセージ
   * @param conversationId - 既存会話のID（新規会話の場合はundefined）
   * @param conversationHistory - 過去の会話履歴（コンテキスト保持用）
   * @returns Promise<ApiResponse<ChatResponse>> - GPT応答と会話情報
   */
  async sendMessage(message: string, conversationId?: string, conversationHistory?: Array<{ role: string; content: string }>): Promise<ApiResponse<ChatResponse>> {
    try {
      // 認証トークンの取得と検証
      const token = authUtils.getToken()
      if (!token) {
        return { success: false, error: "No authentication token" }
      }

      // FormData形式でリクエストボディを構築
      const formData = new FormData()
      formData.append("message", message)      // ユーザーの新しいメッセージ
      formData.append("token", token)          // JWT認証トークン
      
      // 既存会話への続きの場合、会話IDを送信
      if (conversationId) {
        formData.append("conversation_id", conversationId)
      }
      
      // 会話履歴をJSON文字列として送信（GPTのコンテキスト保持用）
      if (conversationHistory && conversationHistory.length > 0) {
        formData.append("conversation_history", JSON.stringify(conversationHistory))
      }

      // バックエンドの /chat/ エンドポイントに POST リクエスト
      const response = await fetch(`${API_BASE_URL}/chat/`, {
        method: "POST",
        body: formData,
      })

      // 認証エラー（401）の特別処理：自動ログアウト
      if (response.status === 401) {
        authUtils.clearToken()           // ローカルトークンを削除
        if (typeof window !== "undefined") {
          window.location.href = "/"     // ログイン画面にリダイレクト
        }
        return { success: false, error: "Unauthorized" }
      }

      // その他のHTTPエラーの処理
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return { success: false, error: errorData.detail || "Chat request failed" }
      }

      // 成功時：GPTの応答と会話メタデータを取得
      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      // ネットワークエラーなどの例外処理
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

// 認証管理ユーティリティ
// JWTトークンのブラウザ保存・取得・削除と認証状態の判定を提供
export const authUtils = {
  /**
   * JWTトークンをブラウザのlocalStorageに保存
   * 
   * @param token - 保存するJWTアクセストークン
   */
  setToken(token: string) {
    // サーバーサイドレンダリング時の安全性確保（windowオブジェクトの存在確認）
    if (typeof window !== "undefined") {
      localStorage.setItem("access_token", token)
    }
  },

  /**
   * ブラウザのlocalStorageからJWTトークンを取得
   * 
   * @returns string | null - 保存されたトークンまたはnull
   */
  getToken() {
    // サーバーサイドレンダリング時は常にnullを返す
    if (typeof window !== "undefined") {
      return localStorage.getItem("access_token")
    }
    return null
  },

  /**
   * ブラウザのlocalStorageからJWTトークンを削除
   * ログアウト処理で使用
   */
  clearToken() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token")
    }
  },

  /**
   * ユーザーの認証状態を判定
   * 
   * @returns boolean - トークンが存在すればtrue、なければfalse
   */
  isAuthenticated() {
    return this.getToken() !== null
  },
}
