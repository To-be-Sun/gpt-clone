# app/routers/auth.py
from fastapi import APIRouter, HTTPException, Depends, Form
from sqlalchemy.orm import Session
from app.models import user as user_model
from app.utils import security
from app.db import get_db
from jose import JWTError
from datetime import timedelta

router = APIRouter()

# 新規登録
@router.post("/register")
def register(
    username: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db),
):
    # 既にユーザーが存在するか確認
    db_user = db.query(user_model.User).filter(user_model.User.username == username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="User already exists")

    # パスワードをハッシュ化
    hashed_pw = security.hash_password(password)
    new_user = user_model.User(username=username, hashed_password=hashed_pw)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User created successfully"}

# ログイン
@router.post("/login")
def login(
    username: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db),
):
    # ユーザーの存在確認
    user = db.query(user_model.User).filter(user_model.User.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # パスワード検証
    if not security.verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # JWTトークンを発行
    access_token_expires = timedelta(hours=1)
    token = security.create_access_token(data={"sub": user.username}, expires_delta=access_token_expires)
    return {"access_token": token, "token_type": "bearer"}
