<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content card">
      <h2>Add New Staff Member</h2>
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label>Full Name</label>
          <input type="text" v-model="form.name" class="input" required />
        </div>
        <div class="form-group">
          <label>Role</label>
          <input type="text" v-model="form.role" class="input" placeholder="e.g., Manager, Waiter" required />
        </div>
        <div class="form-group">
          <label>Base Salary (Monthly RWF)</label>
          <input type="number" v-model.number="form.baseSalary" class="input" required />
        </div>
        <div class="form-footer">
          <button type="button" class="btn" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="loading">Save Staff</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { usePayroll } from '../../composables/usePayroll'

const emit = defineEmits(['close'])
const { addStaff } = usePayroll()
const loading = ref(false)

const form = reactive({
  name: '',
  role: '',
  baseSalary: 0
})

const handleSubmit = async () => {
  loading.value = true
  await addStaff(form)
  emit('close')
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000;
}
.modal-content { width: 400px; padding: 2rem; }
.form-group { margin-bottom: 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
.form-footer { margin-top: 1.5rem; display: flex; justify-content: flex-end; gap: 1rem; }
</style>
