<template>
  <view class="record-item" @click="$emit('click')" @longpress="$emit('longpress')">
    <view class="avatar" :class="direction">
      {{ title.slice(0, 1) }}
    </view>
    <view class="left">
      <view class="name">{{ title }}</view>
      <view class="meta">{{ time }}{{ note ? ` · ${note}` : "" }}</view>
    </view>
    <view class="right" :class="direction">
      {{ amountText }}
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  time: string;
  note?: string;
  amountText: string;
  direction: "expense" | "income";
}>();
defineEmits<{ click: []; longpress: [] }>();
</script>

<style lang="scss" scoped>
.record-item {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #edf2f7;
}

.record-item:last-child {
  border-bottom: none;
}

.avatar {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 700;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.avatar.expense {
  background: #edf2f7;
  color: #4a5568;
}

.avatar.income {
  background: #f0fff4;
  color: #2f855a;
}

.left {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 28rpx;
  font-weight: 600;
  margin-bottom: 6rpx;
  color: #1a202c;
}

.meta {
  font-size: 22rpx;
  color: #a0aec0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.right {
  font-size: 30rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  margin-left: 16rpx;
  flex-shrink: 0;
}

.right.expense {
  color: #2d3748;
}

.right.income {
  color: #2f855a;
}
</style>
