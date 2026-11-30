<template>
  <div class="cashbook-page">
    <header class="page-header">
      <div class="header-content">
        <h1>Cashbook Ledger</h1>
        <p class="text-muted">Track all income and expenses in real-time.</p>
      </div>
      <button class="btn btn-primary" @click="showForm = true">
        <Plus :size="18" />
        New Transaction
      </button>
    </header>

    <div class="tabs-container">
      <div class="currency-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'RWF' }" 
          @click="currencyTab = 'RWF'"
        >RWF View</button>
        <button 
          class="tab-btn" 
          :class="{ active: currencyTab === 'USD' }" 
          @click="currencyTab = 'USD'"
        >USD View</button>
      </div>
    </div>

    <div class="grid grid-cols-3 stats-grid">
      <div class="card stat-card">
        <div class="stat-icon income"><ArrowUpRight :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total In ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalIn.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon expense"><ArrowDownLeft :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Total Out ({{ currencyTab }})</p>
          <h3>{{ activeStats.totalOut.toLocaleString() }}</h3>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon balance"><Wallet :size="20" /></div>
        <div class="stat-data">
          <p class="stat-label">Running Balance</p>
          <h3 :class="{ 'text-danger': activeStats.balance < 0 }">
            {{ activeStats.balance.toLocaleString() }} {{ currencyTab }}
          </h3>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-actions">
        <div class="search-box">
          <Search :size="18" class="search-icon" />
          <input type="text" v-model="search" placeholder="Search description, category..." class="input search-input" />
        </div>
        <div class="filters" style="display: flex; gap: 0.5rem; align-items: center">
          <select v-model="dateRange" class="input filter-select">
            <option value="all">All Time</option>
            <option value="1m">Last 1 Month</option>
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
            <option value="1y">Last 1 Year</option>
          </select>
          <select v-model="filterType" class="input filter-select">
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <button class="btn btn-primary" @click="exportToExcel" title="Export Ledger to Excel" style="white-space: nowrap">
            <Download :size="18" />
            Export to Excel
          </button>
        </div>
      </div>

      <table class="data-table">
        <!-- ... thead ... -->
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Category</th>
            <th>Type</th>
            <th>Original Amount</th>
            <th>Rate</th>
            <th>Amount (RWF)</th>
            <th>Balance</th>
            <th v-if="authStore.isAdmin" class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, index) in paginatedTransactions" :key="t.id">
            <td class="date-cell">{{ formatDate(t.date) }}</td>
            <td>
              <div class="description-cell">
                <span class="desc-main">{{ t.description }}</span>
                <span class="desc-sub">{{ t.guestSource || 'No source' }} • {{ t.reference || 'No ref' }}</span>
              </div>
            </td>
            <td><span class="category-badge">{{ t.category }}</span></td>
            <td>
              <span :class="['badge', t.type === 'income' ? 'badge-income' : 'badge-expense']">
                {{ t.type }}
              </span>
            </td>
            <td>{{ t.amountOriginal.toLocaleString() }} {{ t.currency }}</td>
            <td>{{ t.currency === 'USD' ? t.exchangeRate : '-' }}</td>
            <td class="amount-rwf">{{ t.amountRWF.toLocaleString() }}</td>
            <td class="balance-cell">{{ calculateRowBalance(index).toLocaleString() }}</td>
            <td v-if="authStore.isAdmin" class="text-right">
              <div class="action-buttons justify-end">
                <button class="btn btn-sm btn-ghost" title="Edit" @click="handleEdit(t)">
                  <Edit2 :size="16" />
                </button>
                <button class="btn btn-sm btn-ghost text-danger" title="Delete" @click="handleDelete(t.id)">
                  <Trash2 :size="16" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="paginatedTransactions.length === 0">
            <td colspan="9" class="empty-state">No transactions found.</td>
          </tr>
        </tbody>
      </table>

      <PaginationControls 
        v-model:currentPage="currentPage"
        :totalItems="filteredTransactions.length"
        :itemsPerPage="itemsPerPage"
      />
    </div>

    <TransactionForm 
      v-if="showForm" 
      :categories="categories"
      :transaction="selectedTransaction"
      @close="closeForm" 
      @success="handleSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Plus, Search, ArrowUpRight, ArrowDownLeft, Wallet, Download, Edit2, Trash2 } from 'lucide-vue-next'
import { useTransactions } from '../composables/useTransactions'
import { useAuthStore } from '../stores/auth'
import TransactionForm from '../components/Cashbook/TransactionForm.vue'
import PaginationControls from '../components/PaginationControls.vue'
import { format } from 'date-fns'
import { db } from '../firebase/config'
import { doc, getDoc } from 'firebase/firestore'
import * as XLSX from 'xlsx-js-style'

const { transactions, stats, fetchTransactions, deleteTransaction } = useTransactions()
const authStore = useAuthStore()

