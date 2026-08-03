import { SCHEMA_VERSION } from "@/types";

const PREFIX = "bk_";

export function storageGet<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(PREFIX + key);
    if (raw === "" || raw === undefined || raw === null) return fallback;
    return raw as T;
  } catch {
    return fallback;
  }
}

export function storageSet<T>(key: string, value: T): void {
  uni.setStorageSync(PREFIX + key, value);
}

export function storageRemove(key: string): void {
  uni.removeStorageSync(PREFIX + key);
}

/** 清除本应用全部本地缓存（bk_ 前缀） */
export function clearAppStorage(): void {
  try {
    const info = uni.getStorageInfoSync();
    (info.keys || [])
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => uni.removeStorageSync(k));
  } catch {
    // ignore
  }
}

export function monthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}_${m}`;
}

export function recordsStorageKey(ym: string): string {
  return `records_${ym}`;
}

/** 启动时做轻量 schema 迁移 */
export function ensureSchema(): void {
  const ver = storageGet<number>("schema_version", 0);
  if (ver < SCHEMA_VERSION) {
    storageSet("schema_version", SCHEMA_VERSION);
  }
}
