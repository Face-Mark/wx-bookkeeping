<template>
  <view class="ring-wrap">
    <view class="ring-box">
      <view
        class="ring-track"
        :style="{ background: ringBg }"
      />
      <view class="ring-hole" />
      <view class="inner">
        <view class="label">已花</view>
        <view class="amount">{{ spentText }}</view>
        <view class="sub">预算 {{ budgetText }}</view>
        <view class="pct-badge" :class="'level-' + level">{{ percent }}%</view>
      </view>
    </view>
    <view class="remain" :class="'level-' + level">
      {{ over ? `已超支 ${overText}` : `剩余 ${remainText}` }}
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  spentText: string;
  budgetText: string;
  remainText: string;
  overText: string;
  percent: number;
  over: boolean;
  level: "ok" | "warn" | "danger";
}>();

const colors = {
  ok: "#2b6cb0",
  warn: "#d69e2e",
  danger: "#e53e3e",
};

const ringBg = computed(() => {
  const p = Math.max(0, Math.min(100, props.percent));
  const c = colors[props.level] || colors.ok;
  // conic-gradient 在主流微信基础库可用；回退为整圈淡色
  return `conic-gradient(${c} 0% ${p}%, #e2e8f0 ${p}% 100%)`;
});
</script>

<style lang="scss" scoped>
.ring-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8rpx 0 4rpx;
}

.ring-box {
  position: relative;
  width: 300rpx;
  height: 300rpx;
  margin-bottom: 20rpx;
}

.ring-track {
  position: absolute;
  inset: 0;
  border-radius: 50%;
}

.ring-hole {
  position: absolute;
  inset: 22rpx;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0 0 1rpx rgba(226, 232, 240, 0.8);
}

.inner {
  position: absolute;
  inset: 22rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  z-index: 1;
}

.label {
  font-size: 22rpx;
  color: #718096;
}

.amount {
  font-size: 40rpx;
  font-weight: 700;
  margin: 6rpx 0 4rpx;
  font-variant-numeric: tabular-nums;
  letter-spacing: -1rpx;
}

.sub {
  font-size: 22rpx;
  color: #a0aec0;
  margin-bottom: 10rpx;
}

.pct-badge {
  font-size: 22rpx;
  font-weight: 700;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
  background: #ebf4ff;
  color: #2b6cb0;
}

.pct-badge.level-warn {
  background: #fffff0;
  color: #d69e2e;
}

.pct-badge.level-danger {
  background: #fff5f5;
  color: #e53e3e;
}

.remain {
  font-size: 28rpx;
  font-weight: 600;
}
</style>
