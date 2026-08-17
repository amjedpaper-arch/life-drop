<template>
  <div class="container-fluid py-4 brand-scope">
    <div class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom">
      <div>
        <h1 class="hero-title mb-1 text-dark">المتبرعون</h1>
        <div class="small text-primary">
          تصفح المتبرعين القريبين والمتوافقين، واعرض التفاصيل، وأرسل دعوات مخصصة.
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <select v-model="filters.range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>

        <select v-model="filters.blood" class="form-select form-select-sm w-auto" aria-label="فصيلة الدم">
          <option value="">كل الفصائل</option>
          <option v-for="b in BLOODS" :key="b" :value="b">{{ b }}</option>
        </select>

        <select v-model="filters.sort" class="form-select form-select-sm w-auto" aria-label="ترتيب">
          <option value="distance">ترتيب: المسافة</option>
          <option value="name">ترتيب: الاسم</option>
          <option value="lastSeen">ترتيب: آخر ظهور</option>
          <option value="eligibility">ترتيب: الأهلية</option>
        </select>

        <div class="input-group input-group-sm w-auto">
          <span class="input-group-text"><i class="fas fa-vial"></i></span>
          <select v-model="filters.requestId" class="form-select" aria-label="متوافق مع الطلب">
            <option value="">أي طلب</option>
            <option v-for="r in activeRequests" :key="r._key" :value="r._key">
              {{ r.bloodType }} — {{ r.quantity }} {{ pluralizeBags(r.quantity) }} · {{ urgencyLabel(r.urgency) }}
            </option>
          </select>
        </div>

        <div class="input-group input-group-sm w-auto" v-if="filters.requestId">
          <span class="input-group-text"><i class="fas fa-ruler"></i></span>
          <input v-model.number="filters.radiusKm" type="number" min="1" max="500" class="form-control" style="width:90px" />
          <span class="input-group-text">كم</span>
        </div>

        <div class="input-group input-group-sm w-auto">
          <span class="input-group-text"><i class="fas fa-search"></i></span>
          <input v-model.trim="filters.q" type="search" class="form-control" placeholder="ابحث بالاسم / البريد / الهاتف" />
        </div>

        <button class="btn btn-primary btn-sm" :disabled="loading" @click="reloadAll" title="تحديث البيانات">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i>
        </button>

        <button class="btn btn-primary btn-sm" :disabled="!selectedIds.size" @click="openInviteSelected">
          <i class="fas fa-paper-plane me-1"></i> دعوة المحددين ({{ selectedIds.size }})
        </button>

        <button class="btn btn-outline-secondary btn-sm" :disabled="!filteredDonors.length" @click="exportCsv">
          <i class="fas fa-file-download me-1"></i> تصدير CSV
        </button>
      </div>
    </div>

    <div class="card elevated brand-shadow mb-3">
      <div class="card-body py-2 d-flex flex-wrap gap-3 align-items-center small">
        <div><strong>{{ filteredDonors.length }}</strong> متبرع معروض</div>
        <div v-if="filters.requestId">
          <i class="fas fa-filter text-primary me-1"></i>
          تمت التصفية للمتبرعين المتوافقين مع الطلب <code class="text-muted">{{ filters.requestId }}</code>
          ضمن <strong>{{ filters.radiusKm }} كم</strong>.
        </div>
        <div class="ms-auto d-flex align-items-center gap-2">
          <div class="form-check form-check-sm">
            <input id="selectAll" class="form-check-input" type="checkbox" :checked="allVisibleSelected" @change="toggleSelectAll($event)" />
            <label for="selectAll" class="form-check-label">تحديد كل الظاهر في الصفحة</label>
          </div>
        </div>
      </div>
    </div>

    <div class="card elevated brand-shadow">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">دليل المتبرعين</h6>
        <small class="text-primary">المستشفى: {{ myHospital?.hospitalName || '—' }}</small>
      </div>

      <div class="card-body p-0">
        <div v-if="!filteredDonors.length" class="p-3 text-muted small">لا يوجد متبرعون حسب عوامل التصفية المحددة.</div>

        <div v-else class="table-responsive">
          <table class="table table-modern mb-0 align-middle">
            <thead>
              <tr>
                <th style="width:42px"></th>
                <th>المتبرع</th>
                <th>الدم</th>
                <th>المسافة</th>
                <th>الأهلية</th>
                <th>الصحة</th>
                <th>آخر ظهور</th>
                <th>الإحصاءات</th>
                <th class="text-end">الإجراءات</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="d in filteredDonors" :key="d.uid">
                <td>
                  <input class="form-check-input" type="checkbox" :checked="selectedIds.has(d.uid)" @change="toggleSelect(d.uid, $event)" />
                </td>

                <td class="text-truncate" style="max-width:320px">
                  <div class="fw-semibold">{{ d.name || 'متبرع' }}</div>
                  <div class="small text-muted">
                    <span v-if="d.email"><i class="far fa-envelope me-1"></i>{{ d.email }}</span>
                    <span v-if="d.phone" class="ms-2"><i class="fas fa-phone me-1"></i>{{ d.phone }}</span>
                  </div>
                </td>

                <td><span class="badge badge-soft-brand">{{ d.bloodType || '—' }}</span></td>

                <td>
                  <span v-if="d.distanceKm != null">{{ d.distanceKm.toFixed(1) }} كم</span>
                  <span v-else class="text-muted">غير متاح</span>
                  <a v-if="d.loc" class="small ms-2" :href="gmapsHref(d.loc)" target="_blank" rel="noopener">خريطة</a>
                </td>

                <td>
                  <span class="badge" :class="d.eligBadgeClass">{{ d.eligLabel }}</span>
                  <div v-if="d.eligHint" class="small text-muted mt-1">{{ d.eligHint }}</div>
                </td>

                <td class="small text-muted">
                  <div>الوزن: <strong>{{ fmtNum(d.weightKg, 1) }}</strong><span v-if="d.weightKg != null"> كجم</span></div>
                  <div>الهيموغلوبين: <strong>{{ fmtNum(d.hemoglobin, 1) }}</strong></div>
                  <div>مرض مزمن: <strong>{{ d.hasChronicDisease == null ? '—' : (d.hasChronicDisease ? 'نعم' : 'لا') }}</strong></div>
                </td>

                <td><small class="text-muted">{{ d.lastSeen ? new Date(d.lastSeen).toLocaleString('ar') : '—' }}</small></td>

                <td class="small text-muted">
                  <div>مكتملة: <strong>{{ d.completedCount }}</strong></div>
                  <div v-if="d.lastCompletedAt">آخر تبرع: {{ new Date(d.lastCompletedAt).toLocaleDateString('ar') }}</div>
                </td>

                <td class="text-end">
                  <div class="btn-group btn-group-sm" role="group">
                    <button class="btn btn-outline-primary" @click="openDonor(d)"><i class="fas fa-id-card"></i></button>
                    <button class="btn btn-outline-success" @click="inviteOne(d)"><i class="fas fa-paper-plane"></i></button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="filteredDonors.length" class="p-2 border-top small text-muted">
          تعتمد المسافة على الموقع المحفوظ للمستشفى. <span v-if="!myHospital?.location">لم تحدد موقعًا بعد.</span>
        </div>
      </div>
    </div>

    <InviteSelectedModal
      v-model:show="modals.invite.show"
      :donors="modals.invite.donors"
      :hospital="myHospital"
      :users="raw.users"
      :requests="activeRequests"
      :default-radius-km="myHospital?.settings?.notifyRadiusKm || 50"
      :my-uid="myUid"
      @done="onInviteDone"
    />

    <DonorDetailsModal
      v-model:show="modals.details.show"
      :donor="modals.details.donor"
      :hospital="myHospital"
      :donations="raw.donations"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'
