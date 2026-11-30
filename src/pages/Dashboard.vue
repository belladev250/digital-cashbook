<template>
  <div class="dashboard-page">
    <header class="page-header">
      <div class="header-content">
        <h1>{{ authStore.currentProperty?.name || 'Welcome Back' }}</h1>
        <p class="text-muted">Workspace overview and daily performance summary.</p>
      </div>
    </header>

    <div class="tabs-container">
      <div class="currency-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'RWF' }" 
          @click="currencyTab = 'RWF'"
        >RWF Wallet & Stock</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'USD' }" 
          @click="currencyTab = 'USD'"
        >USD Wallet & Stock</button>
      </div>
    </div>

    <!-- Main Cashflow Section -->
    <div class="section-title-wrapper mb-4">
      <h2 class="section-title">Wallet Cashflow Overview</h2>
      <p class="text-muted text-xs">Monitors real-time transactions recorded in the cashbook (Rent, Payroll, Supplier Payments, Cash Sales).</p>
    </div>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon income"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Income ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalIn.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Expenses ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalOut.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon balance"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Net Flow</p>
          <h3 :class="{ 'text-danger': activeStats.balance < 0 }">
            {{ activeStats.balance.toLocaleString() }} {{ currencyTab }}
          </h3>
        </div>
      </div>
    </div>

    <!-- Separated Inventory Valuation Cards -->
    <div class="section-title-wrapper mt-6 mb-4">
      <h2 class="section-title">Inventory Valuation & Stock Assets</h2>
      <p class="text-muted text-xs">Calculates assets based strictly on current remaining physical stock batches (Separated from Cashflow).</p>
    </div>

    <div class="grid grid-cols-3 stats-grid mb-6">
      <div class="card stat-card">
        <div class="stat-icon info"><Package :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Products</p>
          <h3>{{ products.length }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon warning"><AlertTriangle :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Low Stock Items</p>
          <h3>{{ lowStockCount }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Current Stock Value</p>
          <h3>{{ activeValuations.currentStockValue.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>

      <!-- Row 2 -->
      <div class="card stat-card">
        <div class="stat-icon info"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Expected Sales</p>
          <h3>{{ activeValuations.expectedSalesValue.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Expected Profit</p>
          <h3>{{ activeValuations.expectedProfit.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Sold Stock Cost (COGS)</p>
          <h3>{{ activeValuations.soldStockCost.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>

      <!-- Row 3 - Outstanding Debt & Active Categories -->
      <div class="card stat-card border-danger">
        <div class="stat-icon danger"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Supplier Debt (RWF)</p>
          <h3 class="text-danger">{{ totalDebt.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Active Categories</p>
          <h3>{{ activeCategories.length }}</h3>
        </div>
      </div>
      <div class="card stat-card empty-card">
        <!-- Visual spacing card to maintain beautiful grid symmetry -->
      </div>
    </div>

    <div class="dashboard-layout mt-6">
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
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Package, 
  AlertTriangle, 
  DollarSign 
} from 'lucide-vue-next'
import { useTransactions } from '../composables/useTransactions'
import { useInventory } from '../composables/useInventory'
import { usePayables } from '../composables/usePayables'
import { useAuthStore } from '../stores/auth'
import IncomeExpenseChart from '../components/Dashboard/IncomeExpenseChart.vue'
import { format } from 'date-fns'

const { transactions, stats, fetchTransactions } = useTransactions()
const { activeProducts: products, valuations, fetchProducts, fetchAllBatches } = useInventory()
const { payables, fetchPayables, totalDebt } = usePayables()
const authStore = useAuthStore()
const currencyTab = ref('RWF')

const activeStats = computed(() => {
  return stats.value[currencyTab.value] || { totalIn: 0, totalOut: 0, balance: 0 }
})

const activeValuations = computed(() => {
  return valuations.value[currencyTab.value] || { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
})

const lowStockCount = computed(() => {
  return products.value.filter(p => p.currentStock <= (p.lowStockLevel || 0)).length
})

const activeCategories = computed(() => {
  return [...new Set(products.value.map(p => p.category))]
})

let unsubscribe = null
let unsubscribeProducts = null
let unsubscribeBatches = null
let unsubscribePayables = null

onMounted(() => {
  unsubscribe = fetchTransactions({ limit: 50 })
  unsubscribeProducts = fetchProducts()
  unsubscribeBatches = fetchAllBatches()
  unsubscribePayables = fetchPayables()
})

onBeforeUnmount(() => {
  if (unsubscribe) unsubscribe()
  if (unsubscribeProducts) unsubscribeProducts()
  if (unsubscribeBatches) unsubscribeBatches()
  if (unsubscribePayables) unsubscribePayables()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  if (unsubscribeProducts) unsubscribeProducts()
  if (unsubscribeBatches) unsubscribeBatches()
  if (unsubscribePayables) unsubscribePayables()
  
  unsubscribe = fetchTransactions({ limit: 50 })
  unsubscribeProducts = fetchProducts()
  unsubscribeBatches = fetchAllBatches()
  unsubscribePayables = fetchPayables()
})

const formatDate = (date) => format(date, 'MMM dd, yyyy')
</script>

<style scoped>
.page-header { margin-bottom: 1.5rem; }
.stats-grid { margin-bottom: 1.5rem; }

.section-title-wrapper {
  margin-top: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 0.5rem;
}

.section-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-main);
  margin: 0;
}

.tabs-container {
  margin-bottom: 1rem;
}

.currency-tabs {
  display: flex;
  gap: 0.5rem;
  background: #f1f5f9;
  padding: 0.25rem;
  border-radius: 0.75rem;
  width: fit-content;
}

.tab-btn {
  padding: 0.5rem 1.25rem;
  border-radius: 0.625rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.5rem; }
.stat-card.border-danger {
  border-left: 4px solid var(--danger);
}
.empty-card {
  background: transparent;
  box-shadow: none;
  border: none;
}

.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-icon.income { background: #dcfce7; color: #10b981; }
.stat-icon.expense { background: #fee2e2; color: #ef4444; }
.stat-icon.balance { background: #eef2ff; color: #4f46e5; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; }
.stat-icon.warning { background: #fef3c7; color: #b45309; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.danger { background: #fee2e2; color: #ef4444; }

.dashboard-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; }

@media (max-width: 1280px) {
  .dashboard-layout { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .page-header { margin-bottom: 1.5rem; }
  .stats-grid { margin-bottom: 1.5rem; }
  .stat-card { padding: 1rem; }
  .stat-icon { width: 36px; height: 36px; }
  .empty-card { display: none; }
}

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
