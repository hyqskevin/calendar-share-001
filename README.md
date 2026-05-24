# 日程共享平台

一个基于 Nuxt.js 3 + PostgreSQL 的日程共享应用。

## 技术栈

- **前端框架**: Nuxt.js 3 (Vue 3 + Nitro SSR)
- **状态管理**: Pinia
- **后端**: Nuxt Nitro API（原生 Node.js REST API）
- **数据库**: PostgreSQL 16
- **ORM**: Prisma
- **认证**: JWT (Access 15min + Refresh 7d)

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 配置数据库和 JWT 密钥
```

### 3. 初始化数据库

```bash
npx prisma generate
npx prisma db push
```

### 4. 启动开发服务器

```bash
npm run dev
```

### 5. 监控（可选）

**PM2 Plus（推荐）:**
```bash
pm2 link <public_key> <private_key>
```

**Prometheus + Grafana:**
```bash
npm install prom-client
# 启用 /metrics 端点
```

健康检查：`GET /health` | 指标：`GET /metrics`

## 主要功能

- ✅ 用户注册/登录 (JWT 认证)
- ✅ 创建/编辑/删除日程
- ✅ 邀请用户参与日程
- ✅ 生成邀请密钥（24+字符安全密钥）
- ✅ 使用密钥加入日程
- ✅ 申请加入/申请不来
- ✅ 隐私控制（默认拒绝原则）
- ✅ 时间冲突检测

## 项目结构

```
calendar-share-web/
├── prisma/
│   └── schema.prisma      # 数据模型
├── server/
│   ├── api/               # API 路由
│   │   ├── auth/          # 认证接口
│   │   ├── events/        # 日程接口
│   │   ├── invitations/   # 邀请接口
│   │   ├── requests/      # 申请接口
│   │   └── users/         # 用户接口
│   ├── middleware/         # 中间件
│   └── utils/             # 工具函数
├── stores/                # Pinia 状态管理
├── pages/                 # 页面组件
├── layouts/               # 布局组件
├── middleware/            # 路由中间件
└── nuxt.config.ts         # 配置文件
```

## API 概览

### 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/register | 注册 |
| POST | /api/auth/login | 登录 |
| POST | /api/auth/refresh | 刷新 Token |
| POST | /api/auth/logout | 登出 |
| GET | /api/auth/me | 获取当前用户 |

### 日程

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/events | 日程列表 |
| POST | /api/events | 创建日程 |
| GET | /api/events/:id | 日程详情 |
| PATCH | /api/events/:id | 更新日程 |
| DELETE | /api/events/:id | 删除日程 |
| POST | /api/events/:id/invitations | 邀请用户 |
| POST | /api/events/:id/keys | 生成邀请密钥 |
| POST | /api/events/:id/requests | 申请加入/不来 |

### 其他

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/join/:key | 使用密钥加入 |
| PATCH | /api/invitations/:id | 响应邀请 |
| PATCH | /api/requests/:id | 处理申请 |
| GET | /api/users/search | 搜索用户 |

## 安全特性

- JWT Access Token 15 分钟有效期
- Refresh Token 7 天有效期，使用 HttpOnly Cookie 存储
- Token Version 机制实现主动失效
- 邀请密钥使用 48 字符随机字符串（24 bytes hex）
- 隐私控制：默认拒绝原则

## 许可证

MIT
