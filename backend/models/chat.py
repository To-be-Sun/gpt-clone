# backend/models/chat.py
# チャット履歴を管理するデータベースモデル
# ユーザーとGPTの会話をターン単位で保存し、複数ターンの会話セッションを管理

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from datetime import datetime
from backend.db import Base

class Chat(Base):
    """
    チャット履歴のデータベースモデル
    
    テーブル構造:
    - id: 主キー（各ターンの一意ID）
    - username: 会話の所有者（外部キー）
    - conversation_id: 会話セッションの識別子（複数ターンをグループ化）
    - user_message: ユーザーの発言内容
    - gpt_response: GPTの応答内容
    - title: サイドバー表示用のタイトル（会話の最初のメッセージから生成）
    - created_at: 発言日時
    
    設計思想:
    - 1レコード = 1ターン（ユーザー発言 + GPT応答）
    - conversation_idで複数ターンの会話をグループ化
    - 同一セッション内の会話履歴を時系列で管理
    """
    __tablename__ = "chats"  # データベース上のテーブル名

    # 主キー：各チャットターンの一意識別子
    id = Column(Integer, primary_key=True, index=True)
    
    # 外部キー：チャット履歴の所有ユーザー（users.username参照）
    username = Column(String(255), ForeignKey("users.username"))
    
    # 会話セッション識別子：同じ会話の複数ターンをグループ化するためのUUID
    # インデックス付きで高速検索を可能にする
    conversation_id = Column(String(255), nullable=False, index=True)
    
    # ユーザーメッセージ：そのターンでのユーザーの発言内容
    user_message = Column(String(2000), nullable=False)
    
    # GPT応答：そのターンでのGPTの応答内容
    gpt_response = Column(String(5000), nullable=False)
    
    # 発言日時：そのターンが作成された日時（UTC）
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # 会話タイトル：サイドバー表示用（通常は会話の最初のメッセージから生成）
    # NULL許可で既存データとの互換性を保持
    title = Column(String(255), nullable=True)