const showForm = ref(false)
const selectedTransaction = ref(null)
const search = ref('')
const filterType = ref('')
const dateRange = ref('all')
const categories = ref([])
const currencyTab = ref('RWF')

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(15)

const activeStats = computed(() => {
  return stats.value[currencyTab.value] || { totalIn: 0, totalOut: 0, balance: 0 }
})

const loadCategories = async () => {
  if (!authStore.currentPropertyId) return
  try {
    const docSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    if (docSnap.exists() && docSnap.data().categories) {
      categories.value = docSnap.data().categories
    } else {
      categories.value = ['Accommodation', 'Food & Beverage', 'Transport', 'Salaries', 'Utilities', 'Other']
    }
  } catch (err) {
    console.error("Error loading categories:", err)
  }
}

let unsubscribe = null

onMounted(() => {
  unsubscribe = fetchTransactions()
  loadCategories()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubscribe) unsubscribe()
  unsubscribe = fetchTransactions()
  loadCategories()
})

const formatDate = (date) => {
  return format(date, 'dd MMM yyyy')
}

const filteredTransactions = computed(() => {
  let startDate = null
  if (dateRange.value === '1m') {
    startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 1)
  } else if (dateRange.value === '3m') {
    startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 3)
  } else if (dateRange.value === '6m') {
    startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 6)
  } else if (dateRange.value === '1y') {
    startDate = new Date()
    startDate.setFullYear(startDate.getFullYear() - 1)
  }

  return transactions.value.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(search.value.toLowerCase()) ||
                         t.category.toLowerCase().includes(search.value.toLowerCase()) ||
                         (t.guestSource && t.guestSource.toLowerCase().includes(search.value.toLowerCase()))
    
    const matchesType = !filterType.value || t.type === filterType.value
    const matchesDate = !startDate || t.date >= startDate

    return matchesSearch && matchesType && matchesDate
  })
})

const paginatedTransactions = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredTransactions.value.slice(start, end)
})

// Reset to first page when search/filter changes
watch([search, filterType, dateRange], () => {
  currentPage.value = 1
})

// Reverse calculation for running balance in the table
const calculateRowBalance = (indexOnPage) => {
  // Find the real index in filteredTransactions
  const realIndex = ((currentPage.value - 1) * itemsPerPage.value) + indexOnPage
  let balance = 0
  for (let i = filteredTransactions.value.length - 1; i >= realIndex; i--) {
    const t = filteredTransactions.value[i]
    balance += (t.inRWF - t.outRWF)
  }
  return balance
}

const handleEdit = (transaction) => {
  selectedTransaction.value = transaction
  showForm.value = true
}

const handleDelete = async (id) => {
  if (confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
    try {
      await deleteTransaction(id)
    } catch (err) {
      console.error(err)
      alert('Error deleting transaction')
    }
  }
}

const closeForm = () => {
  showForm.value = false
  selectedTransaction.value = null
}

const handleSuccess = () => {
  // onSnapshot handles updates automatically
}

// ---------- Excel export ----------
const thinBorder = (rgb) => ({
  top: { style: 'thin', color: { rgb } },
  bottom: { style: 'thin', color: { rgb } },
  left: { style: 'thin', color: { rgb } },
  right: { style: 'thin', color: { rgb } }
})

