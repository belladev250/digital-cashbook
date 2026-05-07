import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from './auth'
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  addDoc,
  serverTimestamp,
  getDocs
} from 'firebase/firestore'

export const useInventoryStore = defineStore('inventory', () => {
  const authStore = useAuthStore()
  const activeCycle = ref(null)
  const products = ref([])
  const loading = ref({
    cycle: true,
    products: true
  })

  let unsubCycle = null
  let unsubProducts = null

  const init = () => {
    if (unsubCycle) unsubCycle()
    if (unsubProducts) unsubProducts()

    if (!authStore.currentPropertyId) return

    // 1. Listen to Active Cycle
    const cycleQ = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('status', '==', 'Open'),
      orderBy('startDate', 'desc'),
      limit(1)
    )

    unsubCycle = onSnapshot(cycleQ, async (snapshot) => {
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data()
        activeCycle.value = {
          id: snapshot.docs[0].id,
          ...data,
          startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date()
        }
      } else {
        activeCycle.value = null
        // Auto-open if missing
        try {
          await openNewCycle()
        } catch (err) {
          console.error('Auto-open failed:', err)
        }
      }
      loading.value.cycle = false
    })

    // 2. Listen to Products
    const productsQ = query(
      collection(db, 'inv_products'),
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('name', 'asc')
    )

    unsubProducts = onSnapshot(productsQ, (snapshot) => {
      products.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      loading.value.products = false
    })
  }

  const openNewCycle = async () => {
    if (!authStore.currentPropertyId) return
    
    // Safety check to prevent duplicates
    const q = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('status', '==', 'Open')
    )
    const snap = await getDocs(q)
    if (!snap.empty) return snap.docs[0].id

    const newCycle = {
      propertyId: authStore.currentPropertyId,
      status: 'Open',
      startDate: serverTimestamp(),
      createdBy: authStore.user?.email || 'System',
      totalSales: 0,
      totalProfit: 0,
      salesCount: 0
    }

    return await addDoc(collection(db, 'inv_cycles'), newCycle)
  }

  // Watch for property changes
  watch(() => authStore.currentPropertyId, () => {
    init()
  }, { immediate: true })

  return {
    activeCycle,
    products,
    loading,
    init,
    openNewCycle
  }
})
