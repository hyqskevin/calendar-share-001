// 日程共享平台 - Nuxt 配置文件

export default defineNuxtConfig({
  devtools: { enabled: true },

  // 服务端运行时配置
  runtimeConfig: {
    // 公开配置（客户端可访问）
    public: {
      appName: '日程共享平台',
      apiBaseUrl: process.env.API_BASE_URL || '',
    },
    // 私有配置（仅服务端可访问）
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'your-access-secret-change-in-production',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-in-production',
  },

  // TypeScript 配置
  typescript: {
    strict: true,
    typeCheck: false, // 禁用以避免 vue-tsc 依赖问题，生产环境可开启
  },

  // CSS 配置
  css: ['~/assets/styles/main.css'],

  // 插件
  plugins: [],

  // 自动导入
  imports: {
    dirs: ['stores', 'composables'],
  },

  // Pinia 状态管理
  pinia: {
    storesDirs: ['./stores/**'],
  },

  // 应用配置
  app: {
    head: {
      title: '日程共享平台',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '一个简洁的日程共享平台' },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      ],
    },
  },

  // 路由中间件
  router: {
    middleware: ['auth'],
  },

  // Nitro 服务器配置
  nitro: {
    // 生产环境压缩
    compressPublicAssets: true,
  },

  // Prisma 配置（开发支持）
  experimental: {
    // 开启原生 Prisma 支持
    prisma: true,
  },
})
