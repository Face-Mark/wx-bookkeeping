<template>
  <view class="page">
    <template v-if="!vehicle">
      <view class="card">
        <EmptyState text="还没有车辆，添加后可记加油、算油耗" action-text="添加车辆" @action="goVehicle()" />
      </view>
    </template>
    <template v-else>
      <view class="card entity-card" @click="showSwitcher = true">
        <view class="row-between">
          <view class="entity-main">
            <view class="entity-name">{{ vehicle.name }} ▾</view>
            <view class="muted">
              {{ vehicle.plate || "未填车牌" }} · 里程 {{ vehicle.odometer }} km
            </view>
          </view>
          <view class="chip">切换</view>
        </view>
        <view class="stats-row">
          <view class="stat-cell">
            <view class="muted">本月花费</view>
            <view class="stat-val">{{ formatYuan(month) }}</view>
          </view>
          <view class="stat-cell">
            <view class="muted">{{ electric ? "电耗" : "油耗" }}</view>
            <view class="stat-val">{{ fuelText }}</view>
          </view>
        </view>
      </view>

      <view class="card">
        <view class="section-title">成本概览（本月）</view>
        <view class="grid6">
          <view v-for="b in breakdownList" :key="b.label" class="cell">
            <view class="muted">{{ b.label }}</view>
            <view class="cell-val">{{ formatYuan(b.value) }}</view>
          </view>
        </view>
      </view>

      <view v-if="todoText" class="warn-banner" @click="go('/packageCar/maintain')">
        {{ todoText }} ›
      </view>

      <view class="card">
        <view class="quick-grid">
          <view v-for="q in quicks" :key="q.path" class="quick-item" @click="go(q.path)">
            <view class="q-icon">{{ q.icon }}</view>
            <view>{{ q.text }}</view>
          </view>
        </view>
      </view>

      <view class="card">
        <view class="row-between section-title">
          <text>最近流水</text>
          <text class="link-more" @click="go('/packageLedger/list?bookType=car')">查看全部 ›</text>
        </view>
        <EmptyState v-if="!records.length" text="暂无流水" />
        <RecordListItem
          v-for="r in records"
          :key="r.id"
          :title="categoryName(r)"
          :time="toDateTimeLabel(r.occurredAt)"
          :note="r.note"
          :amount-text="formatSignedYuan(r.amountCents, r.direction)"
          :direction="r.direction"
          @click="editRecord(r.id)"
        />
      </view>
    </template>

    <u-action-sheet
      :show="showSwitcher"
      :actions="vehicleActions"
      title="切换车辆"
      cancel-text="取消"
      @close="showSwitcher = false"
      @select="onSelectVehicle"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import EmptyState from "@/components/EmptyState.vue";
import RecordListItem from "@/components/RecordListItem.vue";
import {
  useAppStore,
  useCategoryStore,
  useLedgerStore,
  useReminderStore,
  useVehicleStore,
} from "@/stores";
import { formatYuan, formatSignedYuan } from "@/utils/money";
import { toDateTimeLabel } from "@/utils/id";

const vehicleStore = useVehicleStore();
const ledgerStore = useLedgerStore();
const categoryStore = useCategoryStore();
const reminderStore = useReminderStore();
const appStore = useAppStore();

const showSwitcher = ref(false);
const tick = ref(0);
onShow(() => {
  tick.value++;
  uni.setBackgroundColor?.({
    backgroundColor: "#eef2f6",
    backgroundColorTop: "#eef2f6",
    backgroundColorBottom: "#eef2f6",
  });
});

const vehicle = computed(() => {
  tick.value;
  return vehicleStore.currentVehicle;
});

const electric = computed(() => vehicle.value?.fuelType === "electric");

const month = computed(() => {
  void ledgerStore.revision;
  return vehicle.value ? vehicleStore.monthSpent(vehicle.value.id) : 0;
});

const fuelAvg = computed(() => {
  void ledgerStore.revision;
  return vehicle.value ? vehicleStore.avgFuel(vehicle.value.id) : null;
});

const fuelText = computed(() =>
  fuelAvg.value == null
    ? "—"
    : `${fuelAvg.value} ${electric.value ? "kWh" : "L"}/100km`
);

const breakdown = computed(() => {
  void ledgerStore.revision;
  void appStore.settings.includeFineInCost;
  void appStore.settings.includeLoanInCost;
  return vehicle.value
    ? vehicleStore.costBreakdown(vehicle.value.id)
    : { energy: 0, maintain: 0, insurance: 0, park: 0, fine: 0, other: 0 };
});

const breakdownList = computed(() => [
  { label: "燃油/电", value: breakdown.value.energy },
  { label: "保养", value: breakdown.value.maintain },
  { label: "保险", value: breakdown.value.insurance },
  { label: "停车", value: breakdown.value.park },
  { label: "违章", value: breakdown.value.fine },
  { label: "其他", value: breakdown.value.other },
]);

const records = computed(() => {
  void ledgerStore.revision;
  const v = vehicle.value;
  if (!v) return [];
  return ledgerStore.recent({ bookType: "car", vehicleId: v.id }, 5);
});

const todoText = computed(() => reminderStore.carTodos[0]?.text || "");

const vehicleActions = computed(() =>
  vehicleStore.vehicles.filter((v) => !v.archived).map((v) => ({ name: v.name }))
);

const quicks = [
  { text: "记加油", icon: "⛽", path: "/packageCar/fuel-edit?mode=fuel" },
  { text: "记充电", icon: "⚡", path: "/packageCar/fuel-edit?mode=charge" },
  { text: "记保养", icon: "🔧", path: "/packageLedger/edit?bookType=car&preset=maintain" },
  { text: "流水", icon: "≡", path: "/packageLedger/list?bookType=car" },
  { text: "报表", icon: "▣", path: "/packageLedger/report?bookType=car" },
];

function categoryName(r: { categoryId: string; subCategoryId?: string }) {
  return (
    categoryStore.findById(r.subCategoryId)?.name ||
    categoryStore.findById(r.categoryId)?.name ||
    "未分类"
  );
}

function go(path: string) {
  uni.navigateTo({ url: path });
}

function goVehicle() {
  uni.navigateTo({ url: "/packageCar/vehicle-edit" });
}

function onSelectVehicle(item: { name: string }) {
  const v = vehicleStore.vehicles.find((x) => x.name === item.name);
  if (v) vehicleStore.setCurrent(v.id);
  showSwitcher.value = false;
}

function editRecord(id: string) {
  uni.navigateTo({ url: `/packageLedger/edit?bookType=car&id=${id}` });
}
</script>

<style lang="scss" scoped>
.entity-main {
  flex: 1;
  min-width: 0;
}

.chip {
  font-size: 22rpx;
  color: #2b6cb0;
  background: #ebf4ff;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  flex-shrink: 0;
}

.grid6 {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -8rpx;
}

.cell {
  width: 33.33%;
  padding: 16rpx 8rpx;
  text-align: center;
  box-sizing: border-box;
}

.cell-val {
  font-size: 26rpx;
  font-weight: 700;
  margin-top: 8rpx;
  font-variant-numeric: tabular-nums;
}
</style>
