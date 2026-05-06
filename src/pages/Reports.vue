<template>
  <div class="reports-page">
    <header class="page-header">
      <div class="header-content">
        <h1>{{ authStore.currentProperty?.name }} Reports</h1>
        <p class="text-muted">Financial performance and detailed insights for this workspace.</p>
      </div>
    </header>

    <div class="report-tabs card">
      <div 
        v-for="tab in ['Weekly', 'Monthly', 'Profit & Loss']" 
        :key="tab"
        :class="['report-tab', { active: activeTab === tab }]"
        @click="activeTab = tab"
      >
        {{ tab }}
      </div>
    </div>

    <div class="report-content">
      <!-- Weekly Report -->
      <div v-if="activeTab === 'Weekly'" class="report-view">
        <div class="section-header">
          <h2>Weekly Summary</h2>
          <div class="filters">
            <select v-model="selectedMonth" class="input">
              <option v-for="m in availableMonths" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
        </div>
        
        <div class="card table-card">
          <table class="data-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Income (RWF)</th>
                <th>Expenses (RWF)</th>
                <th>Net Flow</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="w in weeklyData" :key="w.week">
                <td>Week {{ w.week }} ({{ w.range }})</td>
                <td class="text-income">{{ w.income.toLocaleString() }}</td>
                <td class="text-expense">{{ w.expense.toLocaleString() }}</td>
                <td :class="w.net >= 0 ? 'text-income' : 'text-expense'">
                  {{ w.net.toLocaleString() }} RWF
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Monthly Report -->
      <div v-if="activeTab === 'Monthly'" class="report-view">
        <div class="section-header">
          <h2>Monthly Breakdown by Category</h2>
        </div>
        <div class="card table-card">
          <table class="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th v-for="m in availableMonths" :key="m">{{ m }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cat in categories" :key="cat">
                <td>{{ cat }}</td>
                <td v-for="m in availableMonths" :key="m">
                  {{ getCategoryMonthlyTotal(cat, m).toLocaleString() }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Profit & Loss -->
      <div v-if="activeTab === 'Profit & Loss'" class="report-view">
        <div class="section-header">
          <h2>Profit & Loss Statement</h2>
        </div>
        <div class="card pl-card">
          <div class="pl-section">
            <h3 class="text-income">Revenue (Income)</h3>
            <div v-for="cat in incomeCategories" :key="cat" class="pl-row">
              <span>{{ cat }}</span>
              <span>{{ getCategoryTotal(cat).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Revenue</span>
              <span>{{ totalIncome.toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-section">
            <h3 class="text-expense">Operating Expenses</h3>
            <div v-for="cat in expenseCategories" :key="cat" class="pl-row">
              <span>{{ cat }}</span>
              <span>{{ getCategoryTotal(cat).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Expenses</span>
              <span>{{ totalExpense.toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-footer">
            <div class="pl-row net-profit" :class="{ 'loss': stats.balance < 0 }">
              <span>Net Profit / Loss</span>
              <span>{{ stats.balance.toLocaleString() }} RWF</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useTransactions } from '../composables/useTransactions'
import { useAuthStore } from '../stores/auth'
import { format, startOfWeek, endOfWeek, getWeek, getMonth, getYear } from 'date-fns'

const { transactions, stats, fetchTransactions } = useTransactions()
const authStore = useAuthStore()
const activeTab = ref('Weekly')
const selectedMonth = ref(format(new Date(), 'MMMM yyyy'))

const categories = [
  'Accommodation', 'Food & Beverage', 'Transport', 'Salaries', 
  'Utilities', 'Maintenance', 'Supplies', 'Marketing', 'Taxes', 'Other'
]

const incomeCategories = ['Accommodation', 'Food & Beverage', 'Other']
const expenseCategories = ['Transport', 'Salaries', 'Utilities', 'Maintenance', 'Supplies', 'Marketing', 'Taxes']

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchTransactions()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchTransactions()
})

const availableMonths = computed(() => {
  const months = new Set()
  transactions.value.forEach(t => months.add(format(t.date, 'MMMM yyyy')))
  return Array.from(months)
})

const weeklyData = computed(() => {
  const weeks = {}
  transactions.value.forEach(t => {
    if (format(t.date, 'MMMM yyyy') !== selectedMonth.value) return
    
    const w = getWeek(t.date)
    if (!weeks[w]) {
      weeks[w] = { 
        week: w, 
        income: 0, 
        expense: 0, 
        range: `${format(startOfWeek(t.date), 'dd MMM')} - ${format(endOfWeek(t.date), 'dd MMM')}` 
      }
    }
    if (t.type === 'income') weeks[w].income += t.amountRWF
    else weeks[w].expense += t.amountRWF
  })
  return Object.values(weeks).sort((a, b) => b.week - a.week)
})

const getCategoryMonthlyTotal = (category, monthYear) => {
  return transactions.value
    .filter(t => t.category === category && format(t.date, 'MMMM yyyy') === monthYear)
    .reduce((sum, t) => sum + t.amountRWF, 0)
}

const getCategoryTotal = (category) => {
  return transactions.value
    .filter(t => t.category === category)
    .reduce((sum, t) => sum + t.amountRWF, 0)
}

const totalIncome = computed(() => transactions.value.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amountRWF, 0))
const totalExpense = computed(() => transactions.value.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amountRWF, 0))

</script>

<style scoped>
.page-header { margin-bottom: 2rem; }

.report-tabs {
  display: flex;
  padding: 0.5rem;
  gap: 0.5rem;
  margin-bottom: 2rem;
  background: #f1f5f9;
}

.report-tab {
  flex: 1;
  text-align: center;
  padding: 0.75rem;
  border-radius: 0.5rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--text-muted);
}

.report-tab:hover { background: #e2e8f0; }
.report-tab.active { background: white; color: var(--primary); box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; border-bottom: 2px solid var(--border); font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; }
.data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }

.text-income { color: #10b981; }
.text-expense { color: #ef4444; }

.pl-card { padding: 2rem; }
.pl-section { margin-bottom: 2rem; }
.pl-section h3 { margin-bottom: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; }
.pl-row { display: flex; justify-content: space-between; padding: 0.5rem 0; font-size: 0.875rem; }
.pl-row.total { font-weight: 700; border-top: 1px solid var(--border); margin-top: 0.5rem; }

.pl-footer { border-top: 2px solid var(--border); padding-top: 1.5rem; }
.net-profit { font-size: 1.25rem; font-weight: 800; color: #10b981; }
.net-profit.loss { color: #ef4444; }
</style>
