<template>
  <aside class="sidebar">
    <div class="logo-container">
      <div class="logo-icon">
        <LayoutDashboard :size="24" />
      </div>
      <div class="logo-text">
        <span class="brand">Bookello</span>
        <span class="app-name">{{ authStore.currentProperty?.name || 'CORE' }}</span>
      </div>
    </div>

    <nav class="nav-menu">
      <router-link to="/" class="nav-link" active-class="active">
        <LayoutDashboard :size="20" />
        <span>Dashboard</span>
      </router-link>
      
      <router-link to="/cashbook" class="nav-link" active-class="active">
        <BookOpen :size="20" />
        <span>Cashbook</span>
      </router-link>
      
      <router-link to="/cash-handling" class="nav-link" active-class="active">
        <Banknote :size="20" />
        <span>Cash Handling</span>
      </router-link>
      
      <router-link to="/payroll" class="nav-link" active-class="active">
        <Users :size="20" />
        <span>Payroll</span>
      </router-link>
      
      <router-link to="/reports" class="nav-link" active-class="active">
        <PieChart :size="20" />
        <span>Reports</span>
      </router-link>

      <div class="nav-divider">Inventory & Sales</div>

      <router-link to="/inventory" class="nav-link" active-class="active">
        <Package :size="20" />
        <span>Inventory</span>
      </router-link>

      <router-link to="/daily-sales" class="nav-link" active-class="active">
        <ShoppingCart :size="20" />
        <span>Daily Sales</span>
      </router-link>

      <router-link to="/inventory-audit" class="nav-link" active-class="active">
        <ClipboardCheck :size="20" />
        <span>Audit</span>
      </router-link>
      
      <!-- Admin Only Links -->
      <template v-if="authStore.isAdmin">
        <div class="nav-divider">Admin</div>
        
        <router-link to="/properties" class="nav-link" active-class="active" v-if="authStore.isAdmin">
          <Hotel :size="20" />
          <span>Properties</span>
        </router-link>

        <router-link to="/users" class="nav-link" active-class="active" v-if="authStore.isAdmin">
          <Users :size="20" />
          <span>Users</span>
        </router-link>
        
        <router-link to="/settings" class="nav-link" active-class="active" v-if="authStore.isAdmin">
          <Settings :size="20" />
          <span>Settings</span>
        </router-link>
      </template>

      <div class="mt-auto pt-6">
        <button @click="authStore.logout()" class="btn btn-ghost text-error w-full text-left flex items-center gap-3 px-4 py-3">
          <LogOut :size="20" />
          <span>Sign Out</span>
        </button>
      </div>
    </nav>

    <div class="sidebar-footer">
      <div class="user-info">
        <div class="user-avatar">
          <User :size="16" />
        </div>
        <div class="user-details">
          <p class="user-name">{{ authStore.user?.email.split('@')[0] }}</p>
          <p class="user-role uppercase">{{ authStore.role }}</p>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { 
  LayoutDashboard, 
  BookOpen, 
  Banknote,
  Users, 
  PieChart,
  Settings,
  User,
  LogOut,
  Package,
  ShoppingCart,
  ClipboardCheck,
  Hotel
} from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
const authStore = useAuthStore()
</script>

<style scoped>
.logo-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 2.5rem;
  padding: 0.5rem;
}

.logo-icon {
  background: var(--primary);
  color: white;
  padding: 0.5rem;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.brand {
  font-weight: 700;
  font-size: 1.25rem;
  color: var(--primary);
  line-height: 1;
}

.app-name {
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  margin-top: 2px;
}

.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.user-avatar {
  width: 32px;
  height: 32px;
  background: #f1f5f9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.user-name {
  font-size: 0.875rem;
  font-weight: 600;
}

.user-role {
  font-size: 0.75rem;
  color: var(--text-muted);
}
</style>
