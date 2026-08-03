# backend/main.py
# GPT Cloneアプリケーションのメインエントリーポイント
# FastAPIを使用してREST APIサーバーを構築し、フロントエンドからの認証・チャット要求を処理する

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import auth, chat
from dotenv import load_dotenv
from backend.db import Base, engine
from backend.models import user as user_model, chat as chat_model
import os

# 環境変数の読み込み（.envファイルからOpenAI API KeyやJWT設定などを取得）
load_dotenv()

# FastAPIアプリケーションのインスタンスを作成
# title: API文書（Swagger UI）に表示されるタイトル
# version: APIのバージョン番号
app = FastAPI(title="GPT Clone API", version="1.0.0")

# アプリケーション起動時のイベントハンドラー
# データベーステーブルを自動作成して初期化処理を実行する
@app.on_event("startup")
def on_startup():
    """
    サーバー起動時に実行される初期化処理
    SQLAlchemyのモデル定義に基づいて、データベーステーブルを作成する
    既存テーブルには影響せず、新しいテーブルのみ作成される
    """
    # User, ChatモデルがBaseクラスに登録された状態でテーブルを作成
    # engine: データベース接続エンジン（db.pyで定義）
    Base.metadata.create_all(bind=engine)

# フロントエンド(Next.js)からのアクセスを許可するオリジン
# origins = [
#     "http://localhost:3000",
#     "http://127.0.0.1:3000",
# ]

# CORS（Cross-Origin Resource Sharing）設定
# フロントエンドのNext.jsアプリ（通常localhost:3000）から
# バックエンドAPI（localhost:8000）へのクロスオリジンアクセスを許可する
# 本番環境では特定のオリジンのみ許可することを推奨
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # すべてのオリジンからのアクセスを許可（開発用）
    allow_credentials=False,       # Cookie認証は使わず、JWTをlocalStorageで管理するためFalse
    allow_methods=["*"],          # GET, POST, PUT, DELETE等すべてのHTTPメソッドを許可
    allow_headers=["*"],          # Authorization, Content-Type等すべてのヘッダーを許可
)

# APIルーターの登録
# 各機能ごとに分離されたルーターをメインアプリに統合する
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])  # 認証関連のエンドポイント（/auth/*）
app.include_router(chat.router, prefix="/chat", tags=["Chat"])           # チャット関連のエンドポイント（/chat/*）

# ルートエンドポイント：API動作確認用
@app.get("/")
def root():
    """
    APIサーバーの動作確認用エンドポイント
    ブラウザで http://localhost:8000/ にアクセスして動作確認が可能
    
    Returns:
        dict: サーバー稼働状況を示すメッセージ
    """
    return {"message": "GPT Clone API is running 🚀"}
