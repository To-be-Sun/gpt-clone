# backend/db.py
# データベース接続とセッション管理の設定
# SQLAlchemyを使用してデータベースとの接続を抽象化し、ORMを提供

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

# 環境変数の読み込み（.envファイルからデータベース接続情報を取得）
load_dotenv()

# データベース接続URLを環境変数から取得
# 優先順位: DATABASE_URL → POSTGRES_URL（Vercel Postgres が自動設定する変数）→ SQLite(ローカル既定)
DATABASE_URL = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or "sqlite:///./app.db"

# Vercel Postgres / Heroku 等は "postgres://" スキームを使うが、SQLAlchemy 2 は "postgresql://" を要求するため正規化
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# SQLAlchemyエンジンの作成
# エンジンはデータベースへの接続プールを管理し、SQL実行の基盤となる
engine = create_engine(
    DATABASE_URL,
    # SQLite使用時のスレッドセーフティ設定（他のDBでは不要）
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {},
    # サーバーレス(Vercel)では接続がインスタンス間で切れることがあるため、使用前に生存確認する
    pool_pre_ping=True,
)

# データベースセッションファクトリーの作成
# セッションは個々のデータベース操作のトランザクションを管理
SessionLocal = sessionmaker(
    autocommit=False,  # 明示的なcommitが必要（トランザクション管理の安全性確保）
    autoflush=False,   # 自動フラッシュを無効化（明示的な制御）
    bind=engine        # 作成したエンジンにバインド
)

# ORMモデルの基底クラス
# すべてのデータベースモデル（User, Chat等）がこのクラスを継承する
Base = declarative_base()

# FastAPI依存注入用のデータベースセッション取得関数
def get_db():
    """
    APIエンドポイントで使用するデータベースセッションを提供する依存関数
    FastAPIのDepends()と組み合わせて使用し、自動的にセッション管理を行う
    
    Yields:
        Session: データベースセッション
    
    Note:
        try-finally構文でセッションのクローズを保証し、メモリリークを防ぐ
    """
    db = SessionLocal()  # 新しいセッションを作成
    try:
        yield db         # セッションをエンドポイント関数に提供
    finally:
        db.close()       # 処理完了後に必ずセッションをクローズ
