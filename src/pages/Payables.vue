<template>
  <div class="payables-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Supplier Payables</h1>
        <p class="text-muted">Track outstanding bills, record supplier payments, and monitor company debts.</p>
      </div>
    </header>

    <!-- Payables summary cards -->
    <div class="grid grid-cols-3 stats-grid mb-6">
      <div class="card stat-card">
        <div class="stat-icon danger"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Outstanding Debt</p>
          <h3 class="text-danger">{{ totalDebt.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Paid Suppliers</p>
          <h3>{{ totalPaid.toLocaleString() }} RWF</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Supplier Invoiced</p>
          <h3>{{ totalInvoiced.toLocaleString() }} RWF</h3>
        </div>
      </div>
    </div>

    <!-- Filter & search actions -->
    <div class="card table-card">
      <div class="table-actions">
        <div class="search-box">
          <Search :size="18" class="search-icon" />
          <input 
            type="text" 
            v-model="search" 
            placeholder="Search supplier name or product..." 
            class="input search-input" 
          />
        </div>
        <div class="filters">
          <select v-model="filterStatus" class="input filter-select">
            <option value="">All Statuses</option>
            <option value="UNPAID">Unpaid Only</option>
            <option value="PARTIAL">Partially Paid</option>
            <option value="PAID">Fully Paid</option>
          </select>
        </div>
      </div>

      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Supplier Name</th>
              <th>Product / Bill</th>
              <th>Total Bill</th>
              <th>Amount Paid</th>
              <th>Outstanding Balance</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in paginatedPayables" :key="p.id">
              <td><strong>{{ p.supplier }}</strong></td>
              <td><span class="category-badge">{{ p.productName || 'Stock Intake' }}</span></td>
              <td class="font-semibold">{{ p.totalAmount.toLocaleString() }} RWF</td>
              <td class="text-success font-semibold">{{ p.amountPaid.toLocaleString() }} RWF</td>
              <td class="text-danger font-semibold">{{ p.balance.toLocaleString() }} RWF</td>
              <td>
                <span :class="['due-date-badge', isOverdue(p.dueDate, p.balance) ? 'text-danger font-bold' : 'text-muted']">
                  {{ formatDate(p.dueDate) }}
                  <span v-if="isOverdue(p.dueDate, p.balance)" class="alert-indicator ml-1">⚠️</span>
                </span>
              </td>
              <td>
                <span :class="['badge', getStatusBadgeClass(p.status)]">
                  {{ p.status }}
                </span>
              </td>
              <td>
                <button 
                  v-if="p.balance > 0 && authStore.isManager" 
                  class="btn btn-sm btn-outline-primary"
                  @click="openPaymentModal(p)"
                >
                  Pay Supplier
                </button>
                <span v-else class="text-muted text-xs italic">No actions needed</span>
              </td>
            </tr>
            <tr v-if="paginatedPayables.length === 0">
              <td colspan="8" class="empty-state">No payables matching your search filter.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <PaginationControls 
        v-model:currentPage="currentPage"
        :totalItems="filteredPayables.length"
        :itemsPerPage="itemsPerPage"
      />
    </div>

    <!-- Pay Supplier Modal -->
    <div class="modal-overlay" v-if="showPaymentModal">
      <div class="modal-card">
        <div class="modal-header">
          <h2>Record Supplier Payment</h2>
          <button @click="closePaymentModal" class="btn-close">&times;</button>
        </div>

        <div class="payable-info mb-6">
          <p class="text-muted">Supplier Payment for:</p>
          <p class="font-bold text-lg text-primary">{{ selectedPayable.supplier }}</p>
          <p class="text-sm text-muted">Outstanding Balance: <strong class="text-danger">{{ selectedPayable.balance.toLocaleString() }} RWF</strong></p>
        </div>

        <form @submit.prevent="handlePaymentSubmit" class="form-grid">
          <div class="form-group span-2">
            <label>Amount to Pay (RWF)</label>
            <input 
              type="number" 
              v-model.number="paymentForm.amount" 
              required 
              class="input" 
              min="1" 
              :max="selectedPayable.balance"
            />
          </div>

          <div class="form-group span-2">
            <label>Payment Method</label>
            <select v-model="paymentForm.method" required class="input">
              <option value="Cash">Cash</option>
              <option value="Bank">Bank Transfer</option>
              <option value="Mobile Money">Mobile Money</option>
            </select>
          </div>

          <div class="form-group span-2">
            <label>Payment Date</label>
            <input type="date" v-model="paymentForm.date" required class="input" />
          </div>

          <div class="form-group span-2">
            <label>Notes / Reference (Optional)</label>
            <textarea 
              v-model="paymentForm.note" 
              class="input textarea" 
              placeholder="e.g. Paid partial amount for Dunhill batch receipt..."
            ></textarea>
          </div>

          <div class="form-group span-2 mt-4">
            <button type="submit" class="btn btn-primary btn-block" :disabled="submitting">
              {{ submitting ? 'Processing Payment...' : 'Confirm Supplier Payment' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { TrendingUp, TrendingDown, DollarSign, Search } from 'lucide-vue-next'
import { usePayables } from '../composables/usePayables'
import { useAuthStore } from '../stores/auth'
import PaginationControls from '../components/PaginationControls.vue'
import { format, isBefore, startOfDay } from 'date-fns'

const { 
  payables, 
  loading, 
  fetchPayables, 
  paySupplier, 
  totalDebt, 
  totalPaid, 
  totalInvoiced 
} = usePayables()

const authStore = useAuthStore()

const search = ref('')
const filterStatus = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(15)

// Modal states
const showPaymentModal = ref(false)
const selectedPayable = ref(null)
const submitting = ref(false)

const paymentForm = reactive({
  amount: 0,
  method: 'Cash',
  date: format(new Date(), 'yyyy-MM-dd'),
  note: ''
})

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchPayables()
})

onBeforeUnmount(() => {
  if (unsubscribe) unsubscribe()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchPayables()
})

const filteredPayables = computed(() => {
  return payables.value.filter(p => {
    const term = search.value.toLowerCase()
    const matchesSearch = p.supplier.toLowerCase().includes(term) ||
                          (p.productName || '').toLowerCase().includes(term)
    const matchesStatus = !filterStatus.value || p.status === filterStatus.value
    return matchesSearch && matchesStatus
  })
})

const paginatedPayables = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredPayables.value.slice(start, end)
})

