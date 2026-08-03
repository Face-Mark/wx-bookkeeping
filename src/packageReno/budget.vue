<template>
  <view class="page">
    <view v-if="!project" class="card">
      <EmptyState text="请先创建装修项目" action-text="去创建" @action="goCreate" />
    </view>
    <template v-else>
      <view class="card">
        <view class="section-title">总预算（元）</view>
        <u-input v-model="totalYuan" type="digit" border="surround" />
        <view class="muted" style="margin-top: 12rpx">
          分项合计 {{ formatYuan(sumItems) }}
          <text v-if="diff !== 0">
            · 与总预算差额 {{ formatYuan(Math.abs(diff)) }}
            {{ diff > 0 ? "（分项偏高）" : "（分项偏低）" }}
          </text>
        </view>
        <view style="margin-top: 24rpx">
          <u-button type="primary" text="保存总预算" @click="saveTotal" />
        </view>
      </view>

      <view class="card">
        <view class="row-between section-title">
          <text>分项预算</text>
          <text class="muted" @click="addItem">+ 添加</text>
        </view>
        <view v-for="b in items" :key="b.id" class="item">
          <view class="row-between">
            <view>{{ labelOf(b) }}</view>
            <view>{{ formatYuan(b.budgetCents) }}</view>
          </view>
          <view class="bar">
            <view class="fill" :class="'level-' + levelOf(b)" :style="{ width: pctOf(b) + '%' }" />
          </view>
          <view class="muted">已花 {{ formatYuan(spentOfCat(b)) }} · {{ pctOf(b) }}%</view>
        </view>
      </view>
    </template>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { onShow } from "@dcloudio/uni-app";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import { useAppStore, useCategoryStore, useLedgerStore, useProjectStore } from "@/stores";
import { calcBudgetProgress, calcNetExpense } from "@/services/budget";
import { showModal } from "@/services/dialog";
import { centsToYuan, formatYuan, yuanToCents } from "@/utils/money";
import type { BudgetItem } from "@/types";

const projectStore = useProjectStore();
const categoryStore = useCategoryStore();
const appStore = useAppStore();
const ledgerStore = useLedgerStore();

const project = computed(() => projectStore.currentProject);
const totalYuan = ref("");
const tick = ref(0);

onShow(() => {
  tick.value++;
  if (project.value) {
    totalYuan.value = String(centsToYuan(project.value.totalBudgetCents));
  }
});

watch(project, (p) => {
  if (p) totalYuan.value = String(centsToYuan(p.totalBudgetCents));
});

const items = computed(() => {
  tick.value;
  void ledgerStore.revision;
  return project.value ? projectStore.budgetsOf(project.value.id) : [];
});

const itemStats = computed(() => {
  void ledgerStore.revision;
  const p = project.value;
  const map = new Map<
    string,
    { spent: number; percent: number; level: string }
  >();
  if (!p) return map;
  items.value.forEach((b) => {
    const recs = projectStore.projectRecords(p.id).filter((r) => {
      if (!b.categoryId) return true;
      return r.categoryId === b.categoryId || r.subCategoryId === b.categoryId;
    });
    const spent = calcNetExpense(recs);
    const prog = calcBudgetProgress(spent, b.budgetCents, appStore.settings);
    map.set(b.id, { spent, percent: prog.percent, level: prog.level });
  });
  return map;
});

const sumItems = computed(() =>
  items.value.reduce((s, b) => s + b.budgetCents, 0)
);

const diff = computed(() => {
  if (!project.value) return 0;
  return sumItems.value - project.value.totalBudgetCents;
});

function labelOf(b: BudgetItem) {
  return (
    b.packName ||
    categoryStore.findById(b.categoryId)?.name ||
    "分项"
  );
}

function spentOfCat(b: BudgetItem) {
  return itemStats.value.get(b.id)?.spent || 0;
}

function pctOf(b: BudgetItem) {
  return itemStats.value.get(b.id)?.percent || 0;
}

function levelOf(b: BudgetItem) {
  return itemStats.value.get(b.id)?.level || "ok";
}

function saveTotal() {
  if (!project.value) return;
  projectStore.upsertProject({
    ...project.value,
    totalBudgetCents: yuanToCents(totalYuan.value || 0),
  });
  uni.showToast({ title: "已保存", icon: "success" });
  tick.value++;
}

function addItem() {
  if (!project.value) return;
  const parents = categoryStore.parents("renovation");
  uni.showActionSheet({
    itemList: parents.map((p) => p.name),
    success: (res) => {
      const cat = parents[res.tapIndex];
      showModal({
        title: `设置「${cat.name}」预算（元）`,
        editable: true,
        placeholderText: "金额",
        success: (r) => {
          if (!r.confirm) return;
          const yuan = Number(r.content || 0);
          projectStore.saveBudgetItem({
            projectId: project.value!.id,
            categoryId: cat.id,
            budgetCents: yuanToCents(yuan),
          });
          tick.value++;
        },
      });
    },
  });
}

function goCreate() {
  uni.navigateTo({ url: "/packageReno/project-edit" });
}
</script>

<style lang="scss" scoped>
.item {
  padding: 20rpx 0;
  border-bottom: 1rpx solid #edf2f7;
}
.bar {
  height: 12rpx;
  background: #edf2f7;
  border-radius: 999rpx;
  margin: 12rpx 0;
  overflow: hidden;
}
.fill {
  height: 100%;
  background: #2b6cb0;
}
.fill.level-warn {
  background: #d69e2e;
}
.fill.level-danger {
  background: #e53e3e;
}
</style>
