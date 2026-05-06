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

  const stats = computed(() => {
    const totalIn = transactions.value.reduce((sum, t) => sum + (Number(t.inRWF) || 0), 0)
    const totalOut = transactions.value.reduce((sum, t) => sum + (Number(t.outRWF) || 0), 0)
    
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut
    }
  })

  return {
    transactions,
    loading,
    fetchTransactions,
    addTransaction,
    stats,
    calculateRWF
  }
}
