<template>
  <view class="mine-page">
    <view class="hero" @click="onLogin">
      <view class="avatar">{{ avatarText }}</view>
      <view class="info">
        <view class="name">{{ user.profile.nickName }}</view>
        <view class="sub">{{ user.isLoggedIn ? "已登录 · 本地优先，云同步预留" : "点击微信登录（占位）" }}</view>
      </view>
      <view class="hero-arrow">›</view>
    </view>

    <view class="card stats">
      <view class="stat">
        <view class="muted">本月总支出</view>
        <view class="val">{{ formatYuan(monthTotal) }}</view>
      </view>
      <view class="divider" />
      <view class="stat">
        <view class="muted">连续记账</view>
        <view class="val">{{ streak }} <text class="unit">天</text></view>
      </view>
    </view>

    <view class="card list">
      <u-cell-group :border="false">
        <u-cell title="装修项目管理" is-link @click="go('/packageReno/project-edit?list=1')" />
        <u-cell title="车辆管理" is-link @click="go('/packageCar/vehicle-edit?list=1')" />
        <u-cell title="分类管理" is-link @click="go('/packageSettings/categories')" />
        <u-cell title="提醒设置" is-link @click="go('/packageSettings/remind')" />
        <u-cell title="导出数据" is-link @click="go('/packageSettings/export')" />
        <u-cell title="清理缓存" is-link @click="onClearCache" />
        <u-cell title="关于我们 / 隐私" is-link @click="go('/packageSettings/about')" />
      </u-cell-group>
    </view>

    <view v-if="user.isLoggedIn" class="logout">
      <u-button type="error" plain text="退出登录" @click="onLogout" />
    </view>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import AppDialog from "@/components/AppDialog.vue";
import { useLedgerStore, useUserStore } from "@/stores";
import { bootstrapStores } from "@/stores/bootstrap";
import { calcNetExpense } from "@/services/budget";
import { clearAppStorage } from "@/services/storage";
import { showModal } from "@/services/dialog";
import { formatYuan } from "@/utils/money";

const user = useUserStore();
const ledger = useLedgerStore();
const tick = ref(0);
onShow(() => {
  tick.value++;
  // 从灵感深色 Tab 切回时，强制恢复窗口背景
  uni.setBackgroundColor?.({
    backgroundColor: "#eef2f6",
    backgroundColorTop: "#eef2f6",
    backgroundColorBottom: "#eef2f6",
  });
});

const avatarText = computed(() => (user.profile.nickName || "?").slice(0, 1));

const monthTotal = computed(() => {
  tick.value;
  void ledger.revision;
  const now = new Date();
  return calcNetExpense(
    ledger.allRecords().filter((r) => {
      const d = new Date(r.occurredAt);
      return (
        r.direction === "expense" &&
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth()
      );
    })
  );
});

const streak = computed(() => {
  tick.value;
  void ledger.revision;
  const days = new Set(
    ledger.allRecords().map((r) => r.occurredAt.slice(0, 10))
  );
  let n = 0;
  const d = new Date();
  for (;;) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!days.has(key)) break;
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
});

function go(url: string) {
  uni.navigateTo({ url });
}

function onLogin() {
  if (user.isLoggedIn) return;
  user.loginMock("微信用户");
  uni.showToast({ title: "登录成功（本地占位）", icon: "success" });
}

function onLogout() {
  showModal({
    title: "退出登录",
    content: "默认保留本地数据",
    success: (res) => {
      if (res.confirm) user.logout();
    },
  });
}

function onClearCache() {
  showModal({
    title: "清理缓存",
    content: "将清除本机全部记账数据（项目、车辆、流水等），此操作不可恢复",
    confirmColor: "#e53e3e",
    success: (res) => {
      if (!res.confirm) return;
      clearAppStorage();
      bootstrapStores();
      tick.value++;
      uni.showToast({ title: "缓存已清理", icon: "success" });
    },
  });
}
</script>

<style lang="scss">
/* 显式恢复浅色 page 底，避免从灵感 Tab 切过来时残留深色 */
page {
  background-color: #eef2f6;
  background: #eef2f6;
}
</style>

<style lang="scss" scoped>
.mine-page {
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding: 24rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  background-color: #eef2f6;
}

.hero {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 36rpx 28rpx;
  margin-bottom: 20rpx;
  border-radius: 24rpx;
  background: linear-gradient(135deg, #2b6cb0 0%, #3d8fd1 55%, #63b3ed 100%);
  color: #fff;
  box-shadow: 0 12rpx 32rpx rgba(43, 108, 176, 0.28);
  flex-shrink: 0;
}

.avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  border: 3rpx solid rgba(255, 255, 255, 0.45);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 34rpx;
  font-weight: 700;
  margin-bottom: 8rpx;
}

.sub {
  font-size: 22rpx;
  opacity: 0.85;
}

.hero-arrow {
  font-size: 40rpx;
  opacity: 0.7;
  font-weight: 300;
}

.stats {
  display: flex;
  align-items: stretch;
  padding: 28rpx 12rpx;
  flex-shrink: 0;
}

.stat {
  flex: 1;
  text-align: center;
}

.divider {
  width: 1rpx;
  background: #edf2f7;
  margin: 8rpx 0;
}

.val {
  font-size: 34rpx;
  font-weight: 700;
  margin-top: 8rpx;
  font-variant-numeric: tabular-nums;
  color: #1a202c;
}

.unit {
  font-size: 24rpx;
  font-weight: 500;
  color: #718096;
}

.muted {
  color: #718096;
  font-size: 22rpx;
}

.list {
  flex: 1;
  margin-bottom: 0;
}

.list :deep(.u-cell) {
  padding-left: 0;
  padding-right: 0;
}

.list :deep(.u-cell__body) {
  padding-top: 22rpx !important;
  padding-bottom: 22rpx !important;
}

.logout {
  margin-top: 20rpx;
  flex-shrink: 0;
}

.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 8rpx 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 28rpx rgba(26, 54, 93, 0.06);
}

.stats.card {
  padding: 28rpx 12rpx;
}
</style>
