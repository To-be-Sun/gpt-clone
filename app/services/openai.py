# app/services/openai.py
import os
from openai import OpenAI
from dotenv import load_dotenv

# .envファイルの読み込み
load_dotenv()

# OpenAIクライアントを初期化
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# GPTから応答を生成する関数
def generate_response(prompt: str) -> str:
    try:
        completion = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful assistant."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=500,
            temperature=0.7
        )
        return completion.choices[0].message.content.strip()

    except Exception as e:
        raise Exception(f"OpenAI API error: {e}")


# 会話履歴を含めて応答を生成する関数
def generate_response_with_history(messages: list) -> str:
    """
    会話履歴を含める形式で応答を生成する
    
    Args:
        messages: [{"role": "user"|"assistant", "content": "..."}, ...]
    """
    try:
        # システムプロンプトを先頭に追加
        messages_with_system = [
            {"role": "system", "content": "You are a helpful assistant."}
        ] + messages
        
        completion = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages_with_system,
            max_tokens=500,
            temperature=0.7
        )
        return completion.choices[0].message.content.strip()

    except Exception as e:
        raise Exception(f"OpenAI API error: {e}")
