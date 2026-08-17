
<template>
  <div class="container-fluid py-4 brand-scope">
    <div
      class="hero-admin bg-primary text-white rounded-3 px-3 px-md-4 py-3 mb-4 d-flex flex-wrap justify-content-between align-items-end gap-3"
    >
      <div>
        <h1 class="hero-title mb-1 text-white">إدارة المستخدمين</h1>
        <div class="small text-light">إضافة المستخدمين وتعديلهم وتصفيتهم وإدارة الأدوار</div>
      </div>
      <div class="hero-controls ms-auto">
        <div class="search">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-white"><i class="fas fa-search" aria-hidden="true"></i></span>
            <input
              v-model.trim="search"
              type="text"
              class="form-control"
              placeholder="ابحث بالاسم أو البريد أو الهاتف ..."
              aria-label="البحث عن المستخدمين بالاسم أو البريد أو الهاتف أو الجهة"
            />
          </div>
        </div>
        <select v-model="filterRole" class="form-select form-select-sm w-auto" aria-label="تصفية حسب الدور">
          <option value="">كل الأدوار</option>
          <option value="DONOR">متبرع</option>
          <option value="HOSPITAL">مستشفى</option>
          <option value="ADMIN">مدير</option>
          <option value="SUPERADMIN">مدير عام</option>
        </select>

        <select v-model="filterStatus" class="form-select form-select-sm w-auto" aria-label="تصفية حسب الحالة">
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="disabled">معطل</option>
        </select>

        <button class="btn btn-sm btn-brand" @click="openAdd">
          <i class="fas fa-user-plus me-1" aria-hidden="true"></i>
          إضافة مستخدم
        </button>

        <button
          class="btn btn-sm btn-outline-light"
          :disabled="loading"
          @click="reload"
          title="تحديث"
          aria-label="تحديث القائمة"
        >
          <i class="fas fa-sync-alt" aria-hidden="true"></i>
        </button>
      </div>
    </div>
    <div class="d-lg-none">
      <div class="row g-3">
        <div v-for="u in paged" :key="u._key" class="col-12">
          <div class="card elevated h-100 user-card">
            <div class="card-body">
              <div class="d-flex align-items-start justify-content-between">
                <div class="d-flex align-items-center gap-3">
                  <div class="avatar ">{{ initials(u.userName || u.email) }}</div>
                  <div>
                    <div class="fw-semibold text-dark text-truncate" :title="u.userName || '—'">{{ u.userName || '—' }}</div>
                    <div class="small text-muted text-truncate" :title="u.email">{{ u.email }}</div>

                    <div v-if="u.role==='HOSPITAL'" class="small mt-1">
                      <i class="fas fa-hospital me-1 text-brand" aria-hidden="true"></i>
                      <span class="text-dark">{{ u.hospitalName || '—' }}</span>
                    </div>

                    <div v-else-if="u.role==='DONOR'" class="small mt-1">
                      <i class="fas fa-phone me-1 text-brand" aria-hidden="true"></i>
                      <span class="text-dark">{{ u.phone || '—' }}</span>
                      <span v-if="u.bloodType" class="ms-2 badge badge-soft-brand">{{ u.bloodType }}</span>
                    </div>

                    <div v-else class="small mt-1" v-if="u.phone">
                      <i class="fas fa-phone me-1 text-brand" aria-hidden="true"></i>
                      <span class="text-dark">{{ u.phone }}</span>
                    </div>
                  </div>
                </div>

                <div class="text-end">
                  <span :class="['badge', roleBadge(u.role)]">{{ prettyRole(u.role) }}</span>
                  <div class="mt-1">
                    <span :class="['badge', u.disabled ? 'badge-soft-secondary' : 'badge-soft-success']">
                      {{ u.disabled ? 'معطل' : 'نشط' }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="d-flex justify-content-between align-items-end mt-3">
                <small class="text-muted">أنشئ في {{ dt(u.createdAt) }}</small>
                <div class="btn-group">
                  <button class="btn btn-sm btn-outline-secondary" @click="openEdit(u)" title="تعديل"><i class="fas fa-edit" aria-hidden="true"></i></button>
                  <button
                    class="btn btn-sm"
                    :class="u.disabled ? 'btn-outline-success' : 'btn-outline-warning'"
                    @click="toggleDisabled(u)"
                    :title="u.disabled ? 'تفعيل' : 'تعطيل'"
                  >
                    <i :class="u.disabled ? 'fas fa-unlock' : 'fas fa-lock'" aria-hidden="true"></i>
                  </button>
                  <button class="btn btn-sm btn-outline-danger" @click="openDelete(u)" title="حذف"><i class="fas fa-trash" aria-hidden="true"></i></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!loading && paged.length === 0" class="col-12">
          <div class="card elevated">
            <div class="card-body text-center py-5">
              <div class="mb-2 text-dark fw-semibold">لا يوجد مستخدمون</div>
              <div class="text-muted small mb-3">جرّب تغيير عوامل التصفية أو البحث، أو أضف مستخدمًا جديدًا.</div>
              <button class="btn btn-brand btn-sm" @click="openAdd"><i class="fas fa-user-plus me-1" aria-hidden="true"></i> إضافة مستخدم</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pager -->
      <div v-if="pages > 1" class="d-flex justify-content-center align-items-center gap-2 mt-3">
        <button class="btn btn-sm btn-outline-secondary" :disabled="page===1" @click="page--">السابق</button>
        <span class="small text-muted">صفحة {{ page }} / {{ pages }}</span>
        <button class="btn btn-sm btn-outline-secondary" :disabled="page===pages" @click="page++">التالي</button>
      </div>
    </div>

    <!-- Table: Desktop -->
    <div class="d-none d-lg-block">
        <div class="card elevated">
        <div class="card-header bg-white">
          <h5 class="m-0 text-dark fw-semibold">كل المستخدمين</h5>
        </div>
        <div class="table-responsive">
          <table class="table table-modern mb-0">
            <thead class="table-head-primary">
              <tr>
                <th style="min-width: 220px;">المستخدم</th>
                <th>الدور</th>
                <th>الحالة</th>
                <th>التفاصيل</th>
                <th class="text-end" style="min-width: 160px;">تاريخ الإنشاء</th>
                <th class="text-end" style="min-width: 180px;">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in paged" :key="u._key">
                <td>
                  <div class="d-flex align-items-center gap-3">
                    <div class="avatar">{{ initials(u.userName || u.email) }}</div>
                    <div class="text-truncate">
                      <div class="fw-semibold text-dark">{{ u.userName || '—' }}</div>
                      <small class="text-muted">{{ u.email }}</small>
                    </div>
                  </div>
                </td>
                <td><span :class="['badge', roleBadge(u.role)]">{{ prettyRole(u.role) }}</span></td>
                <td>
                  <span :class="['badge', u.disabled ? 'badge-soft-secondary' : 'badge-soft-success']">
                    {{ u.disabled ? 'معطل' : 'نشط' }}
                  </span>
                </td>
                <td>
                  <div v-if="u.phone" class="text-truncate">
                    <i class="fas fa-phone me-1 text-brand" aria-hidden="true"></i>
                    <span class="text-dark">{{ u.phone }}</span>
                  </div>

                  <div v-if="u.role==='HOSPITAL' && u.hospitalName" class="text-truncate">
                    <i class="fas fa-hospital me-1 text-brand" aria-hidden="true"></i>
                    <span class="text-dark">{{ u.hospitalName }}</span>
                  </div>

                  <div v-if="u.role==='DONOR'" class="text-truncate">
                    <span v-if="u.bloodType" class="badge badge-soft-brand me-1">{{ u.bloodType }}</span>
                    <small v-if="u.donorAddress" class="text-muted">{{ u.donorAddress }}</small>
                  </div>
                </td>
                <td class="text-end"><small class="text-muted">{{ dt(u.createdAt) }}</small></td>
                <td class="text-end">
                  <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" @click="openEdit(u)" title="تعديل"><i class="fas fa-edit" aria-hidden="true"></i></button>
                    <button
                      class="btn btn-sm"
                      :class="u.disabled ? 'btn-outline-success' : 'btn-outline-warning'"
                      @click="toggleDisabled(u)"
                      :title="u.disabled ? 'تفعيل' : 'تعطيل'"
                    >
                      <i :class="u.disabled ? 'fas fa-unlock' : 'fas fa-lock'" aria-hidden="true"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" @click="openDelete(u)" title="حذف"><i class="fas fa-trash" aria-hidden="true"></i></button>
                  </div>
                </td>
              </tr>
              <tr v-if="!loading && paged.length===0">
                <td colspan="6" class="text-center py-5 text-muted">لا يوجد مستخدمون يطابقون عوامل التصفية.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="pages > 1" class="d-flex justify-content-between align-items-center mt-3">
        <div class="small text-muted">
          عرض {{ (page-1)*pageSize + 1 }}–{{ Math.min(page*pageSize, filtered.length) }} من {{ filtered.length }}
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-sm btn-outline-secondary" :disabled="page===1" @click="page--">السابق</button>
          <span class="small text-muted">صفحة {{ page }} / {{ pages }}</span>
          <button class="btn btn-sm btn-outline-secondary" :disabled="page===pages" @click="page++">التالي</button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="modal-mask" @keydown.esc="closeModal">
      <div class="modal-wrapper" @click.self="closeModal">
        <div class="modal-card modal-card-lg">
          <div class="modal-header sticky-top">
            <h5 class="m-0 text-dark">{{ editing ? 'تعديل مستخدم' : 'إضافة مستخدم' }}</h5>
            <button class="btn-close" @click="closeModal" aria-label="إغلاق"></button>
          </div>

          <div class="modal-body scroll-area">
            <!-- Identity -->
            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">البريد الإلكتروني</label>
                <input
                  type="email"
                  v-model.trim="form.email"
                  class="form-control"
                  :class="{'is-invalid': touched.email && !isEmailValid}"
                  placeholder="user@gmail.com / @outlook / @hotmail"
                  :readonly="editing"
                />
                <div v-if="touched.email && !isEmailValid" class="invalid-feedback d-block">
                  البريد غير صالح (يجب أن يكون @gmail أو @outlook أو @hotmail)
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">اسم المستخدم</label>
                <input
                  type="text"
                  v-model.trim="form.userName"
                  class="form-control"
                  :class="{'is-invalid': touched.userName && !isUserNameValid}"
                  placeholder="من 2 إلى 15 حرفًا، ويمكن إضافة شرطة ورقمين"
                />
                <div v-if="touched.userName && !isUserNameValid" class="invalid-feedback d-block">
                  يجب أن يكون من 2 إلى 15 حرفًا، ويمكن إضافة شرطة ورقمين كحد أقصى.
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">الدور</label>
                <select v-model="form.role" class="form-select">
                  <option value="">اختر الدور</option>
                  <option value="DONOR">متبرع</option>
                  <option value="HOSPITAL">مستشفى</option>
                  <option value="ADMIN">مدير</option>
                  <option value="SUPERADMIN">مدير عام</option>
                </select>
              </div>

              <!-- Password toggle button -->
              <div class="col-12 col-md-6 d-flex align-items-end">
                <div class="w-100">
                  <label class="form-label small text-dark">&nbsp;</label>
                  <button v-if="editing && !showPwSection" class="btn w-100 btn-outline-secondary" @click="showPwSection = true">
                    <i class="fas fa-key me-1" aria-hidden="true"></i> تعيين / إعادة تعيين كلمة المرور
                  </button>
                </div>
              </div>
            </div>

            <!-- Passwords -->
            <div class="row g-3" v-if="!editing || showPwSection">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">كلمة المرور</label>
                <div :class="['pwd-wrapper', { invalid: touched.password && !isPasswordValid }]">
                  <input
                    :type="showPw ? 'text' : 'password'"
                    v-model="form.password"
                    class="form-control pwd-input"
                    placeholder="8 إلى 20 رمزًا تتضمن ! $ @ %"
                    autocomplete="new-password"
                  />
                  <i :class="['pwd-icon', showPw ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw = !showPw" aria-hidden="true" />
                </div>
                <div v-if="touched.password && !isPasswordValid" class="invalid-feedback d-block">
                  يجب أن تحتوي على 8 إلى 20 رمزًا، وحرف كبير وصغير ورقم ورمز واحد (! $ @ %).
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">التأكيد</label>
                <div :class="['pwd-wrapper', { invalid: confirmInvalid }]">
                  <input
                    :type="showPw2 ? 'text' : 'password'"
                    v-model="form.confirm"
                    class="form-control pwd-input"
                    placeholder="تأكيد كلمة المرور"
                    autocomplete="new-password"
                  />
                  <i :class="['pwd-icon', showPw2 ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw2 = !showPw2" aria-hidden="true" />
                </div>
                <div v-if="confirmInvalid" class="invalid-feedback d-block">كلمتا المرور غير متطابقتين.</div>
              </div>
            </div>

            <!-- Role-specific fields -->
            <div class="row g-3" v-if="form.role === 'HOSPITAL'">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">اسم المستشفى</label>
                <input v-model.trim="form.hospitalName" class="form-control" placeholder="اسم المستشفى" />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">عنوان المستشفى</label>
                <input v-model.trim="form.hospitalAddress" class="form-control" placeholder="عنوان المستشفى" />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">رقم التواصل</label>
                <input v-model.trim="form.contactPhone" class="form-control" placeholder="+9677..." />
              </div>
            </div>

            <div class="row g-3" v-else-if="form.role === 'DONOR'">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">الهاتف (اليمن)</label>
                <!-- Styled & behavior like Register.vue -->
                <VueTelInput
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
                    placeholder: 'رقم الهاتف',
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

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">تاريخ الميلاد</label>
                <input
                  :type="dobInputType"
                  v-model="form.dob"
                  :max="maxDob"
                  class="form-control"
                  placeholder="YYYY-MM-DD"
                  :class="{ 'is-invalid': dobTouched && !isDobValid }"
                  @focus="dobInputType = 'date'"
                  @blur="onDobBlur"
                />
                <div v-if="dobTouched && !isDobValid" class="invalid-feedback d-block">يجب ألا يقل العمر عن 15 سنة.</div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">فصيلة الدم</label>
                <select v-model="form.bloodType" class="form-select">
                  <option value="">اختر فصيلة الدم</option>
                  <option v-for="b in bloodTypes" :key="b">{{ b }}</option>
                </select>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">العنوان</label>
                <input v-model.trim="form.donorAddress" class="form-control" placeholder="العنوان" />
              </div>
            </div>

            <div class="row g-3" v-else-if="form.role==='ADMIN' || form.role==='SUPERADMIN'">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">رقم التواصل (اختياري)</label>
                <input v-model.trim="form.contactPhone" class="form-control" placeholder="+9677..." />
              </div>
            </div>
          </div>

          <div class="modal-footer sticky-bottom">
            <button class="btn btn-outline-secondary" :disabled="saving" @click="closeModal">إلغاء</button>
            <button class="btn btn-brand" :disabled="!canSave || saving" @click="save">
              <span v-if="!saving">{{ editing ? 'حفظ التغييرات' : 'إنشاء مستخدم' }}</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                <span>جارٍ الحفظ...</span>
                <i class="fas fa-spinner fa-spin" aria-hidden="true"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Modal -->
    <div v-if="showDelete" class="modal-mask" @keydown.esc="showDelete=false">
      <div class="modal-wrapper" @click.self="showDelete=false">
        <div class="modal-card">
          <div class="modal-header sticky-top">
            <h5 class="m-0 text-dark">حذف المستخدم</h5>
            <button class="btn-close" @click="showDelete=false" aria-label="إغلاق"></button>
          </div>
          <div class="modal-body">
            <div class="text-dark">
              هل تريد حذف
              <strong>{{ toDelete?.userName || toDelete?.email }}</strong>?
            </div>
            <div class="small text-muted mt-2">
              سيؤدي ذلك إلى حذف الملف الشخصي وربط اسم المستخدم. سيتم حذف حساب المصادقة عبر Cloud Function إذا كانت متاحة.
            </div>
          </div>
          <div class="modal-footer sticky-bottom">
            <button class="btn btn-outline-secondary" :disabled="deleting" @click="showDelete=false">إلغاء</button>
            <button class="btn btn-danger" :disabled="deleting" @click="doDelete">
              <span v-if="!deleting">حذف</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                <span>جارٍ الحذف...</span><i class="fas fa-spinner fa-spin" aria-hidden="true"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- Using the global spinner (no local overlay) -->
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useToast } from 'vue-toastification'
import { db } from '@/lib/firebase'
import { ref as rtdbRef, get, update, set, remove, runTransaction } from 'firebase/database'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { show as showSpin, hide as hideSpin } from '@/lib/spinner'

