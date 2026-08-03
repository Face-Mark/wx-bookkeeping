<template>
  <view class="page">
    <view v-if="!vehicle" class="card"><EmptyState text="请先添加车辆" /></view>
    <template v-else>
      <view class="card">
        <view class="row-between section-title">
          <text>保养计划 · {{ vehicle.name }}</text>
          <text class="muted" @click="add">+ 新增</text>
        </view>
        <EmptyState v-if="!plans.length" text="可添加机油机滤、空调滤等周期" />
        <view v-for="p in plans" :key="p.id" class="item">
          <view class="name">{{ p.title }}</view>
          <view class="muted">
            最近：{{ p.lastDate || "—" }} / {{ p.lastOdo ?? "—" }} km
          </view>
          <view class="muted">
            下次：{{ p.nextDueDate || "—" }}
            <text v-if="p.nextDueOdo"> / {{ p.nextDueOdo }} km</text>
          </view>
          <view style="margin-top: 12rpx">
            <u-button size="mini" type="primary" text="刚做完保养" @click="touch(p.id)" />
          </view>
        </view>
      </view>
      <view v-if="remind" class="warn-banner">{{ remind.text }}（{{ remind.date }}）</view>
    </template>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import { useVehicleStore } from "@/stores";
import { showModal } from "@/services/dialog";
import { toDateInput } from "@/utils/id";

const vehicleStore = useVehicleStore();
const tick = ref(0);
onShow(() => {
  tick.value++;
});

const vehicle = computed(() => vehicleStore.currentVehicle);
const plans = computed(() => {
  tick.value;
  return vehicle.value ? vehicleStore.plansOf(vehicle.value.id) : [];
});
const remind = computed(() =>
  vehicle.value ? vehicleStore.nearestReminder(vehicle.value.id) : null
);

function add() {
  if (!vehicle.value) return;
  uni.showActionSheet({
    itemList: ["机油机滤", "空调滤", "刹车片", "自定义"],
    success: (res) => {
      const titles = ["机油机滤", "空调滤", "刹车片"];
      const finish = (title: string) => {
        vehicleStore.upsertMaintain({
          vehicleId: vehicle.value!.id,
          title,
          lastOdo: vehicle.value!.odometer,
          lastDate: toDateInput(),
          cycleKm: 5000,
          cycleMonths: 6,
          nextDueOdo: vehicle.value!.odometer + 5000,
          nextDueDate: (() => {
            const d = new Date();
            d.setMonth(d.getMonth() + 6);
            return toDateInput(d.toISOString());
          })(),
        });
        tick.value++;
      };
      if (res.tapIndex === 3) {
        showModal({
          title: "保养项目名",
          editable: true,
          success: (r) => {
            if (r.confirm && r.content) finish(r.content);
          },
        });
      } else finish(titles[res.tapIndex]);
    },
  });
}

function touch(id: string) {
  if (!vehicle.value) return;
  vehicleStore.touchMaintainAfterService(id, vehicle.value.odometer);
  uni.showToast({ title: "已更新周期", icon: "success" });
  tick.value++;
}
</script>

<style lang="scss" scoped>
.item {
  padding: 20rpx 0;
  border-bottom: 1rpx solid #edf2f7;
}
.name {
  font-weight: 600;
  margin-bottom: 8rpx;
}
</style>
