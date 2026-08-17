<template>
  <div id="login-section" class="min-vh-100 d-flex align-items-center">
    <div class="container">
      <div class="row justify-content-center">
        <div class="col-md-5">
          <div class="card p-4 border-0 brand-shadow">
            <div class="p-2">
              <div class="text-center mb-4 mt-3">
                <h1 class="display-6 text-primary">
                  <img src="/assets/img/logo.png" alt="شعار Life Drop" height="50" />
                  Life <span class="text-secondary">Drop</span>
                </h1>
                <p class="h4 mt-0">تسجيل الدخول</p>
              </div>

              <form @submit.prevent="handleLogin" novalidate>
                <div class="mb-3">
                  <input
                    v-model.trim="form.login"
                    type="text"
                    class="form-control"
                    placeholder="البريد الإلكتروني أو اسم المستخدم"
                    :class="{ 'is-invalid': !!errors.login }"
                    autocomplete="username"
                    autofocus
                  />
                  <div v-if="errors.login" class="invalid-feedback">
                    {{ errors.login[0] }}
                  </div>
                </div>

                <div class="mb-2">
                  <div :class="['pwd-wrapper', { invalid: !!errors.password }]">
                    <input
                      v-model="form.password"
                      :type="showPassword ? 'text' : 'password'"
                      class="form-control pwd-input"
                      placeholder="كلمة المرور"
                      autocomplete="current-password"
                    />
                    <i
                      :class="['pwd-icon', showPassword ? 'fas fa-eye' : 'fas fa-eye-slash']"
                      @click="showPassword = !showPassword"
                    />
                  </div>
                  <div v-if="errors.password" class="invalid-feedback d-block">
                    {{ errors.password[0] }}
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <span class="small text-body">جديد هنا؟</span>
                    <router-link to="/register" class="small text-decoration-underline text-primary ms-1">
                      إنشاء حساب
                    </router-link>
                  </div>
                  <router-link to="/forgot-password" class="small text-decoration-underline">
                    نسيت كلمة المرور؟
                  </router-link>
                </div>

                <!-- Submit -->
                <div class="d-flex justify-content-center mb-3">
                  <button
                    type="submit"
                    class="btn btn-primary w-50 px-4 py-2 border-primary text-white"
                    :disabled="isProcessing || !canSubmit"
                    :aria-busy="isProcessing ? 'true' : 'false'"
                  >
                    <span v-if="isProcessing" class="d-inline-flex align-items-center gap-2" aria-live="polite">
                      <span>جارٍ تسجيل الدخول…</span>
                      <i class="fas fa-spinner fa-spin text-white" style="font-size:16px" aria-hidden="true"></i>
                    </span>
                    <span v-else>تسجيل الدخول</span>
                  </button>
                </div>

                <hr class="my-0" />
                <p class="text-center my-1" style="font-size:.75rem; color:#000000">أو</p>

                <button
                  type="button"
                  class="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-2 mb-3"
                  @click="handleGoogleLogin"
                  :disabled="loading || isProcessing"
                  :aria-busy="loading ? 'true' : 'false'"
                >
                  <img src="/assets/img/google.png" alt="Google" height="18" />
                  <span v-if="!loading">تسجيل الدخول عبر Google</span>
                  <span v-else class="d-inline-flex align-items-center gap-2">
                    <span>جارٍ الاتصال…</span>
                    <i class="fas fa-spinner fa-spin" style="font-size:16px" aria-hidden="true"></i>
                  </span>
                </button>
              </form>

            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useToast, POSITION } from 'vue-toastification'
import { useRoute, useRouter } from 'vue-router'
import { humanFirebaseError } from '@/firebase/Error'
import { auth, db, googleProvider } from '@/lib/firebase'
import { signInWithEmailAndPassword, signOut, signInWithPopup } from 'firebase/auth'
import { ref as rtdbRef, get, query, orderByChild, equalTo } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'

const router = useRouter()
const route  = useRoute()

/* ------------ Network timeout helpers ------------ */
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
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    timeout
  ])
}
function ensureOnlineOrToast(toast) {
  if (typeof navigator !== 'undefined' && navigator && navigator.onLine === false) {
    const msg = 'يبدو أنك غير متصل بالإنترنت. تحقّق من الاتصال ثم حاول مرة أخرى.'
    toast.error(msg, { position: POSITION.TOP_RIGHT })
    return false
  }
  return true
}

