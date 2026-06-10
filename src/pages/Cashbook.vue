<template>
  <div class="cashbook-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Cashbook Ledger</h1>
        <p class="text-muted">Track all income and expenses in real-time.</p>
      </div>
      <button class="btn btn-primary" @click="showForm = true">
        <Plus :size="18" />
        New Transaction
      </button>
    </header>

    <div class="tabs-container">
      <div class="currency-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'RWF' }" 
          @click="currencyTab = 'RWF'"
        >RWF View</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'USD' }" 
          @click="currencyTab = 'USD'"
        >USD View</button>
      </div>
    </div>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon income"><ArrowUpRight :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total In ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalIn.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><ArrowDownLeft :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Out ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalOut.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon balance"><Wallet :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Running Balance</p>
          <h3 :class="{ 'text-danger': activeStats.balance < 0 }">
            {{ activeStats.balance.toLocaleString() }} {{ currencyTab }}
          </h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-actions">
        <div class="search-box">
          <Search :size="18" class="search-icon" />
          <input type="text" v-model="search" placeholder="Search description, category..." class="input search-input" />
        </div>
        <div class="filters">
          <select v-model="filterType" class="input filter-select">
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
      </div>

      <table class="data-table">
        <!-- ... thead ... -->
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Category</th>
            <th>Type</th>
            <th>Original Amount</th>
            <th>Rate</th>
            <th>Amount (RWF)</th>
            <th>Balance</th>
            <th v-if="authStore.isAdmin" class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, index) in paginatedTransactions" :key="t.id">
            <td class="date-cell">{{ formatDate(t.date) }}</td>
            <td>
              <div class="description-cell">
                <span class="desc-main">{{ t.description }}</span>
                <span class="desc-sub">{{ t.guestSource || 'No source' }} • {{ t.reference || 'No ref' }}</span>
              </div>
            </td>
            <td><span class="category-badge">{{ t.category }}</span></td>
            <td>
              <span :class="['badge', t.type === 'income' ? 'badge-income' : 'badge-expense']">
                {{ t.type }}
              </span>
            </td>
            <td>{{ t.amountOriginal.toLocaleString() }} {{ t.currency }}</td>
            <td>{{ t.currency === 'USD' ? t.exchangeRate : '-' }}</td>
            <td class="amount-rwf">{{ t.amountRWF.toLocaleString() }}</td>
            <td class="balance-cell">{{ calculateRowBalance(index).toLocaleString() }}</td>
            <td v-if="authStore.isAdmin" class="text-right">
              <div class="action-buttons justify-end">
                <button class="btn btn-sm btn-ghost" title="Edit" @click="handleEdit(t)">
                  <Edit2 :size="16" />
                </button>
                <button class="btn btn-sm btn-ghost text-danger" title="Delete" @click="handleDelete(t.id)">
                  <Trash2 :size="16" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="paginatedTransactions.length === 0">
            <td colspan="9" class="empty-state">No transactions found.</td>
          </tr>
        </tbody>
      </table>

      <PaginationControls 
        v-model:currentPage="currentPage"
        :totalItems="filteredTransactions.length"
        :itemsPerPage="itemsPerPage"
      />
    </div>

    <TransactionForm 
      v-if="showForm" 
      :categories="categories"
      :transaction="selectedTransaction"
      @close="closeForm" 
      @success="handleSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Plus, Search, ArrowUpRight, ArrowDownLeft, Wallet, Edit2, Trash2 } from 'lucide-vue-next'
import { useTransactions } from '../composables/useTransactions'
import { useAuthStore } from '../stores/auth'
import TransactionForm from '../components/Cashbook/TransactionForm.vue'
import PaginationControls from '../components/PaginationControls.vue'
import { format } from 'date-fns'
import { db } from '../firebase/config'
import { doc, getDoc } from 'firebase/firestore'

const { transactions, stats, fetchTransactions, deleteTransaction } = useTransactions()
const authStore = useAuthStore()

const showForm = ref(false)
const selectedTransaction = ref(null)
const search = ref('')
const filterType = ref('')
const categories = ref([])
const currencyTab = ref('RWF')

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(15)

const activeStats = computed(() => {
  return stats.value[currencyTab.value] || { totalIn: 0, totalOut: 0, balance: 0 }
})

const loadCategories = async () => {
  if (!authStore.currentPropertyId) return
  try {
    const docSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    if (docSnap.exists() && docSnap.data().categories) {
      categories.value = docSnap.data().categories
    } else {
      categories.value = ['Accommodation', 'Food & Beverage', 'Transport', 'Salaries', 'Utilities', 'Other']
    }
  } catch (err) {
    console.error("Error loading categories:", err)
  }
}

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchTransactions()
  loadCategories()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchTransactions()
  loadCategories()
})

const formatDate = (date) => {
  return format(date, 'dd MMM yyyy')
}

const filteredTransactions = computed(() => {
  return transactions.value.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(search.value.toLowerCase()) ||
                         t.category.toLowerCase().includes(search.value.toLowerCase()) ||
                         (t.guestSource && t.guestSource.toLowerCase().includes(search.value.toLowerCase()))
    
    const matchesType = !filterType.value || t.type === filterType.value
    
    return matchesSearch && matchesType
  })
})

const paginatedTransactions = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredTransactions.value.slice(start, end)
})

// Reset to first page when search/filter changes
watch([search, filterType], () => {
  currentPage.value = 1
})

// Reverse calculation for running balance in the table
const calculateRowBalance = (indexOnPage) => {
  // Find the real index in filteredTransactions
  const realIndex = ((currentPage.value - 1) * itemsPerPage.value) + indexOnPage
  let balance = 0
  for (let i = filteredTransactions.value.length - 1; i >= realIndex; i--) {
    const t = filteredTransactions.value[i]
    balance += (t.inRWF - t.outRWF)
  }
  return balance
}

const handleEdit = (transaction) => {
  selectedTransaction.value = transaction
  showForm.value = true
}

const handleDelete = async (id) => {
  if (confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
    try {
      await deleteTransaction(id)
    } catch (err) {
      console.error(err)
      alert('Error deleting transaction')
    }
  }
}

const closeForm = () => {
  showForm.value = false
  selectedTransaction.value = null
}

const handleSuccess = () => {
  // onSnapshot handles updates automatically
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.stats-grid {
  margin-bottom: 2rem;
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

.stat-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.25rem;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.income { background: #dcfce7; color: #166534; }
.stat-icon.expense { background: #fee2e2; color: #991b1b; }
.stat-icon.balance { background: #eef2ff; color: #4f46e5; }

.stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
}

.table-actions {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  gap: 1rem;
}

.search-box {
  position: relative;
  flex: 1;
  max-width: 400px;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
}

.search-input {
  padding-left: 2.5rem;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th {
  text-align: left;
  padding: 1rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  color: var(--text-muted);
  border-bottom: 2px solid var(--border);
}

.data-table td {
  padding: 1rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
}

.description-cell {
  display: flex;
  flex-direction: column;
}

.desc-main {
  font-weight: 500;
}

.desc-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.category-badge {
  font-size: 0.75rem;
  background: #f1f5f9;
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  color: var(--text-main);
}

.amount-rwf {
  font-weight: 600;
}

.balance-cell {
  font-weight: 500;
  color: var(--secondary);
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.text-danger { color: var(--danger); }
</style>
