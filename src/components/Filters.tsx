"use client";

// 一覧の絞り込み（今開いてる・未訪問・タグ）と並べ替え（近い順）。

export type FilterState = {
  openNow: boolean;
  unvisitedOnly: boolean;
  tag: string | null;
  sortByDistance: boolean;
};

type Props = {
  filters: FilterState;
  allTags: string[];
  locating: boolean;
  onChange: (filters: FilterState) => void;
};

export default function Filters({ filters, allTags, locating, onChange }: Props) {
  const toggleClass = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${
      active
        ? "border-blue-600 bg-blue-600 text-white"
        : "border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
    }`;

  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => onChange({ ...filters, openNow: !filters.openNow })}
          className={toggleClass(filters.openNow)}
        >
          今開いてる
        </button>
        <button
          onClick={() =>
            onChange({ ...filters, unvisitedOnly: !filters.unvisitedOnly })
          }
          className={toggleClass(filters.unvisitedOnly)}
        >
          未訪問だけ
        </button>
        <button
          onClick={() =>
            onChange({ ...filters, sortByDistance: !filters.sortByDistance })
          }
          className={toggleClass(filters.sortByDistance)}
        >
          {locating ? "現在地取得中…" : "近い順"}
        </button>
      </div>
      {allTags.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() =>
                onChange({ ...filters, tag: filters.tag === tag ? null : tag })
              }
              className={`rounded px-2 py-1 text-xs whitespace-nowrap ${
                filters.tag === tag
                  ? "bg-blue-600 text-white"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
