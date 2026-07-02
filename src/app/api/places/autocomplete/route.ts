// 店名サジェスト。フロントはこのRoute Handlerだけを呼び、
// APIキーはサーバー側でのみ使う（フロントに一切出さない）。
// Places API (New) の Autocomplete を使う。

import { NextRequest, NextResponse } from "next/server";
import type { PlaceSuggestion } from "@/lib/types";

type AutocompleteResponse = {
  suggestions?: {
    placePrediction?: {
      placeId: string;
      structuredFormat?: {
        mainText?: { text?: string };
        secondaryText?: { text?: string };
      };
      text?: { text?: string };
    };
  }[];
};

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ suggestions: [] });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_MAPS_API_KEY が設定されていません" },
      { status: 500 },
    );
  }

  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
    },
    body: JSON.stringify({
      input: q,
      languageCode: "ja",
      regionCode: "JP",
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Places autocomplete error:", res.status, detail);
    return NextResponse.json(
      { error: "店の候補を取得できませんでした" },
      { status: 502 },
    );
  }

  const data = (await res.json()) as AutocompleteResponse;
  const suggestions: PlaceSuggestion[] = (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId))
    .map((p) => ({
      placeId: p.placeId,
      name: p.structuredFormat?.mainText?.text ?? p.text?.text ?? "",
      address: p.structuredFormat?.secondaryText?.text ?? "",
    }));

  return NextResponse.json({ suggestions });
}
