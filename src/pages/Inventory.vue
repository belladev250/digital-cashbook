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

    <div class="grid grid-cols-4 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon info"><Package :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Products</p>
          <h3>{{ products.length }}</h3>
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
          <p class="stat-label">Stock Value (Est.)</p>
          <h3>{{ totalStockValue.toLocaleString() }} RWF</h3>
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
          <input type="text" v-model="search" placeholder="Search products, categories..." class="input search-input" />
        </div>
        <div class="filters">
          <select v-model="filterCategory" class="input filter-select">
            <option value="">All Categories</option>
            <option v-for="cat in activeCategories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
      </div>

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
          <tr v-for="p in filteredProducts" :key="p.id">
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
            <td>{{ (p.totalValue || 0).toLocaleString() }} {{ p.currency }}</td>
            <td>
              <div class="actions-cell" v-if="authStore.isManager">
                <button class="btn btn-sm btn-ghost" title="Add Stock" @click="openBatchForm(p)">
                  <PlusCircle :size="18" />
                </button>
                <button class="btn btn-sm btn-ghost" title="Edit Product" @click="editProduct(p)">
                  <Edit :size="18" />
                </button>
              </div>
              <span v-else class="text-muted text-xs italic">View Only</span>
            </td>
          </tr>
          <tr v-if="filteredProducts.length === 0">
            <td colspan="6" class="empty-state">No products found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <ProductForm 
      v-if="showProductForm" 
      :product="selectedProduct"
      @close="closeProductForm" 
      @success="fetchProducts"
    />

    <BatchForm 
      v-if="showBatchForm" 
      :product="selectedProduct"
      @close="closeBatchForm" 
      @success="fetchProducts"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { 
  Plus, 
  Search, 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Activity, 
  PlusCircle, 
  Edit 
} from 'lucide-vue-next'
import { useInventory } from '../composables/useInventory'
import { useAuthStore } from '../stores/auth'
import ProductForm from '../components/Inventory/ProductForm.vue'
import BatchForm from '../components/Inventory/BatchForm.vue'

const { products, loading, fetchProducts } = useInventory()
const authStore = useAuthStore()

const search = ref('')
const filterCategory = ref('')
const showProductForm = ref(false)
const showBatchForm = ref(false)
const selectedProduct = ref(null)

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchProducts()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchProducts()
})

const filteredProducts = computed(() => {
  return products.value.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.value.toLowerCase()) ||
                         p.category.toLowerCase().includes(search.value.toLowerCase())
    const matchesCategory = !filterCategory.value || p.category === filterCategory.value
    return matchesSearch && matchesCategory
  })
})

const activeCategories = computed(() => {
  return [...new Set(products.value.map(p => p.category))]
})

const lowStockCount = computed(() => {
  return products.value.filter(p => p.currentStock <= (p.lowStockLevel || 0)).length
})

const totalStockValue = computed(() => {
  // Simplification: only summing RWF products for this stat, or would need conversion
  return products.value.reduce((sum, p) => sum + (p.currency === 'RWF' ? (p.totalValue || 0) : 0), 0)
})

const getStockStatus = (p) => {
  if (!p.currentStock || p.currentStock === 0) return 'stock-out'
  if (p.currentStock <= p.lowStockLevel) return 'stock-low'
  return 'stock-ok'
}

const calculateProfit = (p) => {
  if (!p.currentStock) return 0
  const avgBuy = p.totalCost / p.currentStock || 0
  const avgSell = p.totalValue / p.currentStock || 0
  return Math.round(avgSell - avgBuy)
}

const calculateMarkup = (p) => {
  if (!p.currentStock) return 0
  const avgBuy = p.totalCost / p.currentStock || 0
  const avgSell = p.totalValue / p.currentStock || 0
  if (avgBuy === 0) return 0
  return Math.round(((avgSell - avgBuy) / avgBuy) * 100)
}

const openBatchForm = (product) => {
  selectedProduct.value = product
  showBatchForm.value = true
}

const editProduct = (product) => {
  selectedProduct.value = product
  showProductForm.value = true
}

const closeProductForm = () => {
  showProductForm.value = false
  selectedProduct.value = null
}

const closeBatchForm = () => {
  showBatchForm.value = false
  selectedProduct.value = null
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.stats-grid { margin-bottom: 2rem; }

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; }
.stat-icon.warning { background: #fef3c7; color: #b45309; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }

.table-actions { display: flex; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; }
.search-box { position: relative; flex: 1; max-width: 400px; }
.search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.search-input { padding-left: 2.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); border-bottom: 2px solid var(--border); }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.product-cell { display: flex; flex-direction: column; }
.product-name { font-weight: 600; color: var(--text-main); }
.product-sub { font-size: 0.75rem; color: var(--text-muted); }

.category-badge { font-size: 0.75rem; background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 0.375rem; }

.stock-level { display: flex; align-items: center; gap: 0.5rem; font-weight: 700; }
.stock-ok { color: #15803d; }
.stock-low { color: #b45309; }
.stock-out { color: #b91c1c; }

.badge-success { background: #dcfce7; color: #15803d; }
.badge-neutral { background: #f1f5f9; color: #64748b; }

.actions-cell { display: flex; gap: 0.5rem; }
.btn-ghost { color: var(--text-muted); }
.btn-ghost:hover { color: var(--primary); background: #f1f5f9; }

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }
</style>
