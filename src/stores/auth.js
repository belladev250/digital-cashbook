import { defineStore } from 'pinia'
import { auth, db } from '../firebase/config'
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    role: null,
    properties: [],
    currentPropertyId: localStorage.getItem('lastPropertyId') || null,
    loading: true,
    error: null
  }),

  actions: {
    async init() {
      return new Promise((resolve) => {
        onAuthStateChanged(auth, async (user) => {
          if (user) {
            this.user = user
            await this.fetchUserRole(user.uid)
            await this.fetchProperties()
            
            // Set default property if none selected
            if (!this.currentPropertyId && this.properties.length > 0) {
              this.currentPropertyId = this.properties[0].id
            }
          } else {
            this.user = null
            this.role = null
          }
          this.loading = false
          resolve(user)
        })
      })
    },

    async fetchUserRole(uid) {
      try {
        const userDoc = await getDoc(doc(db, 'cb_users', uid))
        if (userDoc.exists()) {
          this.role = userDoc.data().role
        } else {
          // Check if any users exist in the system
          const { collection, getDocs, limit, query } = await import('firebase/firestore')
          const usersSnap = await getDocs(query(collection(db, 'cb_users'), limit(1)))
          
          if (usersSnap.empty) {
            // No users exist yet! Make this user the first Admin
            const { setDoc } = await import('firebase/firestore')
            await setDoc(doc(db, 'cb_users', uid), {
              email: this.user.email,
              role: 'admin',
              name: 'Initial Admin',
              createdAt: new Date()
            })
            this.role = 'admin'
          } else {
            this.role = 'accountant' // Default for others
          }
        }
      } catch (err) {
        console.error("Error fetching role:", err)
      }
    },

    async fetchProperties() {
      try {
        const { collection, getDocs, query, where } = await import('firebase/firestore')
        let snap = { empty: true, docs: [] };
        
        if (this.role === 'admin') {
          // Admins see all properties
          const q = query(collection(db, 'cb_properties'))
          snap = await getDocs(q)
        } else {
          // Others see only properties they are assigned to
          // This assumes a 'users' array in property doc or a mapping collection
          // For now, let's assume they have a 'propertyIds' array in their user doc
          const userDoc = await getDoc(doc(db, 'cb_users', this.user.uid))
          const propertyIds = userDoc.data()?.propertyIds || []
          
          if (propertyIds.length === 0) {
            this.properties = []
            return
          }
          
          const chunkSize = 30;
          const propertyPromises = [];
          for (let i = 0; i < propertyIds.length; i += chunkSize) {
            const chunk = propertyIds.slice(i, i + chunkSize);
            const q = query(collection(db, 'cb_properties'), where('__name__', 'in', chunk));
            propertyPromises.push(getDocs(q));
          }
          
          const snaps = await Promise.all(propertyPromises);
          snap = {
            empty: snaps.every(s => s.empty),
            docs: snaps.flatMap(s => s.docs)
          };
        }
        if (snap.empty && this.role === 'admin') {
          const { addDoc } = await import('firebase/firestore')
          const newDoc = await addDoc(collection(db, 'cb_properties'), {
            name: 'Default Property',
            createdAt: new Date()
          })
          this.properties = [{ id: newDoc.id, name: 'Default Property' }]
          this.currentPropertyId = newDoc.id
          localStorage.setItem('lastPropertyId', newDoc.id)
        } else {
          this.properties = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))

          // If current property is not in the list, reset it
          if (this.currentPropertyId && !this.properties.find(p => p.id === this.currentPropertyId)) {
            this.currentPropertyId = this.properties[0]?.id || null
          }
        }
      } catch (err) {
        console.error("Error fetching properties:", err)
      }
    },

    async selectProperty(id) {
      this.currentPropertyId = id
      localStorage.setItem('lastPropertyId', id)
      // We might want to reload data here or trigger a refresh
    },

    async login(email, password) {
      this.error = null
      try {
        const res = await signInWithEmailAndPassword(auth, email, password)
        this.user = res.user
        await this.fetchUserRole(res.user.uid)
        return res.user
      } catch (err) {
        this.error = err.message
        throw err
      }
    },

    async logout() {
      try {
        await signOut(auth)
        this.user = null
        this.role = null
        this.properties = []
        this.currentPropertyId = null
        localStorage.removeItem('lastPropertyId')
        
        // Redirect will be handled by the router guard or we can do it manually
        window.location.href = '/login'
      } catch (err) {
        console.error("Logout error:", err)
      }
    }
  },

  getters: {
    isAdmin: (state) => state.role === 'admin',
    isManager: (state) => state.role === 'manager' || state.role === 'admin',
    isAccountant: (state) => state.role === 'accountant' || state.role === 'manager' || state.role === 'admin',
    isAuthenticated: (state) => !!state.user,
    currentProperty: (state) => state.properties.find(p => p.id === state.currentPropertyId)
  }
})
