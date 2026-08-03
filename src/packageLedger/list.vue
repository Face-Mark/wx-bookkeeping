<template>
  <view class="page">
    <view class="card filters">
      <input v-model="keyword" class="search" placeholder="搜索备注/标签" @confirm="noop" />
      <view class="row">
        <picker :range="dirOptions" @change="onDir">
          <view class="chip">{{ dirLabel }} ▾</view>
        </picker>
      </view>
    </view>

    <view class="card">
      <EmptyState v-if="!list.length" text="暂无流水" />
      <RecordListItem
        v-for="r in list"
        :key="r.id"
        :title="categoryName(r)"
        :time="toDateTimeLabel(r.occurredAt)"
        :note="r.note"
        :amount-text="formatSignedYuan(r.amountCents, r.direction)"
        :direction="r.direction"
        @click="edit(r.id)"
        @longpress="openMenu(r.id)"
      />
    </view>

    <u-action-sheet
      :show="menuShow"
      :actions="menuActions"
      cancel-text="取消"
      @close="menuShow = false"
      @select="onMenu"
    />
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import type { BookType, Direction } from "@/types";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import RecordListItem from "@/components/RecordListItem.vue";
import { useCategoryStore, useLedgerStore, useProjectStore, useVehicleStore } from "@/stores";
import { formatSignedYuan } from "@/utils/money";
import { toDateTimeLabel } from "@/utils/id";
import { showModal } from "@/services/dialog";

const ledgerStore = useLedgerStore();
const categoryStore = useCategoryStore();
const projectStore = useProjectStore();
const vehicleStore = useVehicleStore();

const bookType = ref<BookType>("renovation");
const keyword = ref("");
const direction = ref<Direction | "">("");
const menuShow = ref(false);
const menuId = ref("");
const tick = ref(0);

const dirOptions = ["全部", "支出", "收入"];
const dirLabel = computed(() =>
  direction.value === "expense" ? "支出" : direction.value === "income" ? "收入" : "全部"
);

onLoad((q) => {
  bookType.value = (q?.bookType as BookType) || "renovation";
});
onShow(() => {
  tick.value++;
});

const list = computed(() => {
  tick.value;
  return ledgerStore.query({
    bookType: bookType.value,
    projectId:
      bookType.value === "renovation"
        ? projectStore.currentProject?.id
        : undefined,
    vehicleId:
      bookType.value === "car" ? vehicleStore.currentVehicle?.id : undefined,
    direction: direction.value || undefined,
    keyword: keyword.value || undefined,
  });
});

const menuActions = [
  { name: "编辑" },
  { name: "复制再记" },
  { name: "删除", color: "#e53e3e" },
];

function categoryName(r: { categoryId: string; subCategoryId?: string }) {
  return (
    categoryStore.findById(r.subCategoryId)?.name ||
    categoryStore.findById(r.categoryId)?.name ||
    "未分类"
  );
}

function onDir(e: { detail: { value: string } }) {
  const i = Number(e.detail.value);
  direction.value = i === 1 ? "expense" : i === 2 ? "income" : "";
}

function edit(id: string) {
  uni.navigateTo({
    url: `/packageLedger/edit?bookType=${bookType.value}&id=${id}`,
  });
}

function openMenu(id: string) {
  menuId.value = id;
  menuShow.value = true;
}

function onMenu(item: { name: string }) {
  menuShow.value = false;
  const id = menuId.value;
  if (item.name === "编辑") edit(id);
  else if (item.name === "复制再记") {
    const r = ledgerStore.getById(id);
    if (!r) return;
    try {
      ledgerStore.upsert({
        ...r,
        id: undefined,
        occurredAt: new Date().toISOString(),
      });
      uni.showToast({ title: "已复制", icon: "success" });
      tick.value++;
    } catch (e: any) {
      uni.showToast({ title: e.message || "失败", icon: "none" });
    }
  } else if (item.name === "删除") {
    showModal({
      title: "删除流水",
      content: "将软删除，可在后续回收站恢复（v1 仅软删）",
      success: (res) => {
        if (res.confirm) {
          ledgerStore.softDelete(id);
          tick.value++;
        }
      },
    });
  }
}

function noop() {
  tick.value++;
}
</script>

<style lang="scss" scoped>
.filters {
  padding-bottom: 20rpx;
}
.search {
  background: #f7fafc;
  padding: 18rpx 24rpx;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
  font-size: 28rpx;
}
.chip {
  display: inline-block;
  padding: 10rpx 22rpx;
  background: #ebf4ff;
  color: #2b6cb0;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 600;
}
</style>
