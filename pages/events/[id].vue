// 日程详情页
<template>
  <div class="event-detail-page">
    <div v-if="isLoading" class="loading">加载中...</div>

    <div v-else-if="!event" class="not-found">
      <p>日程不存在或您无权查看</p>
      <NuxtLink to="/events" class="btn-back">返回日程列表</NuxtLink>
    </div>

    <div v-else class="event-detail">
      <div class="page-header">
        <div>
          <h1>{{ event.title }}</h1>
          <div class="event-meta">
            <span :class="['visibility-badge', event.visibility]">
              {{ event.visibility === 'private' ? '私有' : '公开' }}
            </span>
            <span :class="['status-badge', event.status]">
              {{ event.status === 'confirmed' ? '已确认' : '已取消' }}
            </span>
          </div>
        </div>
        <div v-if="isOrganizer" class="header-actions">
          <NuxtLink :to="`/events/${event.id}/edit`" class="btn-edit">编辑</NuxtLink>
          <button @click="handleDelete" class="btn-delete" :disabled="isDeleting">
            {{ isDeleting ? '删除中...' : '删除' }}
          </button>
        </div>
      </div>

      <div class="event-content">
        <div class="info-section">
          <div class="info-row">
            <span class="info-label">📅 时间</span>
            <span class="info-value">
              {{ formatDateTime(event.startTime) }} - {{ formatDateTime(event.endTime) }}
            </span>
          </div>
          <div v-if="event.timezone" class="info-row">
            <span class="info-label">🕐 时区</span>
            <span class="info-value">{{ event.timezone }}</span>
          </div>
          <div v-if="event.location" class="info-row">
            <span class="info-label">📍 地点</span>
            <span class="info-value">{{ event.location }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">👤 组织者</span>
            <span class="info-value">{{ event.organizer?.username }}</span>
          </div>
          <div v-if="event.maxAttendees > 0" class="info-row">
            <span class="info-label">👥 最大人数</span>
            <span class="info-value">{{ event.maxAttendees }} 人</span>
          </div>
        </div>

        <div v-if="event.description" class="description-section">
          <h3>描述</h3>
          <p>{{ event.description }}</p>
        </div>

        <!-- 参与者列表（仅完整信息可见时） -->
        <div v-if="!event.isLimited && event.invitations?.length > 0" class="attendees-section">
          <h3>参与者 ({{ event.invitations.length }})</h3>
          <div class="attendees-list">
            <div v-for="inv in event.invitations" :key="inv.id" class="attendee-item">
              <div class="attendee-info">
                <span class="attendee-name">{{ inv.user?.username }}</span>
                <span class="attendee-role">{{ inv.role === 'Organizer' ? '组织者' : '参与者' }}</span>
              </div>
              <span :class="['attendee-status', inv.status.toLowerCase()]">
                {{ getStatusText(inv.status) }}
              </span>
            </div>
          </div>
        </div>

        <!-- 组织者操作区域 -->
        <div v-if="isOrganizer" class="organizer-section">
          <h3>邀请操作</h3>

          <!-- 邀请用户 -->
          <div class="invite-section">
            <div class="invite-form">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="搜索用户..."
                class="search-input"
              />
              <button @click="searchUsers" class="btn-search" :disabled="!searchQuery">
                搜索
              </button>
            </div>

            <div v-if="searchResults.length > 0" class="search-results">
              <div
                v-for="user in searchResults"
                :key="user.id"
                class="search-result-item"
              >
                <span>{{ user.username }} ({{ user.email }})</span>
                <button @click="inviteUser(user.id)" class="btn-invite">邀请</button>
              </div>
            </div>
          </div>

          <!-- 生成邀请密钥 -->
          <div class="key-section">
            <button @click="showKeyModal = true" class="btn-generate-key">
              生成邀请密钥
            </button>
          </div>

          <!-- 密钥列表 -->
          <div v-if="invitationKeys.length > 0" class="keys-list">
            <h4>现有密钥</h4>
            <div v-for="key in invitationKeys" :key="key.id" class="key-item">
              <div class="key-info">
                <code>{{ key.keyCode }}</code>
                <span class="key-stats">
                  已用 {{ key.usedCount }}/{{ key.maxUses }}
                  <span v-if="key.expiresAt">，过期 {{ formatDateTime(key.expiresAt) }}</span>
                </span>
              </div>
              <div class="key-actions">
                <button @click="copyKeyLink(key.keyCode)" class="btn-copy">复制链接</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 密钥生成弹窗 -->
    <div v-if="showKeyModal" class="modal-overlay" @click.self="showKeyModal = false">
      <div class="modal">
        <h3>生成邀请密钥</h3>
        <div class="modal-form">
          <div class="form-group">
            <label>最大使用次数</label>
            <input v-model.number="keyForm.maxUses" type="number" min="1" max="1000" />
          </div>
          <div class="form-group">
            <label>过期时间（可选）</label>
            <input v-model="keyForm.expiresAt" type="datetime-local" />
          </div>
        </div>
        <div class="modal-actions">
          <button @click="showKeyModal = false" class="btn-cancel">取消</button>
          <button @click="generateKey" class="btn-confirm" :disabled="isGeneratingKey">
            {{ isGeneratingKey ? '生成中...' : '生成' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEventsStore, type CalendarEvent } from '~/stores/events'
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
const isLoading = computed(() => eventsStore.isLoading)
const isOrganizer = computed(() => event.value?.organizerId === authStore.user?.id)

const isDeleting = ref(false)
const isGeneratingKey = ref(false)
const showKeyModal = ref(false)
const searchQuery = ref('')
const searchResults = ref<Array<{ id: string; username: string; email: string }>>([])
const invitationKeys = ref<any[]>([])

const keyForm = reactive({
  maxUses: 10,
  expiresAt: '',
})

// 加载日程详情
const { refresh } = await useAsyncData(
  `event-${eventId.value}`,
  () => eventsStore.fetchEvent(eventId.value),
  { watch: [eventId] }
)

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

function getStatusText(status: string) {
  const map: Record<string, string> = {
    Pending: '待响应',
    Accepted: '已接受',
    Declined: '已拒绝',
    Removed: '已移除',
  }
  return map[status] || status
}

async function handleDelete() {
  if (!confirm('确定要删除这个日程吗？')) return

  isDeleting.value = true
  try {
    await eventsStore.deleteEvent(eventId.value)
    await router.push('/events')
  } catch (err) {
    alert('删除失败')
  } finally {
    isDeleting.value = false
  }
}

async function searchUsers() {
  if (!searchQuery.value) return

  const result = await eventsStore.searchUsers(searchQuery.value)
  searchResults.value = result.users
}

async function inviteUser(userId: string) {
  try {
    await eventsStore.inviteUser(eventId.value, userId)
    searchResults.value = searchResults.value.filter((u) => u.id !== userId)
    alert('邀请成功')
  } catch (err: any) {
    alert(err.data?.message || '邀请失败')
  }
}

async function generateKey() {
  isGeneratingKey.value = true
  try {
    const result = await eventsStore.generateKey(
      eventId.value,
      keyForm.maxUses,
      keyForm.expiresAt || undefined
    )

    invitationKeys.value.unshift({
      id: result.id,
      keyCode: result.keyCode,
      maxUses: result.maxUses,
      usedCount: result.usedCount,
      expiresAt: result.expiresAt,
    })

    showKeyModal.value = false
    keyForm.maxUses = 10
    keyForm.expiresAt = ''

    alert(`邀请密钥已生成：\n${result.keyCode}\n链接：${window.location.origin}${result.url}`)
  } catch (err: any) {
    alert(err.data?.message || '生成失败')
  } finally {
    isGeneratingKey.value = false
  }
}

async function copyKeyLink(keyCode: string) {
  const url = `${window.location.origin}/join/${keyCode}`
  try {
    await navigator.clipboard.writeText(url)
    alert('链接已复制到剪贴板')
  } catch {
    prompt('请复制以下链接：', url)
  }
}
</script>

<style scoped>
.event-detail-page {
  max-width: 800px;
  margin: 0 auto;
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

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 28px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.event-meta {
  display: flex;
  gap: 8px;
}

.visibility-badge,
.status-badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.visibility-badge.private {
  background: #fee2e2;
  color: #dc2626;
}

.visibility-badge.public {
  background: #d1fae5;
  color: #047857;
}

.status-badge.confirmed {
  background: #f3f4f6;
  color: #6b7280;
}

.status-badge.cancelled {
  background: #fee2e2;
  color: #dc2626;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.btn-edit,
.btn-delete {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit {
  background: #fff;
  border: 1px solid #d1d5db;
  color: #374151;
}

.btn-edit:hover {
  background: #f3f4f6;
}

.btn-delete {
  background: #fff;
  border: 1px solid #fca5a5;
  color: #dc2626;
}

.btn-delete:hover:not(:disabled) {
  background: #fef2f2;
}

.btn-delete:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.event-content {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.info-section {
  margin-bottom: 24px;
}

.info-row {
  display: flex;
  padding: 12px 0;
  border-bottom: 1px solid #f3f4f6;
}

.info-label {
  width: 100px;
  color: #6b7280;
  font-size: 14px;
}

.info-value {
  flex: 1;
  color: #1f2937;
  font-size: 14px;
}

.description-section,
.attendees-section,
.organizer-section {
  margin-bottom: 24px;
}

.description-section h3,
.attendees-section h3,
.organizer-section h3 {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 12px;
}

.description-section p {
  color: #6b7280;
  font-size: 14px;
  line-height: 1.6;
}

.attendees-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attendee-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: #f9fafb;
  border-radius: 6px;
}

.attendee-name {
  font-size: 14px;
  color: #1f2937;
}

.attendee-role {
  font-size: 12px;
  color: #6b7280;
  margin-left: 8px;
}

.attendee-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.attendee-status.pending {
  background: #fef3c7;
  color: #92400e;
}

.attendee-status.accepted {
  background: #d1fae5;
  color: #047857;
}

.attendee-status.declined {
  background: #fee2e2;
  color: #dc2626;
}

.invite-section {
  margin-bottom: 16px;
}

.invite-form {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.search-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
}

.btn-search {
  padding: 8px 16px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.btn-search:disabled {
  background: #a5b4fc;
  cursor: not-allowed;
}

.search-results {
  background: #f9fafb;
  border-radius: 6px;
  padding: 8px;
}

.search-result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  font-size: 14px;
}

.btn-invite {
  padding: 4px 12px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}

.key-section {
  margin-bottom: 16px;
}

.btn-generate-key {
  padding: 10px 20px;
  background: #fff;
  border: 1px solid #4f46e5;
  color: #4f46e5;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.btn-generate-key:hover {
  background: #eef2ff;
}

.keys-list h4 {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 8px;
}

.key-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: #f9fafb;
  border-radius: 6px;
  margin-bottom: 8px;
}

.key-info code {
  display: block;
  font-size: 12px;
  color: #1f2937;
  word-break: break-all;
}

.key-stats {
  font-size: 12px;
  color: #6b7280;
}

.btn-copy {
  padding: 4px 12px;
  background: #6b7280;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  width: 90%;
  max-width: 400px;
}

.modal h3 {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 16px;
}

.modal-form {
  margin-bottom: 16px;
}

.modal-form .form-group {
  margin-bottom: 12px;
}

.modal-form label {
  display: block;
  font-size: 14px;
  color: #374151;
  margin-bottom: 4px;
}

.modal-form input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn-cancel {
  padding: 8px 16px;
  background: #fff;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.btn-confirm {
  padding: 8px 16px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.btn-confirm:disabled {
  background: #a5b4fc;
  cursor: not-allowed;
}
</style>
