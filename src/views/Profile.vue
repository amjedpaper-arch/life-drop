<template>
  <div class="container py-4" id="profile-section">
    <div class="row justify-content-center">
      <div class="col-md-8">
        <div class="card p-4 border-0 brand-shadow rounded-5">
          <div class="p-3">
            <div class="d-flex align-items-center justify-content-between mb-3">
              <h2 class="display-6 text-primary mt-0">إدارة حسابك</h2>
            </div>

            <div class="row g-4 align-items-center mb-2">
              <div class="col-12 d-flex align-items-center gap-3">
                <div class="avatar-stack d-flex flex-column align-items-center">
                  <div class="avatar-wrap" @keydown.esc="avatarMenuOpen = false">
                    <img :src="avatarPreview" class="avatar-img" alt="الصورة الشخصية" />
                    <button
                      class="avatar-btn"
                      type="button"
                      :aria-label="hasAvatar ? 'تغيير الصورة الشخصية' : 'إضافة صورة شخصية'"
                      :aria-expanded="hasAvatar ? avatarMenuOpen : false"
                      @click="onAvatarButtonClick"
                      :disabled="avatarBusy"
                    >
                      <i v-if="!avatarBusy" :class="hasAvatar ? 'fas fa-pen' : 'fas fa-plus'"></i>
                      <i v-else class="fas fa-spinner fa-spin"></i>
                    </button>

                    <div v-if="hasAvatar && avatarMenuOpen" class="avatar-menu shadow-sm" role="menu">
                      <button class="dropdown-item" role="menuitem" @click="openFilePicker">
                        <i class="fas fa-image me-2 text-primary"></i>تغيير
                      </button>
                      <button
                        class="dropdown-item text-danger"
                        role="menuitem"
                        @click="removeAvatar"
                        :disabled="avatarBusy"
                      >
                        <i class="fas fa-trash me-2"></i>حذف
                      </button>
                    </div>

                    <input
                      ref="avatarFileInput"
                      type="file"
                      accept="image/*"
                      class="d-none"
                      @change="onAvatarFileChange"
                    />
                  </div>

                  <div class="avatar-role mt-2 text-center">
                    <span class="badge bg-primary-subtle text-primary fw-semibold">
                      {{ roleLabel }}
                    </span>
                  </div>
                </div>

                <!-- Fields -->
                <div class="flex-grow-1">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label small text-dark" for="username">اسم المستخدم</label>
                      <input
                        id="username"
                        class="form-control"
                        v-model.trim="userForm.userName"
                        :class="{ 'is-invalid': errors.userName }"
                        placeholder="اسم المستخدم"
                        autocomplete="username"
                      />
                      <div class="invalid-feedback">{{ errors.userName }}</div>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label small text-dark" for="phone">رقم الهاتف</label>
                      <VueTelInput
                        id="phone"
                        v-model="phoneDisplay"
                        class="ld-vti"
                        :class="{ 'is-invalid': phoneTouched && !isPhoneValid }"
                        defaultCountry="YE"
                        :onlyCountries="['YE']"
                        :preferredCountries="['YE']"
                        mode="national"
                        :validCharactersOnly="true"
                        :dropdownOptions="{ showFlags: true }"
                        :inputOptions="{
                          placeholder: '7XXXXXXXX',
                          autocomplete: 'tel',
                          maxlength: 9,
                          inputmode: 'numeric'
                        }"
                        @focus="prefill05"
                        @input="force05Format"
                        @validate="onPhoneValidate"
                        @blur="phoneTouched = true"
                      />
                      <div v-if="phoneTouched && !isPhoneValid" class="invalid-feedback d-block">
                        يجب أن يبدأ الرقم بـ <strong>7</strong> ويتكوّن من <strong>9 أرقام</strong>.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Email & Password -->
            <div class="row g-3 mb-1 mt-1">
              <div class="col-md-6">
                <label class="form-label small text-dark" for="email">البريد الإلكتروني</label>
                <input id="email" class="form-control" :value="profileState.email || ''" disabled />
              </div>

              <div class="col-md-6">
                <label class="form-label small text-dark" for="password">كلمة المرور</label>
                <div class="input-group">
                  <input
                    id="password"
                    type="password"
                    class="form-control"
                    value="••••••••"
                    readonly
                    disabled
                    autocomplete="off"
                    aria-readonly="true"
                  />
                  <button type="button" class="btn btn-outline-primary pass" @click="sendResetPassword">
                    تغيير
                  </button>
                </div>
              </div>
            </div>

            <!-- Role-specific -->
            <div class="mt-3">
              <template v-if="baseRole === 'DONOR'">
                <div class="row g-3">
                  <!-- Blood type + Date of birth (same row) -->
                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="bloodType">فصيلة الدم</label>
                    <select
                      id="bloodType"
                      class="form-select"
                      v-model="donorForm.bloodType"
                      :class="{ 'is-invalid': errors.bloodType }"
                    >
                      <option value="">اختر</option>
                      <option v-for="b in bloodTypes" :key="b" :value="b">{{ b }}</option>
                    </select>
                    <div class="invalid-feedback">{{ errors.bloodType }}</div>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="dob">تاريخ الميلاد</label>
                    <input id="dob" type="date" class="form-control" v-model="donorForm.dateOfBirth" />
                  </div>

    
                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="weight">الوزن (كجم)</label>
                    <input
                      id="weight"
                      type="number"
                      class="form-control"
                      v-model="donorForm.weightKg"
                      placeholder="مثال: 70"
                      min="30"
                      max="250"
                      step="0.1"
                      inputmode="decimal"
                      :class="{ 'is-invalid': errors.weightKg }"
                      @input="sanitizeWeight"
                      @blur="weightTouched = true"
                    />
                    <div class="invalid-feedback">{{ errors.weightKg }}</div>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="donorAddress">العنوان</label>
                    <input
                      id="donorAddress"
                      class="form-control"
                      v-model.trim="donorForm.address"
                      placeholder="العنوان"
                      autocomplete="street-address"
                    />
                  </div>
                </div>
              </template>

              <template v-else-if="baseRole === 'HOSPITAL'">
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="hospitalName">اسم المستشفى</label>
                    <input
                      id="hospitalName"
                      class="form-control"
                      v-model.trim="hospitalForm.hospitalName"
                      placeholder="اسم المستشفى"
                      :class="{ 'is-invalid': errors.hospitalName }"
                      autocomplete="organization"
                    />
                    <div class="invalid-feedback">{{ errors.hospitalName }}</div>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small text-dark" for="hospitalAddress">العنوان</label>
                    <input
                      id="hospitalAddress"
                      class="form-control"
                      v-model.trim="hospitalForm.address"
                      placeholder="العنوان"
                      :class="{ 'is-invalid': errors.hospitalAddress }"
                      autocomplete="street-address"
                    />
                    <div class="invalid-feedback">{{ errors.hospitalAddress }}</div>
                  </div>
                </div>
              </template>
            </div>

            <!-- Save -->
            <div class="text-center mt-4">
              <button
                class="btn btn-primary w-50 px-4 py-2 border-primary text-white"
                :disabled="saving || loading || avatarBusy"
                @click="saveAll"
              >
                <span v-if="!saving">حفظ التغييرات</span>
                <span v-else class="d-inline-flex align-items-center gap-2">
                  جارٍ الحفظ <i class="fas fa-spinner fa-spin text-white" style="font-size:16px"></i>
                </span>
              </button>

              <div class="small text-muted mt-2" v-if="dirty && !saving">
                لديك تغييرات غير محفوظة.
              </div>
            </div>
          </div>
        </div>
        <!-- /card -->
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useRouter } from 'vue-router'
import { auth, db } from '@/lib/firebase'
import { ref as rtdbRef, child, get, update, query, orderByChild, equalTo } from 'firebase/database'
import { sendPasswordResetEmail } from 'firebase/auth'
import { VueTelInput } from 'vue-tel-input'
import 'vue-tel-input/vue-tel-input.css'