/* ------------ State ------------ */
const form = ref({ login: '', password: '' })
const errors = ref({})
const serverError = ref('')
const isProcessing = ref(false)
const loading = ref(false)
const showPassword = ref(false)
const toast = useToast()

const EMAIL_RE = /.+@.+\..+/
const canSubmit = computed(() => {
  const login = (form.value.login || '').trim()
  const pw = (form.value.password || '')
  if (!login || !pw) return false
  if (login.includes('@')) return EMAIL_RE.test(login)
  return true
})

onMounted(() => {
  const qEmail = (route.query.email || '').toString()
  const qPassword = (route.query.password || '').toString()
  if (qEmail) form.value.login = qEmail
  if (qPassword) form.value.password = qPassword
})

function validate() {
  const e = {}
  const login = (form.value.login || '').trim()
  if (!login) {
    e.login = ['البريد الإلكتروني أو اسم المستخدم مطلوب']
  } else if (login.includes('@') && !EMAIL_RE.test(login)) {
    e.login = ['أدخل بريدًا إلكترونيًا صحيحًا']
  }
  if (!form.value.password) e.password = ['كلمة المرور مطلوبة']
  errors.value = e
  return Object.keys(e).length === 0
}

async function resolveEmail(loginOrUsername) {
  const input = (loginOrUsername || '').trim()
  if (input.includes('@')) return input.toLowerCase()
  let snap = await withTimeout(
    get(rtdbRef(db, `lookups/username/${input}`)),
    NET_TIMEOUT_MS,
    'username lookup (exact)'
  )
  if (!snap.exists()) {
    const lower = input.toLowerCase()
    snap = await withTimeout(
      get(rtdbRef(db, `lookups/username/${lower}`)),
      NET_TIMEOUT_MS,
      'username lookup (lowercase compat)'
    )
    if (!snap.exists()) {
      snap = await withTimeout(
        get(rtdbRef(db, `usernames/${lower}`)),
        NET_TIMEOUT_MS,
        'username lookup (legacy path)'
      )
    }
  }

  if (!snap.exists()) throw { code: 'auth/user-not-found' }

  const uid = snap.val()
  const emailSnap = await withTimeout(
    get(rtdbRef(db, `users/${uid}/email`)),
    NET_TIMEOUT_MS,
    'email lookup'
  )
  if (!emailSnap.exists() || !emailSnap.val()) throw { code: 'auth/user-not-found' }
  return String(emailSnap.val()).toLowerCase()
}

/* ---------- Role resolution & redirect ---------- */
async function effectiveRoleOf(uid) {
  const usnap = await withTimeout(get(rtdbRef(db, `users/${uid}`)), NET_TIMEOUT_MS, 'role fetch')
  const base = (usnap.val()?.role || '').toUpperCase()
  try {
    const qAdmins = query(rtdbRef(db, 'admins'), orderByChild('userUid'), equalTo(uid))
    const asnap = await withTimeout(get(qAdmins), NET_TIMEOUT_MS, 'admin role check')
    if (asnap.exists()) {
      const v = asnap.val()
      const row = Array.isArray(v) ? v.find(Boolean) : v[Object.keys(v)[0]]
      if ((row?.role || '').toUpperCase() === 'SUPERADMIN') return 'SUPERADMIN'
    }
  } catch { /* ignore */ }
  return base || 'DONOR'
}
async function goToDashboard(uid) {
  const role = await effectiveRoleOf(uid)
  const seg  = role === 'HOSPITAL' ? 'hospital' : (role === 'ADMIN' || role === 'SUPERADMIN') ? 'admin' : 'donor'
  const redirect = (route.query.redirect || '').toString().trim()
  if (redirect) router.replace(redirect)
  else router.replace(`/dashboard/${seg}`)
}

