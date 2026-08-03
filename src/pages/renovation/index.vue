<template>
  <view class="page">
    <template v-if="!project">
      <view class="card">
        <EmptyState text="还没有装修项目，创建后即可记账、看预算进度" action-text="创建装修项目" @action="goProject()" />
      </view>
    </template>
    <template v-else>
      <view class="card entity-card" @click="showSwitcher = true">
        <view class="row-between">
          <view class="entity-main">
            <view class="entity-name">{{ project.name }} ▾</view>
            <view class="muted">
              {{ statusLabel }} · {{ project.startDate }}
              <text v-if="project.endDate"> — {{ project.endDate }}</text>
            </view>
          </view>
          <u-tag :text="statusLabel" size="mini" type="primary" plain />
        </view>
      </view>

      <view class="card summary-card">
        <BudgetRing
          :spent-text="formatYuan(progress.spentCents)"
          :budget-text="formatYuan(progress.budgetCents)"
          :remain-text="formatYuan(Math.abs(progress.remainCents))"
          :over-text="formatYuan(Math.abs(progress.remainCents))"
          :percent="progress.percent"
          :over="progress.over"
          :level="progress.level"
        />
        <view class="stats-row">
          <view class="stat-cell">
            <view class="muted">本月</view>
            <view class="stat-val">{{ formatYuan(monthSpent) }}</view>
          </view>
          <view class="stat-cell">
            <view class="muted">累计</view>
            <view class="stat-val">{{ formatYuan(progress.spentCents) }}</view>
          </view>
          <view class="stat-cell">
            <view class="muted">近7日</view>
            <view class="stat-val">{{ formatYuan(weekSpent) }}</view>
          </view>
        </view>
      </view>

      <view v-if="todoText" class="warn-banner" @click="go('/packageReno/milestones')">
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
          <text class="link-more" @click="go('/packageLedger/list?bookType=renovation')">查看全部 ›</text>
        </view>
        <EmptyState v-if="!records.length" text="暂无流水，点「记一笔」开始" />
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
      :actions="projectActions"
      title="切换项目"
      cancel-text="取消"
      @close="showSwitcher = false"
      @select="onSelectProject"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import BudgetRing from "@/components/BudgetRing.vue";
import EmptyState from "@/components/EmptyState.vue";
import RecordListItem from "@/components/RecordListItem.vue";
import { useAppStore, useCategoryStore, useLedgerStore, useProjectStore, useReminderStore } from "@/stores";
import { calcBudgetProgress, calcNetExpense } from "@/services/budget";
import { formatYuan, formatSignedYuan } from "@/utils/money";
import { daysAgo, toDateTimeLabel } from "@/utils/id";
import { PROJECT_STATUS_LABEL } from "@/types";

const projectStore = useProjectStore();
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

const project = computed(() => {
  tick.value;
  return projectStore.currentProject;
});

const statusLabel = computed(() =>
  project.value ? PROJECT_STATUS_LABEL[project.value.status] : ""
);

const progress = computed(() => {
  void ledgerStore.revision;
  const p = project.value;
  if (!p) {
    return calcBudgetProgress(0, 0, appStore.settings);
  }
  return calcBudgetProgress(projectStore.spentOf(p.id), p.totalBudgetCents, appStore.settings);
});

const monthSpent = computed(() => {
  void ledgerStore.revision;
  const p = project.value;
  if (!p) return 0;
  const now = new Date();
  return calcNetExpense(
    projectStore.projectRecords(p.id).filter((r) => {
      const d = new Date(r.occurredAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
  );
});

const weekSpent = computed(() => {
  void ledgerStore.revision;
  const p = project.value;
  if (!p) return 0;
  const from = daysAgo(7).toISOString();
  return calcNetExpense(
    projectStore.projectRecords(p.id).filter((r) => r.occurredAt >= from)
  );
});

const records = computed(() => {
  void ledgerStore.revision;
  const p = project.value;
  if (!p) return [];
  return ledgerStore.recent({ bookType: "renovation", projectId: p.id }, 5);
});

const todoText = computed(() => reminderStore.renovationTodos[0]?.text || "");

const projectActions = computed(() =>
  projectStore.projects
    .filter((p) => p.status !== "archived")
    .map((p) => ({ name: p.name, id: p.id }))
);

const quicks = [
  { text: "记一笔", icon: "＋", path: "/packageLedger/edit?bookType=renovation" },
  { text: "流水", icon: "≡", path: "/packageLedger/list?bookType=renovation" },
  { text: "预算", icon: "◎", path: "/packageReno/budget" },
  { text: "节点", icon: "◇", path: "/packageReno/milestones" },
  { text: "报表", icon: "▣", path: "/packageLedger/report?bookType=renovation" },
];

function categoryName(r: { categoryId: string; subCategoryId?: string }) {
  return (
    categoryStore.findById(r.subCategoryId)?.name ||
    categoryStore.findById(r.categoryId)?.name ||
    "未分类"
  );
}

function go(path: string) {
  if (path.includes("ledger/edit") || path.includes("ledger/list") || path.includes("report") || path.includes("renovation/")) {
    uni.navigateTo({ url: path });
  } else {
    uni.navigateTo({ url: path });
  }
}

function goProject(id?: string) {
  uni.navigateTo({
    url: id ? `/packageReno/project-edit?id=${id}` : "/packageReno/project-edit",
  });
}

function onSelectProject(item: { name: string }) {
  const p = projectStore.projects.find((x) => x.name === item.name);
  if (p) projectStore.setCurrent(p.id);
  showSwitcher.value = false;
}

function editRecord(id: string) {
  uni.navigateTo({ url: `/packageLedger/edit?bookType=renovation&id=${id}` });
}
</script>

<style lang="scss" scoped>
.entity-main {
  flex: 1;
  min-width: 0;
  padding-right: 16rpx;
}
.summary-card {
  padding-top: 20rpx;
}
</style>
