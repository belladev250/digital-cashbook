import { createRouter, createWebHistory } from 'vue-router'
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
import { useAuthStore } from '../stores/auth'

const routes = [
  { path: '/login', component: Login, name: 'Login', meta: { guest: true } },
  { path: '/', component: Dashboard, name: 'Dashboard', meta: { auth: true } },
  { path: '/cashbook', component: Cashbook, name: 'Cashbook', meta: { auth: true } },
  { path: '/cash-handling', component: CashHandling, name: 'Cash Handling', meta: { auth: true } },
  { path: '/payroll', component: Payroll, name: 'Payroll', meta: { auth: true } },
  { path: '/reports', component: Reports, name: 'Reports', meta: { auth: true } },
  { path: '/properties', component: Properties, name: 'Properties', meta: { auth: true, admin: true } },
  { path: '/users', component: Users, name: 'Users', meta: { auth: true, admin: true } },
  { path: '/settings', component: Settings, name: 'Settings', meta: { auth: true, admin: true } },
  { path: '/inventory', component: Inventory, name: 'Inventory', meta: { auth: true } },
  { path: '/daily-sales', component: DailySales, name: 'Daily Sales', meta: { auth: true } },
  { path: '/inventory-audit', component: InventoryAudit, name: 'Audit', meta: { auth: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  // Wait for auth to initialize
  if (authStore.loading) {
    await authStore.init()
  }

  const isAuthenticated = authStore.isAuthenticated
  const isAdmin = authStore.isAdmin

  if (to.meta.auth && !isAuthenticated) {
    next('/login')
  } else if (to.meta.guest && isAuthenticated) {
    next('/')
  } else if (to.meta.admin && !isAdmin) {
    next('/') // Redirect non-admins away from admin pages
  } else {
    next()
  }
})

export default router
