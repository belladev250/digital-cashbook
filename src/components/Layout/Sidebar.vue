<template>
  <div>
    <!-- Mobile Overlay -->
    <div 
      class="overlay" 
      :class="{ 'visible': uiStore.isSidebarOpen }" 
      @click="uiStore.closeSidebar()"
    ></div>

    <aside class="sidebar" :class="{ 'mobile-open': uiStore.isSidebarOpen }">
      <div class="logo-container">
        <div class="logo-icon">
          <LayoutDashboard :size="24" />
        </div>
        <div class="logo-text">
          <span class="brand">Bookello Core</span>
          <span class="app-name">{{ authStore.currentProperty?.name || 'CORE' }}</span>
        </div>
        <button @click="uiStore.closeSidebar()" class="mobile-close-btn">
          <X :size="24" />
        </button>
      </div>

      <nav class="nav-menu">
        <router-link to="/dashboard" class="nav-link" active-class="active" @click="handleNavClick" v-if="authStore.isManager">
          <LayoutDashboard :size="20" />
          <span>Dashboard</span>
        </router-link>
        
        <router-link to="/cashbook" class="nav-link" active-class="active" @click="handleNavClick" v-if="authStore.isManager">
          <BookOpen :size="20" />
          <span>Cashbook</span>
        </router-link>
        
        <router-link to="/cash-handling" class="nav-link" active-class="active" v-if="authStore.isManager" @click="handleNavClick">
          <Banknote :size="20" />
          <span>Cash Handling</span>
        </router-link>
        
        <router-link to="/payroll" class="nav-link" active-class="active" @click="handleNavClick" v-if="authStore.isManager">
          <Users :size="20" />
          <span>Payroll</span>
        </router-link>
        
        <router-link to="/reports" class="nav-link" active-class="active" @click="handleNavClick" v-if="authStore.isManager">
          <PieChart :size="20" />
          <span>Reports</span>
        </router-link>

        <div class="nav-divider">Inventory & Sales</div>

        <router-link to="/inventory" class="nav-link" active-class="active" @click="handleNavClick">
          <Package :size="20" />
          <span>Inventory</span>
        </router-link>

        <router-link to="/daily-sales" class="nav-link" active-class="active" @click="handleNavClick">
          <ShoppingCart :size="20" />
          <span>Daily Sales</span>
        </router-link>

        <router-link to="/inventory-audit" class="nav-link" active-class="active" @click="handleNavClick">
          <ClipboardCheck :size="20" />
          <span>Audit</span>
        </router-link>

        <router-link to="/payables" class="nav-link" active-class="active" @click="handleNavClick">
          <Banknote :size="20" />
          <span>Payables</span>
        </router-link>
        
        <!-- Admin Only Links -->
        <template v-if="authStore.isAdmin">
          <div class="nav-divider">Admin</div>
          
          <router-link to="/platform" class="nav-link" active-class="active" v-if="authStore.isSuperAdmin" @click="handleNavClick">
            <Layers :size="20" />
            <span>Workspaces</span>
          </router-link>

          <router-link to="/properties" class="nav-link" active-class="active" v-if="authStore.isAdmin" @click="handleNavClick">
            <Hotel :size="20" />
            <span>Properties</span>
          </router-link>

          <router-link to="/users" class="nav-link" active-class="active" v-if="authStore.isAdmin" @click="handleNavClick">
            <Users :size="20" />
            <span>Users</span>
          </router-link>
          
          <router-link to="/settings" class="nav-link" active-class="active" v-if="authStore.isAdmin" @click="handleNavClick">
            <Settings :size="20" />
            <span>Settings</span>
          </router-link>
        </template>

        <div class="sign-out-wrap">
          <button @click="authStore.logout()" class="btn btn-ghost text-error sign-out-btn">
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
  </div>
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
  Hotel,
  Layers,
  X
} from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useUIStore } from '../../stores/ui'

const authStore = useAuthStore()
const uiStore = useUIStore()

const handleNavClick = () => {
  if (window.innerWidth <= 1024) {
    uiStore.closeSidebar()
  }
}
</script>

<style scoped>
.sign-out-wrap {
  margin-top: auto;
  padding-top: 1.5rem;
}

.sign-out-btn {
  width: 100%;
  justify-content: flex-start;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  color: var(--danger);
}

.sign-out-btn:hover {
  background: #fef2f2;
  color: var(--danger);
}

.logo-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 2.5rem;
  padding: 0.5rem;
}

.mobile-close-btn {
  display: none;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  margin-left: auto;
  padding: 0.5rem;
}

@media (max-width: 1024px) {
  .mobile-close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
  }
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

.nav-divider {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
  letter-spacing: 0.05em;
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
  padding-left: 1rem;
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
