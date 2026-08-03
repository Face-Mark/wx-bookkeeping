import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { BookType, Direction, LedgerRecord } from "@/types";
import { MAX_AMOUNT_CENTS } from "@/types";
import {
  storageGet,
  storageSet,
  monthKey,
  recordsStorageKey,
} from "@/services/storage";
import { createId, nowISO } from "@/utils/id";

function loadMonth(ym: string): LedgerRecord[] {
  return storageGet<LedgerRecord[]>(recordsStorageKey(ym), []);
}

function saveMonth(ym: string, list: LedgerRecord[]) {
  storageSet(recordsStorageKey(ym), list);
}

function allMonthKeys(): string[] {
  try {
    const info = uni.getStorageInfoSync();
    return (info.keys || [])
      .filter((k) => k.startsWith("bk_records_"))
      .map((k) => k.replace("bk_records_", ""));
  } catch {
    return [monthKey()];
  }
}

export interface LedgerFilter {
  bookType?: BookType;
  projectId?: string;
  vehicleId?: string;
  direction?: Direction;
  categoryId?: string;
  keyword?: string;
  from?: string;
  to?: string;
  includeDeleted?: boolean;
}

export const useLedgerStore = defineStore("ledger", () => {
  const cache = ref<Record<string, LedgerRecord[]>>({});
  /** 每次写入递增，供页面 computed 建立可靠依赖（避免原地改数组不触发刷新） */
  const revision = ref(0);

  function bump() {
    revision.value += 1;
  }

  function reset() {
    cache.value = {};
    bump();
  }

  function ensureMonth(ym: string, force = false) {
    if (force || !cache.value[ym]) {
      cache.value = { ...cache.value, [ym]: loadMonth(ym) };
    }
    return cache.value[ym];
  }

  function loadRecentMonths(n = 12, force = false) {
    const keys = allMonthKeys();
    if (!keys.length) {
      ensureMonth(monthKey(), force);
      return;
    }
    keys
      .sort()
      .slice(-n)
      .forEach((ym) => ensureMonth(ym, force));
  }

  function setMonthList(ym: string, list: LedgerRecord[]) {
    cache.value = { ...cache.value, [ym]: list };
    saveMonth(ym, list);
    bump();
  }

  function persistRecord(record: LedgerRecord) {
    const ym = monthKey(new Date(record.occurredAt));
    const list = ensureMonth(ym).slice();
    const idx = list.findIndex((r) => r.id === record.id);
    if (idx >= 0) list[idx] = record;
    else list.unshift(record);
    setMonthList(ym, list);
  }

  function allRecords(includeDeleted = false): LedgerRecord[] {
    // 显式依赖 revision，保证记一笔后首页/列表立刻重算
    void revision.value;
    loadRecentMonths(24);
    const list = Object.values(cache.value).flat();
    return list
      .filter((r) => includeDeleted || !r.deletedAt)
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }

  function query(filter: LedgerFilter = {}): LedgerRecord[] {
    return allRecords(!!filter.includeDeleted).filter((r) => {
      if (filter.bookType && r.bookType !== filter.bookType) return false;
      if (filter.projectId && r.projectId !== filter.projectId) return false;
      if (filter.vehicleId && r.vehicleId !== filter.vehicleId) return false;
      if (filter.direction && r.direction !== filter.direction) return false;
      if (
        filter.categoryId &&
        r.categoryId !== filter.categoryId &&
        r.subCategoryId !== filter.categoryId
      )
        return false;
      if (filter.from && r.occurredAt < filter.from) return false;
      if (filter.to && r.occurredAt > filter.to) return false;
      if (filter.keyword) {
        const kw = filter.keyword.trim();
        const hit =
          (r.note || "").includes(kw) ||
          (r.tags || []).some((t) => t.includes(kw));
        if (!hit) return false;
      }
      return true;
    });
  }

  function recent(filter: LedgerFilter, n = 5) {
    return query(filter).slice(0, n);
  }

  function getById(id: string) {
    return allRecords(true).find((r) => r.id === id);
  }

  function upsert(
    payload: Omit<LedgerRecord, "id" | "createdAt" | "updatedAt" | "photos" | "tags"> &
      Partial<Pick<LedgerRecord, "id" | "photos" | "tags" | "createdAt">>
  ) {
    if (payload.amountCents <= 0 || payload.amountCents > MAX_AMOUNT_CENTS) {
      throw new Error("金额须大于 0 且不超过上限");
    }
    const now = nowISO();
    const record: LedgerRecord = {
      photos: [],
      tags: [],
      ...payload,
      id: payload.id || createId("rec"),
      createdAt: payload.createdAt || now,
      updatedAt: now,
      deletedAt: null,
    };
    // 若修改了日期导致跨月，简单：写入新月；旧月软删原记录
    if (payload.id) {
      const old = getById(payload.id);
      if (old) {
        const oldYm = monthKey(new Date(old.occurredAt));
        const newYm = monthKey(new Date(record.occurredAt));
        if (oldYm !== newYm) {
          const list = ensureMonth(oldYm).slice();
          const i = list.findIndex((r) => r.id === old.id);
          if (i >= 0) {
            list[i] = { ...list[i], deletedAt: now, updatedAt: now };
            setMonthList(oldYm, list);
          }
        }
      }
    }
    persistRecord(record);
    return record;
  }

  function softDelete(id: string) {
    const rec = getById(id);
    if (!rec) return;
    const next = { ...rec, deletedAt: nowISO(), updatedAt: nowISO() };
    persistRecord(next);
  }

  function migrateCategory(fromId: string, toId: string) {
    allRecords(true).forEach((r) => {
      let changed = false;
      const next = { ...r };
      if (next.categoryId === fromId) {
        next.categoryId = toId;
        changed = true;
      }
      if (next.subCategoryId === fromId) {
        next.subCategoryId = toId;
        changed = true;
      }
      if (changed) {
        next.updatedAt = nowISO();
        persistRecord(next);
      }
    });
  }

  const countActive = computed(() => allRecords(false).length);

  return {
    cache,
    revision,
    reset,
    loadRecentMonths,
    allRecords,
    query,
    recent,
    getById,
    upsert,
    softDelete,
    migrateCategory,
    countActive,
  };
});
