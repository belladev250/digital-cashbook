import { createRouter, createWebHistory } from 'vue-router'
import Landing from '../pages/Landing.vue'
import Dashboard from '../pages/Dashboard.vue'
import Cashbook from '../pages/Cashbook.vue'
import CashHandling from '../pages/CashHandling.vue'
import Payroll from '../pages/Payroll.vue'
import Reports from '../pages/Reports.vue'
import Settings from '../pages/Settings.vue'
import Users from '../pages/Users.vue'
import Login from '../pages/Login.vue'
import Inventory from '../pages/Inventory.vue'
import DailySales from '../pages/DailySales.vue'
import InventoryAudit from '../pages/InventoryAudit.vue'
import Properties from '../pages/Properties.vue'
import Payables from '../pages/Payables.vue'
import Platform from '../pages/Platform.vue'
import { useAuthStore } from '../stores/auth'

const routes = [
  { path: '/', component: Landing, name: 'Home' },
  { path: '/login', component: Login, name: 'Login', meta: { guest: true } },
  { path: '/dashboard', component: Dashboard, name: 'Dashboard', meta: { auth: true, manager: true } },
  { path: '/cashbook', component: Cashbook, name: 'Cashbook', meta: { auth: true, manager: true } },
  { path: '/cash-handling', component: CashHandling, name: 'Cash Handling', meta: { auth: true, manager: true } },
  { path: '/payroll', component: Payroll, name: 'Payroll', meta: { auth: true, manager: true } },
  { path: '/reports', component: Reports, name: 'Reports', meta: { auth: true, manager: true } },
  { path: '/properties', component: Properties, name: 'Properties', meta: { auth: true, admin: true } },
  { path: '/users', component: Users, name: 'Users', meta: { auth: true, admin: true } },
  { path: '/settings', component: Settings, name: 'Settings', meta: { auth: true, admin: true } },
  { path: '/platform', component: Platform, name: 'Platform Workspaces', meta: { auth: true, superAdmin: true } },
  { path: '/inventory', component: Inventory, name: 'Inventory', meta: { auth: true } },
  { path: '/daily-sales', component: DailySales, name: 'Daily Sales', meta: { auth: true } },
  { path: '/inventory-audit', component: InventoryAudit, name: 'Audit', meta: { auth: true } },
  { path: '/payables', component: Payables, name: 'Supplier Payables', meta: { auth: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to, from) => {
  const authStore = useAuthStore()

  // Wait for auth to initialize
  if (authStore.loading) {
    await authStore.init()
  }

  const isAuthenticated = authStore.isAuthenticated
  const isAdmin = authStore.isAdmin
  const isManager = authStore.isManager

  if (to.meta.auth && !isAuthenticated) {
    return '/login'
  }

  if (
    (to.meta.guest && isAuthenticated) ||
    (to.meta.superAdmin && !authStore.isSuperAdmin) ||
    (to.meta.admin && !isAdmin)
  ) {
    return isManager ? '/dashboard' : '/inventory'
  }

  if (to.meta.manager && !isManager) {
    return '/inventory' // Accountants go to inventory if they try to access manager pages
  }
})

export default router
