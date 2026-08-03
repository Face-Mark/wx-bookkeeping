<template>
  <view class="page">
    <view class="card">
      <view class="section-title">导出 CSV</view>
      <view class="muted">Excel 可直接打开（UTF-8 BOM）</view>
      <view class="tabs" style="margin-top: 24rpx">
        <view class="tab" :class="{ on: bookType === 'all' }" @click="bookType = 'all'">全部</view>
        <view class="tab" :class="{ on: bookType === 'renovation' }" @click="bookType = 'renovation'">装修</view>
        <view class="tab" :class="{ on: bookType === 'car' }" @click="bookType = 'car'">爱车</view>
      </view>
      <view style="margin-top: 32rpx">
        <u-button type="primary" text="导出" @click="doExport" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { BookType } from "@/types";
import { useCategoryStore, useLedgerStore } from "@/stores";
import { downloadCsv, recordsToCsv } from "@/services/export";

const bookType = ref<BookType | "all">("all");
const ledgerStore = useLedgerStore();
const categoryStore = useCategoryStore();

function doExport() {
  const list =
    bookType.value === "all"
      ? ledgerStore.allRecords()
      : ledgerStore.query({ bookType: bookType.value });
  const csv = recordsToCsv(list, categoryStore.categories);
  const name = `记账双记_${bookType.value}_${Date.now()}.csv`;
  downloadCsv(name, csv);
  // #ifdef H5
  uni.showToast({ title: "已下载", icon: "success" });
  // #endif
}
</script>

<style lang="scss" scoped>
.tabs {
  display: flex;
  gap: 12rpx;
}
.tab {
  flex: 1;
  text-align: center;
  padding: 16rpx;
  background: #edf2f7;
  border-radius: 12rpx;
  font-size: 24rpx;
}
.tab.on {
  background: #2b6cb0;
  color: #fff;
}
</style>