/* Phone input like Register.vue */
import { VueTelInput } from 'vue-tel-input'
import 'vue-tel-input/vue-tel-input.css'

const toast = useToast()
let functions
try { functions = getFunctions() } catch { /* optional if not initialized */ }

/* ---------- State ---------- */
const loading = ref(true)
const users   = ref([])

const search       = ref('')
const filterRole   = ref('')
const filterStatus = ref('')

const page     = ref(1)
const pageSize = 12

/* ---------- Modal / Forms ---------- */
const showModal = ref(false)
const editing   = ref(false)
const saving    = ref(false)
const form = reactive({
  uid: '', email: '', userName: '', role: '',
  // donor-only strict fields
  phone: '', dob: '', bloodType: '', donorAddress: '',
  // hospital-only fields
  hospitalName: '', hospitalAddress: '',
  // generic contact for non-donor roles
  contactPhone: '',
  // password
  password: '', confirm: ''
})
const showPwSection = ref(false)
const showPw  = ref(false)
const showPw2 = ref(false)
const touched = reactive({ email:false, userName:false, password:false })

/* Delete */
const showDelete = ref(false)
const deleting   = ref(false)
const toDelete   = ref(null)

/* ---------- Validation ---------- */
const EMAIL_RE = /^[\w.-]+@(gmail|outlook|hotmail)\.com$/i
// Unicode-aware username: letters (including Arabic), numbers, underscore and hyphen
const USER_RE  = /^[\p{L}\p{N}_-]{2,}$/u
// Password: require a digit and a special symbol, allow Unicode letters, length 8-20
const PW_RE    = /^(?=.*\d)(?=.*[!$@%])[^\s]{8,20}$/u

