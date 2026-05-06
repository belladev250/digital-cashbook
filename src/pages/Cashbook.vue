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

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon income"><ArrowUpRight :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total In (RWF)</p>
          <h3>{{ stats.totalIn.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><ArrowDownLeft :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Out (RWF)</p>
          <h3>{{ stats.totalOut.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon balance"><Wallet :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Running Balance</p>
          <h3 :class="{ 'text-danger': stats.balance < 0 }">
            {{ stats.balance.toLocaleString() }} RWF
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
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, index) in filteredTransactions" :key="t.id">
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
          </tr>
          <tr v-if="filteredTransactions.length === 0">
            <td colspan="8" class="empty-state">No transactions found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <TransactionForm 
      v-if="showForm" 
      :categories="categories"
      @close="showForm = false" 
      @success="handleSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Plus, Search, ArrowUpRight, ArrowDownLeft, Wallet } from 'lucide-vue-next'
import { useTransactions } from '../composables/useTransactions'
import { useAuthStore } from '../stores/auth'
import TransactionForm from '../components/Cashbook/TransactionForm.vue'
import { format } from 'date-fns'
import { db } from '../firebase/config'
import { doc, getDoc } from 'firebase/firestore'

const { transactions, stats, fetchTransactions } = useTransactions()
const authStore = useAuthStore()

const showForm = ref(false)
const search = ref('')
const filterType = ref('')
const categories = ref([])

const loadCategories = async () => {
  if (!authStore.currentPropertyId) return
  try {
    const docSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    if (docSnap.exists() && docSnap.data().categories) {
      categories.value = docSnap.data().categories
    } else {
      // Fallback defaults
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

// Reverse calculation for running balance in the table
const calculateRowBalance = (index) => {
  let balance = 0
  // Note: filteredTransactions is desc by date, so we sum from the end up to this index
  for (let i = filteredTransactions.value.length - 1; i >= index; i--) {
    const t = filteredTransactions.value[i]
    balance += (t.inRWF - t.outRWF)
  }
  return balance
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
