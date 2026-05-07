<template>
  <div class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Record Daily Sale</h2>
        <button @click="$emit('close')" class="btn-close">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="form-grid">
        <div class="form-group span-2">
          <label>Product</label>
          <div class="product-search-container">
            <div class="search-input-wrapper">
              <Search :size="16" class="search-icon" />
              <input 
                type="text" 
                v-model="productSearch" 
                placeholder="Search product name..." 
                class="input search-input"
              />
            </div>
            <select v-model="selectedProductId" required class="input" @change="handleProductChange">
              <option value="">Select Product ({{ filteredProducts.length }} found)</option>
              <option v-for="p in filteredProducts" :key="p.id" :value="p.id">
                {{ p.name }} (Stock: {{ p.currentStock }})
              </option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Quantity</label>
          <input type="number" v-model.number="form.quantity" required class="input" min="1" :max="selectedProduct?.currentStock" />
        </div>

        <div class="form-group">
          <label>Unit Sell Price ({{ selectedProduct?.currency || '...' }})</label>
          <input type="number" v-model.number="form.unitSellPrice" required class="input" step="0.01" />
        </div>

        <div class="form-group">
          <label>Payment Method</label>
          <select v-model="form.paymentMethod" required class="input">
            <option value="Cash">Cash</option>
            <option value="Mobile Money">Mobile Money</option>
            <option value="Card">Card</option>
            <option value="Transfer">Transfer</option>
          </select>
        </div>

        <div class="form-group">
          <label>Shift</label>
          <select v-model="form.shift" class="input">
            <option value="Day">Day</option>
            <option value="Night">Night</option>
          </select>
        </div>

        <div class="form-group span-2">
          <label>Notes (Optional)</label>
          <input type="text" v-model="form.note" class="input" placeholder="Any additional info..." />
        </div>

        <div class="sale-summary span-2" v-if="selectedProduct">
          <div class="summary-row">
            <span>Total Sale:</span>
            <span class="font-bold">{{ (form.quantity * form.unitSellPrice).toLocaleString() }} {{ selectedProduct.currency }}</span>
          </div>
          <div class="summary-row text-sm text-muted">
            <span>Est. Profit:</span>
            <span>Calculating...</span>
          </div>
        </div>

        <div class="form-group span-2">
          <div v-if="!activeCycle" class="alert alert-warning mb-4">
            No active audit cycle found. Please open a cycle in Stock Audit page.
          </div>
          <button 
            type="submit" 
            class="btn btn-primary btn-block" 
            :disabled="loading || !selectedProduct || selectedProduct.currentStock < form.quantity || !activeCycle"
          >
            {{ loading ? 'Processing...' : 'Complete Sale' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { Search } from 'lucide-vue-next'
import { useSales } from '../../composables/useSales'
import { useInventoryStore } from '../../stores/inventory'
import { useAuthStore } from '../../stores/auth'

const emit = defineEmits(['close', 'success'])

const { addSale } = useSales()
const inventoryStore = useInventoryStore()
const authStore = useAuthStore()

const products = computed(() => inventoryStore.products)
const activeCycle = computed(() => inventoryStore.activeCycle)

const loading = ref(false)
const selectedProductId = ref('')
const productSearch = ref('')

const form = reactive({
  productId: '',
  productName: '',
  quantity: 1,
  unitSellPrice: 0,
  paymentMethod: 'Cash',
  shift: 'Day',
  note: '',
  staffName: authStore.user?.email || 'Admin'
})

onMounted(() => {
  // Store handles initialization automatically via watch in inventoryStore
})

const activeProducts = computed(() => {
  return products.value.filter(p => p.status === 'Active')
})

const filteredProducts = computed(() => {
  if (!productSearch.value) return activeProducts.value
  const term = productSearch.value.toLowerCase()
  return activeProducts.value.filter(p => 
    p.name.toLowerCase().includes(term)
  )
})

const selectedProduct = computed(() => {
  return products.value.find(p => p.id === selectedProductId.value)
})

const handleProductChange = () => {
  if (selectedProduct.value) {
    form.productId = selectedProduct.value.id
    form.productName = selectedProduct.value.name
    // Fetch latest sell price from product metadata or batches? 
    // Usually metadata is a good default.
    form.unitSellPrice = selectedProduct.value.totalValue / selectedProduct.value.currentStock || 0
  }
}

const handleSubmit = async () => {
  if (selectedProduct.value.currentStock < form.quantity) {
    alert('Insufficient stock!')
    return
  }

  loading.value = true
  try {
    await addSale({
      ...form,
      currency: selectedProduct.value.currency
    })
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert(err.message || 'Error processing sale')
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
  margin-bottom: 2rem;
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

.sale-summary {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 0.5rem;
  margin-top: 0.5rem;
}

.summary-row {
  display: flex;
  justify-content: space-between;
}

.alert {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.alert-warning {
  background: #fffbeb;
  color: #92400e;
  border: 1px solid #fde68a;
}

.product-search-container {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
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
