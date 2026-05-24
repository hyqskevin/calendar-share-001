// 编辑日程页
<template>
  <div class="edit-event-page">
    <div class="page-header">
      <h1>编辑日程</h1>
    </div>

    <div v-if="isLoadingEvent" class="loading">加载中...</div>
    <div v-else-if="!event" class="not-found">
      <p>日程不存在或您无权编辑</p>
      <NuxtLink to="/events" class="btn-back">返回日程列表</NuxtLink>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="event-form">
      <div class="form-group">
        <label for="title">标题 *</label>
        <input
          id="title"
          v-model="form.title"
          type="text"
          placeholder="日程标题"
          required
          :disabled="isSaving"
        />
      </div>

      <div class="form-group">
        <label for="description">描述</label>
        <textarea
          id="description"
          v-model="form.description"
          placeholder="日程描述（可选）"
          rows="3"
          :disabled="isSaving"
        />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="startTime">开始时间 *</label>
          <input
            id="startTime"
            v-model="form.startTime"
            type="datetime-local"
            required
            :disabled="isSaving"
          />
        </div>

        <div class="form-group">
          <label for="endTime">结束时间 *</label>
          <input
            id="endTime"
            v-model="form.endTime"
            type="datetime-local"
            required
            :disabled="isSaving"
          />
        </div>
      </div>

      <div class="form-group">
        <label for="timezone">时区</label>
        <select id="timezone" v-model="form.timezone" :disabled="isSaving">
          <option value="Asia/Shanghai">Asia/Shanghai (UTC+8)</option>
          <option value="Asia/Tokyo">Asia/Tokyo (UTC+9)</option>
          <option value="America/New_York">America/New_York (UTC-5)</option>
          <option value="Europe/London">Europe/London (UTC+0)</option>
          <option value="UTC">UTC</option>
        </select>
      </div>

      <div class="form-group">
        <label for="location">地点</label>
        <input
          id="location"
          v-model="form.location"
          type="text"
          placeholder="会议地点（可选）"
          :disabled="isSaving"
        />
      </div>

      <div class="form-group">
        <label for="visibility">可见性</label>
        <select id="visibility" v-model="form.visibility" :disabled="isSaving">
          <option value="private">私有（仅受邀者可查看）</option>
          <option value="public">公开（可被搜索）</option>
        </select>
      </div>

      <div class="form-group">
        <label for="maxAttendees">最大参与人数</label>
        <input
          id="maxAttendees"
          v-model.number="form.maxAttendees"
          type="number"
          min="0"
          placeholder="0 表示无限制"
          :disabled="isSaving"
        />
      </div>

      <div class="form-group">
        <label for="status">状态</label>
        <select id="status" v-model="form.status" :disabled="isSaving">
          <option value="confirmed">已确认</option>
          <option value="cancelled">已取消</option>
        </select>
      </div>

      <div v-if="error" class="error-message">{{ error }}</div>

      <div class="form-actions">
        <NuxtLink :to="`/events/${eventId}`" class="btn-cancel">取消</NuxtLink>
        <button type="submit" class="btn-submit" :disabled="isSaving">
          {{ isSaving ? '保存中...' : '保存修改' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { useEventsStore } from '~/stores/events'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  layout: 'default',
  middleware: ['auth'],
})

const route = useRoute()
const router = useRouter()
const eventsStore = useEventsStore()
const authStore = useAuthStore()

const eventId = computed(() => route.params.id as string)
const event = computed(() => eventsStore.currentEvent)
const isLoadingEvent = computed(() => eventsStore.isLoading)
const isSaving = ref(false)
const error = ref('')

// 权限检查：只有组织者可以编辑
const isOrganizer = computed(() => event.value?.organizerId === authStore.user?.id)

// 表单数据
const form = reactive({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  timezone: 'Asia/Shanghai',
  location: '',
  visibility: 'private' as 'private' | 'public',
  maxAttendees: 0,
  status: 'confirmed' as 'confirmed' | 'cancelled',
})

// 加载日程详情
const { refresh } = await useAsyncData(
  `event-edit-${eventId.value}`,
  async () => {
    const ev = await eventsStore.fetchEvent(eventId.value)
    if (ev) {
      // 检查权限
      if (ev.organizerId !== authStore.user?.id) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Forbidden',
          message: '只有日程组织者可以编辑',
        })
      }
      // 填充表单
      form.title = ev.title
      form.description = ev.description || ''
      form.startTime = formatDateTimeLocal(ev.startTime)
      form.endTime = formatDateTimeLocal(ev.endTime)
      form.timezone = ev.timezone
      form.location = ev.location || ''
      form.visibility = ev.visibility
      form.maxAttendees = ev.maxAttendees
      form.status = ev.status
    }
    return ev
  },
  { watch: [eventId] }
)

// 将 ISO 时间转换为 datetime-local 输入格式
function formatDateTimeLocal(isoString: string) {
  if (!isoString) return ''
  const date = new Date(isoString)
  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60 * 1000)
  return localDate.toISOString().slice(0, 16)
}

async function handleSubmit() {
  error.value = ''

  if (new Date(form.endTime) <= new Date(form.startTime)) {
    error.value = '结束时间必须晚于开始时间'
    return
  }

  isSaving.value = true
  try {
    await eventsStore.updateEvent(eventId.value, {
      title: form.title,
      description: form.description || undefined,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      timezone: form.timezone,
      location: form.location || undefined,
      visibility: form.visibility,
      maxAttendees: form.maxAttendees,
      status: form.status,
    })

    await router.push(`/events/${eventId.value}`)
  } catch (err: any) {
    error.value = err.data?.message || '保存失败，请稍后重试'
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.edit-event-page {
  max-width: 600px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.loading,
.not-found {
  text-align: center;
  padding: 60px 20px;
  color: #6b7280;
}

.btn-back {
  display: inline-block;
  margin-top: 16px;
  padding: 10px 20px;
  background: #4f46e5;
  color: #fff;
  border-radius: 8px;
  text-decoration: none;
}

.event-form {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 6px;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
}

.form-group input:disabled,
.form-group textarea:disabled,
.form-group select:disabled {
  background: #f3f4f6;
  cursor: not-allowed;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.error-message {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 20px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

.btn-cancel {
  padding: 10px 20px;
  background: #fff;
  color: #6b7280;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s;
}

.btn-cancel:hover {
  background: #f3f4f6;
}

.btn-submit {
  padding: 10px 20px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-submit:hover:not(:disabled) {
  background: #4338ca;
}

.btn-submit:disabled {
  background: #a5b4fc;
  cursor: not-allowed;
}
</style>
