// データアクセス層（保存パイプラインの出口）。
// フロントはここしか呼ばない。中身がlocalStorageかDBかを意識させない。
// 手入力の確定ボタンも、(フェーズ2の)写真読み取りの確定ボタンも、最終的に add() に合流する。
// DB化のときは同じ ShopStore インターフェースの実装に差し替えるだけにする。

import type { Shop, ShopCandidate, ShopExtra } from "./types";

export interface ShopStore {
  list(): Promise<Shop[]>;
  get(id: string): Promise<Shop | null>;
  add(candidate: ShopCandidate, extra: ShopExtra): Promise<Shop>;
  update(id: string, patch: Partial<Shop>): Promise<Shop>;
  remove(id: string): Promise<void>;
  findByPlaceId(placeId: string): Promise<Shop | null>; // 重複登録チェック
}

const STORAGE_KEY = "wanna-go-list/shops";

function load(): Shop[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Shop[]) : [];
  } catch {
    return [];
  }
}

function save(shops: Shop[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shops));
}

class LocalStorageShopStore implements ShopStore {
  async list(): Promise<Shop[]> {
    return load();
  }

  async get(id: string): Promise<Shop | null> {
    return load().find((s) => s.id === id) ?? null;
  }

  async add(candidate: ShopCandidate, extra: ShopExtra): Promise<Shop> {
    const existing = await this.findByPlaceId(candidate.placeId);
    if (existing) {
      throw new DuplicateShopError(existing);
    }
    const shop: Shop = {
      ...candidate,
      ...extra,
      id: crypto.randomUUID(),
      visited: false,
      createdAt: new Date().toISOString(),
    };
    const shops = load();
    shops.unshift(shop);
    save(shops);
    return shop;
  }

  async update(id: string, patch: Partial<Shop>): Promise<Shop> {
    const shops = load();
    const index = shops.findIndex((s) => s.id === id);
    if (index === -1) throw new Error(`店が見つかりません: ${id}`);
    const updated = { ...shops[index], ...patch, id };
    shops[index] = updated;
    save(shops);
    return updated;
  }

  async remove(id: string): Promise<void> {
    save(load().filter((s) => s.id !== id));
  }

  async findByPlaceId(placeId: string): Promise<Shop | null> {
    return load().find((s) => s.placeId === placeId) ?? null;
  }
}

// 同じ店の二重登録を検出したときに投げる。既存の店を持たせて「既存を開く」導線に使う。
export class DuplicateShopError extends Error {
  constructor(public existing: Shop) {
    super(`すでに登録されています: ${existing.name}`);
    this.name = "DuplicateShopError";
  }
}

export const shopStore: ShopStore = new LocalStorageShopStore();
