// 店の詳細取得。選ばれた placeId から ShopCandidate（共通パイプラインを流れる形）を組み立てて返す。
// Places API (New) の Place Details を使う。キーはサーバー側のみ。

import { NextRequest, NextResponse } from "next/server";
import type { OpeningHours, ShopCandidate } from "@/lib/types";

type PlaceDetailsResponse = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  regularOpeningHours?: {
    periods?: {
      open?: { day?: number; hour?: number; minute?: number };
      close?: { day?: number; hour?: number; minute?: number };
    }[];
  };
  photos?: { name: string }[];
};

const toHHmm = (hour = 0, minute = 0) =>
  `${String(hour).padStart(2, "0")}${String(minute).padStart(2, "0")}`;

function toOpeningHours(
  raw: PlaceDetailsResponse["regularOpeningHours"],
): OpeningHours | undefined {
  const periods = (raw?.periods ?? [])
    .filter((p) => p.open?.day !== undefined)
    .map((p) => ({
      day: p.open!.day!,
      open: toHHmm(p.open!.hour, p.open!.minute),
      // close が無い期間は終日営業として扱う（types.ts参照）
      close: p.close ? toHHmm(p.close.hour, p.close.minute) : undefined,
    }));
  return periods.length > 0 ? { periods } : undefined;
}

export async function GET(request: NextRequest) {
  const placeId = request.nextUrl.searchParams.get("placeId");
  if (!placeId) {
    return NextResponse.json({ error: "placeId は必須です" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_MAPS_API_KEY が設定されていません" },
      { status: 500 },
    );
  }

  const url = new URL(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
  );
  url.searchParams.set("languageCode", "ja");

  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "id,displayName,formattedAddress,location,regularOpeningHours,photos",
    },
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Places details error:", res.status, detail);
    return NextResponse.json(
      { error: "店の詳細を取得できませんでした" },
      { status: 502 },
    );
  }

  const data = (await res.json()) as PlaceDetailsResponse;
  const photoName = data.photos?.[0]?.name;

  const candidate: ShopCandidate = {
    placeId: data.id,
    name: data.displayName?.text ?? "",
    address: data.formattedAddress ?? "",
    lat: data.location?.latitude ?? 0,
    lng: data.location?.longitude ?? 0,
    openingHours: toOpeningHours(data.regularOpeningHours),
    // 写真は画像そのものを保存せず参照だけ持つ。キーを晒さないよう自サーバーの
    // プロキシ（/api/places/photo）経由のURLにする。
    photoUrl: photoName
      ? `/api/places/photo?name=${encodeURIComponent(photoName)}`
      : undefined,
  };

  return NextResponse.json({ candidate });
}