import { createClient } from '@supabase/supabase-js'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const AVATAR_BUCKET = 'avatars'
const supabase = (SUPABASE_URL && SUPABASE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
  : null

const props = defineProps({ profile: { type: Object, default: null } })
const toast = useToast()
const router = useRouter()

const DEFAULT_AVATAR = '/userdefult.png'

const profileState = ref(props.profile || null)
const loading = ref(true)
const saving = ref(false)

const adminKind = ref('')
const baseRole = computed(() => (profileState.value?.role || '').toUpperCase())
const effectiveRole = computed(() => {
  const base = (profileState.value?.role || '').toUpperCase()
  if ((adminKind.value || '').toUpperCase() === 'SUPERADMIN') return 'SUPERADMIN'
  if (base === 'ADMIN') return 'ADMIN'
  return base || 'DONOR'
})
const roleLabel = computed(() => {
  const labels = {
    SUPERADMIN: 'مدير عام',
    ADMIN: 'مدير',
    DONOR: 'متبرع',
    HOSPITAL: 'مستشفى'
  }
  return labels[effectiveRole.value] || 'متبرع'
})

/* forms */
const userForm = reactive({ userName: '', phone: '' })
const errors = reactive({ userName: '', bloodType: '', weightKg: '', hospitalName: '', hospitalAddress: '' })

/* avatar */
const avatarPreview = ref(DEFAULT_AVATAR)
const hasAvatar = computed(() => avatarPreview.value && avatarPreview.value !== DEFAULT_AVATAR)
const avatarFileInput = ref(null)
const avatarMenuOpen = ref(false)
const avatarBusy = ref(false)

function sanitizeName(name = 'avatar') { return (name || 'avatar').replace(/[^\w.\-]+/g, '_') }
function avatarPath(uid, fileName) {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const rand = Math.random().toString(36).slice(2, 8)
  return `${uid}/${y}-${m}/${Date.now()}-${rand}-${sanitizeName(fileName)}`
}

async function uploadAvatarToSupabase(file, uid) {
  if (!supabase) throw new Error('Supabase غير مهيأ، تحقق من متغيرات البيئة المطلوبة.')
  const path = avatarPath(uid, file.name || 'avatar.jpg')
  const { error } = await supabase
    .storage
    .from(AVATAR_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/jpeg'
    })
  if (error) throw error
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

async function removeAvatarFromSupabase(path) {
  if (!supabase || !path) return
  try { await supabase.storage.from(AVATAR_BUCKET).remove([path]) } catch {}
}

/* ---------- NEW: Clear error messages for all common cases ---------- */
function getAvatarUploadErrorMessage(err) {
  const name = String(err?.name || '')
  const msg = String(err?.message || '')
  const status = err?.status ?? err?.statusCode ?? err?.cause?.status
  const code = err?.code ?? err?.error?.code ?? err?.cause?.code

  const lower = (msg + ' ' + name + ' ' + String(code || '')).toLowerCase()

  if (
    lower.includes('err_name_not_resolved') ||
    lower.includes('name not resolved') ||
    lower.includes('dns') ||
    lower.includes('getaddrinfo')
  ) return 'تعذر الوصول إلى خدمة الصور. تحقق من اتصال الإنترنت أو إعدادات Supabase.'

  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'فشل الاتصال أثناء رفع الصورة. جرّب شبكة أخرى وتحقق من إعدادات Supabase.'
  }

  if (lower.includes('cors')) {
    return 'حظر المتصفح طلب رفع الصورة. تحقق من السماح لعنوان الموقع في إعدادات Supabase.'
  }

  if (lower.includes('timeout') || lower.includes('timed out')) {
    return 'انتهت مهلة الطلب. تحقق من الشبكة وحاول مرة أخرى.'
  }

  if (lower.includes('row-level security') || lower.includes('rls') || lower.includes('violates row-level security')) {
    return 'تم رفض رفع الصورة بسبب صلاحيات التخزين. تحقق من سياسات حاوية الصور.'
  }

  if (status === 401 || lower.includes('unauthorized') || lower.includes('jwt')) {
    return 'انتهت صلاحية الجلسة أو أن مفتاح Supabase غير صحيح.'
  }

  if (status === 403 || lower.includes('forbidden')) {
    return 'ليست لديك صلاحية لرفع الصورة. تحقق من إعدادات التخزين.'
  }

  if (status === 404 || lower.includes('not found')) {
    return 'لم يتم العثور على حاوية الصور. تحقق من رابط مشروع Supabase واسم الحاوية.'
  }

  if (lower.includes('invalid api key') || lower.includes('api key') || lower.includes('anon key')) {
    return 'مفتاح Supabase غير صحيح. تحقق من إعدادات المشروع.'
  }

  if (lower.includes('supabase is not configured')) {
    return 'Supabase غير مهيأ. تحقق من متغيرات البيئة المطلوبة.'
  }

  if (status === 413 || lower.includes('payload too large')) {
    return 'حجم الصورة كبير جدًا. اختر صورة أصغر.'
  }

  if (lower.includes('duplicate') || lower.includes('already exists')) {
    return 'الصورة موجودة مسبقًا. حاول مرة أخرى.'
  }

  if (status === 429 || lower.includes('rate limit')) {
    return 'طلبات كثيرة جدًا. انتظر قليلًا ثم حاول مرة أخرى.'
  }

  if ((typeof status === 'number' && status >= 500) || lower.includes('internal server error')) {
    return 'حدث خطأ في خادم التخزين. حاول لاحقًا.'
  }

  return `تعذر رفع الصورة الشخصية. ${msg ? `التفاصيل: ${msg}` : ''}`.trim()
}
/* ------------------------------------------------------------------ */

