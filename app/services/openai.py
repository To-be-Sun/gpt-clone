# app/services/openai.py
# OpenAI GPT APIとの連携サービス
# GPTモデルを使用してユーザーメッセージに対する応答を生成する

import os
from openai import OpenAI
from dotenv import load_dotenv

# 環境変数の読み込み（.envファイルからOPENAI_API_KEYを取得）
load_dotenv()

# OpenAI API クライアントの初期化
# API キーは環境変数から読み込み、直接コードに埋め込まないセキュリティ対策
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# 単発メッセージでGPTから応答を生成する関数（基本版）
def generate_response(prompt: str) -> str:
    """
    ユーザーの単一メッセージに対してGPTから応答を生成する
    
    Args:
        prompt (str): ユーザーからの入力メッセージ
    
    Returns:
        str: GPTが生成した応答テキスト
    
    Raises:
        Exception: OpenAI APIエラーが発生した場合
    """
    try:
        # OpenAI Chat Completions API を使用してGPT-3.5 Turboに応答を要求
        completion = client.chat.completions.create(
            model="gpt-3.5-turbo",     # 使用するGPTモデル（コスト効率と性能のバランス）
            messages=[
                {"role": "system", "content": "You are a helpful assistant."},  # システムプロンプト（AIの役割設定）
                {"role": "user", "content": prompt}                             # ユーザーメッセージ
            ],
            max_tokens=500,      # 生成する応答の最大トークン数（コスト制御）
            temperature=0.7      # 応答のランダム性（0.0=決定的、1.0=創造的）
        )
        # 生成された応答から余分な空白を削除して返す
        return completion.choices[0].message.content.strip()

    except Exception as e:
        # API エラーをラップして上位層に伝播
        raise Exception(f"OpenAI API error: {e}")


# 会話履歴を考慮してGPTから応答を生成する関数（拡張版）
def generate_response_with_history(messages: list) -> str:
    """
    過去の会話履歴を含めた文脈でGPTから応答を生成する
    連続した会話でのコンテキスト保持と一貫性のある応答を実現
    
    Args:
        messages (list): 会話履歴のリスト
                        形式: [{"role": "user"|"assistant", "content": "メッセージ内容"}, ...]
                        - role: "user" (ユーザー) または "assistant" (AI) 
                        - content: そのターンでの実際のメッセージ内容
    
    Returns:
        str: 会話履歴を踏まえたGPTの応答テキスト
    
    Raises:
        Exception: OpenAI APIエラーが発生した場合
    """
    try:
        # システムプロンプトを会話履歴の先頭に挿入
        # システムプロンプトでAIの基本的な振る舞いを定義
        messages_with_system = [
            {"role": "system", "content": "You are a helpful assistant."}
        ] + messages
        
        # 会話履歴付きでOpenAI APIをコール
        completion = client.chat.completions.create(
            model="gpt-3.5-turbo",        # GPT-3.5 Turboモデルを使用
            messages=messages_with_system,  # システムプロンプト + 会話履歴
            max_tokens=500,               # 応答の最大トークン数
            temperature=0.7               # 応答のランダム性（適度な創造性を維持）
        )
        # 生成された応答テキストを整形して返す
        return completion.choices[0].message.content.strip()

    except Exception as e:
        # OpenAI API関連のエラーをラップして再発生
        raise Exception(f"OpenAI API error: {e}")