import { canDonate, distanceKm } from '@/services/matchingService'
import InviteSelectedModal from '@/components/InviteSelectedModal.vue'
import DonorDetailsModal from '@/components/DonorDetailsModal.vue'

const toast = useToast()
const BLOODS = ['O+','O-','A+','A-','B+','B-','AB+','AB-']

const loading = ref(false)
const myUid = ref('')

const filters = reactive({
  range: '30',
  blood: '',
  q: '',
  requestId: '',
  radiusKm: 50,
  sort: 'distance'
})

const selectedIds = reactive(new Set())
const modals = reactive({
  invite:  { show: false, donors: [] },
  details: { show: false, donor: null }
})

const raw = reactive({
  users: [], donors: [], hospitals: [], requests: [], donations: []
})

const asStr = (v) => String(v ?? '')
const normKey = (obj, fallback='') => asStr(obj?._key || obj?.key || fallback)
const pickUid = (obj) => asStr(obj?.uid ?? obj?.userUid ?? obj?.donorUid ?? obj?.donorId ?? obj?.donor_id ?? obj?._key ?? obj?.key ?? '')
const toNum = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const toBool = (v) => {
  if (v === true || v === false) return v
  const s = asStr(v).trim().toLowerCase()
  if (s === 'true' || s === '1' || s === 'yes' || s === 'y') return true
  if (s === 'false' || s === '0' || s === 'no' || s === 'n') return false
  return null
}

