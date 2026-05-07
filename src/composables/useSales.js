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
  getDoc,
  limit
} from 'firebase/firestore'

export function useSales() {
  const authStore = useAuthStore()
  const sales = ref([])
  const loading = ref(true)

  const fetchSales = (cycleId = null) => {
    if (!authStore.currentPropertyId) return () => {}
    
    loading.value = true
    let q = query(
      collection(db, 'inv_sales'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('date', 'desc')
    )

    if (cycleId) {
      q = query(q, where('cycleId', '==', cycleId))
    }
    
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

    // 1. Get Active Cycle and Settings in parallel
    const cycleQuery = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('status', '==', 'Open'),
      limit(1)
    )
    
    const [cycleSnap, settingsSnap] = await Promise.all([
      getDocs(cycleQuery),
      getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    ])

    if (cycleSnap.empty) throw new Error('No active audit cycle. Please open a new cycle first.')
    const activeCycleId = cycleSnap.docs[0].id
    const method = settingsSnap.exists() ? settingsSnap.data().inventoryMethod || 'FIFO' : 'FIFO'

    // 2. Fetch active batches for the product
    const batchQ = query(
      collection(db, 'inv_batches'), 
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', data.productId),
      where('remainingQuantity', '>', 0),
      orderBy('dateReceived', method === 'FIFO' ? 'asc' : 'desc')
    )
    
    let batchSnap = await getDocs(batchQ)
    
    // Fallback: If stock exists in product but no batches found (legacy data fix)
    if (batchSnap.empty) {
      const productRef = doc(db, 'inv_products', data.productId)
      const productSnap = await getDoc(productRef)
      const pData = productSnap.data()
      
      if (pData && pData.currentStock > 0) {
        // Auto-create a legacy batch to enable the sale
        console.warn('No batches found for product with stock. Creating legacy batch.')
        const legacyBatch = {
          productId: data.productId,
          propertyId: authStore.currentPropertyId,
          quantityReceived: pData.currentStock,
          remainingQuantity: pData.currentStock,
          unitBuyPrice: pData.unitBuyPrice || 0,
          unitSellPrice: pData.unitSellPrice || 0,
          dateReceived: new Date(),
          batchNumber: 'LEGACY-REPAIR',
          createdAt: serverTimestamp()
        }
        await addDoc(collection(db, 'inv_batches'), legacyBatch)
        // Re-run the batch query
        batchSnap = await getDocs(batchQ)
      }
    }

    if (batchSnap.empty) {
      throw new Error(`Out of stock: No active batches found for "${data.productName}". Please add stock via the Inventory page to enable sales.`)
    }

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
      cycleId: activeCycleId,
      totalCost,
      totalSales: saleAmount,
      profit,
      batchesUsed,
      date: serverTimestamp(),
      createdAt: serverTimestamp()
    })

    // 5. Update Cycle Aggregates
    const cycleRef = doc(db, 'inv_cycles', activeCycleId)
    firestoreBatch.update(cycleRef, {
      totalSales: increment(saleAmount),
      totalProfit: increment(profit),
      salesCount: increment(1)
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
