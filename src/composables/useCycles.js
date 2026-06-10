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
  deleteDoc,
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
      where('status', '==', 'Open')
    )

    return onSnapshot(q, 
      async (snapshot) => {
        if (!snapshot.empty) {
          const docs = snapshot.docs.map(doc => {
            const data = doc.data()
            return {
              id: doc.id,
              ...data,
              startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(data.startDate)
            }
          })
          docs.sort((a, b) => b.startDate - a.startDate)
          activeCycle.value = docs[0]
        } else {
          activeCycle.value = null
        }
        loading.value = false
      },
      (err) => {
        console.error("Firestore Cycle Error:", err)
        loading.value = false
      }
    )
  }

  const openNewCycle = async () => {
    console.trace('Mystery call to useCycles.openNewCycle detected!')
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

    // Fetch cycle data to get the exact startDate
    const cycleRef = doc(db, 'inv_cycles', cycleId)
    const cycleSnap = await getDoc(cycleRef)
    if (!cycleSnap.exists()) throw new Error('Cycle not found')
    const cycleData = cycleSnap.data()
    const startDate = cycleData.startDate?.toDate ? cycleData.startDate.toDate() : new Date(0)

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
      where('auditDate', '>=', startDate) // Filter audits within this cycle's period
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
  }

  const cycles = ref([])
  const fetchCycles = () => {
    if (!authStore.currentPropertyId) return () => {}

    const q = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId)
    )

    return onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate?.toDate ? data.startDate.toDate() : (data.startDate ? new Date(data.startDate) : null),
          endDate: data.endDate?.toDate ? data.endDate.toDate() : (data.endDate ? new Date(data.endDate) : null)
        }
      })
      cycles.value = docs.sort((a, b) => {
        const tA = a.startDate || 0
        const tB = b.startDate || 0
        return tB - tA
      })
    })
  }

  const deleteCycle = async (cycleId) => {
    if (!confirm('Are you sure you want to delete this audit report? This action cannot be undone.')) return
    const cycleRef = doc(db, 'inv_cycles', cycleId)
    await deleteDoc(cycleRef)
  }

  return {
    activeCycle,
    cycles,
    loading,
    fetchActiveCycle,
    openNewCycle,
    closeCycle,
    fetchCycles,
    deleteCycle
  }
}
