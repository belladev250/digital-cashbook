<template>
  <div class="modal-overlay" @click.self="!loading && $emit('close')">
    <div class="modal-card" role="alertdialog" aria-labelledby="delete-product-title">
      <div class="modal-header">
        <div class="title-row">
          <div class="danger-icon"><Trash2 :size="20" /></div>
          <h2 id="delete-product-title">Delete Product</h2>
        </div>
        <button @click="$emit('close')" class="btn-close" :disabled="loading" aria-label="Close">&times;</button>
      </div>

      <p class="lead">
        Are you sure you want to delete <strong>{{ product.name }}</strong>?
      </p>

      <div class="summary">
        <div class="summary-row">
          <span>Category</span>
          <span>{{ product.category || '-' }}</span>
        </div>
        <div class="summary-row">
          <span>Current stock</span>
          <span>{{ (product.currentStock || 0).toLocaleString() }} units</span>
        </div>
        <div class="summary-row" v-if="stockValue > 0">
          <span>Stock value to write off</span>
          <span>{{ stockValue.toLocaleString() }} {{ product.currency || 'RWF' }}</span>
        </div>
      </div>

      <ul class="info-list">
        <li>The product will be removed from the active inventory list, sales and stock counts.</li>
        <li v-if="(product.currentStock || 0) > 0">
          Its remaining stock of {{ (product.currentStock || 0).toLocaleString() }} units will be written off.
        </li>
        <li>Past sales, stock movements and reports are <strong>kept unchanged</strong>.</li>
        <li>You can then register it again as a new product with the correct details and opening stock.</li>
      </ul>

      <div class="form-group">
        <label for="delete-reason">Reason (optional)</label>
        <input
          id="delete-reason"
          type="text"
          v-model="reason"
          class="input"
          placeholder="e.g. Wrong buy price entered"
          :disabled="loading"
        />
      </div>

      <div v-if="error" class="error-box">{{ error }}</div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" @click="$emit('close')" :disabled="loading">
          Cancel
        </button>
        <button type="button" class="btn btn-danger" @click="handleDelete" :disabled="loading">
          {{ loading ? 'Deleting...' : 'Delete Product' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import { useInventory } from '../../composables/useInventory'

const props = defineProps({
  product: { type: Object, required: true }
})
const emit = defineEmits(['close', 'success'])

const { deleteProduct, getProductValuation } = useInventory()

const reason = ref('')
const loading = ref(false)
const error = ref('')

const stockValue = computed(() => getProductValuation(props.product).currentStockValue || 0)

const handleDelete = async () => {
  loading.value = true
  error.value = ''
  try {
    await deleteProduct(props.product, reason.value)
    emit('success', props.product)
    emit('close')
  } catch (err) {
    console.error('Error deleting product:', err)
    error.value = err.message || 'Could not delete the product. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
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
  max-width: 480px;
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

.title-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.title-row h2 {
  margin: 0;
}

.danger-icon {
  width: 40px;
  height: 40px;
  border-radius: 0.5rem;
  background: #fef2f2;
  color: #dc2626;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: var(--text-muted);
}

.lead {
  margin: 0 0 1rem;
}

.summary {
  background: #f9fafb;
  border: 1px solid #e4e4e7;
  border-radius: 0.5rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.875rem;
  padding: 0.25rem 0;
}

.summary-row span:first-child {
  color: var(--text-muted);
}

.summary-row span:last-child {
  font-weight: 600;
}

.info-list {
  margin: 0 0 1.25rem;
  padding-left: 1.25rem;
  font-size: 0.875rem;
  color: #3f3f46;
  line-height: 1.5;
}

.info-list li + li {
  margin-top: 0.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.error-box {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  border-radius: 0.5rem;
  padding: 0.625rem 0.875rem;
  font-size: 0.875rem;
  margin-bottom: 1rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.btn-secondary {
  background: #fff;
  border: 1px solid #e4e4e7;
  color: #18181b;
}

.btn-secondary:hover:not(:disabled) {
  background: #f4f4f5;
}

.btn-danger {
  background: #dc2626;
  border: 1px solid #dc2626;
  color: #fff;
}

.btn-danger:hover:not(:disabled) {
  background: #b91c1c;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
