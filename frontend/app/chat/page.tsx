// GPT Clone チャット画面メインコンポーネント
// リアルタイムチャット、会話履歴管理、サイドバーナビゲーションを統合

"use client"  // クライアントサイドレンダリング指定

// React関連インポート
import { useState, useEffect, useRef } from "react"    // 状態管理、副作用、DOM参照
import { useRouter } from "next/navigation"             // Next.js ナビゲーション

// UIコンポーネント（shadcn/ui）
import { Button } from "@/components/ui/button"         // スタイル付きボタン
import { Input } from "@/components/ui/input"           // スタイル付き入力フィールド
import { Textarea } from "@/components/ui/textarea"     // 複数行テキスト入力
import { Card, CardContent } from "@/components/ui/card" // カードレイアウト
import { ScrollArea } from "@/components/ui/scroll-area" // スクロール可能領域

// アイコン（Lucide React）
import { Plus, LogOut, Trash2, Edit2, Menu, MessageCircle } from "lucide-react"

// サイドバー関連コンポーネント
import {
  Sidebar,           // サイドバーコンテナ
  SidebarContent,    // サイドバーメインコンテンツ
  SidebarHeader,     // サイドバーヘッダー
  SidebarFooter,     // サイドバーフッター
  SidebarTrigger,    // サイドバー開閉トリガー
  useSidebar,        // サイドバー状態管理フック
} from "@/components/ui/sidebar"

// カスタムAPI・認証ライブラリ
import { apiClient, authUtils } from "@/lib/api-client"

interface Message {
  id: string
  user: string
  message: string
  response: string
  timestamp: Date
}

interface ChatLog {
  id: number
  conversation_id: string
  title?: string | null
  user_message?: string
  gpt_response?: string
  created_at: string
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [currentMessage, setCurrentMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [username, setUsername] = useState("")
  const [chatLogs, setChatLogs] = useState<ChatLog[]>([])
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null)
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const router = useRouter()
  const { toggleSidebar } = useSidebar()
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const fetchChatLogs = async () => {
    const token = authUtils.getToken()
    if (!token) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"
      console.log("Fetching chat logs from:", `${baseUrl}/chat/logs`)
      const res = await fetch(`${baseUrl}/chat/logs`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      console.log("Chat logs response status:", res.status)
      if (!res.ok) {
        const errorText = await res.text()
        console.error("Failed to fetch chat logs:", errorText)
        return
      }

      const data = await res.json()
      console.log("Chat logs data:", data)
      if (data.success && Array.isArray(data.chats)) {
        setChatLogs(data.chats)
      }
    } catch (err) {
      console.error("Error fetching chat logs", err)
    }
  }