const isEmailValid    = computed(() => EMAIL_RE.test(form.email || ''))
const isUserNameValid = computed(() => (form.userName || '').length <= 15 && USER_RE.test(form.userName || ''))
const isPasswordValid = computed(() => !showPwSection.value && editing.value ? true : PW_RE.test(form.password || ''))
const confirmInvalid  = computed(() => ( !editing.value || showPwSection.value ) ? (form.confirm && form.confirm !== form.password) : false)

/* Phone + DOB (Donor strict: Yemen 7xxxxxxxx) — same logic as Register.vue */
const phoneTouched = ref(false)
const phoneDisplay = ref('')
const libValid     = ref(false)
function onPhoneValidate(v){ libValid.value = !!v?.isValid }

async function prefill05(e){
  if(!phoneDisplay.value){
    phoneDisplay.value='7'
    await nextTick()
    try{ e?.target?.setSelectionRange?.(1,1) }catch{}
  }
}
function force05Format(){
  let digits = (phoneDisplay.value||'').replace(/\D+/g,'')
  if (digits.startsWith('00967')) digits = digits.slice(2)
  if (digits.startsWith('967')) digits = digits.slice(3)
  digits = digits.replace(/^0+/, '')
  if (digits && !digits.startsWith('7')) digits = `7${digits}`
  digits = digits.slice(0,9)
  phoneDisplay.value = digits
}
const isPhoneValid = computed(()=> /^7\d{8}$/.test((phoneDisplay.value||'').replace(/\D+/g,'')))
const phoneE164    = computed(()=> isPhoneValid.value ? `+967${phoneDisplay.value}` : '')

