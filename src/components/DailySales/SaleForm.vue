<template>
  <div class="modal-overlay" :class="{ 'printing-receipt': showReceipt }">
    <div class="modal-card" :class="{ 'no-print': showReceipt }">
      <div class="modal-header">
        <div class="header-main">
          <h2>Record Daily Sale</h2>
          <span class="cycle-badge" v-if="activeCycle">Cycle: {{ activeCycle.periodName }}</span>
        </div>
        <button @click="$emit('close')" class="btn-icon-close" title="Close Form">
          <X :size="24" />
        </button>
      </div>

      <div class="modal-tabs">
        <button 
          :class="['tab-btn', activeTab === 'cart' ? 'active' : '']" 
          @click="activeTab = 'cart'"
        >
          Search & Cart
        </button>
        <button 
          :class="['tab-btn', activeTab === 'bulk' ? 'active' : '']" 
          @click="activeTab = 'bulk'"
        >
          Bulk List Entry
        </button>
      </div>

      <div class="sale-container" v-if="activeTab === 'cart'">
        <!-- Item Selection Section -->
        <div class="selection-section card">
          <h3>Add Items to Sale</h3>
          <div class="form-grid mt-4">
            <div class="form-group span-2">
              <label>Product</label>
              <div class="product-search-container">
                <div class="search-input-wrapper">
                  <Search :size="16" class="search-icon" />
                  <input 
                    type="text" 
                    v-model="productSearch" 
                    placeholder="Search product..." 
                    class="input search-input"
                  />
                </div>
                <select v-model="selectedProductId" class="input" @change="handleProductChange">
                  <option value="">Select Product ({{ filteredProducts.length }} found)</option>
                  <option v-for="p in filteredProducts" :key="p.id" :value="p.id">
                    {{ p.name }} (Stock: {{ p.currentStock }})
                  </option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Quantity</label>
              <input type="number" v-model.number="tempItem.quantity" class="input" min="1" :max="selectedProduct?.currentStock" />
            </div>

            <div class="form-group">
              <label>Price</label>
              <input type="number" v-model.number="tempItem.unitSellPrice" class="input" step="0.01" />
            </div>

            <div class="form-group span-2">
              <button 
                type="button" 
                @click="addToCart" 
                class="btn btn-outline-primary btn-block"
                :disabled="!selectedProduct || tempItem.quantity < 1 || tempItem.quantity > selectedProduct.currentStock"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>

        <!-- Cart Section -->
        <div class="cart-section card">
          <h3>Sale Cart ({{ cart.length }} items)</h3>
          <div class="cart-table-wrapper mt-4">
            <table class="cart-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in cart" :key="index">
                  <td>{{ item.productName }}</td>
                  <td>{{ item.quantity }}</td>
                  <td>{{ item.unitSellPrice.toLocaleString() }}</td>
                  <td>{{ (item.quantity * item.unitSellPrice).toLocaleString() }}</td>
                  <td>
                    <button @click="removeFromCart(index)" class="btn-remove">&times;</button>
                  </td>
                </tr>
                <tr v-if="cart.length === 0">
                  <td colspan="5" class="empty-text">Cart is empty. Add items above.</td>
                </tr>
              </tbody>
              <tfoot v-if="cart.length > 0">
                <tr>
                  <td colspan="3" class="text-right font-bold">Grand Total:</td>
                  <td colspan="2" class="font-bold">{{ cartTotal.toLocaleString() }} RWF</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="transaction-details card mt-4">
            <div class="form-grid">
              <div class="form-group span-2">
                <label>Customer Name (Optional)</label>
                <input type="text" v-model="transaction.customerName" class="input" placeholder="e.g. John Doe" />
              </div>
              <div class="form-group">
                <label>Payment Method</label>
                <select v-model="transaction.paymentMethod" class="input">
                  <option value="Cash">Cash</option>
                  <option value="Mobile Money">Mobile Money</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Credit">Credit (Unpaid)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Paid Amount</label>
                <input type="number" v-model.number="transaction.paidAmount" class="input" :placeholder="cartTotal" />
              </div>
              <div class="form-group">
                <label>Shift</label>
                <select v-model="transaction.shift" class="input">
                  <option value="Day">Day</option>
                  <option value="Night">Night</option>
                </select>
              </div>
            </div>

            <div v-if="!activeCycle" class="alert alert-warning mt-4">
              No active audit cycle found. Please open one first.
            </div>

            <button 
              @click="handleSubmit" 
              class="btn btn-primary btn-block mt-4" 
              :disabled="loading || cart.length === 0 || !activeCycle"
            >
              {{ loading ? 'Processing...' : 'Complete Sale (' + cartTotal.toLocaleString() + ' RWF)' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Receipt Preview Overlay -->
      <ReceiptView 
        v-if="showReceipt" 
        :receipt="generatedReceipt" 
        @close="handleCloseReceipt" 
      />

      <!-- Bulk Entry Mode -->
      <div class="bulk-container" v-if="activeTab === 'bulk'">
        <div class="bulk-header card mb-4">
          <div class="search-box">
            <Search :size="18" class="search-icon" />
            <input type="text" v-model="productSearch" placeholder="Filter list..." class="input search-input" />
          </div>
          <div class="bulk-stats">
            <span class="text-sm">Total Items Selected: <strong>{{ bulkSelectedCount }}</strong></span>
            <span class="text-sm ml-4">Subtotal: <strong>{{ bulkTotal.toLocaleString() }} RWF</strong></span>
          </div>
        </div>

        <div class="bulk-list-wrapper card">
          <table class="bulk-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th width="100">Stock</th>
                <th width="150">Quantity Sold</th>
                <th width="150">Unit Price</th>
                <th width="120">Total</th>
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
                <td><span :class="p.currentStock < 10 ? 'text-danger font-bold' : ''">{{ p.currentStock }}</span></td>
                <td>
                  <input 
                    type="number" 
                    v-model.number="bulkEntries[p.id]" 
                    class="input input-sm" 
                    min="0" 
                    :max="p.currentStock"
                    placeholder="0"
                  />
                </td>
                <td>
                  <input 
                    type="number" 
                    v-model.number="bulkPrices[p.id]" 
                    class="input input-sm" 
                    step="0.01"
                  />
                </td>
                <td class="font-bold">
                  {{ ((bulkEntries[p.id] || 0) * (bulkPrices[p.id] || p.unitSellPrice || 0)).toLocaleString() }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="transaction-details card mt-4">
          <div class="form-grid">
            <div class="form-group">
              <label>Payment Method</label>
              <select v-model="transaction.paymentMethod" class="input">
                <option value="Cash">Cash</option>
                <option value="Mobile Money">Mobile Money</option>
                <option value="Card">Card</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
            <div class="form-group">
              <label>Shift</label>
              <select v-model="transaction.shift" class="input">
                <option value="Day">Day</option>
                <option value="Night">Night</option>
              </select>
            </div>
          </div>
          <button 
            @click="handleSubmit" 
            class="btn btn-primary btn-block mt-4" 
            :disabled="loading || (activeTab === 'bulk' && bulkSelectedCount === 0) || !activeCycle"
          >
            {{ loading ? 'Processing...' : 'Complete Bulk Sale (' + bulkTotal.toLocaleString() + ' RWF)' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { Search, Printer, MessageCircle, X } from 'lucide-vue-next'
import { useSales } from '../../composables/useSales'
import { useInventory } from '../../composables/useInventory'
import { useInventoryStore } from '../../stores/inventory'
import { useAuthStore } from '../../stores/auth'
import ReceiptView from './ReceiptView.vue'

const emit = defineEmits(['close', 'success'])

const { bulkAddSales } = useSales()
const inventoryStore = useInventoryStore()
const { fetchBatches } = useInventory()
const authStore = useAuthStore()

const products = computed(() => inventoryStore.activeProducts)
const activeCycle = computed(() => inventoryStore.activeCycle)

const loading = ref(false)
const selectedProductId = ref('')
const productSearch = ref('')
const activeTab = ref('cart')
const showReceipt = ref(false)
const generatedReceipt = ref(null)

const cart = ref([])
const bulkEntries = reactive({})
const bulkPrices = reactive({})

const transaction = reactive({
  paymentMethod: 'Cash',
  shift: 'Day',
  customerName: '',
  paidAmount: null,
  note: '',
  staffName: authStore.user?.email || 'Admin'
})

const tempItem = reactive({
  productId: '',
  productName: '',
  quantity: 1,
  unitSellPrice: 0
})

// Initialize bulk prices when products load
watch(products, (newProducts) => {
  newProducts.forEach(p => {
    if (!bulkPrices[p.id]) {
      bulkPrices[p.id] = p.unitSellPrice || 0
    }
  })
}, { immediate: true })

const bulkSelectedCount = computed(() => {
  return Object.values(bulkEntries).filter(v => v > 0).length
})

const bulkTotal = computed(() => {
  return products.value.reduce((sum, p) => {
    const qty = bulkEntries[p.id] || 0
    const price = bulkPrices[p.id] || p.unitSellPrice || 0
    return sum + (qty * price)
  }, 0)
})

const cartTotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + (item.quantity * item.unitSellPrice), 0)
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

const handleProductChange = async () => {
  if (selectedProduct.value) {
    tempItem.productId = selectedProduct.value.id
    tempItem.productName = selectedProduct.value.name
    
    // Batch Logic: Use the price from the oldest active batch
    try {
      const batches = await fetchBatches(selectedProduct.value.id)
      if (batches && batches.length > 0) {
        const oldestBatch = batches[0]
        tempItem.unitSellPrice = oldestBatch.unitSellPrice || selectedProduct.value.unitSellPrice || 0
      } else {
        tempItem.unitSellPrice = selectedProduct.value.unitSellPrice || 0
      }
    } catch (err) {
      console.error('Error fetching batch price:', err)
      tempItem.unitSellPrice = selectedProduct.value.unitSellPrice || 0
    }
  }
}

const addToCart = () => {
  if (!selectedProduct.value) return
  
  cart.value.push({
    ...tempItem,
    currency: selectedProduct.value.currency
  })

  // Reset temp item
  selectedProductId.value = ''
  tempItem.productId = ''
  tempItem.productName = ''
  tempItem.quantity = 1
  tempItem.unitSellPrice = 0
  productSearch.value = ''
}

const removeFromCart = (index) => {
  cart.value.splice(index, 1)
}

const handleSubmit = async () => {
  const salesData = []
  
  if (activeTab.value === 'cart') {
    if (cart.value.length === 0) return
    cart.value.forEach(item => {
      salesData.push({
        ...item,
        ...transaction
      })
    })
  } else {
    // Bulk mode
    products.value.forEach(p => {
      const qty = bulkEntries[p.id]
      if (qty > 0) {
        salesData.push({
          productId: p.id,
          productName: p.name,
          quantity: qty,
          unitSellPrice: bulkPrices[p.id] || p.unitSellPrice || 0,
          currency: p.currency,
          ...transaction
        })
      }
    })
  }

  if (salesData.length === 0) return

  loading.value = true
  try {
    const result = await bulkAddSales(salesData)
    
    // Set receipt for preview
    generatedReceipt.value = {
      ...transaction,
      receiptNumber: result.receiptNumber,
      totalAmount: result.totalAmount,
      items: result.items,
      paidAmount: transaction.paidAmount || result.totalAmount,
      balance: result.totalAmount - (transaction.paidAmount || result.totalAmount),
      date: new Date()
    }
    // Form closes immediately after success as requested
    emit('success')
    emit('close')
  } catch (err) {
    console.error(err)
    alert(err.message || 'Error processing sales')
  } finally {
    loading.value = false
  }
}

const handleCloseReceipt = () => {
  showReceipt.value = false
  emit('close')
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start; /* Start at top for scrolling */
  justify-content: center;
  z-index: 1000;
  overflow-y: auto;
  padding: 2rem 1rem;
}

.btn-icon-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: #f1f5f9;
  border: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #64748b;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 101;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.btn-icon-close:hover {
  background: #fee2e2;
  color: #ef4444;
  transform: rotate(90deg) scale(1.1);
}

@media print {
  .modal-overlay, .modal-card, .btn-icon-close {
    display: none !important;
  }
}

.modal-tabs {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  border-bottom: 1px solid var(--border);
}

.tab-btn {
  padding: 0.75rem 1.5rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-weight: 600;
  color: var(--text-muted);
}

.tab-btn.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}

.modal-card {
  background: white;
  width: 100%;
  max-width: 1000px;
  border-radius: 1rem;
  padding: 2.5rem;
  /* Remove fixed max-height to let overlay scroll */
  height: auto;
  min-height: min-content;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  margin-top: auto;
  margin-bottom: auto;
}

.bulk-list-wrapper {
  flex: 1;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: #fcfcfc;
  min-height: 300px;
}

.bulk-table {
  width: 100%;
  border-collapse: collapse;
}

.bulk-table th {
  position: sticky;
  top: 0;
  background: white;
  z-index: 10;
  text-align: left;
  padding: 0.75rem;
  border-bottom: 2px solid var(--border);
  font-size: 0.7rem;
  text-transform: uppercase;
}

.bulk-table td {
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.p-info { display: flex; flex-direction: column; }
.p-name { font-weight: 600; font-size: 0.875rem; }
.p-cat { font-size: 0.7rem; color: var(--text-muted); }

.input-sm { padding: 0.4rem 0.5rem; font-size: 0.8rem; }

.bulk-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
}

.sale-container, .bulk-container {
  display: grid;
  gap: 2rem;
}

.sale-container {
  grid-template-columns: 350px 1fr;
}

/* Adjust for small laptops */
@media (max-width: 1024px) {
  .sale-container {
    grid-template-columns: 1fr;
  }
  .modal-card {
    padding: 1.5rem;
  }
}

.cart-table {
  width: 100%;
  border-collapse: collapse;
}

.cart-table th {
  text-align: left;
  padding: 0.75rem;
  border-bottom: 2px solid var(--border);
  font-size: 0.75rem;
  text-transform: uppercase;
}

.cart-table td {
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
}

.btn-remove {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0 0.5rem;
}

.cart-section {
  display: flex;
  flex-direction: column;
}

.cart-table-wrapper {
  flex: 1;
  min-height: 200px;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: #fcfcfc;
}

.text-right { text-align: right; }
.font-bold { font-weight: 700; }

.btn-block {
  width: 100%;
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

.modal-overlay.printing-receipt {
  /* HIDE BACKDROP ON PRINT */
}

@media print {
  .modal-overlay.printing-receipt {
    background: transparent !important;
    backdrop-filter: none !important;
  }
  .modal-card.no-print {
    display: none !important;
  }
}
</style>
