<template>
  <header class="top-header">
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
    <div v-else></div>
    
    <div class="header-actions">
      <div class="user-profile">
        <div class="user-text">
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
import { User, Hotel, ChevronDown } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
const authStore = useAuthStore()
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

.chevron-icon {
  position: absolute;
  right: 1rem;
  pointer-events: none;
  color: var(--text-muted);
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.user-text {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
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
</style>