/* ---------- Login handlers ---------- */
async function handleLogin() {
  serverError.value = ''
  errors.value = {}
  if (!validate()) return
  if (!ensureOnlineOrToast(toast)) {
    errors.value = { ...errors.value, login: ['لا يوجد اتصال بالإنترنت. أعد الاتصال ثم حاول مرة أخرى.'] }
    return
  }

  isProcessing.value = true
  try {
    await withSpinner(async () => {
      const email = await withTimeout(resolveEmail(form.value.login), NET_TIMEOUT_MS, 'account lookup')
      const cred = await withTimeout(
        signInWithEmailAndPassword(auth, email, form.value.password),
        NET_TIMEOUT_MS,
        'sign-in'
      )
      const user = cred.user
      if (!user.emailVerified) {
        await signOut(auth)
        errors.value = { ...errors.value, login: ['يرجى تفعيل البريد الإلكتروني قبل تسجيل الدخول.'] }
        return
      }
      toast.success('مرحبًا بعودتك!', { position: POSITION.TOP_RIGHT })
      await goToDashboard(user.uid)
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[Login] error', { code: err?.code, name: err?.name, message: err?.message, err })
    try { window.__LD_LAST_ERROR = err } catch {}

    const isTimeout = err?.name === 'TimeoutError'
    const friendly = isTimeout ? err.message : humanFirebaseError(err)

    if (isTimeout) {
      errors.value = { ...errors.value, login: [friendly] }
      toast.error(friendly, { position: POSITION.TOP_RIGHT })
    } else if (err?.code === 'auth/invalid-email') {
      errors.value = { ...errors.value, login: ['أدخل بريدًا إلكترونيًا صحيحًا'] }
    } else if (err?.code === 'auth/user-not-found') {
      errors.value = { ...errors.value, login: ['الحساب غير موجود — تحقق من البريد/اسم المستخدم'] }
    } else if (err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-password' || err?.code === 'auth/invalid-login-credentials') {
      errors.value = { ...errors.value, password: ['كلمة المرور غير صحيحة'] }
    } else if (err?.code === 'auth/too-many-requests') {
      errors.value = { ...errors.value, password: ['محاولات كثيرة. حاول لاحقًا.'] }
    } else {
      serverError.value = friendly
      toast.error(friendly, { position: POSITION.TOP_RIGHT })
    }
  } finally {
    isProcessing.value = false
  }
}

async function handleGoogleLogin () {
  serverError.value = ''
  if (!ensureOnlineOrToast(toast)) return
  loading.value = true
  try {
    await withSpinner(async () => {
      const { user } = await withTimeout(signInWithPopup(auth, googleProvider), NET_TIMEOUT_MS, 'Google sign-in')
      toast.success(`مرحبًا بعودتك، ${user.displayName || 'مستخدم'}!`, { position: POSITION.TOP_RIGHT })
      await goToDashboard(user.uid)
    })
  } catch (err) {
    let msg = err?.name === 'TimeoutError' ? err.message : humanFirebaseError(err)
    if (err?.code === 'auth/popup-closed-by-user') {
      msg = 'تم إغلاق نافذة تسجيل الدخول عبر Google قبل إكمال العملية.'
    } else if (err?.code === 'auth/cancelled-popup-request') {
      msg = 'هناك محاولة تسجيل دخول قيد التنفيذ. حاول مرة أخرى.'
    } else if (err?.code === 'auth/account-exists-with-different-credential') {
      msg = 'هذا البريد مرتبط بطريقة تسجيل دخول مختلفة. استخدمها أولًا ثم اربط Google من الإعدادات.'
    }
    serverError.value = msg
    toast.error(msg, { position: POSITION.TOP_RIGHT })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.col-md-5 { max-width: 450px; width: 100%; }
.card { border: 0 !important; }
.brand-shadow { box-shadow: 0 1rem 2rem rgba(161, 13, 0, 0.28), 0 0.25rem 0.75rem rgba(161, 13, 0, 0.35); }
.card-body { padding: 3rem; min-height: 350px; }
.small.text-decoration-underline { text-decoration: underline !important; font-size: 0.75rem; font-family: 'inter', sans-serif!important; }
.small.text-body{ font-size: 0.75rem; font-family: 'inter', sans-serif!important; }

.pwd-wrapper { position: relative; background: #fff; border: 1px solid #ced4da; border-radius: 10px; }
.pwd-wrapper.invalid { border-color: #dc3545; }

.pwd-input {
  border: none;
  box-shadow: none;
  width: 100%;
  padding-inline-start: 2.5rem;
  padding-inline-end: 0.75rem;
  border-radius: 10px;
  background: transparent;
}
.pwd-input:focus { outline: none; }

.pwd-icon {
  position: absolute;
  top: 50%;
  inset-inline-start: 0.75rem;
  inset-inline-end: auto;
  transform: translateY(-50%);
  font-size: 1rem;
  color: #a10d00;
}
</style>
