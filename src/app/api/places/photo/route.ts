// 店の写真プロキシ。Places API (New) の Photo Media はキー付きURLでしか取れないため、
// フロントにキーを晒さないようサーバー側で写真の実URL（キー不要のgoogleusercontent）へ
// 解決してリダイレクトする。

import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name");
  // 想定外のパスへのプロキシ利用を防ぐ
  if (!name || !/^places\/[^/]+\/photos\/[^/]+$/.test(name)) {
    return NextResponse.json({ error: "不正な写真名です" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_MAPS_API_KEY が設定されていません" },
      { status: 500 },
    );
  }

  const url = new URL(`https://places.googleapis.com/v1/${name}/media`);
  url.searchParams.set("maxWidthPx", "640");
  url.searchParams.set("skipHttpRedirect", "true");
  url.searchParams.set("key", apiKey);

  const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
  if (!res.ok) {
    console.error("Places photo error:", res.status, await res.text());
    return NextResponse.json(
      { error: "写真を取得できませんでした" },
      { status: 502 },
    );
  }

  const data = (await res.json()) as { photoUri?: string };
  if (!data.photoUri) {
    return NextResponse.json({ error: "写真がありません" }, { status: 404 });
  }
  return NextResponse.redirect(data.photoUri, {
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}
