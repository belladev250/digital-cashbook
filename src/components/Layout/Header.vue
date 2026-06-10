<template>
  <header class="top-header">
    <div class="header-left">
      <button class="mobile-menu-btn" @click="uiStore.toggleSidebar()">
        <Menu :size="24" />
      </button>
      
      <div class="property-selector" v-if="authStore.properties.length > 0">
        <div class="selector-container">
          <Hotel :size="18" class="hotel-icon" />
          <select 
            :value="authStore.currentPropertyId" 
            @change="e => authStore.selectProperty(e.target.value)"
            class="property-select"
          >
            <option v-for="p in authStore.properties" :key="p.id" :value="p.id">
              {{ p.name }}
            </option>
          </select>
          <ChevronDown :size="14" class="chevron-icon" />
        </div>
      </div>
    </div>
    
    <div class="header-actions">
      <div class="user-profile">
        <div class="user-text desktop-only">
          <span class="user-name">{{ authStore.user?.email }}</span>
          <span class="user-role badge">{{ authStore.role }}</span>
        </div>
        <div class="avatar">
          <User :size="20" />
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { User, Hotel, ChevronDown, Menu } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useUIStore } from '../../stores/ui'

const authStore = useAuthStore()
const uiStore = useUIStore()
</script>

<style scoped>
.top-header {
  height: 64px;
  background: white;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  position: sticky;
  top: 0;
  z-index: 10;
}

@media (max-width: 1024px) {
  .top-header {
    padding: 0 1rem;
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.mobile-menu-btn {
  display: none;
  background: none;
  border: none;
  color: var(--text-main);
  cursor: pointer;
  padding: 0.5rem;
  margin-left: -0.5rem;
}

@media (max-width: 1024px) {
  .mobile-menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.property-selector {
  display: flex;
  align-items: center;
}

.selector-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 12px;
  position: relative;
  transition: all 0.2s ease;
}

@media (max-width: 640px) {
  .selector-container {
    padding: 0.4rem 0.75rem;
    gap: 0.5rem;
  }
}

.selector-container:hover {
  border-color: var(--primary);
  background: white;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.hotel-icon {
  color: var(--primary);
}

.property-select {
  appearance: none;
  background: transparent;
  border: none;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-dark);
  padding-right: 1.5rem;
  cursor: pointer;
  outline: none;
}

@media (max-width: 640px) {
  .property-select {
    font-size: 0.8125rem;
    max-width: 120px;
    padding-right: 1.25rem;
  }
}

.chevron-icon {
  position: absolute;
  right: 1rem;
  pointer-events: none;
  color: var(--text-muted);
}

@media (max-width: 640px) {
  .chevron-icon {
    right: 0.75rem;
  }
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
}

@media (max-width: 640px) {
  .user-profile {
    gap: 0.5rem;
  }
}

.user-text {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.desktop-only {
  @media (max-width: 768px) {
    display: none;
  }
}

.user-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-dark);
}

.user-role {
  font-size: 0.7rem;
  text-transform: uppercase;
  background: #f1f5f9;
  padding: 0.1rem 0.4rem;
}

.avatar {
  width: 36px;
  height: 36px;
  background: var(--primary);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 640px) {
  .avatar {
    width: 32px;
    height: 32px;
  }
}
</style>
