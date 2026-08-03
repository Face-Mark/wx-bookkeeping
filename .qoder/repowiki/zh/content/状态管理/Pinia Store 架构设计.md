# Pinia Store 架构设计

<cite>
**本文档引用的文件**
- [src/main.js](file://src/main.js)
- [src/App.vue](file://src/App.vue)
- [src/stores/index.ts](file://src/stores/index.ts)
- [src/stores/user.ts](file://src/stores/user.ts)
- [src/stores/device.js](file://src/stores/device.js)
- [src/stores/advert.ts](file://src/stores/advert.ts)
- [src/stores/page.ts](file://src/stores/page.ts)
- [src/types/index.ts](file://src/types/index.ts)
- [src/types/user.ts](file://src/types/user.ts)
- [src/types/device.ts](file://src/types/device.ts)
- [src/types/advert.ts](file://src/types/advert.ts)
- [src/types/global.d.ts](file://src/types/global.d.ts)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考量](#性能考量)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件系统性梳理了该 UniApp 项目中基于 Pinia 的状态管理架构，围绕 Store 的设计理念、模块化组织、命名规范、创建与导出机制、依赖注入与生命周期、Store 间的数据流与状态共享策略、初始化流程与错误处理等方面进行深入解析，并给出架构设计原则、模块划分指导与性能优化建议，帮助开发者建立清晰的设计思路与实现参考。

## 项目结构
该应用采用“按领域分层 + 模块化 Store”的组织方式：
- 应用入口通过插件方式安装 Pinia，并在根组件中集中初始化各 Store。
- Store 按业务域划分为用户(user)、设备(device)、广告(advert)、页面(page)四个模块，每个模块独立定义与导出。
- 类型定义集中在 types 目录，统一暴露给 Store 与组件使用，确保类型安全与可维护性。

```mermaid
graph TB
A["应用入口<br/>src/main.js"] --> B["根组件<br/>src/App.vue"]
B --> C["用户Store<br/>src/stores/user.ts"]
B --> D["设备Store<br/>src/stores/device.js"]
B --> E["广告Store<br/>src/stores/advert.ts"]
B --> F["页面Store<br/>src/stores/page.ts"]
G["类型定义<br/>src/types/*.ts"] --> C
G --> D
G --> E
G --> F
```

图表来源
- [src/main.js:10-16](file://src/main.js#L10-L16)
- [src/App.vue:1-12](file://src/App.vue#L1-L12)
- [src/stores/index.ts:1-5](file://src/stores/index.ts#L1-L5)

章节来源
- [src/main.js:1-17](file://src/main.js#L1-L17)
- [src/App.vue:1-101](file://src/App.vue#L1-L101)
- [src/stores/index.ts:1-5](file://src/stores/index.ts#L1-L5)
- [src/types/index.ts:1-6](file://src/types/index.ts#L1-L6)

## 核心组件
- 用户 Store(user)：负责登录态、权限、模式切换、Token 刷新与用户信息拉取，同时在登录/登出时联动设备与广告模块。
- 设备 Store(device)：负责设备绑定流程、设备列表、设备连接步骤与说明、平台适配等。
- 广告 Store(advert)：负责广告下发进度、爆款任务轮询、已购/热门广告列表、事件埋点与日志记录。
- 页面 Store(page)：负责设备与页面信息采集、安全区域、导航与标签栏尺寸、日志与埋点队列管理。

章节来源
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)
- [src/stores/device.js:21-548](file://src/stores/device.js#L21-L548)
- [src/stores/advert.ts:18-443](file://src/stores/advert.ts#L18-L443)
- [src/stores/page.ts:10-164](file://src/stores/page.ts#L10-L164)

## 架构总览
Pinia 在应用启动阶段完成依赖注入，随后在根组件生命周期内统一初始化各 Store。Store 之间通过函数式调用相互协作，形成清晰的数据流与职责边界。

```mermaid
sequenceDiagram
participant App as "应用入口<br/>src/main.js"
participant Root as "根组件<br/>src/App.vue"
participant Page as "页面Store"
participant Device as "设备Store"
participant Advert as "广告Store"
participant User as "用户Store"
App->>Root : 创建应用实例并注入 Pinia
Root->>Page : init()
Root->>Device : init()
Root->>Advert : init()
Root->>User : init()
Root->>User : refreshToken()
Root->>User : getUserInfo(forceReload=true)
User->>Advert : reloadAdvertList()
User->>Device : getUserDeviceList()
Root->>Advert : getHotAdvertListFn()
```

图表来源
- [src/main.js:10-16](file://src/main.js#L10-L16)
- [src/App.vue:55-70](file://src/App.vue#L55-L70)
- [src/stores/user.ts:41-54](file://src/stores/user.ts#L41-L54)
- [src/stores/advert.ts:387-392](file://src/stores/advert.ts#L387-L392)
- [src/stores/device.js:509-516](file://src/stores/device.js#L509-L516)

## 详细组件分析

### 用户 Store（user）
- 设计理念
  - 采用组合式函数风格定义 Store，便于与 Vue 响应式系统深度集成。
  - 将登录态、权限、模式等状态收敛在一个 Store 中，降低跨模块耦合。
- 关键能力
  - 初始化与登录：init、goLogin、getUserInfo、checkIsLogin。
  - 登出与清理：goLogout，同时联动清理广告与设备模块数据。
  - 权限与模式：hasPermission、switchMode。
  - Token 管理：refreshToken（基于本地时间判断过期）。
- 依赖注入与调用
  - 在用户登录/登出时，通过函数式调用 useAdvertStore 与 useDeviceStore，实现跨模块数据同步。
- 生命周期
  - 在应用启动时由根组件统一初始化与刷新。

```mermaid
flowchart TD
Start(["登录流程入口"]) --> GoLogin["调用 goLogin(code)"]
GoLogin --> SetToken["写入 Token 与过期时间"]
SetToken --> Refresh["调用 refreshToken()"]
Refresh --> Check{"是否过期？"}
Check --> |是| Logout["执行 goLogout() 并清理数据"]
Check --> |否| GetInfo["调用 getUserInfo(forceReload)"]
GetInfo --> ReloadAdvert["useAdvertStore().reloadAdvertList()"]
GetInfo --> LoadDevice["useDeviceStore().getUserDeviceList()"]
Logout --> End(["结束"])
ReloadAdvert --> End
LoadDevice --> End
```

图表来源
- [src/stores/user.ts:33-79](file://src/stores/user.ts#L33-L79)
- [src/stores/user.ts:41-65](file://src/stores/user.ts#L41-L65)
- [src/stores/user.ts:47-52](file://src/stores/user.ts#L47-L52)

章节来源
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)

### 设备 Store（device）
- 设计理念
  - 将设备绑定流程、连接步骤、设备类型说明等 UI 相关数据与逻辑集中管理，便于多页面复用。
- 关键能力
  - 设备绑定说明：bindInfo（按设备类型聚合）、getDeviceDescribe、getDeviceConnect。
  - 设备列表：checkUserDevice、getUserDeviceList、clearDeviceList。
  - 平台适配：根据平台动态渲染不同步骤图与提示。
- 依赖注入与调用
  - 在用户登录后，由用户 Store 调用 getUserDeviceList 进行数据拉取。
- 生命周期
  - init 时根据设备信息设置平台类型。

```mermaid
flowchart TD
Init(["init()"]) --> DetectPlatform["检测平台并设置 platform"]
DetectPlatform --> Ready["准备就绪"]
LoginFlow["登录后 getUserInfo(forceReload)"] --> CheckDevice["checkUserDevice()"]
CheckDevice --> HasDevice{"是否有设备？"}
HasDevice --> |否| End1["结束"]
HasDevice --> |是| FetchList["getUserDeviceList()"]
FetchList --> Save["保存 userDeviceList"]
Save --> End1
```

图表来源
- [src/stores/device.js:525-528](file://src/stores/device.js#L525-L528)
- [src/stores/device.js:499-516](file://src/stores/device.js#L499-L516)
- [src/stores/user.ts:41-54](file://src/stores/user.ts#L41-L54)

章节来源
- [src/stores/device.js:21-548](file://src/stores/device.js#L21-L548)

### 广告 Store（advert）
- 设计理念
  - 将广告下发进度、爆款任务轮询、已购列表加载等复杂异步流程封装在单一 Store 内，配合定时器与存储持久化，提升用户体验与稳定性。
- 关键能力
  - 下发进度：setNowAdvert、getAdvertProgressFn、watch 控制面板显隐。
  - 爆款任务轮询：getHotAdverTasktFn、sethotAdvertTaskList（串行请求，避免并发风暴）。
  - 已购与热门列表：getBuyListFn、getHotAdvertListFn。
  - 事件与日志：addEvent、addLog，与页面 Store 协作。
- 依赖注入与调用
  - 在用户登录后，由用户 Store 调用 reloadAdvertList 并行拉取热门与已购数据。
  - 在登出时，由用户 Store 调用 clearAll 清空广告相关数据。
- 生命周期
  - init 时恢复下发任务列表。

```mermaid
flowchart TD
Start(["setNowAdvert"]) --> Delay["延时展示进度面板"]
Delay --> AddToList["加入 downloadDeviceList 并持久化"]
AddToList --> Query["getAdvertProgressFn()"]
Query --> Status{"进度状态"}
Status --> |未完成| Retry["2s 后重试"]
Status --> |成功| Done["移除并记录日志/事件"]
Status --> |异常| HandleErr["提示并移除"]
Retry --> Query
HandleErr --> End(["结束"])
Done --> End
```

图表来源
- [src/stores/advert.ts:51-77](file://src/stores/advert.ts#L51-L77)
- [src/stores/advert.ts:143-264](file://src/stores/advert.ts#L143-L264)
- [src/stores/advert.ts:88-90](file://src/stores/advert.ts#L88-L90)

章节来源
- [src/stores/advert.ts:18-443](file://src/stores/advert.ts#L18-L443)

### 页面 Store（page）
- 设计理念
  - 负责设备与页面基础信息采集、安全区域、导航与标签栏尺寸，以及日志与埋点的统一管理。
- 关键能力
  - 设备与页面信息：setDeviceInfo、setPageInfo、getScrollHeight。
  - 日志与埋点：logInit、addLog、sendLog；eventInit、addEvent、sendEvent（达到阈值自动发送）。
- 依赖注入与调用
  - 广告 Store 在进度异常与成功时调用 addLog 记录日志。
  - 广告 Store 在关键事件发生时调用 addEvent 进行埋点。

```mermaid
classDiagram
class PageStore {
+string platform
+string deviceBrand
+object safeAreaInsets
+number screenHeight
+number statusBarHeight
+number navBarHeight
+number tabBarHeight
+array logList
+object logInfo
+array eventList
+init()
+setDeviceInfo()
+setPageInfo()
+addLog(logItem)
+sendLog()
+addEvent(eventItem)
+sendEvent()
}
```

图表来源
- [src/stores/page.ts:10-164](file://src/stores/page.ts#L10-L164)

章节来源
- [src/stores/page.ts:10-164](file://src/stores/page.ts#L10-L164)

## 依赖关系分析
- 依赖注入
  - 应用启动时通过 createPinia 注入，根组件在生命周期中统一初始化各 Store。
- 模块导出
  - stores/index.ts 对外统一导出各模块，便于组件按需引入。
- 跨模块依赖
  - 用户 Store 在登录/登出时依赖设备与广告 Store。
  - 广告 Store 在进度与事件场景依赖页面 Store。
- 类型约束
  - types 目录统一导出类型，确保 Store 与组件的类型一致性。

```mermaid
graph LR
User["用户Store"] --> Device["设备Store"]
User --> Advert["广告Store"]
Advert --> Page["页面Store"]
Device --> Page
Types["类型定义"] --> User
Types --> Device
Types --> Advert
Types --> Page
```

图表来源
- [src/stores/index.ts:1-5](file://src/stores/index.ts#L1-L5)
- [src/stores/user.ts:7-8](file://src/stores/user.ts#L7-L8)
- [src/stores/advert.ts:5](file://src/stores/advert.ts#L5)
- [src/types/index.ts:1-6](file://src/types/index.ts#L1-L6)

章节来源
- [src/stores/index.ts:1-5](file://src/stores/index.ts#L1-L5)
- [src/stores/user.ts:7-8](file://src/stores/user.ts#L7-L8)
- [src/stores/advert.ts:5](file://src/stores/advert.ts#L5)
- [src/types/index.ts:1-6](file://src/types/index.ts#L1-L6)

## 性能考量
- 异步与轮询
  - 爆款任务轮询采用串行请求与固定间隔，避免并发风暴与服务端压力。
- 响应式与计算属性
  - 使用 computed 与 watch 减少不必要的渲染与重复计算。
- 存储与持久化
  - 下发任务列表与日志/埋点队列通过本地存储持久化，减少重复请求与丢失风险。
- 并行初始化
  - 登录成功后，广告与设备数据通过 Promise.all 并行拉取，缩短首屏等待时间。
- 定时器管理
  - 广告进度面板定时器采用模块级单例与显式清理，防止内存泄漏与重复定时。

章节来源
- [src/stores/advert.ts:333-364](file://src/stores/advert.ts#L333-L364)
- [src/stores/user.ts:49-52](file://src/stores/user.ts#L49-L52)
- [src/stores/advert.ts:11-16](file://src/stores/advert.ts#L11-L16)

## 故障排查指南
- 登录态异常
  - 检查 refreshToken 逻辑与本地过期时间存储，确认是否触发自动登出。
- 广告下发失败
  - 查看 getAdvertProgressFn 的错误分支与 toast 提示，核对设备与素材状态。
- 爆款任务轮询中断
  - 确认 sethotAdvertTaskList 的定时器是否被清理，检查 refreshTimestamp 一致性。
- 日志与埋点缺失
  - 检查 pageStore 的日志/埋点队列长度与阈值，确认 sendLog/sendEvent 的触发条件。
- 设备列表为空
  - 确认 checkUserDevice 与 getUserDeviceList 的调用链路，核对后端返回与本地存储。

章节来源
- [src/stores/user.ts:68-79](file://src/stores/user.ts#L68-L79)
- [src/stores/advert.ts:143-264](file://src/stores/advert.ts#L143-L264)
- [src/stores/advert.ts:333-364](file://src/stores/advert.ts#L333-L364)
- [src/stores/page.ts:109-142](file://src/stores/page.ts#L109-L142)
- [src/stores/device.js:499-516](file://src/stores/device.js#L499-L516)

## 结论
该 Pinia Store 架构以“领域驱动 + 组合式函数”为核心，实现了清晰的模块边界与稳定的跨模块协作。通过统一的依赖注入与生命周期管理，结合类型约束与性能优化策略，既保证了开发效率，也提升了运行时的可靠性。建议在后续迭代中持续关注定时器与轮询策略的可配置化、日志与埋点的采样策略，以及 Store 数据的序列化与迁移方案。

## 附录

### 命名规范与最佳实践
- Store 命名
  - 使用 useXxxStore 的命名约定，导出统一在 stores/index.ts 中集中管理。
- 类型定义
  - 所有 Store 使用的实体类型在 types 目录下集中导出，组件与 Store 通过 types/index.ts 引入。
- 依赖注入
  - 在应用入口完成 Pinia 注入，根组件负责初始化与调度。
- 生命周期
  - Store 的 init 方法用于一次性初始化，登录/登出时进行数据同步与清理。

章节来源
- [src/stores/index.ts:1-5](file://src/stores/index.ts#L1-L5)
- [src/types/index.ts:1-6](file://src/types/index.ts#L1-L6)
- [src/main.js:10-16](file://src/main.js#L10-L16)
- [src/App.vue:55-70](file://src/App.vue#L55-L70)