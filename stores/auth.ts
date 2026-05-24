// 认证状态管理
import { defineStore } from 'pinia'
import type { Ref } from 'vue'

export interface User {
  id: string
  email: string
  username: string
  avatarUrl: string | null
}

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const user: Ref<User | null> = ref(null)
  const accessToken: Ref<string | null> = ref(null)
  const isLoading: Ref<boolean> = ref(false)

  // 计算属性
  const isLoggedIn = computed(() => !!accessToken.value && !!user.value)

  // ============================================================
  // 注册
  // ============================================================
  async function register(email: string, username: string, password: string) {
    isLoading.value = true
    try {
      const response = await $fetch<{
        user: User
        accessToken: string
        refreshToken: string
      }>('/api/auth/register', {
        method: 'POST',
        body: { email, username, password },
      })

      user.value = response.user
      accessToken.value = response.accessToken

      // 存储到 localStorage
      if (import.meta.client) {
        localStorage.setItem('accessToken', response.accessToken)
      }

      return response
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 登录
  // ============================================================
  async function login(email: string, password: string) {
    isLoading.value = true
    try {
      const response = await $fetch<{
        user: User
        accessToken: string
        refreshToken: string
      }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })

      user.value = response.user
      accessToken.value = response.accessToken

      // 存储到 localStorage
      if (import.meta.client) {
        localStorage.setItem('accessToken', response.accessToken)
      }

      return response
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 登出
  // ============================================================
  async function logout() {
    try {
      await $fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken.value}`,
        },
      })
    } catch {
      // 忽略错误
    } finally {
      // 清除本地状态
      user.value = null
      accessToken.value = null

      if (import.meta.client) {
        localStorage.removeItem('accessToken')
      }

      // 跳转到登录页
      await navigateTo('/login')
    }
  }

  // ============================================================
  // 刷新 Token
  // ============================================================
  async function refreshToken(): Promise<boolean> {
    try {
      const response = await $fetch<{
        accessToken: string
        refreshToken: string
      }>('/api/auth/refresh', {
        method: 'POST',
      })

      accessToken.value = response.accessToken

      if (import.meta.client) {
        localStorage.setItem('accessToken', response.accessToken)
      }

      return true
    } catch {
      // 刷新失败，清除登录状态
      user.value = null
      accessToken.value = null

      if (import.meta.client) {
        localStorage.removeItem('accessToken')
      }

      return false
    }
  }

  // ============================================================
  // 获取当前用户信息
  // ============================================================
  async function fetchMe() {
    // 先尝试从 localStorage 恢复 token
    if (import.meta.client) {
      const savedToken = localStorage.getItem('accessToken')
      if (savedToken && !accessToken.value) {
        accessToken.value = savedToken
      }
    }

    if (!accessToken.value) {
      return null
    }

    try {
      const response = await $fetch<User>('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${accessToken.value}`,
        },
      })

      user.value = response
      return response
    } catch {
      // 获取失败，尝试刷新 token
      const refreshed = await refreshToken()
      if (refreshed) {
        return fetchMe()
      }
      return null
    }
  }

  // ============================================================
  // 初始化（从 localStorage 恢复状态）
  // ============================================================
  async function init() {
    if (import.meta.client) {
      const savedToken = localStorage.getItem('accessToken')
      if (savedToken) {
        accessToken.value = savedToken
        await fetchMe()
      }
    }
  }

  return {
    // 状态
    user,
    accessToken,
    isLoading,
    // 计算属性
    isLoggedIn,
    // 方法
    register,
    login,
    logout,
    refreshToken,
    fetchMe,
    init,
  }
})