watch([search, filterStatus], () => {
  currentPage.value = 1
})

const isOverdue = (dueDate, balance) => {
  if (!dueDate || balance <= 0) return false
  return isBefore(startOfDay(dueDate), startOfDay(new Date()))
}

const formatDate = (date) => {
  if (!date) return ''
  try {
    return format(new Date(date), 'MMM dd, yyyy')
  } catch (e) {
    return ''
  }
}

const getStatusBadgeClass = (status) => {
  if (status === 'PAID') return 'badge-success'
  if (status === 'PARTIAL') return 'badge-warning'
  return 'badge-neutral'
}

const openPaymentModal = (payable) => {
  selectedPayable.value = payable
  paymentForm.amount = payable.balance
  paymentForm.method = 'Cash'
  paymentForm.date = format(new Date(), 'yyyy-MM-dd')
  paymentForm.note = ''
  showPaymentModal.value = true
}

const closePaymentModal = () => {
  showPaymentModal.value = false
  selectedPayable.value = null
}

const handlePaymentSubmit = async () => {
  if (paymentForm.amount <= 0 || paymentForm.amount > selectedPayable.value.balance) {
    alert('Please enter a valid payment amount.')
    return
  }

  submitting.value = true
  try {
    await paySupplier(
      selectedPayable.value.id,
      paymentForm.amount,
      paymentForm.method,
      paymentForm.date,
      paymentForm.note
    )
    alert('Supplier payment recorded and cashbook expense logged successfully.')
    closePaymentModal()
  } catch (err) {
    console.error(err)
    alert('Error saving payment: ' + (err.message || err))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; gap: 1rem; }

.stats-grid { 
  display: grid; 
  grid-template-columns: repeat(3, 1fr); 
  gap: 1.5rem; 
  margin-bottom: 2rem; 
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.danger { background: #fee2e2; color: #ef4444; }

.table-actions { display: flex; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; }

@media (max-width: 768px) {
  .table-actions {
    flex-direction: column;
  }
  .search-box {
    max-width: none;
  }
  .filters .input {
    width: 100%;
  }
}

.search-box { position: relative; flex: 1; max-width: 400px; }
.search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.search-input { padding-left: 2.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); border-bottom: 2px solid var(--border); white-space: nowrap; }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.category-badge { font-size: 0.75rem; background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 0.375rem; white-space: nowrap; }

.badge-success { background: #dcfce7; color: #15803d; }
.badge-warning { background: #fef3c7; color: #b45309; }
.badge-neutral { background: #f1f5f9; color: #64748b; }

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-card {
  background: white;
  width: 95%;
  max-width: 450px;
  border-radius: 1rem;
  padding: 2rem;
  max-height: 90vh;
  overflow-y: auto;
}

@media (max-width: 640px) {
  .modal-card {
    padding: 1.5rem;
    width: 100%;
    border-radius: 1rem 1rem 0 0;
    position: fixed;
    bottom: 0;
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: var(--text-muted);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}

.span-2 {
  grid-column: span 2;
}

@media (max-width: 640px) {
  .span-2 {
    grid-column: span 1;
  }
}

.btn-block {
  width: 100%;
  margin-top: 1rem;
}

.payable-info {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 0.5rem;
  border-left: 4px solid var(--primary);
}

.textarea {
  min-height: 80px;
  resize: none;
}
</style>
