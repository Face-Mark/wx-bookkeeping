<template>
  <view class="page">
    <view v-if="isList" class="card">
      <view class="section-title">车辆管理</view>
      <EmptyState v-if="!list.length" text="暂无车辆" action-text="添加" @action="isList=false" />
      <view v-for="v in list" :key="v.id" class="item" @click="edit(v.id)">
        <view class="name">{{ v.name }} <text v-if="v.current" class="cur">当前</text></view>
        <view class="muted">{{ v.plate || "无车牌" }} · {{ v.odometer }} km</view>
        <view class="ops">
          <text @click.stop="setCurrent(v.id)">设为当前</text>
          <text @click.stop="archive(v.id)">归档</text>
        </view>
      </view>
      <u-button type="primary" text="添加车辆" @click="resetForm" />
    </view>

    <view v-else class="card">
      <u-form label-width="180rpx">
        <u-form-item label="昵称">
          <u-input v-model="form.name" border="surround" placeholder="如：我家的车" />
        </u-form-item>
        <u-form-item label="车型">
          <u-input v-model="form.model" border="surround" placeholder="选填" />
        </u-form-item>
        <u-form-item label="车牌">
          <u-input v-model="form.plate" border="surround" placeholder="选填" />
        </u-form-item>
        <u-form-item label="当前里程">
          <u-input v-model="odoText" type="number" border="surround" />
        </u-form-item>
        <u-form-item label="燃料">
          <picker :range="fuelNames" @change="onFuel">
            <view>{{ fuelLabel }}</view>
          </picker>
        </u-form-item>
        <u-form-item label="保险到期">
          <picker mode="date" :value="form.insuranceDate" @change="(e:any)=>form.insuranceDate=e.detail.value">
            <view>{{ form.insuranceDate || "选填" }}</view>
          </picker>
        </u-form-item>
        <u-form-item label="年检到期">
          <picker mode="date" :value="form.inspectDate" @change="(e:any)=>form.inspectDate=e.detail.value">
            <view>{{ form.inspectDate || "选填" }}</view>
          </picker>
        </u-form-item>
      </u-form>
      <u-button type="primary" text="保存" @click="save" />
    </view>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import type { FuelType } from "@/types";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import { useVehicleStore } from "@/stores";
import { showModal } from "@/services/dialog";

const vehicleStore = useVehicleStore();
const isList = ref(false);
const odoText = ref("0");

const fuelTypes: FuelType[] = ["gasoline", "diesel", "electric", "hybrid"];
const fuelNames = ["汽油", "柴油", "纯电", "混动"];

const form = reactive({
  id: "",
  name: "",
  model: "",
  plate: "",
  fuelType: "gasoline" as FuelType,
  insuranceDate: "",
  inspectDate: "",
});

const list = computed(() => vehicleStore.vehicles.filter((v) => !v.archived));
const fuelLabel = computed(
  () => fuelNames[fuelTypes.indexOf(form.fuelType)] || "汽油"
);

onLoad((q) => {
  if (q?.list) isList.value = true;
  if (q?.id) edit(String(q.id));
});

function resetForm() {
  isList.value = false;
  form.id = "";
  form.name = "";
  form.model = "";
  form.plate = "";
  form.fuelType = "gasoline";
  form.insuranceDate = "";
  form.inspectDate = "";
  odoText.value = "0";
}

function edit(id: string) {
  const v = vehicleStore.vehicles.find((x) => x.id === id);
  if (!v) return;
  isList.value = false;
  Object.assign(form, {
    id: v.id,
    name: v.name,
    model: v.model || "",
    plate: v.plate || "",
    fuelType: v.fuelType,
    insuranceDate: v.insuranceDate || "",
    inspectDate: v.inspectDate || "",
  });
  odoText.value = String(v.odometer);
}

function onFuel(e: { detail: { value: string } }) {
  form.fuelType = fuelTypes[Number(e.detail.value)];
}

function save() {
  if (!form.name.trim()) {
    uni.showToast({ title: "请填写昵称", icon: "none" });
    return;
  }
  const odo = Number(odoText.value) || 0;
  if (form.id) {
    const r = vehicleStore.updateOdometer(form.id, odo);
    if (!r.ok && r.reason === "rollback") {
      showModal({
        title: "里程回退",
        content: `新里程小于当前 ${r.prev}，仍要保存吗？`,
        success: (res) => {
          if (res.confirm) {
            vehicleStore.updateOdometer(form.id, odo, true);
            doSave(odo);
          }
        },
      });
      return;
    }
  }
  doSave(odo);
}

function doSave(odo: number) {
  vehicleStore.upsertVehicle({
    id: form.id || undefined,
    name: form.name.trim(),
    model: form.model,
    plate: form.plate,
    odometer: odo,
    fuelType: form.fuelType,
    insuranceDate: form.insuranceDate || undefined,
    inspectDate: form.inspectDate || undefined,
  });
  uni.showToast({ title: "已保存", icon: "success" });
  setTimeout(() => uni.navigateBack(), 400);
}

function setCurrent(id: string) {
  vehicleStore.setCurrent(id);
  uni.showToast({ title: "已切换", icon: "success" });
}

function archive(id: string) {
  showModal({
    title: "归档车辆",
    content: "归档后不再出现在首页切换列表",
    success: (res) => {
      if (res.confirm) vehicleStore.archiveVehicle(id);
    },
  });
}
</script>

<style lang="scss" scoped>
.item {
  padding: 24rpx 0;
  border-bottom: 1rpx solid #edf2f7;
}
.name {
  font-weight: 600;
}
.cur {
  color: #38a169;
  font-size: 22rpx;
}
.ops {
  display: flex;
  gap: 24rpx;
  margin-top: 12rpx;
  color: #2b6cb0;
  font-size: 24rpx;
}
</style>
