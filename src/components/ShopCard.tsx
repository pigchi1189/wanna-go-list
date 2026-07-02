"use client";

// 一覧の1件。店名・写真・一言メモ・タグ・営業中バッジ・距離を見せ、
// 「行った／行ってない」をその場で切り替えられる。

import Link from "next/link";
import type { Shop } from "@/lib/types";
import { formatDistance, getOpenStatus, type OpenStatus } from "@/lib/distance";

type Props = {
  shop: Shop;
  distanceMeters?: number; // 現在地が取れているときだけ渡される
  onToggleVisited: (shop: Shop) => void;
};

const STATUS_BADGE: Record<OpenStatus, { label: string; className: string }> = {
  open: {
    label: "営業中",
    className: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  },
  closed: {
    label: "営業時間外",
    className: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  },
  // 営業時間が取れていない店は除外せず「不明」として別表示する
  unknown: {
    label: "営業時間 不明",
    className: "bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  },
};

export default function ShopCard({ shop, distanceMeters, onToggleVisited }: Props) {
  const badge = STATUS_BADGE[getOpenStatus(shop.openingHours)];

  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900 ${
        shop.visited ? "opacity-60" : ""
      }`}
    >
      <div className="flex gap-3">
        {shop.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shop.photoUrl}
            alt={shop.name}
            className="h-20 w-20 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <Link href={`/shop/${shop.id}`} className="block">
            <h2 className="truncate font-bold hover:underline">{shop.name}</h2>
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span className={`rounded-full px-2 py-0.5 ${badge.className}`}>
              {badge.label}
            </span>
            {distanceMeters !== undefined && (
              <span className="text-gray-500">
                {formatDistance(distanceMeters)}
              </span>
            )}
          </div>
          {shop.memo && (
            <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-300">
              {shop.memo}
            </p>
          )}
          {shop.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {shop.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={() => onToggleVisited(shop)}
          className={`self-start rounded-lg border px-2 py-1 text-xs whitespace-nowrap ${
            shop.visited
              ? "border-green-300 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
              : "border-gray-300 text-gray-500 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-800"
          }`}
        >
          {shop.visited ? "行った ✓" : "未訪問"}
        </button>
      </div>
    </div>
  );
}
