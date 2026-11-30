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
        v-for="tab in ['Weekly', 'Monthly', 'Profit & Loss', 'Balance Sheet', 'Inventory']" 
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
                <td class="text-income">{{ (w.income || 0).toLocaleString() }}</td>
                <td class="text-expense">{{ (w.expense || 0).toLocaleString() }}</td>
                <td :class="w.net >= 0 ? 'text-income' : 'text-expense'">
                  {{ (w.net || 0).toLocaleString() }} RWF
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
                  {{ (getCategoryMonthlyTotal(cat, m) || 0).toLocaleString() }}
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
          <div class="filters" style="display: flex; gap: 0.5rem; align-items: center">
            <select
              v-model="dateRange"
              class="input filter-select"
              style="height: 38px; border-radius: 0.5rem; border: 1px solid var(--border)"
            >
              <option value="all">All Time</option>
              <option value="1m">Last 1 Month</option>
              <option value="3m">Last 3 Months</option>
              <option value="6m">Last 6 Months</option>
              <option value="1y">Last 1 Year</option>
            </select>
            <button class="btn btn-primary" @click="exportProfitLoss">
              <Download :size="18" />
              Export to Excel
            </button>
          </div>
        </div>
        <div class="card pl-card">
          <div class="pl-section">
            <h3 class="text-income">Revenue (Income)</h3>
            <div v-for="cat in incomeCategories" :key="cat" class="pl-row">
              <span>{{ cat }}</span>
              <span>{{ (getCategoryTotal(cat) || 0).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Revenue</span>
              <span>{{ (totalIncome || 0).toLocaleString() }} RWF</span>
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
              <span>{{ (totalExpense || 0).toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-footer">
            <div class="pl-row net-profit" :class="{ 'loss': (totalIncome - totalExpense) < 0 }">
              <span>Net Profit / Loss</span>
              <span>{{ ((totalIncome || 0) - (totalExpense || 0)).toLocaleString() }} RWF</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Balance Sheet -->
      <div v-if="activeTab === 'Balance Sheet'" class="report-view">
        <div class="section-header">
          <h2>Balance Sheet Report</h2>
          <div class="filters" style="display: flex; gap: 0.5rem; align-items: center">
            <select
              v-model="dateRange"
              class="input filter-select"
              style="height: 38px; border-radius: 0.5rem; border: 1px solid var(--border)"
            >
              <option value="all">All Time</option>
              <option value="1m">Last 1 Month</option>
              <option value="3m">Last 3 Months</option>
              <option value="6m">Last 6 Months</option>
              <option value="1y">Last 1 Year</option>
            </select>
            <button class="btn btn-primary" @click="exportBalanceSheet">
              <Download :size="18" />
              Export to Excel
            </button>
          </div>
        </div>
        <div class="card pl-card">
          <div class="pl-section">
            <h3 class="text-income" style="border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; margin-bottom: 1rem">Assets</h3>
            <div class="pl-row">
              <span>Cash & Cash Equivalents (selected period)</span>
              <span>{{ (cashBalance || 0).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row">
              <span>Inventory Stock Value</span>
              <span>{{ (inventoryValue || 0).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Assets</span>
              <span>{{ (totalAssets || 0).toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-section">
            <h3 class="text-expense" style="border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; margin-bottom: 1rem">Liabilities</h3>
            <div class="pl-row">
              <span>Supplier Payables</span>
              <span>{{ (totalLiabilities || 0).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Liabilities</span>
              <span>{{ (totalLiabilities || 0).toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-section">
            <h3 style="color: #4f46e5; border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; margin-bottom: 1rem">Equity</h3>
            <div class="pl-row">
              <span>Retained Earnings (Net Profit/Loss for period)</span>
              <span :class="netProfit >= 0 ? 'text-income' : 'text-expense'">
                {{ (netProfit || 0).toLocaleString() }} RWF
              </span>
            </div>
            <div class="pl-row">
              <span>Owner's Capital & Retained Net Worth</span>
              <span>{{ (ownerCapital || 0).toLocaleString() }} RWF</span>
            </div>
            <div class="pl-row total">
              <span>Total Equity</span>
              <span>{{ (totalEquity || 0).toLocaleString() }} RWF</span>
            </div>
          </div>

          <div class="pl-footer">
            <div class="pl-row net-profit">
              <span>Total Liabilities & Equity</span>
              <span>{{ (totalLiabilitiesAndEquity || 0).toLocaleString() }} RWF</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Inventory Reports Sub-Tabs Wrapper -->
      <div v-if="activeTab === 'Inventory'" class="report-view">
        <div class="sub-tabs-container mb-6">
          <div class="sub-tabs">
            <button 
              class="sub-tab-btn" 
              :class="{ active: inventorySubTab === 'Valuation' }" 
              @click="inventorySubTab = 'Valuation'"
            >Inventory Valuation</button>
            <button 
              class="sub-tab-btn" 
              :class="{ active: inventorySubTab === 'Daily' }" 
              @click="inventorySubTab = 'Daily'"
            >Daily Inventory Report</button>
            <button 
              class="sub-tab-btn" 
              :class="{ active: inventorySubTab === 'Payables' }" 
              @click="inventorySubTab = 'Payables'"
            >Supplier Payables</button>
            <button 
              class="sub-tab-btn" 
              :class="{ active: inventorySubTab === 'Cycles' }" 
              @click="inventorySubTab = 'Cycles'"
            >Audit Cycles</button>
          </div>
        </div>

        <!-- 1. Inventory Valuation Tab -->
        <div v-if="inventorySubTab === 'Valuation'">
          <div class="section-header flex-col items-start gap-1">
            <h2>Inventory Valuation Overview</h2>
            <p class="text-muted text-sm">Comprehensive listing of historical costs, remaining asset values, and projected margins.</p>
          </div>

          <div class="currency-selector-wrapper mb-4">
            <div class="currency-tabs sm">
              <button 
                class="tab-btn" 
                :class="{ active: valuationCurrency === 'RWF' }" 
                @click="valuationCurrency = 'RWF'"
              >RWF Assets</button>
              <button 
                class="tab-btn" 
                :class="{ active: valuationCurrency === 'USD' }" 
                @click="valuationCurrency = 'USD'"
              >USD Assets</button>
            </div>
          </div>

          <div class="grid grid-cols-5 stats-grid mb-6">
            <div class="card stat-card">
              <div class="stat-icon primary"><DollarSign :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Historical Purchase</p>
                <h3>{{ formatAmount(activeValuations.historicalPurchaseValue, valuationCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon success"><DollarSign :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Current Stock Value</p>
                <h3>{{ formatAmount(activeValuations.currentStockValue, valuationCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon info"><TrendingUp :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Expected Sales</p>
                <h3>{{ formatAmount(activeValuations.expectedSalesValue, valuationCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon success"><TrendingUp :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Expected Profit</p>
                <h3>{{ formatAmount(activeValuations.expectedProfit, valuationCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon danger"><TrendingDown :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Sold Stock Cost</p>
                <h3>{{ formatAmount(activeValuations.soldStockCost, valuationCurrency) }}</h3>
              </div>
            </div>
          </div>

          <div class="card table-card overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Stock Qty</th>
                  <th>Buy Price</th>
                  <th>Sell Price</th>
                  <th>Hist. Purchase</th>
                  <th>Current Value</th>
                  <th>Exp. Sales</th>
                  <th>Exp. Profit</th>
                  <th>Sold Cost</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in paginatedValuationProducts" :key="p.id">
                  <td>
                    <div class="product-cell">
                      <span class="product-name">{{ p.name }}</span>
                      <span class="product-sub">{{ p.category }} • {{ p.supplier || 'No Supplier' }}</span>
                    </div>
                  </td>
                  <td><strong class="text-main">{{ p.currentStock || 0 }}</strong></td>
                  <td>{{ (p.unitBuyPrice || 0).toLocaleString() }}</td>
                  <td>{{ (p.unitSellPrice || 0).toLocaleString() }}</td>
                  <td class="text-primary font-semibold">{{ getProductValuation(p).historicalPurchaseValue.toLocaleString() }}</td>
                  <td class="text-success font-semibold">{{ getProductValuation(p).currentStockValue.toLocaleString() }}</td>
                  <td>{{ getProductValuation(p).expectedSalesValue.toLocaleString() }}</td>
                  <td class="text-success font-semibold">{{ getProductValuation(p).expectedProfit.toLocaleString() }}</td>
                  <td class="text-danger font-semibold">{{ getProductValuation(p).soldStockCost.toLocaleString() }}</td>
                </tr>
                <tr v-if="filteredValuationProducts.length === 0">
                  <td colspan="9" class="empty-state">No products registered under this currency.</td>
                </tr>
              </tbody>
            </table>
            <PaginationControls
              v-model:currentPage="valuationPage"
              :totalItems="filteredValuationProducts.length"
              :itemsPerPage="itemsPerPage"
            />
          </div>
        </div>

        <!-- 2. Daily Inventory Report Tab -->
        <div v-if="inventorySubTab === 'Daily'">
          <div class="section-header">
            <div class="flex-col items-start gap-1">
              <h2>Daily Stock Summary</h2>
              <p class="text-muted text-sm">Calculates daily valuation changes by winding back movements dynamically.</p>
            </div>
            <div class="flex items-center gap-4">
              <input type="date" v-model="reportDate" class="input date-input" />
              <select v-model="dailyCurrency" class="input currency-select w-32">
                <option value="RWF">RWF</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-5 stats-grid mb-6">
            <div class="card stat-card">
              <div class="stat-icon primary"><Package :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Opening Stock Value</p>
                <h3>{{ formatAmount(dailyInventoryStats.openingStockValue, dailyCurrency) }} {{ dailyCurrency }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon success"><TrendingUp :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Added Stock Today</p>
                <h3 class="text-income">+{{ formatAmount(dailyInventoryStats.addedStockToday, dailyCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon danger"><TrendingDown :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Sold Stock Today</p>
                <h3 class="text-expense">-{{ formatAmount(dailyInventoryStats.soldStockToday, dailyCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon danger"><TrendingDown :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Wastage Today</p>
                <h3 class="text-expense">-{{ formatAmount(dailyInventoryStats.wastageToday, dailyCurrency) }}</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon primary"><Package :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Closing Stock Value</p>
                <h3>{{ formatAmount(dailyInventoryStats.closingStockValue, dailyCurrency) }} {{ dailyCurrency }}</h3>
              </div>
            </div>
          </div>

          <div class="card table-card">
            <div class="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
              <span class="font-bold text-sm text-main">Record of Stock Movements on {{ formatDateString(reportDate) }}</span>
            </div>
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Product</th>
                  <th>Movement Type</th>
                  <th>Quantity</th>
                  <th>Cost Value</th>
                  <th>Note / Reason</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in paginatedDailyMovements" :key="m.id">
                  <td class="text-xs text-muted font-semibold">{{ formatTime(m.date) }}</td>
                  <td><strong class="text-main">{{ products.find(p => p.id === m.productId)?.name || 'Unknown Product' }}</strong></td>
                  <td>
                    <span :class="['badge', getMovementBadgeClass(m.type)]">
                      {{ m.type }}
                    </span>
                  </td>
                  <td><strong>{{ m.quantity || 0 }}</strong></td>
                  <td class="font-semibold">{{ ((m.quantity || 0) * (m.buyPrice || products.find(p => p.id === m.productId)?.unitBuyPrice || 0)).toLocaleString() }} {{ dailyCurrency }}</td>
                  <td class="italic text-xs text-muted">{{ m.reason || 'No description' }}</td>
                </tr>
                <tr v-if="dailyMovementsList.length === 0">
                  <td colspan="6" class="empty-state">No stock movements logged on this day.</td>
                </tr>
              </tbody>
            </table>
            <PaginationControls
              v-model:currentPage="movementsPage"
              :totalItems="dailyMovementsList.length"
              :itemsPerPage="itemsPerPage"
            />
          </div>
        </div>

        <!-- 3. Supplier Payables Tab -->
        <div v-if="inventorySubTab === 'Payables'">
          <div class="section-header flex-col items-start gap-1">
            <h2>Supplier Payables Report</h2>
            <p class="text-muted text-sm">Summarizes outstanding balance of debts, bills received, and vendor invoicing.</p>
          </div>

          <div class="grid grid-cols-3 stats-grid mb-6">
            <div class="card stat-card border-danger">
              <div class="stat-icon danger"><TrendingDown :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Outstanding Balance (Debt)</p>
                <h3 class="text-danger">{{ totalDebt.toLocaleString() }} RWF</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon success"><TrendingUp :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Total Paid Suppliers</p>
                <h3>{{ totalPaid.toLocaleString() }} RWF</h3>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon primary"><DollarSign :size="20" /></div>
              <div class="stat-data">
                <p class="stat-label">Total Invoiced Amount</p>
                <h3>{{ totalInvoiced.toLocaleString() }} RWF</h3>
              </div>
            </div>
          </div>

          <div class="card table-card overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Supplier Name</th>
                  <th>Product Bill Reference</th>
                  <th>Total Bill</th>
                  <th>Amount Paid</th>
                  <th>Outstanding Balance</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in paginatedPayables" :key="p.id">
                  <td><strong>{{ p.supplier }}</strong></td>
                  <td><span class="category-badge">{{ p.productName || 'Stock Intake' }}</span></td>
                  <td class="font-semibold">{{ p.totalAmount.toLocaleString() }} RWF</td>
                  <td class="text-success font-semibold">{{ p.amountPaid.toLocaleString() }} RWF</td>
                  <td class="text-danger font-semibold">{{ p.balance.toLocaleString() }} RWF</td>
                  <td>{{ formatDateString(p.dueDate) }}</td>
                  <td>
                    <span :class="['badge', getStatusBadgeClass(p.status)]">
                      {{ p.status }}
                    </span>
                  </td>
                </tr>
                <tr v-if="payables.length === 0">
                  <td colspan="7" class="empty-state">No supplier payable bills registered.</td>
                </tr>
              </tbody>
            </table>
            <PaginationControls
              v-model:currentPage="payablesPage"
              :totalItems="payables.length"
              :itemsPerPage="itemsPerPage"
            />
          </div>
        </div>

        <!-- 4. Audit Cycles Tab -->
        <div v-if="inventorySubTab === 'Cycles'">
          <div class="section-header">
            <div>
              <h2>Inventory Audit Cycles</h2>
              <p class="text-muted text-sm">Historical stock reconciliation and sales performance.</p>
            </div>
          </div>
          
          <div class="cycle-grid">
            <div v-for="c in paginatedCycles" :key="c.id" class="card cycle-report-card">
              <div class="cycle-report-header">
                <div class="period">
                  <Calendar :size="16" />
                  <span>{{ formatDateRange(c.startDate, c.endDate) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span :class="['badge', c.status === 'Open' ? 'badge-success' : 'badge-neutral']">
                    {{ c.status }}
                  </span>
                  <button 
                    v-if="authStore.isManager && c.status === 'Closed'"
                    class="btn-delete-report" 
                    title="Delete Report"
                    @click="deleteCycle(c.id)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </div>
              </div>
              
              <div class="cycle-report-stats" v-if="c.report">
                <div class="report-stat">
                  <span class="label">Sales</span>
                  <span class="value">{{ (c.report.totalSales || 0).toLocaleString() }} RWF</span>
                </div>
                <div class="report-stat">
                  <span class="label">Profit</span>
                  <span class="value text-income">{{ (c.report.totalProfit || 0).toLocaleString() }} RWF</span>
                </div>
                <div class="report-stat">
                  <span class="label">Stock Diff</span>
                  <span :class="['value', c.report.stockDiffCount < 0 ? 'text-expense' : 'text-income']">
                    {{ c.report.stockDiffCount > 0 ? '+' : '' }}{{ c.report.stockDiffCount }}
                  </span>
                </div>
                <div class="report-stat">
                  <span class="label">Audits</span>
                  <span class="value">{{ c.report.auditCount }} items</span>
                </div>
              </div>
              <div class="empty-report" v-else>
                No report generated yet for this cycle.
              </div>
            </div>
            <div v-if="cycles.length === 0" class="empty-text">No audit cycles found.</div>
          </div>
          <PaginationControls
            v-model:currentPage="cyclesPage"
            :totalItems="cycles.length"
            :itemsPerPage="cyclesPerPage"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useTransactions } from '../composables/useTransactions'
import { useCycles } from '../composables/useCycles'
import { useInventory } from '../composables/useInventory'
import { useInventoryStore } from '../stores/inventory'
import { usePayables } from '../composables/usePayables'
import PaginationControls from '../components/PaginationControls.vue'
import { useAuthStore } from '../stores/auth'
import { Calendar, Trash2, DollarSign, TrendingUp, TrendingDown, Package, Download } from 'lucide-vue-next'
import * as XLSX from 'xlsx-js-style'
import { format, startOfWeek, endOfWeek, getWeek, parseISO } from 'date-fns'

const { transactions, stats, fetchTransactions } = useTransactions()
const { cycles, fetchCycles, deleteCycle } = useCycles()
const { products, activeProducts, valuations, getProductValuation, fetchProducts } = useInventory()
const { payables, fetchPayables, totalDebt, totalPaid, totalInvoiced } = usePayables()
const inventoryStore = useInventoryStore()
const authStore = useAuthStore()

const activeTab = ref('Weekly')
const inventorySubTab = ref('Valuation')
const selectedMonth = ref(format(new Date(), 'MMMM yyyy'))
const dateRange = ref('all')

// Valuation Currency tab
const valuationCurrency = ref('RWF')

// Daily inventory report states
const reportDate = ref(format(new Date(), 'yyyy-MM-dd'))
const dailyCurrency = ref('RWF')

const categories = [
  'Accommodation', 'Food & Beverage', 'Transport', 'Salaries', 
  'Utilities', 'Maintenance', 'Supplies', 'Marketing', 'Taxes', 'Other'
]

const incomeCategories = ['Accommodation', 'Food & Beverage', 'Other']
const expenseCategories = ['Transport', 'Salaries', 'Utilities', 'Maintenance', 'Supplies', 'Marketing', 'Taxes']

let unsubTx = null
let unsubCycles = null
let unsubscribeProducts = null
let unsubscribePayables = null

onMounted(() => {
  unsubTx = fetchTransactions()
  unsubCycles = fetchCycles()
  unsubscribeProducts = fetchProducts()
  unsubscribePayables = fetchPayables()
})

onBeforeUnmount(() => {
  if (unsubTx) unsubTx()
  if (unsubCycles) unsubCycles()
  if (unsubscribeProducts) unsubscribeProducts()
  if (unsubscribePayables) unsubscribePayables()
})

watch(() => authStore.currentPropertyId, () => {
  if (unsubTx) unsubTx()
  if (unsubCycles) unsubCycles()
  if (unsubscribeProducts) unsubscribeProducts()
  if (unsubscribePayables) unsubscribePayables()
  
  unsubTx = fetchTransactions()
  unsubCycles = fetchCycles()
  unsubscribeProducts = fetchProducts()
  unsubscribePayables = fetchPayables()
})

// Sub-Tab 1: Valuation List computed data
const filteredValuationProducts = computed(() => {
  return activeProducts.value.filter(p => p.currency === valuationCurrency.value)
})


const activeValuations = computed(() => {
  return valuations.value[valuationCurrency.value] || { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
})

// Sub-Tab 2: Daily Report wind-back algorithms
const dailyInventoryStats = computed(() => {
  const selectedDateObj = parseISO(reportDate.value)
  const currency = dailyCurrency.value
  
  const dayStart = new Date(selectedDateObj)
  dayStart.setHours(0,0,0,0)
  const dayEnd = new Date(selectedDateObj)
  dayEnd.setHours(23,59,59,999)

  const allBatches = inventoryStore.batches
  const allMovements = inventoryStore.movements
  const allSales = inventoryStore.sales

  // 1. Calculate Current Stock Value today for the selected currency
  let currentValuationToday = 0
  allBatches.forEach(b => {
    const p = products.value.find(prod => prod.id === b.productId)
    if (p && p.currency === currency) {
      currentValuationToday += (b.remainingQuantity || 0) * (b.unitBuyPrice || 0)
    }
  })
  // Fallback for products with no batches
  products.value.forEach(p => {
    if (p.currency === currency) {
      const hasBatches = allBatches.some(b => b.productId === p.id)
      if (!hasBatches) {
        currentValuationToday += (p.currentStock || 0) * (p.unitBuyPrice || 0)
      }
    }
  })

  // 2. Wind back movements after selected day's end to get Closing Stock Value
  let closingStockValue = currentValuationToday
  allMovements.forEach(m => {
    const mDate = m.date ? new Date(m.date) : null
    if (!mDate || mDate <= dayEnd) return // only movements after selected day's end

    const p = products.value.find(prod => prod.id === m.productId)
    if (!p || p.currency !== currency) return

    const buyPrice = m.buyPrice || p.unitBuyPrice || 0
    const costValue = (m.quantity || 0) * buyPrice

    if (['INTAKE', 'AUDIT_INCREASE', 'RETURN'].includes(m.type)) {
      closingStockValue -= costValue
    } else if (['SALE', 'AUDIT_DECREASE', 'WASTAGE', 'EXPIRED', 'TRANSFER', 'PRODUCT_DELETED'].includes(m.type)) {
      closingStockValue += costValue
    }
  })

  // 3. Calculate metrics specifically ON the selected day
  let addedStockToday = 0
  let soldStockToday = 0
  let wastageToday = 0

  allMovements.forEach(m => {
    const mDate = m.date ? new Date(m.date) : null
    if (!mDate || mDate < dayStart || mDate > dayEnd) return

    const p = products.value.find(prod => prod.id === m.productId)
    if (!p || p.currency !== currency) return

    const buyPrice = m.buyPrice || p.unitBuyPrice || 0
    const costValue = (m.quantity || 0) * buyPrice

    if (m.type === 'INTAKE') {
      addedStockToday += costValue
    } else if (['WASTAGE', 'EXPIRED', 'TRANSFER', 'PRODUCT_DELETED'].includes(m.type)) {
      wastageToday += costValue
    }
  })

  // Calculate sold stock today from sales
  allSales.forEach(s => {
    const sDate = s.date ? new Date(s.date) : null
    if (!sDate || sDate < dayStart || sDate > dayEnd) return
    if (s.currency !== currency) return

    soldStockToday += (s.totalCost || 0)
  })

  // 4. Calculate Opening Stock Value
  const openingStockValue = closingStockValue - addedStockToday + soldStockToday + wastageToday

  return {
    openingStockValue: Math.max(0, openingStockValue),
    addedStockToday,
    soldStockToday,
    wastageToday,
    closingStockValue: Math.max(0, closingStockValue)
  }
})

// Movements list recorded strictly on the selected date
const dailyMovementsList = computed(() => {
  const selectedDateObj = parseISO(reportDate.value)
  
  const dayStart = new Date(selectedDateObj)
  dayStart.setHours(0,0,0,0)
  const dayEnd = new Date(selectedDateObj)
  dayEnd.setHours(23,59,59,999)

  return inventoryStore.movements.filter(m => {
    const mDate = m.date ? new Date(m.date) : null
    if (!mDate || mDate < dayStart || mDate > dayEnd) return false
    
    // Filter product currency to match daily Currency
    const p = products.value.find(prod => prod.id === m.productId)
    return p && p.currency === dailyCurrency.value
  })
})

const getMovementBadgeClass = (type) => {
  if (['INTAKE', 'AUDIT_INCREASE', 'RETURN'].includes(type)) return 'badge-success'
  return 'badge-neutral'
}

const getStatusBadgeClass = (status) => {
  if (status === 'PAID') return 'badge-success'
  if (status === 'PARTIAL') return 'badge-warning'
  return 'badge-neutral'
}

const formatDateRange = (start, end) => {
  if (!start) return 'N/A'
  const fmt = 'MMM dd, yyyy'
  return `${format(start, fmt)} - ${end ? format(end, fmt) : 'Present'}`
}

const formatDateString = (dateStr) => {
  if (!dateStr) return ''
  try {
    return format(new Date(dateStr), 'MMMM dd, yyyy')
  } catch (e) {
    return dateStr
  }
}

const formatTime = (date) => {
  if (!date) return ''
  try {
    return format(new Date(date), 'HH:mm')
  } catch (e) {
    return ''
  }
}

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
        net: 0,
        range: `${format(startOfWeek(t.date), 'dd MMM')} - ${format(endOfWeek(t.date), 'dd MMM')}` 
      }
    }
    const amount = Number(t.amountRWF) || 0
    if (t.type === 'income') weeks[w].income += amount
    else weeks[w].expense += amount
    weeks[w].net = weeks[w].income - weeks[w].expense
  })
  return Object.values(weeks).sort((a, b) => b.week - a.week)
})

const getCategoryMonthlyTotal = (category, monthYear) => {
  return transactions.value
    .filter(t => t.category === category && format(t.date, 'MMMM yyyy') === monthYear)
    .reduce((sum, t) => sum + (Number(t.amountRWF) || 0), 0)
}

// ---------- Period filter (P&L and Balance Sheet) ----------
const startDate = computed(() => {
  let date = null
  if (dateRange.value === '1m') {
    date = new Date()
    date.setMonth(date.getMonth() - 1)
  } else if (dateRange.value === '3m') {
    date = new Date()
    date.setMonth(date.getMonth() - 3)
  } else if (dateRange.value === '6m') {
    date = new Date()
    date.setMonth(date.getMonth() - 6)
  } else if (dateRange.value === '1y') {
    date = new Date()
    date.setFullYear(date.getFullYear() - 1)
  }
  return date
})

const filteredTransactions = computed(() => {
  const start = startDate.value
  if (!start) return transactions.value
  return transactions.value.filter(t => t.date >= start)
})

const getCategoryTotal = (category) => {
  return filteredTransactions.value
    .filter(t => t.category === category)
    .reduce((sum, t) => sum + (Number(t.amountRWF) || 0), 0)
}

const totalIncome = computed(() => filteredTransactions.value.filter(t => t.type === 'income').reduce((sum, t) => sum + (Number(t.amountRWF) || 0), 0))
const totalExpense = computed(() => filteredTransactions.value.filter(t => t.type === 'expense').reduce((sum, t) => sum + (Number(t.amountRWF) || 0), 0))

// ---------- Balance Sheet ----------
const cashBalance = computed(() => filteredTransactions.value.reduce((sum, t) => sum + (Number(t.inRWF) - Number(t.outRWF)), 0))
const inventoryValue = computed(() => valuations.value.RWF?.currentStockValue || 0)
const totalAssets = computed(() => cashBalance.value + inventoryValue.value)
const totalLiabilities = computed(() => totalDebt.value || 0)
const netProfit = computed(() => totalIncome.value - totalExpense.value)
const totalEquity = computed(() => totalAssets.value - totalLiabilities.value)
const ownerCapital = computed(() => totalEquity.value - netProfit.value)
const totalLiabilitiesAndEquity = computed(() => totalLiabilities.value + totalEquity.value)

// ---------- Excel exports ----------
const rangeLabel = () => {
  if (dateRange.value === 'all') return 'All Time'
  if (dateRange.value === '1m') return 'Last 1 Month'
  if (dateRange.value === '3m') return 'Last 3 Months'
  if (dateRange.value === '6m') return 'Last 6 Months'
  return 'Last 1 Year'
}

const fullBorder = (rgb) => ({
  top: { style: 'thin', color: { rgb } },
  bottom: { style: 'thin', color: { rgb } },
  left: { style: 'thin', color: { rgb } },
  right: { style: 'thin', color: { rgb } }
})

// Shared sheet styles for the financial statements
const reportStyles = () => {
  const rowBorder = fullBorder('F3F4F6')
  const baseFont = { name: 'Segoe UI', sz: 10, color: { rgb: '374151' } }
  const zebraFill = { fgColor: { rgb: 'F9FAFB' } }
  const header = {
    font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '312E81' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: fullBorder('D1D5DB')
  }
  const totalBorder = {
    top: { style: 'thin', color: { rgb: '1E1B4B' } },
    bottom: { style: 'thin', color: { rgb: '1E1B4B' } }
  }
  return {
    title: { font: { name: 'Segoe UI', sz: 16, bold: true, color: { rgb: '1E1B4B' } } },
    subtitle: { font: { name: 'Segoe UI', sz: 11, italic: true, color: { rgb: '4B5563' } } },
    section: { font: { name: 'Segoe UI', sz: 12, bold: true, color: { rgb: '111827' } } },
    header,
    headerRight: { ...header, alignment: { horizontal: 'right', vertical: 'center' } },
    text: { font: baseFont, alignment: { horizontal: 'left', vertical: 'center' }, border: rowBorder },
    textZebra: { font: baseFont, fill: zebraFill, alignment: { horizontal: 'left', vertical: 'center' }, border: rowBorder },
    num: { font: baseFont, alignment: { horizontal: 'right', vertical: 'center' }, border: rowBorder },
    numZebra: { font: baseFont, fill: zebraFill, alignment: { horizontal: 'right', vertical: 'center' }, border: rowBorder },
    totalLabel: { font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: '111827' } }, border: totalBorder },
    totalValue: {
      font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: '1E1B4B' } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: totalBorder
    }
  }
}

const reportHeaderRows = (rows, st, propertyName, title) => {
  rows.push([{ v: propertyName, t: 's', s: st.title }])
  rows.push([{ v: title, t: 's', s: st.title }])
  rows.push([{ v: `Generated on ${format(new Date(), 'dd MMMM yyyy, HH:mm')}`, t: 's', s: st.subtitle }])
  rows.push([{ v: `Filter Range: ${rangeLabel()}`, t: 's', s: st.subtitle }])
  rows.push([])
}

const exportProfitLoss = () => {
  const propertyName = authStore.currentProperty?.name || 'Property'
  const dateStr = format(new Date(), 'dd-MMM-yyyy')
  const fileName = `${propertyName.replace(/\s+/g, '_')}_Income_Statement_${dateStr}.xlsx`
  const st = reportStyles()
  const rows = []

  const netStyle = {
    font: { name: 'Segoe UI', sz: 12, bold: true, color: { rgb: '15803D' } },
    fill: { fgColor: { rgb: 'DCFCE7' } },
    border: {
      top: { style: 'thin', color: { rgb: '15803D' } },
      bottom: { style: 'double', color: { rgb: '15803D' } },
      left: { style: 'thin', color: { rgb: 'DCFCE7' } },
      right: { style: 'thin', color: { rgb: 'DCFCE7' } }
    }
  }
  const netValueStyle = { ...netStyle, alignment: { horizontal: 'right', vertical: 'center' } }

  reportHeaderRows(rows, st, propertyName, 'Profit & Loss (Income) Statement')

  rows.push([{ v: 'Revenue (Income)', t: 's', s: st.section }])
  rows.push([{ v: 'Category', t: 's', s: st.header }, { v: 'Amount (RWF)', t: 's', s: st.headerRight }])
  incomeCategories.forEach((cat, i) => {
    const amount = getCategoryTotal(cat) || 0
    const zebra = i % 2 === 1
    rows.push([{ v: cat, t: 's', s: zebra ? st.textZebra : st.text }, { v: amount, t: 'n', s: zebra ? st.numZebra : st.num }])
  })
  rows.push([{ v: 'Total Revenue', t: 's', s: st.totalLabel }, { v: totalIncome.value, t: 'n', s: st.totalValue }])
  rows.push([])

  rows.push([{ v: 'Operating Expenses', t: 's', s: st.section }])
  rows.push([{ v: 'Category', t: 's', s: st.header }, { v: 'Amount (RWF)', t: 's', s: st.headerRight }])
  expenseCategories.forEach((cat, i) => {
    const amount = getCategoryTotal(cat) || 0
    const zebra = i % 2 === 1
    rows.push([{ v: cat, t: 's', s: zebra ? st.textZebra : st.text }, { v: amount, t: 'n', s: zebra ? st.numZebra : st.num }])
  })
  rows.push([{ v: 'Total Expenses', t: 's', s: st.totalLabel }, { v: totalExpense.value, t: 'n', s: st.totalValue }])
  rows.push([])

  // Net result turns red when it is a loss
  const net = totalIncome.value - totalExpense.value
  const isLoss = net < 0
  const lossOverride = (style) => ({
    ...style,
    font: { ...style.font, color: { rgb: 'B91C1C' } },
    fill: { fgColor: { rgb: 'FEE2E2' } },
    border: {
      ...style.border,
      top: { style: 'thin', color: { rgb: 'B91C1C' } },
      bottom: { style: 'double', color: { rgb: 'B91C1C' } }
    }
  })
  rows.push([
    { v: 'Net Profit / Loss', t: 's', s: isLoss ? lossOverride(netStyle) : netStyle },
    { v: net, t: 'n', s: isLoss ? lossOverride(netValueStyle) : netValueStyle }
  ])

  const worksheet = XLSX.utils.aoa_to_sheet(rows)
  worksheet['!cols'] = [{ wch: 32 }, { wch: 18 }]
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Profit & Loss')
  XLSX.writeFile(workbook, fileName)
}

const exportBalanceSheet = () => {
  const propertyName = authStore.currentProperty?.name || 'Property'
  const dateStr = format(new Date(), 'dd-MMM-yyyy')
  const fileName = `${propertyName.replace(/\s+/g, '_')}_Balance_Sheet_${dateStr}.xlsx`
  const st = reportStyles()
  const rows = []

  reportHeaderRows(rows, st, propertyName, 'Balance Sheet Report')

  rows.push([{ v: 'Assets', t: 's', s: st.section }])
  rows.push([{ v: 'Asset Description', t: 's', s: st.header }, { v: 'Value (RWF)', t: 's', s: st.headerRight }])
  rows.push([{ v: 'Cash & Cash Equivalents (selected period)', t: 's', s: st.text }, { v: cashBalance.value, t: 'n', s: st.num }])
  rows.push([{ v: 'Inventory Stock Value', t: 's', s: st.textZebra }, { v: inventoryValue.value, t: 'n', s: st.numZebra }])
  rows.push([{ v: 'Total Assets', t: 's', s: st.totalLabel }, { v: totalAssets.value, t: 'n', s: st.totalValue }])
  rows.push([])

  rows.push([{ v: 'Liabilities', t: 's', s: st.section }])
  rows.push([{ v: 'Liability Description', t: 's', s: st.header }, { v: 'Amount (RWF)', t: 's', s: st.headerRight }])
  rows.push([{ v: 'Supplier Payables', t: 's', s: st.text }, { v: totalLiabilities.value, t: 'n', s: st.num }])
  rows.push([{ v: 'Total Liabilities', t: 's', s: st.totalLabel }, { v: totalLiabilities.value, t: 'n', s: st.totalValue }])
  rows.push([])

  rows.push([{ v: 'Equity', t: 's', s: st.section }])
  rows.push([{ v: 'Equity Component', t: 's', s: st.header }, { v: 'Amount (RWF)', t: 's', s: st.headerRight }])
  rows.push([{ v: 'Retained Earnings (Net Profit/Loss for period)', t: 's', s: st.text }, { v: netProfit.value, t: 'n', s: st.num }])
  rows.push([{ v: "Owner's Capital & Retained Net Worth", t: 's', s: st.textZebra }, { v: ownerCapital.value, t: 'n', s: st.numZebra }])
  rows.push([{ v: 'Total Equity', t: 's', s: st.totalLabel }, { v: totalEquity.value, t: 'n', s: st.totalValue }])
  rows.push([])

  const grandTotal = {
    font: { name: 'Segoe UI', sz: 12, bold: true, color: { rgb: '312E81' } },
    fill: { fgColor: { rgb: 'EEF2FF' } },
    border: {
      top: { style: 'thin', color: { rgb: '312E81' } },
      bottom: { style: 'double', color: { rgb: '312E81' } },
      left: { style: 'thin', color: { rgb: 'EEF2FF' } },
      right: { style: 'thin', color: { rgb: 'EEF2FF' } }
    }
  }
  rows.push([
    { v: 'Total Liabilities & Equity', t: 's', s: grandTotal },
    { v: totalLiabilitiesAndEquity.value, t: 'n', s: { ...grandTotal, alignment: { horizontal: 'right', vertical: 'center' } } }
  ])

  const worksheet = XLSX.utils.aoa_to_sheet(rows)
  worksheet['!cols'] = [{ wch: 45 }, { wch: 18 }]
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Balance Sheet')
  XLSX.writeFile(workbook, fileName)
}


// ---------- Pagination for the inventory report lists ----------
const itemsPerPage = 15
const cyclesPerPage = 6
const valuationPage = ref(1)
const movementsPage = ref(1)
const payablesPage = ref(1)
const cyclesPage = ref(1)

const pageSlice = (list, page, size) => list.slice((page - 1) * size, page * size)

const paginatedValuationProducts = computed(() => pageSlice(filteredValuationProducts.value, valuationPage.value, itemsPerPage))
const paginatedDailyMovements = computed(() => pageSlice(dailyMovementsList.value, movementsPage.value, itemsPerPage))
const paginatedPayables = computed(() => pageSlice(payables.value, payablesPage.value, itemsPerPage))
const paginatedCycles = computed(() => pageSlice(cycles.value, cyclesPage.value, cyclesPerPage))

// Back to page 1 whenever the filter behind a list changes
watch(valuationCurrency, () => { valuationPage.value = 1 })
watch([reportDate, dailyCurrency], () => { movementsPage.value = 1 })
watch(() => authStore.currentPropertyId, () => {
  valuationPage.value = 1
  movementsPage.value = 1
  payablesPage.value = 1
  cyclesPage.value = 1
})

// Stay on a valid page if a list shrinks (e.g. a cycle is deleted)
const clampPage = (pageRef, total, size) => {
  const last = Math.max(1, Math.ceil(total / size))
  if (pageRef.value > last) pageRef.value = last
}
watch(() => filteredValuationProducts.value.length, (n) => clampPage(valuationPage, n, itemsPerPage))
watch(() => dailyMovementsList.value.length, (n) => clampPage(movementsPage, n, itemsPerPage))
watch(() => payables.value.length, (n) => clampPage(payablesPage, n, itemsPerPage))
watch(() => cycles.value.length, (n) => clampPage(cyclesPage, n, cyclesPerPage))

// Card amounts: whole numbers for RWF, cents for other currencies
const formatAmount = (value, currency = 'RWF') => {
  const digits = currency === 'RWF' ? 0 : 2
  return Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: digits })
}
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

.sub-tabs-container {
  display: flex;
  background: #f8fafc;
  padding: 0.35rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  width: fit-content;
}

.sub-tabs {
  display: flex;
  gap: 0.25rem;
}

.sub-tab-btn {
  padding: 0.4rem 1rem;
  border-radius: 0.375rem;
  font-size: 0.8rem;
  font-weight: 600;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.sub-tab-btn:hover { background: #e2e8f0; }
.sub-tab-btn.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 1rem; border-bottom: 2px solid var(--border); font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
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

/* Summary cards: equal widths with set column counts so no card gets squeezed
   (5 in a row on wide screens, 3 + 2 on laptops, 2 on tablets, 1 on phones) */
.stats-grid { 
  display: grid; 
  grid-template-columns: repeat(5, minmax(0, 1fr)); 
  gap: 1rem; 
  margin-bottom: 2rem; 
}
.stats-grid.grid-cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (max-width: 1700px) {
  .stats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@media (max-width: 1100px) {
  .stats-grid,
  .stats-grid.grid-cols-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 640px) {
  .stats-grid,
  .stats-grid.grid-cols-3 { grid-template-columns: 1fr; }
}

.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1rem; min-width: 0; }
.stat-data { min-width: 0; }
.stat-data .stat-label { line-height: 1.3; margin-bottom: 0.25rem; }
/* Keep each amount on one line; never split a number in the middle */
.stat-data h3 {
  margin-bottom: 0;
  font-size: 1.2rem;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.stat-card.border-danger {
  border-left: 4px solid var(--danger);
}
.stat-icon { width: 38px; height: 38px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-icon.primary { background: #eef2ff; color: #4338ca; }
.stat-icon.success { background: #dcfce7; color: #15803d; }
.stat-icon.info { background: #e0f2fe; color: #0369a1; }
.stat-icon.danger { background: #fee2e2; color: #ef4444; }

.currency-tabs.sm {
  background: #f1f5f9;
  padding: 0.2rem;
  border-radius: 0.5rem;
}

/* Currency switcher (RWF / USD) - same look as the Inventory page tabs */
.currency-tabs {
  display: flex;
  gap: 0.25rem;
  width: fit-content;
}

.tab-btn {
  padding: 0.5rem 1.25rem;
  border-radius: 0.375rem;
  border: none;
  background: none;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn:hover { background: #e2e8f0; }

.tab-btn.active {
  background: white;
  color: var(--primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.currency-tabs.sm .tab-btn {
  padding: 0.35rem 0.85rem;
  font-size: 0.75rem;
}

.product-cell { display: flex; flex-direction: column; }
.product-name { font-weight: 600; color: var(--text-main); }
.product-sub { font-size: 0.7rem; color: var(--text-muted); }

.date-input {
  height: 38px;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}

.currency-select {
  height: 38px;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}

.cycle-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.5rem; margin-top: 1rem; }
.cycle-report-card { padding: 1.5rem; border: 1px solid var(--border); transition: transform 0.2s; }
.cycle-report-card:hover { transform: translateY(-4px); }
.cycle-report-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; }
.period { display: flex; align-items: center; gap: 0.5rem; font-weight: 600; font-size: 0.875rem; color: var(--text-main); }
.cycle-report-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.report-stat { display: flex; flex-direction: column; gap: 0.25rem; }
.report-stat .label { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
.report-stat .value { font-weight: 700; font-size: 1rem; }
.empty-report { text-align: center; padding: 2rem; color: var(--text-muted); font-style: italic; font-size: 0.875rem; background: #f8fafc; border-radius: 0.5rem; }
.badge { padding: 0.25rem 0.6rem; border-radius: 2rem; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }
.badge-success { background: #dcfce7; color: #15803d; }
.badge-warning { background: #fef3c7; color: #b45309; }
.badge-neutral { background: #f1f5f9; color: #64748b; }
.text-sm { font-size: 0.875rem; }
.flex { display: flex; }
.flex-col { display: flex; flex-direction: column; }
.items-start { align-items: flex-start; }
.items-center { align-items: center; }
.gap-1 { gap: 0.25rem; }
.gap-2 { gap: 0.5rem; }
.gap-4 { gap: 1rem; }
.w-32 { width: 8rem; }
.font-semibold { font-weight: 600; }
.font-bold { font-weight: 700; }
.italic { font-style: italic; }
.text-xs { font-size: 0.75rem; }
.text-main { color: var(--text-main); }
.mb-6 { margin-bottom: 1.5rem; }
.mt-6 { margin-top: 1.5rem; }
.overflow-x-auto { overflow-x: auto; }
.btn-delete-report { 
  background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0.4rem; border-radius: 0.5rem; transition: all 0.2s;
  display: flex; align-items: center; justify-content: center;
}
.btn-delete-report:hover { 
  background: #fee2e2; color: #ef4444; 
}
.empty-state { text-align: center; padding: 3rem; color: var(--text-muted); }
.empty-text { text-align: center; color: var(--text-muted); padding: 2rem; }
</style>
