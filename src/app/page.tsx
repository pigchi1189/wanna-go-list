"use client";

// 一覧画面（トップ）。保存済みの店をカードで並べ、
// 絞り込み（今開いてる・未訪問・タグ）と並べ替え（近い順）ができる。

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Shop } from "@/lib/types";
import { shopStore } from "@/lib/store";
import { getOpenStatus, haversineDistance } from "@/lib/distance";
import ShopCard from "@/components/ShopCard";
import Filters, { type FilterState } from "@/components/Filters";

type Location = { lat: number; lng: number };

export default function ListPage() {
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    openNow: false,
    unvisitedOnly: false,
    tag: null,
    sortByDistance: false,
  });
  const [location, setLocation] = useState<Location | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    shopStore.list().then(setShops);
  }, []);

  // 「近い順」がONになったら現在地を取る（距離計算は直線距離、API課金なし）
  function handleFiltersChange(next: FilterState) {
    setFilters(next);
    if (!next.sortByDistance || location) return;
    if (!navigator.geolocation) {
      setLocationError("この端末では現在地を取得できません");
      setFilters({ ...next, sortByDistance: false });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        setLocationError(null);
      },
      () => {
        setLocationError("現在地を取得できませんでした");
        setLocating(false);
        setFilters((f) => ({ ...f, sortByDistance: false }));
      },
    );
  }

  const allTags = useMemo(
    () => [...new Set((shops ?? []).flatMap((s) => s.tags))].sort(),
    [shops],
  );

  const visible = useMemo(() => {
    let list = shops ?? [];
    if (filters.unvisitedOnly) list = list.filter((s) => !s.visited);
    if (filters.tag) list = list.filter((s) => s.tags.includes(filters.tag!));
    if (filters.openNow) {
      // 営業時間不明の店は除外しない（別表示のまま残す）
      list = list.filter((s) => getOpenStatus(s.openingHours) !== "closed");
    }
    if (filters.sortByDistance && location) {
      list = [...list].sort(
        (a, b) =>
          haversineDistance(location.lat, location.lng, a.lat, a.lng) -
          haversineDistance(location.lat, location.lng, b.lat, b.lng),
      );
    }
    return list;
  }, [shops, filters, location]);

  async function handleToggleVisited(shop: Shop) {
    const updated = await shopStore.update(shop.id, { visited: !shop.visited });
    setShops((prev) =>
      (prev ?? []).map((s) => (s.id === updated.id ? updated : s)),
    );
  }

  return (
    <main className="mx-auto w-full max-w-xl p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">行きたい店リスト</h1>
        <Link
          href="/add"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          ＋ 追加
        </Link>
      </header>

      <Filters
        filters={filters}
        allTags={allTags}
        locating={locating}
        onChange={handleFiltersChange}
      />
      {locationError && (
        <p className="mt-2 text-sm text-red-600">{locationError}</p>
      )}

      <div className="mt-4 space-y-3">
        {shops === null ? (
          <p className="py-12 text-center text-sm text-gray-400">読み込み中…</p>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            {shops.length === 0 ? (
              <>
                まだ店が登録されていません。
                <br />
                右上の「＋ 追加」から最初の店を登録しましょう。
              </>
            ) : (
              "条件に合う店がありません"
            )}
          </div>
        ) : (
          visible.map((shop) => (
            <ShopCard
              key={shop.id}
              shop={shop}
              distanceMeters={
                location
                  ? haversineDistance(location.lat, location.lng, shop.lat, shop.lng)
                  : undefined
              }
              onToggleVisited={handleToggleVisited}
            />
          ))
        )}
      </div>
    </main>
  );
}
