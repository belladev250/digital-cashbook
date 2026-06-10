<template>
  <div class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h2>{{ product ? 'Edit Product' : 'Add New Product' }}</h2>
        <button @click="$emit('close')" class="btn-close">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="form-grid">
        <div class="form-group span-2">
          <label>Product Name</label>
          <input type="text" v-model="form.name" required class="input" placeholder="e.g. Coca Cola 300ml" />
        </div>

        <div class="form-group">
          <label>Category</label>
          <select v-model="form.category" required class="input">
            <option value="">Select Category</option>
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>

        <div class="form-group">
          <label>Opening Stock</label>
          <input type="number" v-model.number="form.openingStock" class="input" min="0" />
        </div>

        <div class="form-group">
          <label>Currency</label>
          <select v-model="form.currency" class="input">
            <option value="RWF">RWF</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>

        <div class="form-group">
          <label>Low Stock Alert Level</label>
          <input type="number" v-model.number="form.lowStockLevel" class="input" />
        </div>

        <div class="form-group">
          <label>Unit Buying Price (Cost)</label>
          <input type="number" v-model.number="form.unitBuyPrice" required class="input" step="0.01" />
        </div>

        <div class="form-group">
          <label>Unit Selling Price</label>
          <input type="number" v-model.number="form.unitSellPrice" required class="input" step="0.01" />
        </div>

        <div class="form-group">
          <label>Supplier (Optional)</label>
          <input type="text" v-model="form.supplier" class="input" />
        </div>

        <div class="form-group span-2">
          <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
            {{ loading ? 'Saving...' : 'Save Product' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useInventory } from '../../composables/useInventory'

const props = defineProps({
  product: Object
})
const emit = defineEmits(['close', 'success'])

const { addProduct, updateProduct } = useInventory()
const loading = ref(false)

const categories = ['Drinks', 'Food', 'Toiletries', 'Stationery', 'Other']

const form = reactive({
  name: props.product?.name || '',
  category: props.product?.category || '',
  currency: props.product?.currency || 'RWF',
  lowStockLevel: props.product?.lowStockLevel || 10,
  supplier: props.product?.supplier || '',
  openingStock: props.product?.openingStock || 0,
  unitBuyPrice: props.product?.unitBuyPrice || 0,
  unitSellPrice: props.product?.unitSellPrice || 0
})

const handleSubmit = async () => {
  loading.value = true
  try {
    if (props.product) {
      await updateProduct(props.product.id, form)
    } else {
      await addProduct(form)
    }
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert('Error saving product')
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
  margin-bottom: 1.5rem;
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
</style>
