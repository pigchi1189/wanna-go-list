"use client";

// 店追加画面。入口は二つ（検索＝フェーズ1／写真＝フェーズ2）だが、
// どちらも店候補が決まったら共通の確認フォーム（ShopForm）に流れ込む。
// 入口は複数、出口は一つ。

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PlaceSuggestion, ShopCandidate } from "@/lib/types";
import { autocomplete, fetchDetails } from "@/lib/places";
import ShopForm from "@/components/ShopForm";

export default function AddPage() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [candidate, setCandidate] = useState<ShopCandidate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 入力を300msデバウンスしてサジェストを取る（無駄なAPI呼び出しを抑える）
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        setSuggestions(await autocomplete(q));
        setError(null);
      } catch {
        setError("候補の取得に失敗しました");
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < 2) setSuggestions([]);
  }

  async function handleSelect(suggestion: PlaceSuggestion) {
    setLoading(true);
    setError(null);
    try {
      setCandidate(await fetchDetails(suggestion.placeId));
      setSuggestions([]);
    } catch {
      setError("店の詳細を取得できませんでした");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl p-4">
      <header className="mb-4 flex items-center gap-3">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← 一覧
        </Link>
        <h1 className="text-xl font-bold">店を追加</h1>
      </header>

      {candidate ? (
        // 共通の確認フォーム（フェーズ2の写真読み取りもここに合流する）
        <ShopForm candidate={candidate} onCancel={() => setCandidate(null)} />
      ) : (
        <>
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="店名を入力（数文字でOK）"
              autoFocus
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-800"
            />
            {suggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
                {suggestions.map((s) => (
                  <li key={s.placeId}>
                    <button
                      onClick={() => handleSelect(s)}
                      disabled={loading}
                      className="w-full px-4 py-2.5 text-left hover:bg-gray-50 disabled:opacity-50 dark:hover:bg-gray-800"
                    >
                      <span className="block font-medium">{s.name}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {s.address}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {loading && (
            <p className="mt-3 text-sm text-gray-400">店情報を取得中…</p>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          {/* フェーズ2の入口（写真から追加）。共通パイプラインに合流させる前提の置き場所だけ確保 */}
          <div className="mt-6 rounded-lg border border-dashed border-gray-300 p-4 text-center text-sm text-gray-400 dark:border-gray-600">
            写真から追加（準備中）
          </div>
        </>
      )}
    </main>
  );
}
