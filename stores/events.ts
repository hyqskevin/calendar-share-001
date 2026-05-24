// 日程状态管理
import { defineStore } from 'pinia'
import type { Ref } from 'vue'
import { useAuthStore } from './auth'

export interface CalendarEvent {
  id: string
  organizerId: string
  title: string
  description?: string
  startTime: string
  endTime: string
  timezone: string
  location?: string
  visibility: 'private' | 'public'
  status: 'confirmed' | 'cancelled'
  maxAttendees: number
  createdAt: string
  updatedAt: string
  organizer?: {
    id: string
    username: string
    avatarUrl?: string
  }
  role?: 'organizer' | 'attendee'
  invitationStatus?: 'pending' | 'accepted' | 'declined' | 'removed'
}

// 日程详情扩展类型（包含邀请列表）
export interface CalendarEventDetail extends CalendarEvent {
  invitations?: Array<{
    id: string
    userId: string
    role: string
    status: string
    respondedAt?: string | null
    user?: { id: string; username: string; avatarUrl?: string }
    inviter?: { id: string; username: string; avatarUrl?: string }
  }>
  isLimited?: boolean
}

export interface CreateEventData {
  title: string
  description?: string
  startTime: string
  endTime: string
  timezone?: string
  location?: string
  visibility?: 'private' | 'public'
  maxAttendees?: number
}

export interface UpdateEventData {
  title?: string
  description?: string
  startTime?: string
  endTime?: string
  timezone?: string
  location?: string
  visibility?: 'private' | 'public'
  status?: 'confirmed' | 'cancelled'
  maxAttendees?: number
}