const dobTouched   = ref(false)
const dobInputType = ref('text')
const maxDob = (()=>{ const d=new Date(); d.setFullYear(d.getFullYear()-15); return d.toISOString().split('T')[0] })()
const isDobValid = computed(()=> !!form.dob && new Date(form.dob) <= new Date(maxDob))
function onDobBlur(){ dobTouched.value=true; if(!form.dob) dobInputType.value='text' }
const bloodTypes   = ['A+','A-','B+','B-','AB+','AB-','O+','O-']

/* Save enablement */
const canSaveBase      = computed(() => isEmailValid.value && isUserNameValid.value && form.role)
const canSaveDonor     = computed(() => form.role !== 'DONOR' || (isPhoneValid.value && isDobValid.value && !!(form.donorAddress||'').trim()))
const canSavePassword  = computed(() => (!editing.value && isPasswordValid.value && !confirmInvalid.value) || (editing.value ? (!showPwSection.value || (isPasswordValid.value && !confirmInvalid.value)) : true))
const canSave          = computed(() => canSaveBase.value && canSaveDonor.value && canSavePassword.value)

/* ---------- Utils ---------- */
function initials(name){ const s=String(name||'').trim(); if(!s) return 'U'; const p=s.split(/\s+|_/); return ((p[0]?.[0]||'U')+(p[1]?.[0]||'')).toUpperCase() }
function prettyRole(r){
  const R = (r || '').toString().toUpperCase()
  return {
    DONOR: 'متبرع',
    HOSPITAL: 'مستشفى',
    ADMIN: 'مدير',
    SUPERADMIN: 'مدير عام'
  }[R] || '—'
}
function roleBadge(r){
  const R=(r||'').toUpperCase()
  if (R==='DONOR')     return 'badge-soft-brand'
  if (R==='HOSPITAL')  return 'badge-soft-primary'
  if (R==='SUPERADMIN')return 'badge-soft-danger'
  if (R==='ADMIN')     return 'badge-soft-secondary'
  return 'badge-soft-muted'
}
function dt(ts){ return ts ? new Date(ts).toLocaleString('ar') : '—' }

