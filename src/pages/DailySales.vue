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

    <div class="tabs-container">
      <div class="currency-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'RWF' }" 
          @click="currencyTab = 'RWF'"
        >RWF Sales</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'USD' }" 
          @click="currencyTab = 'USD'"
        >USD Sales</button>
      </div>
    </div>

    <div class="grid grid-cols-5 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon success"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Sales ({{ format(selectedDate, 'MMM dd') }})</p>
          <h3>{{ selectedDaySalesTotal.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Day Profit</p>
          <h3>{{ selectedDayProfitTotal.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon warning"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Weekly Profit</p>
          <h3>{{ weeklyProfitTotal.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon info"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Monthly Profit</p>
          <h3>{{ monthlyProfitTotal.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon neutral"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Logs</p>
          <h3>{{ sales.length }}</h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-actions">
        <div class="filter-group">
          <div class="date-filter">
            <span class="filter-label">Filter Date:</span>
            <input type="date" v-model="dateString" class="input date-input" />
          </div>
          <div class="search-box">
            <Search :size="18" class="search-icon" />
            <input type="text" v-model="search" placeholder="Search product, staff, method..." class="input search-input" />
          </div>
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Receipt #</th>
            <th>Product</th>
            <th>Qty</th>
            <th>Total Sales</th>
            <th>Method</th>
            <th>Staff</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in paginatedSales" :key="s.id">
            <td class="date-cell">{{ formatDate(s.date) }}</td>
            <td><code class="receipt-no">{{ s.receiptNumber }}</code></td>
            <td>
              <div class="product-cell">
                <span class="product-name">{{ s.productName }}</span>
                <span class="product-sub">{{ s.shift }} Shift</span>
              </div>
            </td>
            <td>{{ s.quantity }}</td>
            <td class="font-bold">{{ s.totalSales.toLocaleString() }} {{ s.currency }}</td>
            <td><span class="badge badge-neutral">{{ s.paymentMethod }}</span></td>
            <td>{{ s.staffName }}</td>
            <td>
              <div class="action-buttons">
                <button class="btn btn-sm btn-ghost" title="View Receipt" @click="handleViewReceipt(s.receiptNumber)">
                  <FileText :size="16" />
                </button>
                <button class="btn btn-sm btn-ghost text-danger" title="Void Sale" @click="handleVoidSale(s.receiptNumber, s.id)">
                  <Trash2 :size="16" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="paginatedSales.length === 0">
            <td colspan="8" class="empty-state">No sales recorded yet.</td>
          </tr>
        </tbody>
      </table>

      <PaginationControls 
        v-model:currentPage="currentPage"
        :totalItems="filteredSales.length"
        :itemsPerPage="itemsPerPage"
      />
    </div>

    <SaleForm 
      v-if="showForm" 
      @close="showForm = false" 
      @success="fetchSales"
    />

    <ReceiptView 
      v-if="showReceipt" 
      :receipt="selectedTransaction" 
      @close="showReceipt = false" 
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ShoppingCart, Search, TrendingUp, DollarSign, Activity, FileText, Trash2 } from 'lucide-vue-next'
import { useSales } from '../composables/useSales'
import { useAuthStore } from '../stores/auth'
import SaleForm from '../components/DailySales/SaleForm.vue'
import ReceiptView from '../components/DailySales/ReceiptView.vue'
import PaginationControls from '../components/PaginationControls.vue'
import { format, isToday, isThisWeek, isThisMonth, isSameDay, parseISO } from 'date-fns'

const { sales, loading, fetchSales, fetchTransaction, deleteTransaction } = useSales()
const authStore = useAuthStore()

const search = ref('')
const showForm = ref(false)
const showReceipt = ref(false)
const selectedTransaction = ref(null)
const currencyTab = ref('RWF')
const dateString = ref(format(new Date(), 'yyyy-MM-dd'))

const selectedDate = computed(() => parseISO(dateString.value))

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(15)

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
    const matchesSearch = s.productName.toLowerCase().includes(term) ||
           s.staffName.toLowerCase().includes(term) ||
           s.paymentMethod.toLowerCase().includes(term)
    
    const matchesDate = isSameDay(s.date, selectedDate.value)
    
    return matchesSearch && matchesDate && s.currency === currencyTab.value
  })
})

const paginatedSales = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredSales.value.slice(start, end)
})

watch([search, currencyTab, dateString], () => {
  currentPage.value = 1
})

const selectedDaySalesTotal = computed(() => {
  return sales.value
    .filter(s => isSameDay(s.date, selectedDate.value) && s.currency === currencyTab.value)
    .reduce((sum, s) => sum + s.totalSales, 0)
})

const selectedDayProfitTotal = computed(() => {
  return sales.value
    .filter(s => isSameDay(s.date, selectedDate.value) && s.currency === currencyTab.value)
    .reduce((sum, s) => sum + s.profit, 0)
})

const weeklyProfitTotal = computed(() => {
  return sales.value
    .filter(s => isThisWeek(s.date) && s.currency === currencyTab.value)
    .reduce((sum, s) => sum + s.profit, 0)
})

const monthlyProfitTotal = computed(() => {
  return sales.value
    .filter(s => isThisMonth(s.date) && s.currency === currencyTab.value)
    .reduce((sum, s) => sum + s.profit, 0)
})

const formatDate = (date) => {
  return format(date, 'MMM dd, HH:mm')
}

const handleViewReceipt = async (receiptNumber) => {
  if (!receiptNumber) return
  const tx = await fetchTransaction(receiptNumber)
  if (tx) {
    selectedTransaction.value = tx
    showReceipt.value = true
  } else {
    alert('Transaction details not found.')
  }
}

const handleVoidSale = async (receiptNumber, saleId) => {
  const identifier = receiptNumber || `Sale #${saleId.slice(-4)}`
  if (!confirm(`Are you sure you want to VOID this transaction (${identifier})? This will restore stock and remove the sale from reports.`)) return
  
  try {
    await deleteTransaction(receiptNumber, saleId)
    alert('Transaction voided successfully.')
  } catch (err) {
    console.error(err)
    alert('Error voiding transaction: ' + err.message)
  }
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.stats-grid { margin-bottom: 2rem; }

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

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.warning { background: #fffbeb; color: #b45309; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; }
.stat-icon.neutral { background: #f1f5f9; color: #64748b; }

.table-actions { display: flex; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; }
.filter-group { display: flex; gap: 1.5rem; align-items: center; width: 100%; }
.date-filter { display: flex; align-items: center; gap: 0.5rem; }
.filter-label { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
.date-input { padding: 0.5rem; border-radius: 0.5rem; border: 1px solid var(--border); font-size: 0.875rem; }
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

.action-buttons {
  display: flex;
  gap: 0.25rem;
}

.receipt-no {
  font-family: monospace;
  background: #f1f5f9;
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  color: var(--primary);
}

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }
</style>
