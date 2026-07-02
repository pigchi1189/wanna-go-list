// 店1件の型。手入力でも写真読み取りでも、最終的にこの形に変換して保存する。

export type Shop = {
  id: string; // 一意ID（uuid）
  placeId: string; // Google Place ID（重複登録チェックにも使う）
  name: string; // 店名
  address: string; // 住所
  lat: number; // 緯度
  lng: number; // 経度
  openingHours?: OpeningHours; // 営業時間（無い店もあるので任意）
  photoUrl?: string; // 代表写真
  // ユーザーが足す文脈情報（このアプリの差別化の核）
  memo?: string; // 一言メモ
  sourceUrl?: string; // 元動画リンク（TikTok等）
  tags: string[]; // タグ
  visited: boolean; // 行った=true / 行ってない=false
  createdAt: string; // 登録日時（ISO文字列）
};

// 営業時間は曜日ごとの開閉時刻で持つ（Places APIの形に合わせる）
// day: 0=日〜6=土, open/close: "HHmm"
// close が無い期間は終日営業（24時間営業など）として扱う
export type OpeningHours = {
  periods: { day: number; open: string; close?: string }[];
};

// 外部APIから取れる「まだ保存していない店候補」
// これにユーザーがメモ・タグを足して Shop になって保存される
export type ShopCandidate = Omit<
  Shop,
  "id" | "memo" | "sourceUrl" | "tags" | "visited" | "createdAt"
>;

// 保存時にユーザーが足す情報
export type ShopExtra = {
  memo?: string;
  sourceUrl?: string;
  tags: string[];
};

// オートコンプリートの候補1件
export type PlaceSuggestion = {
  placeId: string;
  name: string;
  address: string;
};
