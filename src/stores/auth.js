import { defineStore } from 'pinia'
import { auth, db } from '../firebase/config'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'

const SUPER_ADMIN_EMAIL = 'adminbookello@gmail.com'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    role: null,
    tenantId: null,
    properties: [],
    currentPropertyId: localStorage.getItem('lastPropertyId') || null,
    loading: true,
    error: null,
    isSuspended: false
  }),

  actions: {
    async init() {
      return new Promise((resolve) => {
        onAuthStateChanged(auth, async (user) => {
          if (user) {
            this.user = user
            try {
              this.isSuspended = false
              await this.fetchUserRole(user.uid)
              await this.fetchProperties()

              // Set default property if none selected
              if (!this.currentPropertyId && this.properties.length > 0) {
                this.currentPropertyId = this.properties[0].id
              }
            } catch (err) {
              console.error('Auth init error:', err)
              this.isSuspended = true
              this.user = null
              this.role = null
              this.tenantId = null
              this.properties = []
              this.currentPropertyId = null
              await signOut(auth)
            }
          } else {
            this.user = null
            this.role = null
            this.tenantId = null
            this.isSuspended = false
          }
          this.loading = false
          resolve(user)
        })
      })
    },

    async fetchUserRole(uid) {
      try {
        const { doc, getDoc, setDoc, collection, getDocs, query, limit, writeBatch } =
          await import('firebase/firestore')

        const userRef = doc(db, 'cb_users', uid)
        const userDoc = await getDoc(userRef)
        let role = 'accountant'
        let tenantId = uid

        if (userDoc.exists()) {
          const data = userDoc.data()
          role = data.role
          tenantId = data.tenantId || uid
          this.role = role
          this.tenantId = tenantId

          if (data.status === 'suspended') {
            this.isSuspended = true
            throw new Error('Your account has been suspended by the platform administrator.')
          }

          // Staff accounts inherit the suspension status of their workspace owner
          if (role !== 'admin') {
            const ownerDoc = await getDoc(doc(db, 'cb_users', tenantId))
            if (ownerDoc.exists() && ownerDoc.data().status === 'suspended') {
              this.isSuspended = true
              throw new Error('Your workspace has been suspended. Please contact your workspace administrator.')
            }
          }

          if (!data.tenantId) {
            await setDoc(userRef, { tenantId: uid }, { merge: true })
          }
        } else {
          // Check if any users exist in the system
          const usersSnap = await getDocs(query(collection(db, 'cb_users'), limit(1)))

          if (usersSnap.empty) {
            // No users exist yet! Make this user the first Admin
            await setDoc(userRef, {
              email: this.user.email,
              role: 'admin',
              tenantId: uid,
              name: 'Initial Admin',
              createdAt: new Date()
            })
            this.role = 'admin'
            this.tenantId = uid
          } else {
            await setDoc(userRef, {
              email: this.user.email,
              role: 'accountant',
              tenantId: uid,
              name: 'Staff Account',
              createdAt: new Date()
            })
            this.role = 'accountant'
            this.tenantId = uid
          }
        }

        // One-time backfill: tag legacy properties/users with this admin's tenantId
        if (this.role === 'admin' && this.tenantId === uid) {
          const batch = writeBatch(db)
          let needsCommit = false

          const propsSnap = await getDocs(query(collection(db, 'cb_properties')))
          propsSnap.forEach((d) => {
            if (!d.data().tenantId) {
              batch.update(d.ref, { tenantId: uid })
              needsCommit = true
            }
          })

          const usersSnap = await getDocs(query(collection(db, 'cb_users')))
          usersSnap.forEach((d) => {
            if (!d.data().tenantId) {
              batch.update(d.ref, { tenantId: uid })
              needsCommit = true
            }
          })

          if (needsCommit) {
            await batch.commit()
            console.log('Automatic multi-tenancy legacy backfill completed safely.')
          }
        }
      } catch (err) {
        console.error('Error fetching role / migration:', err)
        throw err
      }
    },

    async fetchProperties() {
      try {
        const { collection, getDocs, query, where, addDoc } = await import('firebase/firestore')
        let snap = { empty: true, docs: [] }

        if (this.role === 'admin') {
          // Admins see all properties in their own workspace
          snap = await getDocs(
            query(collection(db, 'cb_properties'), where('tenantId', '==', this.tenantId))
          )
        } else {
          // Others see only properties they are assigned to (propertyIds on their user doc)
          const userDoc = await getDoc(doc(db, 'cb_users', this.user.uid))
          const propertyIds = userDoc.data()?.propertyIds || []

          if (propertyIds.length === 0) {
            this.properties = []
            return
          }

          const chunkSize = 30
          const propertyPromises = []
          for (let i = 0; i < propertyIds.length; i += chunkSize) {
            const chunk = propertyIds.slice(i, i + chunkSize)
            const q = query(collection(db, 'cb_properties'), where('__name__', 'in', chunk))
            propertyPromises.push(getDocs(q))
          }

          const snaps = await Promise.all(propertyPromises)
          snap = {
            empty: snaps.every(s => s.empty),
            docs: snaps.flatMap(s => s.docs)
          }
        }

        if (snap.empty && this.role === 'admin') {
          const newDoc = await addDoc(collection(db, 'cb_properties'), {
            name: 'Default Property',
            tenantId: this.tenantId,
            createdAt: new Date()
          })
          this.properties = [{ id: newDoc.id, name: 'Default Property', tenantId: this.tenantId }]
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
        console.error('Error fetching properties:', err)
      }
    },

    async selectProperty(id) {
      this.currentPropertyId = id
      localStorage.setItem('lastPropertyId', id)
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
        window.location.href = '/login'
      } catch (err) {
        console.error('Logout error:', err)
      }
    }
  },

  getters: {
    isAdmin: (state) => state.role === 'admin',
    isManager: (state) => state.role === 'manager' || state.role === 'admin',
    isAccountant: (state) => state.role === 'accountant' || state.role === 'manager' || state.role === 'admin',
    isAuthenticated: (state) => !!state.user,
    isSuperAdmin: (state) => state.user?.email === SUPER_ADMIN_EMAIL,
    currentProperty: (state) => state.properties.find(p => p.id === state.currentPropertyId)
  }
})
