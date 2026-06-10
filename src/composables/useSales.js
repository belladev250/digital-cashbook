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
    return await bulkAddSales([data])
  }

  const bulkAddSales = async (items) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    if (!items || items.length === 0) return

    // 1. Get Active Cycle, Settings, and ALL Batches in parallel
    const productIds = [...new Set(items.map(i => i.productId))]
    
    const cycleQuery = query(
      collection(db, 'inv_cycles'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('status', '==', 'Open'),
      limit(1)
    )

    // Firebase 'in' query limit is 30, so chunk the productIds array
    const chunkSize = 30;
    const batchPromises = [];
    for (let i = 0; i < productIds.length; i += chunkSize) {
      const chunk = productIds.slice(i, i + chunkSize);
      const batchesQuery = query(
        collection(db, 'inv_batches'),
        where('propertyId', '==', authStore.currentPropertyId),
        where('productId', 'in', chunk),
        where('remainingQuantity', '>', 0)
      );
      batchPromises.push(getDocs(batchesQuery));
    }
    
    const [cycleSnap, settingsSnap, ...batchSnaps] = await Promise.all([
      getDocs(cycleQuery),
      getDoc(doc(db, 'cb_settings', authStore.currentPropertyId)),
      ...batchPromises
    ])

    const allBatchesSnap = {
      docs: batchSnaps.flatMap(snap => snap.docs)
    }

    if (cycleSnap.empty) throw new Error('No active audit cycle. Please open a new cycle first.')
    const activeCycleId = cycleSnap.docs[0].id
    const method = settingsSnap.exists() ? settingsSnap.data().inventoryMethod || 'FIFO' : 'FIFO'

    // Group batches by product
    const batchesByProduct = {}
    allBatchesSnap.docs.forEach(d => {
      const b = { id: d.id, ...d.data() }
      if (!batchesByProduct[b.productId]) batchesByProduct[b.productId] = []
      batchesByProduct[b.productId].push(b)
    })

    // Sort each group by method
    Object.keys(batchesByProduct).forEach(pid => {
      batchesByProduct[pid].sort((a, b) => {
        const dateA = a.dateReceived?.toDate?.() || new Date(a.dateReceived)
        const dateB = b.dateReceived?.toDate?.() || new Date(b.dateReceived)
        return method === 'FIFO' ? dateA - dateB : dateB - dateA
      })
    })

    const firestoreBatch = writeBatch(db)
    let grandTotalSales = 0
    let grandTotalProfit = 0
    const receiptItems = []
    const receiptNumber = `BK-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`

    // 2. Process each item using the local grouped batches
    for (const data of items) {
      let productBatches = batchesByProduct[data.productId] || []
      
      // Fallback: If stock exists in product but no batches found (legacy data fix)
      if (productBatches.length === 0) {
        const productRef = doc(db, 'inv_products', data.productId)
        const productSnap = await getDoc(productRef)
        const pData = productSnap.data()
        
        if (pData && pData.currentStock > 0) {
          const legacyBatch = {
            productId: data.productId,
            propertyId: authStore.currentPropertyId,
            quantityReceived: pData.currentStock,
            remainingQuantity: pData.currentStock,
            unitBuyPrice: pData.unitBuyPrice || 0,
            unitSellPrice: pData.unitSellPrice || 0,
            dateReceived: new Date(),
            batchNumber: 'LEGACY-REPAIR',
            stockSource: 'OPENING_STOCK',
            createdAt: serverTimestamp()
          }
          const lbRef = doc(collection(db, 'inv_batches'))
          firestoreBatch.set(lbRef, legacyBatch)
          productBatches = [{ id: lbRef.id, ...legacyBatch }]
        }
      }

      if (productBatches.length === 0) {
        throw new Error(`Out of stock: No active batches found for "${data.productName}"`)
      }

      let remainingToReduce = data.quantity
      let itemTotalCost = 0
      let batchesUsed = []

      for (const batch of productBatches) {
        if (remainingToReduce <= 0) break

        const reduction = Math.min(batch.remainingQuantity, remainingToReduce)
        remainingToReduce -= reduction
        itemTotalCost += reduction * batch.unitBuyPrice
        
        const batchRef = doc(db, 'inv_batches', batch.id)
        firestoreBatch.update(batchRef, {
          remainingQuantity: increment(-reduction)
        })

        batchesUsed.push({
          batchId: batch.id,
          quantity: reduction,
          unitBuyPrice: batch.unitBuyPrice
        })

        const movementRef = doc(collection(db, 'inv_movements'))
        firestoreBatch.set(movementRef, {
          propertyId: authStore.currentPropertyId,
          productId: data.productId,
          batchId: batch.id,
          type: 'SALE',
          quantity: reduction,
          reason: 'Sale',
          date: serverTimestamp()
        })
      }

      if (remainingToReduce > 0) throw new Error(`Insufficient stock for "${data.productName}"`)

      const productRef = doc(db, 'inv_products', data.productId)
      firestoreBatch.update(productRef, {
        currentStock: increment(-data.quantity),
        updatedAt: serverTimestamp()
      })

      const saleAmount = data.quantity * (data.unitSellPrice || 0)
      const profit = saleAmount - itemTotalCost
      
      grandTotalSales += saleAmount
      grandTotalProfit += profit

      receiptItems.push({
        productId: data.productId,
        productName: data.productName,
        quantity: data.quantity,
        unitPrice: data.unitSellPrice,
        total: saleAmount
      })

      const saleRef = doc(collection(db, 'inv_sales'))
      firestoreBatch.set(saleRef, {
        ...data,
        propertyId: authStore.currentPropertyId,
        cycleId: activeCycleId,
        receiptNumber,
        totalCost: itemTotalCost,
        totalSales: saleAmount,
        profit,
        batchesUsed,
        date: serverTimestamp(),
        createdAt: serverTimestamp()
      })
    }

    // 4. Save Transaction/Receipt Record
    const transactionRef = doc(collection(db, 'inv_transactions'))
    const paidAmount = items[0].paidAmount || grandTotalSales
    const balance = grandTotalSales - paidAmount

    const invTransaction = {
      propertyId: authStore.currentPropertyId,
      cycleId: activeCycleId,
      receiptNumber,
      items: receiptItems,
      totalAmount: grandTotalSales,
      totalProfit: grandTotalProfit,
      paidAmount,
      balance,
      paymentMethod: items[0].paymentMethod,
      shift: items[0].shift,
      customerName: items[0].customerName || 'Walk-in',
      staffName: items[0].staffName,
      note: items[0].note || '',
      date: serverTimestamp(),
      createdAt: serverTimestamp()
    }
    firestoreBatch.set(transactionRef, invTransaction)

    // 5. Update Cycle Aggregates
    const cycleRef = doc(db, 'inv_cycles', activeCycleId)
    firestoreBatch.update(cycleRef, {
      totalSales: increment(grandTotalSales),
      totalProfit: increment(grandTotalProfit),
      salesCount: increment(items.length)
    })
    await firestoreBatch.commit()
    return { id: transactionRef.id, receiptNumber, totalAmount: grandTotalSales, items: receiptItems }
  }

  const deleteTransaction = async (receiptNumber, saleId = null) => {
    if (!authStore.currentPropertyId) return
    
    const firestoreBatch = writeBatch(db)

    if (receiptNumber) {
      // 1. Fetch the transaction and related sales
      const txQ = query(collection(db, 'inv_transactions'), where('receiptNumber', '==', receiptNumber), limit(1))
      const salesQ = query(collection(db, 'inv_sales'), where('receiptNumber', '==', receiptNumber))
      
      const [txSnap, salesSnap] = await Promise.all([getDocs(txQ), getDocs(salesQ)])
      if (txSnap.empty) throw new Error('Transaction not found')
      
      const tx = txSnap.docs[0].data()
      
      // 2. Process each sale to restore stock
      for (const sDoc of salesSnap.docs) {
        const s = sDoc.data()
        await _restoreSaleStock(s, firestoreBatch)
        firestoreBatch.delete(sDoc.ref)
      }
      
      // 3. Update Cycle aggregates
      const cycleRef = doc(db, 'inv_cycles', tx.cycleId)
      firestoreBatch.update(cycleRef, {
        totalSales: increment(-tx.totalAmount),
        totalProfit: increment(-tx.totalProfit),
        salesCount: increment(-salesSnap.size)
      })
      
      // 4. Delete transaction record
      firestoreBatch.delete(txSnap.docs[0].ref)
    } else if (saleId) {
      // Legacy Delete (Single Sale)
      const saleRef = doc(db, 'inv_sales', saleId)
      const saleSnap = await getDoc(saleRef)
      if (!saleSnap.exists()) throw new Error('Sale not found')
      
      const s = saleSnap.data()
      await _restoreSaleStock(s, firestoreBatch)
      
      // Update Cycle
      const cycleRef = doc(db, 'inv_cycles', s.cycleId)
      firestoreBatch.update(cycleRef, {
        totalSales: increment(-(s.totalSales || 0)),
        totalProfit: increment(-(s.profit || 0)),
        salesCount: increment(-1)
      })
      
      firestoreBatch.delete(saleRef)
    }
    
    await firestoreBatch.commit()
  }

  // Internal helper to restore stock
  const _restoreSaleStock = async (s, firestoreBatch) => {
    if (!s.batchesUsed) return

    for (const b of s.batchesUsed) {
      const bRef = doc(db, 'inv_batches', b.batchId)
      firestoreBatch.update(bRef, {
        remainingQuantity: increment(b.quantity)
      })
      
      const movRef = doc(collection(db, 'inv_movements'))
      firestoreBatch.set(movRef, {
        propertyId: authStore.currentPropertyId,
        productId: s.productId,
        batchId: b.batchId,
        type: 'RETURN',
        quantity: b.quantity,
        reason: 'Voided Sale',
        date: serverTimestamp()
      })
    }
    
    const pRef = doc(db, 'inv_products', s.productId)
    firestoreBatch.update(pRef, {
      currentStock: increment(s.quantity)
    })
  }

  const fetchTransaction = async (receiptNumber) => {
    // ... same as before ...
    const q = query(
      collection(db, 'inv_transactions'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('receiptNumber', '==', receiptNumber),
      limit(1)
    )
    const snap = await getDocs(q)
    if (snap.empty) return null
    return { id: snap.docs[0].id, ...snap.docs[0].data() }
  }

  return {
    sales,
    loading,
    fetchSales,
    addSale,
    bulkAddSales,
    fetchTransaction,
    deleteTransaction
  }
}
