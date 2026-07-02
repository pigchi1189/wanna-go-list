// 直線距離（Haversine）と「今開いてる」判定。どちらもローカル計算でAPI呼び出しは不要。

import type { OpeningHours } from "./types";

const EARTH_RADIUS_M = 6371000;

// 2点間の直線距離をメートルで返す
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

export function formatDistance(meters: number): string {
  return meters < 1000
    ? `${Math.round(meters)}m`
    : `${(meters / 1000).toFixed(1)}km`;
}

// 営業中判定の結果。営業時間が取れていない店は「不明」として扱い、
// フィルタから除外せず別表示にする。
export type OpenStatus = "open" | "closed" | "unknown";

// "HHmm" → 週の先頭（日曜0:00）からの経過分に変換して比較する。
// 閉店が開店より前（深夜営業で日をまたぐ）場合は翌日扱いにする。
export function getOpenStatus(
  hours: OpeningHours | undefined,
  now: Date = new Date(),
): OpenStatus {
  if (!hours || hours.periods.length === 0) return "unknown";

  const MINUTES_PER_DAY = 24 * 60;
  const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;
  const nowMinute =
    now.getDay() * MINUTES_PER_DAY + now.getHours() * 60 + now.getMinutes();

  const toMinute = (day: number, hhmm: string) =>
    day * MINUTES_PER_DAY +
    parseInt(hhmm.slice(0, 2), 10) * 60 +
    parseInt(hhmm.slice(2), 10);

  for (const period of hours.periods) {
    // close が無い期間は終日営業とみなす
    if (!period.close) return "open";

    const open = toMinute(period.day, period.open);
    let close = toMinute(period.day, period.close);
    if (close <= open) close += MINUTES_PER_DAY; // 日またぎ

    // 週の末尾から先頭へまたぐケースも拾えるよう、1週間ずらした窓でも判定する
    if (
      (nowMinute >= open && nowMinute < close) ||
      (nowMinute + MINUTES_PER_WEEK >= open &&
        nowMinute + MINUTES_PER_WEEK < close)
    ) {
      return "open";
    }
  }
  return "closed";
}

const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

// 営業時間を「月 11:00〜21:00」のような表示用文字列の配列に整形する
export function formatOpeningHours(hours: OpeningHours | undefined): string[] {
  if (!hours || hours.periods.length === 0) return [];
  const toLabel = (hhmm: string) => `${hhmm.slice(0, 2)}:${hhmm.slice(2)}`;
  return [...hours.periods]
    .sort((a, b) => a.day - b.day || a.open.localeCompare(b.open))
    .map((p) =>
      p.close
        ? `${DAY_LABELS[p.day]} ${toLabel(p.open)}〜${toLabel(p.close)}`
        : `${DAY_LABELS[p.day]} 終日営業`,
    );
}
