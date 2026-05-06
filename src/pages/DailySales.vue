<template>
  <div class="sales-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Daily Sales</h1>
        <p class="text-muted">Record and monitor daily product sales and revenue.</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" @click="showForm = true">
          <ShoppingCart :size="18" />
          New Sale
        </button>
      </div>
    </header>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon success"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Today's Sales</p>
          <h3>{{ todaySalesTotal.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Today's Profit</p>
          <h3>{{ todayProfitTotal.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon info"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Transactions</p>
          <h3>{{ sales.length }}</h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-actions">
        <div class="search-box">
          <Search :size="18" class="search-icon" />
          <input type="text" v-model="search" placeholder="Search product, staff, method..." class="input search-input" />
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Product</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Total Sales</th>
            <th>Profit</th>
            <th>Method</th>
            <th>Staff</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in filteredSales" :key="s.id">
            <td class="date-cell">{{ formatDate(s.date) }}</td>
            <td>
              <div class="product-cell">
                <span class="product-name">{{ s.productName }}</span>
                <span class="product-sub">{{ s.shift }} Shift</span>
              </div>
            </td>
            <td>{{ s.quantity }}</td>
            <td>{{ s.unitSellPrice.toLocaleString() }}</td>
            <td class="font-bold">{{ s.totalSales.toLocaleString() }} {{ s.currency }}</td>
            <td class="text-success">{{ s.profit.toLocaleString() }}</td>
            <td><span class="badge badge-neutral">{{ s.paymentMethod }}</span></td>
            <td>{{ s.staffName }}</td>
          </tr>
          <tr v-if="filteredSales.length === 0">
            <td colspan="8" class="empty-state">No sales recorded yet.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <SaleForm 
      v-if="showForm" 
      @close="showForm = false" 
      @success="fetchSales"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ShoppingCart, Search, TrendingUp, DollarSign, Activity } from 'lucide-vue-next'
import { useSales } from '../composables/useSales'
import { useAuthStore } from '../stores/auth'
import SaleForm from '../components/DailySales/SaleForm.vue'
import { format, isToday } from 'date-fns'

const { sales, loading, fetchSales } = useSales()
const authStore = useAuthStore()

const search = ref('')
const showForm = ref(false)

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchSales()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchSales()
})

const filteredSales = computed(() => {
  return sales.value.filter(s => {
    const term = search.value.toLowerCase()
    return s.productName.toLowerCase().includes(term) ||
           s.staffName.toLowerCase().includes(term) ||
           s.paymentMethod.toLowerCase().includes(term)
  })
})

const todaySalesTotal = computed(() => {
  return sales.value
    .filter(s => isToday(s.date) && s.currency === 'RWF')
    .reduce((sum, s) => sum + s.totalSales, 0)
})

const todayProfitTotal = computed(() => {
  return sales.value
    .filter(s => isToday(s.date) && s.currency === 'RWF')
    .reduce((sum, s) => sum + s.profit, 0)
})

const formatDate = (date) => {
  return format(date, 'MMM dd, HH:mm')
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.stats-grid { margin-bottom: 2rem; }

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; }

.table-actions { display: flex; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; }
.search-box { position: relative; flex: 1; max-width: 400px; }
.search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.search-input { padding-left: 2.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); border-bottom: 2px solid var(--border); }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.date-cell { white-space: nowrap; color: var(--text-muted); font-size: 0.75rem; }
.product-cell { display: flex; flex-direction: column; }
.product-name { font-weight: 600; color: var(--text-main); }
.product-sub { font-size: 0.75rem; color: var(--text-muted); }

.badge-neutral { background: #f1f5f9; color: #64748b; }
.text-success { color: #15803d; font-weight: 600; }

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }
</style>
