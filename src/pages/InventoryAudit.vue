<template>
  <div class="audit-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Stock Audit</h1>
        <p class="text-muted">Reconcile system stock with physical stock counts.</p>
      </div>
      <div class="header-actions" v-if="activeCycle">
        <div class="cycle-info">
          <span class="badge badge-success">Cycle Open</span>
          <span class="text-xs text-muted ml-2">Started: {{ formatDate(activeCycle.startDate) }}</span>
        </div>
        <button class="btn btn-danger ml-4" @click="handleCloseCycle" :disabled="cycleLoading">
          {{ cycleLoading ? 'Closing...' : 'Close Cycle & Generate Report' }}
        </button>
      </div>
      <div class="header-actions" v-else>
        <button class="btn btn-primary" @click="openNewCycle" :disabled="cycleLoading">
          Open New Audit Cycle
        </button>
      </div>
    </header>

    <div class="audit-layout">
      <!-- New Audit Section -->
      <div class="card audit-form-section">
        <h3>New Physical Count</h3>
        <p class="text-muted mb-6">Select a product and enter the actual quantity found on the shelf.</p>
        
        <form @submit.prevent="handleAuditSubmit" class="space-y-4">
          <div class="form-group">
            <label>Product</label>
            <div class="product-search-container">
              <div class="search-input-wrapper mb-2">
                <Search :size="16" class="search-icon" />
                <input 
                  type="text" 
                  v-model="productSearch" 
                  placeholder="Search product name..." 
                  class="input search-input"
                />
              </div>
              <select v-model="form.productId" required class="input" @change="handleProductSelect">
                <option value="">Select Product ({{ filteredProducts.length }} found)</option>
                <option v-for="p in filteredProducts" :key="p.id" :value="p.id">
                  {{ p.name }} (System: {{ p.currentStock }})
                </option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="form-group">
              <label>System Stock</label>
              <input type="number" :value="selectedProduct?.currentStock || 0" readonly class="input bg-gray-50" />
            </div>
            <div class="form-group">
              <label>Physical Stock</label>
              <input type="number" v-model.number="form.physicalStock" required class="input" min="0" />
            </div>
          </div>

          <div class="form-group" v-if="stockDifference !== 0">
            <label>Reason for Difference</label>
            <textarea v-model="form.reason" required class="input textarea" placeholder="e.g. Expired, damaged, misplaced..."></textarea>
          </div>

          <div v-if="stockDifference !== 0" :class="['diff-alert', stockDifference > 0 ? 'alert-pos' : 'alert-neg']">
            {{ stockDifference > 0 ? '+' : '' }}{{ stockDifference }} units difference detected.
          </div>

          <button type="submit" class="btn btn-primary btn-block" :disabled="loading || !form.productId">
            {{ loading ? 'Saving...' : 'Submit Audit Record' }}
          </button>
        </form>
      </div>

      <!-- Audit History Section -->
      <div class="card audit-history-section">
        <h3>Audit History</h3>
        <div class="history-list mt-6">
          <div v-for="a in audits" :key="a.id" class="history-item">
            <div class="history-header">
              <span class="history-date">{{ formatDate(a.auditDate) }}</span>
              <span :class="['badge', a.status === 'Approved' ? 'badge-success' : 'badge-warning']">
                {{ a.status }}
              </span>
            </div>
            <div class="history-body">
              <p class="history-product">{{ a.productName }}</p>
              <div class="history-stats">
                <span>System: {{ a.systemStock }}</span>
                <span>Physical: {{ a.physicalStock }}</span>
                <span :class="a.physicalStock - a.systemStock >= 0 ? 'text-success' : 'text-danger'">
                  Diff: {{ a.physicalStock - a.systemStock }}
                </span>
              </div>
              <p class="history-reason" v-if="a.reason">{{ a.reason }}</p>
            </div>
            <div class="history-actions" v-if="a.status === 'Pending' && authStore.isManager">
              <button class="btn btn-sm btn-outline-primary" @click="handleApprove(a.id)">
                Approve & Update Stock
              </button>
            </div>
          </div>
          <div v-if="audits.length === 0" class="empty-text">No audit history found.</div>
        </div>
      </div>

      <!-- Cycle History Section -->
      <div class="card cycle-history-section span-2 mt-8">
        <h3>Previous Audit Cycles & Reports</h3>
        <div class="cycle-grid mt-6">
          <template v-for="c in cycles" :key="c.id">
            <div class="cycle-card" v-if="c && c.status === 'Closed'">
              <div class="cycle-header">
                <span class="cycle-period">{{ formatDate(c.startDate) }} - {{ formatDate(c.endDate) }}</span>
                <span class="badge badge-neutral">Closed</span>
              </div>
              <div class="cycle-stats-grid">
                <div class="cycle-stat">
                  <p class="label">Total Sales</p>
                  <p class="value">{{ c.report?.totalSales?.toLocaleString() || 0 }} RWF</p>
                </div>
                <div class="cycle-stat">
                  <p class="label">Net Profit</p>
                  <p class="value text-success">{{ c.report?.totalProfit?.toLocaleString() || 0 }} RWF</p>
                </div>
                <div class="cycle-stat">
                  <p class="label">Stock Diffs</p>
                  <p class="value" :class="c.report?.stockDiffCount < 0 ? 'text-danger' : 'text-success'">
                    {{ c.report?.stockDiffCount || 0 }} units
                  </p>
                </div>
                <div class="cycle-stat">
                  <p class="label">Sales Count</p>
                  <p class="value">{{ c.report?.salesCount || 0 }}</p>
                </div>
              </div>
            </div>
          </template>
          <div v-if="cycles.filter(c => c && c.status === 'Closed').length === 0" class="empty-text">
            No completed cycles yet.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useAudits } from '../composables/useAudits'
