<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content card">
      <div class="modal-header">
        <h2>{{ transaction ? 'Edit Transaction' : 'New Transaction' }}</h2>
        <button class="btn-close" @click="$emit('close')">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="transaction-form">
        <!-- ... form content ... -->
        <!-- (Rest of the form remains same, just ensuring handleSubmit is updated) -->
        <div class="form-grid">
          <div class="form-group">
            <label>Date</label>
            <input type="date" v-model="form.date" class="input" required />
          </div>

          <div class="form-group">
            <label>Type</label>
            <select v-model="form.type" class="input" required>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>

          <div class="form-group">
            <label>Category</label>
            <select v-model="form.category" class="input" required>
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>

          <div class="form-group">
            <label>Currency</label>
            <select v-model="form.currency" class="input" required>
              <option value="RWF">RWF</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <div class="form-group">
            <label>Amount ({{ form.currency }})</label>
            <input type="number" v-model.number="form.amountOriginal" class="input" step="0.01" required />
          </div>

          <div class="form-group" v-if="form.currency === 'USD'">
            <label>Exchange Rate (RWF/USD)</label>
            <input type="number" v-model.number="form.exchangeRate" class="input" step="0.01" />
          </div>

          <div class="form-group full-width">
            <label>Description</label>
            <input type="text" v-model="form.description" class="input" placeholder="e.g., Office Supplies" required />
          </div>

          <div class="form-group">
            <label>Reference</label>
            <input type="text" v-model="form.reference" class="input" placeholder="Receipt #" />
          </div>

          <div class="form-group">
            <label>Guest/Source</label>
            <input type="text" v-model="form.guestSource" class="input" />
          </div>

          <div class="form-group">
            <label>Payment Method</label>
            <select v-model="form.paymentMethod" class="input">
              <option value="Cash">Cash</option>
              <option value="Momo">Momo</option>
              <option value="Bank">Bank Transfer</option>
              <option value="POS">POS Card</option>
            </select>
          </div>
        </div>

        <div class="form-footer">
          <div class="conversion-preview" v-if="form.currency === 'USD' && form.amountOriginal && form.exchangeRate">
            Preview: <strong>{{ Math.round(form.amountOriginal * form.exchangeRate).toLocaleString() }} RWF</strong>
          </div>
          <button type="button" class="btn" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? 'Saving...' : (transaction ? 'Update Transaction' : 'Save Transaction') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useTransactions } from '../../composables/useTransactions'

const props = defineProps(['categories', 'transaction'])
const emit = defineEmits(['close', 'success'])

const { addTransaction, updateTransaction } = useTransactions()
const loading = ref(false)

const form = reactive({
  date: new Date().toISOString().split('T')[0],
  type: 'expense',
  category: '',
  description: '',
  reference: '',
  guestSource: '',
  currency: 'RWF',
  amountOriginal: 0,
  exchangeRate: 1450,
  paymentMethod: 'Cash'
})

onMounted(() => {
  if (props.transaction) {
    const t = props.transaction
    form.date = t.date instanceof Date ? t.date.toISOString().split('T')[0] : t.date
    form.type = t.type
    form.category = t.category
    form.description = t.description
    form.reference = t.reference || ''
    form.guestSource = t.guestSource || ''
    form.currency = t.currency
    form.amountOriginal = t.amountOriginal
    form.exchangeRate = t.exchangeRate || 1450
    form.paymentMethod = t.paymentMethod || 'Cash'
  }
})

const handleSubmit = async () => {
  loading.value = true
  try {
    const data = {
      ...form,
      date: new Date(form.date),
      amountOriginal: Number(form.amountOriginal),
      exchangeRate: form.currency === 'RWF' ? 1 : Number(form.exchangeRate)
    }
    
    if (props.transaction) {
      await updateTransaction(props.transaction.id, data)
    } else {
      await addTransaction(data)
    }
    
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert('Error saving transaction')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.btn-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--text-muted);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-group label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.full-width {
  grid-column: span 2;
}

.form-footer {
  margin-top: 2rem;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  align-items: center;
}

.conversion-preview {
  margin-right: auto;
  font-size: 0.875rem;
  color: var(--primary);
}
</style>
