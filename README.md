# GPT Clone

ChatGPT ライクな AI チャットアプリケーション。Next.js フロントエンドと FastAPI バックエンドで構成されています。

## 📋 プロジェクト概要

- **フロントエンド**: Next.js 16 + React 19 + TailwindCSS + shadcn/ui
- **バックエンド**: FastAPI + SQLite + OpenAI API
- **機能**:
  - ユーザー認証（JWT ベース）
  - 複数会話管理（conversation_id による会話グループ化）
  - リアルタイムチャット
  - 会話履歴の永続化
  - ダークモード対応

## 🚀 クイックスタート

### 前提条件

- Python 3.8+
- Node.js 18+
- OpenAI API キー（[ここから取得](https://platform.openai.com/account/api-keys)）

### 1. リポジトリをクローン

```bash
git clone https://github.com/To-be-Sun/gpt-clone.git
cd backend-101-gpt-clone
```

### 2. バックエンド（FastAPI）のセットアップ

```bash
# Python 仮想環境を作成
python3 -m venv venv

# 仮想環境を有効化
source venv/bin/activate  # macOS/Linux
# または
venv\Scripts\activate  # Windows

# 依存パッケージをインストール
pip install -r requirements.txt

# .env ファイルを作成
cp .env.example .env

# .env ファイルを編集して OpenAI API キーを設定
# OPENAI_API_KEY=sk-...
```

#### バックエンドの起動

```bash
cd /Users/iroha/backend-101-gpt-clone
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

バックエンドは `http://localhost:8000` で起動します。
- API ドキュメント: `http://localhost:8000/docs` (Swagger UI)

### 3. フロントエンド（Next.js）のセットアップ

別のターミナルウィンドウで：

```bash
# フロントエンドディレクトリに移動
cd gptclone-frontend

# 依存パッケージをインストール
pnpm install
# または
npm install

# .env.local ファイルを作成（必要に応じて）
# NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

#### フロントエンドの起動

```bash
pnpm dev
# または
npm run dev
```

フロントエンドは `http://localhost:3000` で起動します。

## 📱 アクセス

ブラウザで以下にアクセスしてください：

- **アプリケーション**: http://localhost:3000
- **API ドキュメント**: http://localhost:8000/docs

## 🔐 初回ログイン

1. http://localhost:3000 にアクセス
2. 「Register」をクリックして新しいアカウントを作成
3. ユーザー名とパスワードを入力
4. ログイン後、チャットを開始

## 📁 プロジェクト構成

```
backend-101-gpt-clone/
├── app/                          # FastAPI バックエンド
│   ├── main.py                   # メインアプリケーション
│   ├── db.py                     # データベース設定
│   ├── models/                   # SQLAlchemy モデル
│   │   ├── user.py               # ユーザーモデル
│   │   └── chat.py               # チャットモデル
│   ├── routers/                  # API エンドポイント
│   │   ├── auth.py               # 認証関連
│   │   └── chat.py               # チャット関連
│   ├── services/                 # ビジネスロジック
│   │   └── openai.py             # OpenAI API 連携
│   └── utils/                    # ユーティリティ
│       └── security.py           # JWT トークン管理
│
├── gptclone-frontend/            # Next.js フロントエンド
│   ├── app/
│   │   ├── page.tsx              # ホームページ
│   │   ├── chat/
│   │   │   └── page.tsx          # チャットページ
│   │   ├── login/
│   │   │   └── page.tsx          # ログインページ
│   │   └── api/                  # Next.js API ルート
│   ├── components/               # React コンポーネント
│   ├── lib/                      # ユーティリティ関数
│   ├── styles/                   # CSS ファイル
│   └── package.json
│
├── requirements.txt              # Python 依存パッケージ
├── .env.example                  # 環境変数テンプレート
└── README.md                     # このファイル
```

## 🔧 環境変数の設定

### バックエンド（.env）

```
OPENAI_API_KEY=sk-your-api-key-here
DATABASE_URL=sqlite:///./app.db
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

### フロントエンド（.env.local）

```
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

## 🌟 主な機能

- **ユーザー認証**: JWT ベースのセキュアな認証
- **会話管理**: `conversation_id` による複数会話の分離と管理
- **チャット履歴**: 過去のメッセージをコンテキストに含めた応答生成
- **自動スクロール**: 新しいメッセージ送信時に自動でスクロール
- **サイドバー**: 会話一覧表示と素早いアクセス
- **ダークモード**: 快適な閲覧体験

## 📝 API エンドポイント

### 認証

- `POST /auth/register` - アカウント作成
- `POST /auth/login` - ログイン

### チャット

- `POST /chat/` - メッセージ送信（会話履歴対応）
- `GET /chat/logs` - 会話一覧取得
- `GET /chat/{chat_id}` - 特定の会話詳細取得
- `PATCH /chat/{chat_id}/rename` - 会話タイトル変更
- `DELETE /chat/{chat_id}` - 会話削除

## 🐛 トラブルシューティング

### バックエンドが起動しない

```bash
# 仮想環境が有効化されているか確認
which python  # venv 配下のパスが表示されるはず

# パッケージが正しくインストールされているか確認
pip list | grep fastapi
```

### フロントエンドが起動しない

```bash
# node_modules を削除して再インストール
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### API が繋がらない

- バックエンドが `http://localhost:8000` で起動しているか確認
- ファイアウォール設定を確認
- ブラウザの開発者ツール（Network タブ）でエラーを確認

### OpenAI API エラー

- API キーが正しく設定されているか確認
- API キーに十分なクレジットがあるか確認
- レート制限に達していないか確認

## 📚 参考リンク

- [Next.js ドキュメント](https://nextjs.org/docs)
- [FastAPI ドキュメント](https://fastapi.tiangolo.com/)
- [OpenAI API リファレンス](https://platform.openai.com/docs/api-reference)
- [SQLAlchemy ドキュメント](https://docs.sqlalchemy.org/)

## 🤝 貢献

バグ報告や機能リクエストは Issue で、プルリクエストは GitHub で受け付けています。

## 📄 ライセンス

MIT License - 詳細は LICENSE ファイルを参照
