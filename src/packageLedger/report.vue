<template>
  <view class="page">
    <view class="card">
      <view class="section-title">{{ bookType === "renovation" ? "装修报表" : "爱车报表" }}</view>
      <view class="muted">区间：本月（可后续扩展自定义）</view>
      <view class="total">净支出 {{ formatYuan(total) }}</view>
    </view>

    <view class="card">
      <view class="section-title">按一级分类</view>
      <view v-for="row in byCategory" :key="row.id" class="row">
        <view>{{ row.name }}</view>
        <view>{{ formatYuan(row.cents) }}</view>
      </view>
      <EmptyState v-if="!byCategory.length" text="本月暂无数据" />
    </view>

    <view v-if="bookType === 'renovation'" class="card">
      <view class="section-title">按阶段</view>
      <view v-for="row in byStage" :key="row.id" class="row">
        <view>{{ row.name }}</view>
        <view>{{ formatYuan(row.cents) }}</view>
      </view>
      <EmptyState v-if="!byStage.length" text="暂无带阶段标签的流水" />
    </view>

    <view v-if="bookType === 'car'" class="card">
      <view class="section-title">油耗 / 单公里成本</view>
      <view class="row">
        <view>平均油耗/电耗</view>
        <view>{{ fuelAvg == null ? "—" : fuelAvg + " /100km" }}</view>
      </view>
      <view class="row">
        <view>单公里成本（本月）</view>
        <view>{{ perKmText }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import type { BookType } from "@/types";
import { RENOVATION_STAGES } from "@/types";
import EmptyState from "@/components/EmptyState.vue";
import {
  useCategoryStore,
  useLedgerStore,
  useProjectStore,
  useVehicleStore,
} from "@/stores";
import { calcNetExpense } from "@/services/budget";
import { formatYuan } from "@/utils/money";

const bookType = ref<BookType>("renovation");
const tick = ref(0);
const categoryStore = useCategoryStore();
const ledgerStore = useLedgerStore();
const projectStore = useProjectStore();
const vehicleStore = useVehicleStore();

onLoad((q) => {
  bookType.value = (q?.bookType as BookType) || "renovation";
  uni.setNavigationBarTitle({
    title: bookType.value === "renovation" ? "装修报表" : "爱车报表",
  });
});
onShow(() => {
  tick.value++;
});

const monthRecords = computed(() => {
  tick.value;
  const now = new Date();
  const base = ledgerStore.query({
    bookType: bookType.value,
    projectId:
      bookType.value === "renovation"
        ? projectStore.currentProject?.id
        : undefined,
    vehicleId:
      bookType.value === "car" ? vehicleStore.currentVehicle?.id : undefined,
  });
  return base.filter((r) => {
    const d = new Date(r.occurredAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
});

const total = computed(() => calcNetExpense(monthRecords.value));

const byCategory = computed(() => {
  const map = new Map<string, number>();
  monthRecords.value.forEach((r) => {
    const id = r.categoryId;
    const delta = r.direction === "expense" ? r.amountCents : -r.amountCents;
    map.set(id, (map.get(id) || 0) + delta);
  });
  return [...map.entries()]
    .map(([id, cents]) => ({
      id,
      name: categoryStore.findById(id)?.name || id,
      cents,
    }))
    .sort((a, b) => b.cents - a.cents);
});

const byStage = computed(() => {
  const map = new Map<string, number>();
  monthRecords.value.forEach((r) => {
    if (!r.stageId) return;
    const delta = r.direction === "expense" ? r.amountCents : -r.amountCents;
    map.set(r.stageId, (map.get(r.stageId) || 0) + delta);
  });
  return [...map.entries()].map(([id, cents]) => ({
    id,
    name: RENOVATION_STAGES.find((s) => s.id === id)?.name || id,
    cents,
  }));
});

const fuelAvg = computed(() => {
  const v = vehicleStore.currentVehicle;
  return v ? vehicleStore.avgFuel(v.id) : null;
});

const perKmText = computed(() => {
  const v = vehicleStore.currentVehicle;
  if (!v) return "—";
  const fuelRecs = monthRecords.value.filter((r) => r.fuelMeta?.odometer);
  if (fuelRecs.length < 2) return "—";
  const odos = fuelRecs.map((r) => r.fuelMeta!.odometer).sort((a, b) => a - b);
  const dist = odos[odos.length - 1] - odos[0];
  if (dist <= 0) return "—";
  return formatYuan(Math.round(total.value / dist)) + "/km";
});
</script>

<style lang="scss" scoped>
.total {
  font-size: 44rpx;
  font-weight: 700;
  margin-top: 16rpx;
  font-variant-numeric: tabular-nums;
  letter-spacing: -1rpx;
  color: #1a202c;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #edf2f7;
  font-size: 28rpx;
}
.row:last-child {
  border-bottom: none;
}
</style>