/* phone */
const phoneTouched = ref(false)
const phoneDisplay = ref('')
const libValid = ref(false)
function onPhoneValidate(v) { libValid.value = !!v?.isValid }

async function prefill05(e) {
  if (!phoneDisplay.value) {
    phoneDisplay.value = '7'
    await nextTick()
    try { e?.target?.setSelectionRange?.(phoneDisplay.value.length, phoneDisplay.value.length) } catch {}
  }
}
function force05Format() {
  let digits = (phoneDisplay.value || '').replace(/\D+/g, '')
  if (digits.startsWith('00967')) digits = digits.slice(2)
  if (digits.startsWith('967')) digits = digits.slice(3)
  digits = digits.replace(/^0+/, '')
  if (digits && !digits.startsWith('7')) digits = `7${digits}`
  phoneDisplay.value = digits.slice(0, 9)
}
const phoneDigits = computed(() => (phoneDisplay.value || '').replace(/\D+/g, ''))
const isPhoneValid = computed(() => /^7\d{8}$/.test(phoneDigits.value))
const phoneE164 = computed(() => (isPhoneValid.value ? `+967${phoneDigits.value}` : ''))

/* role forms */
const donorForm = reactive({ bloodType: '', dateOfBirth: '', address: '', weightKg: '' }) // ✅ added weight
const hospitalForm = reactive({ key: '', hospitalName: '', address: '' })
const bloodTypes = ['O+','O-','A+','A-','B+','B-','AB+','AB-']

