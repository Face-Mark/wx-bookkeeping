<template>
  <view class="page">
    <view v-if="!vehicle" class="card">
      <EmptyState text="请先添加车辆" action-text="去添加" @action="goVehicle" />
    </view>
    <template v-else>
      <view class="card">
        <view class="muted">车辆：{{ vehicle.name }}</view>
        <view class="section-title" style="margin-top: 16rpx">
          {{ isCharge ? "充电" : "加油" }}三字段互算
        </view>
        <u-form label-width="200rpx">
          <u-form-item :label="isCharge ? '单价(元/度)' : '单价(元/L)'">
            <u-input v-model="unitPrice" type="digit" border="surround" @change="() => recalc('unitPrice')" />
          </u-form-item>
          <u-form-item :label="isCharge ? '电量(kWh)' : '升数(L)'">
            <u-input v-model="qty" type="digit" border="surround" @change="() => recalc('qty')" />
          </u-form-item>
          <u-form-item label="金额(元)">
            <u-input v-model="amount" type="digit" border="surround" @change="() => recalc('amount')" />
          </u-form-item>
          <u-form-item label="里程表(km)">
            <u-input v-model="odometer" type="number" border="surround" />
          </u-form-item>
          <u-form-item v-if="!isCharge" label="油号">
            <u-input v-model="octane" border="surround" />
          </u-form-item>
          <u-form-item v-if="isCharge" label="模式">
            <picker :range="['慢充','快充']" @change="onMode">
              <view>{{ chargeMode === 'fast' ? '快充' : '慢充' }}</view>
            </picker>
          </u-form-item>
          <u-form-item label="站点">
            <u-input v-model="station" border="surround" placeholder="选填" />
          </u-form-item>
          <u-form-item :label="isCharge ? '充满' : '加满'">
            <u-switch v-model="isFull" />
          </u-form-item>
          <u-form-item label="日期">
            <picker mode="date" :value="date" @change="(e:any)=>date=e.detail.value">
              <view>{{ date }}</view>
            </picker>
          </u-form-item>
          <u-form-item label="备注">
            <u-input v-model="note" border="surround" />
          </u-form-item>
        </u-form>
        <view v-if="previewText" class="muted" style="margin: 16rpx 0">{{ previewText }}</view>
        <u-button type="primary" :text="isCharge ? '保存充电' : '保存加油'" @click="save" />
      </view>
    </template>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import { useLedgerStore, useVehicleStore } from "@/stores";
import { calcFuelTriple, isAbnormalConsumption, isOdometerRollback } from "@/services/fuel";
import { showModal } from "@/services/dialog";
import { yuanToCents } from "@/utils/money";
import { toDateInput } from "@/utils/id";
import { CAT } from "@/constants/categories";
import type { ChargeMode } from "@/types";

const vehicleStore = useVehicleStore();
const ledgerStore = useLedgerStore();

const isCharge = ref(false);
const unitPrice = ref("");
const qty = ref("");
const amount = ref("");
const odometer = ref("");
const octane = ref("95#");
const station = ref("");
const isFull = ref(true);
const date = ref(toDateInput());
const note = ref("");
const chargeMode = ref<ChargeMode>("slow");

const vehicle = computed(() => vehicleStore.currentVehicle);

onLoad((q) => {
  isCharge.value = q?.mode === "charge";
  uni.setNavigationBarTitle({
    title: isCharge.value ? "记充电" : "记加油",
  });
  if (vehicle.value) {
    odometer.value = String(vehicle.value.odometer || "");
    octane.value = vehicle.value.defaultOctane || "95#";
  }
});

const previewText = computed(() => {
  if (!isFull.value || !vehicle.value) return "";
  const odo = Number(odometer.value) || 0;
  const q = Number(qty.value) || 0;
  const prevFull = ledgerStore
    .query({ bookType: "car", vehicleId: vehicle.value.id })
    .filter((r) => r.fuelMeta?.isFull && r.fuelMeta.odometer > 0)
    .sort((a, b) => b.fuelMeta!.odometer - a.fuelMeta!.odometer)[0];
  if (!prevFull || odo <= prevFull.fuelMeta!.odometer || q <= 0) return "";
  const dist = odo - prevFull.fuelMeta!.odometer;
  const cons = Number(((q / dist) * 100).toFixed(2));
  return `距上次加满/充满 ${dist}km，估${isCharge.value ? "电" : "油"}耗约 ${cons} /100km`;
});

function recalc(changed: "unitPrice" | "qty" | "amount") {
  const r = calcFuelTriple(
    {
      unitPrice: Number(unitPrice.value) || 0,
      liters: Number(qty.value) || 0,
      kwh: Number(qty.value) || 0,
    },
    changed,
    Number(amount.value) || 0,
    isCharge.value
  );
  unitPrice.value = String(r.unitPrice || "");
  qty.value = String(r.qty || "");
  amount.value = String(r.amountYuan || "");
}

function onMode(e: { detail: { value: string } }) {
  chargeMode.value = Number(e.detail.value) === 1 ? "fast" : "slow";
}

function goVehicle() {
  uni.navigateTo({ url: "/packageCar/vehicle-edit" });
}

async function save() {
  if (!vehicle.value) return;
  const cents = yuanToCents(amount.value || 0);
  const odo = Number(odometer.value) || 0;
  const q = Number(qty.value) || 0;
  if (cents <= 0) {
    uni.showToast({ title: "请填写金额", icon: "none" });
    return;
  }
  if (isOdometerRollback(vehicle.value.odometer, odo)) {
    const { confirm: ok } = await showModal({
      title: "里程回退确认",
      content: "录入里程小于当前里程，是否继续？",
    });
    if (!ok) return;
  }

  if (isFull.value && odo > 0 && q > 0) {
    const prev = ledgerStore
      .query({ bookType: "car", vehicleId: vehicle.value.id })
      .filter((r) => r.fuelMeta?.isFull)
      .sort((a, b) => b.fuelMeta!.odometer - a.fuelMeta!.odometer)[0];
    if (prev && odo > prev.fuelMeta!.odometer) {
      const cons = (q / (odo - prev.fuelMeta!.odometer)) * 100;
      if (isAbnormalConsumption(cons, isCharge.value)) {
        const { confirm: ok } = await showModal({
          title: "油耗异常",
          content: `估算 ${cons.toFixed(1)}/100km，确认无误？`,
        });
        if (!ok) return;
      }
    }
  }

  try {
    ledgerStore.upsert({
      bookType: "car",
      direction: "expense",
      amountCents: cents,
      categoryId: CAT.energyParent,
      subCategoryId: isCharge.value ? CAT.charge : CAT.fuel,
      occurredAt: new Date(date.value + "T12:00:00").toISOString(),
      note: note.value,
      vehicleId: vehicle.value.id,
      fuelMeta: {
        unitPrice: Number(unitPrice.value) || 0,
        liters: isCharge.value ? undefined : q,
        kwh: isCharge.value ? q : undefined,
        isFull: isFull.value,
        odometer: odo,
        station: station.value,
        octane: isCharge.value ? undefined : octane.value,
        chargeMode: isCharge.value ? chargeMode.value : undefined,
      },
    });
    vehicleStore.updateOdometer(vehicle.value.id, Math.max(odo, vehicle.value.odometer), true);
    uni.showToast({ title: "已保存", icon: "success" });
    setTimeout(() => uni.navigateBack(), 400);
  } catch (e: any) {
    uni.showToast({ title: e.message || "失败", icon: "none" });
  }
}
</script>
