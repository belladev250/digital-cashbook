<template>
  <div class="audit-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Stock Audit</h1>
        <p class="text-muted">Reconcile system stock with physical stock counts.</p>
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
            <select v-model="form.productId" required class="input" @change="handleProductSelect">
              <option value="">Select Product</option>
              <option v-for="p in products" :key="p.id" :value="p.id">
                {{ p.name }} (System: {{ p.currentStock }})
              </option>
            </select>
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
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useAudits } from '../composables/useAudits'
import { useInventory } from '../composables/useInventory'
import { useAuthStore } from '../stores/auth'
import { format } from 'date-fns'

const { audits, fetchAudits, createAudit, approveAudit } = useAudits()
const { products, fetchProducts } = useInventory()
const authStore = useAuthStore()

const loading = ref(false)
const form = reactive({
  productId: '',
  productName: '',
  systemStock: 0,
  physicalStock: 0,
  reason: '',
  staffName: 'Admin'
})

let unsubAudits = null
let unsubProducts = null

onMounted(() => {
  unsubAudits = fetchAudits()
  unsubProducts = fetchProducts()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubAudits) unsubAudits()
  if (unsubProducts) unsubProducts()
  unsubAudits = fetchAudits()
  unsubProducts = fetchProducts()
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
    fetchProducts() // Refresh products to see updated stock
    alert('Stock updated successfully.')
  } catch (err) {
    console.error(err)
    alert('Error approving audit')
  }
}

const formatDate = (date) => format(date, 'MMM dd, yyyy')
</script>

<style scoped>
.page-header { margin-bottom: 2rem; }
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
</style>
