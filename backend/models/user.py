# backend/models/user.py
# ユーザーアカウント情報を管理するデータベースモデル
# 認証に必要なユーザー名とハッシュ化パスワードを保存

from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from backend.db import Base

class User(Base):
    """
    ユーザーアカウントのデータベースモデル
    
    テーブル構造:
    - id: 主キー（自動採番）
    - username: ログイン用のユーザー名（一意制約）
    - hashed_password: bcryptでハッシュ化されたパスワード
    - created_at: アカウント作成日時
    
    セキュリティ:
    - パスワードは必ずハッシュ化して保存（平文保存禁止）
    - ユーザー名には一意制約を設定（重複登録防止）
    """
    __tablename__ = "users"  # データベース上のテーブル名

    # 主キー：自動採番される一意のユーザーID
    id = Column(Integer, primary_key=True, index=True)
    
    # ユーザー名：ログイン時の識別子（重複不可、空値不可）
    username = Column(String(255), unique=True, nullable=False)
    
    # ハッシュ化パスワード：bcryptで安全にハッシュ化されたパスワード
    hashed_password = Column(String(255), nullable=False)
    
    # 作成日時：アカウント登録時のタイムスタンプ（UTC）
    created_at = Column(DateTime, default=datetime.utcnow)
