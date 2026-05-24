// 密钥加入页
<template>
  <div class="join-page">
    <div class="join-card">
      <div v-if="isLoading" class="loading">
        <p>正在加入日程...</p>
      </div>

      <div v-else-if="error" class="error-state">
        <h2>无法加入日程</h2>
        <p>{{ error }}</p>
        <NuxtLink to="/" class="btn-home">返回首页</NuxtLink>
      </div>

      <div v-else-if="event" class="success-state">
        <div class="success-icon">✅</div>
        <h2>{{ alreadyJoined ? '您已加入此日程' : '成功加入日程！' }}</h2>

        <div class="event-preview">
          <h3>{{ event.title }}</h3>
          <div class="event-time">
            📅 {{ formatDateTime(event.startTime) }} - {{ formatDateTime(event.endTime) }}
          </div>
          <div v-if="event.location" class="event-location">
            📍 {{ event.location }}
          </div>
          <div class="event-organizer">
            组织者：{{ event.organizer?.username }}
          </div>
        </div>

        <div class="actions">
          <NuxtLink :to="`/events/${event.id}`" class="btn-view">查看日程详情</NuxtLink>
          <NuxtLink to="/" class="btn-home">返回首页</NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEventsStore } from '~/stores/events'

definePageMeta({
  layout: 'default',
  middleware: ['auth'],
})

const route = useRoute()
const eventsStore = useEventsStore()

const keyCode = computed(() => route.params.key as string)

const isLoading = ref(true)
const error = ref('')
const event = ref<any>(null)
const alreadyJoined = ref(false)

onMounted(async () => {
  try {
    const result = await eventsStore.joinByKey(keyCode.value)
    event.value = result.event
    alreadyJoined.value = result.alreadyJoined
  } catch (err: any) {
    error.value = err.data?.message || '无法加入日程，请检查密钥是否有效'
  } finally {
    isLoading.value = false
  }
})

function formatDateTime(isoString: string) {
  if (!isoString) return ''
  const date = new Date(isoString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style scoped>
.join-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.join-card {
  background: #fff;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  width: 90%;
  max-width: 500px;
  text-align: center;
}

.loading {
  color: #6b7280;
}

.error-state h2 {
  font-size: 20px;
  color: #dc2626;
  margin-bottom: 12px;
}

.error-state p {
  color: #6b7280;
  margin-bottom: 24px;
}

.success-state .success-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.success-state h2 {
  font-size: 20px;
  color: #1f2937;
  margin-bottom: 24px;
}

.event-preview {
  background: #f9fafb;
  border-radius: 12px;
  padding: 20px;
  text-align: left;
  margin-bottom: 24px;
}

.event-preview h3 {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 12px;
}

.event-time,
.event-location,
.event-organizer {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 4px;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.btn-view,
.btn-home {
  display: block;
  padding: 12px 24px;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-view {
  background: #4f46e5;
  color: #fff;
}

.btn-view:hover {
  background: #4338ca;
}

.btn-home {
  background: #fff;
  color: #6b7280;
  border: 1px solid #d1d5db;
}

.btn-home:hover {
  background: #f3f4f6;
}
</style>