/* ✅ Weight helpers */
const weightTouched = ref(false)
function sanitizeWeight() {
  // allow digits + one dot
  const s = String(donorForm.weightKg ?? '')
  const cleaned = s.replace(/[^\d.]/g, '')
  const parts = cleaned.split('.')
  donorForm.weightKg = parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`
}
const weightKgNum = computed(() => {
  const n = parseFloat(String(donorForm.weightKg || '').trim())
  return Number.isFinite(n) ? n : NaN
})
const isWeightValid = computed(() => Number.isFinite(weightKgNum.value) && weightKgNum.value >= 30 && weightKgNum.value <= 250)

/* dirty tracking */
const initialSnapshot = ref('')
const dirty = computed(() => {
  const snap = JSON.stringify({
    userName: userForm.userName,
    phone: phoneE164.value,
    donor: { ...donorForm },
    hospital: { hospitalName: hospitalForm.hospitalName, address: hospitalForm.address }
  })
  return !!initialSnapshot.value && snap !== initialSnapshot.value
})
function setSnapshot() {
  initialSnapshot.value = JSON.stringify({
    userName: userForm.userName,
    phone: phoneE164.value,
    donor: { ...donorForm },
    hospital: { hospitalName: hospitalForm.hospitalName, address: hospitalForm.address }
  })
}
function reloadSoon(delay = 350) { setTimeout(() => window.location.reload(), delay) }

/* lifecycle */
onMounted(async () => {
  const u = auth.currentUser
  if (!u) return router.replace('/login')

  // ALWAYS fetch latest users/{uid} and merge with props.profile
  const usnap = await get(child(rtdbRef(db), `users/${u.uid}`))
  const userDb = usnap.val() || {}

  profileState.value = {
    uid: u.uid,
    ...(props.profile || {}),
    ...userDb
  }

  // admin kind (optional)
  try {
    const q = query(rtdbRef(db, 'admins'), orderByChild('userUid'), equalTo(profileState.value.uid))
    const asnap = await get(q)
    if (asnap.exists()) {
      const v = asnap.val()
      const row = Array.isArray(v) ? v.find(Boolean) : v[Object.keys(v)[0]]
      adminKind.value = (row?.role || '').toUpperCase()
    }
  } catch {}

  // hydrate forms
  userForm.userName = profileState.value.userName || ''

  // load role data and get donor row for phone fallback
  let donorRow = null
  if (baseRole.value === 'DONOR') donorRow = await loadDonor(profileState.value.uid)
  if (baseRole.value === 'HOSPITAL') await loadHospital(profileState.value.uid)

  // phone: prefer users.phone, fallback donors/{uid}.phone
  const phoneRaw = String(profileState.value.phone || donorRow?.phone || '')
  if (/^\+9677\d{8}$/.test(phoneRaw)) phoneDisplay.value = phoneRaw.slice(4)
  else if (/^7\d{8}$/.test(phoneRaw)) phoneDisplay.value = phoneRaw
  else phoneDisplay.value = ''

  // avatar
  avatarPreview.value = profileState.value?.avatarUrl || DEFAULT_AVATAR

  document.addEventListener('click', onDocClick, true)
  loading.value = false
  setSnapshot()
})

onBeforeUnmount(() => {
  try { document.removeEventListener('click', onDocClick, true) } catch {}
})

function onDocClick(e) {
  const wrap = e?.target?.closest?.('.avatar-wrap')
  if (!wrap) avatarMenuOpen.value = false
}

/* data loads */
async function loadDonor(uid) {
  // 1) donors/{uid}
  let snap = await get(child(rtdbRef(db), `donors/${uid}`))
  let row = snap.exists() ? snap.val() : null

  // 2) fallback scan donors by userUid
  if (!row) {
    const all = await get(rtdbRef(db, 'donors'))
    const v = all.val()
    if (Array.isArray(v)) row = v.filter(Boolean).find(d => String(d.userUid) === String(uid)) || null
    else if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) { if (String(v[k]?.userUid) === String(uid)) { row = v[k]; break } }
    }
  }

  donorForm.bloodType = row?.bloodType || profileState.value?.bloodType || ''
  donorForm.dateOfBirth = row?.dateOfBirth || profileState.value?.dob || ''
  donorForm.address = row?.address || profileState.value?.donorAddress || ''

  // ✅ hydrate weight from DB (support weightKg or weight)
  const w = row?.weightKg ?? row?.weight ?? profileState.value?.weightKg ?? ''
  donorForm.weightKg = (w === null || w === undefined) ? '' : String(w)

  return row
}

async function loadHospital(uid) {
  const all = await get(rtdbRef(db, 'hospitals'))
  const v = all.val()
  let found = null

  if (Array.isArray(v)) {
    const hit = v.filter(Boolean).find(h => String(h.userUid) === String(uid)) || null
    found = hit ? { key: '', ...hit } : null
  } else if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) {
      if (String(v[k]?.userUid) === String(uid)) { found = { key: k, ...v[k] }; break }
    }
  }

  hospitalForm.key = found?.key || ''
  hospitalForm.hospitalName = found?.hospitalName || ''
  hospitalForm.address = found?.address || ''
}

/* avatar interactions */
function onAvatarButtonClick() {
  if (hasAvatar.value) avatarMenuOpen.value = !avatarMenuOpen.value
  else openFilePicker()
}
function openFilePicker() {
  avatarMenuOpen.value = false
  avatarFileInput.value?.click()
}

async function onAvatarFileChange(e) {
  const file = e?.target?.files?.[0]
  e.target.value = ''
  if (!file) return

  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
    toast.error('نوع الملف غير مدعوم. اختر صورة PNG أو JPG أو WEBP أو GIF.')
    return
  }
  if (file.size > 4 * 1024 * 1024) {
    toast.error('حجم الصورة كبير جدًا. الحد الأقصى 4 ميجابايت.')
    return
  }

  const uid = profileState.value?.uid
  if (!uid) { toast.error('لم يتم تحميل بيانات المستخدم.'); return }

  try {
    avatarBusy.value = true
    const prevPath = profileState.value?.avatarPath || ''
    const { url, path } = await uploadAvatarToSupabase(file, uid)

    await update(child(rtdbRef(db), `users/${uid}`), {
      avatarUrl: url,
      avatarPath: path,
      avatarUpdatedAt: Date.now()
    })

    if (prevPath && prevPath !== path) await removeAvatarFromSupabase(prevPath)

    profileState.value.avatarUrl = url
    profileState.value.avatarPath = path
    avatarPreview.value = url

    toast.success('تم تحديث الصورة الشخصية.')
    setSnapshot()
  } catch (err) {
    toast.error(getAvatarUploadErrorMessage(err))
    console.error('Avatar upload error:', err)
  } finally {
    avatarBusy.value = false
  }
}

async function removeAvatar() {
  const uid = profileState.value?.uid
  if (!uid) return
  const prevPath = profileState.value?.avatarPath || ''
  try {
    avatarBusy.value = true
    if (prevPath) await removeAvatarFromSupabase(prevPath)
    await update(child(rtdbRef(db), `users/${uid}`), {
      avatarUrl: '',
      avatarPath: '',
      avatarUpdatedAt: Date.now()
    })
    profileState.value.avatarUrl = ''
    profileState.value.avatarPath = ''
    avatarPreview.value = DEFAULT_AVATAR
    toast.success('تم حذف الصورة الشخصية.')
    setSnapshot()
  } catch (e) {
    console.error(e)
    toast.error('تعذر حذف الصورة الشخصية.')
  } finally {
    avatarBusy.value = false
  }
}

/* auth */
async function sendResetPassword() {
  const email = (profileState.value?.email || '').trim()
  if (!email) return toast.error('لا يوجد بريد إلكتروني محفوظ.')
  try {
    await sendPasswordResetEmail(auth, email)
    toast.success('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.')
  } catch {
    toast.error('تعذر إرسال رابط إعادة التعيين.')
  }
}

/* validation & save */
function validate() {
  errors.userName = userForm.userName.trim().length < 2 ? 'يجب أن يتكون اسم المستخدم من حرفين على الأقل.' : ''

  if (phoneDigits.value && !isPhoneValid.value) {
    toast.error('رقم الهاتف غير صالح.')
    return false
  }

  if (baseRole.value === 'DONOR') {
    errors.bloodType = donorForm.bloodType ? '' : 'اختر فصيلة الدم.'
    if (!String(donorForm.weightKg || '').trim()) errors.weightKg = 'الوزن مطلوب.'
    else if (!isWeightValid.value) errors.weightKg = 'يجب أن يكون الوزن بين 30 و250 كجم.'
    else errors.weightKg = ''
  } else {
    errors.bloodType = ''
    errors.weightKg = ''
  }

  if (baseRole.value === 'HOSPITAL') {
    errors.hospitalName = hospitalForm.hospitalName.trim() ? '' : 'هذا الحقل مطلوب.'
    errors.hospitalAddress = hospitalForm.address.trim() ? '' : 'هذا الحقل مطلوب.'
  } else {
    errors.hospitalName = errors.hospitalAddress = ''
  }

  return !Object.values(errors).some(Boolean)
}

async function saveAll() {
  if (!validate()) { toast.error('يرجى تصحيح الحقول المحددة.'); return }
  const uid = profileState.value?.uid
  if (!uid) { toast.error('لم يتم تحميل بيانات المستخدم.'); return }

  const phoneToSave = phoneE164.value || ''
  saving.value = true

  try {
    await update(child(rtdbRef(db), `users/${uid}`), {
      userName: userForm.userName,
      phone: phoneToSave,
      updatedAt: Date.now()
    })

    if (baseRole.value === 'DONOR') {
      await update(child(rtdbRef(db), `donors/${uid}`), {
        userUid: uid,
        bloodType: donorForm.bloodType || '',
        dateOfBirth: donorForm.dateOfBirth || '',
        address: donorForm.address || '',
        phone: phoneToSave,
        weightKg: weightKgNum.value,
        updatedAt: Date.now()
      })
    }

    if (baseRole.value === 'HOSPITAL') {
      if (hospitalForm.key) {
        await update(child(rtdbRef(db), `hospitals/${hospitalForm.key}`), {
          hospitalName: hospitalForm.hospitalName,
          address: hospitalForm.address,
          updatedAt: Date.now()
        })
      } else {
        const all = await get(rtdbRef(db, 'hospitals'))
        const v = all.val()
        let k = ''
        if (Array.isArray(v)) {
          for (let i = 0; i < v.length; i++) if (v[i] && String(v[i].userUid) === String(uid)) { k = String(i); break }
        } else if (v && typeof v === 'object') {
          for (const kk of Object.keys(v)) if (String(v[kk]?.userUid) === String(uid)) { k = kk; break }
        }

        const node = k ? child(rtdbRef(db), `hospitals/${k}`) : child(rtdbRef(db), `hospitals/${uid}`)
        await update(node, {
          key: k || uid,
          userUid: uid,
          hospitalName: hospitalForm.hospitalName,
          address: hospitalForm.address,
          updatedAt: Date.now()
        })
      }
    }

    toast.success('تم تحديث الملف الشخصي بنجاح.')
    setSnapshot()
    reloadSoon()
  } catch (e) {
    console.error(e)
    toast.error('فشل حفظ الملف الشخصي.')
  } finally {
    saving.value = false
  }
}

/* keep phone synced to form (optional) */
watch(phoneDisplay, () => { userForm.phone = phoneE164.value || '' })
</script>

<style scoped>
.col-md-8 { max-width: 760px; width: 100%; }

.card { border: 0 !important; }
.brand-shadow {
  box-shadow: 0 1rem 2rem rgba(161, 13, 0, 0.28),
              0 0.25rem 0.75rem rgba(161, 13, 0, 0.35);
}

.avatar-stack { width: 120px; }
.avatar-role { line-height: 1; }

.avatar-wrap { position: relative; width: 120px; height: 120px; }
.avatar-img {
  width: 120px; height: 120px; border-radius: 50%; object-fit: cover;
  border: 1.5px solid var(--bs-primary);
}
.avatar-btn {
  position: absolute; inset-inline-end: -6px; bottom: -6px;
  width: 36px; height: 36px; border-radius: 50%;
  background: var(--bs-primary); color: #fff; border: 2px solid #fff;
  display: inline-flex; align-items: center; justify-content: center;
}
.avatar-btn:hover { background: #000000; }
.avatar-btn i { font-size: 0.95rem; }

.avatar-menu {
  position: absolute; top: 100%; inset-inline-start: 0; z-index: 10;
  background: #fff; border: .5px solid rgba(0,0,0,.1); border-radius: .5rem;
  overflow: hidden; margin-top: .35rem; min-width: 160px;
}
.avatar-menu .dropdown-item { padding: .5rem .75rem; font-size: .9rem; }

.form-control, .form-select { border-radius: 10px; }
.form-label{ font-family: 'inter', sans-serif!important; }

:deep(.vue-tel-input.ld-vti) {
  display: flex; align-items: center; width: 100%;
  background: #fff; border: 1px solid #ced4da; border-radius: 10px;
  min-height: calc(1.5em + .75rem + 2px); overflow: hidden;
  transition: border-color .15s ease-in-out, box-shadow .15s ease-in-out;
}
:deep(.vue-tel-input.ld-vti:focus-within) { border-color: #ffa4c0; box-shadow: 0 0 0 .25rem rgba(255, 72, 128, 0.25); }
:deep(.vue-tel-input.ld-vti.is-invalid) { border-color: #dc3545 !important; }
:deep(.vue-tel-input.ld-vti.is-invalid:focus-within) { box-shadow: 0 0 0 .25rem rgba(220,53,69,.25); }
:deep(.vue-tel-input.ld-vti .vti__dropdown) {
  pointer-events: none; user-select: none;
  border-right: 1px solid #ced4da; padding: 0 .5rem;
  height: calc(1.5em + .75rem + 2px);
}
:deep(.vue-tel-input.ld-vti .vti__dropdown .vti__dropdown-arrow){ display:none!important; }
:deep(.vue-tel-input.ld-vti .vti__input) {
  width: 100%; height: calc(1.5em + .75rem + 2px);
  padding: .375rem .75rem !important; font-size: 1rem; line-height: 1.5;
  color: #212529; background: transparent; border: none !important; outline: none !important; box-shadow: none !important;
}
:deep(.vue-tel-input.ld-vti .vti__input::placeholder){ color:#70747f; opacity:1; }

.pass{ font-family: 'inter', sans-serif!important; }
</style>
