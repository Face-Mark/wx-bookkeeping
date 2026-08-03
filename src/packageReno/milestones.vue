<template>
  <view class="page">
    <view v-if="!project" class="card">
      <EmptyState text="请先创建装修项目" />
    </view>
    <template v-else>
      <view class="card">
        <view class="row-between section-title">
          <text>付款节点</text>
          <text class="muted" @click="openAdd">+ 新增</text>
        </view>
        <EmptyState v-if="!list.length" text="暂无节点，可添加定金/中期/尾款等" />
        <view v-for="m in list" :key="m.id" class="item">
          <view class="row-between">
            <view>
              <view class="name">{{ m.title }}</view>
              <view class="muted">
                计划 {{ formatYuan(m.planAmountCents) }} · {{ m.planDate }} ·
                {{ statusMap[m.status] }}
              </view>
              <view class="muted">已付 {{ formatYuan(m.paidAmountCents) }}</view>
              <view v-if="diffOf(m) !== 0" class="warn">
                与关联流水差额 {{ formatYuan(Math.abs(diffOf(m))) }}
              </view>
            </view>
          </view>
          <view class="ops">
            <u-button
              v-if="m.status !== 'paid'"
              size="mini"
              type="primary"
              text="生成流水"
              @click="genRecord(m.id)"
            />
          </view>
        </view>
      </view>

      <u-popup :show="showForm" mode="bottom" :round="24" @close="showForm = false">
        <view class="form">
          <view class="form-title">新增付款节点</view>
          <view class="field">
            <view class="label">节点名称</view>
            <u-input v-model="formTitle" border="surround" placeholder="如：定金 / 中期款 / 尾款" />
          </view>
          <view class="field">
            <view class="label">计划金额（元）</view>
            <u-input v-model="formAmount" type="digit" border="surround" placeholder="请输入金额" />
          </view>
          <view class="field">
            <view class="label">计划日期</view>
            <picker mode="date" :value="formDate" @change="onDate">
              <view class="date-picker">{{ formDate }}</view>
            </picker>
          </view>
          <view class="form-actions">
            <u-button text="取消" @click="showForm = false" />
            <u-button type="primary" text="保存" @click="save" />
          </view>
        </view>
      </u-popup>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import EmptyState from "@/components/EmptyState.vue";
import { useLedgerStore, useProjectStore } from "@/stores";
import { formatYuan, yuanToCents } from "@/utils/money";
import { toDateInput } from "@/utils/id";
import type { Milestone } from "@/types";

const projectStore = useProjectStore();
const ledgerStore = useLedgerStore();
const tick = ref(0);
onShow(() => {
  tick.value++;
});

const project = computed(() => projectStore.currentProject);
const list = computed(() => {
  tick.value;
  void projectStore.milestones.length;
  return project.value ? projectStore.milestonesOf(project.value.id) : [];
});

const showForm = ref(false);
const formTitle = ref("");
const formAmount = ref("");
const formDate = ref(toDateInput());

const statusMap: Record<string, string> = {
  pending: "待付",
  partial: "部分付",
  paid: "已付",
  overdue: "逾期",
};

function diffOf(m: Milestone) {
  void ledgerStore.revision;
  const sum = m.recordIds.reduce((s, id) => {
    const r = ledgerStore.getById(id);
    return s + (r && !r.deletedAt ? r.amountCents : 0);
  }, 0);
  return m.paidAmountCents - sum;
}

function openAdd() {
  if (!project.value) return;
  formTitle.value = "";
  formAmount.value = "";
  formDate.value = toDateInput();
  showForm.value = true;
}

function onDate(e: { detail: { value: string } }) {
  formDate.value = e.detail.value;
}

function save() {
  const title = formTitle.value.trim();
  if (!title) {
    uni.showToast({ title: "请填写节点名称", icon: "none" });
    return;
  }
  const cents = yuanToCents(formAmount.value);
  if (cents <= 0) {
    uni.showToast({ title: "请输入有效金额", icon: "none" });
    return;
  }
  if (!project.value) return;

  projectStore.upsertMilestone({
    projectId: project.value.id,
    title,
    planAmountCents: cents,
    planDate: formDate.value || toDateInput(),
    paidAmountCents: 0,
  });
  showForm.value = false;
  tick.value++;
  uni.showToast({ title: "已添加", icon: "success" });
}

function genRecord(id: string) {
  const m = list.value.find((x) => x.id === id);
  if (!m || !project.value) return;
  const remain = m.planAmountCents - m.paidAmountCents;
  if (remain <= 0) {
    uni.showToast({ title: "已付清", icon: "none" });
    return;
  }
  try {
    const rec = ledgerStore.upsert({
      bookType: "renovation",
      direction: "expense",
      amountCents: remain,
      categoryId: "cat_service",
      subCategoryId: "cat_svc_design",
      occurredAt: new Date().toISOString(),
      note: `付款节点：${m.title}`,
      projectId: project.value.id,
      milestoneId: m.id,
    });
    projectStore.attachRecordToMilestone(m.id, rec.id, remain);
    uni.showToast({ title: "已生成流水", icon: "success" });
    tick.value++;
  } catch (e: any) {
    uni.showToast({ title: e.message || "失败", icon: "none" });
  }
}
</script>

<style lang="scss" scoped>
.item {
  padding: 24rpx 0;
  border-bottom: 1rpx solid #edf2f7;
}
.name {
  font-weight: 600;
  margin-bottom: 8rpx;
}
.ops {
  margin-top: 16rpx;
}
.warn {
  color: #d69e2e;
  font-size: 22rpx;
  margin-top: 6rpx;
}
.form {
  padding: 32rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
}
.form-title {
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 28rpx;
  text-align: center;
}
.field {
  margin-bottom: 24rpx;
}
.label {
  font-size: 26rpx;
  color: #4a5568;
  margin-bottom: 12rpx;
}
.date-picker {
  padding: 20rpx 24rpx;
  border: 1rpx solid #dcdfe6;
  border-radius: 8rpx;
  background: #fff;
}
.form-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 16rpx;
}
.form-actions :deep(.u-button) {
  flex: 1;
}
</style>