  const handleSelectChat = async (log: ChatLog) => {
    console.log("Selected chat:", log)
    setSelectedChatId(log.id)
    setCurrentConversationId(log.conversation_id)

    const token = authUtils.getToken()
    const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

    // フォールバック：サマリ情報だけで 1 ターン分を表示
    const fallbackToSingleMessage = () => {
      const time = new Date(log.created_at)
      const singleMessage: Message = {
        id: String(log.id),
        user: username || "User",
        message: log.user_message || "",
        response: log.gpt_response || "",
        timestamp: time,
      }
      console.log("Using fallback message:", singleMessage)
      setMessages([singleMessage])
    }

    // トークンがなければフォールバック
    if (!token) {
      console.warn("No token found, using fallback")
      fallbackToSingleMessage()
      return
    }

    try {
      const res = await fetch(`${baseUrl}/chat/${log.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      console.log("Chat detail response status:", res.status)
      if (!res.ok) {
        console.error("Failed to fetch chat detail:", await res.text())
        fallbackToSingleMessage()
        return
      }

      const data = await res.json()
      console.log("Chat detail data:", data)

      // バックエンドがmessages配列形式で返す場合に対応
      if (data.messages && Array.isArray(data.messages)) {
        // messages配列は [user, assistant, user, assistant, ...] の形式
        const mappedMessages: Message[] = []

        // 2つずつペアにして処理
        for (let i = 0; i < data.messages.length; i += 2) {
          const userMsg = data.messages[i]
          const assistantMsg = data.messages[i + 1]

          if (userMsg && userMsg.role === "user" && assistantMsg && assistantMsg.role === "assistant") {
            mappedMessages.push({
              id: `msg-${i / 2}`,
              user: username || "User",
              message: userMsg.content || "",
              response: assistantMsg.content || "",
              timestamp: new Date(data.created_at || log.created_at),
            })
          }
        }

        if (mappedMessages.length > 0) {
          console.log("Mapped messages:", mappedMessages)
          setMessages(mappedMessages)
        } else {
          console.warn("No valid message pairs found in response")
          fallbackToSingleMessage()
        }
      } else {
        console.warn("No messages array in response, using fallback")
        fallbackToSingleMessage()
      }
    } catch (err) {
      console.error("Error fetching chat detail", err)
      fallbackToSingleMessage()
    }
  }

  const handleNewChat = () => {
    setSelectedChatId(null)
    setCurrentConversationId(null)
    setMessages([])
    setCurrentMessage("")
  }

  const handleRenameChat = async (log: ChatLog) => {
    const newTitle = window.prompt(
      "新しいチャットタイトルを入力してください",
      log.title || log.user_message || "新しいチャット"
    )
    if (!newTitle) return

    const token = authUtils.getToken()
    if (!token) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"
      const formData = new FormData()
      formData.append("new_title", newTitle)
      formData.append("token", token)

      const res = await fetch(`${baseUrl}/chat/${log.id}/rename`, {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        console.error("Failed to rename chat", await res.text())
        return
      }

      await fetchChatLogs()
    } catch (err) {
      console.error("Error renaming chat", err)
    }
  }

  const handleDeleteChat = async (log: ChatLog) => {
    const ok = window.confirm("このチャットを削除しますか？")
    if (!ok) return

    const token = authUtils.getToken()
    if (!token) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"
      const res = await fetch(`${baseUrl}/chat/${log.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!res.ok) {
        console.error("Failed to delete chat", await res.text())
        return
      }

      if (selectedChatId === log.id) {
        setSelectedChatId(null)
        setMessages([])
      }

      await fetchChatLogs()
    } catch (err) {
      console.error("Error deleting chat", err)
    }
  }

  // 認証状態確認
  useEffect(() => {
    if (!authUtils.isAuthenticated()) {
      router.push("/")
      return
    }

    // トークンからユーザー名を取得（簡易実装）
    const token = authUtils.getToken()
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setUsername(payload.sub || "Unknown User")
      } catch {
        setUsername("User")
      }

      fetchChatLogs()
    }
  }, [router])

  // メッセージ更新時に自動スクロール
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        // 次のフレームで実行（DOM更新後）
        setTimeout(() => {
          scrollElement.scrollTop = scrollElement.scrollHeight
        }, 0)
      }
    }
  }, [messages])

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return

    setIsLoading(true)
    setError("")

    const messageToSend = currentMessage.trim()
    setCurrentMessage("")

    try {
      // 現在のメッセージ履歴を会話履歴として送信（コンテキストを保持）
      const conversationHistory = messages.flatMap((msg) => [
        { role: "user", content: msg.message },
        { role: "assistant", content: msg.response },
      ])

      const response = await apiClient.sendMessage(
        messageToSend,
        currentConversationId || undefined,
        conversationHistory, // 会話履歴を送信
      )

      if (!response.success) {
        setError(response.error || "Failed to send message")
        setCurrentMessage(messageToSend) // メッセージを復元
        return
      }

      if (response.data) {
        // 新規会話の場合は会話IDを設定
        if (!currentConversationId && response.data.conversation_id) {
          setCurrentConversationId(response.data.conversation_id)
        }

        const newMessage: Message = {
          id: Date.now().toString(),
          user: response.data.user,
          message: messageToSend,
          response: response.data.response,
          timestamp: new Date(),
        }

        setMessages(prev => [...prev, newMessage])
        fetchChatLogs()
      }
    } catch (err) {
      setError("An error occurred while sending message")
      setCurrentMessage(messageToSend) // メッセージを復元
      console.error("Chat error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleLogout = () => {
    authUtils.clearToken()
    router.push("/")
  }

  return (
    <div className="flex h-screen bg-white dark:bg-black w-full">
      {/* Sidebar using shadcn components */}
      <Sidebar>
        <SidebarHeader className="p-4 border-b">
          <button
            onClick={handleNewChat}
            className="flex items-center justify-center gap-3 w-full px-4 py-2.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left text-sm font-medium text-gray-900 dark:text-white"
          >
            <Plus className="h-4 w-4" />
            <span>New chat</span>
          </button>
        </SidebarHeader>

        <SidebarContent>
          <div className="space-y-2 px-2">
            {chatLogs.length === 0 ? (
              <div className="text-xs text-gray-500 dark:text-gray-400 text-center py-8">
                No conversations yet.
              </div>
            ) : (
              chatLogs.map((log) => (
                <div key={log.id} className="group relative">
                  <button
                    onClick={() => handleSelectChat(log)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      selectedChatId === log.id
                        ? "bg-gray-200 dark:bg-gray-800 text-gray-900 dark:text-white"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <MessageCircle className="h-4 w-4 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                      <span className="truncate font-medium">
                        {log.title || log.user_message || "New conversation"}
                      </span>
                    </div>
                  </button>

                  {/* Action buttons - shown on hover */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRenameChat(log)
                      }}
                      className="p-1 hover:bg-gray-300 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                      title="Rename"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteChat(log)
                      }}
                      className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SidebarContent>

        <SidebarFooter className="p-3 border-t">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors text-sm font-medium"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </SidebarFooter>
      </Sidebar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-white dark:bg-black w-full h-screen">
        {/* Top Bar */}
        <header className="border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex items-center justify-between bg-white dark:bg-black flex-shrink-0">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="p-2 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-lg transition-colors text-gray-600 dark:text-gray-400" />
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">GPT Clone</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {username}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-gray-600 dark:text-gray-400"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Chat Content */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 w-full overflow-hidden">
          <div className="w-full px-6 py-8 space-y-6">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="text-4xl mb-4">💬</div>
                  <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                    Welcome to GPT Clone
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Start a conversation by typing a message below
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="space-y-3">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="max-w-[80%] bg-blue-500 text-white rounded-2xl px-4 py-2 break-words">
                      <p className="text-sm whitespace-pre-wrap">
                        {msg.message}
                      </p>
                    </div>
                  </div>

                  {/* Assistant Response */}
                  <div className="flex justify-start">
                    <div className="max-w-[80%] bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-2xl px-4 py-2 break-words">
                      <p className="text-sm whitespace-pre-wrap">
                        {msg.response}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        {/* Input Area - Fixed at bottom */}
        <div className="bg-white dark:bg-black px-6 py-4 flex-shrink-0 w-full bottom-0">
          <div className="">
            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <Textarea
                value={currentMessage}
                onChange={(e) => setCurrentMessage(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Message GPT Clone..."
                disabled={isLoading}
                className="min-h-[48px] max-h-[150px] resize-none rounded-2xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!currentMessage.trim() || isLoading}
                className="px-5 h-[48px] rounded-2xl flex-shrink-0"
                size="lg"
              >
                {isLoading ? "..." : "Send"}
              </Button>
            </div>

            {currentMessage.length > 0 && (
              <div className="text-xs text-gray-400 mt-2 text-right">
                {currentMessage.length} characters
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
