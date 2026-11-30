<template>
  <div class="login-container">
    <div class="login-card">
      <div class="brand">
        <div class="logo-icon">B</div>
        <h2>Bookello Core</h2>
        <p>
          {{ isForgotPassword
            ? 'Enter your email address to receive a password reset link.'
            : isRegistering
              ? 'Register to manage your properties & cashflow.'
              : 'Enter your credentials to access the system.' }}
        </p>
      </div>

      <form @submit.prevent="handleSubmit" class="login-form">
        <div v-if="error" class="alert alert-error">
          {{ errorMessage }}
        </div>
        <div v-if="successMessage" class="alert alert-success">
          {{ successMessage }}
        </div>

        <!-- Forgot password -->
        <template v-if="isForgotPassword">
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" v-model="email" required placeholder="name@company.com" class="input" />
          </div>

          <button type="submit" class="btn btn-primary btn-block animate-btn" :disabled="loading">
            {{ loading ? 'Sending Reset Link...' : 'Send Reset Link' }}
          </button>
        </template>

        <!-- Sign in / Sign up -->
        <template v-else>
          <div v-if="isRegistering" class="form-group">
            <label>Full Name</label>
            <input type="text" v-model="fullName" required placeholder="e.g. John Doe" class="input" />
          </div>

          <div class="form-group">
            <label>Email Address</label>
            <input type="email" v-model="email" required placeholder="name@company.com" class="input" />
          </div>

          <div v-if="isRegistering" class="form-group">
            <label>Primary Property Name</label>
            <input type="text" v-model="propertyName" required placeholder="e.g. Bookello Boutique Hotel" class="input" />
          </div>

          <div class="form-group">
            <div class="password-label-row">
              <label>Password</label>
              <button v-if="!isRegistering" type="button" @click="setForgotPassword(true)" class="btn-forgot-password">
                Forgot password?
              </button>
            </div>
            <input type="password" v-model="password" required placeholder="••••••••" class="input" minlength="6" />
          </div>

          <button type="submit" class="btn btn-primary btn-block animate-btn" :disabled="loading">
            {{ loading
              ? (isRegistering ? 'Creating Workspace...' : 'Signing in...')
              : (isRegistering ? 'Create Workspace' : 'Sign In') }}
          </button>
        </template>
      </form>

      <div class="toggle-mode">
        <button v-if="isForgotPassword" @click="setForgotPassword(false)" class="btn-toggle">
          Back to Sign In
        </button>
        <button v-else @click="toggleMode" class="btn-toggle">
          {{ isRegistering ? 'Already have an account? Sign In' : 'Create a clean new workspace (Sign Up)' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import { auth, db } from '../firebase/config'

const authStore = useAuthStore()
const router = useRouter()

const isRegistering = ref(false)
const isForgotPassword = ref(false)
const fullName = ref('')
const email = ref('')
const propertyName = ref('')
const password = ref('')
const loading = ref(false)
const error = ref(null)
const successMessage = ref(null)

const errorMessage = computed(() => {
  if (!error.value) return ''
  if (error.value.includes('auth/invalid-credential')) return 'Invalid email or password.'
  if (error.value.includes('auth/email-already-in-use')) return 'This email address is already in use.'
  if (error.value.includes('auth/weak-password')) return 'Password must be at least 6 characters.'
  if (error.value.includes('auth/user-not-found')) return 'No account found with this email address.'
  return 'An error occurred: ' + error.value
})

const setForgotPassword = (value) => {
  isForgotPassword.value = value
  error.value = null
  successMessage.value = null
}

const toggleMode = () => {
  isRegistering.value = !isRegistering.value
  isForgotPassword.value = false
  error.value = null
  successMessage.value = null
}

const handleSubmit = async () => {
  if (isForgotPassword.value) {
    await handleForgotPassword()
  } else if (isRegistering.value) {
    await handleRegister()
  } else {
    await handleLogin()
  }
}

const handleForgotPassword = async () => {
  loading.value = true
  error.value = null
  successMessage.value = null
  try {
    const { sendPasswordResetEmail } = await import('firebase/auth')
    await sendPasswordResetEmail(auth, email.value)
    successMessage.value = 'A password reset link has been successfully sent to your email. Please check your inbox. If you do not see it, please check your Spam/Junk folder and mark it as "Not Spam" or add the sender to your contacts to ensure future delivery.'
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const handleLogin = async () => {
  loading.value = true
  error.value = null
  try {
    await authStore.login(email.value, password.value)
    if (email.value === 'adminbookello@gmail.com') {
      const { doc, setDoc } = await import('firebase/firestore')
      await setDoc(doc(db, 'cb_users', authStore.user.uid), {
        email: email.value,
        role: 'admin',
        name: 'Admin User',
        createdAt: new Date()
      }, { merge: true })
      authStore.role = 'admin'
    }
    router.push('/dashboard')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  loading.value = true
  error.value = null
  try {
    const { createUserWithEmailAndPassword } = await import('firebase/auth')
    const userCredential = await createUserWithEmailAndPassword(auth, email.value, password.value)
    const user = userCredential.user

    const { doc, setDoc, addDoc, collection } = await import('firebase/firestore')

    // The new user owns a fresh workspace: their uid is the tenantId
    await setDoc(doc(db, 'cb_users', user.uid), {
      name: fullName.value,
      email: email.value,
      role: 'admin',
      tenantId: user.uid,
      createdAt: new Date()
    })

    const propertyRef = await addDoc(collection(db, 'cb_properties'), {
      name: propertyName.value || 'My Property',
      tenantId: user.uid,
      createdAt: new Date()
    })

    await authStore.init()
    await authStore.selectProperty(propertyRef.id)
    router.push('/dashboard')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  background-color: #f9fafb;
  justify-content: center;
  align-items: center;
  height: 100vh;
  padding: 1.5rem;
  font-family: inherit;
  display: flex;
}
.login-card {
  color: #09090b;
  background: #fff;
  border: 1px solid #e4e4e7;
  border-radius: 1rem;
  width: 100%;
  max-width: 420px;
  padding: 2.5rem;
  transition: all 0.2s ease-in-out;
  box-shadow:
    0 10px 25px -3px #00000008,
    0 4px 6px -2px #00000005;
}
.brand {
  text-align: center;
  margin-bottom: 2.25rem;
}
.logo-icon {
  color: #fff;
  background: #2563eb;
  border-radius: 0.5rem;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  margin: 0 auto 1rem;
  font-size: 1.5rem;
  font-weight: 700;
  display: flex;
}
.brand h2 {
  color: #09090b;
  letter-spacing: -0.02em;
  margin-bottom: 0.375rem;
  font-size: 1.5rem;
  font-weight: 600;
}
.brand p {
  color: #71717a;
  font-size: 0.875rem;
  line-height: 1.5;
}
.login-form {
  flex-direction: column;
  gap: 1.25rem;
  display: flex;
}
.form-group label {
  color: #27272a;
  margin-bottom: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 500;
  display: block;
}
.input {
  color: #09090b;
  background: #fff;
  border: 1px solid #e4e4e7;
  border-radius: 0.5rem;
  outline: none;
  width: 100%;
  padding: 0.625rem 0.875rem;
  font-size: 0.875rem;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px #2563eb1a;
}
.btn-block {
  color: #fff;
  cursor: pointer;
  background: #2563eb;
  border: none;
  border-radius: 0.5rem;
  width: 100%;
  padding: 0.675rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  transition:
    background-color 0.15s,
    transform 0.1s;
}
.btn-block:hover {
  background: #1d4ed8;
}
.btn-block:active {
  transform: scale(0.99);
}
.btn-block:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}
.alert {
  border-radius: 0.5rem;
  margin-bottom: 0.5rem;
  padding: 0.625rem 0.875rem;
  font-size: 0.8125rem;
}
.alert-error {
  color: #991b1b;
  background: #fef2f2;
  border: 1px solid #fecaca;
}
.alert-success {
  color: #166534;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}
.password-label-row {
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.375rem;
  display: flex;
}
.password-label-row label {
  margin-bottom: 0;
}
.btn-forgot-password {
  color: #2563eb;
  cursor: pointer;
  background: 0 0;
  border: none;
  padding: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: color 0.15s;
}
.btn-forgot-password:hover {
  color: #1d4ed8;
  text-decoration: underline;
}
.toggle-mode {
  text-align: center;
  margin-top: 1.5rem;
}
.btn-toggle {
  color: #2563eb;
  cursor: pointer;
  background: 0 0;
  border: none;
  font-size: 0.875rem;
  font-weight: 500;
  transition: color 0.15s;
}
.btn-toggle:hover {
  color: #1d4ed8;
  text-decoration: underline;
}
</style>
