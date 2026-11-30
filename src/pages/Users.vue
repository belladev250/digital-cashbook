<template>
  <div class="users-page">
    <header class="page-header">
      <div class="header-content">
        <h1>User Management</h1>
        <p class="text-muted">Create and manage access for Managers and Accountants.</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        <UserPlus :size="18" />
        Add New Staff
      </button>
    </header>

    <div class="card table-card">
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in paginatedUsers" :key="user.id">
              <td class="font-bold">{{ user.name }}</td>
              <td>{{ user.email }}</td>
              <td>
                <span class="badge" :class="{
                  'admin-badge': user.role === 'admin',
                  'manager-badge': user.role === 'manager',
                  'role-badge': user.role === 'accountant'
                }">{{ user.role }}</span>
              </td>
              <td><span class="status-indicator active">Active</span></td>
              <td class="text-right">
                <div class="flex justify-end gap-2">
                  <button class="btn btn-icon btn-ghost" @click="handleEdit(user)">
                    <Edit2 :size="16" />
                  </button>
                  <button class="btn btn-icon text-error btn-ghost" @click="handleDelete(user.id)" v-if="user.role !== 'admin'">
                    <Trash2 :size="16" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <PaginationControls
          v-model:currentPage="usersPage"
          :totalItems="filteredUsers.length"
          :itemsPerPage="itemsPerPage"
        />
      </div>
    </div>

    <!-- User Modal (Add/Edit) -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal-card">
        <h3>{{ editingUserId ? 'Edit Staff Account' : 'Create Staff Account' }}</h3>
        <p class="text-muted mb-6" v-if="!editingUserId">Note: For security, the user will need to log in with the password you set. You should inform them to change it after first login.</p>
        
        <form @submit.prevent="handleSubmit">
          <div class="form-group mb-4">
            <label>Full Name</label>
            <input v-model="form.name" required class="input" placeholder="e.g. John Doe" />
          </div>
          <div class="form-group mb-4">
            <label>Email Address</label>
            <input type="email" v-model="form.email" required class="input" placeholder="staff@bookello.com" :disabled="editingUserId" />
          </div>
          <div class="form-group mb-4" v-if="!editingUserId">
            <label>Initial Password</label>
            <input type="password" v-model="form.password" required class="input" placeholder="Min 6 characters" />
          </div>
          <div class="form-group mb-4">
            <label>User Role</label>
            <select v-model="form.role" class="input">
              <option value="manager">Manager</option>
              <option value="accountant">Accountant</option>
              <option value="admin" v-if="authStore.isAdmin">Admin</option>
            </select>
          </div>

          <div class="form-group mb-6">
            <label>Assign to Properties</label>
            <p class="text-xs text-muted mb-2">Select which properties this user can access.</p>
            <div class="property-grid">
              <div 
                v-for="p in properties" 
                :key="p.id" 
                :class="['property-chip', { selected: form.propertyIds.includes(p.id) }]"
                @click="toggleProperty(p.id)"
              >
                <CheckCircle2 :size="14" v-if="form.propertyIds.includes(p.id)" />
                {{ p.name }}
              </div>
            </div>
          </div>
          
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="showAddModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? 'Processing...' : (editingUserId ? 'Update Account' : 'Create Account') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { UserPlus, Trash2, Edit2, CheckCircle2, ShieldCheck } from 'lucide-vue-next'
import { db, firebaseConfig } from '../firebase/config'
import { initializeApp, deleteApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth'
import { collection, query, where, onSnapshot, doc, setDoc, updateDoc, deleteDoc, getDocs } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'
import PaginationControls from '../components/PaginationControls.vue'

const authStore = useAuthStore()
const users = ref([])
const properties = ref([])
const showAddModal = ref(false)
const submitting = ref(false)
const editingUserId = ref(null)

const form = reactive({
  name: '',
  email: '',
  password: '',
  role: 'accountant',
  propertyIds: []
})

onMounted(async () => {
  // Fetch Users
  const q = query(collection(db, 'cb_users'), where('tenantId', '==', authStore.tenantId))
  onSnapshot(q, (snapshot) => {
    users.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  })

  // Fetch Properties
  const propSnap = await getDocs(query(collection(db, 'cb_properties'), where('tenantId', '==', authStore.tenantId)))
  properties.value = propSnap.docs.map(doc => ({ id: doc.id, name: doc.data().name }))
})

const filteredUsers = computed(() => {
  if (!authStore.currentPropertyId || authStore.role === 'admin') return users.value
  return users.value.filter(u => 
    u.role === 'admin' || (u.propertyIds && u.propertyIds.includes(authStore.currentPropertyId))
  )
})

const toggleProperty = (id) => {
  const index = form.propertyIds.indexOf(id)
  if (index === -1) {
    form.propertyIds.push(id)
  } else {
    form.propertyIds.splice(index, 1)
  }
}

const handleEdit = (user) => {
  editingUserId.value = user.id
  form.name = user.name
  form.email = user.email
  form.role = user.role
  form.propertyIds = [...(user.propertyIds || [])]
  showAddModal.value = true
}

const handleSubmit = async () => {
  if (editingUserId.value) {
    await handleUpdate()
  } else {
    await handleAdd()
  }
}

const handleUpdate = async () => {
  submitting.value = true
  try {
    await updateDoc(doc(db, 'cb_users', editingUserId.value), {
      name: form.name,
      role: form.role,
      propertyIds: form.propertyIds
    })
    alert('User updated successfully!')
    showAddModal.value = false
    resetForm()
  } catch (err) {
    console.error(err)
    alert('Error updating user: ' + err.message)
  } finally {
    submitting.value = false
  }
}

const handleAdd = async () => {
  if (form.password.length < 6) {
    alert('Password must be at least 6 characters')
    return
  }

  submitting.value = true
  let secondaryApp = null
  
  try {
    const secondaryAppName = 'SecondaryApp_' + Date.now()
    secondaryApp = initializeApp(firebaseConfig, secondaryAppName)
    const secondaryAuth = getAuth(secondaryApp)
    
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, form.email, form.password)
    const uid = userCredential.user.uid

    await setDoc(doc(db, 'cb_users', uid), {
      name: form.name,
      email: form.email,
      role: form.role,
      propertyIds: form.propertyIds,
      tenantId: authStore.tenantId,
      createdAt: new Date()
    })
    
    alert('Staff account created successfully!')
    showAddModal.value = false
    resetForm()
  } catch (err) {
    console.error(err)
    alert('Error creating user: ' + err.message)
  } finally {
    if (secondaryApp) await deleteApp(secondaryApp)
    submitting.value = false
  }
}

