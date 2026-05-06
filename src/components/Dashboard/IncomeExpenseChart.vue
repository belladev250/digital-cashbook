<template>
  <div class="chart-container card">
    <div class="chart-header">
      <h3>Profit & Loss (Monthly)</h3>
      <p class="text-muted">Income vs Expense comparison</p>
    </div>
    <div class="chart-wrapper">
      <Bar :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { 
  Chart as ChartJS, 
  Title, 
  Tooltip, 
  Legend, 
  BarElement, 
  CategoryScale, 
  LinearScale 
} from 'chart.js'
import { format } from 'date-fns'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const props = defineProps(['transactions'])

const chartData = computed(() => {
  const months = {}
  
  // Group by month
  props.transactions.forEach(t => {
    const monthKey = format(t.date, 'MMM yyyy')
    if (!months[monthKey]) {
      months[monthKey] = { income: 0, expense: 0 }
    }
    if (t.type === 'income') months[monthKey].income += t.amountRWF
    else months[monthKey].expense += t.amountRWF
  })

  const labels = Object.keys(months).reverse() // Show chronological
  const incomeData = labels.map(l => months[l].income)
  const expenseData = labels.map(l => months[l].expense)

  return {
    labels,
    datasets: [
      {
        label: 'Income',
        backgroundColor: '#10b981',
        data: incomeData,
        borderRadius: 4
      },
      {
        label: 'Expense',
        backgroundColor: '#ef4444',
        data: expenseData,
        borderRadius: 4
      }
    ]
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    y: {
      beginAtZero: true,
      grid: {
        display: true,
        color: '#f1f5f9'
      }
    },
    x: {
      grid: {
        display: false
      }
    }
  },
  plugins: {
    legend: {
      position: 'top',
      align: 'end',
      labels: {
        usePointStyle: true,
        boxWidth: 8
      }
    }
  }
}
</script>

<style scoped>
.chart-container {
  padding: 1.5rem;
  height: 400px;
  display: flex;
  flex-direction: column;
}
.chart-header { margin-bottom: 1.5rem; }
.chart-wrapper { flex: 1; min-height: 0; }
</style>
