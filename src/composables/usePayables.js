import { ref, computed } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  getDoc,
  writeBatch
} from 'firebase/firestore'

export function usePayables() {
  const authStore = useAuthStore()
  const payables = ref([])
  const loading = ref(true)

  const fetchPayables = () => {
    if (!authStore.currentPropertyId) return () => {}

    loading.value = true
    const q = query(
      collection(db, 'inv_payables'),
      where('propertyId', '==', authStore.currentPropertyId)
    )

    return onSnapshot(q, (snapshot) => {
      payables.value = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : (data.dueDate ? new Date(data.dueDate) : null),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt ? new Date(data.createdAt) : null)
        }
      }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      loading.value = false
    }, (error) => {
      console.error("Error loading supplier payables:", error)
      loading.value = false
    })
  }

  const paySupplier = async (payableId, amountPaid, paymentMethod, paymentDate, note) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    if (amountPaid <= 0) throw new Error('Payment amount must be greater than zero')

    const payableRef = doc(db, 'inv_payables', payableId)
    const payableSnap = await getDoc(payableRef)
    if (!payableSnap.exists()) throw new Error('Payable record not found')

    const pData = payableSnap.data()
    const currentBalance = pData.balance
    
    if (amountPaid > currentBalance) {
      throw new Error(`Cannot pay more than the outstanding balance of ${currentBalance.toLocaleString()} RWF`)
    }

    const firestoreBatch = writeBatch(db)

    const newAmountPaid = (pData.amountPaid || 0) + amountPaid
    const newBalance = currentBalance - amountPaid
    const newStatus = newBalance === 0 ? 'PAID' : 'PARTIAL'

    // 1. Update Supplier Payable
    firestoreBatch.update(payableRef, {
      amountPaid: newAmountPaid,
      balance: newBalance,
      status: newStatus,
      updatedAt: serverTimestamp()
    })

    // 2. Create Cashbook Expense Entry
    const cbRef = doc(collection(db, 'cb_transactions'))
    firestoreBatch.set(cbRef, {
      propertyId: authStore.currentPropertyId,
      date: paymentDate ? new Date(paymentDate) : serverTimestamp(),
      type: 'expense',
      category: 'Supplies',
      description: `Supplier Payment: ${pData.supplier || 'Supplier'} (For product: ${pData.productName || 'Intake'})`,
      amountOriginal: amountPaid,
      exchangeRate: 1,
      currency: 'RWF',
      amountRWF: amountPaid,
      inRWF: 0,
      outRWF: amountPaid,
      paymentMethod: paymentMethod || 'Cash',
      staffName: authStore.user?.email?.split('@')[0] || 'Inventory System',
      reference: payableId,
      isSupplierPayment: true,
      note: note || '',
      createdAt: serverTimestamp()
    })

    // 3. Update Intake Record (if intakeId exists)
    if (pData.intakeId) {
      const intakeRef = doc(db, 'inv_intakes', pData.intakeId)
      const intakeSnap = await getDoc(intakeRef)
      if (intakeSnap.exists()) {
        const iData = intakeSnap.data()
        firestoreBatch.update(intakeRef, {
          paidAmount: (iData.paidAmount || 0) + amountPaid,
          payableAmount: Math.max(0, (iData.payableAmount || 0) - amountPaid),
          paymentStatus: newStatus,
          updatedAt: serverTimestamp()
        })
      }
    }

    await firestoreBatch.commit()
  }

  // Reactive metrics aggregates
  const totalDebt = computed(() => {
    return payables.value.reduce((sum, p) => sum + (p.balance || 0), 0)
  })

  const totalPaid = computed(() => {
    return payables.value.reduce((sum, p) => sum + (p.amountPaid || 0), 0)
  })

  const totalInvoiced = computed(() => {
    return payables.value.reduce((sum, p) => sum + (p.totalAmount || 0), 0)
  })

  return {
    payables,
    loading,
    fetchPayables,
    paySupplier,
    totalDebt,
    totalPaid,
    totalInvoiced
  }
}
