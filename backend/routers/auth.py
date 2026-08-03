# backend/routers/auth.py
# ユーザー認証機能のAPIエンドポイント群
# 新規登録とログイン機能を提供し、JWTトークンベースの認証を実装

from fastapi import APIRouter, HTTPException, Depends, Form
from sqlalchemy.orm import Session
from backend.models import user as user_model
from backend.utils import security
from backend.db import get_db
from jose import JWTError
from datetime import timedelta

# 認証関連のAPIルーターを作成
# このルーターは main.py で "/auth" プレフィックス付きで登録される
router = APIRouter()

# 新規ユーザー登録エンドポイント
@router.post("/register")
def register(
    username: str = Form(...),    # フォームデータからユーザー名を取得（必須）
    password: str = Form(...),    # フォームデータからパスワードを取得（必須）
    db: Session = Depends(get_db), # データベースセッションを依存注入で取得
):
    """
    新規ユーザーアカウントを作成する
    
    Args:
        username (str): 登録するユーザー名
        password (str): 登録するパスワード（平文）
        db (Session): データベースセッション
    
    Returns:
        dict: 登録成功メッセージ
    
    Raises:
        HTTPException: ユーザー名が既に存在する場合（400エラー）
    """
    # 同じユーザー名が既に登録済みかチェック
    existing_user = db.query(user_model.User).filter(user_model.User.username == username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")

    # パスワードをbcryptでハッシュ化（セキュリティのため平文保存は禁止）
    hashed_password = security.hash_password(password)
    
    # 新しいユーザーレコードをデータベースに保存
    new_user = user_model.User(username=username, hashed_password=hashed_password)
    db.add(new_user)        # セッションに追加
    db.commit()             # データベースに反映
    db.refresh(new_user)    # 作成されたレコードの情報を更新
    
    return {"message": "User created successfully"}

# ユーザーログインエンドポイント
@router.post("/login")
def login(
    username: str = Form(...),    # フォームデータからユーザー名を取得
    password: str = Form(...),    # フォームデータからパスワードを取得
    db: Session = Depends(get_db), # データベースセッションを依存注入で取得
):
    """
    ユーザー認証を行いJWTアクセストークンを発行する
    
    Args:
        username (str): ログインユーザー名
        password (str): ログインパスワード（平文）
        db (Session): データベースセッション
    
    Returns:
        dict: JWTアクセストークンとトークンタイプ
    
    Raises:
        HTTPException: ユーザーが存在しないかパスワードが間違っている場合（401エラー）
    """
    # データベースからユーザー情報を検索
    user = db.query(user_model.User).filter(user_model.User.username == username).first()
    if not user:
        # セキュリティのため、ユーザー不存在とパスワード間違いは同じエラーメッセージにする
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # 入力されたパスワードと保存されたハッシュを照合
    if not security.verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # 認証成功：JWTアクセストークンを生成
    access_token_expires = timedelta(hours=1)  # トークンの有効期限は1時間
    token_payload = {"sub": user.username}     # "sub"クレームにユーザー名を格納
    token = security.create_access_token(data=token_payload, expires_delta=access_token_expires)
    
    # フロントエンドで利用可能な形式でトークンを返す
    return {"access_token": token, "token_type": "bearer"}