const exportToExcel = () => {
  const propertyName = authStore.currentProperty?.name || 'Property'
  const dateStr = format(new Date(), 'dd-MMM-yyyy')
  const fileName = `${propertyName.replace(/\s+/g, '_')}_Cashbook_Ledger_${dateStr}.xlsx`

  // Running balance (oldest -> newest), matching the table
  const count = filteredTransactions.value.length
  const balances = new Array(count)
  let running = 0
  for (let i = count - 1; i >= 0; i--) {
    const t = filteredTransactions.value[i]
    running += (Number(t.inRWF) || 0) - (Number(t.outRWF) || 0)
    balances[i] = running
  }

  const rows = []

  const titleStyle = { font: { name: 'Segoe UI', sz: 16, bold: true, color: { rgb: '1E1B4B' } } }
  const subtitleStyle = { font: { name: 'Segoe UI', sz: 11, italic: true, color: { rgb: '4B5563' } } }
  const headerStyle = {
    font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '312E81' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: thinBorder('D1D5DB')
  }
  const headerRightStyle = { ...headerStyle, alignment: { horizontal: 'right', vertical: 'center' } }

  const cellBorder = thinBorder('E5E7EB')
  const baseFont = { name: 'Segoe UI', sz: 10, color: { rgb: '374151' } }
  const zebraFill = { fgColor: { rgb: 'F8FAFC' } }

  const textStyle = { font: baseFont, alignment: { horizontal: 'left', vertical: 'center' }, border: cellBorder }
  const textZebraStyle = { ...textStyle, fill: zebraFill }
  const numStyle = { font: baseFont, alignment: { horizontal: 'right', vertical: 'center' }, border: cellBorder }
  const numZebraStyle = { ...numStyle, fill: zebraFill }
  const incomeStyle = {
    font: { name: 'Segoe UI', sz: 10, bold: true, color: { rgb: '16A34A' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: cellBorder
  }
  const incomeZebraStyle = { ...incomeStyle, fill: zebraFill }
  const expenseStyle = {
    font: { name: 'Segoe UI', sz: 10, bold: true, color: { rgb: 'DC2626' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: cellBorder
  }
  const expenseZebraStyle = { ...expenseStyle, fill: zebraFill }

  rows.push([{ v: propertyName, t: 's', s: titleStyle }])
  rows.push([{ v: 'Cashbook Transaction Ledger', t: 's', s: titleStyle }])
  rows.push([{ v: `Generated on ${format(new Date(), 'dd MMMM yyyy, HH:mm')}`, t: 's', s: subtitleStyle }])
  rows.push([{ v: `Showing ${filteredTransactions.value.length} of ${transactions.value.length} transactions`, t: 's', s: subtitleStyle }])
  rows.push([])

  rows.push([
    { v: 'Date', t: 's', s: headerStyle },
    { v: 'Description', t: 's', s: headerStyle },
    { v: 'Category', t: 's', s: headerStyle },
    { v: 'Type', t: 's', s: headerStyle },
    { v: 'Original Amount', t: 's', s: headerRightStyle },
    { v: 'Currency', t: 's', s: headerStyle },
    { v: 'Exchange Rate', t: 's', s: headerRightStyle },
    { v: 'Amount (RWF)', t: 's', s: headerRightStyle },
    { v: 'Running Balance (RWF)', t: 's', s: headerRightStyle }
  ])

  filteredTransactions.value.forEach((t, index) => {
    const date = format(new Date(t.date), 'dd MMM yyyy')
    const refs = [t.guestSource, t.reference].filter(Boolean).join(' • ')
    const description = `${t.description || ''} ${t.guestSource || t.reference ? `(${refs})` : ''}`
    const rate = t.currency === 'USD' ? (Number(t.exchangeRate) || 0) : null
    const balance = Number(balances[index]) || 0
    const original = Number(t.amountOriginal) || 0
    const amountRWF = Number(t.amountRWF) || 0

    const isZebra = index % 2 === 1
    const rowText = isZebra ? textZebraStyle : textStyle
    const rowNum = isZebra ? numZebraStyle : numStyle
    let typeStyle = rowText
    if (t.type === 'income' || t.type === 'in') {
      typeStyle = isZebra ? incomeZebraStyle : incomeStyle
    } else if (t.type === 'expense' || t.type === 'out') {
      typeStyle = isZebra ? expenseZebraStyle : expenseStyle
    }

    rows.push([
      { v: date, t: 's', s: rowText },
      { v: description, t: 's', s: rowText },
      { v: t.category || '', t: 's', s: rowText },
      { v: t.type || '', t: 's', s: typeStyle },
      { v: original, t: 'n', s: rowNum },
      { v: t.currency || 'RWF', t: 's', s: rowText },
      { v: rate, t: rate === null ? 's' : 'n', s: rowNum },
      { v: amountRWF, t: 'n', s: rowNum },
      { v: balance, t: 'n', s: rowNum }
    ])
  })

  const worksheet = XLSX.utils.aoa_to_sheet(rows)
  worksheet['!cols'] = [
    { wch: 15 }, { wch: 45 }, { wch: 18 }, { wch: 10 }, { wch: 15 },
    { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 18 }
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Ledger')
  XLSX.writeFile(workbook, fileName)
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.stats-grid {
  margin-bottom: 2rem;
}

.tabs-container {
  margin-bottom: 1rem;
}

.currency-tabs {
  display: flex;
  gap: 0.5rem;
  background: #f1f5f9;
  padding: 0.25rem;
  border-radius: 0.75rem;
  width: fit-content;
}

.tab-btn {
  padding: 0.5rem 1.25rem;
  border-radius: 0.625rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.25rem;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.income { background: #dcfce7; color: #166534; }
.stat-icon.expense { background: #fee2e2; color: #991b1b; }
.stat-icon.balance { background: #eef2ff; color: #4f46e5; }

.stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
}

.table-actions {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  gap: 1rem;
}

.search-box {
  position: relative;
  flex: 1;
  max-width: 400px;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
}

.search-input {
  padding-left: 2.5rem;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th {
  text-align: left;
  padding: 1rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  color: var(--text-muted);
  border-bottom: 2px solid var(--border);
}

.data-table td {
  padding: 1rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
}

.description-cell {
  display: flex;
  flex-direction: column;
}

.desc-main {
  font-weight: 500;
}

.desc-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.category-badge {
  font-size: 0.75rem;
  background: #f1f5f9;
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  color: var(--text-main);
}

.amount-rwf {
  font-weight: 600;
}

.balance-cell {
  font-weight: 500;
  color: var(--secondary);
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.text-danger { color: var(--danger); }
</style>
