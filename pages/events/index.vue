// 日程列表页
<template>
  <div class="events-page">
    <div class="page-header">
      <h1>我的日程</h1>
      <NuxtLink to="/events/create" class="btn-create">创建日程</NuxtLink>
    </div>

    <div v-if="isLoading" class="loading">加载中...</div>

    <div v-else-if="events.length === 0" class="empty-state">
      <p>还没有日程，创建一个开始吧！</p>
      <NuxtLink to="/events/create" class="btn-create-empty">创建第一个日程</NuxtLink>
    </div>

    <div v-else class="events-list">
      <div v-for="event in events" :key="event.id" class="event-card">
        <div class="event-header">
          <div class="event-title-row">
            <h3>{{ event.title }}</h3>
            <span :class="['badge', getBadgeClass(event)]">
              {{ getBadgeText(event) }}
            </span>
          </div>
          <span :class="['status-badge', event.status]">
            {{ event.status === 'confirmed' ? '已确认' : '已取消' }}
          </span>
        </div>

        <div class="event-time">
          📅 {{ formatDateTime(event.startTime) }} - {{ formatDateTime(event.endTime) }}
        </div>

        <div v-if="event.location" class="event-location">
          📍 {{ event.location }}
        </div>

        <div class="event-footer">
          <span class="organizer">组织者：{{ event.organizer?.username }}</span>
          <NuxtLink :to="`/events/${event.id}`" class="btn-view">查看详情</NuxtLink>
        </div>
      </div>
    </div>

    <div v-if="totalPages > 1" class="pagination">
      <button
        :disabled="page <= 1"
        @click="loadPage(page - 1)"
        class="btn-page"
      >
        上一页
      </button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button
        :disabled="page >= totalPages"
        @click="loadPage(page + 1)"
        class="btn-page"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEventsStore } from '~/stores/events'

definePageMeta({
  layout: 'default',
  middleware: ['auth'],
})

const eventsStore = useEventsStore()

const events = computed(() => eventsStore.events)
const isLoading = computed(() => eventsStore.isLoading)
const total = computed(() => eventsStore.total)
const page = computed(() => eventsStore.page)
const limit = computed(() => eventsStore.limit)
const totalPages = computed(() => Math.ceil(total.value / limit.value))

// 加载数据
const { refresh } = await useAsyncData('events-list', () => eventsStore.fetchEvents({ limit: 20 }))

function loadPage(newPage: number) {
  eventsStore.fetchEvents({ page: newPage, limit: 20 })
}

function formatDateTime(isoString: string) {
  const date = new Date(isoString)
  return date.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getBadgeClass(event: any) {
  return event.role === 'organizer' ? 'badge-organizer' : 'badge-attendee'
}

function getBadgeText(event: any) {
  return event.role === 'organizer' ? '组织者' : '参与者'
}
</script>

<style scoped>
.events-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.btn-create {
  padding: 10px 20px;
  background: #4f46e5;
  color: #fff;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-create:hover {
  background: #4338ca;
}

.loading,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #6b7280;
}

.btn-create-empty {
  display: inline-block;
  margin-top: 16px;
  padding: 10px 20px;
  background: #4f46e5;
  color: #fff;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.event-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.event-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.event-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.event-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.badge-organizer {
  background: #dbeafe;
  color: #1d4ed8;
}

.badge-attendee {
  background: #d1fae5;
  color: #047857;
}

.status-badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.status-badge.confirmed {
  background: #f3f4f6;
  color: #6b7280;
}

.status-badge.cancelled {
  background: #fee2e2;
  color: #dc2626;
}

.event-time,
.event-location {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 4px;
}

.event-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f3f4f6;
}

.organizer {
  font-size: 13px;
  color: #9ca3af;
}

.btn-view {
  font-size: 14px;
  color: #4f46e5;
  text-decoration: none;
}

.btn-view:hover {
  text-decoration: underline;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
}

.btn-page {
  padding: 8px 16px;
  background: #fff;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-page:hover:not(:disabled) {
  background: #f3f4f6;
}

.btn-page:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: #6b7280;
}
</style>
