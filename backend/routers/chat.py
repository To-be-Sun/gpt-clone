# backend/routers/chat.py
# チャット機能のAPIエンドポイント群
# GPTとの会話、履歴管理、会話の作成・削除・名前変更機能を提供

from fastapi import APIRouter, Depends, HTTPException, Form, Query, Request
from sqlalchemy.orm import Session
from openai import AuthenticationError, RateLimitError, APIStatusError
from backend.services import openai as openai_service
from backend.models import chat as chat_model
from backend.utils import security
from backend.db import get_db
import uuid
from datetime import datetime

# チャット関連のAPIルーターを作成
# このルーターは main.py で "/chat" プレフィックス付きで登録される
router = APIRouter()


# チャット送信エンドポイント
@router.post("/")
def chat(
    message: str = Form(...),  # フロントエンドから送信されたメッセージ（FormDataの"message"）
    token: str = Form(...),    # ログイン時に発行されたJWTトークン（FormDataの"token"）
    conversation_id: str = Form(None),  # 既存の会話ID（新規の場合はNone）
    conversation_history: str = Form(None),  # JSONフォーマットの会話履歴
    db: Session = Depends(get_db),  # データベースセッションを取得
):
    # トークンの検証
    username = security.verify_token(token)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    # 会話履歴をパースして、OpenAI API に送信用のメッセージリストを構成
    import json
    messages_for_openai = []
    
    if conversation_history:
        try:
            # JSON形式の会話履歴をパース
            history = json.loads(conversation_history)
            messages_for_openai.extend(history)
        except json.JSONDecodeError:
            print("Failed to parse conversation_history JSON")
    
    # 新しいメッセージを追加
    messages_for_openai.append({"role": "user", "content": message})

    # GPT API呼び出し（会話履歴を含める）
    # OpenAI 由来のエラーは種類に応じて適切なHTTPステータスと分かりやすいメッセージに変換する
    try:
        response = openai_service.generate_response_with_history(messages_for_openai)
    except RuntimeError as e:
        # APIキー未設定（サービス層の _get_client が送出）
        raise HTTPException(status_code=503, detail=str(e))
    except AuthenticationError:
        raise HTTPException(status_code=502, detail="OpenAI rejected the API key. Check OPENAI_API_KEY.")
    except (RateLimitError, APIStatusError) as e:
        # クレジット不足(insufficient_quota)やレート制限。課金の問題はコードでは解決できない旨を明示。
        status = getattr(e, "status_code", 429)
        detail = "OpenAI request failed."
        try:
            body = getattr(e, "body", None) or {}
            code = body.get("code") if isinstance(body, dict) else None
            msg = body.get("message") if isinstance(body, dict) else None
            if code == "insufficient_quota" or "credit" in (msg or "").lower():
                detail = ("Your OpenAI account has no remaining credits/quota. "
                          "Add billing credits at https://platform.openai.com/settings/organization/billing/")
            elif msg:
                detail = f"OpenAI error: {msg}"
        except Exception:
            pass
        raise HTTPException(status_code=502 if status >= 500 else status, detail=detail)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"OpenAI request failed: {e}")

    # 新規会話か既存会話かを判定
    if not conversation_id:
        # 新規会話の場合はUUIDを生成
        conversation_id = str(uuid.uuid4())
        # サイドバー用タイトル（最初のメッセージから）
        title = message.strip()[:20] or "新しいチャット"
    else:
        # 既存会話の場合はタイトルは更新しない
        title = None

    # チャット履歴をDBに保存
    new_chat = chat_model.Chat(
        username=username,
        conversation_id=conversation_id,
        user_message=message,
        gpt_response=response,
        title=title,
    )
    db.add(new_chat)
    db.commit()
    db.refresh(new_chat)

    # フロントエンドがサイドバーを更新できるように、会話IDとタイトルも返す
    return {
        "user": username,
        "response": response,
        "conversation_id": conversation_id,
        "chat_id": new_chat.id,
        "title": new_chat.title,
    }

