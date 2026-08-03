# 设备Wi-Fi配网流程

<cite>
**本文档引用的文件**
- [src/pages/device/index.vue](file://src/pages/device/index.vue)
- [src/components/ConnectDevice/index.vue](file://src/components/ConnectDevice/index.vue)
- [src/components/ConnectDevice/components/DeviceWifi.vue](file://src/components/ConnectDevice/components/DeviceWifi.vue)
- [src/components/ConnectDevice/components/DeviceWifiForm.vue](file://src/components/ConnectDevice/components/DeviceWifiForm.vue)
- [src/components/ConnectDevice/components/DeviceWaiting.vue](file://src/components/ConnectDevice/components/DeviceWaiting.vue)
- [src/components/ConnectDevice/components/DeviceError.vue](file://src/components/ConnectDevice/components/DeviceError.vue)
- [src/components/ConnectDevice/components/PopupWifi.vue](file://src/components/ConnectDevice/components/PopupWifi.vue)
- [src/stores/device.js](file://src/stores/device.js)
- [src/config/device/H20.js](file://src/config/device/H20.js)
- [src/config/device/H50.js](file://src/config/device/H50.js)
- [src/api/device.js](file://src/api/device.js)
- [src/utils/tool/device.ts](file://src/utils/tool/device.ts)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件面向开发者，系统化梳理 UniApp 应用中的设备 Wi-Fi 配网流程，覆盖从“设备连接热点”到“网络连接等待”再到“连接结果处理”的完整链路。文档重点阐述：
- iOS 与 Android 平台差异化的权限校验、WiFi 列表获取策略与交互引导
- Wi-Fi 列表过滤与热点识别（2.4GHz 优先、设备热点区分）
- 超时处理、错误分类与重试机制
- 配网过程中的用户引导提示与日志记录
- 技术实现细节、性能优化建议与故障排查方法
- 扩展与定制化开发指导

## 项目结构
配网相关代码主要分布在以下模块：
- 页面层：设备管理页负责控制配网流程的状态流转与权限校验
- 组件层：ConnectDevice 及其子组件分别承担“选择设备”“连接热点”“填写WiFi”“等待连接”“连接失败”等步骤
- 存储层：Pinia Store 提供设备绑定信息、步骤说明、设备列表等数据
- 配置层：H20/H50 协议配置封装底层通信指令
- 接口层：设备相关 API 封装云端操作

```mermaid
graph TB
Page["设备管理页<br/>src/pages/device/index.vue"] --> Store["设备存储<br/>src/stores/device.js"]
Page --> Components["ConnectDevice 组件群<br/>src/components/ConnectDevice/*"]
Page --> Config["设备协议配置<br/>src/config/device/*.js"]
Page --> API["设备接口封装<br/>src/api/device.js"]
Components --> Store
Components --> API
Config --> Page
```

**图表来源**
- [src/pages/device/index.vue:166-800](file://src/pages/device/index.vue#L166-L800)
- [src/stores/device.js:21-555](file://src/stores/device.js#L21-L555)
- [src/components/ConnectDevice/index.vue:1-117](file://src/components/ConnectDevice/index.vue#L1-L117)

**章节来源**
- [src/pages/device/index.vue:166-800](file://src/pages/device/index.vue#L166-L800)
- [src/stores/device.js:21-555](file://src/stores/device.js#L21-L555)
- [src/components/ConnectDevice/index.vue:1-117](file://src/components/ConnectDevice/index.vue#L1-L117)

## 核心组件
- 选择设备：引导用户选择设备型号，触发后续绑定流程
- 连接设备热点：展示设备热点名称与连接步骤，引导用户手动连接
- 输入可用 WiFi：收集目标 WiFi 名称与密码，支持 2.4GHz 热点筛选
- 等待连接：展示连接进度与注意事项，提示用户断开设备热点
- 连接失败：展示常见失败原因与重试入口
- WiFi 选择弹窗：按 SSID 过滤普通 WiFi 与设备热点，避免误选

**章节来源**
- [src/components/ConnectDevice/index.vue:1-117](file://src/components/ConnectDevice/index.vue#L1-L117)
- [src/components/ConnectDevice/components/DeviceWifi.vue:1-158](file://src/components/ConnectDevice/components/DeviceWifi.vue#L1-L158)
- [src/components/ConnectDevice/components/DeviceWifiForm.vue:1-226](file://src/components/ConnectDevice/components/DeviceWifiForm.vue#L1-L226)
- [src/components/ConnectDevice/components/DeviceWaiting.vue:1-102](file://src/components/ConnectDevice/components/DeviceWaiting.vue#L1-L102)
- [src/components/ConnectDevice/components/DeviceError.vue:1-128](file://src/components/ConnectDevice/components/DeviceError.vue#L1-L128)
- [src/components/ConnectDevice/components/PopupWifi.vue:1-197](file://src/components/ConnectDevice/components/PopupWifi.vue#L1-L197)

## 架构总览
配网流程采用“页面控制器 + 组件化 + 存储 + 配置 + 接口”的分层设计。页面负责状态管理与权限校验，组件负责用户交互与引导，存储提供设备绑定信息与步骤说明，配置封装底层通信指令，接口负责云端操作。

```mermaid
sequenceDiagram
participant U as "用户"
participant Page as "设备管理页"
participant Comp as "ConnectDevice 组件"
participant Store as "设备存储"
participant API as "设备接口"
participant DevCfg as "设备协议配置"
U->>Page : 点击“添加设备”
Page->>Comp : 显示“选择设备”步骤
U->>Comp : 选择设备型号
Comp-->>Page : 触发下一步
Page->>Store : 获取绑定说明与步骤
Page->>U : 引导连接设备热点
U->>Page : 连接设备热点后下一步
Page->>Page : 权限校验iOS/Android 差异
Page->>API : 获取 WiFi 列表
Page->>Comp : 显示“输入可用 WiFi”步骤
U->>Comp : 选择目标 WiFi 与输入密码
Comp-->>Page : 提交 WiFi 信息
Page->>DevCfg : 发送 WiFi 配置指令
Page->>API : 云端绑定/查询状态
alt 成功
Page->>U : 跳转设备操控页面
else 失败
Page->>Comp : 显示“连接失败”步骤
U->>Comp : 重试或重新配置
end
```

**图表来源**
- [src/pages/device/index.vue:502-565](file://src/pages/device/index.vue#L502-L565)
- [src/components/ConnectDevice/components/DeviceWifi.vue:78-114](file://src/components/ConnectDevice/components/DeviceWifi.vue#L78-L114)
- [src/components/ConnectDevice/components/DeviceWifiForm.vue:153-163](file://src/components/ConnectDevice/components/DeviceWifiForm.vue#L153-L163)
- [src/stores/device.js:37-71](file://src/stores/device.js#L37-L71)
- [src/config/device/H20.js:60-65](file://src/config/device/H20.js#L60-L65)
- [src/config/device/H50.js:52-59](file://src/config/device/H50.js#L52-L59)

## 详细组件分析

### 选择设备与绑定说明
- 选择设备：用户选择设备型号后进入“准备工作检查”，页面根据平台动态调整步骤说明与图片资源
- 绑定说明：Store 中维护各设备型号的“连接说明”“连接步骤”“失败说明”等，页面按设备类型动态渲染

```mermaid
flowchart TD
Start["开始配网"] --> Select["选择设备型号"]
Select --> Describe["展示绑定说明与步骤"]
Describe --> PlatformCheck{"平台判断"}
PlatformCheck --> |iOS| iOSPath["直接进入连接热点步骤"]
PlatformCheck --> |Android| AndroidPath["权限校验后进入连接热点步骤"]
iOSPath --> Next["下一步"]
AndroidPath --> Next
```

**图表来源**
- [src/components/ConnectDevice/index.vue:98-110](file://src/components/ConnectDevice/index.vue#L98-L110)
- [src/stores/device.js:37-71](file://src/stores/device.js#L37-L71)
- [src/pages/device/index.vue:527-545](file://src/pages/device/index.vue#L527-L545)

**章节来源**
- [src/components/ConnectDevice/index.vue:98-110](file://src/components/ConnectDevice/index.vue#L98-L110)
- [src/stores/device.js:37-71](file://src/stores/device.js#L37-L71)
- [src/pages/device/index.vue:527-545](file://src/pages/device/index.vue#L527-L545)

### 连接设备热点与权限校验
- iOS：无需额外权限，直接引导用户在系统 WiFi 中连接设备热点
- Android：需要启动 WiFi、定位授权、获取 WiFi 列表权限；页面通过 Promise 校验并提示失败原因

```mermaid
sequenceDiagram
participant Page as "设备管理页"
participant Perm as "权限校验"
participant Wifi as "WiFi模块"
Page->>Perm : 校验定位/权限
Perm-->>Page : 校验结果
Page->>Wifi : 启动WiFi/获取WiFi列表
Wifi-->>Page : WiFi列表或错误
Page->>Page : 超时处理与重试
```

**图表来源**
- [src/pages/device/index.vue:597-614](file://src/pages/device/index.vue#L597-L614)
- [src/pages/device/index.vue:649-706](file://src/pages/device/index.vue#L649-L706)
- [src/pages/device/index.vue:709-764](file://src/pages/device/index.vue#L709-L764)

**章节来源**
- [src/pages/device/index.vue:597-614](file://src/pages/device/index.vue#L597-L614)
- [src/pages/device/index.vue:649-706](file://src/pages/device/index.vue#L649-L706)
- [src/pages/device/index.vue:709-764](file://src/pages/device/index.vue#L709-L764)

### WiFi 列表获取与筛选
- iOS：使用 uni.onGetWifiList 监听增量更新，10 秒超时
- Android/HarmonyOS：由于系统事件丢失风险，采用定时轮询 + startWifi/getWifiList 的组合策略，最长 25 秒
- WiFi 选择弹窗：区分普通 WiFi 与设备热点（以特定前缀标识），避免误选

```mermaid
flowchart TD
GetList["获取 WiFi 列表"] --> Platform{"平台类型"}
Platform --> |iOS| IOSPath["uni.onGetWifiList 监听<br/>10秒超时"]
Platform --> |Android/HarmonyOS| ANDPath["startWifi -> getWifiList<br/>10秒间隔轮询<br/>最多25秒"]
IOSPath --> Filter["过滤2.4GHz与设备热点"]
ANDPath --> Filter
Filter --> Show["展示选择弹窗"]
```

**图表来源**
- [src/pages/device/index.vue:709-764](file://src/pages/device/index.vue#L709-L764)
- [src/components/ConnectDevice/components/PopupWifi.vue:80-89](file://src/components/ConnectDevice/components/PopupWifi.vue#L80-L89)

**章节来源**
- [src/pages/device/index.vue:709-764](file://src/pages/device/index.vue#L709-L764)
- [src/components/ConnectDevice/components/PopupWifi.vue:80-89](file://src/components/ConnectDevice/components/PopupWifi.vue#L80-L89)

### WiFi 密码输入与提交
- 支持手动输入或从弹窗选择；密码输入支持明文/密文切换
- 页面校验输入合法性后，根据小序（applet）与设备类型选择发送路径：
  - SC 场景：H20 走 H20 配置，其他设备走 H50 Onenet 配置
  - 非 SC：走云端服务器配置流程

```mermaid
sequenceDiagram
participant Form as "WiFi 表单"
participant Page as "设备管理页"
participant Cfg as "设备协议配置"
participant API as "设备接口"
Form-->>Page : 提交 WiFi 名称与密码
Page->>Cfg : 选择发送路径H20/H50/Onenet
Cfg-->>Page : 指令编码完成
Page->>API : 云端绑定/查询状态
API-->>Page : 返回结果
```

**图表来源**
- [src/components/ConnectDevice/components/DeviceWifiForm.vue:153-163](file://src/components/ConnectDevice/components/DeviceWifiForm.vue#L153-L163)
- [src/pages/device/index.vue:548-564](file://src/pages/device/index.vue#L548-L564)
- [src/config/device/H20.js:60-65](file://src/config/device/H20.js#L60-L65)
- [src/config/device/H50.js:52-59](file://src/config/device/H50.js#L52-L59)

**章节来源**
- [src/components/ConnectDevice/components/DeviceWifiForm.vue:153-163](file://src/components/ConnectDevice/components/DeviceWifiForm.vue#L153-L163)
- [src/pages/device/index.vue:548-564](file://src/pages/device/index.vue#L548-L564)
- [src/config/device/H20.js:60-65](file://src/config/device/H20.js#L60-L65)
- [src/config/device/H50.js:52-59](file://src/config/device/H50.js#L52-L59)

### 网络连接等待与用户引导
- 展示“连接中”动画与倒计时提示，强调“断开设备热点、连接可用网络”的重要性
- 页面提供倒计时显示与重复提示，降低用户困惑

```mermaid
flowchart TD
WaitStart["进入等待页面"] --> Count["倒计时提示<br/>3分钟内完成"]
Count --> Tips["断开设备热点<br/>连接可用网络"]
Tips --> Result{"连接成功？"}
Result --> |是| Success["跳转设备操控页面"]
Result --> |否| Fail["进入失败步骤"]
```

**图表来源**
- [src/components/ConnectDevice/components/DeviceWaiting.vue:36-46](file://src/components/ConnectDevice/components/DeviceWaiting.vue#L36-L46)

**章节来源**
- [src/components/ConnectDevice/components/DeviceWaiting.vue:36-46](file://src/components/ConnectDevice/components/DeviceWaiting.vue#L36-L46)

### 连接结果处理与错误引导
- 连接失败时展示常见原因（密码错误、距离过远、未切换网络、多设备干扰、未绑定2.4GHz）
- 提供“重新配置”“尝试重连”入口，支持返回上一步或重新发起流程

```mermaid
flowchart TD
Submit["提交 WiFi 配置"] --> Result{"云端/设备返回结果"}
Result --> |成功| Done["连接成功"]
Result --> |失败| ShowErr["展示失败原因"]
ShowErr --> Retry["重新配置/重试"]
Retry --> Submit
```

**图表来源**
- [src/components/ConnectDevice/components/DeviceError.vue:49-62](file://src/components/ConnectDevice/components/DeviceError.vue#L49-L62)

**章节来源**
- [src/components/ConnectDevice/components/DeviceError.vue:49-62](file://src/components/ConnectDevice/components/DeviceError.vue#L49-L62)

## 依赖关系分析
- 页面层依赖存储层（设备绑定信息、步骤说明）、接口层（云端操作）、组件层（UI 交互）
- 组件层依赖存储层（设备信息、图片资源）、页面层（事件回调）
- 配置层独立封装设备协议指令，被页面层调用
- 工具层提供设备标签映射辅助

```mermaid
graph LR
Page["设备管理页"] --> Store["设备存储"]
Page --> Components["ConnectDevice 组件"]
Page --> API["设备接口"]
Page --> Config["设备协议配置"]
Components --> Store
Config --> Page
Utils["工具函数"] --> Page
```

**图表来源**
- [src/pages/device/index.vue:166-800](file://src/pages/device/index.vue#L166-L800)
- [src/stores/device.js:21-555](file://src/stores/device.js#L21-L555)
- [src/utils/tool/device.ts:1-21](file://src/utils/tool/device.ts#L1-L21)

**章节来源**
- [src/pages/device/index.vue:166-800](file://src/pages/device/index.vue#L166-L800)
- [src/stores/device.js:21-555](file://src/stores/device.js#L21-L555)
- [src/utils/tool/device.ts:1-21](file://src/utils/tool/device.ts#L1-L21)

## 性能考虑
- WiFi 列表获取超时策略：iOS 10 秒、Android/HarmonyOS 最长 25 秒，避免长时间阻塞
- 事件监听去重：iOS 使用 off/on 组合，防止多次调用导致监听器累积
- 图片资源预加载：页面与组件均进行静态资源预加载，减少首屏闪烁
- 防抖：开始配网入口使用防抖，避免重复触发
- 数据结构优化：WiFi 列表去重、设备热点过滤，减少渲染与交互成本

**章节来源**
- [src/pages/device/index.vue:738-762](file://src/pages/device/index.vue#L738-L762)
- [src/pages/device/index.vue:223-233](file://src/pages/device/index.vue#L223-L233)
- [src/components/ConnectDevice/components/PopupWifi.vue:80-89](file://src/components/ConnectDevice/components/PopupWifi.vue#L80-L89)

## 故障排查指南
- 权限相关
  - iOS：若无法获取 WiFi 列表，检查系统设置中“允许访问 WiFi 列表”
  - Android：确保已授予“位置”“WiFi”权限；部分机型需关闭“智能选择 WiFi”
- WiFi 选择
  - 仅选择 2.4GHz 网络；避免选择设备热点（以特定前缀标识）
  - 若列表为空，尝试重启 WiFi 或稍后重试
- 连接失败
  - 检查密码是否正确、设备与路由器距离是否足够近
  - 确保手机已断开设备热点，连接可用网络
  - 查看帮助手册或反馈问题
- 日志与调试
  - 页面记录关键操作日志，便于定位问题
  - 协议配置模块输出发送/接收数据十六进制，便于对比验证

**章节来源**
- [src/pages/device/index.vue:649-706](file://src/pages/device/index.vue#L649-L706)
- [src/components/ConnectDevice/components/PopupWifi.vue:80-89](file://src/components/ConnectDevice/components/PopupWifi.vue#L80-L89)
- [src/components/ConnectDevice/components/DeviceError.vue:49-62](file://src/components/ConnectDevice/components/DeviceError.vue#L49-L62)
- [src/config/device/H20.js:185-243](file://src/config/device/H20.js#L185-L243)
- [src/config/device/H50.js:134-206](file://src/config/device/H50.js#L134-L206)

## 结论
该配网流程通过清晰的步骤拆分、平台差异化处理与完善的错误引导，有效提升了用户成功率与体验。建议在实际部署中重点关注：
- Android/HarmonyOS 的 WiFi 列表兼容性与超时策略
- 2.4GHz 热点识别与用户提示
- 权限校验失败的兜底提示与重试机制
- 日志采集与协议调试能力的持续完善

## 附录
- 扩展建议
  - 新增设备型号：在 Store 中扩展 bindInfo 与步骤说明，配置文件中新增对应协议
  - 自定义提示文案：通过 Store 动态注入，避免硬编码
  - 重试策略：结合失败原因细化重试次数与延时
  - 无障碍与国际化：统一文案资源与图片资源管理