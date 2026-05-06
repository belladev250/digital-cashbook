import { ref } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  where
} from 'firebase/firestore'

export function useCashHandling() {
  const authStore = useAuthStore()
  const transactions = ref([])
  const loading = ref(true)

  const fetchTransactions = () => {
    if (!authStore.currentPropertyId) return () => {}

    loading.value = true
    const q = query(
      collection(db, 'cb_cash_handling'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('date', 'asc')
    )
    
    return onSnapshot(q, (snapshot) => {
      const raw = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      
      // Calculate Running Balance for the current workspace
      let runningBalance = 0
      transactions.value = raw.map(tx => {
        const signedAmt = (tx.cashIn || 0) - (tx.cashOut || 0)
        runningBalance += signedAmt
        
        return {
          ...tx,
          signedAmount: signedAmt,
          runningBalance: runningBalance
        }
      }).reverse() // Newest first for the UI table
      
      loading.value = false
    })
  }

  const addTransaction = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const processedData = {
      ...data,
      propertyId: authStore.currentPropertyId,
      createdAt: serverTimestamp()
    }

    return await addDoc(collection(db, 'cb_cash_handling'), processedData)
  }

  return {
    transactions,
    loading,
    fetchTransactions,
    addTransaction
  }
}