# チャット一覧を取得するエンドポイント（サイドバー用）
# 会話単位で最新のレコードを取得
@router.get("/logs")
def get_chat_logs(
    request: Request,
    db: Session = Depends(get_db),
):
    # Authorizationヘッダーからトークンを取得
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header.split(" ", 1)[1]

    # トークンの検証
    username = security.verify_token(token)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    # ユーザーの全チャットを取得
    all_chats = (
        db.query(chat_model.Chat)
        .filter(chat_model.Chat.username == username)
        .order_by(chat_model.Chat.created_at.desc())
        .all()
    )

    # conversation_id 単位でまとめる（最新のレコードを代表として使用）
    conversations = {}
    for chat in all_chats:
        conv_id = chat.conversation_id
        if conv_id not in conversations:
            conversations[conv_id] = chat

    print(f"DEBUG: get_chat_logs called for user: {username}, found {len(conversations)} conversations")

    # サイドバー表示用の軽い情報だけ返す
    return {
        "success": True,
        "chats": [
            {
                "id": chat.id,
                "conversation_id": chat.conversation_id,
                "title": chat.title or (chat.user_message or "").strip()[:20] or "新しいチャット",
                "created_at": chat.created_at,
            }
            for chat in conversations.values()
        ],
    }

# 単一チャット（会話）の詳細を取得するエンドポイント
# chat_idに対応するレコードの conversation_id を取得し、
# その conversation_id を持つ全レコードを返す
@router.get("/{chat_id}")
def get_chat_detail(
    chat_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    # Authorizationヘッダーからトークンを取得
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header.split(" ", 1)[1]

    # トークンの検証
    username = security.verify_token(token)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    # 指定されたIDのチャットを取得（権限確認）
    target_chat = (
        db.query(chat_model.Chat)
        .filter(
            chat_model.Chat.id == chat_id,
            chat_model.Chat.username == username,
        )
        .first()
    )

    if target_chat is None:
        print(f"DEBUG: Chat {chat_id} not found for user {username}")
        raise HTTPException(status_code=404, detail="Chat not found")

    # その conversation_id に属する全レコードを新しい順に取得
    conversation_id = target_chat.conversation_id
    all_messages = (
        db.query(chat_model.Chat)
        .filter(
            chat_model.Chat.conversation_id == conversation_id,
            chat_model.Chat.username == username,
        )
        .order_by(chat_model.Chat.created_at.asc())
        .all()
    )

    print(f"DEBUG: get_chat_detail called for chat_id: {chat_id}, conversation_id: {conversation_id}")
    print(f"DEBUG: Found {len(all_messages)} messages in this conversation")

    # conversation内の全メッセージをarray形式で返す
    messages = []
    for msg in all_messages:
        messages.append({"role": "user", "content": msg.user_message})
        messages.append({"role": "assistant", "content": msg.gpt_response})

    return {
        "id": chat_id,
        "conversation_id": conversation_id,
        "title": target_chat.title or (target_chat.user_message or "").strip()[:20] or "新しいチャット",
        "created_at": target_chat.created_at,
        "messages": messages,
    }

# チャットタイトルを変更するエンドポイント
@router.post("/{chat_id}/rename")
def rename_chat(
    chat_id: int,
    new_title: str = Form(..., description="新しいチャットタイトル"),
    token: str = Form(..., description="ログイン時に発行されたJWTトークン"),
    db: Session = Depends(get_db),
):
    username = security.verify_token(token)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    chat = (
        db.query(chat_model.Chat)
        .filter(
            chat_model.Chat.id == chat_id,
            chat_model.Chat.username == username,
        )
        .first()
    )
    if chat is None:
        raise HTTPException(status_code=404, detail="Chat not found")

    chat.title = new_title.strip() or "新しいチャット"
    db.commit()
    db.refresh(chat)

    return {
        "id": chat.id,
        "conversation_id": chat.conversation_id,
        "title": chat.title,
        "created_at": chat.created_at,
    }


# チャット（会話）を削除するエンドポイント
# conversation_id に属する全レコードを削除
@router.delete("/{chat_id}")
def delete_chat(
    chat_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    # Authorizationヘッダーからトークンを取得
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header.split(" ", 1)[1]
    username = security.verify_token(token)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    # 対象チャットを取得（権限確認）
    target_chat = (
        db.query(chat_model.Chat)
        .filter(
            chat_model.Chat.id == chat_id,
            chat_model.Chat.username == username,
        )
        .first()
    )

    if target_chat is None:
        raise HTTPException(status_code=404, detail="Chat not found")

    # その conversation_id に属する全レコードを削除
    conversation_id = target_chat.conversation_id
    db.query(chat_model.Chat).filter(
        chat_model.Chat.conversation_id == conversation_id,
        chat_model.Chat.username == username,
    ).delete()
    db.commit()

    print(f"DEBUG: Deleted conversation {conversation_id} for user {username}")
    return {"success": True}
