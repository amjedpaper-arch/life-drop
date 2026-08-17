<template>
  <div class="container-fluid py-4 brand-scope hospitals-scope">
    <div class="rounded-3 px-3 px-md-4 py-3 mb-4 bg-primary text-white d-flex flex-wrap justify-content-between align-items-end gap-3">
      <div>
        <h1 class="mb-1 fw-bold">المستشفيات</h1>
        <div class="small text-white-75">إدارة ملفات المستشفيات وجهات الاتصال والنشاط</div>
      </div>
      <div class="toolbar d-flex flex-wrap align-items-center gap-2">
        <div class="input-group input-group-sm ctl">
          <span class="input-group-text bg-white"><i class="fas fa-search"></i></span>
          <input
            v-model.trim="search"
            type="text"
            class="form-control"
            placeholder="ابحث عن مستشفى أو بريد"
            aria-label="ابحث عن مستشفى أو بريد"
          />
        </div>
        <select v-model="filterActivity" class="form-select form-select-sm ctl" aria-label="تصفية حسب الطلبات">
          <option value="">الكل</option>
          <option value="active">طلبات نشطة</option>
          <option value="none">بدون طلبات</option>
        </select>
        <select v-model="sortKey" class="form-select form-select-sm ctl" aria-label="ترتيب">
          <option value="name">ترتيب: الاسم</option>
          <option value="created">ترتيب: تاريخ الإنشاء</option>
          <option value="requests">ترتيب: الطلبات</option>
        </select>
        <button class="btn btn-sm btn-brand ctl" @click="openAdd">
          <i class="fas fa-hospital me-1"></i> إضافة مستشفى
        </button>
        <button class="btn btn-sm btn-outline-light" :disabled="loading" @click="reload" title="تحديث">
          <i class="fas fa-sync-alt"></i>
        </button>
      </div>
    </div>

    <!-- Mobile / Tablet: cards -->
    <div class="d-lg-none">
      <div class="row g-3">
        <div v-for="h in paged" :key="h.id" class="col-12">
          <div class="card elevated hospital-card h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start">
                <div class="min-w-0">
                  <div class="fw-semibold text-dark text-truncate" :title="h.hospitalName">{{ h.hospitalName }}</div>
                  <div class="small text-muted text-truncate" :title="h.address">{{ h.address }}</div>

                  <div class="small mt-2">
                    <i class="fas fa-envelope me-1 text-brand"></i>
                    <span class="text-dark">{{ h.user?.email || '—' }}</span>
                  </div>
                  <div v-if="h.phone" class="small mt-1">
                    <i class="fas fa-phone me-1 text-brand"></i>
                    <span class="text-dark">{{ h.phone }}</span>
                  </div>
                </div>

                <div class="text-end">
                  <span class="badge badge-soft-brand" :title="`${h.requests.active} نشطة / ${h.requests.total} إجمالي الطلبات`">
                    {{ h.requests.active }} / {{ h.requests.total }} طلب
                  </span>
                  <div class="mt-1">
                    <span class="badge badge-soft-success" :title="`${h.donations} تبرع`">
                      {{ h.donations }} تبرع
                    </span>
                  </div>
                </div>
              </div>

              <div class="d-flex justify-content-between align-items-end mt-3">
                <small class="text-muted">أنشئ {{ dt(h.user?.createdAt) }}</small>
                <div class="btn-group">
                  <button class="btn btn-sm btn-outline-secondary" @click="openEdit(h)" title="تعديل"><i class="fas fa-edit"></i></button>
                  <button class="btn btn-sm" :class="h.user?.disabled ? 'btn-outline-success' : 'btn-outline-warning'"
                          @click="toggleDisabled(h)" :title="h.user?.disabled ? 'تفعيل' : 'تعطيل'">
                    <i :class="h.user?.disabled ? 'fas fa-unlock' : 'fas fa-lock'"></i>
                  </button>
                  <button class="btn btn-sm btn-outline-danger" @click="openDelete(h)" title="حذف"><i class="fas fa-trash"></i></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!loading && paged.length===0" class="col-12">
          <div class="card elevated hospital-card">
            <div class="card-body text-center py-5">
              <div class="mb-2 text-dark fw-semibold">لا توجد مستشفيات</div>
              <div class="text-muted small mb-3">جرّب البحث أو عوامل التصفية، أو أضف مستشفى جديدًا.</div>
              <button class="btn btn-brand btn-sm" @click="openAdd"><i class="fas fa-hospital me-1"></i> إضافة مستشفى</button>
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

    <!-- Desktop: table -->
    <div class="d-none d-lg-block">
      <div class="card elevated hospitals-table">
        <div class="card-header bg-white">
          <h5 class="m-0 text-dark fw-semibold">كل المستشفيات</h5>
        </div>
        <div class="table-responsive">
          <table class="table table-modern mb-0">
            <thead class="table-head-primary">
              <tr>
                <th style="min-width: 260px;">المستشفى</th>
                <th>العنوان</th>
                <th>الهاتف</th>
                <th class="text-center">الطلبات</th>
                <th class="text-center">التبرعات</th>
                <th class="text-end" style="min-width: 160px;">تاريخ الإنشاء</th>
                <th class="text-end" style="min-width: 180px;">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="h in paged" :key="h.id">
                <td class="text-truncate">
                  <div class="fw-semibold text-dark text-truncate">{{ h.hospitalName }}</div>
                  <small class="text-muted text-truncate" :title="h.user?.email || '—'">{{ h.user?.email || '—' }}</small>
                </td>
                <td class="text-truncate" :title="h.address">{{ h.address }}</td>
                <td class="text-truncate">{{ h.phone || '—' }}</td>
                <td class="text-center">
                  <span class="badge badge-soft-brand">{{ h.requests.active }} / {{ h.requests.total }}</span>
                </td>
                <td class="text-center">
                  <span class="badge badge-soft-success">{{ h.donations }}</span>
                </td>
                <td class="text-end"><small class="text-muted">{{ dt(h.user?.createdAt) }}</small></td>
                <td class="text-end">
                  <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" @click="openEdit(h)" title="تعديل"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm" :class="h.user?.disabled ? 'btn-outline-success' : 'btn-outline-warning'"
                            @click="toggleDisabled(h)" :title="h.user?.disabled ? 'تفعيل' : 'تعطيل'">
                      <i :class="h.user?.disabled ? 'fas fa-unlock' : 'fas fa-lock'"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" @click="openDelete(h)" title="حذف"><i class="fas fa-trash"></i></button>
                  </div>
                </td>
              </tr>
              <tr v-if="!loading && paged.length===0">
                <td colspan="7" class="text-center py-5 text-muted">لا توجد مستشفيات تطابق عوامل التصفية.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pager -->
      <div v-if="pages > 1" class="d-flex justify-content-between align-items-center mt-3 hospitals-table">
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
            <h5 class="m-0 text-dark">{{ editing ? 'تعديل مستشفى' : 'إضافة مستشفى' }}</h5>
            <button class="btn-close" @click="closeModal" aria-label="إغلاق"></button>
          </div>

          <div class="modal-body scroll-area">
            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">اسم المستشفى</label>
                <input v-model.trim="form.hospitalName" class="form-control" placeholder="اسم المستشفى"
                       :class="{'is-invalid': touched.hospitalName && !form.hospitalName}" />
                <div v-if="touched.hospitalName && !form.hospitalName" class="invalid-feedback d-block">
                  اسم المستشفى مطلوب.
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">العنوان</label>
                <input v-model.trim="form.address" class="form-control" placeholder="العنوان"
                       :class="{'is-invalid': touched.address && !form.address}" />
                <div v-if="touched.address && !form.address" class="invalid-feedback d-block">
                  العنوان مطلوب.
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">البريد الإلكتروني للتواصل</label>
                <input v-model.trim="form.email" class="form-control" type="email" placeholder="example@gmail.com"
                       :class="{'is-invalid': touched.email && !isEmailValid}" />
                <div v-if="touched.email && !isEmailValid" class="invalid-feedback d-block">
                  يرجى إدخال بريد إلكتروني صالح.
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">رقم التواصل</label>
                <input v-model.trim="phoneDisplay" class="form-control" placeholder="7XXXXXXXX أو +9677..."
                       @focus="prefill05" @input="force05Format" />
                <div class="form-text">يفضل الرقم اليمني؛ سنحفظه بصيغة E.164 إذا بدأ بـ 7.</div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small text-dark">اسم المستخدم (اختياري)</label>
                <input v-model.trim="form.userName" class="form-control" placeholder="من 2 إلى 15 حرفًا، ويمكن استخدام شرطة ورقمين كحد أقصى"
                       :class="{'is-invalid': touched.userName && !isUserNameValid}" />
                <div v-if="touched.userName && !isUserNameValid" class="invalid-feedback d-block">
                  من 2 إلى 15 حرفًا، ويمكن استخدام شرطة ورقمين كحد أقصى.
                </div>
              </div>

              <div class="col-12 col-md-6" v-if="!editing">
                <label class="form-label small text-dark">كلمة المرور (للحساب الجديد)</label>
                <div :class="['pwd-wrapper', { invalid: touched.password && !isPasswordValid }]">
                  <input :type="showPw ? 'text' : 'password'" v-model="form.password" class="form-control pwd-input"
                         placeholder="8-20 حرفًا وتتضمن ! $ @ %" autocomplete="new-password" />
                  <i :class="['pwd-icon', showPw ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw = !showPw"/>
                </div>
                <div v-if="touched.password && !isPasswordValid" class="invalid-feedback d-block">
                  8-20 حرفًا، وحرف كبير وصغير ورقم ورمز واحد (! $ @ %)
                </div>
              </div>

              <div class="col-12 col-md-6" v-if="!editing">
                <label class="form-label small text-dark">التأكيد</label>
                <div :class="['pwd-wrapper', { invalid: confirmInvalid }]">
                  <input :type="showPw2 ? 'text' : 'password'" v-model="form.confirm" class="form-control pwd-input"
                         placeholder="تأكيد كلمة المرور" autocomplete="new-password" />
                  <i :class="['pwd-icon', showPw2 ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw2 = !showPw2"/>
                </div>
                <div v-if="confirmInvalid" class="invalid-feedback d-block">كلمتا المرور غير متطابقتين.</div>
              </div>
            </div>
          </div>

          <div class="modal-footer sticky-bottom">
            <button class="btn btn-outline-secondary" :disabled="saving" @click="closeModal">إلغاء</button>
            <button class="btn btn-brand" :disabled="!canSave || saving" @click="save">
              <span v-if="!saving">{{ editing ? 'حفظ التغييرات' : 'إنشاء مستشفى' }}</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                <span>جارٍ الحفظ...</span><i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete confirm -->
    <div v-if="showDelete" class="modal-mask" @keydown.esc="showDelete=false">
      <div class="modal-wrapper" @click.self="showDelete=false">
        <div class="modal-card">
          <div class="modal-header sticky-top">
            <h5 class="m-0 text-dark">حذف المستشفى</h5>
            <button class="btn-close" @click="showDelete=false" aria-label="إغلاق"></button>
          </div>
          <div class="modal-body">
            <div class="text-dark">
              هل تريد حذف <strong>{{ toDelete?.hospitalName }}</strong>؟
            </div>
            <div class="small text-muted mt-2">
              سيؤدي ذلك إلى حذف ملف المستشفى. سيبقى حساب المستخدم ما لم تحذفه بشكل منفصل.
            </div>
          </div>
          <div class="modal-footer sticky-bottom">
            <button class="btn btn-outline-secondary" :disabled="deleting" @click="showDelete=false">إلغاء</button>
            <button class="btn btn-danger" :disabled="deleting" @click="doDelete">
              <span v-if="!deleting">حذف</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                <span>جارٍ الحذف...</span><i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading overlay -->
    <div v-if="loading" class="position-fixed top-50 start-50 translate-middle w-100 vh-100 bg-white d-flex align-items-center justify-content-center" style="z-index:2000">
      <div class="text-center">
        <i class="fas fa-spinner fa-spin fa-2x text-primary mb-3"></i>
        <div class="small text-muted">جارٍ تحميل المستشفيات...</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { db } from '@/lib/firebase'
