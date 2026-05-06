import { ref, computed } from 'vue'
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
  where,
  getDocs,
  writeBatch,
  increment,
  getDoc
} from 'firebase/firestore'

export function useSales() {
  const authStore = useAuthStore()
  const sales = ref([])
  const loading = ref(true)

  const fetchSales = () => {
    if (!authStore.currentPropertyId) return () => {}
    
    loading.value = true
    const q = query(
      collection(db, 'inv_sales'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('date', 'desc')
    )
    
    return onSnapshot(q, (snapshot) => {
      sales.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toDate() || new Date()
      }))
      loading.value = false
    })
  }

  const addSale = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    // 1. Get Inventory Method (FIFO/LIFO)
    const settingsSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    const method = settingsSnap.exists() ? settingsSnap.data().inventoryMethod || 'FIFO' : 'FIFO'

    // 2. Fetch active batches for the product
    const q = query(
      collection(db, 'inv_batches'), 
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', data.productId),
      where('remainingQuantity', '>', 0),
      orderBy('dateReceived', method === 'FIFO' ? 'asc' : 'desc')
    )
    
    const batchSnap = await getDocs(q)
    if (batchSnap.empty) throw new Error('Out of stock')

    const batches = batchSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    let remainingToReduce = data.quantity
    let totalStockAvailable = batches.reduce((sum, b) => sum + b.remainingQuantity, 0)

    if (totalStockAvailable < data.quantity) {
      throw new Error('Insufficient stock')
    }

    const firestoreBatch = writeBatch(db)
    let totalCost = 0
    let batchesUsed = []

    for (const batch of batches) {
      if (remainingToReduce <= 0) break

      const reduction = Math.min(batch.remainingQuantity, remainingToReduce)
      remainingToReduce -= reduction
      totalCost += reduction * batch.unitBuyPrice
      
      const batchRef = doc(db, 'inv_batches', batch.id)
      firestoreBatch.update(batchRef, {
        remainingQuantity: increment(-reduction)
      })

      batchesUsed.push({
        batchId: batch.id,
        quantity: reduction,
        unitBuyPrice: batch.unitBuyPrice
      })

      // Record movement for this batch
      const movementRef = doc(collection(db, 'inv_movements'))
      firestoreBatch.set(movementRef, {
        propertyId: authStore.currentPropertyId,
        productId: data.productId,
        batchId: batch.id,
        type: 'OUT',
        quantity: reduction,
        reason: 'Sale',
        date: serverTimestamp()
      })
    }

    // 3. Update Product Total Stock
    const productRef = doc(db, 'inv_products', data.productId)
    firestoreBatch.update(productRef, {
      currentStock: increment(-data.quantity),
      updatedAt: serverTimestamp()
    })

    // 4. Save Sale Record
    const saleAmount = data.quantity * data.unitSellPrice
    const profit = saleAmount - totalCost
    
    const saleRef = doc(collection(db, 'inv_sales'))
    firestoreBatch.set(saleRef, {
      ...data,
      propertyId: authStore.currentPropertyId,
      totalCost,
      totalSales: saleAmount,
      profit,
      batchesUsed,
      date: serverTimestamp(),
      createdAt: serverTimestamp()
    })

    await firestoreBatch.commit()
    return saleRef
  }

  return {
    sales,
    loading,
    fetchSales,
    addSale
  }
}
