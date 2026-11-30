<template>
  <Teleport to="body">
    <div class="receipt-modal" @click.self="$emit('close')">
      <div class="receipt-card">
        <div class="receipt-content" id="receipt-print-area">
          <div class="receipt-header">
            <h1 class="business-name">{{ businessName }}</h1>
            <p class="receipt-title">OFFICIAL RECEIPT</p>
            <div class="receipt-meta">
              <p><strong>Receipt #:</strong> {{ receipt.receiptNumber }}</p>
              <p><strong>Date:</strong> {{ formatDate(receipt.date) }}</p>
            </div>
          </div>

          <div class="receipt-details">
            <p><strong>Staff:</strong> {{ receipt.staffName }}</p>
            <p><strong>Customer:</strong> {{ receipt.customerName || 'Walk-in' }}</p>
            <p><strong>Shift:</strong> {{ receipt.shift }}</p>
          </div>

          <table class="receipt-table">
            <thead>
              <tr>
                <th>Item</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Price</th>
                <th class="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in receipt.items" :key="item.productId">
                <td>{{ item.productName }}</td>
                <td class="text-right">{{ item.quantity }}</td>
                <td class="text-right">{{ (item.unitPrice || 0).toLocaleString() }}</td>
                <td class="text-right">{{ (item.total || 0).toLocaleString() }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="grand-total">
                <td colspan="3">GRAND TOTAL</td>
                <td class="text-right">{{ (receipt.totalAmount || 0).toLocaleString() }} RWF</td>
              </tr>
              <tr>
                <td colspan="3">Paid Amount</td>
                <td class="text-right">{{ (receipt.paidAmount || 0).toLocaleString() }} RWF</td>
              </tr>
              <tr v-if="receipt.balance > 0">
                <td colspan="3" class="text-danger">Balance Due</td>
                <td class="text-right text-danger">{{ receipt.balance.toLocaleString() }} RWF</td>
              </tr>
            </tfoot>
          </table>

          <div class="receipt-footer">
            <p><strong>Payment Method:</strong> {{ receipt.paymentMethod }}</p>
            <div class="thank-you mt-4">
              <p>Thank you for your business!</p>
              <p>Please keep this receipt for your records.</p>
              <p class="issued-by">Issued by Bookello Core</p>
            </div>
          </div>
        </div>

        <div class="receipt-actions no-print">
          <button class="btn btn-primary" @click="handlePrint">
            <Printer :size="18" /> Print Receipt
          </button>
          <button class="btn btn-ghost" @click="$emit('close')">Close</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Printer, Download } from 'lucide-vue-next'
import { format } from 'date-fns'
import { useAuthStore } from '../../stores/auth'

const props = defineProps({
  receipt: {
    type: Object,
    required: true
  }
})

const authStore = useAuthStore()
const businessName = computed(() => authStore.currentProperty?.name || 'Bookello Cashbook')

const formatDate = (date) => {
  if (!date) return format(new Date(), 'dd MMM yyyy, HH:mm')
  const d = date.toDate ? date.toDate() : new Date(date)
  return format(d, 'dd MMM yyyy, HH:mm')
}

const handlePrint = () => {
  window.print()
}
</script>

<style scoped>
.receipt-modal {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.receipt-card {
  background: white;
  width: 100%;
  max-width: 450px;
  padding: 2rem;
  border-radius: 0.5rem;
  box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
}

.receipt-content {
  font-family: 'Courier New', Courier, monospace;
  color: black;
  padding: 1rem;
  border: 1px solid #eee;
}

.business-name { font-size: 1.5rem; text-align: center; margin-bottom: 0.5rem; }
.receipt-title { text-align: center; font-size: 0.875rem; border-bottom: 1px dashed #ccc; padding-bottom: 0.5rem; margin-bottom: 1rem; }

.receipt-meta, .receipt-details { font-size: 0.875rem; margin-bottom: 1rem; }
.receipt-meta p, .receipt-details p { margin: 0.25rem 0; }
.thank-you p {
  margin: 0.1rem 0;
}

.issued-by {
  font-size: 0.65rem;
  font-style: italic;
  color: #94a3b8;
  margin-top: 0.5rem !important;
}

.receipt-table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.875rem; }
.receipt-table th { border-bottom: 1px solid black; padding: 0.5rem 0; }
.receipt-table td { padding: 0.5rem 0; }

.grand-total { font-weight: bold; border-top: 1px solid black; }
.text-right { text-align: right; }

.receipt-footer { text-align: center; margin-top: 2rem; font-size: 0.875rem; border-top: 1px dashed #ccc; padding-top: 1rem; }

.receipt-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
  justify-content: center;
}

@media print {
  /* Ensure the modal overlay itself is visible and acts as the page container */
  .receipt-modal {
    position: absolute !important;
    inset: 0 !important;
    background: white !important;
    display: block !important;
    z-index: 999999 !important;
    padding: 0 !important;
    margin: 0 !important;
  }

  .receipt-card {
    box-shadow: none !important;
    border: none !important;
    padding: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
  }

  .receipt-content {
    border: none !important;
    padding: 0 !important;
  }

  .no-print, .receipt-actions {
    display: none !important;
  }

  @page {
    margin: 1cm;
    size: auto;
  }
}
</style>
