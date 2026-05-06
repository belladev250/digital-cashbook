<template>
  <div class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Add Stock Batch</h2>
        <button @click="$emit('close')" class="btn-close">&times;</button>
      </div>

      <div class="product-info mb-6">
        <p class="text-muted">Adding stock for:</p>
        <p class="font-bold text-lg text-primary">{{ product.name }}</p>
      </div>

      <form @submit.prevent="handleSubmit" class="form-grid">
        <div class="form-group">
          <label>Quantity Received</label>
          <input type="number" v-model.number="form.quantityReceived" required class="input" min="1" />
        </div>

        <div class="form-group">
          <label>Batch Number (Optional)</label>
          <input type="text" v-model="form.batchNumber" class="input" placeholder="e.g. B-001" />
        </div>

        <div class="form-group">
          <label>Unit Buy Price ({{ product.currency }})</label>
          <input type="number" v-model.number="form.unitBuyPrice" required class="input" step="0.01" />
        </div>

        <div class="form-group">
          <label>Unit Sell Price ({{ product.currency }})</label>
          <input type="number" v-model.number="form.unitSellPrice" required class="input" step="0.01" />
        </div>

        <div class="form-group">
          <label>Date Received</label>
          <input type="date" v-model="form.dateReceived" required class="input" />
        </div>

        <div class="form-group">
          <label>Expiry Date (Optional)</label>
          <input type="date" v-model="form.expiryDate" class="input" />
        </div>

        <div class="form-group span-2">
          <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
            {{ loading ? 'Adding Stock...' : 'Confirm Stock Receipt' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useInventory } from '../../composables/useInventory'
import { format } from 'date-fns'

const props = defineProps({
  product: {
    type: Object,
    required: true
  }
})
const emit = defineEmits(['close', 'success'])

const { addBatch } = useInventory()
const loading = ref(false)

const form = reactive({
  productId: props.product.id,
  quantityReceived: 0,
  batchNumber: '',
  unitBuyPrice: 0,
  unitSellPrice: 0,
  dateReceived: format(new Date(), 'yyyy-MM-dd'),
  expiryDate: '',
  supplier: props.product.supplier || ''
})

const handleSubmit = async () => {
  loading.value = true
  try {
    const data = {
      ...form,
      dateReceived: new Date(form.dateReceived),
      expiryDate: form.expiryDate ? new Date(form.expiryDate) : null
    }
    await addBatch(data)
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert('Error adding batch')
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
  width: 100%;
  max-width: 500px;
  border-radius: 1rem;
  padding: 2rem;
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

.span-2 {
  grid-column: span 2;
}

.btn-block {
  width: 100%;
  margin-top: 1rem;
}

.product-info {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 0.5rem;
  border-left: 4px solid var(--primary);
}
</style>
