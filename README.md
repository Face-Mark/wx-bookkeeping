# 记账双记

微信小程序 / H5 垂直记账应用：装修账本 + 爱车账本，本地优先，开箱即用。

基于 **uni-app（Vue3 + Vite + TypeScript + Pinia + uview-plus）**。

---

## 功能概览

| Tab | 说明 |
|---|---|
| **装修** | 项目、预算、付款节点、装修流水与报表 |
| **爱车** | 车辆档案、加油、保养计划、养车流水与报表 |
| **我的** | 分类管理、导出、提醒、清理缓存、关于 |
| **灵感**（可选） | 落下沙粒子沙盒；默认不打进正式包 |

两账本共用统一流水模型（记一笔 / 流水 / 报表），数据默认落在本地存储（`bk_*`）。

---

## 灵感沙盒开关

灵感页是可选「游戏」模块，通过构建前脚本控制是否写入 `pages.json`：

| 命令 | 是否含灵感 |
|---|---|
| `pnpm run build:mp-weixin` | **否**（正式包） |
| `pnpm run build:mp-weixin:fx` | 是 |
| `pnpm run dev:mp-weixin` | 是（本地调试） |
| `pnpm run sync-pages:nofx` / `sync-pages:fx` | 仅同步 `pages.json` |

配置来源：

- [`src/pages.base.json`](src/pages.base.json) — 记账主流程（无灵感）
- [`src/pages.fx.json`](src/pages.fx.json) — 灵感页与 Tab 片段
- [`scripts/sync-pages.cjs`](scripts/sync-pages.cjs) — 合并生成 [`src/pages.json`](src/pages.json)

关闭后产物不注册 `pages/fx`，沙盒引擎不会被打进主包页面图。

---

## 技术栈

- uni-app 3（Vue3）+ Vite + TypeScript
- Pinia 状态管理
- uview-plus UI（easycom：`u-*` / `up-*`）
- 微信小程序 AppID：`wx7ec71c6d9ebcca41`

---

## 目录结构（简要）

```
src/
  pages/              # Tab：装修 / 爱车 / 我的（+ 可选灵感）
  pages.base.json     # 无灵感的页面配置
  pages.fx.json       # 灵感片段
  packageLedger/      # 分包：记一笔、流水、报表
  packageReno/        # 分包：装修项目、预算、付款节点
  packageCar/         # 分包：车辆、加油、保养
  packageSettings/    # 分包：分类、导出、提醒、关于
  services/           # 业务与存储（含可选 sandbox）
  stores/             # Pinia
  components/         # 通用组件（AppDialog、BudgetRing 等）
  static/             # 静态资源（含 tabBar 图标）
docs/                 # PRD、线框、开发任务等产品文档
```

---

## 本地运行

```bash
# 安装依赖
pnpm install

# 微信小程序开发（含灵感）
pnpm run dev:mp-weixin

# 微信小程序开发（不含灵感，贴近正式包）
pnpm run dev:mp-weixin:release

# H5 开发
pnpm run dev:h5

# 类型检查
pnpm run type-check
```

### 微信开发者工具

1. 执行 `pnpm run dev:mp-weixin`
2. 导入目录：`dist/dev/mp-weixin`
3. 使用项目 AppID，或开发阶段可先用测试号

正式构建（**不含灵感沙盒**）：

```bash
pnpm run build:mp-weixin
# 产物：dist/build/mp-weixin
```

需要打带灵感的体验包时：

```bash
pnpm run build:mp-weixin:fx
```

---

## 灵感沙盒用法（仅启用时）

1. 打开底部 **灵感** Tab
2. 选择分类与元素（默认粉末 / 沙子）
3. **在黑色舞台上按住拖动**绘制（轻点可能不明显）
4. 工具栏：绘制 / 擦除 / 暂停 / 清空，以及笔刷细中粗

元素之间有简单物态反应（如水与火、岩浆与水、火与木/油/火药等）。

---

## 相关文档

- [产品 PRD](docs/PRD.md)
- [线框说明](docs/wireframes.md)
- [开发任务](docs/dev-tasks.md)

---

## 说明

- 首版以本地数据闭环为主；云同步等能力以 PRD 规划为准，可按阶段接入。
- 主包 Tab 默认装修 / 爱车 / 我的；业务页走分包，配合 `preloadRule` 与懒加载减小启动体积。
- 正式发布请使用 `build:mp-weixin`（`--fx=0`），勿把灵感沙盒打进审核包。
