// 创建日程页
<template>
  <div class="create-event-page">
    <div class="page-header">
      <h1>创建日程</h1>
    </div>

    <form @submit.prevent="handleSubmit" class="event-form">
      <div class="form-group">
        <label for="title">标题 *</label>
        <input
          id="title"
          v-model="form.title"
          type="text"
          placeholder="日程标题"
          required
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="description">描述</label>
        <textarea
          id="description"
          v-model="form.description"
          placeholder="日程描述（可选）"
          rows="3"
          :disabled="isLoading"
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
            :disabled="isLoading"
          />
        </div>

        <div class="form-group">
          <label for="endTime">结束时间 *</label>
          <input
            id="endTime"
            v-model="form.endTime"
            type="datetime-local"
            required
            :disabled="isLoading"
          />
        </div>
      </div>

      <div class="form-group">
        <label for="timezone">时区</label>
        <select id="timezone" v-model="form.timezone" :disabled="isLoading">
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
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="visibility">可见性</label>
        <select id="visibility" v-model="form.visibility" :disabled="isLoading">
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
          :disabled="isLoading"
        />
      </div>

      <div v-if="error" class="error-message">{{ error }}</div>

      <div class="form-actions">
        <NuxtLink to="/events" class="btn-cancel">取消</NuxtLink>
        <button type="submit" class="btn-submit" :disabled="isLoading">
          {{ isLoading ? '创建中...' : '创建日程' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { useEventsStore } from '~/stores/events'

definePageMeta({
  layout: 'default',
  middleware: ['auth'],
})

const eventsStore = useEventsStore()
const router = useRouter()

const form = reactive({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  timezone: 'Asia/Shanghai',
  location: '',
  visibility: 'private' as 'private' | 'public',
  maxAttendees: 0,
})

const error = ref('')
const isLoading = computed(() => eventsStore.isLoading)

async function handleSubmit() {
  error.value = ''

  if (new Date(form.endTime) <= new Date(form.startTime)) {
    error.value = '结束时间必须晚于开始时间'
    return
  }

  try {
    const event = await eventsStore.createEvent({
      title: form.title,
      description: form.description || undefined,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      timezone: form.timezone,
      location: form.location || undefined,
      visibility: form.visibility,
      maxAttendees: form.maxAttendees,
    })

    await router.push(`/events/${event.id}`)
  } catch (err: any) {
    error.value = err.data?.message || '创建失败，请稍后重试'
  }
}
</script>

<style scoped>
.create-event-page {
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
