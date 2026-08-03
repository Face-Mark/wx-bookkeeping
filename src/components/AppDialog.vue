<template>
  <u-modal
    v-if="isTop"
    :show="modalState.show"
    :title="modalState.title"
    :confirm-text="modalState.confirmText"
    :cancel-text="modalState.cancelText"
    :confirm-color="modalState.confirmColor"
    :show-cancel-button="modalState.showCancel"
    :close-on-click-overlay="true"
    width="600rpx"
    @confirm="onConfirm"
    @cancel="onCancel"
    @close="onCancel"
  >
    <view class="body">
      <view v-if="modalState.editable" class="prompt">
        <text v-if="modalState.content" class="hint">{{ modalState.content }}</text>
        <u-input
          v-model="modalState.input"
          :placeholder="modalState.placeholderText"
          border="surround"
        />
      </view>
      <text v-else class="content">{{ modalState.content }}</text>
    </view>
  </u-modal>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import {
  modalState,
  resolveModal,
  registerDialogHost,
  unregisterDialogHost,
  isTopDialogHost,
} from "@/services/dialog";

const hostId = ref(0);
const isTop = computed(() => isTopDialogHost(hostId.value));

onMounted(() => {
  hostId.value = registerDialogHost();
});

onUnmounted(() => {
  if (hostId.value) unregisterDialogHost(hostId.value);
});

function onConfirm() {
  resolveModal(true);
}

function onCancel() {
  if (!modalState.show) return;
  resolveModal(false);
}
</script>

<style lang="scss" scoped>
.body {
  width: 100%;
}

.content {
  display: block;
  color: #606266;
  font-size: 30rpx;
  line-height: 1.5;
  text-align: center;
  padding: 8rpx 12rpx 16rpx;
}

.prompt {
  width: 100%;
  padding: 8rpx 0 12rpx;
}

.hint {
  display: block;
  color: #718096;
  font-size: 26rpx;
  margin-bottom: 16rpx;
  line-height: 1.5;
  text-align: center;
}

:deep(.u-popup__content) {
  border-radius: 24rpx !important;
  overflow: hidden;
}
</style>
