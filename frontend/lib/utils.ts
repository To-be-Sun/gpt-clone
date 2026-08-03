// ユーティリティ関数ライブラリ
// TailwindCSSクラス名の動的結合と条件付きスタイリングを効率化

import { clsx, type ClassValue } from 'clsx'          // 条件付きクラス名結合ライブラリ
import { twMerge } from 'tailwind-merge'               // TailwindCSSクラス競合解決ライブラリ

/**
 * クラス名を動的に結合し、TailwindCSSの競合を適切に解決する
 * shadcn/uiコンポーネントで広く使用される標準的なユーティリティ関数
 * 
 * 機能:
 * - 条件付きクラス名の追加・削除
 * - TailwindCSSクラス間の競合解決（後勝ちルール適用）
 * - undefinedやfalseの値を安全に除外
 * 
 * @param inputs - クラス名、条件付きオブジェクト、配列などの可変長引数
 * @returns string - 最適化された最終的なクラス名文字列
 * 
 * 使用例:
 * cn("px-4 py-2", "bg-blue-500", { "text-white": isActive, "text-gray-500": !isActive })
 * -> "px-4 py-2 bg-blue-500 text-white" (isActiveがtrueの場合)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
