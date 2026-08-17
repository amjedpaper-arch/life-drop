// src/composables/useGoogleAuth.js
import { ref } from 'vue'
import { signOut } from 'firebase/auth'
import {
  auth,
  signInWithGoogle,
  ensureUserRecord,
  getSignInMethods,
} from '@/lib/firebase'

export function useGoogleAuth () {
  const currentUser = ref(null)

  async function login () {
    const user = await signInWithGoogle()
    currentUser.value = user

    // Optional: prevent confusion if password account exists
    if (user.email) {
      const methods = await getSignInMethods(user.email)
      if (methods.includes('password')) {
        // Handle informing the user in the UI as you like
        // (e.g., throw new Error('Email already registered via password'))
      }
    }

    await ensureUserRecord(user)
    return user
  }

  async function logout () {
    await signOut(auth)
    currentUser.value = null
  }

  return { currentUser, login, logout }
}
