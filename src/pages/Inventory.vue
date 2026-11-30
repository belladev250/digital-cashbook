<template>
  <div class="inventory-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Inventory Management</h1>
        <p class="text-muted">Manage products, stock batches, and monitor stock levels.</p>
      </div>
      <div class="header-actions" v-if="authStore.isManager">
        <button class="btn btn-primary" @click="showProductForm = true">
          <Plus :size="18" />
          Add Product
        </button>
      </div>
    </header>

    <div class="tabs-container">
      <div class="currency-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'RWF' }" 
          @click="currencyTab = 'RWF'"
        >RWF Inventory</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'USD' }" 
          @click="currencyTab = 'USD'"
        >USD Inventory</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'History' }" 
          @click="currencyTab = 'History'"
        >Intake History</button>
      </div>
    </div>

    <!-- Upgrade to 8 premium valuation cards -->
    <div class="grid grid-cols-4 stats-grid mb-6" v-if="currencyTab !== 'History'">
      <div class="card stat-card">
        <div class="stat-icon info"><Package :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Products</p>
          <h3>{{ activeProducts.length }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon warning"><AlertTriangle :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Low Stock Items</p>
          <h3>{{ lowStockCount }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Current Stock Value</p>
          <h3>{{ activeValuations.currentStockValue.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><DollarSign :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Historical Purchased</p>
          <h3>{{ activeValuations.historicalPurchaseValue.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>

      <!-- Row 2 -->
      <div class="card stat-card">
        <div class="stat-icon info"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Expected Sales</p>
          <h3>{{ activeValuations.expectedSalesValue.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><TrendingUp :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Expected Profit</p>
          <h3>{{ activeValuations.expectedProfit.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon danger"><TrendingDown :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Sold Stock Cost (COGS)</p>
          <h3>{{ activeValuations.soldStockCost.toLocaleString() }} {{ currencyTab }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon primary"><Activity :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Active Categories</p>
          <h3>{{ activeCategories.length }}</h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-actions">
        <div class="search-box">
          <Search :size="18" class="search-icon" />
          <input type="text" v-model="search" :placeholder="currencyTab === 'History' ? 'Search stock intakes...' : 'Search products...'" class="input search-input" />
        </div>
        <div class="filters" v-if="currencyTab !== 'History'">
          <select v-model="filterCategory" class="input filter-select">
            <option value="">All Categories</option>
            <option v-for="cat in activeCategories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
        <div class="filters" v-else>
          <div class="date-filters">
            <div class="date-input-group">
              <label>From</label>
              <input type="date" v-model="filterStartDate" class="input date-input" />
            </div>
            <div class="date-input-group">
              <label>To</label>
              <input type="date" v-model="filterEndDate" class="input date-input" />
            </div>
            <button @click="clearDateFilters" class="btn btn-sm btn-ghost clear-btn" v-if="filterStartDate || filterEndDate">
              Clear
            </button>
          </div>
        </div>
      </div>

      <!-- History Summary -->
      <div class="history-summary mb-4" v-if="currencyTab === 'History' && filteredBatches.length > 0">
        <div class="summary-box">
          <span class="summary-label">Total Intakes Found</span>
          <h3 class="summary-value">{{ filteredBatches.length }}</h3>
        </div>
        <div class="summary-box">
          <span class="summary-label">Total Items Received</span>
          <h3 class="summary-value">{{ filteredBatchesItems.toLocaleString() }}</h3>
        </div>
        <div class="summary-box text-right">
          <span class="summary-label">Total Filtered Intake Value</span>
          <h3 class="summary-value primary">{{ filteredBatchesTotalCost.toLocaleString() }} RWF</h3>
        </div>
      </div>

      <div class="table-container" v-if="currencyTab !== 'History'">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Status</th>
              <th>Buy Price</th>
              <th>Sell Price</th>
              <th>Profit/Unit</th>
              <th>Stock Value</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in paginatedProducts" :key="p.id">
              <td>
                <div class="product-cell">
                  <span class="product-name">{{ p.name }}</span>
                  <span class="product-sub">{{ p.supplier || 'No supplier' }}</span>
                </div>
              </td>
              <td><span class="category-badge">{{ p.category }}</span></td>
              <td>
                <div :class="['stock-level', getStockStatus(p)]">
                  <span class="stock-qty">{{ p.currentStock || 0 }}</span>
                  <span class="stock-alert" v-if="p.currentStock <= p.lowStockLevel">
                    <AlertTriangle :size="14" />
                  </span>
                </div>
              </td>
              <td>
                <span :class="['badge', p.status === 'Active' ? 'badge-success' : 'badge-neutral']">
                  {{ p.status }}
                </span>
              </td>
              <td>{{ (p.unitBuyPrice || 0).toLocaleString() }}</td>
              <td>{{ (p.unitSellPrice || 0).toLocaleString() }}</td>
              <td class="text-success font-bold">
                {{ (p.unitSellPrice - p.unitBuyPrice || 0).toLocaleString() }}
              </td>
              <td>{{ (getProductValuation(p).currentStockValue || 0).toLocaleString() }} {{ p.currency }}</td>
              <td>
                <div class="actions-cell" v-if="authStore.isManager">
                  <button class="btn btn-sm btn-ghost text-success" title="Add Stock" @click="openBatchForm(p)">
                    <PlusCircle :size="18" />
                  </button>
                  <button class="btn btn-sm btn-ghost text-danger" title="Adjust Stock (Wastage / Expiry / Transfer)" @click="openMovementForm(p)">
                    <MinusCircle :size="18" />
                  </button>
                  <button class="btn btn-sm btn-ghost text-primary" title="Edit Product" @click="editProduct(p)">
                    <Edit :size="18" />
                  </button>
                  <button class="btn btn-sm btn-ghost text-danger" title="Delete Product" @click="openDeleteDialog(p)">
                    <Trash2 :size="18" />
                  </button>
                </div>
                <span v-else class="text-muted text-xs italic">View Only</span>
              </td>
            </tr>
            <tr v-if="paginatedProducts.length === 0">
              <td colspan="9" class="empty-state">No products found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Stock Intake History Table -->
      <div class="table-container" v-else>
        <table class="data-table">
          <thead>
            <tr>
              <th>Date Received</th>
              <th>Product Name</th>
              <th>Stock Source</th>
              <th>Batch No.</th>
              <th>Qty Received</th>
              <th>Remaining</th>
              <th>Buy Price</th>
              <th>Total Cost</th>
              <th>Expiry Date</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in paginatedBatches" :key="b.id">
              <td class="font-semibold text-muted">{{ formatDate(b.dateReceived) }}</td>
              <td>
                <div class="product-cell">
                  <span class="product-name">{{ b.productName || products.find(p => p.id === b.productId)?.name || 'Unknown Product' }}</span>
                  <span class="product-sub">{{ b.supplier || 'No supplier' }}</span>
                </div>
              </td>
              <td>
                <span :class="['badge', getSourceBadgeClass(b.stockSource)]">
                  {{ b.stockSource ? b.stockSource.replace('_', ' ') : 'OPENING STOCK' }}
                </span>
              </td>
              <td>
                <span class="category-badge">{{ b.batchNumber || 'N/A' }}</span>
              </td>
              <td class="font-bold text-primary">{{ b.quantityReceived }}</td>
              <td>{{ b.remainingQuantity }}</td>
              <td>{{ (b.unitBuyPrice || 0).toLocaleString() }}</td>
              <td class="font-bold text-danger">
                {{ ((b.quantityReceived || 0) * (b.unitBuyPrice || 0)).toLocaleString() }}
              </td>
              <td>
                <span :class="['expiry-badge', isExpired(b.expiryDate) ? 'text-danger font-semibold' : 'text-muted']">
                  {{ b.expiryDate ? formatDate(b.expiryDate) : 'None' }}
                </span>
              </td>
            </tr>
            <tr v-if="paginatedBatches.length === 0">
              <td colspan="9" class="empty-state">No stock intakes found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <PaginationControls 
        v-if="currencyTab !== 'History'"
        v-model:currentPage="currentPage"
        :totalItems="filteredProducts.length"
        :itemsPerPage="itemsPerPage"
      />
      <PaginationControls 
        v-else
        v-model:currentPage="currentHistoryPage"
        :totalItems="filteredBatches.length"
        :itemsPerPage="itemsPerPage"
      />
    </div>

    <ProductForm 
      v-if="showProductForm" 
      :product="selectedProduct"
      @close="closeProductForm" 
      @success="handleProductSaved"
    />

    <BatchForm 
      v-if="showBatchForm" 
      :product="selectedProduct"
      @close="closeBatchForm" 
      @success="fetchProducts"
    />

    <MovementForm
      v-if="showMovementForm"
      :product="selectedProduct"
      @close="closeMovementForm"
      @success="fetchProducts"
    />

    <DeleteProductDialog
      v-if="productToDelete"
      :product="productToDelete"
      @close="productToDelete = null"
      @success="handleProductDeleted"
    />

    <div v-if="toastMessage" class="toast-success" role="status">{{ toastMessage }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { 
  Plus, 
  Search, 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Activity, 
  PlusCircle, 
  MinusCircle,
  TrendingUp,
  TrendingDown,
  Edit,
  Trash2
} from 'lucide-vue-next'
import { useInventory } from '../composables/useInventory'
import { useAuthStore } from '../stores/auth'
import ProductForm from '../components/Inventory/ProductForm.vue'
import BatchForm from '../components/Inventory/BatchForm.vue'
import MovementForm from '../components/Inventory/MovementForm.vue'
import DeleteProductDialog from '../components/Inventory/DeleteProductDialog.vue'
import PaginationControls from '../components/PaginationControls.vue'
import { format } from 'date-fns'

const { 
  products, 
  activeProducts,
  loading, 
  batchesHistory, 
  loadingBatches, 
  fetchProducts, 
  fetchAllBatches,
  valuations,
  getProductValuation 
} = useInventory()

const authStore = useAuthStore()

const search = ref('')
const filterCategory = ref('')
const filterStartDate = ref('')
const filterEndDate = ref('')
const showProductForm = ref(false)
const showBatchForm = ref(false)
const showMovementForm = ref(false)
const selectedProduct = ref(null)
const currencyTab = ref('RWF')
const productToDelete = ref(null)
const toastMessage = ref('')
let toastTimer = null

// Pagination
const currentPage = ref(1)
const currentHistoryPage = ref(1)
const itemsPerPage = ref(15)

let unsubscribe = null
let unsubscribeBatches = null

onMounted(() => {
  unsubscribe = fetchProducts()
  unsubscribeBatches = fetchAllBatches()
})

onBeforeUnmount(() => {
  if (unsubscribe) unsubscribe()
  if (unsubscribeBatches) unsubscribeBatches()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  if (unsubscribeBatches) unsubscribeBatches()
  unsubscribe = fetchProducts()
  unsubscribeBatches = fetchAllBatches()
})

// Firestore Timestamp / Date / missing -> milliseconds (missing = oldest)
const createdMillis = (p) => {
  const c = p.createdAt
  if (!c) return 0
  if (typeof c.toMillis === 'function') return c.toMillis()
  if (c instanceof Date) return c.getTime()
  if (typeof c.seconds === 'number') return c.seconds * 1000
  return 0
}

const filteredProducts = computed(() => {
  return activeProducts.value
    .filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search.value.toLowerCase()) ||
                           p.category.toLowerCase().includes(search.value.toLowerCase())
      const matchesCategory = !filterCategory.value || p.category === filterCategory.value
      const matchesCurrency = p.currency === currencyTab.value
      return matchesSearch && matchesCategory && matchesCurrency
    })
    // Newest products first; products without a date keep alphabetical order at the end
    .sort((a, b) => (createdMillis(b) - createdMillis(a)) || a.name.localeCompare(b.name))
})

const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredProducts.value.slice(start, end)
})

const filteredBatches = computed(() => {
  return batchesHistory.value.filter(b => {
    const pName = b.productName || products.value.find(p => p.id === b.productId)?.name || 'Unknown Product'
    const matchesSearch = pName.toLowerCase().includes(search.value.toLowerCase()) ||
                          (b.batchNumber || '').toLowerCase().includes(search.value.toLowerCase())
    
    // Date filter
    let matchesDate = true
    if (b.dateReceived) {
      const batchDate = new Date(b.dateReceived)
      batchDate.setHours(0, 0, 0, 0)

      if (filterStartDate.value) {
        const start = new Date(filterStartDate.value)
        start.setHours(0, 0, 0, 0)
        if (batchDate < start) matchesDate = false
      }
      if (filterEndDate.value) {
        const end = new Date(filterEndDate.value)
        end.setHours(0, 0, 0, 0)
        if (batchDate > end) matchesDate = false
      }
    } else if (filterStartDate.value || filterEndDate.value) {
      matchesDate = false
    }

    return matchesSearch && matchesDate
  })
})

const paginatedBatches = computed(() => {
  const start = (currentHistoryPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredBatches.value.slice(start, end)
})

const filteredBatchesTotalCost = computed(() => {
  return filteredBatches.value.reduce((sum, b) => sum + ((b.quantityReceived || 0) * (b.unitBuyPrice || 0)), 0)
})

const filteredBatchesItems = computed(() => {
  return filteredBatches.value.reduce((sum, b) => sum + (b.quantityReceived || 0), 0)
})

const getSourceBadgeClass = (source) => {
  if (source === 'CREDIT') return 'badge-warning'
  if (source === 'INTERNAL_TRANSFER' || source === 'OWNER_SUPPLIED') return 'badge-info'
  if (source === 'BONUS') return 'badge-success'
  if (source === 'OPENING_STOCK' || !source) return 'badge-neutral'
  return 'badge-neutral'
}

const clearDateFilters = () => {
  filterStartDate.value = ''
  filterEndDate.value = ''
}

watch([search, filterCategory, currencyTab, filterStartDate, filterEndDate], () => {
  currentPage.value = 1
  currentHistoryPage.value = 1
})

const activeCategories = computed(() => {
  return [...new Set(activeProducts.value.map(p => p.category))]
})

// Updated to use product.currentStock (remaining system stock) instead of historic data
const lowStockCount = computed(() => {
  return activeProducts.value.filter(p => p.currentStock <= (p.lowStockLevel || 0)).length
})

// Active property-wide reactive valuation figures
const activeValuations = computed(() => {
  return valuations.value[currencyTab.value] || { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
})

const getStockStatus = (p) => {
  if (!p.currentStock || p.currentStock === 0) return 'stock-out'
  if (p.currentStock <= p.lowStockLevel) return 'stock-low'
  return 'stock-ok'
}

const formatDate = (date) => {
  if (!date) return ''
  try {
    return format(new Date(date), 'MMM dd, yyyy')
  } catch (e) {
    return ''
  }
}

const isExpired = (date) => {
  if (!date) return false
  return new Date(date) < new Date()
}

const openBatchForm = (product) => {
  selectedProduct.value = product
  showBatchForm.value = true
}

const openMovementForm = (product) => {
  selectedProduct.value = product
  showMovementForm.value = true
}

const editProduct = (product) => {
  selectedProduct.value = product
  showProductForm.value = true
}

const closeProductForm = () => {
  showProductForm.value = false
  selectedProduct.value = null
}

// A newly added product appears at the top, so jump back to page 1 to show it
const handleProductSaved = () => {
  if (!selectedProduct.value) {
    search.value = ''
    filterCategory.value = ''
    currentPage.value = 1
  }
}

const closeBatchForm = () => {
  showBatchForm.value = false
  selectedProduct.value = null
}

const closeMovementForm = () => {
  showMovementForm.value = false
  selectedProduct.value = null
}

const openDeleteDialog = (product) => {
  if (!authStore.isManager) return
  productToDelete.value = product
}

const handleProductDeleted = (product) => {
  clearTimeout(toastTimer)
  toastMessage.value = `"${product.name}" was deleted. You can now register it again as a new product.`
  toastTimer = setTimeout(() => { toastMessage.value = '' }, 5000)
}
</script>

<style scoped>
.toast-success {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 1100;
  max-width: 360px;
  background: #16a34a;
  color: #fff;
  padding: 0.875rem 1.125rem;
  border-radius: 0.5rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  font-size: 0.875rem;
  font-weight: 500;
}

.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; gap: 1rem; }

@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .header-actions {
    width: 100%;
  }
  .header-actions .btn {
    width: 100%;
  }
}

.stats-grid { 
  display: grid; 
  grid-template-columns: repeat(4, 1fr); 
  gap: 1rem; 
  margin-bottom: 2rem; 
}

@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.tabs-container {
  margin-bottom: 1rem;
}

.currency-tabs {
  display: flex;
  gap: 0.5rem;
  background: #f1f5f9;
  padding: 0.25rem;
  border-radius: 0.75rem;
  width: fit-content;
}

.tab-btn {
  padding: 0.5rem 1.25rem;
  border-radius: 0.625rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }

@media (max-width: 640px) {
  .stat-card { padding: 1rem; }
}

.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }

@media (max-width: 640px) {
  .stat-icon { width: 36px; height: 36px; }
}

.stat-icon.info { background: #e0f2fe; color: #0369a1; }
.stat-icon.warning { background: #fef3c7; color: #b45309; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.danger { background: #fee2e2; color: #ef4444; }

.table-actions { display: flex; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; }

@media (max-width: 768px) {
  .table-actions {
    flex-direction: column;
  }
  .search-box {
    max-width: none;
  }
  .filters .input {
    width: 100%;
  }
}

.search-box { position: relative; flex: 1; max-width: 400px; }
.search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.search-input { padding-left: 2.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); border-bottom: 2px solid var(--border); white-space: nowrap; }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.product-cell { display: flex; flex-direction: column; min-width: 150px; }
.product-name { font-weight: 600; color: var(--text-main); }
.product-sub { font-size: 0.75rem; color: var(--text-muted); }

.category-badge { font-size: 0.75rem; background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 0.375rem; white-space: nowrap; }

.stock-level { display: flex; align-items: center; gap: 0.5rem; font-weight: 700; }
.stock-ok { color: #15803d; }
.stock-low { color: #b45309; }
.stock-out { color: #b91c1c; }

.badge-success { background: #dcfce7; color: #15803d; }
.badge-neutral { background: #f1f5f9; color: #64748b; }
.badge-warning { background: #fef3c7; color: #b45309; }
.badge-info { background: #e0f2fe; color: #0369a1; }

.actions-cell { display: flex; gap: 0.5rem; }
.btn-ghost { color: var(--text-muted); }
.btn-ghost:hover { background: #f1f5f9; }
.btn-ghost.text-success:hover { color: #10b981; }
.btn-ghost.text-danger:hover { color: #ef4444; }
.btn-ghost.text-primary:hover { color: #3b82f6; }

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }

.history-summary {
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  padding: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

@media (max-width: 640px) {
  .history-summary {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  .history-summary .text-right {
    text-align: left;
  }
}

.summary-box {
  display: flex;
  flex-direction: column;
}

.summary-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  color: var(--text-muted);
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.summary-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-main);
  margin: 0;
}

.summary-value.primary {
  color: var(--primary);
}

.date-filters {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.date-input-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.date-input-group label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
}

.date-input {
  padding: 0.375rem 0.75rem;
  font-size: 0.875rem;
  height: 38px;
  min-width: 140px;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: white;
}

.clear-btn {
  height: 38px;
  padding: 0 0.75rem;
}

@media (max-width: 768px) {
  .date-filters {
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    gap: 0.75rem;
  }
  .date-input-group {
    justify-content: space-between;
  }
  .date-input {
    flex: 1;
    max-width: none;
  }
}
</style>
