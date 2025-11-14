# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, chat
from dotenv import load_dotenv
from app.db import Base, engine
from app.models import user as user_model, chat as chat_model
import os

# .env ファイルの読み込み
load_dotenv()

# FastAPIアプリのインスタンスを作成
app = FastAPI(title="GPT Clone API", version="1.0.0")

# アプリ起動時にデータベースのテーブルを自動作成する
@app.on_event("startup")
def on_startup():
    # User, ChatモデルがBaseに登録された状態でテーブルを作成
    Base.metadata.create_all(bind=engine)

# フロントエンド(Next.js)からのアクセスを許可するオリジン
# origins = [
#     "http://localhost:3000",
#     "http://127.0.0.1:3000",
# ]

# CORS設定（開発用）：すべてのオリジンからのアクセスを許可
# ※ JWT は localStorage で管理しているので、Cookie ベースの認証ではなく
#   allow_credentials は False にしてシンプルに動かします。
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # すべてのオリジンからのアクセスを許可
    allow_credentials=False,       # Cookie 認証は使わないので False でOK
    allow_methods=["*"],          # すべてのHTTPメソッドを許可（GET, POSTなど）
    allow_headers=["*"],          # すべてのヘッダーを許可
)

# ルーターの登録
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(chat.router, prefix="/chat", tags=["Chat"])

# 動作確認用のルート
@app.get("/")
def root():
    return {"message": "GPT Clone API is running 🚀"}