import { ref as rtdbRef, get, set, update, remove, runTransaction } from 'firebase/database'
import { getFunctions, httpsCallable } from 'firebase/functions'

const toast = useToast()
let functions
try { functions = getFunctions() } catch {/* optional */}

/* ---------- State ---------- */
const loading = ref(true)
const hospitals = ref([]) // denormalized rows: { id, hospitalName, address, phone, user:{...}, requests:{active,total}, donations }

const search = ref('')
const filterActivity = ref('')
const sortKey = ref('name')

const page = ref(1)
const pageSize = 12

/* ---------- Modals ---------- */
const showModal = ref(false)
const editing = ref(false)
const saving  = ref(false)
const form = reactive({
  id:'', uid:'', hospitalName:'', address:'', email:'', userName:'', password:'', confirm:''
})
const phoneDisplay = ref('') // store '7...' or '+967...'

const showPw = ref(false)
const showPw2 = ref(false)
const touched = reactive({ hospitalName:false, address:false, email:false, userName:false, password:false })

const showDelete = ref(false)
const deleting   = ref(false)
const toDelete   = ref(null)

/* ---------- Validation ---------- */
const GEN_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // allow any valid domain (admins/hospitals use org domains)
// Unicode-aware username (Arabic supported)
const USER_RE      = /^[\p{L}\p{N}_-]{2,}$/u
// Password: require digit and special char, allow Unicode letters, length 8-20
const PW_RE        = /^(?=.*\d)(?=.*[!$@%])[^\s]{8,20}$/u

