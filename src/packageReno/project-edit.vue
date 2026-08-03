<template>
  <view class="page">
    <view v-if="isList" class="card">
      <view class="section-title">项目管理</view>
      <EmptyState
        v-if="!projects.length"
        text="暂无项目"
        action-text="新建"
        @action="isList = false"
      />
      <view
        v-for="p in projects"
        :key="p.id"
        class="item"
        @click="edit(p.id)"
      >
        <view>
          <view class="name">{{ p.name }} <text v-if="p.current" class="cur">当前</text></view>
          <view class="muted">{{ statusLabel(p.status) }} · 预算 {{ formatYuan(p.totalBudgetCents) }}</view>
        </view>
        <view class="ops">
          <text @click.stop="setCurrent(p.id)">设为当前</text>
          <text @click.stop="archive(p.id)">归档</text>
        </view>
      </view>
      <u-button type="primary" text="新建项目" @click="resetForm" />
    </view>

    <view v-else class="card">
      <u-form label-width="160rpx">
        <u-form-item label="项目名">
          <u-input v-model="form.name" placeholder="如：幸福里装修" border="surround" />
        </u-form-item>
        <u-form-item label="地址">
          <u-input v-model="form.address" placeholder="选填" border="surround" />
        </u-form-item>
        <u-form-item label="开工日">
          <picker mode="date" :value="form.startDate" @change="(e:any)=>form.startDate=e.detail.value">
            <view>{{ form.startDate }}</view>
          </picker>
        </u-form-item>
        <u-form-item label="预计完工">
          <picker mode="date" :value="form.endDate" @change="(e:any)=>form.endDate=e.detail.value">
            <view>{{ form.endDate || "选填" }}</view>
          </picker>
        </u-form-item>
        <u-form-item label="状态">
          <picker :range="statusNames" @change="onStatus">
            <view>{{ statusLabel(form.status) }}</view>
          </picker>
        </u-form-item>
        <u-form-item label="总预算(元)">
          <u-input v-model="budgetYuan" type="digit" border="surround" />
        </u-form-item>
      </u-form>
      <u-button type="primary" text="保存" @click="save" />
      <view v-if="form.id" style="margin-top: 24rpx">
        <u-button type="error" plain text="删除（无流水时）" @click="remove" />
      </view>
    </view>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import type { ProjectStatus } from "@/types";
import { PROJECT_STATUS_LABEL } from "@/types";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import { useProjectStore } from "@/stores";
import { showModal } from "@/services/dialog";
import { formatYuan, yuanToCents, centsToYuan } from "@/utils/money";
import { toDateInput } from "@/utils/id";

const projectStore = useProjectStore();
const isList = ref(false);
const budgetYuan = ref("");

const statusKeys = Object.keys(PROJECT_STATUS_LABEL).filter(
  (k) => k !== "archived"
) as ProjectStatus[];
const statusNames = statusKeys.map((k) => PROJECT_STATUS_LABEL[k]);

const form = reactive({
  id: "",
  name: "",
  address: "",
  startDate: toDateInput(),
  endDate: "",
  status: "preparing" as ProjectStatus,
  totalBudgetCents: 0,
});

const projects = computed(() =>
  projectStore.projects.filter((p) => p.status !== "archived")
);

onLoad((q) => {
  if (q?.list) isList.value = true;
  if (q?.id) edit(String(q.id));
});

function statusLabel(s: ProjectStatus) {
  return PROJECT_STATUS_LABEL[s];
}

function resetForm() {
  isList.value = false;
  form.id = "";
  form.name = "";
  form.address = "";
  form.startDate = toDateInput();
  form.endDate = "";
  form.status = "preparing";
  budgetYuan.value = "";
}

function edit(id: string) {
  const p = projectStore.projects.find((x) => x.id === id);
  if (!p) return;
  isList.value = false;
  Object.assign(form, {
    id: p.id,
    name: p.name,
    address: p.address || "",
    startDate: p.startDate,
    endDate: p.endDate || "",
    status: p.status,
  });
  budgetYuan.value = String(centsToYuan(p.totalBudgetCents));
}

function onStatus(e: { detail: { value: string } }) {
  form.status = statusKeys[Number(e.detail.value)];
}

function save() {
  if (!form.name.trim()) {
    uni.showToast({ title: "请填写项目名", icon: "none" });
    return;
  }
  projectStore.upsertProject({
    id: form.id || undefined,
    name: form.name.trim(),
    address: form.address,
    startDate: form.startDate,
    endDate: form.endDate || undefined,
    status: form.status,
    totalBudgetCents: yuanToCents(budgetYuan.value || 0),
  });
  uni.showToast({ title: "已保存", icon: "success" });
  setTimeout(() => uni.navigateBack(), 400);
}

function setCurrent(id: string) {
  projectStore.setCurrent(id);
  uni.showToast({ title: "已切换", icon: "success" });
}

function archive(id: string) {
  showModal({
    title: "归档项目",
    content: "归档后只读，可在需要时新建项目继续记账",
    success: (res) => {
      if (res.confirm) {
        projectStore.archiveProject(id);
        uni.showToast({ title: "已归档", icon: "none" });
      }
    },
  });
}

function remove() {
  if (!form.id) return;
  const r = projectStore.deleteProject(form.id);
  if (!r.ok) {
    uni.showToast({ title: r.reason || "无法删除", icon: "none" });
    return;
  }
  uni.showToast({ title: "已删除", icon: "success" });
  setTimeout(() => uni.navigateBack(), 400);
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
.cur {
  color: #2b6cb0;
  font-size: 22rpx;
  margin-left: 8rpx;
}
.ops {
  display: flex;
  gap: 24rpx;
  margin-top: 12rpx;
  color: #2b6cb0;
  font-size: 24rpx;
}
</style>
