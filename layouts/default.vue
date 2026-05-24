// 默认布局
<template>
  <div class="layout">
    <header class="header">
      <div class="header-content">
        <NuxtLink to="/" class="logo">
          📅 日程共享平台
        </NuxtLink>
        <nav class="nav">
          <NuxtLink to="/events" class="nav-link">我的日程</NuxtLink>
          <NuxtLink to="/events/create" class="nav-link">创建日程</NuxtLink>
        </nav>
        <div class="user-actions">
          <span v-if="authStore.user" class="username">{{ authStore.user.username }}</span>
          <button @click="handleLogout" class="btn-logout">退出</button>
        </div>
      </div>
    </header>
    <main class="main">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const authStore = useAuthStore()
const router = useRouter()

async function handleLogout() {
  await authStore.logout()
}
</script>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: #fff;
  border-bottom: 1px solid #e5e7eb;
  padding: 0 24px;
  height: 64px;
  display: flex;
  align-items: center;
}

.header-content {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 32px;
}

.logo {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  text-decoration: none;
}

.nav {
  display: flex;
  gap: 24px;
  flex: 1;
}

.nav-link {
  color: #6b7280;
  text-decoration: none;
  font-size: 14px;
  transition: color 0.2s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: #1f2937;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.username {
  font-size: 14px;
  color: #6b7280;
}

.btn-logout {
  padding: 8px 16px;
  background: #f3f4f6;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-logout:hover {
  background: #e5e7eb;
  color: #1f2937;
}

.main {
  flex: 1;
  padding: 24px;
}

@media (max-width: 768px) {
  .header-content {
    flex-wrap: wrap;
    height: auto;
    padding: 12px 0;
    gap: 12px;
  }

  .nav {
    order: 3;
    width: 100%;
  }
}
</style>
