import { ref, onMounted, computed } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  where,
  getDocs
} from 'firebase/firestore'

export function useTransactions() {
  const authStore = useAuthStore()
  const transactions = ref([])
  const loading = ref(true)

  const fetchTransactions = (filters = {}) => {
    if (!authStore.currentPropertyId) return () => {}

    loading.value = true
    let q = collection(db, 'cb_transactions')
    let queryConstraints = [
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('date', 'desc')
    ]
    
    if (filters.limit) queryConstraints.push(limit(filters.limit))
    if (filters.type) queryConstraints.push(where('type', '==', filters.type))

    const finalQuery = query(q, ...queryConstraints)

    return onSnapshot(finalQuery, (snapshot) => {
      transactions.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toDate() || new Date()
      }))
      loading.value = false
    })
  }

  // Exact logic from spreadsheet: Amount (RWF) = Original * Rate
  const calculateRWF = (amountOriginal, rate, currency) => {
    if (currency === 'RWF') return amountOriginal
    return Math.round(amountOriginal * rate)
  }

  const addTransaction = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const amountRWF = calculateRWF(data.amountOriginal, data.exchangeRate, data.currency)
    
    const processedData = {
      ...data,
      propertyId: authStore.currentPropertyId,
      amountRWF,
      inRWF: data.type === 'income' ? amountRWF : 0,
      outRWF: data.type === 'expense' ? amountRWF : 0,
      createdAt: serverTimestamp()
    }

    return await addDoc(collection(db, 'cb_transactions'), processedData)
  }

  const updateTransaction = async (id, data) => {
    const amountRWF = calculateRWF(data.amountOriginal, data.exchangeRate, data.currency)
    const processedData = {
      ...data,
      amountRWF,
      inRWF: data.type === 'income' ? amountRWF : 0,
      outRWF: data.type === 'expense' ? amountRWF : 0,
      updatedAt: serverTimestamp()
    }
    return await updateDoc(doc(db, 'cb_transactions', id), processedData)
  }

  const deleteTransaction = async (id) => {
    return await deleteDoc(doc(db, 'cb_transactions', id))
  }

  const stats = computed(() => {
    const rwfIn = transactions.value
      .filter(t => t.currency === 'RWF')
      .reduce((sum, t) => sum + (Number(t.inRWF) || 0), 0)
    const rwfOut = transactions.value
      .filter(t => t.currency === 'RWF')
      .reduce((sum, t) => sum + (Number(t.outRWF) || 0), 0)

    const usdIn = transactions.value
      .filter(t => t.currency === 'USD')
      .reduce((sum, t) => sum + (t.type === 'income' ? (Number(t.amountOriginal) || 0) : 0), 0)
    const usdOut = transactions.value
      .filter(t => t.currency === 'USD')
      .reduce((sum, t) => sum + (t.type === 'expense' ? (Number(t.amountOriginal) || 0) : 0), 0)

    // Also calculate grand total in RWF (including converted USD)
    const totalInRWF = transactions.value.reduce((sum, t) => sum + (Number(t.inRWF) || 0), 0)
    const totalOutRWF = transactions.value.reduce((sum, t) => sum + (Number(t.outRWF) || 0), 0)
    
    return {
      RWF: {
        totalIn: rwfIn,
        totalOut: rwfOut,
        balance: rwfIn - rwfOut
      },
      USD: {
        totalIn: usdIn,
        totalOut: usdOut,
        balance: usdIn - usdOut
      },
      combinedRWF: {
        totalIn: totalInRWF,
        totalOut: totalOutRWF,
        balance: totalInRWF - totalOutRWF
      }
    }
  })

  return {
    transactions,
    loading,
    fetchTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    stats,
    calculateRWF
  }
}
