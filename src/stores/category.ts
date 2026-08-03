import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { Category, BookType } from "@/types";
import { SEED_CATEGORIES } from "@/constants/categories";
import { storageGet, storageSet } from "@/services/storage";
import { createId, nowISO } from "@/utils/id";

export const useCategoryStore = defineStore("category", () => {
  const categories = ref<Category[]>([]);

  function load() {
    const saved = storageGet<Category[]>("categories", []);
    if (!saved.length) {
      categories.value = [...SEED_CATEGORIES];
      persist();
      return;
    }
    // 合并种子中新增的系统分类（如「全包」「半包」），不影响用户已有数据
    const ids = new Set(saved.map((c) => c.id));
    const missing = SEED_CATEGORIES.filter((c) => !ids.has(c.id));
    categories.value = missing.length ? [...saved, ...missing] : saved;
    if (missing.length) persist();
  }

  function persist() {
    storageSet("categories", categories.value);
  }

  function listByBook(bookType: BookType, onlyEnabled = true) {
    return categories.value
      .filter(
        (c) =>
          c.bookType === bookType &&
          (!onlyEnabled || c.enabled)
      )
      .sort((a, b) => a.sort - b.sort);
  }

  const parents = (bookType: BookType) =>
    listByBook(bookType).filter((c) => !c.parentId);

  function childrenOf(parentId: string) {
    return categories.value
      .filter((c) => c.parentId === parentId && c.enabled)
      .sort((a, b) => a.sort - b.sort);
  }

  function findById(id?: string) {
    return categories.value.find((c) => c.id === id);
  }

  function addCategory(
    payload: Omit<Category, "id" | "system"> & { id?: string }
  ) {
    const item: Category = {
      ...payload,
      id: payload.id || createId("cat"),
      system: false,
    };
    categories.value.push(item);
    persist();
    return item;
  }

  function updateCategory(id: string, patch: Partial<Category>) {
    const i = categories.value.findIndex((c) => c.id === id);
    if (i < 0) return;
    categories.value[i] = { ...categories.value[i], ...patch };
    persist();
  }

  function removeOrMigrate(id: string, migrateToId?: string) {
    // 实际迁移流水由调用方处理；此处删分类或禁用
    categories.value = categories.value.filter((c) => c.id !== id && c.parentId !== id);
    persist();
    return migrateToId;
  }

  return {
    categories,
    load,
    listByBook,
    parents,
    childrenOf,
    findById,
    addCategory,
    updateCategory,
    removeOrMigrate,
    nowISO,
  };
});
