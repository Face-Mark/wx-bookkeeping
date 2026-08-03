<template>
  <view class="page">
    <view class="card">
      <u-cell-group :border="false">
        <u-cell title="开启本地提醒">
          <template #value>
            <u-switch :model-value="app.settings.remindEnabled" @change="onRemind" />
          </template>
        </u-cell>
        <u-cell title="违章计入用车成本">
          <template #value>
            <u-switch :model-value="app.settings.includeFineInCost" @change="onFine" />
          </template>
        </u-cell>
        <u-cell title="贷款月供计入成本">
          <template #value>
            <u-switch :model-value="app.settings.includeLoanInCost" @change="onLoan" />
          </template>
        </u-cell>
      </u-cell-group>
      <view class="muted" style="margin-top: 16rpx">
        订阅消息推送将在 v1.1 接入；当前首页提醒条依赖本开关。
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useAppStore } from "@/stores";

const app = useAppStore();

function onRemind(v: boolean) {
  app.saveSettings({ remindEnabled: v });
}
function onFine(v: boolean) {
  app.saveSettings({ includeFineInCost: v });
}
function onLoan(v: boolean) {
  app.saveSettings({ includeLoanInCost: v });
}
</script>
