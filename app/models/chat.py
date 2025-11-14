# app/models/chat.py
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from datetime import datetime
from app.db import Base

class Chat(Base):
    __tablename__ = "chats"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), ForeignKey("users.username"))
    # ★ 同じ会話セッションを識別するためのID
    conversation_id = Column(String(255), nullable=False, index=True)
    user_message = Column(String(2000), nullable=False)
    gpt_response = Column(String(5000), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    # ★ サイドバー用のチャットタイトル（任意）
    #   null 許可にしておくと、既存レコードにも優しい
    title = Column(String(255), nullable=True)
