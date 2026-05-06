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
  doc,
  serverTimestamp,
  writeBatch,
  increment,
  getDoc,
  where
} from 'firebase/firestore'

export function useAudits() {
  const authStore = useAuthStore()
  const audits = ref([])
  const loading = ref(true)

  const fetchAudits = () => {
    if (!authStore.currentPropertyId) return () => {}

    loading.value = true
    const q = query(
      collection(db, 'inv_audits'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('auditDate', 'desc')
    )
    
    return onSnapshot(q, (snapshot) => {
      audits.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        auditDate: doc.data().auditDate?.toDate() || new Date()
      }))
      loading.value = false
    })
  }

  const createAudit = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const audit = {
      ...data,
      propertyId: authStore.currentPropertyId,
      status: 'Pending',
      createdAt: serverTimestamp()
    }
    return await addDoc(collection(db, 'inv_audits'), audit)
  }

  const approveAudit = async (auditId) => {
    const auditRef = doc(db, 'inv_audits', auditId)
    const auditSnap = await getDoc(auditRef)
    
    if (!auditSnap.exists()) throw new Error('Audit not found')
    const auditData = auditSnap.data()

    const firestoreBatch = writeBatch(db)

    // 1. Update Product Stock
    const productRef = doc(db, 'inv_products', auditData.productId)
    firestoreBatch.update(productRef, {
      currentStock: auditData.physicalStock,
      updatedAt: serverTimestamp()
    })

    // 2. Record Movement Adjustment
    const diff = auditData.physicalStock - auditData.systemStock
    const movementRef = doc(collection(db, 'inv_movements'))
    firestoreBatch.set(movementRef, {
      propertyId: authStore.currentPropertyId,
      productId: auditData.productId,
      type: diff > 0 ? 'ADJUST_UP' : 'ADJUST_DOWN',
      quantity: Math.abs(diff),
      reason: `Audit Adjustment: ${auditData.reason || 'No reason provided'}`,
      date: serverTimestamp()
    })

    // 3. Update Audit Status
    firestoreBatch.update(auditRef, {
      status: 'Approved',
      approvedAt: serverTimestamp()
    })

    await firestoreBatch.commit()
  }

  return {
    audits,
    loading,
    fetchAudits,
    createAudit,
    approveAudit
  }
}