const toList = (v) => {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x,i)=>({_key:normKey(x, String(i)), ...x}))
  return Object.keys(v).map(k=>({_key:k, ...v[k]}))
}

const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')
const urgencyLabel = (u = '') => {
  const s = String(u || '').toLowerCase()
  if (s.includes('high')) return 'عالية'
  if (s.includes('medium')) return 'متوسطة'
  if (s.includes('low')) return 'منخفضة'
  return '—'
}
const startMs = computed(() => {
  if (filters.range === 'all') return 0
  const d = new Date()
  d.setDate(d.getDate() - parseInt(filters.range, 10))
  return +d
})
const inWindow = (ts) => (!startMs.value || !ts) ? true : Number(ts) >= startMs.value
const gmapsHref = (loc)=> `https://maps.google.com/?q=${loc.lat},${loc.lng}`

function fmtNum(v, digits=1) {
  if (v == null) return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(digits)
}

const myHospital = computed(() => {
  const uid = asStr(myUid.value)
  if (!uid) return null
  return raw.hospitals.find(h =>
    asStr(h.userUid) === uid ||
    asStr(h._key) === uid ||
    asStr(h.key) === uid
  ) || null
})
const myHospitalId = computed(() => myHospital.value?._key || myHospital.value?.key || null)

const activeRequests = computed(() =>
  raw.requests
    .map(r => ({ ...r, _key: normKey(r) }))
    .filter(r => asStr(r.hospitalId) === asStr(myHospitalId.value))
    .filter(r => /ACTIVE|PARTIAL|OPEN/i.test(asStr(r.status)))
    .sort((a,b)=>(Number(b.createdAt||0) - Number(a.createdAt||0)))
)

const userMap = computed(() => {
  const m = new Map()
  for (const u of raw.users) {
    const uid = pickUid(u)
    if (uid) m.set(uid, u)
  }
  return m
})

function daysSince(ms) {
  if (!ms) return null
  const d = Math.floor((Date.now() - Number(ms)) / (24*60*60*1000))
  return Number.isFinite(d) ? d : null
}

function eligibilityFromDonor(donor, lastCompletedAt) {
  const weightKg = toNum(donor?.weightKg ?? donor?.weight ?? donor?.weight_kg)
  const hemoglobin = toNum(donor?.hemoglobin ?? donor?.hb ?? donor?.hbValue)
  const hasChronicDisease =
    donor?.hasChronicDisease === true ? true :
    donor?.hasChronicDisease === false ? false :
    (asStr(donor?.chronicDiseases).toLowerCase() === 'yes' ? true :
      asStr(donor?.chronicDiseases).toLowerCase() === 'no' ? false : toBool(donor?.chronicDisease))

  const hbOk = hemoglobin == null ? null : (hemoglobin >= 12 && hemoglobin <= 15)
  const wOk  = weightKg == null ? null : (weightKg >= 50 && weightKg <= 150)
  const chronicOk = hasChronicDisease == null ? null : !hasChronicDisease

  if (hasChronicDisease === true) return { label: 'غير مؤهل', hint: 'مرض مزمن', badge: 'badge-soft-warning' }
  if (hbOk === false) return { label: 'غير مؤهل', hint: 'الهيموغلوبين خارج النطاق (12-15)', badge: 'badge-soft-warning' }
  if (wOk === false) return { label: 'غير مؤهل', hint: 'الوزن خارج النطاق (50-150)', badge: 'badge-soft-warning' }

  const ds = daysSince(lastCompletedAt)
  if (ds == null) return { label: 'مؤهل', hint: '', badge: 'badge-soft-success' }
  if (ds >= 56) return { label: 'مؤهل', hint: '', badge: 'badge-soft-success' }

  return { label: 'غير مؤهل', hint: `انتظر ${56 - ds} يوم`, badge: 'badge-soft-warning' }
}