export const useEventsStore = defineStore('events', () => {
  // 状态
  const events: Ref<CalendarEvent[]> = ref([])
  const currentEvent: Ref<CalendarEvent | null> = ref(null)
  const isLoading: Ref<boolean> = ref(false)
  const total: Ref<number> = ref(0)
  const page: Ref<number> = ref(1)
  const limit: Ref<number> = ref(20)

  // 获取 auth store
  const authStore = useAuthStore()

  // 通用请求头
  const authHeaders = computed(() => ({
    Authorization: `Bearer ${authStore.accessToken}`,
  }))

  // ============================================================
  // 获取日程列表
  // ============================================================
  async function fetchEvents(params?: {
    page?: number
    limit?: number
    status?: 'confirmed' | 'cancelled'
    from?: string
    to?: string
  }) {
    isLoading.value = true
    try {
      const query = new URLSearchParams()
      if (params?.page) query.set('page', String(params.page))
      if (params?.limit) query.set('limit', String(params.limit))
      if (params?.status) query.set('status', params.status)
      if (params?.from) query.set('from', params.from)
      if (params?.to) query.set('to', params.to)

      const response = await $fetch<{
        events: CalendarEvent[]
        total: number
        page: number
        limit: number
        totalPages: number
      }>(`/api/events?${query.toString()}`, {
        headers: authHeaders.value,
      })

      events.value = response.events
      total.value = response.total
      page.value = response.page
      limit.value = response.limit

      return response
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 获取单个日程详情
  // ============================================================
  async function fetchEvent(id: string) {
    isLoading.value = true
    try {
      const response = await $fetch<CalendarEventDetail>(`/api/events/${id}`, {
        headers: authHeaders.value,
      })

      currentEvent.value = response as CalendarEvent
      return response
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 创建日程
  // ============================================================
  async function createEvent(data: CreateEventData) {
    isLoading.value = true
    try {
      const response = await $fetch<{ event: CalendarEvent }>('/api/events', {
        method: 'POST',
        headers: authHeaders.value,
        body: data,
      })

      // 添加到列表开头
      events.value.unshift(response.event)
      total.value++

      return response.event
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 更新日程
  // ============================================================
  async function updateEvent(id: string, data: UpdateEventData) {
    isLoading.value = true
    try {
      const response = await $fetch<{ event: CalendarEvent }>(`/api/events/${id}`, {
        method: 'PATCH',
        headers: authHeaders.value,
        body: data,
      })

      // 更新列表中的记录
      const index = events.value.findIndex((e) => e.id === id)
      if (index !== -1) {
        events.value[index] = { ...events.value[index], ...response.event }
      }

      // 更新当前日程
      if (currentEvent.value?.id === id) {
        currentEvent.value = { ...currentEvent.value, ...response.event }
      }

      return response.event
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 删除日程
  // ============================================================
  async function deleteEvent(id: string) {
    isLoading.value = true
    try {
      await $fetch(`/api/events/${id}`, {
        method: 'DELETE',
        headers: authHeaders.value,
      })

      // 从列表中移除
      events.value = events.value.filter((e) => e.id !== id)
      total.value--

      // 清除当前日程
      if (currentEvent.value?.id === id) {
        currentEvent.value = null
      }
    } finally {
      isLoading.value = false
    }
  }

  // ============================================================
  // 邀请用户
  // ============================================================
  async function inviteUser(eventId: string, userId: string) {
    const response = await $fetch(`/api/events/${eventId}/invitations`, {
      method: 'POST',
      headers: authHeaders.value,
      body: { userId },
    })
    return response
  }

  // ============================================================
  // 生成邀请密钥
  // ============================================================
  async function generateKey(eventId: string, maxUses?: number, expiresAt?: string) {
    const response = await $fetch<{
      id: string
      keyCode: string
      maxUses: number
      usedCount: number
      expiresAt: string | null
      url: string
    }>(`/api/events/${eventId}/keys`, {
      method: 'POST',
      headers: authHeaders.value,
      body: { maxUses, expiresAt },
    })
    return response
  }

  // ============================================================
  // 申请加入/申请不来
  // ============================================================
  async function createRequest(
    eventId: string,
    requestType: 'join' | 'decline',
    reason?: string,
    conflictEventId?: string
  ) {
    const response = await $fetch(`/api/events/${eventId}/requests`, {
      method: 'POST',
      headers: authHeaders.value,
      body: { requestType, reason, conflictEventId },
    })
    return response
  }

  // ============================================================
  // 响应邀请
  // ============================================================
  async function respondInvitation(invitationId: string, status: 'accepted' | 'declined') {
    const response = await $fetch(`/api/invitations/${invitationId}`, {
      method: 'PATCH',
      headers: authHeaders.value,
      body: { status },
    })
    return response
  }

  // ============================================================
  // 处理申请
  // ============================================================
  async function respondRequest(requestId: string, status: 'approved' | 'rejected') {
    const response = await $fetch(`/api/requests/${requestId}`, {
      method: 'PATCH',
      headers: authHeaders.value,
      body: { status },
    })
    return response
  }

  // ============================================================
  // 搜索用户
  // ============================================================
  async function searchUsers(query: string, limit?: number) {
    const params = new URLSearchParams({ query })
    if (limit) params.set('limit', String(limit))

    const response = await $fetch<{
      users: Array<{ id: string; username: string; email: string; avatarUrl?: string }>
      total: number
    }>(`/api/users/search?${params.toString()}`, {
      headers: authHeaders.value,
    })
    return response
  }

  // ============================================================
  // 使用密钥加入日程
  // ============================================================
  async function joinByKey(keyCode: string) {
    const response = await $fetch(`/api/join/${keyCode}`, {
      method: 'POST',
      headers: authHeaders.value,
    })
    return response
  }

  // ============================================================
  // 清除状态
  // ============================================================
  function clearState() {
    events.value = []
    currentEvent.value = null
    total.value = 0
    page.value = 1
  }

  return {
    // 状态
    events,
    currentEvent,
    isLoading,
    total,
    page,
    limit,
    // 方法
    fetchEvents,
    fetchEvent,
    createEvent,
    updateEvent,
    deleteEvent,
    inviteUser,
    generateKey,
    createRequest,
    respondInvitation,
    respondRequest,
    searchUsers,
    joinByKey,
    clearState,
  }
})
