<template>
  <div class="dashboard-page">
    <header class="page-header">
      <div class="header-content">
        <h1>{{ authStore.currentProperty?.name || 'Welcome Back' }}</h1>
        <p class="text-muted">Workspace overview and daily performance summary.</p>
      </div>
    </header>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon income"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Income</p>
          <h3>{{ stats.totalIn.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Expenses</p>
          <h3>{{ stats.totalOut.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon balance"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Net Profit</p>
          <h3 :class="{ 'text-danger': stats.balance < 0 }">
            {{ stats.balance.toLocaleString() }} RWF
          </h3>
        </div>
      </div>
    </div>

    <div class="dashboard-layout">
      <div class="chart-section">
        <IncomeExpenseChart :transactions="transactions" />
      </div>
      
      <div class="recent-section card">
        <div class="section-header">
          <h3>Recent Activity</h3>
          <router-link to="/cashbook" class="text-link">View All</router-link>
        </div>
        <div class="activity-list">
          <div v-for="t in transactions.slice(0, 5)" :key="t.id" class="activity-item">
            <div :class="['activity-indicator', t.type]"></div>
            <div class="activity-info">
              <p class="activity-desc">{{ t.description }}</p>
              <p class="activity-meta">{{ formatDate(t.date) }} • {{ t.category }}</p>
            </div>
            <div class="activity-amount" :class="t.type">
              {{ t.type === 'income' ? '+' : '-' }}{{ t.amountRWF.toLocaleString() }}
            </div>
          </div>
          <div v-if="transactions.length === 0" class="empty-text">
            No recent activity.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { TrendingUp, TrendingDown, Activity } from 'lucide-vue-next'
import { useTransactions } from '../composables/useTransactions'
import { useAuthStore } from '../stores/auth'
import IncomeExpenseChart from '../components/Dashboard/IncomeExpenseChart.vue'
import { format } from 'date-fns'

const { transactions, stats, fetchTransactions } = useTransactions()
const authStore = useAuthStore()

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchTransactions({ limit: 50 })
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchTransactions({ limit: 50 })
})

const formatDate = (date) => format(date, 'MMM dd, yyyy')
</script>

<style scoped>
.page-header { margin-bottom: 2rem; }
.stats-grid { margin-bottom: 2rem; }

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.5rem; }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-icon.income { background: #dcfce7; color: #10b981; }
.stat-icon.expense { background: #fee2e2; color: #ef4444; }
.stat-icon.balance { background: #eef2ff; color: #4f46e5; }

.dashboard-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; }

.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
.text-link { font-size: 0.875rem; color: var(--primary); font-weight: 500; text-decoration: none; }

.activity-list { display: flex; flex-direction: column; gap: 1rem; }
.activity-item { display: flex; align-items: center; gap: 1rem; padding-bottom: 1rem; border-bottom: 1px solid #f1f5f9; }
.activity-item:last-child { border-bottom: none; }

.activity-indicator { width: 8px; height: 8px; border-radius: 50%; }
.activity-indicator.income { background: #10b981; }
.activity-indicator.expense { background: #ef4444; }

.activity-info { flex: 1; }
.activity-desc { font-size: 0.875rem; font-weight: 600; }
.activity-meta { font-size: 0.75rem; color: var(--text-muted); }

.activity-amount { font-size: 0.875rem; font-weight: 700; }
.activity-amount.income { color: #10b981; }
.activity-amount.expense { color: #ef4444; }

.empty-text { text-align: center; color: var(--text-muted); font-size: 0.875rem; padding: 2rem 0; }
.text-danger { color: var(--danger); }
</style>