const donorVMs = computed(() => {
  const hospLoc = myHospital.value?.location || null

  const mapDonations = new Map()
  for (const d of raw.donations) {
    const key = pickUid(d)
    if (!key) continue
    if (!mapDonations.has(key)) mapDonations.set(key, [])
    mapDonations.get(key).push(d)
  }

  return raw.donors.map(d => {
    const donorUid = pickUid(d)
    const u = userMap.value.get(donorUid) || {}

    const loc = d.location || null
    const distance = (hospLoc && loc) ? distanceKm(hospLoc, loc) : null

    const ds = mapDonations.get(donorUid) || []
    const completed = ds.filter(x => /COMPLETED|FULFILLED/i.test(asStr(x.status)))
    const lastCompletedAt = completed.length
      ? Math.max(...completed.map(x => Number(x.scheduledTime || x.completedAt || x.createdAt || 0)))
      : null

    const elig = eligibilityFromDonor(d, lastCompletedAt)

    const lastSeen = Number(
      loc?.updatedAt ||
      d.updatedAt ||
      u.updatedAt ||
      u.lastSeen ||
      0
    ) || null

    const weightKg = toNum(d?.weightKg ?? d?.weight ?? d?.weight_kg)
    const hemoglobin = toNum(d?.hemoglobin ?? d?.hb ?? d?.hbValue)
    const hasChronicDisease =
      d?.hasChronicDisease === true ? true :
      d?.hasChronicDisease === false ? false :
      (asStr(d?.chronicDiseases).toLowerCase() === 'yes' ? true :
        asStr(d?.chronicDiseases).toLowerCase() === 'no' ? false : toBool(d?.chronicDisease))

    return {
      uid: donorUid,
      donorId: normKey(d),
      name: u.userName || u.name || d.name || 'متبرع',
      email: u.email || u.userEmail || '',
      phone: d.phone || u.phone || '',
      bloodType: (d.bloodType || u.bloodType || '').toUpperCase(),
      address: d.address || u.address || '',
      dateOfBirth: d.dateOfBirth || d.dob || u.dateOfBirth || '',
      weightKg,
      hemoglobin,
      hasChronicDisease,
      loc,
      distanceKm: distance == null ? null : Math.round(distance*10)/10,
      lastSeen,
      completedCount: completed.length,
      lastCompletedAt,
      eligLabel: elig.label,
      eligHint: elig.hint,
      eligBadgeClass: elig.badge
    }
  })
})

const requestFilter = computed(() => activeRequests.value.find(r => asStr(r._key) === asStr(filters.requestId)) || null)

const filteredDonors = computed(() => {
  const q = (filters.q || '').toLowerCase()
  const hospLoc = myHospital.value?.location || null
  const radius = Number(filters.radiusKm) || 50
  const req = requestFilter.value

  let list = donorVMs.value.filter(d => inWindow(d.lastSeen || 0))

  if (filters.blood) list = list.filter(d => asStr(d.bloodType) === asStr(filters.blood))

  if (q) {
    list = list.filter(d =>
      asStr(d.name).toLowerCase().includes(q) ||
      asStr(d.email).toLowerCase().includes(q) ||
      asStr(d.phone).toLowerCase().includes(q)
    )
  }

  if (req) {
    list = list.filter(d => canDonate(d.bloodType, (req.bloodType || '').toUpperCase()))
    if (hospLoc) list = list.filter(d => d.distanceKm == null ? false : d.distanceKm <= radius)
  }

  if (filters.sort === 'name') list.sort((a,b)=> asStr(a.name).localeCompare(asStr(b.name)))
  else if (filters.sort === 'lastSeen') list.sort((a,b)=> (Number(b.lastSeen||0)) - (Number(a.lastSeen||0)))
  else if (filters.sort === 'eligibility') list.sort((a,b)=> (a.eligLabel === 'مؤهل' ? 0 : 1) - (b.eligLabel === 'مؤهل' ? 0 : 1))
  else list.sort((a,b)=> (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))

  return list
})

const allVisibleSelected = computed(() =>
  filteredDonors.value.length > 0 && filteredDonors.value.every(d => selectedIds.has(d.uid))
)

