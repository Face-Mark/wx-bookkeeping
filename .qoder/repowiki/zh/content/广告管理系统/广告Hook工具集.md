# 广告Hook工具集

<cite>
**本文档引用的文件**
- [src/hooks/advert.ts](file://src/hooks/advert.ts)
- [src/hooks/useAgent.ts](file://src/hooks/useAgent.ts)
- [src/hooks/useBindGift.ts](file://src/hooks/useBindGift.ts)
- [src/stores/advert.ts](file://src/stores/advert.ts)
- [src/api/advert.js](file://src/api/advert.js)
- [src/utils/sse.js](file://src/utils/sse.js)
- [src/types/advert.ts](file://src/types/advert.ts)
- [src/types/agent.ts](file://src/types/agent.ts)
- [src/components/bindGiftPop.vue](file://src/components/bindGiftPop.vue)
- [src/subpackAdvert/pages/advertDetail.vue](file://src/subpackAdvert/pages/advertDetail.vue)
- [src/subpackAdvert/pages/agent/index.vue](file://src/subpackAdvert/pages/agent/index.vue)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖分析](#依赖分析)
7. [性能考虑](#性能考虑)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介

广告Hook工具集是一套专为UniApp应用设计的广告相关状态管理和业务逻辑封装工具。该工具集提供了三个核心Hook：广告状态管理Hook、代理功能Hook和绑定礼物Hook，旨在简化广告功能的开发流程，提升代码复用性和维护性。

本工具集采用现代化的Vue 3 Composition API设计，结合Pinia状态管理库，实现了完整的广告生命周期管理，包括素材下载、设备下发、进度跟踪、SSE实时通信等功能。所有Hook都经过精心设计，确保良好的性能表现和用户体验。

## 项目结构

广告Hook工具集位于项目的`src/hooks`目录下，配合相应的API层、类型定义和UI组件共同构成完整的广告功能体系。

```mermaid
graph TB
subgraph "Hooks层"
A[src/hooks/advert.ts]
B[src/hooks/useAgent.ts]
C[src/hooks/useBindGift.ts]
end
subgraph "Stores层"
D[src/stores/advert.ts]
end
subgraph "API层"
E[src/api/advert.js]
end
subgraph "Utils层"
F[src/utils/sse.js]
end
subgraph "Types层"
G[src/types/advert.ts]
H[src/types/agent.ts]
end
subgraph "Components层"
I[src/components/bindGiftPop.vue]
end
A --> E
B --> F
B --> E
C --> E
D --> E
A --> D
B --> G
B --> H
C --> G
```

**图表来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)

**章节来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)

## 核心组件

### 广告Hook (advert.ts)

广告Hook提供了完整的广告素材管理功能，包括下载、使用、购买和设备下发等核心操作。

主要功能特性：
- 素材下载管理（免费/付费素材区分）
- 设备下发进度跟踪
- 用户余额检查
- 埋点事件上报

### 代理Hook (useAgent.ts)

代理Hook实现了基于SSE的AI代理对话功能，支持多步骤的视频生成流程。

主要功能特性：
- SSE实时流式通信
- 多步骤工作流管理
- 历史消息恢复
- 前后台切换恢复

### 绑定礼物Hook (useBindGift.ts)

绑定礼物Hook专门处理设备绑定时的礼包查询和领取功能。

主要功能特性：
- 设备SN查询礼包
- 礼包弹窗管理
- 领取状态跟踪
- 异步回调处理

**章节来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)

## 架构概览

广告Hook工具集采用分层架构设计，确保各组件职责清晰、耦合度低。

```mermaid
graph TB
subgraph "UI层"
UI1[广告详情页]
UI2[代理页面]
UI3[绑定礼物弹窗]
end
subgraph "Hook层"
H1[useAdvertFn]
H2[useAgent]
H3[useBindGift]
end
subgraph "Store层"
S1[广告Store]
S2[用户Store]
S3[页面Store]
end
subgraph "API层"
A1[广告API]
A2[代理API]
A3[设备API]
end
subgraph "工具层"
T1[SSE工具]
T2[事件上报]
T3[存储管理]
end
UI1 --> H1
UI2 --> H2
UI3 --> H3
H1 --> S1
H2 --> S2
H3 --> S3
H1 --> A1
H2 --> A2
H3 --> A3
H2 --> T1
H1 --> T2
H3 --> T3
S1 --> A1
S2 --> A2
S3 --> A3
```

**图表来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)
- [src/stores/advert.ts:1-448](file://src/stores/advert.ts#L1-L448)

## 详细组件分析

### 广告Hook详细分析

#### 核心功能实现

广告Hook通过多个函数实现不同的广告操作：

```mermaid
flowchart TD
Start([开始]) --> CheckLogin[检查用户登录状态]
CheckLogin --> IsLoggedIn{是否已登录?}
IsLoggedIn --> |否| Return[返回空值]
IsLoggedIn --> |是| CheckType[检查素材类型]
CheckType --> IsFree{免费素材?}
IsFree --> |是| Download[直接下载]
IsFree --> |否| CheckBalance[检查用户余额]
CheckBalance --> HasBalance{余额充足?}
HasBalance --> |是| Use[使用素材]
HasBalance --> |否| Buy[购买素材]
Download --> Success[操作成功]
Use --> Success
Buy --> Success
Return --> End([结束])
Success --> End
```

**图表来源**
- [src/hooks/advert.ts:13-83](file://src/hooks/advert.ts#L13-L83)

#### 参数传递和返回值处理

广告Hook的参数设计遵循单一职责原则：

| 函数 | 输入参数 | 返回值 | 用途 |
|------|----------|--------|------|
| downloadAdvertFn | advert对象 | Promise | 下载广告素材 |
| useAdvertFn | advert对象 | 结果对象 | 使用广告素材 |
| buyAdvertFn | advert对象 | Promise | 购买广告素材 |
| setAdvertToDevice | advertDetail, device | Promise | 下发到设备 |

#### 副作用管理

广告Hook通过以下方式管理副作用：
- 使用Pinia Store进行全局状态管理
- 通过事件总线进行跨组件通信
- 统一的错误处理和用户提示

**章节来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/stores/advert.ts:1-448](file://src/stores/advert.ts#L1-L448)

### 代理Hook详细分析

#### SSE通信机制

代理Hook实现了复杂的SSE（Server-Sent Events）通信机制：

```mermaid
sequenceDiagram
participant Client as 客户端
participant Hook as useAgent Hook
participant SSE as SSE实例
participant Server as 服务器
Client->>Hook : sendMessage()
Hook->>Hook : 构建消息体
Hook->>SSE : initSSE()
Hook->>SSE : start()
SSE->>Server : 建立SSE连接
Server-->>SSE : 流式数据推送
SSE-->>Hook : onMessage回调
Hook->>Hook : processSSEMessage()
Hook-->>Client : 更新UI状态
Note over Client,SSE : 支持前后台切换恢复
```

**图表来源**
- [src/hooks/useAgent.ts:104-171](file://src/hooks/useAgent.ts#L104-L171)
- [src/utils/sse.js:239-415](file://src/utils/sse.js#L239-L415)

#### 多步骤工作流管理

代理Hook支持三种主要的工作流步骤：

| 步骤 | 类型 | 功能描述 |
|------|------|----------|
| 1 | 图片生成 | 生成视频分镜头图片 |
| 2 | 视频生成 | 生成视频片段 |
| 3 | 视频合成 | 合成完整视频 |

#### 状态同步机制

代理Hook通过以下机制确保状态同步：

```mermaid
stateDiagram-v2
[*] --> 空闲
空闲 --> 创建任务 : createTask()
创建任务 --> 初始化SSE : initSSE()
初始化SSE --> 发送消息 : sendMessage()
发送消息 --> SSE运行中 : sse.start()
SSE运行中 --> 处理消息 : onMessage()
处理消息 --> SSE完成 : onComplete()
SSE完成 --> 空闲 : 重置状态
SSE运行中 --> 暂停 : pauseSSE()
暂停 --> 恢复 : resumeSSE()
恢复 --> SSE运行中 : 重新连接
```

**图表来源**
- [src/hooks/useAgent.ts:482-613](file://src/hooks/useAgent.ts#L482-L613)

**章节来源**
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/utils/sse.js:1-800](file://src/utils/sse.js#L1-L800)

### 绑定礼物Hook详细分析

#### 弹窗状态管理

绑定礼物Hook通过响应式状态管理弹窗的显示和隐藏：

```mermaid
stateDiagram-v2
[*] --> 隐藏
隐藏 --> 显示 : queryGiftBySn()
显示 --> 隐藏 : closeGiftPop()
显示 --> 隐藏 : receiveGift()
隐藏 --> 重置 : resetGiftState()
重置 --> 隐藏 : 重置完成
```

**图表来源**
- [src/hooks/useBindGift.ts:33-42](file://src/hooks/useBindGift.ts#L33-L42)

#### 异步回调处理

绑定礼物Hook支持灵活的异步回调配置：

| 回调类型 | 触发时机 | 用途 |
|----------|----------|------|
| onNoGift | 无礼包时 | 触发外部刷新逻辑 |
| onReceiveSuccess | 领取成功后 | 刷新设备列表或状态 |

**章节来源**
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)
- [src/components/bindGiftPop.vue:1-251](file://src/components/bindGiftPop.vue#L1-L251)

## 依赖分析

### 组件耦合关系

广告Hook工具集的依赖关系呈现清晰的层次化结构：

```mermaid
graph TB
subgraph "外部依赖"
D1[Vue 3]
D2[Pinia]
D3[UniApp]
D4[axios]
end
subgraph "内部模块"
M1[广告Hook]
M2[代理Hook]
M3[绑定礼物Hook]
M4[广告Store]
M5[API层]
M6[SSE工具]
end
D1 --> M1
D1 --> M2
D1 --> M3
D2 --> M4
D3 --> M5
D4 --> M5
M1 --> M4
M1 --> M5
M2 --> M6
M2 --> M5
M3 --> M5
```

**图表来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)

### 数据流分析

广告Hook工具集的数据流遵循单向数据流原则：

```mermaid
flowchart LR
subgraph "用户交互"
U1[点击下载]
U2[点击使用]
U3[点击购买]
U4[点击领取]
end
subgraph "Hook处理"
H1[广告Hook]
H2[代理Hook]
H3[绑定礼物Hook]
end
subgraph "状态管理"
S1[Pinia Store]
S2[本地存储]
end
subgraph "API调用"
A1[广告API]
A2[代理API]
A3[设备API]
end
U1 --> H1
U2 --> H1
U3 --> H1
U4 --> H3
H1 --> S1
H2 --> S1
H3 --> S1
H1 --> A1
H2 --> A2
H3 --> A3
S1 --> S2
S2 --> H1
S2 --> H2
S2 --> H3
```

**图表来源**
- [src/stores/advert.ts:1-448](file://src/stores/advert.ts#L1-L448)
- [src/api/advert.js:1-219](file://src/api/advert.js#L1-L219)

**章节来源**
- [src/hooks/advert.ts:1-166](file://src/hooks/advert.ts#L1-L166)
- [src/hooks/useAgent.ts:1-651](file://src/hooks/useAgent.ts#L1-L651)
- [src/hooks/useBindGift.ts:1-145](file://src/hooks/useBindGift.ts#L1-L145)

## 性能考虑

### 内存管理

广告Hook工具集采用了多项内存优化策略：

1. **单例模式**：广告Store使用单例模式确保内存效率
2. **定时器清理**：及时清理SSE连接和定时器
3. **状态重置**：操作完成后及时重置Hook状态

### 网络优化

1. **请求去重**：API层对相同URL的请求进行去重处理
2. **批量操作**：支持批量设备下发减少网络请求
3. **缓存策略**：合理使用本地存储减少重复请求

### UI渲染优化

1. **条件渲染**：根据状态动态控制组件渲染
2. **懒加载**：瀑布流组件支持懒加载
3. **虚拟滚动**：大量数据时使用虚拟滚动技术

## 故障排除指南

### 常见问题及解决方案

#### SSE连接失败

**问题症状**：代理对话无法接收实时消息

**诊断步骤**：
1. 检查网络连接状态
2. 验证SSE服务端是否正常运行
3. 查看浏览器控制台错误信息

**解决方案**：
- 实现自动重连机制
- 添加连接状态监控
- 提供手动重连按钮

#### 设备下发失败

**问题症状**：广告无法下发到目标设备

**诊断步骤**：
1. 检查设备在线状态
2. 验证设备SN格式正确性
3. 确认设备存储空间充足

**解决方案**：
- 实现重试机制
- 提供错误详情展示
- 支持手动重试操作

#### 余额不足

**问题症状**：购买或使用广告时提示余额不足

**诊断步骤**：
1. 检查用户账户状态
2. 验证VIP权限有效期
3. 确认剩余次数计算正确

**解决方案**：
- 提供充值引导
- 显示详细的余额信息
- 支持多种充值方式

**章节来源**
- [src/hooks/useAgent.ts:615-621](file://src/hooks/useAgent.ts#L615-L621)
- [src/hooks/advert.ts:143-155](file://src/hooks/advert.ts#L143-L155)

## 结论

广告Hook工具集通过精心设计的架构和实现，为UniApp应用提供了完整的广告功能解决方案。该工具集具有以下优势：

1. **模块化设计**：每个Hook都有明确的职责分工
2. **状态管理**：完善的Pinia状态管理确保数据一致性
3. **错误处理**：健壮的错误处理机制提升用户体验
4. **性能优化**：多维度的性能优化策略
5. **扩展性**：清晰的接口设计便于功能扩展

通过本文档的详细分析，开发者可以更好地理解和使用这套广告Hook工具集，在实际项目中实现高效、稳定的广告功能开发。

## 附录

### Hook使用最佳实践

1. **Hook组合使用**：合理组合不同Hook实现复杂业务逻辑
2. **状态同步**：确保Hook状态与UI状态保持同步
3. **错误边界**：为Hook操作设置适当的错误边界
4. **性能监控**：定期监控Hook的性能表现
5. **测试策略**：为Hook编写全面的单元测试

### API接口规范

所有Hook都遵循统一的API接口规范，确保调用的一致性和可靠性。接口设计遵循RESTful风格，参数验证严格，返回值格式标准化。