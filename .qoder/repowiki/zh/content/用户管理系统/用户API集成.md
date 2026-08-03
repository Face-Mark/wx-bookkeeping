# 用户API集成

<cite>
**本文档引用的文件**
- [src/api/user.ts](file://src/api/user.ts)
- [src/api/index.ts](file://src/api/index.ts)
- [src/stores/user.ts](file://src/stores/user.ts)
- [src/utils/request/index.ts](file://src/utils/request/index.ts)
- [src/config/class.ts](file://src/config/class.ts)
- [src/config/permission.ts](file://src/config/permission.ts)
- [src/times/request.ts](file://src/types/request.ts)
- [src/times/user.ts](file://src/types/user.ts)
- [src/pages/login/index.vue](file://src/pages/login/index.vue)
- [src/pages/mine/index.vue](file://src/pages/mine/index.vue)
- [src/components/UserInfo.vue](file://src/components/UserInfo.vue)
- [src/utils/tool/date.ts](file://src/utils/tool/date.ts)
- [src/main.js](file://src/main.js)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考量](#性能考量)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件面向开发者，系统性阐述 UniApp 小程序中的用户 API 集成方案，覆盖登录、用户信息获取、权限校验等核心流程。文档从架构设计、数据流、错误处理到最佳实践与安全考虑进行全面说明，并提供扩展与维护指南。

## 项目结构
用户相关模块采用“页面层 → Store 层 → API 层 → 请求封装层”的分层架构，配合类型定义与配置文件，形成清晰的职责边界与可维护性。

```mermaid
graph TB
subgraph "页面层"
Login["登录页<br/>src/pages/login/index.vue"]
Mine["我的页<br/>src/pages/mine/index.vue"]
UserInfo["用户信息组件<br/>src/components/UserInfo.vue"]
end
subgraph "状态管理层"
UserStore["用户Store<br/>src/stores/user.ts"]
end
subgraph "API 层"
UserAPI["用户API<br/>src/api/user.ts"]
APIIndex["API导出聚合<br/>src/api/index.ts"]
end
subgraph "请求封装层"
Request["请求封装<br/>src/utils/request/index.ts"]
TypesReq["请求类型定义<br/>src/types/request.ts"]
TypesUser["用户类型定义<br/>src/types/user.ts"]
end
subgraph "配置与工具"
Class["小程序封装类<br/>src/config/class.ts"]
Perm["权限配置<br/>src/config/permission.ts"]
ToolDate["时间工具<br/>src/utils/tool/date.ts"]
Main["应用入口<br/>src/main.js"]
end
Login --> UserStore
Mine --> UserStore
UserInfo --> UserStore
UserStore --> Class
UserStore --> UserAPI
UserAPI --> Request
Request --> TypesReq
Request --> TypesUser
Class --> UserAPI
Class --> TypesUser
UserStore --> Perm
UserStore --> ToolDate
Main --> UserStore
```

**图表来源**
- [src/pages/login/index.vue:101-210](file://src/pages/login/index.vue#L101-L210)
- [src/pages/mine/index.vue:77-258](file://src/pages/mine/index.vue#L77-L258)
- [src/components/UserInfo.vue:22-154](file://src/components/UserInfo.vue#L22-L154)
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)
- [src/config/class.ts:5-186](file://src/config/class.ts#L5-L186)
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)
- [src/config/permission.ts:1-7](file://src/config/permission.ts#L1-L7)
- [src/utils/tool/date.ts:1-34](file://src/utils/tool/date.ts#L1-L34)
- [src/main.js:10-17](file://src/main.js#L10-L17)

**章节来源**
- [src/pages/login/index.vue:1-479](file://src/pages/login/index.vue#L1-L479)
- [src/pages/mine/index.vue:1-372](file://src/pages/mine/index.vue#L1-L372)
- [src/components/UserInfo.vue:1-203](file://src/components/UserInfo.vue#L1-L203)
- [src/stores/user.ts:1-127](file://src/stores/user.ts#L1-L127)
- [src/config/class.ts:1-186](file://src/config/class.ts#L1-L186)
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/utils/request/index.ts:1-216](file://src/utils/request/index.ts#L1-L216)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)
- [src/config/permission.ts:1-7](file://src/config/permission.ts#L1-L7)
- [src/utils/tool/date.ts:1-34](file://src/utils/tool/date.ts#L1-L34)
- [src/main.js:1-17](file://src/main.js#L1-L17)

## 核心组件
- 用户API模块：提供登录、刷新Token、获取用户信息等接口封装。
- 用户Store：统一管理登录态、用户信息、权限与模式切换，负责与小程序封装类交互。
- 请求封装：统一封装网络请求、头部拼装、加密开关、重复请求拦截、超时与错误提示。
- 小程序封装类：封装登录、获取用户信息、刷新Token、登出等业务逻辑，负责与后端交互。
- 类型定义：明确请求/响应/用户信息的数据结构，确保类型安全。
- 权限配置：集中管理权限键值，供页面与组件进行权限校验。

**章节来源**
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)
- [src/config/class.ts:121-184](file://src/config/class.ts#L121-L184)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)
- [src/config/permission.ts:1-7](file://src/config/permission.ts#L1-L7)

## 架构概览
用户API集成遵循“页面触发 → Store 统一调度 → API 封装 → 请求封装 → 后端服务”的链路，Store 内部通过小程序封装类协调登录态与用户信息同步，请求封装层负责通用的头部、加密、重复请求与错误提示。

```mermaid
sequenceDiagram
participant Page as "页面"
participant Store as "用户Store"
participant Class as "UNIAPPLET"
participant API as "用户API"
participant Req as "请求封装"
participant Srv as "后端服务"
Page->>Store : 触发登录/获取用户信息
Store->>Class : goLogin()/getUserInfo()
Class->>API : goLogin()/getInfoData()
API->>Req : request(config)
Req->>Srv : 发送HTTP请求
Srv-->>Req : 返回响应
Req-->>API : 解析响应
API-->>Class : 返回数据
Class-->>Store : 更新token/userInfo
Store-->>Page : 状态更新
```

**图表来源**
- [src/pages/login/index.vue:167-190](file://src/pages/login/index.vue#L167-L190)
- [src/stores/user.ts:32-54](file://src/stores/user.ts#L32-L54)
- [src/config/class.ts:121-158](file://src/config/class.ts#L121-L158)
- [src/api/user.ts:7-37](file://src/api/user.ts#L7-L37)
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)

## 详细组件分析

### 用户API模块（src/api/user.ts）
- 刷新Token：POST /advertising/member/app/refreshToken，传入 refresh_token，关闭默认Toast。
- 登录：POST /auth/login，传入租户、客户端、授权类型、小程序code、UUID、appid，启用加密传输。
- 获取用户信息：GET /advertising/member/app/getInfoData，关闭默认Toast。

调用方式与参数要点
- 登录接口需携带 tenantId、clientId、grantType、xcxCode、uuid、appid。
- 登录接口开启 needEncryption，请求头包含 Encrypt-Key 与 lsencrypt 标识。
- 获取用户信息接口在登录成功后调用，用于拉取最新用户资料。

**章节来源**
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)

### 用户Store（src/stores/user.ts）
职责与流程
- 初始化：读取本地存储的 token 与 userInfo，计算登录态。
- 登录：调用小程序封装类的 goLogin，写入本地存储，设置刷新过期时间。
- 获取用户信息：调用小程序封装类的 getUserInfo，写入本地存储；首次登录或强制刷新时并行拉取广告与设备列表。
- 刷新Token：前端基于本地时间戳判断是否过期，超过阈值自动登出。
- 登出：清空本地存储，重置广告与设备列表。
- 权限校验：从本地存储或默认配置读取权限，按 key 校验。
- 模式切换：在线/离线模式切换。

关键点
- 登录态判断基于 access_token 与 phoneNumber。
- 刷新Token策略：不调用后端接口，改由前端时间戳控制过期。
- 并行加载：首次登录后并行刷新广告与设备列表，提升首屏体验。

**章节来源**
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)

### 请求封装（src/utils/request/index.ts）
通用能力
- 默认请求头：包含 clientid、Authorization(Bearer)、traceChannel；特定环境附加 oneNet 标识。
- 模块路由：common 模块走 /prod-api，agent 模块走 /agent-api。
- 加密传输：needEncryption 为 true 时生成随机 UUID，使用公钥加密后放入请求头。
- 重复请求拦截：同一 URL 在请求集合中存在时直接返回，避免重复提交。
- 错误处理：统一处理超时与非200响应，支持 Toast 提示与 Loading 控制。
- 日志上传：HMAC-SHA256 签名，包含 appId、timestamp、nonce、signature。

数据结构
- 请求配置：url、method、data、headers、timeout、baseUrl、needEncryption、showToast、showLoading、moduleName。
- 响应结构：code、data、msg。

**章节来源**
- [src/utils/request/index.ts:15-161](file://src/utils/request/index.ts#L15-L161)
- [src/types/request.ts:8-56](file://src/types/request.ts#L8-L56)

### 小程序封装类（src/config/class.ts）
职责
- 登录：构造登录参数，调用用户API，成功后写入本地存储。
- 获取用户信息：调用用户API，成功后写入本地存储。
- 刷新Token：调用刷新接口，成功后更新本地存储。
- 登出：清空本地存储。
- 检查登录：基于 phoneNumber 判断是否已登录。

注意
- 登录参数包含 tenantId、clientId、grantType、xcxCode、uuid、appid。
- 刷新Token接口仍保留，但前端采用时间戳过期策略，减少后端依赖。

**章节来源**
- [src/config/class.ts:121-184](file://src/config/class.ts#L121-L184)

### 登录流程（src/pages/login/index.vue）
流程
- 用户点击授权按钮，若未同意协议弹出确认弹窗。
- 授权成功后获取 code，调用用户Store的 goLogin。
- 登录成功后调用 getUserInfo，成功后返回上一页并触发刷新事件。

关键交互
- 拒绝授权时提示用户开启授权。
- 登录中显示 Loading 弹窗，失败时提示错误信息。

**章节来源**
- [src/pages/login/index.vue:146-190](file://src/pages/login/index.vue#L146-L190)

### 个人中心（src/pages/mine/index.vue）
功能
- 展示用户信息与统计项，支持退出登录。
- 进入页面时主动刷新用户信息。
- 权限控制：部分菜单项需登录后可见。

**章节来源**
- [src/pages/mine/index.vue:170-178](file://src/pages/mine/index.vue#L170-L178)

### 用户信息组件（src/components/UserInfo.vue）
功能
- 展示头像、昵称、手机号等用户信息。
- 支持修改昵称与更换头像（上传后刷新用户信息）。
- 登录态校验：未登录时阻止操作。

**章节来源**
- [src/components/UserInfo.vue:67-153](file://src/components/UserInfo.vue#L67-L153)

### 类型定义与权限配置
- 用户类型：TokenTypes、UserInfoTypes、PermissionTypes。
- 请求类型：HeaderTypes、ConfigTypes、ResTypes、MethodName、ModuleName。
- 权限配置：集中定义权限键值，供 hasPermission 使用。

**章节来源**
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/config/permission.ts:1-7](file://src/config/permission.ts#L1-L7)

## 依赖关系分析

```mermaid
classDiagram
class UNIAPPLET {
+goLogin(code, appid) TokenTypes
+getUserInfo() UserInfoTypes
+refreshToken() TokenTypes
+goLogout() void
+checkIsLogin() string
}
class UserStore {
+init() void
+goLogin(code) Promise~void~
+getUserInfo(forceReload) Promise~void~
+refreshToken() Promise~void~
+goLogout() void
+checkIsLogin() string
+hasPermission(key) boolean
+switchMode() void
}
class UserAPI {
+refreshTokenByLogin(data) Promise~ResTypes~
+goLogin(data) Promise~ResTypes~
+getInfoData() Promise~ResTypes~
}
class Request {
+request(config) Promise~{data : ResTypes}~
+upload(tempFilePath, antiGarbage) Promise
+busLog(arr) Promise
}
UserStore --> UNIAPPLET : "依赖"
UNIAPPLET --> UserAPI : "调用"
UserAPI --> Request : "封装请求"
```

**图表来源**
- [src/config/class.ts:5-186](file://src/config/class.ts#L5-L186)
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)

**章节来源**
- [src/config/class.ts:1-186](file://src/config/class.ts#L1-L186)
- [src/stores/user.ts:1-127](file://src/stores/user.ts#L1-L127)
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/utils/request/index.ts:1-216](file://src/utils/request/index.ts#L1-L216)

## 性能考量
- 并行加载：首次登录后并行刷新广告与设备列表，缩短首屏等待时间。
- 重复请求拦截：通过 Set 记录请求URL，避免重复提交导致的资源浪费。
- 加载与提示：支持 showLoading 与 showToast，合理控制用户感知的等待与反馈。
- 缓存策略：用户信息与Token存储于本地，减少重复请求；刷新Token采用前端时间戳过期策略，降低后端压力。
- 超时控制：统一 timeout 配置，避免长时间阻塞。

[本节为通用性能建议，无需具体文件引用]

## 故障排除指南
常见问题与处理
- 登录失败：检查授权回调是否成功，确认 code 是否有效；查看登录接口返回的错误信息。
- 用户信息为空：确认登录成功后再调用获取用户信息接口；检查本地存储是否正确写入。
- 刷新Token过期：前端基于时间戳判断过期并自动登出，需引导用户重新登录。
- 请求超时：检查网络状态与后端可用性；适当调整超时时间。
- 重复请求：确认请求URL是否一致；避免在短时间内重复发起相同请求。

定位路径
- 登录流程：登录页 → 用户Store → 小程序封装类 → 用户API → 请求封装。
- 用户信息：个人中心/用户组件 → 用户Store → 小程序封装类 → 用户API → 请求封装。
- 错误提示：请求封装统一处理 Toast 与 Loading。

**章节来源**
- [src/pages/login/index.vue:146-190](file://src/pages/login/index.vue#L146-L190)
- [src/stores/user.ts:67-79](file://src/stores/user.ts#L67-L79)
- [src/utils/request/index.ts:118-158](file://src/utils/request/index.ts#L118-L158)

## 结论
该用户API集成方案以 Store 为核心，结合小程序封装类与请求封装，实现了登录、用户信息获取、权限校验与Token刷新的完整闭环。通过类型定义与权限配置，提升了代码可维护性与安全性；通过并行加载与重复请求拦截，优化了用户体验与性能。建议在后续迭代中持续完善错误监控与埋点上报，以进一步提升稳定性与可观测性。

[本节为总结性内容，无需具体文件引用]

## 附录

### API 调用规范与最佳实践
- 认证机制
  - Authorization 使用 Bearer Token，随请求头下发。
  - 登录接口启用加密传输，请求头包含 Encrypt-Key 与 lsencrypt 标识。
- 数据格式
  - 请求体统一序列化为 JSON 字符串；响应体包含 code、data、msg。
- 版本管理
  - 通过 baseUrl 与 moduleName 组合路由至不同模块（common/agent），便于多环境与多模块管理。
- 缓存策略
  - Token 与 userInfo 存储于本地；刷新Token采用前端时间戳过期策略。
- 参数处理
  - 登录参数需包含 tenantId、clientId、grantType、xcxCode、uuid、appid。
  - needEncryption 为 true 时自动生成随机 UUID 并进行公钥加密。
- 响应解析
  - 统一处理 code 非 200 的场景；showToast 控制错误提示。
- 错误处理
  - 超时与失败均通过 Toast 提示；必要时引导用户重试或重新登录。
- 安全考虑
  - 登录参数敏感字段使用加密传输；避免在前端打印敏感信息。
  - 登出时清空本地存储，防止信息泄露。
- 性能优化
  - 首次登录后并行刷新广告与设备列表；重复请求拦截避免无效请求。
- 调试方法
  - 打印请求地址、入参、头信息与返回数据，便于定位问题。
  - 使用 Loading 与 Toast 提升调试体验。
- 扩展与维护
  - 新增接口在 API 层新增方法并在导出聚合中暴露。
  - Store 中新增状态或动作时，保持与小程序封装类的契约一致。
  - 类型定义变更需同步更新相关接口与组件。

**章节来源**
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/stores/user.ts:12-122](file://src/stores/user.ts#L12-L122)
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)
- [src/config/class.ts:121-184](file://src/config/class.ts#L121-L184)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)