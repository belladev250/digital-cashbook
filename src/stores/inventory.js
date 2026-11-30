import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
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
  // Products shown in day-to-day lists. Deleted products stay in `products`
  // so history (sales, movements, reports) can still resolve their names and prices.
  const activeProducts = computed(() => products.value.filter(p => p.status !== 'Deleted'))
  const batches = ref([])
  const sales = ref([])
  const movements = ref([])
  const loading = ref({
    cycle: true,
    products: true,
    batches: true,
    sales: true,
    movements: true
  })

  let unsubCycle = null
  let unsubProducts = null
  let unsubBatches = null
  let unsubSales = null
  let unsubMovements = null

  const init = () => {
    if (unsubCycle) unsubCycle()
    if (unsubProducts) unsubProducts()
    if (unsubBatches) unsubBatches()
    if (unsubSales) unsubSales()
    if (unsubMovements) unsubMovements()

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
        // 'estimate' gives a just-added product a createdAt right away (instead of null
        // until the server confirms), so it sorts as newest immediately
        ...doc.data({ serverTimestamps: 'estimate' })
      }))
      loading.value.products = false
    })

    // 3. Listen to Batches
    const batchesQ = query(
      collection(db, 'inv_batches'),
      where('propertyId', '==', authStore.currentPropertyId)
    )

    unsubBatches = onSnapshot(batchesQ, (snapshot) => {
      const docs = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          dateReceived: data.dateReceived?.toDate ? data.dateReceived.toDate() : (data.dateReceived ? new Date(data.dateReceived) : null),
          expiryDate: data.expiryDate?.toDate ? data.expiryDate.toDate() : (data.expiryDate ? new Date(data.expiryDate) : null)
        }
      })
      batches.value = docs.sort((a, b) => (b.dateReceived || 0) - (a.dateReceived || 0))
      loading.value.batches = false
    }, (error) => {
      console.error("Error loading batches:", error)
      loading.value.batches = false
    })

    // 4. Listen to Sales
    const salesQ = query(
      collection(db, 'inv_sales'),
      where('propertyId', '==', authStore.currentPropertyId)
    )

    unsubSales = onSnapshot(salesQ, (snapshot) => {
      const docs = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          date: data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
        }
      })
      sales.value = docs.sort((a, b) => (b.date || 0) - (a.date || 0))
      loading.value.sales = false
    }, (error) => {
      console.error("Error loading sales:", error)
      loading.value.sales = false
    })

    // 5. Listen to Movements
    const movementsQ = query(
      collection(db, 'inv_movements'),
      where('propertyId', '==', authStore.currentPropertyId)
    )

    unsubMovements = onSnapshot(movementsQ, (snapshot) => {
      const docs = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          date: data.date?.toDate ? data.date.toDate() : (data.date ? new Date(data.date) : null)
        }
      })
      movements.value = docs.sort((a, b) => (b.date || 0) - (a.date || 0))
      loading.value.movements = false
    }, (error) => {
      console.error("Error loading movements:", error)
      loading.value.movements = false
    })
  }

  const openNewCycle = async () => {
    console.trace('Mystery call to inventoryStore.openNewCycle detected!')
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
    activeProducts,
    batches,
    sales,
    movements,
    loading,
    init,
    openNewCycle
  }
})
