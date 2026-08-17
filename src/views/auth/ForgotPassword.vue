<template>
  <div id="forgot-section" class="min-vh-100 d-flex align-items-center">
    <div class="container">
      <div class="row justify-content-center">
        <div class="col-md-5">
          <div class="card p-4 border-0 brand-shadow">
            <div class="p-1">
              <!-- Header -->
              <div class="text-center mb-2 mt-3">
                <h1 class="display-6 text-primary">
                  <img src="/assets/img/logo.png" alt="شعار Life Drop" height="50" />
                  Life <span class="text-secondary">Drop</span>
                </h1>
                <p class="h4 mb-3 mt-2">إعادة تعيين كلمة المرور</p>
              </div>

              <form @submit.prevent="onSubmit" novalidate>
                <p class="text-muted small mb-3" style="font-family: 'inter', sans-serif!important;">
                  أدخل <strong>البريد الإلكتروني أو اسم المستخدم</strong> المسجل لإرسال رابط إعادة تعيين كلمة المرور.
                </p>

                <div class="mb-4">
                  <input
                    v-model.trim="form.email"
                    type="text"
                    class="form-control"
                    placeholder="البريد الإلكتروني أو اسم المستخدم"
                    :class="{ 'is-invalid': !!errors.email }"
                    autocomplete="email"
                  />
                  <div v-if="errors.email" class="invalid-feedback">
                    {{ errors.email[0] }}
                  </div>
                </div>

                <!-- Submit -->
                <div class="d-flex justify-content-center mb-3 mt-4">
                  <button
                    type="submit"
                    class="btn btn-primary w-50 px-4 py-2 border-primary text-white"
                    :disabled="isProcessing || !canSubmit"
                    :aria-busy="isProcessing ? 'true' : 'false'"
                  >
                    <span v-if="isProcessing" class="d-inline-flex align-items-center gap-2" aria-live="polite">
                      <span>جارٍ الإرسال…</span>
                      <i class="fas fa-spinner fa-spin text-white" style="font-size:16px" aria-hidden="true"></i>
                    </span>
                    <span v-else>إرسال رابط إعادة التعيين</span>
                  </button>
                </div>
              </form>

              <p class="text-center small mt-4 mb-3">
                <router-link to="/login" class="d-inline-flex align-items-center">
                  <i class="fas fa-arrow-right ms-1"></i>
                  <span class="underline-text">العودة لتسجيل الدخول</span>
                </router-link>
              </p>
            </div>
          </div>
          <!-- /card -->
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast, POSITION } from 'vue-toastification'

import { auth, db } from '@/lib/firebase'
import { fetchSignInMethodsForEmail, sendPasswordResetEmail } from 'firebase/auth'
import { ref as rtdbRef, get, query, orderByChild, equalTo } from 'firebase/database'
import { humanFirebaseError } from '@/firebase/Error'

const router = useRouter()
const toast = useToast()

/* -------- Network timeout helpers -------- */
const NET_TIMEOUT_MS = 12000

class TimeoutError extends Error {
  constructor(message = 'Network timeout') {
    super(message)
    this.name = 'TimeoutError'
  }
}
function withTimeout(promise, ms = NET_TIMEOUT_MS, label = 'request') {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new TimeoutError('يرجى التحقق من اتصال الإنترنت ثم المحاولة مرة أخرى.')),
      ms
    )
  })
  return Promise.race([promise.finally(() => clearTimeout(timer)), timeout])
}
function ensureOnline() {
  return !(typeof navigator !== 'undefined' && navigator && navigator.onLine === false)
}

/* -------- State -------- */
const form = ref({ email: '' })
const errors = ref({})
const isProcessing = ref(false)
const serverError = ref('')

const EMAIL_RE = /.+@.+\..+/

// Disable button until field is plausibly valid
const canSubmit = computed(() => {
  const v = (form.value.email || '').trim()
  if (!v) return false
  if (v.includes('@')) return EMAIL_RE.test(v)
  return v.length >= 2
})

function validateLoginField () {
  const v = (form.value.email || '').trim()
  const e = {}
  if (!v) {
    e.email = ['البريد الإلكتروني أو اسم المستخدم مطلوب']
  } else if (v.includes('@') && !EMAIL_RE.test(v)) {
    e.email = ['أدخل بريدًا إلكترونيًا صحيحًا']
  }
  errors.value = e
  return Object.keys(e).length === 0
}

const toLower = (s='') => String(s).trim().toLowerCase()
const normUser = (u='') => toLower(u)

/**
 * Resolve username/email -> email using the same strategy as login:
 * 1) lookups/username/<EXACT username>  -> uid -> users/<uid>/email
 * 2) lookups/username/<lowercase>       -> uid -> users/<uid>/email
 * 3) usernames/<lowercase>              -> uid -> users/<uid>/email (legacy)
 * 4) users where userNameLower == <lowercase>
 * 5) users where userName == <EXACT username>
 */
