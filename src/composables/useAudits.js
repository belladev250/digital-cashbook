import { ref } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { useInventory } from './useInventory'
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

    // A product deleted after this count was recorded must not get stock back
    const productRef = doc(db, 'inv_products', auditData.productId)
    const productSnap = await getDoc(productRef)
    if (productSnap.exists() && productSnap.data().status === 'Deleted') {
      throw new Error('This product has been deleted, so its stock count can no longer be approved.')
    }

    const firestoreBatch = writeBatch(db)

    // 1. Update Product Stock
    firestoreBatch.update(productRef, {
      currentStock: auditData.physicalStock,
      updatedAt: serverTimestamp()
    })

    // 2. Record Movement & Update active batches
    const diff = auditData.physicalStock - auditData.systemStock
    const reasonText = `Audit Adjustment: ${auditData.reason || 'No reason provided'}`
    
    const { deductStockFromBatches, increaseStockInBatches } = useInventory()
    
    if (diff > 0) {
      await increaseStockInBatches(
        auditData.productId, 
        diff, 
        'AUDIT_INCREASE', 
        reasonText, 
        firestoreBatch
      )
    } else if (diff < 0) {
      await deductStockFromBatches(
        auditData.productId, 
        Math.abs(diff), 
        'AUDIT_DECREASE', 
        reasonText, 
        firestoreBatch
      )
    }

    // 3. Update Audit Status
    firestoreBatch.update(auditRef, {
      status: 'Approved',
      approvedAt: serverTimestamp()
    })

    await firestoreBatch.commit()
  }

  const bulkCreateAudits = async (items) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    const batch = writeBatch(db)
    
    items.forEach(item => {
      const auditRef = doc(collection(db, 'inv_audits'))
      batch.set(auditRef, {
        ...item,
        propertyId: authStore.currentPropertyId,
        status: 'Pending',
        createdAt: serverTimestamp(),
        auditDate: serverTimestamp()
      })
    })
    
    await batch.commit()
  }

  return {
    audits,
    loading,
    fetchAudits,
    createAudit,
    approveAudit,
    bulkCreateAudits
  }
}
