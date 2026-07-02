// 外部API呼び出しのフロント側ラッパー。呼び先は自サーバー（Route Handler）のみ。

import type { PlaceSuggestion, ShopCandidate } from "./types";

export async function autocomplete(q: string): Promise<PlaceSuggestion[]> {
  const res = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error("店の候補を取得できませんでした");
  const data = (await res.json()) as { suggestions: PlaceSuggestion[] };
  return data.suggestions;
}

export async function fetchDetails(placeId: string): Promise<ShopCandidate> {
  const res = await fetch(
    `/api/places/details?placeId=${encodeURIComponent(placeId)}`,
  );
  if (!res.ok) throw new Error("店の詳細を取得できませんでした");
  const data = (await res.json()) as { candidate: ShopCandidate };
  return data.candidate;
}
