<template>
  <view class="empty">
    <view class="illus">◇</view>
    <view class="text">{{ text }}</view>
    <view v-if="actionText" class="action">
      <u-button type="primary" size="small" :text="actionText" @click="$emit('action')" />
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{ text: string; actionText?: string }>();
defineEmits<{ action: [] }>();
</script>

<style lang="scss" scoped>
.empty {
  padding: 64rpx 40rpx;
  text-align: center;
}

.illus {
  width: 96rpx;
  height: 96rpx;
  margin: 0 auto 24rpx;
  border-radius: 28rpx;
  background: #ebf4ff;
  color: #2b6cb0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  opacity: 0.9;
}

.text {
  color: #a0aec0;
  margin-bottom: 28rpx;
  font-size: 26rpx;
  line-height: 1.5;
}

.action {
  display: flex;
  justify-content: center;
}
</style>
