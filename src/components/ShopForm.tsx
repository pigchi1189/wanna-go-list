"use client";

// 候補確認・メモ入力の共通フォーム（保存パイプラインへの合流地点）。
// 手入力（検索）でも、フェーズ2の写真読み取りでも、店候補が決まったら必ずこの画面を通る。
// 自動取得された情報を確認し、メモ・元動画リンク・タグだけ手で足して store.add() に渡す。

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ShopCandidate } from "@/lib/types";
import { shopStore, DuplicateShopError } from "@/lib/store";
import { formatOpeningHours } from "@/lib/distance";

type Props = {
  candidate: ShopCandidate;
  onCancel: () => void;
};

export default function ShopForm({ candidate, onCancel }: Props) {
  const router = useRouter();
  const [memo, setMemo] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hours = formatOpeningHours(candidate.openingHours);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const tags = tagsInput
        .split(/[,、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      await shopStore.add(candidate, {
        memo: memo.trim() || undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        tags,
      });
      router.push("/");
    } catch (e) {
      if (e instanceof DuplicateShopError) {
        // 同じ店を二度保存しようとしたら、新規追加ではなく既存を開く
        router.push(`/shop/${e.existing.id}`);
        return;
      }
      setError("保存に失敗しました");
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      {/* 自動取得された情報（確認のみ・編集不可） */}
      <div className="flex gap-4">
        {candidate.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={candidate.photoUrl}
            alt={candidate.name}
            className="h-24 w-24 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{candidate.name}</h2>
          <p className="mt-1 text-sm text-gray-500">{candidate.address}</p>
        </div>
      </div>

      {hours.length > 0 && (
        <details className="mt-3 text-sm text-gray-500">
          <summary className="cursor-pointer select-none">営業時間</summary>
          <ul className="mt-1 space-y-0.5 pl-4">
            {hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </details>
      )}

      {/* ユーザーが足す文脈情報（このアプリの差別化の核） */}
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-sm font-medium">一言メモ</span>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="例: 抹茶パフェが有名らしい"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">元動画リンク</span>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="TikTokやInstagramのURL"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">タグ（カンマ・空白区切り）</span>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="例: デート, カフェ, 渋谷"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "保存中…" : "この店を保存"}
        </button>
        <button
          onClick={onCancel}
          disabled={saving}
          className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          戻る
        </button>
      </div>
    </div>
  );
}
