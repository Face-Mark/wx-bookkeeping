<template>
  <view class="page">
    <view class="card">
      <view class="tabs">
        <view class="tab" :class="{ on: bookType === 'renovation' }" @click="bookType = 'renovation'">装修</view>
        <view class="tab" :class="{ on: bookType === 'car' }" @click="bookType = 'car'">爱车</view>
      </view>
      <view v-for="p in parents" :key="p.id" class="group">
        <view class="parent">{{ p.name }}</view>
        <view v-for="c in childrenOf(p.id)" :key="c.id" class="child row-between">
          <text>{{ c.name }}</text>
          <text class="muted" @click="disable(c.id)">停用</text>
        </view>
      </view>
      <u-button type="primary" text="新增二级分类" @click="addChild" />
    </view>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { BookType } from "@/types";
import AppDialog from "@/components/AppDialog.vue";
import { useCategoryStore, useLedgerStore } from "@/stores";
import { showModal } from "@/services/dialog";

const categoryStore = useCategoryStore();
const ledgerStore = useLedgerStore();
const bookType = ref<BookType>("renovation");

const parents = computed(() => categoryStore.parents(bookType.value));
function childrenOf(id: string) {
  return categoryStore.childrenOf(id);
}

function addChild() {
  const ps = parents.value;
  uni.showActionSheet({
    itemList: ps.map((p) => p.name),
    success: (res) => {
      const parent = ps[res.tapIndex];
      showModal({
        title: "分类名称",
        editable: true,
        success: (r) => {
          if (!r.confirm || !r.content) return;
          categoryStore.addCategory({
            bookType: bookType.value,
            parentId: parent.id,
            name: r.content,
            icon: parent.icon,
            color: parent.color,
            sort: childrenOf(parent.id).length + 1,
            enabled: true,
          });
        },
      });
    },
  });
}

function disable(id: string) {
  showModal({
    title: "停用分类",
    content: "历史流水保留名称快照；可将流水迁移到其他分类",
    confirmText: "停用",
    success: (res) => {
      if (!res.confirm) return;
      const siblings = categoryStore
        .listByBook(bookType.value)
        .filter((c) => c.id !== id && c.parentId);
      if (siblings.length) {
        uni.showActionSheet({
          itemList: ["仅停用", ...siblings.map((s) => `迁移到 ${s.name}`)],
          success: (r) => {
            if (r.tapIndex > 0) {
              ledgerStore.migrateCategory(id, siblings[r.tapIndex - 1].id);
            }
            categoryStore.updateCategory(id, { enabled: false });
            uni.showToast({ title: "已处理", icon: "none" });
          },
        });
      } else {
        categoryStore.updateCategory(id, { enabled: false });
      }
    },
  });
}
</script>

<style lang="scss" scoped>
.tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 24rpx;
}
.tab {
  flex: 1;
  text-align: center;
  padding: 16rpx;
  background: #edf2f7;
  border-radius: 12rpx;
}
.tab.on {
  background: #2b6cb0;
  color: #fff;
}
.group {
  margin-bottom: 24rpx;
}
.parent {
  font-weight: 700;
  margin-bottom: 8rpx;
}
.child {
  padding: 12rpx 0 12rpx 16rpx;
  border-bottom: 1rpx solid #edf2f7;
}
</style>
