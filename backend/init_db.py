# backend/init_db.py
# データベース初期化スクリプト
# SQLAlchemyモデル定義に基づいてデータベーステーブルを作成する

from backend.db import Base, engine
from backend.models.user import User
from backend.models.chat import Chat

def init():
    """
    データベーステーブルの初期化
    
    機能:
    - SQLAlchemyのメタデータに基づいてテーブルを作成
    - 既存テーブルには影響しない（CREATE TABLE IF NOT EXISTS相当）
    - User, Chatモデルで定義されたテーブル構造を実際のデータベースに反映
    
    使用場面:
    - 初回セットアップ時
    - 新しいテーブルの追加時
    - 開発環境の初期化時
    """
    # Base.metadata.create_all() を実行してテーブル作成
    # engine: データベース接続エンジン
    Base.metadata.create_all(bind=engine)

# スクリプト直接実行時の処理
if __name__ == "__main__":
    """
    コマンドライン実行時のエントリーポイント
    
    実行方法:
    python backend/init_db.py
    
    または開発環境での自動実行（main.pyの@app.on_event("startup")）
    """
    init()
