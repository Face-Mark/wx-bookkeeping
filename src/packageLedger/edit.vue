<template>
  <view class="page">
    <view class="card">
      <view class="tabs">
        <view
          class="tab"
          :class="{ on: direction === 'expense' }"
          @click="direction = 'expense'"
        >支出</view>
        <view
          class="tab"
          :class="{ on: direction === 'income' }"
          @click="direction = 'income'"
        >收入</view>
      </view>
      <view class="amount">¥ {{ amountText }}</view>
      <view class="keyboard">
        <view
          v-for="k in keys"
          :key="k"
          class="key"
          @click="onKey(k)"
        >{{ k }}</view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">分类</view>
      <view class="cats">
        <view
          v-for="c in parents"
          :key="c.id"
          class="cat"
          :class="{ on: categoryId === c.id }"
          :style="{ borderColor: categoryId === c.id ? c.color : '#e2e8f0' }"
          @click="selectParent(c.id)"
        >
          {{ c.name }}
        </view>
      </view>
      <view v-if="children.length" class="subs">
        <u-tag
          v-for="c in children"
          :key="c.id"
          :text="c.name"
          :plain="subCategoryId !== c.id"
          :type="subCategoryId === c.id ? 'primary' : 'info'"
          style="margin: 8rpx"
          @click="subCategoryId = c.id"
        />
      </view>
    </view>

    <view class="card">
      <u-cell-group :border="false">
        <u-cell title="日期">
          <template #value>
            <picker mode="date" :value="date" @change="onDate">
              <view>{{ date }}</view>
            </picker>
          </template>
        </u-cell>
        <u-cell title="备注">
          <template #value>
            <input v-model="note" class="input" placeholder="选填" />
          </template>
        </u-cell>
        <template v-if="bookType === 'renovation'">
          <u-cell title="阶段">
            <template #value>
              <picker :range="stageNames" @change="onStage">
                <view>{{ stageName || "可选" }}</view>
              </picker>
            </template>
          </u-cell>
          <u-cell title="空间">
            <template #value>
              <picker :range="roomNames" @change="onRoom">
                <view>{{ roomName || "可选" }}</view>
              </picker>
            </template>
          </u-cell>
        </template>
      </u-cell-group>
    </view>

    <view class="save-bar">
      <u-button type="primary" text="保存" @click="save" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import type { BookType, Direction } from "@/types";
import { RENOVATION_ROOMS, RENOVATION_STAGES } from "@/types";
import {
  useCategoryStore,
  useLedgerStore,
  useProjectStore,
  useVehicleStore,
} from "@/stores";
import { yuanToCents } from "@/utils/money";
import { toDateInput } from "@/utils/id";
import { CAT } from "@/constants/categories";

const categoryStore = useCategoryStore();
const ledgerStore = useLedgerStore();
const projectStore = useProjectStore();
const vehicleStore = useVehicleStore();

const bookType = ref<BookType>("renovation");
const editId = ref("");
const direction = ref<Direction>("expense");
const amountText = ref("0");
const categoryId = ref("");
const subCategoryId = ref("");
const date = ref(toDateInput());
const note = ref("");
const stageId = ref("");
const roomId = ref("");

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

const parents = computed(() => categoryStore.parents(bookType.value));
const children = computed(() =>
  categoryId.value ? categoryStore.childrenOf(categoryId.value) : []
);

const stageNames = RENOVATION_STAGES.map((s) => s.name);
const roomNames = RENOVATION_ROOMS.map((r) => r.name);
const stageName = computed(
  () => RENOVATION_STAGES.find((s) => s.id === stageId.value)?.name || ""
);
const roomName = computed(
  () => RENOVATION_ROOMS.find((r) => r.id === roomId.value)?.name || ""
);

onLoad((query) => {
  bookType.value = (query?.bookType as BookType) || "renovation";
  if (query?.id) {
    editId.value = String(query.id);
    const r = ledgerStore.getById(editId.value);
    if (r) {
      bookType.value = r.bookType;
      direction.value = r.direction;
      amountText.value = String(r.amountCents / 100);
      categoryId.value = r.categoryId;
      subCategoryId.value = r.subCategoryId || "";
      date.value = toDateInput(r.occurredAt);
      note.value = r.note || "";
      stageId.value = r.stageId || "";
      roomId.value = r.roomId || "";
    }
  } else {
    const first = parents.value[0];
    if (first) selectParent(first.id);
    if (query?.preset === "maintain") {
      categoryId.value = CAT.maintainParent;
      subCategoryId.value = CAT.maintain;
    }
  }
});