function toggleSelect(uid, ev){
  if (!uid) return
  ev.target.checked ? selectedIds.add(uid) : selectedIds.delete(uid)
}
function toggleSelectAll(ev){
  if (ev.target.checked) filteredDonors.value.forEach(d => d.uid && selectedIds.add(d.uid))
  else filteredDonors.value.forEach(d => d.uid && selectedIds.delete(d.uid))
}

function openInviteSelected(){
  const list = filteredDonors.value.filter(d => selectedIds.has(d.uid))
  if (!list.length) return
  modals.invite.donors = list
  modals.invite.show = true
}
function inviteOne(d){
  if (!d?.uid) return
  modals.invite.donors = [d]
  modals.invite.show = true
}
function onInviteDone({ matches, emailed }){
  toast.success(`تم إرسال الدعوات. المطابقون: ${matches}، رسائل البريد: ${emailed}.`)
  selectedIds.clear()
}
function openDonor(d){
  modals.details.donor = d
  modals.details.show = true
}

function exportCsv(){
  const header = [
    'uid','name','email','phone','bloodType','distanceKm','eligibility','eligibilityHint',
    'weightKg','hemoglobin','hasChronicDisease','dateOfBirth','address',
    'lastSeen','completedCount','lastCompletedAt'
  ]
  const rows = filteredDonors.value.map(d => [
    d.uid, d.name, d.email, d.phone, d.bloodType,
    d.distanceKm ?? '',
    d.eligLabel,
    d.eligHint || '',
    d.weightKg ?? '',
    d.hemoglobin ?? '',
    d.hasChronicDisease == null ? '' : (d.hasChronicDisease ? 'true' : 'false'),
    d.dateOfBirth || '',
    d.address || '',
    d.lastSeen ? new Date(d.lastSeen).toISOString() : '',
    d.completedCount,
    d.lastCompletedAt ? new Date(d.lastCompletedAt).toISOString() : ''
  ])
  const csv = [header.join(','), ...rows.map(r => r.map(x => `"${String(x).replaceAll('"','""')}"`).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'donors.csv'
  a.click()
  URL.revokeObjectURL(url)
}

async function reloadAll(){
  if (!myUid.value) return
  loading.value = true
  await withSpinner(async () => {
    const [u, dnr, hosp, req, don] = await Promise.all([
      get(rtdbRef(db, 'users')),
      get(rtdbRef(db, 'donors')),
      get(rtdbRef(db, 'hospitals')),
      get(rtdbRef(db, 'bloodRequests')),
      get(rtdbRef(db, 'donations'))
    ])
    raw.users     = toList(u.val())
    raw.donors    = toList(dnr.val())
    raw.hospitals = toList(hosp.val())
    raw.requests  = toList(req.val())
    raw.donations = toList(don.val())
  })

  const r = Number(myHospital.value?.settings?.notifyRadiusKm || 0)
  if (r > 0) filters.radiusKm = r

  loading.value = false
}

onMounted(async () => {
  onAuthStateChanged(auth, async (u) => {
    myUid.value = u?.uid || ''
    await reloadAll()
  })
  if (auth.currentUser?.uid){
    myUid.value = auth.currentUser.uid
    await reloadAll()
  }
})
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px  rgba(220,53,69,.25);
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}
.hero-admin{ border:none; box-shadow:none; }
.hero-title{ font-family:'Fredoka',system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial; font-weight:700; }
.brand-shadow{ box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; transition:box-shadow .2s ease, transform .2s ease; }
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{ border-bottom:1px solid rgba(0,0,0,.05); padding:.875rem 1.1rem .25rem 1.1rem; }
.card.elevated .card-body{ padding:1rem 1.1rem 1.1rem; }
.table-modern{ --row-pad-y:.85rem; --row-pad-x:.95rem; border-collapse:separate; border-spacing:0; font-family:'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important; }
.table-modern thead th{ position:sticky; top:0; background:#fff; color:var(--ld-brand); border-bottom:1px solid rgba(0,0,0,.06)!important; padding:var(--row-pad-y) var(--row-pad-x); font-weight:700; }
.table-modern tbody td{ color:#212529; padding:var(--row-pad-y) var(--row-pad-x); vertical-align:middle; border-top:1px solid rgba(0,0,0,.04); }
.table-modern tbody tr:hover{ background: rgba(var(--ld-brand-rgb), .08); }
.badge-soft-brand{ background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success{ background: rgba(25,135,84,.12); color:#198754; }
.badge-soft-warning{ background: rgba(255,193,7,.18); color:#a07900; }
</style>
