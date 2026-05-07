import { computed } from 'vue'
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
  const products = computed(() => inventoryStore.products)
  const loading = computed(() => inventoryStore.loading.products)

  const fetchProducts = () => {
    // Products are handled by the store now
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
      await addDoc(collection(db, 'inv_batches'), {
        productId: docRef.id,
        propertyId: authStore.currentPropertyId,
        quantityReceived: data.openingStock,
        remainingQuantity: data.openingStock,
        unitBuyPrice: data.unitBuyPrice || 0,
        unitSellPrice: data.unitSellPrice || 0,
        dateReceived: new Date(),
        batchNumber: 'INITIAL-STOCK',
        createdAt: serverTimestamp()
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

  const addBatch = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')

    const batchData = {
      ...data,
      propertyId: authStore.currentPropertyId,
      remainingQuantity: data.quantityReceived,
      createdAt: serverTimestamp()
    }

    // 1. Add the batch
    const batchRef = await addDoc(collection(db, 'inv_batches'), batchData)

    // 2. Update product total stock and cost/value
    const productRef = doc(db, 'inv_products', data.productId)
    const productSnap = await getDoc(productRef)
    
    if (productSnap.exists()) {
      const p = productSnap.data()
      await updateDoc(productRef, {
        currentStock: increment(data.quantityReceived),
        totalCost: increment(data.quantityReceived * data.unitBuyPrice),
        totalValue: increment(data.quantityReceived * data.unitSellPrice)
      })
    }

    // 3. Record movement
    await addDoc(collection(db, 'inv_movements'), {
      propertyId: authStore.currentPropertyId,
      productId: data.productId,
      type: 'IN',
      quantity: data.quantityReceived,
      batchId: batchRef.id,
      reason: 'New Batch Received',
      date: serverTimestamp()
    })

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

  return {
    products,
    loading,
    fetchProducts,
    addProduct,
    updateProduct,
    addBatch,
    fetchBatches
  }
}