/* ---------- Data load ---------- */
function toList(v){
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x,i)=> ({ _key:String(i), ...x }))
  return Object.keys(v).map(k => ({ _key:k, ...v[k] }))
}

async function reload(){
  loading.value = true
  showSpin()
  try{
    const [uSnap, dSnap, hSnap] = await Promise.all([
      get(rtdbRef(db, 'users')),
      get(rtdbRef(db, 'donors')),
      get(rtdbRef(db, 'hospitals'))
    ])

    const uObj  = uSnap.val() || {}
    const list  = Array.isArray(uObj)
      ? uObj.filter(Boolean).map((x,i)=>({_key:String(i), uid:String(i), ...x}))
      : Object.keys(uObj).map(k=>({_key:k, uid:k, ...uObj[k]}))

    const donors = toList(dSnap.val())
    const donorByUid = {}
    donors.forEach(d => { if (d.userUid) donorByUid[String(d.userUid)] = d })

    const hospitals = toList(hSnap.val())
    const hospByUid = {}
    hospitals.forEach(h => { if (h.userUid) hospByUid[String(h.userUid)] = h })

    users.value = list
      .map(u => {
        const uid = String(u.uid || u._key)
        const du  = donorByUid[uid]
        const hu  = hospByUid[uid]
        return {
          ...u,
          phone: u.phone || du?.phone || hu?.phone || '',
          bloodType: u.bloodType || du?.bloodType || '',
          donorAddress: u.donorAddress || du?.address || '',
          dob: u.dob || du?.dateOfBirth || '',
          hospitalName: u.hospitalName || hu?.hospitalName || '',
          hospitalAddress: u.hospitalAddress || hu?.address || '',
        }
      })
      .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))

  }catch(e){
    console.error(e)
    toast.error('تعذر تحميل المستخدمين.')
  }finally{
    loading.value = false
    hideSpin()
  }
}

