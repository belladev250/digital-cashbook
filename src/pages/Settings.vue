<template>
  <div class="settings-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Settings</h1>
        <p class="text-muted">Configure global application parameters.</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" @click="saveSettings" :disabled="saving">
          {{ saving ? 'Saving...' : 'Save All Changes' }}
        </button>
      </div>
    </header>

    <div class="settings-grid">
      <!-- Currency & Rates -->
      <div class="card">
        <div class="card-header">
          <Globe :size="20" class="text-primary" />
          <h3>Currency & Exchange Rates</h3>
        </div>
        <p class="text-muted mb-4">Set the global rate used for USD to RWF conversions across the system.</p>
        
        <div class="form-group">
          <label>Current USD Rate (1 USD = ? RWF)</label>
          <div class="rate-input-group">
            <input type="number" v-model.number="settings.fxRate" class="input" />
            <span class="currency-tag">RWF</span>
          </div>
          <p class="hint">This rate is used in the Cashbook and Reports for currency normalization.</p>
        </div>
      </div>

      <!-- Categories -->
      <div class="card">
        <div class="card-header">
          <Tag :size="20" class="text-primary" />
          <h3>System Categories</h3>
        </div>
        <p class="text-muted mb-4">Categories used to classify transactions. (Separate by commas)</p>
        
        <div class="form-group">
          <textarea 
            v-model="categoriesText" 
            class="input textarea" 
            placeholder="Accommodation, Food, etc..."
          ></textarea>
        </div>
        
        <div class="category-preview mt-4">
          <span v-for="cat in previewCategories" :key="cat" class="badge-cat">
            {{ cat.trim() }}
          </span>
        </div>
        <!-- Inventory Settings -->
      <div class="card">
        <div class="card-header">
          <Package :size="20" class="text-primary" />
          <h3>Inventory Method</h3>
        </div>
        <p class="text-muted mb-4">Choose how the system calculates product costs and reduces stock.</p>
        
        <div class="form-group">
          <label>Stock Valuation Method</label>
          <select v-model="settings.inventoryMethod" class="input">
            <option value="FIFO">FIFO (First In, First Out)</option>
            <option value="LIFO">LIFO (Last In, First Out)</option>
          </select>
          <p class="hint">FIFO is recommended for perishable goods or to match historical costs.</p>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { Globe, Tag, Package } from 'lucide-vue-next'
import { db } from '../firebase/config'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const saving = ref(false)
const categoriesText = ref('')

const settings = reactive({
  fxRate: 1450,
  categories: [],
  inventoryMethod: 'FIFO'
})

const previewCategories = computed(() => {
  return categoriesText.value.split(',').filter(c => c.trim().length > 0)
})

const loadSettings = async () => {
  if (!authStore.currentPropertyId) return
  
  try {
    const docSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    if (docSnap.exists()) {
      const data = docSnap.data()
      settings.fxRate = data.fxRate || 1450
      settings.categories = data.categories || []
      settings.inventoryMethod = data.inventoryMethod || 'FIFO'
      categoriesText.value = settings.categories.join(', ')
    } else {
      // Defaults if no settings exist yet
      settings.fxRate = 1450
      settings.categories = []
      settings.inventoryMethod = 'FIFO'
      categoriesText.value = ''
    }
  } catch (err) {
    console.error("Error loading settings:", err)
  }
}

onMounted(() => {
  loadSettings()
})

watch(() => authStore.currentPropertyId, () => {
  loadSettings()
})

const saveSettings = async () => {
  if (!authStore.currentPropertyId) return
  
  saving.value = true
  try {
    const updatedCategories = previewCategories.value.map(c => c.trim())
    await setDoc(doc(db, 'cb_settings', authStore.currentPropertyId), {
      fxRate: settings.fxRate,
      categories: updatedCategories,
      inventoryMethod: settings.inventoryMethod,
      updatedAt: new Date()
    })
    alert('Settings saved for ' + authStore.currentProperty?.name)
  } catch (err) {
    console.error(err)
    alert('Error saving settings')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.settings-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 1.5rem; }

.card-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
.card-header h3 { margin-bottom: 0; }

.rate-input-group { display: flex; align-items: center; gap: 0.5rem; }
.currency-tag { background: #f1f5f9; padding: 0.5rem 0.75rem; border-radius: 0.5rem; font-weight: 600; font-size: 0.875rem; color: var(--text-muted); border: 1px solid var(--border); }

.textarea { min-height: 120px; resize: none; line-height: 1.6; }
.category-preview { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.badge-cat { background: #eff6ff; color: #1d4ed8; padding: 0.375rem 0.75rem; border-radius: 0.5rem; font-size: 0.75rem; font-weight: 600; border: 1px solid #dbeafe; }

.hint { font-size: 0.75rem; color: var(--text-muted); margin-top: 0.5rem; }
</style>
