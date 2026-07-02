"use client";

// 店詳細・編集画面。1件の詳細表示と、メモ・元動画リンク・タグ・訪問ステータスの編集、削除。

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { Shop } from "@/lib/types";
import { shopStore } from "@/lib/store";
import { formatOpeningHours, getOpenStatus } from "@/lib/distance";

export default function ShopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null | undefined>(undefined);
  const [memo, setMemo] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    shopStore.get(id).then((s) => {
      setShop(s);
      if (s) {
        setMemo(s.memo ?? "");
        setSourceUrl(s.sourceUrl ?? "");
        setTagsInput(s.tags.join(", "));
      }
    });
  }, [id]);

  if (shop === undefined) {
    return (
      <main className="mx-auto w-full max-w-xl p-4">
        <p className="py-12 text-center text-sm text-gray-400">読み込み中…</p>
      </main>
    );
  }

  if (shop === null) {
    return (
      <main className="mx-auto w-full max-w-xl p-4">
        <p className="py-12 text-center text-sm text-gray-400">
          店が見つかりませんでした
        </p>
        <p className="text-center">
          <Link href="/" className="text-sm text-blue-600 hover:underline">
            ← 一覧へ戻る
          </Link>
        </p>
      </main>
    );
  }

  const hours = formatOpeningHours(shop.openingHours);
  const openStatus = getOpenStatus(shop.openingHours);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    shop.name,
  )}&query_place_id=${encodeURIComponent(shop.placeId)}`;

  async function handleSave() {
    setSaving(true);
    const tags = tagsInput
      .split(/[,、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const updated = await shopStore.update(id, {
      memo: memo.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      tags,
    });
    setShop(updated);
    setSaving(false);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
  }

  async function handleToggleVisited() {
    if (!shop) return;
    setShop(await shopStore.update(id, { visited: !shop.visited }));
  }

  async function handleDelete() {
    if (!window.confirm(`「${shop?.name}」を削除しますか？`)) return;
    await shopStore.remove(id);
    router.push("/");
  }

  return (
    <main className="mx-auto w-full max-w-xl p-4">
      <header className="mb-4">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← 一覧
        </Link>
      </header>

      {shop.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={shop.photoUrl}
          alt={shop.name}
          className="mb-4 h-48 w-full rounded-xl object-cover"
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <h1 className="text-xl font-bold">{shop.name}</h1>
        <button
          onClick={handleToggleVisited}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm ${
            shop.visited
              ? "border-green-300 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
              : "border-gray-300 text-gray-500 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-800"
          }`}
        >
          {shop.visited ? "行った ✓" : "未訪問"}
        </button>
      </div>

      <p className="mt-1 text-sm text-gray-500">{shop.address}</p>
      <p className="mt-1 text-sm">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          Googleマップで開く ↗
        </a>
      </p>

      <div className="mt-3 text-sm text-gray-500">
        {openStatus === "open" && (
          <span className="font-medium text-green-600">営業中</span>
        )}
        {openStatus === "closed" && <span>営業時間外</span>}
        {openStatus === "unknown" && <span>営業時間 不明</span>}
        {hours.length > 0 && (
          <ul className="mt-1 space-y-0.5">
            {hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
      </div>

      {shop.sourceUrl && (
        <p className="mt-3 text-sm">
          <a
            href={shop.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            元動画を見る ↗
          </a>
        </p>
      )}

      {/* 文脈情報の編集 */}
      <div className="mt-6 space-y-3">
        <label className="block">
          <span className="text-sm font-medium">一言メモ</span>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">元動画リンク</span>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">タグ（カンマ・空白区切り）</span>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "保存中…" : "保存"}
        </button>
        <button
          onClick={handleDelete}
          className="rounded-lg border border-red-300 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
        >
          削除
        </button>
      </div>
      {savedMessage && (
        <p className="mt-2 text-sm text-green-600">保存しました</p>
      )}
    </main>
  );
}
