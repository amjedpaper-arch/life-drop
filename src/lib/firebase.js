
import { auth, db, googleProvider } from '@/firebase/config'
import {
  onAuthStateChanged,
  getIdTokenResult,
  sendEmailVerification as fbSendEmailVerification,
  signInWithPopup,
  fetchSignInMethodsForEmail,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  ref as dbRef,
  child,
  get,
  set,
  update,
  query,
  orderByChild,
  equalTo,
} from 'firebase/database'
import { humanFirebaseError } from '@/firebase/Error'

// Re-export base handles
export { auth, db, googleProvider }

/* =========================
 * Helpers
 * =======================*/
const normEmail = (e) => (e || '').trim().toLowerCase()

/* =========================
 * Auth state + claims
 * =======================*/
export function subscribeToAuth(handler) {
  return onAuthStateChanged(auth, handler)
}

export async function refreshClaims(user = auth.currentUser) {
  if (!user) throw new Error('No authenticated user')
  return await getIdTokenResult(user, true) // force refresh
}

/* =========================
 * Email verification
 * =======================*/
export async function sendVerification(user, actionCodeSettings) {
  if (!user) throw new Error('No authenticated user to verify')
  const fallback = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: false,
  }
  await fbSendEmailVerification(user, actionCodeSettings || fallback)
  return true
}
// Back-compat alias so imports like { sendEmailVerification } still work
export { sendVerification as sendEmailVerification }

/* =========================
 * Google sign-in
 * =======================*/
export async function signInWithGoogle() {
  const { user } = await signInWithPopup(auth, googleProvider)
  return user
}

export async function getSignInMethods(email) {
  const e = normEmail(email)
  if (!e) return []
  return await fetchSignInMethodsForEmail(auth, e)
}

/* =========================
 * Email/password auth
 * =======================*/
export async function signUpWithEmailAndPassword(email, password) {
  const e = normEmail(email)
  const cred = await createUserWithEmailAndPassword(auth, e, password)
  return cred.user
}

export async function loginWithEmailAndPassword(email, password) {
  const e = normEmail(email)
  const cred = await signInWithEmailAndPassword(auth, e, password)
  return cred.user
}

export async function signOutUser() {
  await signOut(auth)
}

/* =========================
 * RTDB: users collection
 * =======================*/
export async function ensureUserRecord(user, extra = {}) {
  if (!user?.uid) throw new Error('ensureUserRecord: missing user')
  const uref = child(dbRef(db), `users/${user.uid}`)
  const snap = await get(uref)
  if (!snap.exists()) {
    const username = sanitizeDisplayNameToUsername(user.displayName)
    await set(uref, {
      email: normEmail(user.email),
      userName: username,
      phone: user.phoneNumber || '',
      createdAt: Date.now(),
      ...extra,
    })
  }
}

export async function updateUserRecord(uid, patch) {
  if (!uid) throw new Error('updateUserRecord: missing uid')
  const uref = child(dbRef(db), `users/${uid}`)
  await update(uref, patch)
}

/* =========================
 * RTDB: uniqueness checks
 * =======================*/
export async function isEmailTaken(emailLower) {
  const q = query(dbRef(db, 'users'), orderByChild('email'), equalTo(normEmail(emailLower)))
  const snap = await get(q)
  return snap.exists()
}

export async function isUsernameTaken(userName) {
  const q = query(dbRef(db, 'users'), orderByChild('userName'), equalTo(userName))
  const snap = await get(q)
  return snap.exists()
}

/**
 * Supports BOTH signatures:
 *   checkUserUniqueness({ emailLower, userName })
 *   checkUserUniqueness(emailLower, userName)
 */
export async function checkUserUniqueness(arg1, arg2) {
  let emailLower = ''
  let userName = ''
  if (typeof arg1 === 'string') {
    emailLower = arg1 || ''
    userName   = arg2 || ''
  } else {
    emailLower = arg1?.emailLower || ''
    userName   = arg1?.userName   || ''
  }

  const [emailTaken, userNameTaken] = await Promise.all([
    emailLower ? isEmailTaken(emailLower) : Promise.resolve(false),
    userName   ? isUsernameTaken(userName) : Promise.resolve(false),
  ])
  return { emailTaken, userNameTaken }
}

/* =========================
 * LocalStorage helpers
 * =======================*/
export function savePrefill(payload) {
  try { localStorage.setItem('ld_prefill', JSON.stringify(payload)) } catch {}
}
export function loadPrefill() {
  try {
    const raw = localStorage.getItem('ld_prefill')
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}
export function clearPrefill() {
  try { localStorage.removeItem('ld_prefill') } catch {}
}

/* =========================
 * Utilities
 * =======================*/
export function sanitizeDisplayNameToUsername(name) {
  if (!name) return `g_${Date.now()}`
  return String(name).trim().replace(/\s+/g, '_').slice(0, 15)
}
export async function withFriendlyErrors(fn) {
  try {
    return await fn()
  } catch (e) {
    const msg = humanFirebaseError(e)
    const err = new Error(msg)
   
    err.raw = e
    throw err
  }
}
