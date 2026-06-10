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

        <div class="form-group span-2">
          <label>Stock Source / Payment Type</label>
          <select v-model="form.stockSource" required class="input">
            <option value="PAID_NOW">Paid Now (Real Money Expense)</option>
            <option value="CREDIT">Credit / Pay Later (Supplier Debt)</option>
            <option value="OPENING_STOCK">Opening Stock</option>
            <option value="OWNER_SUPPLIED">Owner Supplied (Contribution)</option>
            <option value="INTERNAL_TRANSFER">Internal Transfer</option>
            <option value="BONUS">Free Stock / Bonus</option>
          </select>
        </div>

        <!-- Conditional Fields based on Stock Source -->
        <div class="form-group span-2" v-if="form.stockSource === 'PAID_NOW'">
          <label>Payment Method</label>
          <select v-model="form.paymentMethod" required class="input">
            <option value="Cash">Cash</option>
            <option value="Bank">Bank Transfer</option>
            <option value="Mobile Money">Mobile Money</option>
          </select>
        </div>

        <div class="form-group" v-if="form.stockSource === 'CREDIT'">
          <label>Supplier Name</label>
          <input type="text" v-model="form.supplier" required class="input" placeholder="Enter supplier name" />
        </div>

        <div class="form-group" v-if="form.stockSource === 'CREDIT'">
          <label>Payment Due Date</label>
          <input type="date" v-model="form.dueDate" required class="input" />
        </div>

        <div class="form-group span-2" v-if="form.stockSource === 'INTERNAL_TRANSFER'">
          <label>Sending Branch Name</label>
          <input type="text" v-model="form.sendingBranch" required class="input" placeholder="e.g. Kigali Branch" />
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
  unitBuyPrice: props.product.unitBuyPrice || 0,
  unitSellPrice: props.product.unitSellPrice || 0,
  dateReceived: format(new Date(), 'yyyy-MM-dd'),
  expiryDate: '',
  supplier: props.product.supplier || 'General Supplier',
  stockSource: 'PAID_NOW',
  paymentMethod: 'Cash',
  dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
  sendingBranch: ''
})

const handleSubmit = async () => {
  loading.value = true
  try {
    const data = {
      ...form,
      productName: props.product.name,
      dateReceived: new Date(form.dateReceived),
      expiryDate: form.expiryDate ? new Date(form.expiryDate) : null
    }
    await addBatch(data)
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert('Error adding batch: ' + (err.message || err))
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
  max-width: 500px;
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
  border-left: 4px solid var(--primary);
}
</style>
