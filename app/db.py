# app/db.py
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

# .env ファイルの読み込み
load_dotenv()

# データベースURLを.envから取得（例: sqlite:///./app.db）
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./app.db")

# SQLAlchemyエンジンを作成
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

# セッションの作成（DB接続）
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Baseクラス（モデルの親クラス）
Base = declarative_base()

# 依存関数：FastAPIのDependsで使用
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