function selectParent(id: string) {
  categoryId.value = id;
  const kids = categoryStore.childrenOf(id);
  subCategoryId.value = kids[0]?.id || "";
}

function onKey(k: string) {
  if (k === "⌫") {
    amountText.value = amountText.value.length <= 1 ? "0" : amountText.value.slice(0, -1);
    return;
  }
  if (k === "." && amountText.value.includes(".")) return;
  if (amountText.value === "0" && k !== ".") amountText.value = k;
  else amountText.value += k;
}

function onDate(e: { detail: { value: string } }) {
  date.value = e.detail.value;
}
function onStage(e: { detail: { value: string } }) {
  stageId.value = RENOVATION_STAGES[Number(e.detail.value)]?.id || "";
}
function onRoom(e: { detail: { value: string } }) {
  roomId.value = RENOVATION_ROOMS[Number(e.detail.value)]?.id || "";
}

function save() {
  const cents = yuanToCents(amountText.value);
  if (cents <= 0) {
    uni.showToast({ title: "请输入金额", icon: "none" });
    return;
  }
  if (!categoryId.value) {
    uni.showToast({ title: "请选择分类", icon: "none" });
    return;
  }
  try {
    ledgerStore.upsert({
      id: editId.value || undefined,
      bookType: bookType.value,
      direction: direction.value,
      amountCents: cents,
      categoryId: categoryId.value,
      subCategoryId: subCategoryId.value || undefined,
      occurredAt: new Date(date.value + "T12:00:00").toISOString(),
      note: note.value,
      projectId:
        bookType.value === "renovation"
          ? projectStore.currentProject?.id
          : undefined,
      vehicleId:
        bookType.value === "car" ? vehicleStore.currentVehicle?.id : undefined,
      stageId: stageId.value || undefined,
      roomId: roomId.value || undefined,
    });
    uni.showToast({ title: "已保存", icon: "success" });
    setTimeout(() => uni.navigateBack(), 400);
  } catch (e: any) {
    uni.showToast({ title: e.message || "保存失败", icon: "none" });
  }
}
</script>

<style lang="scss" scoped>
.tabs {
  display: flex;
  gap: 12rpx;
  margin-bottom: 8rpx;
  padding: 6rpx;
  background: #edf2f7;
  border-radius: 16rpx;
}
.tab {
  flex: 1;
  text-align: center;
  padding: 18rpx;
  border-radius: 12rpx;
  color: #718096;
  font-weight: 600;
  font-size: 28rpx;
}
.tab.on {
  background: #fff;
  color: #2b6cb0;
  box-shadow: 0 4rpx 12rpx rgba(26, 54, 93, 0.08);
}
.amount {
  text-align: center;
  font-size: 64rpx;
  font-weight: 700;
  margin: 28rpx 0 12rpx;
  font-variant-numeric: tabular-nums;
  letter-spacing: -2rpx;
  color: #1a202c;
}
.keyboard {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -8rpx;
}
.key {
  width: 33.33%;
  text-align: center;
  padding: 30rpx 0;
  font-size: 36rpx;
  font-weight: 500;
  box-sizing: border-box;
  border-radius: 12rpx;
}
.key:active {
  background: #edf2f7;
}
.cats {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.cat {
  padding: 14rpx 26rpx;
  border-radius: 999rpx;
  border: 2rpx solid #e2e8f0;
  font-size: 24rpx;
  color: #4a5568;
  background: #fff;
}
.cat.on {
  background: #ebf4ff;
  color: #2b6cb0;
  font-weight: 600;
}
.subs {
  margin-top: 20rpx;
}
.input {
  text-align: right;
  font-size: 28rpx;
}
.save-bar {
  margin-top: 8rpx;
  padding-bottom: calc(8rpx + env(safe-area-inset-bottom));
  background: transparent;
}
</style>
