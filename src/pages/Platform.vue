<template>
  <div class="platform-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Platform Workspace Management</h1>
        <p class="text-muted">Monitor and control all registered tenant workspaces and properties on the platform.</p>
      </div>
    </header>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon info"><Layers :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Workspaces</p>
          <h3>{{ tenants.length }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon success"><Hotel :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Properties</p>
          <h3>{{ properties.length }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon danger"><ShieldAlert :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Suspended Workspaces</p>
          <h3>{{ suspendedCount }}</h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="card-header">
        <h3>Registered Tenants &amp; Workspaces</h3>
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Workspace Owner</th>
              <th>Created At</th>
              <th>Managed Properties</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tenant in tenants" :key="tenant.id">
              <td>
                <div class="owner-cell">
                  <span class="owner-name font-bold">{{ tenant.name || 'Unnamed Owner' }}</span>
                  <span class="owner-email text-muted text-xs">{{ tenant.email }}</span>
                  <code class="tenant-id-tag">ID: {{ tenant.id }}</code>
                </div>
              </td>
              <td>{{ formatDate(tenant.createdAt) }}</td>
              <td>
                <div class="properties-list">
                  <span v-for="prop in getTenantProperties(tenant.tenantId)" :key="prop.id" class="badge-property">
                    {{ prop.name }}
                  </span>
                  <span v-if="getTenantProperties(tenant.tenantId).length === 0" class="text-muted italic text-xs">
                    No properties registered
                  </span>
                </div>
              </td>
              <td>
                <span :class="['badge-status', tenant.status === 'suspended' ? 'suspended' : 'active']">
                  {{ tenant.status === 'suspended' ? 'Suspended' : 'Active' }}
                </span>
              </td>
              <td class="text-right">
                <button
                  v-if="tenant.email !== SUPER_ADMIN_EMAIL"
                  :class="['btn btn-sm', tenant.status === 'suspended' ? 'btn-success' : 'btn-danger']"
                  @click="toggleTenantStatus(tenant)"
                  :disabled="tenant.processing"
                >
                  {{ tenant.status === 'suspended' ? 'Restore Access' : 'Revoke Access' }}
                </button>
                <span v-else class="text-muted text-xs font-semibold">Super Admin (System)</span>
              </td>
            </tr>
            <tr v-if="tenants.length === 0">
              <td colspan="5" class="empty-state">No tenant workspaces registered yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { db } from '../firebase/config'
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore'
import { format } from 'date-fns'
import { Layers, Hotel, ShieldAlert } from 'lucide-vue-next'

const SUPER_ADMIN_EMAIL = 'adminbookello@gmail.com'

const tenants = ref([])
const properties = ref([])

onMounted(() => {
  // Every workspace owner is an admin user
  onSnapshot(query(collection(db, 'cb_users'), where('role', '==', 'admin')), (snap) => {
    tenants.value = snap.docs.map(d => ({ id: d.id, processing: false, ...d.data() }))
  })

  onSnapshot(collection(db, 'cb_properties'), (snap) => {
    properties.value = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  })
})

const suspendedCount = computed(() => tenants.value.filter(t => t.status === 'suspended').length)

const getTenantProperties = (tenantId) => {
  if (!tenantId) return []
  return properties.value.filter(p => p.tenantId === tenantId)
}

const toggleTenantStatus = async (tenant) => {
  const currentStatus = tenant.status || 'active'
  const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended'
  const message = newStatus === 'suspended'
    ? `Are you sure you want to REVOKE access for ${tenant.name || tenant.email}? All administrators, accountants and managers in this workspace will immediately be signed out and blocked from logging in.`
    : `Restore platform access for ${tenant.name || tenant.email}?`

  if (!confirm(message)) return

  tenant.processing = true
  try {
    await updateDoc(doc(db, 'cb_users', tenant.id), {
      status: newStatus,
      updatedAt: new Date()
    })
  } catch (err) {
    console.error('Error toggling tenant status:', err)
    alert('Failed to update status: ' + err.message)
  } finally {
    tenant.processing = false
  }
}

const formatDate = (date) => {
  if (!date) return '-'
  return format(date.toDate ? date.toDate() : new Date(date), 'MMM dd, yyyy')
}
</script>

<style scoped>
.platform-page {
  padding: 1.5rem 0;
}
.page-header {
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  display: flex;
}
.stats-grid {
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
  display: grid;
}
.stat-card {
  background: #fff;
  border: 1px solid #e4e4e7;
  border-radius: 0.75rem;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  display: flex;
  box-shadow: 0 1px 3px #00000005;
}
.stat-icon {
  border-radius: 0.5rem;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  display: flex;
}
.stat-icon.info {
  color: #2563eb;
  background: #eff6ff;
}
.stat-icon.success {
  color: #16a34a;
  background: #f0fdf4;
}
.stat-icon.danger {
  color: #dc2626;
  background: #fef2f2;
}
.stat-data h3 {
  color: #09090b;
  margin: 0.25rem 0 0;
  font-size: 1.5rem;
  font-weight: 700;
}
.stat-label {
  color: #71717a;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
}
.table-card {
  background: #fff;
  border: 1px solid #e4e4e7;
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 3px #00000005;
}
.card-header {
  border-bottom: 1px solid #e4e4e7;
  padding: 1.5rem;
}
.card-header h3 {
  color: #09090b;
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.table-container {
  overflow-x: auto;
}
.data-table {
  border-collapse: collapse;
  width: 100%;
}
th {
  text-align: left;
  color: #71717a;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #f9fafb;
  border-bottom: 1px solid #e4e4e7;
  padding: 1rem 1.5rem;
  font-size: 0.75rem;
  font-weight: 600;
}
td {
  vertical-align: middle;
  border-bottom: 1px solid #e4e4e7;
  padding: 1.25rem 1.5rem;
  font-size: 0.875rem;
}
.owner-cell {
  flex-direction: column;
  gap: 0.125rem;
  display: flex;
}
.owner-name {
  color: #09090b;
  font-size: 0.875rem;
}
.tenant-id-tag {
  color: #18181b;
  background: #f4f4f5;
  border-radius: 0.25rem;
  width: fit-content;
  margin-top: 0.25rem;
  padding: 0.125rem 0.375rem;
  font-family: monospace;
  font-size: 0.7rem;
}
.properties-list {
  flex-wrap: wrap;
  gap: 0.375rem;
  display: flex;
}
.badge-property {
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 2rem;
  padding: 0.25rem 0.625rem;
  font-size: 0.75rem;
  font-weight: 500;
}
.badge-status {
  border-radius: 2rem;
  align-items: center;
  gap: 0.375rem;
  width: fit-content;
  padding: 0.25rem 0.625rem;
  font-size: 0.75rem;
  font-weight: 600;
  display: inline-flex;
}
.badge-status.active {
  color: #16a34a;
  background: #f0fdf4;
}
.badge-status.suspended {
  color: #dc2626;
  background: #fef2f2;
}
.btn {
  cursor: pointer;
  border: 1px solid #0000;
  border-radius: 0.375rem;
  padding: 0.5rem 1rem;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-sm {
  padding: 0.375rem 0.75rem;
}
.btn-danger {
  color: #fff;
  background: #dc2626;
}
.btn-danger:hover {
  background: #b91c1c;
}
.btn-success {
  color: #fff;
  background: #16a34a;
}
.btn-success:hover {
  background: #15803d;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.empty-state {
  text-align: center;
  color: #71717a;
  padding: 3rem;
}
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
