# API接口层

<cite>
**本文引用的文件**
- [src/api/index.ts](file://src/api/index.ts)
- [src/api/user.ts](file://src/api/user.ts)
- [src/api/device.js](file://src/api/device.js)
- [src/api/advert.js](file://src/api/advert.js)
- [src/api/common.ts](file://src/api/common.ts)
- [src/api/mine.js](file://src/api/mine.js)
- [src/api/agent-api.ts](file://src/api/agent-api.ts)
- [src/api/agent.js](file://src/api/agent.js)
- [src/utils/request/index.ts](file://src/utils/request/index.ts)
- [src/types/request.ts](file://src/types/request.ts)
- [src/types/user.ts](file://src/types/user.ts)
- [src/types/device.ts](file://src/types/device.ts)
- [src/config/index.js](file://src/config/index.js)
- [package.json](file://package.json)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能与稳定性](#性能与稳定性)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件面向前后端开发者，系统化梳理本项目的API接口层设计与实现，覆盖用户认证、设备管理、广告相关、通用能力等模块。文档严格基于仓库源码进行分析，明确RESTful设计原则、请求/响应格式、错误处理机制、安全策略、版本与环境配置，并提供接口调用示例路径、错误码说明与性能优化建议。

## 项目结构
API层采用按功能域划分的组织方式，每个业务域一个独立模块文件，统一通过请求封装层发起HTTP请求。入口聚合导出便于上层按需引入。

```mermaid
graph TB
subgraph "API模块"
A["src/api/index.ts"]
B["src/api/user.ts"]
C["src/api/device.js"]
D["src/api/advert.js"]
E["src/api/common.ts"]
F["src/api/mine.js"]
G["src/api/agent-api.ts"]
H["src/api/agent.js"]
end
subgraph "请求与类型"
R["src/utils/request/index.ts"]
T1["src/types/request.ts"]
T2["src/types/user.ts"]
T3["src/types/device.ts"]
end
subgraph "配置"
CFG["src/config/index.js"]
end
A --> B
A --> C
A --> D
A --> E
A --> F
A --> G
A --> H
B --> R
C --> R
D --> R
E --> R
F --> R
G --> R
H --> R
R --> T1
R --> CFG
T2 --> R
T3 --> R
```

**图表来源**
- [src/api/index.ts:1-6](file://src/api/index.ts#L1-L6)
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/api/device.js:1-310](file://src/api/device.js#L1-L310)
- [src/api/advert.js:1-219](file://src/api/advert.js#L1-L219)
- [src/api/common.ts:1-37](file://src/api/common.ts#L1-L37)
- [src/api/mine.js:1-186](file://src/api/mine.js#L1-L186)
- [src/api/agent-api.ts:1-51](file://src/api/agent-api.ts#L1-L51)
- [src/api/agent.js:1-121](file://src/api/agent.js#L1-L121)
- [src/utils/request/index.ts:1-216](file://src/utils/request/index.ts#L1-L216)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/types/user.ts:1-33](file://src/types/user.ts#L1-L33)
- [src/types/device.ts:1-23](file://src/types/device.ts#L1-L23)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

**章节来源**
- [src/api/index.ts:1-6](file://src/api/index.ts#L1-L6)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

## 核心组件
- 请求封装层：统一封装HTTP请求、加密、模块路由、超时、加载与提示、日志上报等。
- 类型系统：统一定义请求头、请求配置、响应结构、枚举（方法名、模块名）。
- 配置中心：环境变量、基础URL、应用标识、日志签名参数等。
- API模块：按领域拆分，分别导出具体接口函数，供页面或服务层调用。

关键要点
- 统一响应结构：code、data、msg；非200且非401/404时默认toast提示。
- 模块路由：common/agent两类模块名映射不同前缀。
- 加密：needEncryption开启时生成随机对称密钥，使用公钥加密后放入请求头。
- 重复请求防护：同一URL在请求集合内避免并发重复提交。
- 上传：支持文件上传与日志上报专用签名头。

**章节来源**
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)
- [src/utils/request/index.ts:163-200](file://src/utils/request/index.ts#L163-L200)
- [src/types/request.ts:8-56](file://src/types/request.ts#L8-L56)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

## 架构总览
下图展示API层到后端服务的整体交互流程，包括模块路由、鉴权头、加密与错误提示。

```mermaid
sequenceDiagram
participant Page as "页面/服务层"
participant API as "API模块函数"
participant Req as "请求封装(request)"
participant Srv as "后端服务"
participant Log as "日志上报"
Page->>API : 调用具体接口函数
API->>Req : 传入配置(方法/URL/数据/模块名/加密标记)
Req->>Req : 合并默认头/模块前缀/超时/加载提示
alt 需要加密
Req->>Req : 生成随机密钥并公钥加密
Req->>Srv : 发送带加密头的请求
else 不需要加密
Req->>Srv : 发送常规请求
end
Srv-->>Req : 返回{code,data,msg}
Req->>Req : 校验code并按需toast
Req-->>API : Promise解析为{data}
API-->>Page : 返回业务数据
Note over Req,Log : 日志上报使用独立签名头
```

**图表来源**
- [src/utils/request/index.ts:67-161](file://src/utils/request/index.ts#L67-L161)
- [src/api/user.ts:7-37](file://src/api/user.ts#L7-L37)
- [src/api/device.js:6-310](file://src/api/device.js#L6-L310)
- [src/api/advert.js:6-219](file://src/api/advert.js#L6-L219)
- [src/api/common.ts:13-37](file://src/api/common.ts#L13-L37)

## 详细组件分析

### 用户认证接口
- 接口职责
  - 刷新令牌
  - 登录（请求体可能加密）
  - 获取用户信息
- 关键点
  - 登录接口支持needEncryption，请求头包含加密字段。
  - 统一从本地存储读取token并注入Authorization头。
  - 非401/404时自动toast提示。
- 示例调用路径
  - [刷新令牌:7-14](file://src/api/user.ts#L7-L14)
  - [登录:19-26](file://src/api/user.ts#L19-L26)
  - [获取用户信息:31-37](file://src/api/user.ts#L31-L37)

**章节来源**
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/utils/request/index.ts:16-27](file://src/utils/request/index.ts#L16-L27)

### 设备管理接口
- 接口职责
  - 设备连接状态查询、添加、删除、重命名、详情、列表、升级检查与执行、定时开关机、播放模式切换、播放控制、蓝牙相关操作等。
- 关键点
  - 大量GET/POST/PUT/DELETE方法，URL多含deviceId/sn等路径参数。
  - 部分接口带showLoading=true，统一显示加载。
  - 蓝牙接口支持开关、扫描结果查询、连接、音量调节。
- 示例调用路径
  - [设备连接状态:6-12](file://src/api/device.js#L6-L12)
  - [添加设备:17-30](file://src/api/device.js#L17-L30)
  - [删除设备:45-51](file://src/api/device.js#L45-L51)
  - [修改设备名称:78-86](file://src/api/device.js#L78-L86)
  - [获取设备详情:91-98](file://src/api/device.js#L91-L98)
  - [获取设备列表:103-110](file://src/api/device.js#L103-L110)
  - [检查/执行设备升级:35-73](file://src/api/device.js#L35-L73)
  - [设置定时开关机:154-161](file://src/api/device.js#L154-L161)
  - [播放模式查询/设置:188-204](file://src/api/device.js#L188-L204)
  - [播放/暂停/切换文件:220-226](file://src/api/device.js#L220-L226)
  - [设备状态查询:231-238](file://src/api/device.js#L231-L238)
  - [蓝牙开关/扫描/连接/音量:269-309](file://src/api/device.js#L269-L309)

**章节来源**
- [src/api/device.js:1-310](file://src/api/device.js#L1-L310)

### 广告相关接口
- 接口职责
  - 分类/素材列表/详情/购买/已购列表/任务列表/任务计数/生成任务/素材分镜/播放顺序调整/上传进度/下载记录/爆款视频任务等。
- 关键点
  - POST/GET/PUT/DELETE混合，部分接口支持关闭loading以提升体验。
  - 下发素材接口支持source来源标记。
- 示例调用路径
  - [分类信息:6-11](file://src/api/advert.js#L6-L11)
  - [素材列表:18-26](file://src/api/advert.js#L18-L26)
  - [素材详情:31-37](file://src/api/advert.js#L31-L37)
  - [已购列表:41-47](file://src/api/advert.js#L41-L47)
  - [任务列表/计数:51-66](file://src/api/advert.js#L51-L66)
  - [购买素材:71-77](file://src/api/advert.js#L71-L77)
  - [下发素材:82-93](file://src/api/advert.js#L82-L93)
  - [素材分镜:98-103](file://src/api/advert.js#L98-L103)
  - [意见/生成任务:108-116](file://src/api/advert.js#L108-L116)
  - [播放顺序调整:132-138](file://src/api/advert.js#L132-L138)
  - [上传进度:143-149](file://src/api/advert.js#L143-L149)
  - [下载记录新增/完成:154-173](file://src/api/advert.js#L154-L173)
  - [爆款视频任务/进度:178-218](file://src/api/advert.js#L178-L218)

**章节来源**
- [src/api/advert.js:1-219](file://src/api/advert.js#L1-L219)

### 通用接口
- 接口职责
  - 图片上传、批量数据上报、系统字典查询。
- 关键点
  - 上传接口统一走prod-api前缀，支持antiGarbage参数。
  - 批量上报与日志上报使用独立签名头。
- 示例调用路径
  - [上传图片:6-8](file://src/api/common.ts#L6-L8)
  - [批量上报:20-26](file://src/api/common.ts#L20-L26)
  - [字典查询:31-36](file://src/api/common.ts#L31-L36)

**章节来源**
- [src/api/common.ts:1-37](file://src/api/common.ts#L1-L37)
- [src/utils/request/index.ts:163-200](file://src/utils/request/index.ts#L163-L200)

### 我的/账户相关接口
- 接口职责
  - 固定文本、昵称/头像修改、意见反馈、优惠券、订单、套餐、推广码、微信登录、支付、物流信息等。
- 关键点
  - GET/POST/PUT混合，部分接口带分页参数。
  - 支付接口直接透传数据至后端下单。
- 示例调用路径
  - [固定文本:6-11](file://src/api/mine.js#L6-L11)
  - [昵称/头像修改:16-26](file://src/api/mine.js#L16-L26)
  - [意见反馈:31-39](file://src/api/mine.js#L31-L39)
  - [优惠券列表/兑换/详情:44-142](file://src/api/mine.js#L44-L142)
  - [订单列表/详情:54-70](file://src/api/mine.js#L54-L70)
  - [套餐列表:75-80](file://src/api/mine.js#L75-L80)
  - [推广码查询姓名:85-90](file://src/api/mine.js#L85-L90)
  - [微信登录获取会话:95-100](file://src/api/mine.js#L95-L100)
  - [微信支付:105-111](file://src/api/mine.js#L105-L111)
  - [物流信息列表:179-184](file://src/api/mine.js#L179-L184)

**章节来源**
- [src/api/mine.js:1-186](file://src/api/mine.js#L1-L186)

### Agent相关接口
- 接口职责
  - 临时Agent聊天、历史消息查询、按URL下发文件、素材生成、任务与消息管理、营销规划、反馈、素材库等。
- 关键点
  - 通过moduleName=agent路由至agent-api模块。
  - 素材生成与聊天接口支持loading与toast控制。
- 示例调用路径
  - [发送消息/查询消息:8-26](file://src/api/agent-api.ts#L8-L26)
  - [按URL下发文件:31-37](file://src/api/agent-api.ts#L31-L37)
  - [素材生成:42-50](file://src/api/agent-api.ts#L42-L50)
  - [Agent子模块接口:6-121](file://src/api/agent.js#L6-L121)

**章节来源**
- [src/api/agent-api.ts:1-51](file://src/api/agent-api.ts#L1-L51)
- [src/api/agent.js:1-121](file://src/api/agent.js#L1-L121)

## 依赖关系分析
- 模块耦合
  - API模块仅依赖请求封装层与类型系统，低耦合高内聚。
  - 请求封装层依赖配置中心与类型系统，负责统一处理。
- 外部依赖
  - 网络：uni.request/uni.uploadFile
  - 加密：CryptoJS、JSEncrypt
  - JSON：circular-json-es6（循环引用处理）
- 可能的循环依赖
  - 未发现API模块间相互导入；请求封装层不依赖API模块，避免循环。

```mermaid
graph LR
U["用户模块(user.ts)"] --> REQ["请求封装(utils/request/index.ts)"]
DEV["设备模块(device.js)"] --> REQ
ADV["广告模块(advert.js)"] --> REQ
COM["通用模块(common.ts)"] --> REQ
MINE["我的模块(mine.js)"] --> REQ
AG_API["Agent接口(agent-api.ts)"] --> REQ
AG["Agent子模块(agent.js)"] --> REQ
REQ --> TYPES["类型(types/*)"]
REQ --> CFG["配置(config/index.js)"]
```

**图表来源**
- [src/api/user.ts:1-37](file://src/api/user.ts#L1-L37)
- [src/api/device.js:1-310](file://src/api/device.js#L1-L310)
- [src/api/advert.js:1-219](file://src/api/advert.js#L1-L219)
- [src/api/common.ts:1-37](file://src/api/common.ts#L1-L37)
- [src/api/mine.js:1-186](file://src/api/mine.js#L1-L186)
- [src/api/agent-api.ts:1-51](file://src/api/agent-api.ts#L1-L51)
- [src/api/agent.js:1-121](file://src/api/agent.js#L1-L121)
- [src/utils/request/index.ts:1-216](file://src/utils/request/index.ts#L1-L216)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

**章节来源**
- [src/utils/request/index.ts:1-216](file://src/utils/request/index.ts#L1-L216)
- [src/types/request.ts:1-56](file://src/types/request.ts#L1-L56)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

## 性能与稳定性
- 请求去重
  - 使用Set记录当前请求URL，避免重复提交导致资源浪费与竞态。
- 加载与提示
  - 通过showLoading/showToast控制全局加载与错误提示，减少UI抖动。
- 超时控制
  - 默认超时600秒，可根据接口特性调整。
- 加密传输
  - needEncryption开启时，对敏感数据进行对称加密并通过公钥加密密钥，降低明文泄露风险。
- 模块化路由
  - 通过moduleName区分common/agent模块，便于灰度与隔离。
- 文件上传
  - 统一上传入口，支持antiGarbage参数，减少重复上传成本。

**章节来源**
- [src/utils/request/index.ts:98-102](file://src/utils/request/index.ts#L98-L102)
- [src/utils/request/index.ts:104-109](file://src/utils/request/index.ts#L104-L109)
- [src/utils/request/index.ts:132-158](file://src/utils/request/index.ts#L132-L158)
- [src/utils/request/index.ts:203-216](file://src/utils/request/index.ts#L203-L216)

## 故障排查指南
- 常见错误与定位
  - 超时：请求失败回调中识别timeout关键字并toast提示。
  - 非200错误：除401/404外，默认toast返回msg。
  - 重复请求：控制台输出重复请求日志，避免并发问题。
- 定位步骤
  - 检查请求头：确认Authorization与clientid是否正确。
  - 检查模块路由：确认moduleName与baseUrl组合是否正确。
  - 检查加密：needEncryption开启时确认Encrypt-Key与lsencrypt头是否存在。
  - 检查环境：确认ENV与BASEURL指向正确环境。
- 建议
  - 在开发环境开启详细日志，观察请求地址、入参与返回。
  - 对高频接口增加缓存策略（如列表分页），减少网络压力。

**章节来源**
- [src/utils/request/index.ts:110-158](file://src/utils/request/index.ts#L110-L158)
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)

## 结论
本API层通过统一的请求封装与清晰的模块划分，实现了跨域、加密、模块路由、错误提示与上传等通用能力，为用户认证、设备管理、广告与通用能力提供了稳定一致的接口规范。建议后续在接口层面补充更细颗粒的参数校验与返回Schema，以进一步提升契约清晰度与可维护性。

## 附录

### 接口调用示例（路径指引）
- 用户认证
  - [刷新令牌:7-14](file://src/api/user.ts#L7-L14)
  - [登录:19-26](file://src/api/user.ts#L19-L26)
  - [获取用户信息:31-37](file://src/api/user.ts#L31-L37)
- 设备管理
  - [添加设备:17-30](file://src/api/device.js#L17-L30)
  - [删除设备:45-51](file://src/api/device.js#L45-L51)
  - [修改设备名称:78-86](file://src/api/device.js#L78-L86)
  - [获取设备详情:91-98](file://src/api/device.js#L91-L98)
  - [获取设备列表:103-110](file://src/api/device.js#L103-L110)
  - [检查/执行设备升级:35-73](file://src/api/device.js#L35-L73)
  - [设置定时开关机:154-161](file://src/api/device.js#L154-L161)
  - [播放模式查询/设置:188-204](file://src/api/device.js#L188-L204)
  - [播放/暂停/切换文件:220-226](file://src/api/device.js#L220-L226)
  - [设备状态查询:231-238](file://src/api/device.js#L231-L238)
  - [蓝牙开关/扫描/连接/音量:269-309](file://src/api/device.js#L269-L309)
- 广告相关
  - [素材列表:18-26](file://src/api/advert.js#L18-L26)
  - [素材详情:31-37](file://src/api/advert.js#L31-L37)
  - [已购列表:41-47](file://src/api/advert.js#L41-L47)
  - [任务列表/计数:51-66](file://src/api/advert.js#L51-L66)
  - [购买素材:71-77](file://src/api/advert.js#L71-L77)
  - [下发素材:82-93](file://src/api/advert.js#L82-L93)
  - [素材分镜:98-103](file://src/api/advert.js#L98-L103)
  - [意见/生成任务:108-116](file://src/api/advert.js#L108-L116)
  - [播放顺序调整:132-138](file://src/api/advert.js#L132-L138)
  - [上传进度:143-149](file://src/api/advert.js#L143-L149)
  - [下载记录新增/完成:154-173](file://src/api/advert.js#L154-L173)
  - [爆款视频任务/进度:178-218](file://src/api/advert.js#L178-L218)
- 通用
  - [上传图片:6-8](file://src/api/common.ts#L6-L8)
  - [批量上报:20-26](file://src/api/common.ts#L20-L26)
  - [字典查询:31-36](file://src/api/common.ts#L31-L36)
- 我的/账户
  - [固定文本:6-11](file://src/api/mine.js#L6-L11)
  - [昵称/头像修改:16-26](file://src/api/mine.js#L16-L26)
  - [意见反馈:31-39](file://src/api/mine.js#L31-L39)
  - [优惠券列表/兑换/详情:44-142](file://src/api/mine.js#L44-L142)
  - [订单列表/详情:54-70](file://src/api/mine.js#L54-L70)
  - [套餐列表:75-80](file://src/api/mine.js#L75-L80)
  - [推广码查询姓名:85-90](file://src/api/mine.js#L85-L90)
  - [微信登录获取会话:95-100](file://src/api/mine.js#L95-L100)
  - [微信支付:105-111](file://src/api/mine.js#L105-L111)
  - [物流信息列表:179-184](file://src/api/mine.js#L179-L184)
- Agent
  - [发送消息/查询消息:8-26](file://src/api/agent-api.ts#L8-L26)
  - [按URL下发文件:31-37](file://src/api/agent-api.ts#L31-L37)
  - [素材生成:42-50](file://src/api/agent-api.ts#L42-L50)
  - [Agent子模块接口:6-121](file://src/api/agent.js#L6-L121)

### 错误码与提示
- 统一响应结构
  - code：业务状态码
  - data：业务数据
  - msg：提示信息
- 错误处理
  - 非200且非401/404时，默认toast提示msg。
  - 超时：toast“请求超时”。

**章节来源**
- [src/utils/request/index.ts:118-128](file://src/utils/request/index.ts#L118-L128)
- [src/utils/request/index.ts:135-157](file://src/utils/request/index.ts#L135-L157)

### 安全与鉴权
- 鉴权头
  - Authorization: Bearer {access_token}
  - clientid: {client_id}
- 加密
  - needEncryption开启时，生成随机对称密钥并公钥加密，随请求头发送。
- 日志上报
  - 使用LOGAPPID、LOGSECRET生成HMAC-SHA256签名头。

**章节来源**
- [src/utils/request/index.ts:16-27](file://src/utils/request/index.ts#L16-L27)
- [src/utils/request/index.ts:203-216](file://src/utils/request/index.ts#L203-L216)
- [src/utils/request/index.ts:47-62](file://src/utils/request/index.ts#L47-L62)
- [src/config/index.js:36-37](file://src/config/index.js#L36-L37)

### 版本与环境
- 环境变量
  - VITE_APP_VERSION：区域标识（bj/hb/gz/sc/sit）
  - VITE_APP_ENV：环境标识（sit/dev/prod）
- 基础URL
  - 根据ENV映射不同集群域名。
- 应用ID
  - 根据区域映射不同小程序AppID。

**章节来源**
- [src/config/index.js:1-47](file://src/config/index.js#L1-L47)
- [package.json:7-29](file://package.json#L7-L29)