import { useCycles } from '../composables/useCycles'
import { useInventoryStore } from '../stores/inventory'
import { Search } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { format } from 'date-fns'

const { audits, fetchAudits, createAudit, approveAudit } = useAudits()
const inventoryStore = useInventoryStore()
const { activeCycle, cycles, fetchCycles, closeCycle } = useCycles()
const authStore = useAuthStore()

const products = computed(() => inventoryStore.products)
const cycleLoading = computed(() => inventoryStore.loading.cycle)
const openNewCycle = inventoryStore.openNewCycle

const loading = ref(false)
const productSearch = ref('')
const form = reactive({
  productId: '',
  productName: '',
  systemStock: 0,
  physicalStock: 0,
  reason: '',
  staffName: 'Admin'
})

let unsubAudits = null

onMounted(() => {
  unsubAudits = fetchAudits()
  fetchCycles()
})

const filteredProducts = computed(() => {
  if (!productSearch.value) return products.value
  const term = productSearch.value.toLowerCase()
  return products.value.filter(p => 
    p.name.toLowerCase().includes(term)
  )
})

const selectedProduct = computed(() => {
  return products.value.find(p => p.id === form.productId)
})

const stockDifference = computed(() => {
  if (!selectedProduct.value) return 0
  return form.physicalStock - selectedProduct.value.currentStock
})

const handleProductSelect = () => {
  if (selectedProduct.value) {
    form.productName = selectedProduct.value.name
    form.systemStock = selectedProduct.value.currentStock
    form.physicalStock = selectedProduct.value.currentStock
  }
}

const handleAuditSubmit = async () => {
  loading.value = true
  try {
    await createAudit({
      ...form,
      auditDate: new Date()
    })
    // Reset form
    form.productId = ''
    form.reason = ''
    alert('Audit record submitted for approval.')
  } catch (err) {
    console.error(err)
    alert('Error submitting audit')
  } finally {
    loading.value = false
  }
}

const handleApprove = async (id) => {
  if (!confirm('This will update the system stock to match the physical count. Continue?')) return
  try {
    await approveAudit(id)
    alert('Stock updated successfully.')
  } catch (err) {
    console.error(err)
    alert('Error approving audit')
  }
}

const handleCloseCycle = async () => {
  if (!confirm('Closing the cycle will lock all current sales and reset the tracking period. Are you sure?')) return
  try {
    await closeCycle(activeCycle.value.id)
    alert('Cycle closed and new cycle started.')
  } catch (err) {
    console.error(err)
    alert(err.message || 'Error closing cycle')
  }
}

const formatDate = (date) => {
  if (!date) return '...'
  try {
    return format(date, 'MMM dd, yyyy')
  } catch (e) {
    return '...'
  }
}
</script>

<style scoped>
.page-header { margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; }
.header-actions { display: flex; align-items: center; }
.cycle-info { display: flex; align-items: center; background: #f8fafc; padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid var(--border); }
.audit-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }

.audit-form-section { height: fit-content; }
.diff-alert { padding: 0.75rem; border-radius: 0.5rem; font-weight: 600; text-align: center; }
.alert-pos { background: #dcfce7; color: #15803d; }
.alert-neg { background: #fee2e2; color: #b91c1c; }

.history-list { display: flex; flex-direction: column; gap: 1rem; }
.history-item { border: 1px solid var(--border); padding: 1rem; border-radius: 0.75rem; }
.history-header { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
.history-date { font-size: 0.75rem; color: var(--text-muted); }
.history-product { font-weight: 700; color: var(--text-main); }
.history-stats { display: flex; gap: 1rem; font-size: 0.875rem; margin: 0.25rem 0; }
.history-reason { font-size: 0.75rem; font-style: italic; color: var(--text-muted); margin-top: 0.5rem; }
.history-actions { margin-top: 1rem; border-top: 1px solid var(--border); pt: 0.75rem; }

.badge-success { background: #dcfce7; color: #15803d; }
.badge-warning { background: #fef3c7; color: #b45309; }

.textarea { min-height: 80px; resize: none; }
.btn-block { width: 100%; margin-top: 1rem; }
.empty-text { text-align: center; color: var(--text-muted); padding: 2rem; }
.text-success { color: #15803d; }
.text-danger { color: #b91c1c; }

.span-2 { grid-column: span 2; }

.cycle-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
.cycle-card { border: 1px solid var(--border); padding: 1.25rem; border-radius: 1rem; background: #fcfcfc; }
.cycle-header { display: flex; justify-content: space-between; margin-bottom: 1rem; }
.cycle-period { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); }
.cycle-stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.cycle-stat .label { font-size: 0.65rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.25rem; }
.cycle-stat .value { font-size: 1rem; font-weight: 700; color: var(--text-main); }

.product-search-container {
  display: flex;
  flex-direction: column;
}

.search-input-wrapper {
  position: relative;
}

.search-input-wrapper .search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-input-wrapper .search-input {
  padding-left: 2.5rem;
  font-size: 0.875rem;
}
</style>
