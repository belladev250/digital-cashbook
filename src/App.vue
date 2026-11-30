<template>
  <div class="app-container">
    <Sidebar v-if="authStore.isAuthenticated && route.meta.auth" />
    <div :class="authStore.isAuthenticated && route.meta.auth ? 'main-content' : 'full-screen-content'">
      <Header v-if="authStore.isAuthenticated && route.meta.auth" />
      <main class="page-container">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import Sidebar from './components/Layout/Sidebar.vue'
import Header from './components/Layout/Header.vue'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()
const route = useRoute()
</script>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Public pages (landing, login) use the full screen without the app shell */
.full-screen-content {
  flex: 1;
  overflow-y: auto;
  min-width: 0;
}
</style>
