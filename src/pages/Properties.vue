<template>
  <div class="properties-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Property Management</h1>
        <p class="text-muted">Add and manage hotel properties under your account.</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        <Plus :size="18" />
        Add New Property
      </button>
    </header>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon info"><Hotel :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Properties</p>
          <h3>{{ properties.length }}</h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <table class="data-table">
        <thead>
          <tr>
            <th>Property Name</th>
            <th>Location</th>
            <th>Code</th>
            <th>Created At</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in properties" :key="p.id">
            <td class="font-bold">{{ p.name }}</td>
            <td>{{ p.location || 'Not set' }}</td>
            <td><code>{{ p.id }}</code></td>
            <td>{{ formatDate(p.createdAt) }}</td>
            <td class="text-right">
              <button class="btn btn-sm btn-ghost" @click="editProperty(p)">
                <Edit :size="18" />
              </button>
            </td>
          </tr>
          <tr v-if="properties.length === 0">
            <td colspan="5" class="empty-state">No properties found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Add/Edit Modal -->
    <div v-if="showAddModal || editingProperty" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card">
        <h3>{{ editingProperty ? 'Edit Property' : 'Add New Property' }}</h3>
        <p class="text-muted mb-6">Enter the details for this property.</p>
        
        <form @submit.prevent="handleSubmit">
          <div class="form-group mb-4">
            <label>Property Name</label>
            <input v-model="form.name" required class="input" placeholder="e.g. Bookello Boutique Hotel" />
          </div>
          <div class="form-group mb-4">
            <label>Location / Address</label>
            <input v-model="form.location" class="input" placeholder="e.g. Kigali, Rwanda" />
          </div>
          <div class="form-group mb-6">
            <label>Currency</label>
            <select v-model="form.currency" class="input">
              <option value="RWF">RWF (Rwandan Franc)</option>
              <option value="USD">USD (US Dollar)</option>
            </select>
          </div>
          
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="closeModal">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? 'Saving...' : (editingProperty ? 'Update Property' : 'Create Property') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus, Hotel, Edit } from 'lucide-vue-next'
import { db } from '../firebase/config'
import { collection, query, where, onSnapshot, doc, setDoc, addDoc, serverTimestamp } from 'firebase/firestore'
import { format } from 'date-fns'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()

const properties = ref([])
const showAddModal = ref(false)
const editingProperty = ref(null)
const submitting = ref(false)

const form = reactive({
  name: '',
  location: '',
  currency: 'RWF'
})

onMounted(() => {
  const q = query(collection(db, 'cb_properties'), where('tenantId', '==', authStore.tenantId))
  onSnapshot(q, (snapshot) => {
    properties.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  })
})

const handleSubmit = async () => {
  submitting.value = true
  try {
    if (editingProperty.value) {
      await setDoc(doc(db, 'cb_properties', editingProperty.value.id), {
        ...form,
        tenantId: authStore.tenantId,
        updatedAt: serverTimestamp()
      }, { merge: true })
    } else {
      await addDoc(collection(db, 'cb_properties'), {
        ...form,
        tenantId: authStore.tenantId,
        createdAt: serverTimestamp()
      })
    }
    closeModal()
  } catch (err) {
    console.error(err)
    alert('Error saving property')
  } finally {
    submitting.value = false
  }
}

const editProperty = (property) => {
  editingProperty.value = property
  form.name = property.name
  form.location = property.location || ''
  form.currency = property.currency || 'RWF'
}

const closeModal = () => {
  showAddModal.value = false
  editingProperty.value = null
  form.name = ''
  form.location = ''
  form.currency = 'RWF'
}

const formatDate = (ts) => {
  if (!ts) return '-'
  const date = ts.toDate ? ts.toDate() : new Date(ts)
  return format(date, 'MMM dd, yyyy')
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.stats-grid { margin-bottom: 2rem; }
.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; border-radius: 12px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; }

.data-table { width: 100%; border-collapse: collapse; }
th { text-align: left; padding: 1rem; color: var(--text-muted); border-bottom: 2px solid var(--border); font-size: 0.75rem; text-transform: uppercase; }
td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

code { background: #f1f5f9; padding: 0.2rem 0.4rem; border-radius: 0.25rem; font-size: 0.75rem; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(4px); }
.modal-card { background: white; border-radius: 1rem; width: 100%; max-width: 450px; padding: 2rem; }
.mb-6 { margin-bottom: 1.5rem; }
.mb-4 { margin-bottom: 1rem; }
.modal-actions { display: flex; justify-content: flex-end; gap: 1rem; margin-top: 1.5rem; }

.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }
</style>
