// 首页仪表盘
<template>
  <div class="dashboard">
    <div class="welcome">
      <h1>欢迎回来，{{ authStore.user?.username }}！</h1>
      <p>查看您的日程或创建一个新的日程。</p>
    </div>

    <div class="stats">
      <div class="stat-card">
        <div class="stat-value">{{ eventsStore.total }}</div>
        <div class="stat-label">我的日程</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ upcomingCount }}</div>
        <div class="stat-label">即将到来</div>
      </div>
    </div>

    <div class="actions">
      <NuxtLink to="/events" class="action-btn primary">查看所有日程</NuxtLink>
      <NuxtLink to="/events/create" class="action-btn secondary">创建新日程</NuxtLink>
    </div>

    <div v-if="upcomingEvents.length > 0" class="upcoming-section">
      <h2>即将到来的日程</h2>
      <div class="events-list">
        <div v-for="event in upcomingEvents" :key="event.id" class="event-card">
          <div class="event-header">
            <h3>{{ event.title }}</h3>
            <span :class="['badge', event.role === 'organizer' ? 'badge-organizer' : 'badge-attendee']">
              {{ event.role === 'organizer' ? '组织者' : '参与者' }}
            </span>
          </div>
          <div class="event-time">
            {{ formatDateTime(event.startTime) }} - {{ formatDateTime(event.endTime) }}
          </div>
          <div v-if="event.location" class="event-location">📍 {{ event.location }}</div>
          <NuxtLink :to="`/events/${event.id}`" class="view-detail">查看详情 →</NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useEventsStore } from '~/stores/events'

definePageMeta({
  layout: 'default',
  middleware: ['auth'],
})

const authStore = useAuthStore()
const eventsStore = useEventsStore()

// 获取日程列表
const { data } = await useAsyncData('dashboard-events', () => eventsStore.fetchEvents())

const upcomingEvents = computed(() => {
  const now = new Date()
  return eventsStore.events
    .filter((e) => new Date(e.startTime) > now && e.status === 'confirmed')
    .slice(0, 3)
})

const upcomingCount = computed(() => {
  const now = new Date()
  return eventsStore.events.filter(
    (e) => new Date(e.startTime) > now && e.status === 'confirmed'
  ).length
})

function formatDateTime(isoString: string) {
  const date = new Date(isoString)
  return date.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style scoped>
.dashboard {
  max-width: 1000px;
  margin: 0 auto;
}

.welcome {
  margin-bottom: 32px;
}

.welcome h1 {
  font-size: 28px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.welcome p {
  color: #6b7280;
  font-size: 16px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 32px;
}

.stat-card {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.stat-value {
  font-size: 36px;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #6b7280;
}

.actions {
  display: flex;
  gap: 12px;
  margin-bottom: 32px;
}

.action-btn {
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s;
}

.action-btn.primary {
  background: #4f46e5;
  color: #fff;
}

.action-btn.primary:hover {
  background: #4338ca;
}

.action-btn.secondary {
  background: #fff;
  color: #4f46e5;
  border: 1px solid #4f46e5;
}

.action-btn.secondary:hover {
  background: #eef2ff;
}

.upcoming-section h2 {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 16px;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.event-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.event-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.event-header h3 {
  font-size: 16px;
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

.event-time {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 4px;
}

.event-location {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 12px;
}

.view-detail {
  font-size: 14px;
  color: #4f46e5;
  text-decoration: none;
}

.view-detail:hover {
  text-decoration: underline;
}

@media (max-width: 640px) {
  .stats {
    grid-template-columns: 1fr;
  }

  .actions {
    flex-direction: column;
  }
}
</style>
