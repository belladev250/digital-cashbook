<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content card">
      <div class="header">
        <h2>Process Payroll</h2>
        <p class="text-muted">{{ person.name }} - {{ person.role }}</p>
      </div>

      <form @submit.prevent="handleSubmit">
        <div class="form-grid">
          <div class="form-group">
            <label>Month</label>
            <input type="month" v-model="form.month" class="input" required />
          </div>
          <div class="form-group">
            <label>Days Worked</label>
            <input type="number" v-model.number="form.daysWorked" class="input" min="0" max="31" required />
          </div>
          <div class="form-group">
            <label>Base Salary</label>
            <input type="number" :value="person.baseSalary" class="input" disabled />
          </div>
          <div class="form-group">
            <label>Advances</label>
            <input type="number" v-model.number="form.advances" class="input" />
          </div>
          <div class="form-group">
            <label>Deductions</label>
            <input type="number" v-model.number="form.deductions" class="input" />
          </div>
        </div>

        <div class="summary-section card">
          <div class="summary-row">
            <span>Gross Pay ({{ form.daysWorked }}/30)</span>
            <strong>{{ calculations.grossPay.toLocaleString() }} RWF</strong>
          </div>
          <div class="summary-row">
            <span>Total Deductions</span>
            <span class="text-danger">-{{ (form.advances + form.deductions).toLocaleString() }} RWF</span>
          </div>
          <div class="summary-row net-pay">
            <span>Net Pay</span>
            <strong>{{ calculations.netPay.toLocaleString() }} RWF</strong>
          </div>
        </div>

        <div class="form-footer">
          <button type="button" class="btn" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            Confirm & Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, computed, ref } from 'vue'
import { usePayroll } from '../../composables/usePayroll'

const props = defineProps(['person'])
const emit = defineEmits(['close'])
const { calculatePayroll, savePayroll } = usePayroll()
const loading = ref(false)

const form = reactive({
  month: new Date().toISOString().slice(0, 7),
  daysWorked: 30,
  advances: 0,
  deductions: 0
})

const calculations = computed(() => {
  return calculatePayroll(props.person.baseSalary, form.daysWorked, form.advances, form.deductions)
})

const handleSubmit = async () => {
  loading.value = true
  try {
    await savePayroll({
      staffId: props.person.id,
      staffName: props.person.name,
      month: form.month,
      daysWorked: form.daysWorked,
      baseSalary: props.person.baseSalary,
      advances: form.advances,
      deductions: form.deductions,
      grossPay: calculations.value.grossPay,
      netPay: calculations.value.netPay
    })
    emit('close')
  } catch (err) {
    alert('Error saving payroll')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000;
}
.modal-content { width: 500px; padding: 2rem; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; }
.form-group { display: flex; flex-direction: column; gap: 0.375rem; }
.form-group label { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); }

.summary-section { background: #f8fafc; border: none; padding: 1rem; }
.summary-row { display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.875rem; }
.net-pay { border-top: 1px solid var(--border); padding-top: 0.5rem; margin-top: 0.5rem; font-size: 1.125rem; }

.form-footer { margin-top: 1.5rem; display: flex; justify-content: flex-end; gap: 1rem; }
.text-danger { color: var(--danger); }
</style>
