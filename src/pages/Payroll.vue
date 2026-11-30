<template>
  <div class="payroll-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Staff & Payroll</h1>
        <p class="text-muted">Manage your team and process monthly payments.</p>
      </div>
      <button class="btn btn-primary" @click="showStaffForm = true">
        <UserPlus :size="18" />
        Add Staff
      </button>
    </header>

    <div class="grid staff-grid">
      <div class="card staff-card" v-for="person in staff" :key="person.id">
        <button class="btn-delete-staff" @click="handleDelete(person.id, person.name)" title="Remove Staff" v-if="authStore.isManager">
          <Trash2 :size="16" />
        </button>
        <div class="staff-header">
          <div class="avatar">{{ person.name.charAt(0) }}</div>
          <div class="info">
            <h3>{{ person.name }}</h3>
            <span class="role">{{ person.role }}</span>
          </div>
        </div>
        <div class="staff-details">
          <div class="detail">
            <span>Base Salary</span>
            <strong>{{ person.baseSalary.toLocaleString() }} RWF</strong>
          </div>
        </div>
        <div class="staff-footer">
          <button class="btn btn-outline" @click="startPayroll(person)">
            Process Payroll
          </button>
        </div>
      </div>
    </div>

    <section class="payroll-history">
      <h2>Recent Payroll Runs</h2>
      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th>Staff</th>
              <th>Days</th>
              <th>Gross Pay</th>
              <th>Deductions</th>
              <th>Net Pay</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in paginatedPayroll" :key="p.id">
              <td>{{ p.month }}</td>
              <td>{{ p.staffName }}</td>
              <td>{{ p.daysWorked }}</td>
              <td>{{ p.grossPay.toLocaleString() }}</td>
              <td class="text-danger">-{{ (p.advances + p.deductions).toLocaleString() }}</td>
              <td class="net-pay-cell">{{ p.netPay.toLocaleString() }} RWF</td>
              <td><span class="badge badge-income">Paid</span></td>
            </tr>
          </tbody>
        </table>
        <PaginationControls
          v-model:currentPage="payrollPage"
          :totalItems="payrollHistory.length"
          :itemsPerPage="itemsPerPage"
        />
      </div>
    </section>

    <StaffForm v-if="showStaffForm" @close="showStaffForm = false" />
    <PayrollProcessForm v-if="selectedStaff" :person="selectedStaff" @close="selectedStaff = null" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { UserPlus, Trash2 } from 'lucide-vue-next'
import { usePayroll } from '../composables/usePayroll'
import { useAuthStore } from '../stores/auth'
import StaffForm from '../components/Payroll/StaffForm.vue'
import PayrollProcessForm from '../components/Payroll/PayrollProcessForm.vue'
import PaginationControls from '../components/PaginationControls.vue'

const { staff, payrollHistory, fetchStaff, fetchPayrollHistory, deleteStaff } = usePayroll()
const authStore = useAuthStore()
const showStaffForm = ref(false)
const selectedStaff = ref(null)

let unsubStaff = null
let unsubPayroll = null

onMounted(() => {
  unsubStaff = fetchStaff()
  unsubPayroll = fetchPayrollHistory()
})

onBeforeUnmount(() => {
  if (unsubStaff) unsubStaff()
  if (unsubPayroll) unsubPayroll()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubStaff) unsubStaff()
  if (unsubPayroll) unsubPayroll()
  unsubStaff = fetchStaff()
  unsubPayroll = fetchPayrollHistory()
})

const startPayroll = (person) => {
  selectedStaff.value = person
}

const handleDelete = async (staffId, name) => {
  if (confirm(`Are you sure you want to remove ${name} from the payroll?`)) {
    try {
      await deleteStaff(staffId)
    } catch (e) {
      console.error("Error deleting staff:", e)
      alert("Failed to delete staff member.")
    }
  }
}

// ---------- Pagination ----------
const itemsPerPage = 15
const payrollPage = ref(1)
const paginatedPayroll = computed(() =>
  payrollHistory.value.slice((payrollPage.value - 1) * itemsPerPage, payrollPage.value * itemsPerPage)
)
watch(() => authStore.currentPropertyId, () => { payrollPage.value = 1 })
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.staff-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); margin-bottom: 3rem; }

.staff-card {
  position: relative;
}

.btn-delete-staff {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 0.375rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.btn-delete-staff:hover {
  color: var(--danger);
  background: #fef2f2;
}

.staff-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
.avatar { width: 48px; height: 48px; background: #eef2ff; color: #4f46e5; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.25rem; }
.role { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600; }

.staff-details { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 1rem 0; margin-bottom: 1.5rem; }
.detail { display: flex; justify-content: space-between; font-size: 0.875rem; }

.btn-outline { background: white; border: 1px solid var(--primary); color: var(--primary); width: 100%; }
.btn-outline:hover { background: #eef2ff; }

.payroll-history { margin-top: 2rem; }
.payroll-history h2 { margin-bottom: 1rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; font-size: 0.75rem; color: var(--text-muted); border-bottom: 2px solid var(--border); }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.net-pay-cell { font-weight: 700; color: var(--text-main); }
.text-danger { color: var(--danger); }
</style>
