import { ref } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  getDocs,
  getDoc
} from 'firebase/firestore'

export function useCycles() {
  const authStore = useAuthStore()
  const activeCycle = ref(null)
  const loading = ref(true)

  const fetchActiveCycle = () => {
    if (!authStore.currentPropertyId) return () => {}

    loading.value = true
    const q = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('status', '==', 'Open'),
      orderBy('startDate', 'desc'),
      limit(1)
    )

    return onSnapshot(q, async (snapshot) => {
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data()
        activeCycle.value = {
          id: snapshot.docs[0].id,
          ...data,
          startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date()
        }
      } else {
        activeCycle.value = null
        // Automatically open a new cycle if none exists
        try {
          await openNewCycle()
        } catch (err) {
          console.error('Failed to auto-open cycle:', err)
        }
      }
      loading.value = false
    })
  }

  const openNewCycle = async () => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    
    // Check if there's already an open cycle using the reactive state
    if (activeCycle.value) {
      console.log('An audit cycle is already open:', activeCycle.value.id)
      return activeCycle.value.id
    }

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

  const getCycleReport = async (cycleId) => {
    if (!authStore.currentPropertyId) return null

    // 1. Get all sales for this cycle
    const salesQ = query(
      collection(db, 'inv_sales'),
      where('cycleId', '==', cycleId)
    )
    const salesSnap = await getDocs(salesQ)
    const sales = salesSnap.docs.map(d => d.data())

    // 2. Get all audits for this cycle (Pending or Approved)
    const auditsQ = query(
      collection(db, 'inv_audits'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('createdAt', '>=', activeCycle.value.startDate) // Simple date filter for current cycle audits
    )
    const auditsSnap = await getDocs(auditsQ)
    const audits = auditsSnap.docs.map(d => d.data())

    const totalSales = sales.reduce((sum, s) => sum + s.totalSales, 0)
    const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0)
    const stockDiffValue = audits.reduce((sum, a) => {
      const diff = a.physicalStock - a.systemStock
      // Simplified: use a fixed price or last known price? 
      // Requirement says "Audit must only affect quantities, not prices."
      return sum + diff
    }, 0)

    return {
      totalSales,
      totalProfit,
      stockDiffCount: stockDiffValue,
      salesCount: sales.length,
      auditCount: audits.length
    }
  }

  const closeCycle = async (cycleId) => {
    const reportData = await getCycleReport(cycleId)
    const cycleRef = doc(db, 'inv_cycles', cycleId)
    
    await updateDoc(cycleRef, {
      status: 'Closed',
      endDate: serverTimestamp(),
      report: reportData
    })
    
    // Automatically open a new cycle after closing
    await openNewCycle()
  }

  const cycles = ref([])
  const fetchCycles = () => {
    if (!authStore.currentPropertyId) return () => {}

    const q = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('startDate', 'desc')
    )

    return onSnapshot(q, (snapshot) => {
      cycles.value = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate?.toDate ? data.startDate.toDate() : null,
          endDate: data.endDate?.toDate ? data.endDate.toDate() : null
        }
      })
    })
  }

  return {
    activeCycle,
    cycles,
    loading,
    fetchActiveCycle,
    openNewCycle,
    closeCycle,
    fetchCycles
  }
}
