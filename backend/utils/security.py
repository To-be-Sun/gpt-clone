
# backend/utils/security.py
# 目的: パスワードのハッシュ化とJWTの発行/検証を行うセキュリティユーティリティ

from passlib.context import CryptContext  # パスワードハッシュ（bcrypt等）をまとめて扱うためのコンテキスト
from jose import jwt, JWTError            # JWTのエンコード/デコードと関連エラー
from datetime import datetime, timedelta, timezone  # UTCの時刻管理と有効期限計算
from typing import Optional               # Optional型（Python 3.9対応）
import os                                 # 環境変数からシークレット等を取得

# ---- Settings ----
# NOTE: 本番では弱いデフォルト値に絶対にフォールバックしないため、未設定なら起動時にエラーにする
SECRET_KEY = os.getenv("JWT_SECRET")  # JWTの署名に使う秘密鍵（.envから読み込む）
if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET is not set. Please define it in your environment (.env).")  # 秘密鍵未設定を即検出

ALGORITHM = "HS256"         # HMAC-SHA256で署名するアルゴリズム名
ALGORITHMS = [ALGORITHM]    # デコード時の許可アルゴリズム一覧

# 任意: 発行者(iss)・対象(aud)を設定して、他サービスからのトークン混入を防ぐ
ISSUER = os.getenv("JWT_ISS", "gpt-clone")          # デフォルト発行者
AUDIENCE = os.getenv("JWT_AUD", "gpt-clone-users")  # デフォルト対象（想定クライアント群）

# ---- Password hashing (bcrypt) ----
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")  # bcryptを既定とするハッシュ設定

def hash_password(password: str) -> str:
    """平文パスワードをbcryptでハッシュ化して保存用文字列を返す。"""
    return pwd_context.hash(password)  # ソルト付きの安全なハッシュを生成

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """平文と保存済みハッシュを比較して一致可否を返す。"""
    return pwd_context.verify(plain_password, hashed_password)  # 入力の正しさを検証

# ---- JWT helpers ----
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    署名付きのアクセス用JWTを生成する（iss/aud/iat/nbf/exp を自動付与し、dataをペイロードに統合）。
    """
    now = datetime.now(timezone.utc)                         # 現在時刻（UTC, タイムゾーン付き）を取得
    expire = now + (expires_delta or timedelta(minutes=30))  # 有効期限（指定がなければ30分）を計算
    to_encode = {
        "iss": ISSUER,       # トークンの発行者（検証時に一致チェック）
        "aud": AUDIENCE,     # トークンの対象（検証時に一致チェック）
        "iat": now,          # 発行時刻（Issued At）
        "nbf": now,          # これ以前は無効（Not Before）
        "exp": expire,       # 有効期限（Expiration）
        **data,              # 任意のクレーム（例: {"sub": username}）
    }
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)  # 秘密鍵で署名してJWT文字列を生成
    return encoded_jwt  # 生成したトークンを返す

def verify_token(token: str) -> Optional[str]:
    """
    JWTを検証し、妥当ならユーザー名（sub）を返し、失敗したらNoneを返す。
    """
    try:
        payload = jwt.decode(
            token,                 # 検証対象のトークン
            SECRET_KEY,            # 署名検証に使う秘密鍵
            algorithms=ALGORITHMS, # 許可するアルゴリズム（HS256）
            audience=AUDIENCE,     # 想定するaudを指定して一致を強制
            issuer=ISSUER,         # 想定するissを指定して一致を強制
            options={
                "verify_signature": True,  # 署名検証を有効化
                "verify_exp": True,        # 有効期限の検証を有効化
                "verify_iat": True,        # 発行時刻の検証を有効化
                "verify_nbf": True,        # Not Beforeの検証を有効化
                "verify_iss": True,        # 発行者の検証を有効化
                "verify_aud": True,        # 対象の検証を有効化
            },
        )
        username = payload.get("sub")  # ペイロードからユーザー名（主体）を取得
        if not username:
            return None                # subが無ければ不正と見なす
        return username                # 妥当な場合はユーザー名を返す
    except JWTError:
        return None                    # 検証失敗（署名不一致・期限切れ等）はNoneを返す