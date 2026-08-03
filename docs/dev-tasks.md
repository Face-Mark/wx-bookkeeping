# 记账双记 · 研发任务拆分

> 依据 [PRD.md](./PRD.md) / [wireframes.md](./wireframes.md)  
> 技术栈：uni-app（Vite + Vue3 + TS + SCSS + Pinia + uview-plus）  
> 目标端：H5 + 微信小程序  
> 原则：v1.0 本地优先；云同步接口预留

---

## 0. 里程碑总览

| 阶段 | 目标 | 预估 |
|---|---|---|
| M0 基建 | TabBar、路由、类型、本地存储层、预置分类 | 2～3 天 |
| M1 通用记账 | 记一笔 / 流水 / 软删 / 分类管理 | 3～4 天 |
| M2 装修账本 | 项目、预算环、阶段空间、付款节点、报表基础 | 4～5 天 |
| M3 爱车账本 | 车辆、加油互算与油耗、保养提醒、报表基础 | 4～5 天 |
| M4 我的与收尾 | 导出 CSV、提醒开关、登录占位、验收 | 2～3 天 |

---

## 1. 数据模型（TypeScript）

建议目录：`src/types/`、`src/stores/`、`src/services/`（或 `src/utils/storage.ts`）

### 1.1 枚举与共用

```ts
export type BookType = 'renovation' | 'car'
export type Direction = 'expense' | 'income'
export type ProjectStatus = 'preparing' | 'building' | 'finishing' | 'done' | 'archived'
export type MilestoneStatus = 'pending' | 'partial' | 'paid' | 'overdue'
export type FuelType = 'gasoline' | 'diesel' | 'electric' | 'hybrid'
```

### 1.2 实体

| 实体 | 关键字段 | 存储建议 |
|---|---|---|
| `UserProfile` | nickName, avatarUrl, openId?, lastSyncAt | `user_profile` |
| `Project` | id, name, address?, startDate, endDate?, status, totalBudgetCents, current | `projects` |
| `BudgetItem` | id, projectId, categoryId\|packName, budgetCents | `budget_items` |
| `Milestone` | id, projectId, title, planAmount, planDate, paidAmount, paidDate?, status, recordIds[] | `milestones` |
| `Vehicle` | id, name, model?, plate?, odometer, tankCapacity?, fuelType, insuranceDate?, inspectDate?, current | `vehicles` |
| `MaintainPlan` | id, vehicleId, title, lastOdo?, lastDate?, cycleKm?, cycleMonths?, nextDue | `maintain_plans` |
| `Category` | id, bookType, parentId?, name, icon, color, sort, enabled, system | `categories` |
| `LedgerRecord` | id, bookType, direction, amountCents, categoryId, subCategoryId?, occurredAt, note?, photos[], tags[], projectId?, vehicleId?, stageId?, roomId?, fuelMeta?, milestoneId?, deletedAt? | 按月 `records_YYYY_MM` |
| `FuelMeta` | unitPrice, liters\|kwh, isFull, odometer, station?, octane?, chargeMode? | 嵌在流水 |
| `AppSettings` | remindEnabled, currencyDigits, includeLoanInCost, includeFineInCost, syncEnabled | `app_settings` |

金额一律 **分（int）**；界面用工具函数 `centsToYuan` / `yuanToCents`。

### 1.3 Pinia Store 划分

| Store | 职责 |
|---|---|
| `useAppStore` | 设置、当前 Tab 记忆、全局 toast |
| `useUserStore` | 登录态占位、资料 |
| `useProjectStore` | 项目 CRUD、currentProjectId、预算聚合 |
| `useVehicleStore` | 车辆 CRUD、currentVehicleId、油耗计算 |
| `useLedgerStore` | 流水 CRUD、筛选、按月加载、软删 |
| `useCategoryStore` | 预置种子 + 自定义分类 |
| `useReminderStore` | 保养/保险/节点待办聚合 |

### 1.4 领域服务（纯函数优先）

| 模块 | 文件建议 | 逻辑 |
|---|---|---|
| 预算 | `services/budget.ts` | 已花/剩余/进度/阈值色 |
| 油耗 | `services/fuel.ts` | 加满区间油耗、异常检测、单价升数金额互算 |
| 导出 | `services/export.ts` | CSV + UTF-8 BOM |
| 存储 | `services/storage.ts` | get/set、按月分片、迁移版本号 |

---

## 2. 页面与路由任务

### 2.1 `pages.json` / TabBar

- [ ] 注册三 Tab：`renovation/index`、`car/index`、`mine/index`
- [ ] 配置 `tabBar` 文案与图标（`static/tabbar/*.png`）
- [ ] 注册二级页：ledger、report、project-edit、budget、milestones、vehicle-edit、fuel-edit、maintain、categories、export
- [ ] 主包只留 Tab + 记一笔；报表/导出可放 `subPackages`（可选，体积紧张时做）

### 2.2 M0 基建任务清单

| ID | 任务 | 验收 |
|---|---|---|
| T0-1 | 目录：`types` / `services` / `stores` / 预置分类 JSON | 可 import |
| T0-2 | `storage` 封装 + `schemaVersion` 迁移钩子 | 读写单测或手工验证 |
| T0-3 | 种子分类写入（装修/爱车两套） | 首次启动自动生成 |
| T0-4 | Tab 三页空壳 + uview 布局 | `dev:h5` / `dev:mp-weixin` 可切换 |
| T0-5 | 工具：金额、日期、id 生成（uuid/nanoid） | — |

