import { ref } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  doc,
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
    
    return onSnapshot(q, 
      (snapshot) => {
        const raw = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        
        // Calculate Running Balances for each currency
        let runningRWF = 0
        let runningUSD = 0
        
        transactions.value = raw.map(tx => {
          const signedAmt = (tx.cashIn || 0) - (tx.cashOut || 0)
          
          if (tx.currency === 'USD') {
            runningUSD += signedAmt
          } else {
            runningRWF += signedAmt
          }
          
          return {
            ...tx,
            signedAmount: signedAmt,
            runningRWF: runningRWF,
            runningUSD: runningUSD,
            // Maintain a 'runningBalance' field for the UI table to show the relevant one
            runningBalance: tx.currency === 'USD' ? runningUSD : runningRWF
          }
        }).reverse() // Newest first for the UI table
        
        loading.value = false
      },
      (err) => {
        console.error("Firestore Cash Handling Error:", err)
        loading.value = false
      }
    )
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

  const updateTransaction = async (id, data) => {
    return await updateDoc(doc(db, 'cb_cash_handling', id), {
      ...data,
      updatedAt: serverTimestamp()
    })
  }

  const deleteTransaction = async (id) => {
    return await deleteDoc(doc(db, 'cb_cash_handling', id))
  }

  return {
    transactions,
    loading,
    fetchTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction
  }
}
