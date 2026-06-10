<template>
  <div class="login-container">
    <div class="login-card">
      <div class="brand">
        <div class="logo-icon">B</div>
        <h2>Bookello Core</h2>
        <p>Enter your credentials to access the system.</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div v-if="error" class="alert alert-error">
          {{ errorMessage }}
        </div>

        <div class="form-group">
          <label>Email Address</label>
          <input 
            type="email" 
            v-model="email" 
            required 
            placeholder="name@company.com"
            class="input"
          />
        </div>

        <div class="form-group">
          <label>Password</label>
          <input 
            type="password" 
            v-model="password" 
            required 
            placeholder="••••••••"
            class="input"
          />
        </div>

        <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
          {{ loading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref(null)

const errorMessage = computed(() => {
  if (!error.value) return ''
  if (error.value.includes('auth/invalid-credential')) return 'Invalid email or password.'
  return 'An error occurred: ' + error.value
})

const handleLogin = async () => {
  loading.value = true
  error.value = null
  try {
    await authStore.login(email.value, password.value)
    if (email.value === 'admin@bookello.com') {
      const { doc, setDoc } = await import('firebase/firestore')
      const { db } = await import('../firebase/config')
      await setDoc(doc(db, 'cb_users', authStore.user.uid), {
        email: email.value,
        role: 'admin',
        name: 'Admin User',
        createdAt: new Date()
      }, { merge: true })
      authStore.role = 'admin'
    }
    router.push('/')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
}

.login-card {
  background: white;
  padding: 2.5rem;
  border-radius: 1.5rem;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.brand {
  text-align: center;
  margin-bottom: 2rem;
}

.logo-icon {
  width: 48px;
  height: 48px;
  background: var(--primary);
  color: white;
  font-weight: 800;
  font-size: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  margin: 0 auto 1rem;
}

.brand h2 {
  font-size: 1.5rem;
  color: var(--text-dark);
  margin-bottom: 0.5rem;
}

.brand p {
  font-size: 0.875rem;
  color: var(--text-muted);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-group label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.btn-block {
  width: 100%;
  padding: 0.875rem;
  font-weight: 600;
  font-size: 1rem;
}

.alert {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.alert-error {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
</style>