### 2.3 M1 通用记账

| ID | 任务 | 页面/模块 |
|---|---|---|
| T1-1 | 记一笔表单：收支切换、大键盘、分类宫格、日期、备注、图片 | `pages/ledger/edit` |
| T1-2 | 流水列表：分组、筛选、长按菜单（编辑/复制/删除） | `pages/ledger/list` |
| T1-3 | 分类管理：增删改排序、删除迁移 | `pages/settings/categories` |
| T1-4 | `LedgerStore` 软删 + 最近 N 条查询 | stores |
| T1-5 | 空状态与校验（金额>0、上限） | — |

### 2.4 M2 装修

| ID | 任务 | 页面/模块 |
|---|---|---|
| T2-1 | 项目创建/编辑/切换/归档 | `project-edit` + store |
| T2-2 | 装修首页：预算环、三指标、快捷入口、最近流水、待办条 | `renovation/index` |
| T2-3 | 记一笔扩展：阶段 + 空间 | ledger/edit 条件渲染 |
| T2-4 | 预算页：总预算、分项、阈值色、变更时间戳 | `budget` |
| T2-5 | 付款节点 CRUD +「生成流水」关联 | `milestones` |
| T2-6 | 装修报表：分类/阶段/空间汇总 | `report?bookType=renovation` |
| T2-7 | 业务规则：无流水可删、有流水须归档；净支出计算 | services |

### 2.5 M3 爱车

| ID | 任务 | 页面/模块 |
|---|---|---|
| T3-1 | 车辆 CRUD、当前车、里程回写 | `vehicle-edit` |
| T3-2 | 爱车首页：成本概览、提醒条、快捷入口 | `car/index` |
| T3-3 | 加油/充电专项：三字段互算、加满、油耗预览 | `fuel-edit` + `fuel.ts` |
| T3-4 | 油耗区间算法 + 异常二次确认 | services |
| T3-5 | 保养计划 + 记保养回写周期 | `maintain` |
| T3-6 | 爱车报表：单公里成本、能源趋势 | `report?bookType=car` |
| T3-7 | 设置项：贷款/违章是否计入成本 | settings + report 口径 |

### 2.6 M4 我的与收尾

| ID | 任务 | 页面/模块 |
|---|---|---|
| T4-1 | 个人中心列表与数据概览 | `mine/index` |
| T4-2 | 微信登录占位（可先 mock，预留云同步） | `user` store |
| T4-3 | 提醒开关（本地；订阅消息后续） | settings |
| T4-4 | 导出 CSV（UTF-8 BOM）按账本/时间 | `export` |
| T4-5 | 隐私协议 / 关于页静态文案 | pages |
| T4-6 | PRD 验收清单回归（§12） | QA |

---

## 3. 组件拆分建议

| 组件 | 用途 |
|---|---|
| `AmountKeyboard` | 金额输入 |
| `CategoryGrid` | 一二级分类选择 |
| `BudgetRing` | 预算进度环 |
| `RecordListItem` | 流水行 |
| `EntitySwitcher` | 项目/车辆切换 |
| `EmptyState` | 空状态 |
| `RemindBanner` | 首页提醒条 |

优先用 **uview-plus**（`u-button`、`u-popup`、`u-cell`、`u-tabs`、`u-upload` 等），自定义补缺口。

---

## 4. 接口预留（v1.1 云同步）

本地先跑通；预留：

```ts
// src/api/sync.ts（空实现或 mock）
pushChanges(since: string): Promise<SyncResult>
pullChanges(since: string): Promise<ChangeSet>
```

冲突策略：LWW（`updatedAt` 较大者胜）。

---

## 5. 开发顺序建议（执行看板）

```mermaid
flowchart LR
  M0[M0基建] --> M1[M1通用记账]
  M1 --> M2[M2装修]
  M1 --> M3[M3爱车]
  M2 --> M4[M4我的收尾]
  M3 --> M4
```

装修与爱车可在 M1 完成后**并行**（两人时）；单人建议先 M2 再 M3（记一笔扩展复用更顺）。

---

## 6. 验收对照（研发）

对照 PRD §12：

1. Tab 切换 + 当前项目/车辆持久化  
2. 记一笔后首页预算环与最近流水更新  
3. 两次加满油耗误差 < 0.1  
4. 节点生成流水后状态一致  
5. CSV Excel 中文不乱码  
6. 删除确认 + `deletedAt` 软删  

每条对应自动化或手工用例写在迭代结束 checklist。

---

## 7. 与现有工程映射

| 现有 | 动作 |
|---|---|
| [`src/pages/index/index.vue`](../src/pages/index/index.vue) | 删除或改为重定向至装修 Tab |
| [`src/stores/app.ts`](../src/stores/app.ts) / [`user.ts`](../src/stores/user.ts) | 扩展字段，勿推倒重来 |
| [`src/utils/request.ts`](../src/utils/request.ts) | 云同步阶段再接；本地期不用 |
| [`src/pages.json`](../src/pages.json) | 按 §2.1 重写 pages + tabBar |

---

## 8. 非本阶段

- 高保真 UI、正式 AppID、uniCloud 真实表结构  
- OCR / 语音 / 共享账本（见 PRD v1.1+）