const isEmailValid    = computed(()=> GEN_EMAIL_RE.test(form.email || ''))
const isUserNameValid = computed(()=> !form.userName ? true : ((form.userName || '').length <= 15 && USER_RE.test(form.userName || '')))
const isPasswordValid = computed(()=> editing.value ? true : PW_RE.test(form.password || ''))
const confirmInvalid  = computed(()=> editing.value ? false : (form.confirm && form.confirm !== form.password))

/* phone normalize (if starts with 7 -> +967...) */
function prefill05(e){ if(!phoneDisplay.value){ phoneDisplay.value='7'; try{ e?.target?.setSelectionRange?.(1,1)}catch{} } }
function force05Format(){
  let digits = (phoneDisplay.value||'').replace(/\D+/g,'')
  if (digits.startsWith('00967')) digits = digits.slice(2)
  if (digits.startsWith('967')) digits = digits.slice(3)
  digits = digits.replace(/^0+/, '')
  if (digits && !digits.startsWith('7')) digits = `7${digits}`
  phoneDisplay.value = digits.slice(0,9)
}
function phoneE164(){
  const v = (phoneDisplay.value||'').replace(/\s+/g,'')
  if (/^7\d{8}$/.test(v)) return `+967${v}`
  return v || ''
}

/* ---------- Helpers ---------- */
function toList(v){
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x,i)=> ({ _key:String(i), ...x }))
  return Object.keys(v).map(k => ({ _key:k, ...v[k] }))
}
function dt(ts){ return ts ? new Date(ts).toLocaleString('ar') : '—' }