async function resolveEmail(loginOrUsername) {
  const raw = String(loginOrUsername || '').trim()
  if (!raw) throw { code: 'auth/user-not-found' }

  if (raw.includes('@')) return toLower(raw)

  // 1) NEW exact-case mapping
  let snap = await withTimeout(
    get(rtdbRef(db, `lookups/username/${raw}`)),
    NET_TIMEOUT_MS,
    'username lookup (exact)'
  )

  // 2) Lowercase compat, then 3) legacy path
  if (!snap.exists()) {
    const lower = toLower(raw)
    snap = await withTimeout(
      get(rtdbRef(db, `lookups/username/${lower}`)),
      NET_TIMEOUT_MS,
      'username lookup (lowercase compat)'
    )
    if (!snap.exists()) {
      snap = await withTimeout(
        get(rtdbRef(db, `usernames/${lower}`)),
        NET_TIMEOUT_MS,
        'username lookup (legacy)'
      )
    }
  }

  if (snap.exists()) {
    const uid = snap.val()
    const emailSnap = await withTimeout(
      get(rtdbRef(db, `users/${uid}/email`)),
      NET_TIMEOUT_MS,
      'email lookup'
    )
    if (emailSnap.exists() && emailSnap.val()) return toLower(emailSnap.val())
  }

  // 4) /users by userNameLower
  const unameLower = normUser(raw)
  const qLower = query(rtdbRef(db, 'users'), orderByChild('userNameLower'), equalTo(unameLower))
  const lowerSnap = await withTimeout(get(qLower), NET_TIMEOUT_MS, 'user lookup')
  if (lowerSnap.exists()) {
    const obj = lowerSnap.val() || {}
    const firstKey = Object.keys(obj)[0]
    if (firstKey && obj[firstKey]?.email) return toLower(obj[firstKey].email)
  }

  // 5) /users by userName (exact case)
  const qCase = query(rtdbRef(db, 'users'), orderByChild('userName'), equalTo(raw))
  const caseSnap = await withTimeout(get(qCase), NET_TIMEOUT_MS, 'user lookup (case)')
  if (caseSnap.exists()) {
    const obj = caseSnap.val() || {}
    const firstKey = Object.keys(obj)[0]
    if (firstKey && obj[firstKey]?.email) return toLower(obj[firstKey].email)
  }

  throw { code: 'auth/user-not-found' }
}

async function onSubmit () {
  serverError.value = ''
  errors.value = {}
  if (!validateLoginField()) return

  // quick offline check
  if (!ensureOnline()) {
    errors.value = { email: ['يبدو أنك غير متصل بالإنترنت. تحقّق من الاتصال ثم حاول مرة أخرى.'] }
    return
  }

  isProcessing.value = true
  try {
    // Resolve to email (or pass-through if already email)
    const email = await withTimeout(resolveEmail(form.value.email), NET_TIMEOUT_MS, 'account lookup')

    // Send the actual reset email
    await withTimeout(
      sendPasswordResetEmail(auth, email, {
        url: `${window.location.origin}/login`,
        handleCodeInApp: false
      }),
      NET_TIMEOUT_MS,
      'password reset request'
    )

    toast.success('تم إرسال رابط إعادة التعيين. افحص بريدك الوارد.', { position: POSITION.TOP_RIGHT })
    setTimeout(() => router.replace('/login'), 1400)

  } catch (err) {
    if (err?.name === 'TimeoutError') {
      const msg = err.message || 'انتهت مهلة الطلب. حاول مرة أخرى.'
      errors.value = { email: [msg] }
      toast.error(msg, { position: POSITION.TOP_RIGHT })
    } else if (err?.code === 'auth/user-not-found') {
      try {
        const email = form.value.email.includes('@')
          ? toLower(form.value.email)
          : await withTimeout(resolveEmail(form.value.email), NET_TIMEOUT_MS, 'account lookup')

        const methods = await withTimeout(fetchSignInMethodsForEmail(auth, email), NET_TIMEOUT_MS, 'sign-in methods check')
        if (methods && methods.includes('google.com') && !methods.includes('password')) {
          const msg = 'هذا الحساب يستخدم تسجيل الدخول عبر Google. الرجاء تسجيل الدخول بواسطة Google.'
          errors.value = { email: [msg] }
          toast.error(msg, { position: POSITION.TOP_RIGHT })
        } else {
          const msg = 'لا يوجد حساب بهذا البريد/اسم المستخدم.'
          errors.value = { email: [msg] }
          toast.error(msg, { position: POSITION.TOP_RIGHT })
        }
      } catch (e2) {
        const msg = e2?.name === 'TimeoutError'
          ? e2.message
          : 'لا يوجد حساب بهذا البريد/اسم المستخدم.'
        errors.value = { email: [msg] }
        toast.error(msg, { position: POSITION.TOP_RIGHT })
      }
    } else {
      const msg = humanFirebaseError(err) || 'تعذّر إرسال رابط إعادة التعيين. حاول مرة أخرى.'
      errors.value = { email: [msg] }
      serverError.value = msg
      toast.error(msg, { position: POSITION.TOP_RIGHT })
    }
  } finally {
    isProcessing.value = false
  }
}
</script>

<style scoped>
.col-md-5 { max-width: 430px; width: 100%; }
.card { border: 0 !important; }
.brand-shadow {
  box-shadow: 0 1rem 2rem rgba(161, 13, 0, 0.28),
              0 0.25rem 0.75rem rgba(161, 13, 0, 0.35);
}
.card-body { padding: 3rem; min-height: 350px; }
.small.text-decoration-underline { text-decoration: underline !important; font-size: 0.66rem; font-family: 'inter', sans-serif!important; }
.small.text-body { font-size: 0.75rem; font-family: 'inter', sans-serif!important; }
.invalid-feedback { display: block; }
.underline-text { text-decoration: underline; }
</style>