const resetForm = () => {
  editingUserId.value = null
  form.name = ''
  form.email = ''
  form.password = ''
  form.role = 'accountant'
  form.propertyIds = []
}

const handleDelete = async (id) => {
  if (confirm('Are you sure you want to remove this user?')) {
    await deleteDoc(doc(db, 'cb_users', id))
  }
}

watch(showAddModal, (val) => {
  if (!val) resetForm()
})

// ---------- Pagination ----------
const itemsPerPage = 15
const usersPage = ref(1)
const paginatedUsers = computed(() =>
  filteredUsers.value.slice((usersPage.value - 1) * itemsPerPage, usersPage.value * itemsPerPage)
)
watch(() => filteredUsers.value.length, (n) => {
  const last = Math.max(1, Math.ceil(n / itemsPerPage))
  if (usersPage.value > last) usersPage.value = last
})
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.mb-6 { margin-bottom: 1.5rem; }
.mb-4 { margin-bottom: 1rem; }

.table-container { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; padding: 1rem; background: #f8fafc; color: var(--text-muted); font-weight: 600; border-bottom: 1px solid var(--border); }
td { padding: 1rem; border-bottom: 1px solid #f1f5f9; }

.role-badge { background: #f1f5f9; color: #475569; }
.manager-badge { background: #fef3c7; color: #92400e; font-weight: 600; }
.admin-badge { background: #e0f2fe; color: #0369a1; font-weight: 600; }

.status-indicator { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; font-weight: 600; }
.status-indicator.active::before { content: ''; width: 8px; height: 8px; background: #10b981; border-radius: 50%; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(4px); }
.modal-card { background: white; border-radius: 1rem; width: 100%; max-width: 450px; padding: 2rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }

.modal-actions { display: flex; justify-content: flex-end; gap: 1rem; margin-top: 1.5rem; }

.property-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  max-height: 150px;
  overflow-y: auto;
  padding: 0.5rem;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid var(--border);
}

.property-chip {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.75rem;
  background: white;
  border: 1px solid var(--border);
  border-radius: 2rem;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.property-chip:hover {
  border-color: var(--primary);
}

.property-chip.selected {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

.text-xs { font-size: 0.75rem; }
</style>
