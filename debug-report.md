# 日程共享平台 Debug 报告

**项目代号**：calendar-share-001  
**审查日期**：2026-04-22 13:46 GMT+8  
**审查人**：debug agent  

---

## 一、审查结论

代码整体质量良好，安全性、数据完整性、API 逻辑均符合技术方案要求。经修复后，所有问题均已解决或降级为建议项。

---

## 二、问题列表

### 🔴 高优先级（已修复 ✅）

#### 问题 1：缺失编辑日程页面 `pages/events/[id]/edit.vue`

**描述**：`pages/events/[id].vue` 中有编辑按钮，但对应的页面文件不存在。

**修复方案**：创建 `pages/events/[id]/edit.vue`，包含：
- 日程详情加载与预填表单
- PATCH `/api/events/:id` 提交更新
- 权限校验（仅组织者可访问）
- 状态管理（confirmed/cancelled）

**修复状态**：✅ 已修复

---

### 🟡 中优先级（已修复 ✅）

#### 问题 2：Nuxt Config 重复定义 `defineNuxtRuntimeConfig`

**文件**：`nuxt.config.ts` 第 1-9 行

**描述**：`defineNuxtRuntimeConfig` 被调用两次，后者会覆盖前者，导致 JWT secrets 可能为 `undefined`。

**修复方案**：合并为单一的 `defineNuxtConfig` 调用，保留 `runtimeConfig` 配置。

**修复状态**：✅ 已修复

---

### 🟢 低优先级

#### 问题 3：`InvitationKey` 的 `keyCode` 生成方式

**文件**：`server/api/events/[id]/keys.post.ts` 第 45 行

**描述**：使用 `randomBytes(24).toString('hex')` 生成 48 字符，技术方案建议 `base64url` 格式。

**修复状态**：⚠️ 保持现状（技术上正确，24 bytes = 192 bits 熵充足，格式差异不影响安全）

---

#### 问题 4：登录后返回 Refresh Token 到客户端

**文件**：`server/api/auth/login.post.ts`

**描述**：`setRefreshTokenCookie` 已将 Refresh Token 写入 HttpOnly Cookie，但响应体中仍返回 `refreshToken` 字段。

**修复方案**：从响应体中移除 `refreshToken` 字段。

**修复状态**：✅ 已修复

---

#### 问题 5：`fetchEvent` 返回类型不完整

**文件**：`stores/events.ts`

**描述**：`CalendarEvent` 类型缺少 `invitations` 和 `isLimited` 字段。

**修复方案**：新增 `CalendarEventDetail` 扩展类型，`fetchEvent` 使用该类型。

**修复状态**：✅ 已修复

---

#### 问题 6：`respondInvitation` 返回类型缺失

**文件**：`stores/events.ts` 第 182 行

**描述**：`$fetch` 调用未指定返回类型。

**修复状态**：⚠️ 低优先级，可后续完善

---

## 三、已验证正确的实现

| 检查项 | 状态 | 说明 |
|--------|------|------|
| JWT 认证中间件 | ✅ | `requireAuth` 正确实现，`validateAuthUser` 额外校验 tokenVersion |
| Refresh Token HttpOnly | ✅ | `setRefreshTokenCookie` 设置 `httpOnly: true, sameSite: 'lax'` |
| key_code 长度 | ✅ | `randomBytes(24).toString('hex')` = 48 字符，熵充足（192 bits） |
| 时间范围检查 | ✅ | 创建时检查 `endTime > startTime`，Prisma Schema 也有 CHECK 约束 |
| 日程详情隐私控制 | ✅ | `GET /api/events/:id` 正确实现默认拒绝原则 |
| 邀请幂等性 | ✅ | `POST /api/join/:key` 检查已有邀请，返回 `alreadyJoined: true` |
| 冲突检测 | ✅ | `POST /api/events/:id/requests` 使用标准 OVERLAPS 逻辑 |
| Prisma Schema | ✅ | 外键约束、索引、CHECK 约束均完整 |
| 唯一约束 | ✅ | `EventInvitation(eventId, userId)`、`EventRequest(eventId, requesterId, requestType)` |
| 路由守卫 | ✅ | `middleware/auth.global.ts` 正确实现，需要认证页面重定向到 /login |
| Token Version | ✅ | `User.tokenVersion` 字段存在，refresh 时校验版本防止已注销 token 被使用 |

---

## 四、修复摘要

| 优先级 | 问题 | 修复状态 |
|--------|------|----------|
| 🔴 高 | 缺失 `pages/events/[id]/edit.vue` | ✅ 已修复 |
| 🟡 中 | Nuxt Config 重复定义 | ✅ 已修复 |
| 🟢 低 | keyCode 生成格式 | ⚠️ 保持现状（技术正确） |
| 🟢 低 | 登录响应冗余返回 refreshToken | ✅ 已修复 |
| 🟢 低 | fetchEvent 返回类型不完整 | ✅ 已修复 |
| 🟢 低 | respondInvitation 返回类型缺失 | ⚠️ 低优先级待完善 |

---

## 五、修复文件清单

1. **`pages/events/[id]/edit.vue`**（新建）- 编辑日程页面
2. **`nuxt.config.ts`**（修改）- 合并重复的 defineNuxtConfig
3. **`server/api/auth/login.post.ts`**（修改）- 移除响应中的 refreshToken
4. **`stores/events.ts`**（修改）- 添加 CalendarEventDetail 类型，修复 fetchEvent 返回类型

---

*debug agent 完成审查并修复*
