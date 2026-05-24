// 认证路由守卫
export default defineNuxtRouteMiddleware(async (to) => {
  // 不需要认证的路径
  const publicPaths = ['/login', '/register']
  if (publicPaths.includes(to.path)) {
    return
  }

  // 初始化认证状态
  const authStore = useAuthStore()
  await authStore.init()

  // 需要认证但未登录
  if (!authStore.isLoggedIn) {
    return navigateTo('/login')
  }
})