/* username mapping helpers */
async function claimUserName(uid, lower){
  if (!lower) return
  const ref = rtdbRef(db, `usernames/${lower}`)
  const tx = await runTransaction(ref, cur => (cur==null ? uid : cur))
  if (tx.snapshot.val() !== uid) throw new Error('اسم المستخدم مستخدم بالفعل.')
}
async function releaseUserName(uid, lower){
  if (!lower) return
  const ref = rtdbRef(db, `usernames/${lower}`)
  await runTransaction(ref, cur => (cur===uid ? null : cur))
}

/* find user by email (case-insensitive) in /users */
async function findUserByEmail(targetEmail){
  const snap = await get(rtdbRef(db, 'users'))
  const obj = snap.val() || {}
  const low = String(targetEmail||'').toLowerCase()
  const list = Array.isArray(obj)
    ? obj.filter(Boolean).map((x,i)=>({_key:String(i), uid:String(i), ...x}))
    : Object.keys(obj).map(k=>({_key:k, uid:k, ...obj[k]}))
  return list.find(u => String(u.email||'').toLowerCase()===low)
}

/* upsert helpers that key by uid for /hospitals */
async function upsertHospitalByUid(uid, payload){
  // Remove any old array-shaped entry with same userUid
  const snap = await get(rtdbRef(db, 'hospitals'))
  const list = toList(snap.val())
  const olds = list.filter(x => String(x.userUid||'')===String(uid))
  for (const r of olds){ if (r._key) await remove(rtdbRef(db, `hospitals/${r._key}`)).catch(()=>{}) }
  await set(rtdbRef(db, `hospitals/${uid}`), payload)
}
async function removeHospitalByUid(uid){
  const snap = await get(rtdbRef(db, 'hospitals'))
  const list = toList(snap.val())
  const targets = list.filter(x => String(x.userUid||'')===String(uid))
  for (const r of targets){
    if (r._key) await remove(rtdbRef(db, `hospitals/${r._key}`)).catch(()=>{})
    await remove(rtdbRef(db, `hospitals/${uid}`)).catch(()=>{})
  }
}

