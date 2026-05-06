import { ref, onMounted, computed } from 'vue'
import { db } from '../firebase/config'
import { useAuthStore } from '../stores/auth'
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  where
} from 'firebase/firestore'

export function usePayroll() {
  const authStore = useAuthStore()
  const staff = ref([])
  const payrollHistory = ref([])
  const loading = ref(true)

  // Fetch staff for current property
  const fetchStaff = () => {
    if (!authStore.currentPropertyId) return () => {}
    
    loading.value = true
    const q = query(
      collection(db, 'cb_staff'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('name', 'asc')
    )
    
    return onSnapshot(q, (snapshot) => {
      staff.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      loading.value = false
    })
  }

  // Add new staff to current property
  const addStaff = async (data) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    
    return await addDoc(collection(db, 'cb_staff'), {
      ...data,
      propertyId: authStore.currentPropertyId,
      createdAt: serverTimestamp()
    })
  }

  // Process payroll logic
  const calculatePayroll = (baseSalary, daysWorked, advances = 0, deductions = 0) => {
    const grossPay = (baseSalary / 30) * daysWorked
    const netPay = grossPay - advances - deductions
    return {
      grossPay: Math.round(grossPay),
      netPay: Math.round(netPay)
    }
  }

  const savePayroll = async (payrollData) => {
    if (!authStore.currentPropertyId) throw new Error('No property selected')
    
    return await addDoc(collection(db, 'cb_payroll'), {
      ...payrollData,
      propertyId: authStore.currentPropertyId,
      processedAt: serverTimestamp()
    })
  }

  const fetchPayrollHistory = () => {
    if (!authStore.currentPropertyId) return () => {}
    
    const q = query(
      collection(db, 'cb_payroll'), 
      where('propertyId', '==', authStore.currentPropertyId),
      orderBy('processedAt', 'desc')
    )
    
    return onSnapshot(q, (snapshot) => {
      payrollHistory.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    })
  }

  return {
    staff,
    payrollHistory,
    loading,
    fetchStaff,
    addStaff,
    calculatePayroll,
    savePayroll,
    fetchPayrollHistory
  }
}
