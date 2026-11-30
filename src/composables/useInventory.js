import { ref, computed } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { useInventoryStore } from '../stores/inventory'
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

export function useInventory() {
  const authStore = useAuthStore()
  const inventoryStore = useInventoryStore()
  
  // Bind directly to global reactive store state
  const products = computed(() => inventoryStore.products)
  const activeProducts = computed(() => inventoryStore.activeProducts)
  const loading = computed(() => inventoryStore.loading.products)
  const batchesHistory = computed(() => inventoryStore.batches)
  const loadingBatches = computed(() => inventoryStore.loading.batches)

  const fetchProducts = () => {
    // Products are handled by the store now
    return () => {}
  }

  const fetchAllBatches = () => {
    // Batches are handled by the store now
    return () => {}
  }

  const addProduct = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const product = {
      ...data,
      propertyId: authStore.currentPropertyId,
      currentStock: data.openingStock || 0,
      openingStock: data.openingStock || 0,
      totalValue: (data.openingStock || 0) * (data.unitSellPrice || 0),
      totalCost: (data.openingStock || 0) * (data.unitBuyPrice || 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: 'Active'
    }
    const docRef = await addDoc(collection(db, 'inv_products'), product)

    // Create initial batch for opening stock
    if (data.openingStock > 0) {
      const batchRef = await addDoc(collection(db, 'inv_batches'), {
        productId: docRef.id,
        propertyId: authStore.currentPropertyId,
        quantityReceived: data.openingStock,
        remainingQuantity: data.openingStock,
        unitBuyPrice: data.unitBuyPrice || 0,
        unitSellPrice: data.unitSellPrice || 0,
        dateReceived: new Date(),
        batchNumber: 'INITIAL-STOCK',
        stockSource: 'OPENING_STOCK',
        createdAt: serverTimestamp()
      })

      // Log movement history
      await addDoc(collection(db, 'inv_movements'), {
        propertyId: authStore.currentPropertyId,
        productId: docRef.id,
        batchId: batchRef.id,
        type: 'INTAKE',
        quantity: data.openingStock,
        reason: 'Opening Stock Intake',
        date: serverTimestamp()
      })
    }

    return docRef
  }

  const updateProduct = async (id, data) => {
    const productRef = doc(db, 'inv_products', id)
    return await updateDoc(productRef, {
      ...data,
      updatedAt: serverTimestamp()
    })
  }

  // Soft-delete a product registered by mistake.
  // The product document is kept (marked 'Deleted') so every sale, stock movement,
  // intake and report that references it stays intact. Any stock still on hand is
  // written off with a PRODUCT_DELETED movement so it no longer counts in current
  // stock value, while reports for earlier dates remain unchanged.
  const deleteProduct = async (product, reason = '') => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    if (!authStore.isManager) throw new Error('You do not have permission to delete products.')
    if (!product?.id) throw new Error('No product selected')

    const productRef = doc(db, 'inv_products', product.id)
    const productSnap = await getDoc(productRef)
    if (!productSnap.exists()) throw new Error('Product not found')
    const pData = productSnap.data()
    if (pData.status === 'Deleted') throw new Error('This product has already been deleted.')

    const note = reason.trim()
    const movementReason = note
      ? `Product deleted (registered in error): ${note}`
      : 'Product deleted (registered in error)'

    const firestoreBatch = writeBatch(db)
    let writtenOffQty = 0
    let writtenOffValue = 0

    // 1. Write off stock remaining in batches
    const batchesQ = query(
      collection(db, 'inv_batches'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', product.id),
      where('remainingQuantity', '>', 0)
    )
    const batchesSnap = await getDocs(batchesQ)

    batchesSnap.docs.forEach(batchDoc => {
      const b = batchDoc.data()
      const qty = b.remainingQuantity || 0
      const buyPrice = b.unitBuyPrice || pData.unitBuyPrice || 0
      writtenOffQty += qty
      writtenOffValue += qty * buyPrice

      firestoreBatch.update(batchDoc.ref, {
        remainingQuantity: 0,
        writtenOffAt: serverTimestamp()
      })
      firestoreBatch.set(doc(collection(db, 'inv_movements')), {
        propertyId: authStore.currentPropertyId,
        productId: product.id,
        productName: pData.name || '',
        batchId: batchDoc.id,
        type: 'PRODUCT_DELETED',
        quantity: qty,
        buyPrice,
        reason: movementReason,
        date: serverTimestamp()
      })
    })

    // Legacy products tracked without batches
    if (batchesSnap.empty && (pData.currentStock || 0) > 0) {
      const qty = pData.currentStock
      const buyPrice = pData.unitBuyPrice || 0
      writtenOffQty += qty
      writtenOffValue += qty * buyPrice
      firestoreBatch.set(doc(collection(db, 'inv_movements')), {
        propertyId: authStore.currentPropertyId,
        productId: product.id,
        productName: pData.name || '',
        batchId: null,
        type: 'PRODUCT_DELETED',
        quantity: qty,
        buyPrice,
        reason: movementReason,
        date: serverTimestamp()
      })
    }

    // 2. Mark the product as deleted (kept for history, hidden from active lists)
    firestoreBatch.update(productRef, {
      status: 'Deleted',
      currentStock: 0,
      deletedStockQuantity: writtenOffQty,
      deletedStockValue: writtenOffValue,
      deleteReason: note,
      deletedAt: serverTimestamp(),
      deletedBy: {
        uid: authStore.user?.uid || null,
        email: authStore.user?.email || null
      },
      updatedAt: serverTimestamp()
    })

    await firestoreBatch.commit()
    return { writtenOffQty, writtenOffValue }
  }

  const addBatch = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const firestoreBatch = writeBatch(db)

    // 1. Create inv_intakes document
    const intakeRef = doc(collection(db, 'inv_intakes'))
    const totalCost = data.quantityReceived * data.unitBuyPrice
    
    let paidAmount = 0
    let payableAmount = 0
    let status = 'PAID'

    if (data.stockSource === 'PAID_NOW') {
      paidAmount = totalCost
      status = 'PAID'
    } else if (data.stockSource === 'CREDIT') {
      payableAmount = totalCost
      status = 'UNPAID'
    } else {
      paidAmount = 0
      status = 'PAID'
    }

    const intakeData = {
      propertyId: authStore.currentPropertyId,
      productId: data.productId,
      productName: data.productName || '',
      quantityAdded: data.quantityReceived,
      buyPrice: data.unitBuyPrice,
      totalCost,
      stockSource: data.stockSource || 'PAID_NOW',
      paymentStatus: status,
      paymentMethod: data.paymentMethod || 'Cash',
      paidAmount,
      payableAmount,
      supplier: data.supplier || 'Unknown Supplier',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      sendingBranch: data.sendingBranch || '',
      createdBy: authStore.user?.email?.split('@')[0] || 'System',
      createdAt: serverTimestamp()
    }
    firestoreBatch.set(intakeRef, intakeData)

    // 2. Create the stock batch (inv_batches)
    const batchRef = doc(collection(db, 'inv_batches'))
    const batchData = {
      productId: data.productId,
      propertyId: authStore.currentPropertyId,
      quantityReceived: data.quantityReceived,
      remainingQuantity: data.quantityReceived,
      unitBuyPrice: data.unitBuyPrice,
      unitSellPrice: data.unitSellPrice,
      dateReceived: data.dateReceived || new Date(),
      expiryDate: data.expiryDate || null,
      batchNumber: data.batchNumber || 'AUTO-INTAKE',
      supplier: data.supplier || 'Unknown Supplier',
      stockSource: data.stockSource || 'PAID_NOW',
      intakeId: intakeRef.id,
      createdAt: serverTimestamp()
    }
    firestoreBatch.set(batchRef, batchData)

    // 3. Create movement history
    const movementRef = doc(collection(db, 'inv_movements'))
    firestoreBatch.set(movementRef, {
      propertyId: authStore.currentPropertyId,
      productId: data.productId,
      batchId: batchRef.id,
      type: 'INTAKE',
      quantity: data.quantityReceived,
      reason: `Intake Source: ${data.stockSource || 'PAID_NOW'} (${data.supplier || 'N/A'})`,
      date: serverTimestamp()
    })

    // 4. Update product total stock, average buy price, selling price
    const productRef = doc(db, 'inv_products', data.productId)
    firestoreBatch.update(productRef, {
      currentStock: increment(data.quantityReceived),
      unitBuyPrice: data.unitBuyPrice,
      unitSellPrice: data.unitSellPrice,
      updatedAt: serverTimestamp()
    })

    // 5. IF PAID_NOW: Create cashbook transaction
    if (data.stockSource === 'PAID_NOW' && totalCost > 0) {
      const cbRef = doc(collection(db, 'cb_transactions'))
      firestoreBatch.set(cbRef, {
        propertyId: authStore.currentPropertyId,
        date: serverTimestamp(),
        type: 'expense',
        category: 'Supplies',
        description: `Paid Stock Intake: ${data.productName || 'Product'} (${data.quantityReceived} units)`,
        amountOriginal: totalCost,
        exchangeRate: 1,
        currency: 'RWF',
        amountRWF: totalCost,
        inRWF: 0,
        outRWF: totalCost,
        paymentMethod: data.paymentMethod || 'Cash',
        staffName: authStore.user?.email?.split('@')[0] || 'Inventory System',
        reference: intakeRef.id,
        isInventoryPurchase: true,
        createdAt: serverTimestamp()
      })
    }

    // 6. IF CREDIT / PAY LATER: Create supplier payable
    if (data.stockSource === 'CREDIT' && totalCost > 0) {
      const payableRef = doc(collection(db, 'inv_payables'))
      firestoreBatch.set(payableRef, {
        propertyId: authStore.currentPropertyId,
        supplier: data.supplier || 'Unknown Supplier',
        intakeId: intakeRef.id,
        productName: data.productName || '',
        totalAmount: totalCost,
        amountPaid: 0,
        balance: totalCost,
        dueDate: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'UNPAID',
        createdAt: serverTimestamp()
      })
    }

    await firestoreBatch.commit()
    return batchRef
  }

  const fetchBatches = async (productId) => {
    if (!authStore.currentPropertyId) return []

    const q = query(
      collection(db, 'inv_batches'), 
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', productId),
      where('remainingQuantity', '>', 0),
      orderBy('dateReceived', 'asc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
  }

  // Stock Reduction on batches using FIFO/LIFO
  const deductStockFromBatches = async (productId, quantity, type, reason, firestoreBatch = null) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    
    const isInternalBatch = !firestoreBatch
    const batchObj = firestoreBatch || writeBatch(db)

    // 1. Fetch settings to get FIFO/LIFO method
    const settingsSnap = await getDoc(doc(db, 'cb_settings', authStore.currentPropertyId))
    const method = settingsSnap.exists() ? settingsSnap.data().inventoryMethod || 'FIFO' : 'FIFO'

    // 2. Fetch active batches for product
    const q = query(
      collection(db, 'inv_batches'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', productId),
      where('remainingQuantity', '>', 0)
    )
    const snapshot = await getDocs(q)
    let productBatches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))

    // If no batches exist, create legacy repair batch
    if (productBatches.length === 0) {
      const productRef = doc(db, 'inv_products', productId)
      const productSnap = await getDoc(productRef)
      const pData = productSnap.data()
      
      if (pData && pData.currentStock > 0) {
        const legacyBatch = {
          productId,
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
        batchObj.set(lbRef, legacyBatch)
        productBatches = [{ id: lbRef.id, ...legacyBatch }]
      }
    }

    if (productBatches.length === 0) {
      throw new Error('Out of stock: No active batches found for product.')
    }

    // Sort batches by FIFO/LIFO
    productBatches.sort((a, b) => {
      const dateA = a.dateReceived?.toDate ? a.dateReceived.toDate() : new Date(a.dateReceived)
      const dateB = b.dateReceived?.toDate ? b.dateReceived.toDate() : new Date(b.dateReceived)
      return method === 'FIFO' ? dateA - dateB : dateB - dateA
    })

    let remainingToReduce = quantity
    let totalDeductionCost = 0

    for (const batch of productBatches) {
      if (remainingToReduce <= 0) break

      const reduction = Math.min(batch.remainingQuantity, remainingToReduce)
      remainingToReduce -= reduction
      totalDeductionCost += reduction * (batch.unitBuyPrice || 0)

      const batchRef = doc(db, 'inv_batches', batch.id)
      batchObj.update(batchRef, {
        remainingQuantity: increment(-reduction)
      })

      // Record movement entry for this batch reduction
      const movementRef = doc(collection(db, 'inv_movements'))
      batchObj.set(movementRef, {
        propertyId: authStore.currentPropertyId,
        productId,
        batchId: batch.id,
        type,
        quantity: reduction,
        reason,
        date: serverTimestamp()
      })
    }

    if (remainingToReduce > 0) {
      throw new Error(`Insufficient stock in batches to complete the deduction of ${quantity} units.`)
    }

    if (isInternalBatch) {
      await batchObj.commit()
    }

    return totalDeductionCost
  }

  // Stock Increase on batches (e.g. Audit adjustments)
  const increaseStockInBatches = async (productId, quantity, type, reason, firestoreBatch = null) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    
    const isInternalBatch = !firestoreBatch
    const batchObj = firestoreBatch || writeBatch(db)

    // 1. Fetch newest active batch for product
    const q = query(
      collection(db, 'inv_batches'),
      where('propertyId', '==', authStore.currentPropertyId),
      where('productId', '==', productId)
    )
    const snapshot = await getDocs(q)
    const productBatches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))

    if (productBatches.length > 0) {
      // Find the newest batch based on dateReceived
      productBatches.sort((a, b) => {
        const dateA = a.dateReceived?.toDate ? a.dateReceived.toDate() : new Date(a.dateReceived)
        const dateB = b.dateReceived?.toDate ? b.dateReceived.toDate() : new Date(b.dateReceived)
        return dateB - dateA
      })

      const newestBatch = productBatches[0]
      const batchRef = doc(db, 'inv_batches', newestBatch.id)
      batchObj.update(batchRef, {
        remainingQuantity: increment(quantity)
      })

      // Record movement
      const movementRef = doc(collection(db, 'inv_movements'))
      batchObj.set(movementRef, {
        propertyId: authStore.currentPropertyId,
        productId,
        batchId: newestBatch.id,
        type,
        quantity,
        reason,
        date: serverTimestamp()
      })
    } else {
      // Create a new batch
      const productRef = doc(db, 'inv_products', productId)
      const productSnap = await getDoc(productRef)
      const p = productSnap.data() || {}

      const newBatchRef = doc(collection(db, 'inv_batches'))
      batchObj.set(newBatchRef, {
        productId,
        propertyId: authStore.currentPropertyId,
        quantityReceived: quantity,
        remainingQuantity: quantity,
        unitBuyPrice: p.unitBuyPrice || 0,
        unitSellPrice: p.unitSellPrice || 0,
        dateReceived: new Date(),
        batchNumber: 'AUDIT-ADJUST',
        stockSource: 'OPENING_STOCK',
        createdAt: serverTimestamp()
      })

      // Record movement
      const movementRef = doc(collection(db, 'inv_movements'))
      batchObj.set(movementRef, {
        propertyId: authStore.currentPropertyId,
        productId,
        batchId: newBatchRef.id,
        type,
        quantity,
        reason,
        date: serverTimestamp()
      })
    }

    if (isInternalBatch) {
      await batchObj.commit()
    }
  }

  // Centralized adjustments wrapper (Wastage, Expiry, Transfer)
  const recordAdjustment = async (productId, quantity, type, reason) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const firestoreBatch = writeBatch(db)

    // 1. Adjust batches and movements
    if (['WASTAGE', 'EXPIRED', 'TRANSFER', 'AUDIT_DECREASE'].includes(type)) {
      await deductStockFromBatches(productId, quantity, type, reason, firestoreBatch)
      
      // 2. Decrement product current stock
      const productRef = doc(db, 'inv_products', productId)
      firestoreBatch.update(productRef, {
        currentStock: increment(-quantity),
        updatedAt: serverTimestamp()
      })
    } else if (['AUDIT_INCREASE', 'RETURN', 'INTAKE'].includes(type)) {
      await increaseStockInBatches(productId, quantity, type, reason, firestoreBatch)

      // 2. Increment product current stock
      const productRef = doc(db, 'inv_products', productId)
      firestoreBatch.update(productRef, {
        currentStock: increment(quantity),
        updatedAt: serverTimestamp()
      })
    }

    await firestoreBatch.commit()
  }

  // Reactive valuations computed properties
  const valuations = computed(() => {
    const list = products.value
    const allBatches = inventoryStore.batches
    const allSales = inventoryStore.sales

    const stats = {
      RWF: { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 },
      USD: { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 },
      EUR: { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
    }

    // 1. Calculate values from batches
    allBatches.forEach(b => {
      const p = list.find(prod => prod.id === b.productId)
      const currency = p?.currency || b.currency || 'RWF'
      if (!stats[currency]) stats[currency] = { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
      
      stats[currency].historicalPurchaseValue += (b.quantityReceived || 0) * (b.unitBuyPrice || 0)
      stats[currency].currentStockValue += (b.remainingQuantity || 0) * (b.unitBuyPrice || 0)
      stats[currency].expectedSalesValue += (b.remainingQuantity || 0) * (b.unitSellPrice || 0)
    })

    // Fallback for products with no batches
    list.forEach(p => {
      const hasBatches = allBatches.some(b => b.productId === p.id)
      if (!hasBatches) {
        const currency = p.currency || 'RWF'
        if (!stats[currency]) stats[currency] = { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
        
        stats[currency].historicalPurchaseValue += (p.openingStock || 0) * (p.unitBuyPrice || 0)
        stats[currency].currentStockValue += (p.currentStock || 0) * (p.unitBuyPrice || 0)
        stats[currency].expectedSalesValue += (p.currentStock || 0) * (p.unitSellPrice || 0)
      }
    })

    // Expected Profit
    Object.keys(stats).forEach(curr => {
      stats[curr].expectedProfit = stats[curr].expectedSalesValue - stats[curr].currentStockValue
    })

    // 2. Sold Stock Cost from Sales
    allSales.forEach(s => {
      const currency = s.currency || 'RWF'
      if (!stats[currency]) stats[currency] = { currentStockValue: 0, historicalPurchaseValue: 0, expectedSalesValue: 0, expectedProfit: 0, soldStockCost: 0 }
      stats[currency].soldStockCost += (s.totalCost || 0)
    })

    return stats
  })

  // Product-level metrics details helper
  const getProductValuation = (product) => {
    const allBatches = inventoryStore.batches
    const allSales = inventoryStore.sales

    const productBatches = allBatches.filter(b => b.productId === product.id)
    const productSales = allSales.filter(s => s.productId === product.id)

    let historicalPurchaseValue = 0
    let currentStockValue = 0
    let expectedSalesValue = 0

    if (productBatches.length > 0) {
      productBatches.forEach(b => {
        historicalPurchaseValue += (b.quantityReceived || 0) * (b.unitBuyPrice || 0)
        currentStockValue += (b.remainingQuantity || 0) * (b.unitBuyPrice || 0)
        expectedSalesValue += (b.remainingQuantity || 0) * (b.unitSellPrice || 0)
      })
    } else {
      historicalPurchaseValue = (product.openingStock || 0) * (product.unitBuyPrice || 0)
      currentStockValue = (product.currentStock || 0) * (product.unitBuyPrice || 0)
      expectedSalesValue = (product.currentStock || 0) * (product.unitSellPrice || 0)
    }

    const expectedProfit = expectedSalesValue - currentStockValue
    const soldStockCost = productSales.reduce((sum, s) => sum + (s.totalCost || 0), 0)

    return {
      historicalPurchaseValue,
      currentStockValue,
      expectedSalesValue,
      expectedProfit,
      soldStockCost
    }
  }

  return {
    products,
    activeProducts,
    loading,
    batchesHistory,
    loadingBatches,
    fetchProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    addBatch,
    fetchBatches,
    fetchAllBatches,
    deductStockFromBatches,
    increaseStockInBatches,
    recordAdjustment,
    valuations,
    getProductValuation
  }
}