/* ---------- Load & denormalize ---------- */
async function reload(){
  loading.value = true
  try{
    const [uSnap, hSnap, rSnap, dSnap] = await Promise.all([
      get(rtdbRef(db, 'users')),
      get(rtdbRef(db, 'hospitals')),
      get(rtdbRef(db, 'bloodRequests')),
      get(rtdbRef(db, 'donations'))
    ])

    const usersObj = uSnap.val() || {}
    const usersList = Array.isArray(usersObj)
      ? usersObj.filter(Boolean).map((x,i)=>({_key:String(i), uid:String(i), ...x}))
      : Object.keys(usersObj).map(k=>({_key:k, uid:k, ...usersObj[k]}))

    const userByUid = {}
    usersList.forEach(u => userByUid[String(u.uid)] = u)

    const hospitalsList = toList(hSnap.val())
    const reqList = toList(rSnap.val())
    const donList = toList(dSnap.val())

    // Count requests & donations by hospitalId (legacy requests store hospitalId as hospital "key")
    const reqByHospKey = {}
    const activeByHospKey = {}
    reqList.forEach(r => {
      const hid = String(r.hospitalId||'')
      if (!hid) return
      reqByHospKey[hid] = (reqByHospKey[hid] || 0) + 1
      if ((r.status||'').toLowerCase().includes('active') || (r.status||'').toLowerCase().includes('open')){
        activeByHospKey[hid] = (activeByHospKey[hid] || 0) + 1
      }
    })

    const donByHospKey = {}
    donList.forEach(d => {
      const req = reqList.find(r => String(r._key||r.key)===String(d.requestId))
      const hid = req?.hospitalId ? String(req.hospitalId) : ''
      if (!hid) return
      donByHospKey[hid] = (donByHospKey[hid] || 0) + 1
    })

    hospitals.value = hospitalsList.map(h => {
      const id   = String(h._key || h.key || h.userUid || '')
      const uid  = String(h.userUid || '')
      const user = userByUid[uid] || null
      const phone = h.phone || user?.phone || ''
      const hospKey = String(h.key || h._key || '') // for legacy-linked requests
      const totalReq   = reqByHospKey[hospKey] || 0
      const activeReq  = activeByHospKey[hospKey] || 0
      const donations  = donByHospKey[hospKey] || 0
      return {
        id, uid,
        hospitalName: h.hospitalName || user?.userName || '—',
        address: h.address || '',
        phone,
        user,
        requests: { total: totalReq, active: activeReq },
        donations
      }
    }).sort((a,b)=> (a.hospitalName||'').localeCompare(b.hospitalName||''))
  }catch(e){
    console.error(e)
    toast.error('تعذر تحميل المستشفيات.')
  }finally{
    loading.value = false
  }
}

