<template>
  <div class="cash-handling-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Cash Handling Ledger</h1>
        <p class="text-muted">Tracking cash movements by property and accountant.</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        <Plus :size="18" />
        Add Cash Entry
      </button>
    </header>

    <!-- Stats Summary -->
    <div class="stats-grid mb-6">
      <div class="card stat-card">
        <span class="stat-label">Current Workspace Balance</span>
        <strong class="stat-value">{{ currentBalance.toLocaleString() }} RWF</strong>
      </div>
    </div>

    <!-- Ledger Table -->
    <div class="card table-card">
      <div class="table-header">
        <div class="search-box">
          <Search :size="18" />
          <input v-model="searchQuery" placeholder="Search description, staff..." />
        </div>
        <div class="filters">
          <select v-model="filterCategory" class="input-sm">
            <option value="">All Categories</option>
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Staff/Accountant</th>
              <th>Currency</th>
              <th class="text-right">Cash In</th>
              <th class="text-right">Cash Out</th>
              <th>Description</th>
              <th>Category</th>
              <th class="text-right">Signed Amt</th>
              <th class="text-right">Running Bal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tx in filteredTransactions" :key="tx.id">
              <td>{{ formatDate(tx.date) }}</td>
              <td>{{ tx.accountant }}</td>
              <td>{{ tx.currency }}</td>
              <td class="text-right text-income">{{ tx.cashIn > 0 ? tx.cashIn.toLocaleString() : '-' }}</td>
              <td class="text-right text-expense">{{ tx.cashOut > 0 ? tx.cashOut.toLocaleString() : '-' }}</td>
              <td class="text-description">{{ tx.description }}</td>
              <td><span class="category-tag">{{ tx.category }}</span></td>
              <td class="text-right font-mono" :class="tx.signedAmount >= 0 ? 'text-income' : 'text-expense'">
                {{ tx.signedAmount.toLocaleString() }}
              </td>
              <td class="text-right font-mono font-bold">{{ tx.runningBalance.toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add Entry Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal-card">
        <h3>New Cash Entry - {{ authStore.currentProperty?.name }}</h3>
        <form @submit.prevent="handleAdd">
          <div class="form-grid">
            <div class="form-group">
              <label>Date</label>
              <input type="date" v-model="form.date" required class="input" />
            </div>
            <div class="form-group">
              <label>Accountant</label>
              <input v-model="form.accountant" required class="input" placeholder="e.g. main Accountant" />
            </div>
            <div class="form-group">
              <label>Currency</label>
              <select v-model="form.currency" class="input">
                <option value="RWF">RWF</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div class="form-group">
              <label>Cash In</label>
              <input type="number" v-model.number="form.cashIn" class="input" />
            </div>
            <div class="form-group">
              <label>Cash Out</label>
              <input type="number" v-model.number="form.cashOut" class="input" />
            </div>
            <div class="form-group full-width">
              <label>Description</label>
              <input v-model="form.description" required class="input" placeholder="What is this for?" />
            </div>
            <div class="form-group full-width">
              <label>Category</label>
              <select v-model="form.category" required class="input">
                <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="showAddModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? 'Adding...' : 'Add Entry' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { Plus, Search, Filter } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useCashHandling } from '../composables/useCashHandling'
import { format } from 'date-fns'

const authStore = useAuthStore()
const { transactions, loading, fetchTransactions, addTransaction } = useCashHandling()

const showAddModal = ref(false)
const submitting = ref(false)
const searchQuery = ref('')
const filterCategory = ref('')

const categories = ['Cash in', 'Cash out', 'Room', 'Breakfast', 'Charges', 'Salary', 'Petty Cash']

const form = reactive({
  date: format(new Date(), 'yyyy-MM-dd'),
  accountant: '',
  currency: 'RWF',
  cashIn: 0,
  cashOut: 0,
  description: '',
  category: 'Cash in'
})

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchTransactions()
  form.accountant = authStore.user?.email.split('@')[0] || ''
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchTransactions()
})

const currentBalance = computed(() => {
  // Since transactions are reversed (newest first), the first one has the final running balance
  return transactions.value.length > 0 ? transactions.value[0].runningBalance : 0
})

const filteredTransactions = computed(() => {
  return transactions.value.filter(tx => {
    const matchesSearch = tx.description.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
                         tx.accountant.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesCategory = !filterCategory.value || tx.category === filterCategory.value
    return matchesSearch && matchesCategory
  })
})

const handleAdd = async () => {
  submitting.value = true
  try {
    await addTransaction({
      ...form,
      date: new Date(form.date).getTime(),
      propertyName: authStore.currentProperty?.name || 'Unknown'
    })
    showAddModal.value = false
    // Reset form
    form.cashIn = 0
    form.cashOut = 0
    form.description = ''
  } catch (err) {
    console.error(err)
    alert('Error adding entry')
  } finally {
    submitting.value = false
  }
}

const formatDate = (ts) => format(new Date(ts), 'MMM dd, yyyy')
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.stat-card { padding: 1.25rem; border-left: 4px solid var(--primary); }
.stat-label { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.25rem; }
.stat-value { font-size: 1.25rem; color: var(--text-dark); }

.table-header { padding: 1rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; gap: 1rem; }
.search-box { position: relative; flex: 1; max-width: 400px; }
.search-box svg { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.search-box input { width: 100%; padding: 0.5rem 1rem 0.5rem 2.5rem; border: 1px solid var(--border); border-radius: 0.5rem; }

.table-container { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
th { text-align: left; padding: 1rem; background: #f8fafc; color: var(--text-muted); font-weight: 600; border-bottom: 1px solid var(--border); }
td { padding: 1rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }

.property-badge { background: #e0f2fe; color: #0369a1; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-weight: 600; }
.category-tag { font-size: 0.75rem; color: var(--text-muted); border: 1px solid var(--border); padding: 0.125rem 0.375rem; border-radius: 999px; }
.text-description { max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-dark); }

.font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(4px); }
.modal-card { background: white; border-radius: 1rem; width: 100%; max-width: 600px; padding: 2rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }
.modal-card h3 { margin-bottom: 1.5rem; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.full-width { grid-column: span 2; }
.form-group label { display: block; font-size: 0.75rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--text-muted); }

.modal-actions { display: flex; justify-content: flex-end; gap: 1rem; margin-top: 2rem; }

.text-income { color: #10b981; }
.text-expense { color: #ef4444; }
</style>
