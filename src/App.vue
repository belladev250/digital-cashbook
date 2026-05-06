<template>
  <div class="app-container">
    <Sidebar v-if="authStore.isAuthenticated" />
    <div class="main-content">
      <Header v-if="authStore.isAuthenticated" />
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
import Sidebar from './components/Layout/Sidebar.vue'
import Header from './components/Layout/Header.vue'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()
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
</style>