/* ---------- Filters / sorting / paging ---------- */
const filtered = computed(() => {
  const q = (search.value||'').toLowerCase().trim()
  const arr = hospitals.value.filter(h=>{
    if (filterActivity.value==='active' && h.requests.active===0) return false
    if (filterActivity.value==='none'   && h.requests.total>0)   return false
    if (!q) return true
    const name = String(h.hospitalName||'').toLowerCase()
    const email = String(h.user?.email||'').toLowerCase()
    return name.includes(q) || email.includes(q)
  })

  if (sortKey.value==='created'){
    return [...arr].sort((a,b)=>(b.user?.createdAt||0)-(a.user?.createdAt||0))
  }
  if (sortKey.value==='requests'){
    return [...arr].sort((a,b)=> (b.requests.total||0)-(a.requests.total||0))
  }
  // name
  return [...arr].sort((a,b)=>(a.hospitalName||'').localeCompare(b.hospitalName||''))
})

const pages = computed(()=> Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const paged = computed(()=>{
  if (page.value>pages.value) page.value=pages.value
  const start=(page.value-1)*pageSize
  return filtered.value.slice(start, start+pageSize)
})

/* ---------- Modal actions ---------- */
function resetForm(){
  form.id=''; form.uid=''; form.hospitalName=''; form.address=''; form.email=''; form.userName=''; form.password=''; form.confirm=''
  phoneDisplay.value=''
  showPw.value=false; showPw2.value=false
  touched.hospitalName=false; touched.address=false; touched.email=false; touched.userName=false; touched.password=false
}
function openAdd(){ editing.value=false; resetForm(); showModal.value=true }
function openEdit(h){
  editing.value=true; resetForm()
  form.id = h.id; form.uid = h.uid
  form.hospitalName = h.hospitalName || ''
  form.address = h.address || ''
  form.email = h.user?.email || ''
  form.userName = h.user?.userName || ''
  phoneDisplay.value = (h.phone?.startsWith('+967') ? h.phone.slice(4) : (h.phone||''))
  showModal.value=true
}
function closeModal(){ if(!saving.value) showModal.value=false }

/* ---------- Save ---------- */
const canSave = computed(()=>{
  const basics = !!form.hospitalName && !!form.address && isEmailValid.value && isUserNameValid.value
  if (editing.value) return basics
  return basics && isPasswordValid.value && !confirmInvalid.value
})

async function save(){
  touched.hospitalName=true; touched.address=true; touched.email=true; touched.userName=true; touched.password=true
  if (!canSave.value){ toast.error('يرجى تصحيح الحقول المحددة.'); return }

  saving.value = true
  try{
    const normalizedPhone = phoneE164()
    let uid = form.uid

    // Create or fetch user by email
    let user = await findUserByEmail(form.email)
    if (!user && !editing.value && functions){
      // create via CF
      try{
        const upsert = httpsCallable(functions, 'adminUpsertUser')
        const res = await upsert({
          email: form.email,
          password: form.password,
          displayName: form.userName || form.hospitalName,
          role: 'HOSPITAL',
          phone: normalizedPhone
        })
        uid = String(res.data?.uid || '')
        user = { uid, email: form.email, userName: form.userName || form.hospitalName, role:'HOSPITAL', phone: normalizedPhone, createdAt: Date.now() }
      }catch{
        // fallback RTDB-only
        uid = uid || `rt_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
        user = { uid, email: form.email, userName: form.userName || form.hospitalName, role:'HOSPITAL', phone: normalizedPhone, createdAt: Date.now() }
      }
    }else if(!user && editing.value){
      // should not happen in edit
      throw new Error('المستخدم المرتبط غير موجود.')
    }else if(user){
      uid = user.uid
    }

    // claim username if provided
    const lower = (form.userName||'').trim().toLowerCase()
    if (lower){
      const currentLower = (user?.userNameLower || (user?.userName||'').toLowerCase())
      if (lower !== currentLower){
        await claimUserName(uid, lower)
        if (currentLower) await releaseUserName(uid, currentLower)
      }
    }

    // Upsert user record (ensure role HOSPITAL + phone)
    await update(rtdbRef(db, `users/${uid}`), {
      email: form.email,
      userName: form.userName || form.hospitalName,
      userNameLower: lower || undefined,
      role: 'HOSPITAL',
      phone: normalizedPhone,
      updatedAt: Date.now(),
      createdAt: editing.value ? undefined : (user?.createdAt || Date.now())
    })

    // Upsert hospital record keyed by uid
    await upsertHospitalByUid(uid, {
      userUid: uid,
      hospitalName: form.hospitalName,
      address: form.address,
      phone: normalizedPhone
    })

    toast.success(editing.value ? 'تم تحديث المستشفى.' : 'تم إنشاء المستشفى.')
    showModal.value=false
    await reload()
  }catch(e){
    console.error(e); toast.error(e?.message || 'تعذر حفظ المستشفى.')
  }finally{
    saving.value=false
  }
}

/* Toggle disabled on linked user */
async function toggleDisabled(h){
  if (!h.uid){ toast.error('لا يوجد مستخدم مرتبط.'); return }
  try{
    const newVal = !h.user?.disabled
    await update(rtdbRef(db, `users/${h.uid}`), { disabled:newVal, updatedAt: Date.now() })
    if (functions){
      try{
        const setDis = httpsCallable(functions, 'adminSetDisabled')
        await setDis({ uid: h.uid, disabled:newVal })
      }catch{/* optional */}
    }
    toast.success(newVal ? 'تم تعطيل المستشفى.' : 'تم تفعيل المستشفى.')
    await reload()
  }catch{ toast.error('تعذر تغيير الحالة.') }
}

/* Delete hospital profile (keeps user) */
function openDelete(h){ toDelete.value=h; showDelete.value=true }
async function doDelete(){
  if (!toDelete.value) return
  deleting.value=true
  try{
    await removeHospitalByUid(toDelete.value.uid)
    toast.success('تم حذف المستشفى.')
    showDelete.value=false
    await reload()
  }catch(e){
    console.error(e); toast.error('تعذر حذف المستشفى.')
  }finally{ deleting.value=false }
}

onMounted(reload)
</script>

<style scoped>
/* -------- Brand scope -------- */
.brand-scope {
  --ld-brand: #ffa4c0;  /* primary brand pink */
  --ld-deep:  #a10d00;  /* deep brand red */
  --ld-shadow-1: 0 1rem 2rem rgba(161, 13, 0, 0.28);
  --ld-shadow-2: 0 0.25rem 0.75rem rgba(161, 13, 0, 0.35);
  --ld-shadow-sm-1: 0 .5rem 1rem rgba(161,13,0,.16);
  --ld-shadow-sm-2: 0 .125rem .375rem rgba(161,13,0,.18);
}

/* Fonts */
.hospitals-scope, .hospitals-table, .table-modern, .table-head-primary th { font-family: 'inter', sans-serif!important; }

/* Toolbar widths */
.toolbar { --ctl-w: 170px; }
.toolbar .ctl { width: var(--ctl-w); }
@media (max-width: 576px){
  .toolbar { --ctl-w: 100%; }
  .toolbar .ctl { width: 100%; }
}

/* Cards / elevation */
.card.elevated{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 14px;
  box-shadow: var(--ld-shadow-sm-1), var(--ld-shadow-sm-2);
}
.card .card-header{
  border-bottom: 1px solid rgba(0,0,0,.06);
}

/* Brand accents */
.btn-brand { background: var(--ld-brand); border-color: var(--ld-brand); color: #651f2a; font-weight: 600; }
.btn-brand:hover { filter: brightness(0.96); color: #651f2a; }
.text-brand { color: var(--ld-deep); }

/* Badges (limited palette) */
.badge-soft-brand     { background: rgba(255,164,192,.18); color: var(--ld-deep); }
.badge-soft-success   { background: rgba(25,135,84,.14); color: #198754; }
.badge-soft-muted     { background: rgba(0,0,0,.06);   color: rgba(0,0,0,.55); }

/* Table */
.table-modern{
  --row-pad-y:.8rem; --row-pad-x:1rem;
  border-collapse: separate; border-spacing: 0;
}
.table-modern thead th{
  position: sticky; top: 0;
  padding: var(--row-pad-y) var(--row-pad-x);
  font-weight: 600; color: #0d0d0d;
  border-bottom: 1px solid rgba(0,0,0,.06) !important;
}
.table-head-primary th{
  background: rgba(255,164,192,.22);
  color: var(--ld-deep);
}
.table-modern tbody td{
  padding: var(--row-pad-y) var(--row-pad-x);
  vertical-align: middle;
  border-top: 1px solid rgba(0,0,0,.04);
}
.table-modern tbody tr:hover{ background: rgba(255,164,192,.12); }

/* Cards hover */
.hospital-card:hover{ transform: translateY(-2px); transition: transform .15s ease; }

/* ------- Modal base ------- */
.modal-mask{
  position:fixed; inset:0; background:rgba(0,0,0,.25);
  display:flex; align-items:center; justify-content:center; z-index:2001;
  padding: 1rem;
}
.modal-wrapper{ width:100%; max-width:960px; }
.modal-card{
  background:#fff; border-radius:14px; overflow:hidden;
  box-shadow: var(--ld-shadow-sm-1), var(--ld-shadow-sm-2);
  display:flex; flex-direction:column; max-height:90vh;
}
.modal-card-lg{ max-width:960px; margin:0 auto; }
.modal-header, .modal-footer{
  padding:.75rem 1rem; background:#fafafa; border-bottom:1px solid rgba(0,0,0,.06);
}
.modal-footer{ border-top:1px solid rgba(0,0,0,.06); border-bottom:0; display:flex; gap:.5rem; justify-content:flex-end; }
.modal-body{ padding:1rem; }
.sticky-top{ position: sticky; top:0; z-index:1; }
.sticky-bottom{ position: sticky; bottom:0; z-index:1; }
.scroll-area{ overflow:auto; max-height:min(70vh, 680px); }

/* Inputs – refined like Register */
.form-control, .form-select{
  border:1px solid #ced4da; border-radius:10px;
}
.form-control:focus, .form-select:focus{
  border-color: var(--ld-brand);
  box-shadow: 0 0 0 .25rem rgba(255, 164, 192, .25);
}
.form-control.is-invalid{
  background-image:none !important; padding-right:.75rem;
}

/* Password wrapper */
.pwd-wrapper { position: relative; background:#fff; border: 1px solid #ced4da; border-radius: 10px; }
.pwd-wrapper.invalid { border-color: #dc3545; }
.pwd-input { border: none; box-shadow:none; width: 100%; padding: .5rem 2.5rem .5rem .75rem; border-radius: 10px; background: transparent; }
.pwd-input:focus { outline: none; }
.pwd-icon { position: absolute; top: 50%; inset-inline-end: .75rem; inset-inline-start: auto; transform: translateY(-50%); font-size:1rem; color: var(--ld-deep); }
</style>
