<template>
  <div class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Adjust Stock Level</h2>
        <button @click="$emit('close')" class="btn-close">&times;</button>
      </div>

      <div class="product-info mb-6">
        <p class="text-muted">Adjusting stock for:</p>
        <p class="font-bold text-lg text-primary">{{ product.name }}</p>
        <p class="text-sm text-muted">Current System Stock: <strong class="text-main">{{ product.currentStock }}</strong> {{ product.unit || 'units' }}</p>
      </div>

      <form @submit.prevent="handleSubmit" class="form-grid">
        <div class="form-group span-2">
          <label>Adjustment Type</label>
          <select v-model="form.type" required class="input">
            <option value="WASTAGE">Wastage (Damaged / Lost)</option>
            <option value="EXPIRED">Expired Stock</option>
            <option value="TRANSFER">Transfer Out</option>
          </select>
        </div>

        <div class="form-group span-2">
          <label>Quantity to Deduct (Max: {{ product.currentStock }})</label>
          <input 
            type="number" 
            v-model.number="form.quantity" 
            required 
            class="input" 
            min="1" 
            :max="product.currentStock"
          />
        </div>

        <div class="form-group span-2">
          <label>Reason / Note</label>
          <textarea 
            v-model="form.reason" 
            required 
            class="input textarea" 
            placeholder="Provide a reason for this adjustment..."
          ></textarea>
        </div>

        <div class="form-group span-2">
          <button type="submit" class="btn btn-danger btn-block" :disabled="loading || product.currentStock <= 0">
            {{ loading ? 'Saving Adjustment...' : 'Record Adjustment' }}
          </button>
          <p v-if="product.currentStock <= 0" class="text-danger text-xs text-center mt-2">
            No stock available to adjust.
          </p>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useInventory } from '../../composables/useInventory'

const props = defineProps({
  product: {
    type: Object,
    required: true
  }
})
const emit = defineEmits(['close', 'success'])

const { recordAdjustment } = useInventory()
const loading = ref(false)

const form = reactive({
  productId: props.product.id,
  quantity: 0,
  type: 'WASTAGE',
  reason: ''
})

const handleSubmit = async () => {
  if (form.quantity <= 0) {
    alert('Please enter a quantity greater than zero.')
    return
  }
  if (form.quantity > props.product.currentStock) {
    alert(`Cannot adjust more than the current system stock of ${props.product.currentStock}.`)
    return
  }

  loading.value = true
  try {
    await recordAdjustment(form.productId, form.quantity, form.type, form.reason)
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert('Error recording stock adjustment: ' + (err.message || err))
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

.product-info {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 0.5rem;
  border-left: 4px solid var(--danger);
}

.textarea {
  min-height: 80px;
  resize: none;
}
</style>