/* ---------- Filters & paging ---------- */
const filtered = computed(() => {
  const q=(search.value||'').toLowerCase().trim()
  return users.value.filter(u=>{
    if (filterRole.value && (u.role||'').toUpperCase()!==filterRole.value) return false
    if (filterStatus.value){
      const dis=!!u.disabled
      if (filterStatus.value==='active' && dis) return false
      if (filterStatus.value==='disabled' && !dis) return false
    }
    if (!q) return true
    const hay = [
      u.userName, u.email, u.phone, u.hospitalName,
      u.bloodType, u.hospitalAddress, u.donorAddress
    ].map(x=>String(x||'').toLowerCase())
    return hay.some(s=>s.includes(q))
  })
})
const pages = computed(()=> Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const paged = computed(()=>{
  if (page.value>pages.value) page.value=pages.value
  const start=(page.value-1)*pageSize
  return filtered.value.slice(start, start+pageSize)
})

/* ---------- Username mapping ---------- */
async function claimUserName(uid, lower){
  const ref = rtdbRef(db, `usernames/${lower}`)
  const tx = await runTransaction(ref, cur => (cur==null ? uid : cur))
  if (tx.snapshot.val() !== uid) throw new Error('اسم المستخدم مستخدم بالفعل.')
}
async function releaseUserName(uid, lower){
  if (!lower) return
  const ref = rtdbRef(db, `usernames/${lower}`)
  await runTransaction(ref, cur => (cur === uid ? null : cur))
}

/* ---------- Modal helpers ---------- */
function resetForm(){
  form.uid=''; form.email=''; form.userName=''; form.role=''
  form.phone=''; form.dob=''; form.bloodType=''; form.donorAddress=''
  form.hospitalName=''; form.hospitalAddress=''; form.contactPhone=''
  form.password=''; form.confirm=''
  showPwSection.value=!editing.value
  showPw.value=false; showPw2.value=false
  touched.email=false; touched.userName=false; touched.password=false
  phoneDisplay.value=''; phoneTouched.value=false; libValid.value=false
  dobTouched.value=false; dobInputType.value='text'
}
function openAdd(){ editing.value=false; resetForm(); showModal.value=true }
function openEdit(u){
  editing.value=true; resetForm()
  form.uid = u.uid || u._key
  form.email = (u.email||'').toLowerCase()
  form.userName = u.userName || ''
  form.role = (u.role||'').toUpperCase()

  if (form.role==='DONOR'){
    phoneDisplay.value = (u.phone?.startsWith('+967') ? u.phone.slice(4) : (u.phone||''))
    form.dob = u.dob || ''
    form.bloodType = u.bloodType || ''
    form.donorAddress = u.donorAddress || ''
  } else if (form.role==='HOSPITAL'){
    form.hospitalName = u.hospitalName || ''
    form.hospitalAddress = u.hospitalAddress || ''
    form.contactPhone = u.phone || ''
  } else {
    form.contactPhone = u.phone || ''
  }
  showModal.value=true
}
function closeModal(){ if(!saving.value) showModal.value=false }

/* ---------- Save ---------- */
async function save(){
  touched.email=true; touched.userName=true; touched.password=true
  if (!canSave.value){ toast.error('يرجى تصحيح الحقول المحددة.'); return }

  saving.value=true
  showSpin()
  try{
    let uid = form.uid

    if (!editing.value && functions){
      try{
        const upsert = httpsCallable(functions, 'adminUpsertUser')
        const res = await upsert({
          email: form.email.toLowerCase(),
          password: form.password,
          displayName: form.userName,
          role: form.role
        })
        uid = String(res.data?.uid || '')
      }catch{
        uid = uid || `rt_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
      }
    }else if (!editing.value){
      uid = uid || `rt_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
    }

    const userNameRaw = (form.userName||'').trim()
    const newLower    = userNameRaw.toLowerCase()

    if (editing.value){
      const current = users.value.find(x => (x.uid||x._key)===uid)
      const oldLower = (current?.userNameLower || (current?.userName||'').toLowerCase())
      if (newLower !== oldLower){ await claimUserName(uid, newLower); await releaseUserName(uid, oldLower) }
    }else{
      await claimUserName(uid, newLower)
    }

    const base = {
      uid,
      email: form.email.toLowerCase(),
      userName: userNameRaw,
      userNameLower: newLower,
      role: form.role,
      updatedAt: Date.now(),
      createdAt: editing.value ? undefined : Date.now()
    }

    if (form.role==='DONOR'){
      base.phone = phoneE164.value
      Object.assign(base, {
        dob: form.dob,
        bloodType: form.bloodType,
        donorAddress: (form.donorAddress||'').trim()
      })
      await upsertByUserUid('donors', uid, {
        userUid: uid,
        address: (form.donorAddress||'').trim(),
        bloodType: form.bloodType,
        dateOfBirth: form.dob,
        phone: phoneE164.value
      })
      await removeAllByUserUid('hospitals', uid)
    } else if (form.role==='HOSPITAL'){
      base.phone = (form.contactPhone||'').trim()
      base.hospitalName = (form.hospitalName||'').trim()
      base.hospitalAddress = (form.hospitalAddress||'').trim()
      await upsertByUserUid('hospitals', uid, {
        userUid: uid,
        hospitalName: (form.hospitalName||'').trim(),
        address: (form.hospitalAddress||'').trim(),
        phone: (form.contactPhone||'').trim()
      })
      await removeAllByUserUid('donors', uid)
    } else {
      base.phone = (form.contactPhone||'').trim()
      await removeAllByUserUid('donors', uid)
      await removeAllByUserUid('hospitals', uid)
    }

    await update(rtdbRef(db, `users/${uid}`), base)

    if (form.role==='ADMIN' || form.role==='SUPERADMIN'){
      await set(rtdbRef(db, `admins/${uid}`), { key:uid, userUid:uid, role:form.role })
    }else{
      await remove(rtdbRef(db, `admins/${uid}`)).catch(()=>{})
    }

    toast.success(editing.value ? 'تم تحديث المستخدم.' : 'تم إنشاء المستخدم.')
    showModal.value=false
    await reload()
  }catch(e){
    console.error(e); toast.error(e?.message || 'تعذر حفظ المستخدم.')
  }finally{
    saving.value=false
    hideSpin()
  }
}

/* Upsert helpers */
async function upsertByUserUid(path, uid, payload){
  await removeAllByUserUid(path, uid)
  await set(rtdbRef(db, `${path}/${uid}`), payload)
}
async function removeAllByUserUid(path, uid){
  const snap = await get(rtdbRef(db, path))
  const list = toList(snap.val())
  const targets = list.filter(x => String(x.userUid||'') === String(uid))
  for (const row of targets){
    if (row._key) await remove(rtdbRef(db, `${path}/${row._key}`)).catch(()=>{})
  }
  await remove(rtdbRef(db, `${path}/${uid}`)).catch(()=>{})
}

/* ---------- Disable / Enable ---------- */
async function toggleDisabled(u){
  showSpin()
  try{
    const newVal = !u.disabled
    await update(rtdbRef(db, `users/${u.uid||u._key}`), { disabled:newVal, updatedAt:Date.now() })
    if (functions){
      try{
        const setDis = httpsCallable(functions, 'adminSetDisabled')
        await setDis({ uid: u.uid||u._key, disabled:newVal })
      }catch{/* optional */}
    }
    toast.success(newVal ? 'تم تعطيل المستخدم.' : 'تم تفعيل المستخدم.')
    await reload()
  }catch{
    toast.error('تعذر تغيير حالة المستخدم.')
  }finally{
    hideSpin()
  }
}

/* ---------- Delete ---------- */
function openDelete(u){ toDelete.value=u; showDelete.value=true }
async function doDelete(){
  if (!toDelete.value) return
  deleting.value=true
  showSpin()
  const uid = toDelete.value.uid || toDelete.value._key
  try{
    const lower = (toDelete.value.userNameLower || (toDelete.value.userName||'').toLowerCase())
    await releaseUserName(uid, lower)
    await removeAllByUserUid('donors', uid)
    await removeAllByUserUid('hospitals', uid)
    await remove(rtdbRef(db, `admins/${uid}`)).catch(()=>{})
    await remove(rtdbRef(db, `users/${uid}`))
    if (functions){
      try{
        const delFn = httpsCallable(functions, 'adminDeleteUser')
        await delFn({ uid })
      }catch{/* optional */}
    }
    toast.success('تم حذف المستخدم.')
    showDelete.value=false
    await reload()
  }catch(e){
    console.error(e); toast.error('تعذر حذف المستخدم.')
  }finally{
    deleting.value=false
    hideSpin()
  }
}

onMounted(reload)
</script>

<style scoped>
/* -------- Brand scope -------- */
.hero-admin{ border: none; box-shadow: none; }
.hero-title{ font-family: 'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial; font-weight: 700; }

.brand-scope {
  --ld-brand: #ffa4c0;  /* primary brand pink */
  --ld-deep:  #a10d00;  /* deep brand red */
  --ld-shadow-1: 0 1rem 2rem rgba(161, 13, 0, 0.28);
  --ld-shadow-2: 0 0.25rem 0.75rem rgba(161, 13, 0, 0.35);
  --ld-shadow-sm-1: 0 .5rem 1rem rgba(161,13,0,.16);
  --ld-shadow-sm-2: 0 .125rem .375rem rgba(161,13,0,.18);
}

/* Hero controls grid */
.hero-controls{
  display: grid;
  grid-template-columns: max-content max-content max-content max-content;
  grid-auto-rows: auto;
  gap: .5rem;
  justify-content: end;
  justify-items: end;
  align-content: end;
  width: max-content;
}
.hero-controls .search{ grid-column: 1 / -1; width: 100%; }

@media (max-width: 576px){
  .hero-controls{ grid-template-columns: 1fr; justify-content: stretch; justify-items: stretch; width: 100%; }
  .hero-controls .search,
  .hero-controls select,
  .hero-controls button{ width: 100%; }
}

/* Cards / elevation */
.card.elevated{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 14px;
  box-shadow: var(--ld-shadow-sm-1), var(--ld-shadow-sm-2);
}
.card .card-header{ border-bottom: 1px solid rgba(0,0,0,.06); }

/* Brand accents */
.btn-brand { background: var(--ld-brand); border-color: var(--ld-brand); color: #651f2a; font-weight: 600; }
.btn-brand:hover { filter: brightness(0.96); color: #651f2a; }
.text-brand { color: var(--ld-deep); }

/* Badges */
.badge-soft-brand     { background: rgba(255,164,192,.18); color: var(--ld-deep); }
.badge-soft-primary   { background: rgba(13,110,253,.12); color: #0d6efd; }
.badge-soft-success   { background: rgba(25,135,84,.14); color: #198754; }
.badge-soft-secondary { background: rgba(108,117,125,.12); color: #6c757d; }
.badge-soft-danger    { background: rgba(220,53,69,.12); color: #dc3545; }
.badge-soft-muted     { background: rgba(0,0,0,.06);   color: rgba(0,0,0,.55); }

/* Table */
.table-modern{ --row-pad-y:.8rem; --row-pad-x:1rem; border-collapse: separate; border-spacing: 0; }
.table-modern thead th{
  position: sticky; top: 0;
  padding: var(--row-pad-y) var(--row-pad-x);
  font-weight: 600;
  border-bottom: 1px solid rgba(0,0,0,.06) !important;
}
.table-head-primary th{ background: rgba(255,164,192,.22); color: var(--ld-deep); }
.table-modern tbody td{ padding: var(--row-pad-y) var(--row-pad-x); vertical-align: middle; border-top: 1px solid rgba(0,0,0,.04); }
.table-modern tbody tr:hover{ background: rgba(255,164,192,.12); }

/* Avatar */
.avatar{
  width:42px;height:42px;border-radius:12px;
  display:inline-flex;align-items:center;justify-content:center;
  background:#fff;border:1px solid rgba(0,0,0,.06); font-weight:700; color: var(--ld-deep);
}

/* ------- Modal (smaller & enhanced) ------- */
.modal-mask{
  position:fixed; inset:0;
  background:rgba(0,0,0,.28);
  display:flex; align-items:center; justify-content:center; z-index:2001; padding: 1rem;
  backdrop-filter: saturate(120%) blur(2px);
}
.modal-wrapper{ width:100%; max-width: 720px; }
.modal-card{
  background:#fff; border-radius:16px; overflow:hidden;
  border:1px solid rgba(0,0,0,.06);
  box-shadow: 0 20px 40px rgba(0,0,0,.20), 0 2px 10px rgba(0,0,0,.08);
  display:flex; flex-direction:column; max-height:90vh; width:100%;
}
.modal-card-lg{ max-width: 720px; margin:0 auto; }
.modal-header, .modal-footer{
  padding:.75rem 1rem;
  background: linear-gradient(180deg, #fafafa, #ffffff);
  border-bottom:1px solid rgba(0,0,0,.06);
}
.modal-footer{
  border-top:1px solid rgba(0,0,0,.06); border-bottom:0; display:flex; gap:.5rem; justify-content:flex-end;
}
.modal-body{ padding:1rem; }
.sticky-top{ position: sticky; top:0; z-index:1; }
.sticky-bottom{ position: sticky; bottom:0; z-index:1; }
.scroll-area{ overflow:auto; max-height:min(70vh, 680px); }

/* Inputs */
.form-control, .form-select{ border:1px solid #ced4da; border-radius:10px; }
.form-control:focus, .form-select:focus{ border-color: var(--ld-brand); box-shadow: 0 0 0 .25rem rgba(255, 164, 192, .25); }
.form-control.is-invalid{ background-image:none !important; padding-right:.75rem; }

/* Password wrapper (same as Register.vue) */
.pwd-wrapper { position: relative; background:#fff; border: 1px solid #ced4da; border-radius: 10px; }
.pwd-wrapper.invalid { border-color: #dc3545; }
.pwd-input { border: none; box-shadow:none; width: 100%; padding: .5rem 2.5rem .5rem .75rem; border-radius: 10px; background: transparent; }
.pwd-input:focus { outline: none; }
.pwd-icon { position: absolute; top: 50%; inset-inline-end: .75rem; inset-inline-start: auto; transform: translateY(-50%); font-size:1rem; color: var(--ld-deep); }

/* vue-tel-input styled like Register.vue */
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
:deep(.vue-tel-input.ld-vti .vti__dropdown .vti__dropdown-arrow) { display: none !important; }
:deep(.vue-tel-input.ld-vti .vti__input) {
  width: 100%; height: calc(1.5em + .75rem + 2px);
  padding: .375rem .75rem !important; font-size: 1rem; line-height: 1.5;
  color: #212529; background: transparent;
  border: none !important; outline: none !important; box-shadow: none !important;
}
:deep(.vue-tel-input.ld-vti .vti__input::placeholder) { color: #70747f; opacity: 1; }

/* Validation tweaks (match Register.vue feel) */
.invalid-feedback { margin: .25rem 0 .6rem; font-size: .75rem; }
.user-card{ transition: transform .15s ease; }
.user-card:hover{ transform: translateY(-2px); }
</style>

