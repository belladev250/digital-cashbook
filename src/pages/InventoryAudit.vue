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
        <button key="close-btn" class="btn btn-danger ml-4" @click="handleCloseCycle" :disabled="cycleLoading">
          {{ cycleLoading ? 'Closing...' : 'Close Cycle & Generate Report' }}
        </button>
      </div>
      <div class="header-actions" v-else>
        <button key="open-btn" class="btn btn-primary" @click="openNewCycle" :disabled="cycleLoading">
          Open New Audit Cycle
        </button>
      </div>
    </header>

    <div class="audit-layout">
      <!-- New Audit Section -->
      <div class="card audit-form-section">
        <div class="section-header-tabs">
          <button 
            class="tab-link" 
            :class="{ active: auditMode === 'single' }"
            @click="auditMode = 'single'"
          >
            Single Entry
          </button>
          <button 
            class="tab-link" 
            :class="{ active: auditMode === 'bulk' }"
            @click="auditMode = 'bulk'"
          >
            Bulk List
          </button>
        </div>

        <div v-if="auditMode === 'single'" class="mt-6">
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

          </form>
        </div>

        <!-- Bulk Audit Mode -->
        <div v-else class="mt-6">
          <div class="bulk-audit-header">
            <h3>Bulk Stock Audit</h3>
            <div class="search-input-wrapper sm">
              <Search :size="14" class="search-icon" />
              <input type="text" v-model="productSearch" placeholder="Filter products..." class="input input-sm" />
            </div>
          </div>
          
          <div class="bulk-audit-table-wrapper">
            <table class="bulk-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>System</th>
                  <th>Physical</th>
                  <th>Diff</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in filteredProducts" :key="p.id">
                  <td>
                    <div class="p-info">
                      <span class="p-name">{{ p.name }}</span>
                      <span class="p-cat">{{ p.category }}</span>
                    </div>
                  </td>
                  <td class="text-muted">{{ p.currentStock }}</td>
                  <td>
                    <input 
                      type="number" 
                      v-model.number="bulkCounts[p.id]" 
                      class="input input-sm w-24" 
                      @focus="$event.target.select()"
                    />
                  </td>
                  <td :class="getDiffClass(p)">
                    {{ getDiff(p) > 0 ? '+' : '' }}{{ getDiff(p) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="form-group mt-4">
            <label>General Note (Optional)</label>
            <textarea v-model="bulkReason" class="input textarea sm" placeholder="Reason for discrepancies..."></textarea>
          </div>

          <button 
            @click="handleBulkAuditSubmit" 
            class="btn btn-primary btn-block mt-4" 
            :disabled="loading || !hasBulkChanges"
          >
            {{ loading ? 'Saving...' : 'Submit All Counts (' + changedItemsCount + ' items)' }}
          </button>
        </div>
      </div>

      <!-- Audit History Section -->
      <div class="card audit-history-section">
        <div class="flex justify-between items-center mb-4">
          <h3>Audit History</h3>
          <button 
            v-if="pendingAudits.length > 0 && authStore.isManager" 
            class="btn btn-sm btn-outline-success"
            @click="handleBulkApprove"
          >
            Approve All Pending ({{ pendingAudits.length }})
          </button>
        </div>
        <div class="history-list mt-6">
          <div v-for="a in paginatedAudits" :key="a.id" class="history-item">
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
        <PaginationControls
          v-model:currentPage="auditsPage"
          :totalItems="audits.length"
          :itemsPerPage="auditsPerPage"
        />
      </div>

      <!-- Cycle History Section -->
      <div class="card cycle-history-section span-2 mt-8">
        <h3>Previous Audit Cycles & Reports</h3>
        <div class="cycle-grid mt-6">
          <template v-for="c in paginatedClosedCycles" :key="c.id">
            <div class="cycle-card">
              <div class="cycle-header">
                <div class="flex flex-col">
                  <span class="cycle-period">{{ formatDate(c.startDate) }} - {{ formatDate(c.endDate) }}</span>
                  <span class="badge badge-neutral w-fit mt-1">Closed</span>
                </div>
                <button 
                  v-if="authStore.isManager"
                  class="btn-delete-report" 
                  title="Delete Report"
                  @click="deleteCycle(c.id)"
                >
                  <Trash2 :size="16" />
                </button>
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
          <div v-if="closedCycles.length === 0" class="empty-text">
            No completed cycles yet.
          </div>
        </div>
        <PaginationControls
          v-model:currentPage="cyclesPage"
          :totalItems="closedCycles.length"
          :itemsPerPage="cyclesPerPage"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useAudits } from '../composables/useAudits'
import { useCycles } from '../composables/useCycles'
import { useInventoryStore } from '../stores/inventory'
import { Search, Trash2 } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { format } from 'date-fns'
import PaginationControls from '../components/PaginationControls.vue'

const { audits, fetchAudits, createAudit, approveAudit, bulkCreateAudits } = useAudits()
const inventoryStore = useInventoryStore()
const { cycles, fetchCycles, closeCycle, deleteCycle } = useCycles()
const authStore = useAuthStore()

const products = computed(() => inventoryStore.activeProducts)
const activeCycle = computed(() => inventoryStore.activeCycle)
const cycleLoading = computed(() => inventoryStore.loading.cycle)
const openNewCycle = inventoryStore.openNewCycle

const auditMode = ref('single')
const loading = ref(false)
const productSearch = ref('')
const bulkCounts = reactive({})
const bulkReason = ref('')

// Initialize bulk counts when products load
watch(products, (newProducts) => {
  newProducts.forEach(p => {
    if (bulkCounts[p.id] === undefined) {
      bulkCounts[p.id] = p.currentStock
    }
  })
}, { immediate: true })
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

const pendingAudits = computed(() => {
  return audits.value.filter(a => a.status === 'Pending')
})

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

const getDiff = (p) => {
  return (bulkCounts[p.id] || 0) - p.currentStock
}

const getDiffClass = (p) => {
  const diff = getDiff(p)
  if (diff > 0) return 'text-success'
  if (diff < 0) return 'text-danger'
  return 'text-muted'
}

const changedItemsCount = computed(() => {
  return products.value.filter(p => bulkCounts[p.id] !== p.currentStock).length
})

const hasBulkChanges = computed(() => changedItemsCount.value > 0)

const handleBulkAuditSubmit = async () => {
  const itemsToAudit = products.value
    .filter(p => bulkCounts[p.id] !== p.currentStock)
    .map(p => ({
      productId: p.id,
      productName: p.name,
      systemStock: p.currentStock,
      physicalStock: bulkCounts[p.id],
      reason: bulkReason.value || 'Bulk Audit Adjustment',
      staffName: authStore.user?.email?.split('@')[0] || 'Admin'
    }))

  if (itemsToAudit.length === 0) return

  loading.value = true
  try {
    await bulkCreateAudits(itemsToAudit)
    alert(`Submitted ${itemsToAudit.length} audit records for approval.`)
    // Update local state to match what was submitted (to clear highlight)
    itemsToAudit.forEach(item => {
      // Find product and update system stock locally for UI feel
    })
    bulkReason.value = ''
  } catch (err) {
    console.error(err)
    alert('Error submitting bulk audit')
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

const handleBulkApprove = async () => {
  if (!confirm(`Are you sure you want to approve ALL ${pendingAudits.value.length} pending audit records? This will update stock for all these products.`)) return
  
  loading.value = true
  try {
    // Process approvals sequentially or in parallel? Parallel is fine for approveAudit
    await Promise.all(pendingAudits.value.map(a => approveAudit(a.id)))
    alert('All pending audits have been approved and stock updated.')
  } catch (err) {
    console.error(err)
    alert('Error during bulk approval. Some records may not have been updated.')
  } finally {
    loading.value = false
  }
}

const handleCloseCycle = async () => {
  if (!confirm('Closing the cycle will lock all current sales and reset the tracking period. Are you sure?')) return
  try {
    await closeCycle(activeCycle.value.id)
    alert('Cycle closed successfully.')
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

// ---------- Pagination ----------
const auditsPerPage = 8
const cyclesPerPage = 6
const auditsPage = ref(1)
const cyclesPage = ref(1)

const closedCycles = computed(() => cycles.value.filter(c => c && c.status === 'Closed'))
const paginatedAudits = computed(() => audits.value.slice((auditsPage.value - 1) * auditsPerPage, auditsPage.value * auditsPerPage))
const paginatedClosedCycles = computed(() => closedCycles.value.slice((cyclesPage.value - 1) * cyclesPerPage, cyclesPage.value * cyclesPerPage))

// Stay on a valid page when the list shrinks (e.g. after deleting a report)
const clampPage = (pageRef, total, size) => {
  const last = Math.max(1, Math.ceil(total / size))
  if (pageRef.value > last) pageRef.value = last
}
watch(() => audits.value.length, (n) => clampPage(auditsPage, n, auditsPerPage))
watch(() => closedCycles.value.length, (n) => clampPage(cyclesPage, n, cyclesPerPage))
watch(() => authStore.currentPropertyId, () => {
  auditsPage.value = 1
  cyclesPage.value = 1
})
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
.section-header-tabs { display: flex; border-bottom: 1px solid var(--border); margin-bottom: 1rem; }
.tab-link { padding: 0.75rem 1rem; background: none; border: none; cursor: pointer; color: var(--text-muted); font-weight: 600; border-bottom: 2px solid transparent; transition: all 0.2s; }
.tab-link.active { color: var(--primary); border-bottom-color: var(--primary); }

.bulk-audit-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.bulk-audit-table-wrapper { max-height: 400px; overflow-y: auto; border: 1px solid var(--border); border-radius: 0.5rem; }
.bulk-table { width: 100%; border-collapse: collapse; }
.bulk-table th { position: sticky; top: 0; background: white; z-index: 5; padding: 0.75rem; text-align: left; border-bottom: 2px solid var(--border); font-size: 0.7rem; text-transform: uppercase; }
.bulk-table td { padding: 0.75rem; border-bottom: 1px solid var(--border); vertical-align: middle; }

.p-info { display: flex; flex-direction: column; }
.p-name { font-weight: 600; font-size: 0.875rem; }
.p-cat { font-size: 0.7rem; color: var(--text-muted); }

.input-sm { padding: 0.4rem 0.5rem; font-size: 0.8rem; }
.textarea.sm { min-height: 60px; }
.w-24 { width: 6rem; }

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
.w-fit { width: fit-content; }
.btn-delete-report { 
  background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0.5rem; border-radius: 0.5rem; transition: all 0.2s;
}
.btn-delete-report:hover { 
  background: #fee2e2; color: #ef4444; 
}
</style>
