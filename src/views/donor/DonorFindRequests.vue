<template>
  <div class="container-fluid py-4 brand-scope">
    <div class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom">
      <div>
        <h1 class="hero-title mb-1 text-dark">البحث عن الطلبات</h1>
        <div class="small text-primary">
          طلبات مطابقة لـ
          <span class="user-name-pill">{{ profile?.userName || myUserRow?.userName || 'متبرع' }}</span>
          <span class="ms-1">({{ myBlood || '—' }})</span>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <select v-model="range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>

        <RouterLink to="/dashboard/donor" class="btn btn-primary btn-sm">
          <i class="fas fa-home me-1"></i> لوحة التحكم
        </RouterLink>
      </div>
    </div>

    <div class="card elevated brand-shadow mb-3">
      <div class="card-body py-3">
        <div class="row g-3 align-items-end">
          <div class="col-12 col-md-3">
            <label class="form-label small text-primary">المستشفى</label>
            <input v-model.trim="q" type="text" class="form-control" placeholder="ابحث باسم المستشفى..." />
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label small text-primary">درجة الاستعجال</label>
            <select v-model="urgency" class="form-select">
              <option value="all">الكل</option>
              <option value="High">عالية</option>
              <option value="Medium">متوسطة</option>
              <option value="Low">منخفضة</option>
            </select>
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label small text-primary">ترتيب حسب</label>
            <select v-model="sortBy" class="form-select">
              <option value="newest">الأحدث</option>
              <option value="urgency">الاستعجال</option>
              <option value="nearest" :disabled="!coordsEnabled">الأقرب</option>
            </select>
          </div>

          <div class="col-12 col-md-3">
            <div class="form-check mb-1">
              <input id="compat" class="form-check-input" type="checkbox" v-model="compatMode" />
              <label class="form-check-label small" for="compat">عرض الفصائل المتوافقة (وليس فقط {{ myBlood || 'فصيلتك' }})</label>
            </div>
            <div class="form-check">
              <input id="hideResp" class="form-check-input" type="checkbox" v-model="hideResponded" />
              <label class="form-check-label small" for="hideResp">إخفاء الطلبات التي رددت عليها سابقًا</label>
            </div>
          </div>

          <div class="col-12 col-md-2">
            <label class="form-label small text-primary">النطاق (كم)</label>
            <div class="input-group">
              <input v-model.number="radiusKm" :disabled="!coordsEnabled" min="5" max="500" type="number" class="form-control" />
              <span class="input-group-text brand-addon">كم</span>
            </div>
            <div v-if="!coordsEnabled" class="form-text small text-muted">فعّل الموقع لاستخدام النطاق.</div>
          </div>

          <div class="col-12 d-flex flex-wrap gap-2">
            <button class="btn btn-primary btn-sm" :disabled="geoBusy" @click="useMyLocation">
              <span v-if="!coords && !geoBusy"><i class="fas fa-location-arrow me-2"></i>استخدام موقعي</span>
              <span v-else-if="geoBusy" class="d-inline-flex align-items-center gap-2">جارٍ تحديد الموقع... <i class="fas fa-spinner fa-spin"></i></span>
              <span v-else><i class="fas fa-check-circle me-2"></i>تم تفعيل الموقع</span>
            </button>

            <div v-if="coordsEnabled" class="small text-muted d-flex align-items-center">
              <i class="fas fa-map-marker-alt me-1 text-primary"></i>
              {{ coordsEnabled.lat }}, {{ coordsEnabled.lng }}
              <span v-if="coordsEnabled.accuracy"> (±{{ coordsEnabled.accuracy }}m)</span>
              <a :href="mapsHref" target="_blank" rel="noopener" class="ms-2">فتح الخريطة</a>
            </div>

            <div v-if="geoError" class="text-danger small ms-2">{{ geoError }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card elevated brand-shadow">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">الطلبات المطابقة</h6>
        <small class="text-primary">{{ filtered.length }} نتيجة</small>
      </div>

      <div class="card-body p-0">
        <div v-if="filtered.length===0" class="p-3 text-muted small">لا توجد طلبات تطابق عوامل التصفية.</div>

        <div v-else class="table-responsive">
          <table class="table table-modern mb-0">
            <thead>
              <tr>
                <th>المستشفى</th>
                <th>الدم</th>
                <th>الوحدات</th>
                <th>الاستعجال</th>
                <th v-if="coordsEnabled">المسافة</th>
                <th class="text-end">تاريخ الإنشاء</th>
                <th class="text-end">الإجراءات</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="r in pageItems" :key="r._key">
                <td class="text-truncate" style="max-width:260px">
                  {{ hospitalName(r.hospitalId || r.hospitalUid) }}
                </td>

                <td><span class="badge badge-soft-brand">{{ r.bloodType || '—' }}</span></td>

                <td>
                  {{ r.quantity ?? 1 }}
                  <small class="text-muted">{{ pluralizeBags(r.quantity) }}</small>
                </td>

                <td>
                  <span class="badge text-primary" :class="urgencyBadgeBg(r.urgency)">{{ urgencyLabel(r.urgency) }}</span>
                </td>

                <td v-if="coordsEnabled">
                  <span v-if="r._dist != null">{{ r._dist }} كم</span>
                  <span v-else>—</span>
                </td>

                <td class="text-end"><small class="text-muted">{{ dt(r.createdAt) }}</small></td>

                <td class="text-end">
                  <div class="btn-group btn-group-sm" role="group">
                    <button class="btn btn-outline-success" @click="openRespond(r,'Accepted')" :disabled="busyRespond===r._key">
                      <i class="fas fa-check me-1"></i> قبول
                    </button>
                    <button class="btn btn-outline-danger" @click="openRespond(r,'Declined')" :disabled="busyRespond===r._key">
                      <i class="fas fa-times me-1"></i> رفض
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="filtered.length>pageSize" class="p-2 border-top d-flex justify-content-between align-items-center">
          <small class="text-muted">عرض {{ (page-1)*pageSize+1 }}–{{ Math.min(page*pageSize, filtered.length) }} من {{ filtered.length }}</small>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-secondary" :disabled="page===1" @click="page--"><i class="fas fa-chevron-left"></i></button>
            <button class="btn btn-outline-secondary" :disabled="page*pageSize>=filtered.length" @click="page++"><i class="fas fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
    </div>

    <ConfirmRespondModal
      v-model:show="modals.respond.show"
      :request="modals.respond.req"
      :decision="modals.respond.decision"
      :hospital-name="hospitalName(modals.respond.req?.hospitalId || modals.respond.req?.hospitalUid)"
      :busy="busyRespond===modals.respond.req?._key"
      @confirm="confirmRespond"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import ConfirmRespondModal from '@/components/ConfirmRespondModal.vue'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, set, child, push, update } from 'firebase/database'
import { sendDonorAcceptedEmail } from '@/services/donoremailService'

const props = defineProps({ profile: { type: Object, default: null } })
const toast = useToast()

/* catch-all error helper */
function reportError (e, ctx, extra = {}) {
  console.error(`[FindRequests] ${ctx}`, { e, ...extra, code: e?.code, message: e?.message })
  try { window.__LD_LAST_ERROR = { ctx, e, extra, at: Date.now() } } catch {}
}

const raw = reactive({
  users: [],
  donors: [],
  hospitals: [],
  requests: [],
  donations: [],
  notifications: [],
  matches: {},
  responsesTree: {}
})

const uidRef = ref(props.profile?.uid || auth.currentUser?.uid || '')
watch(() => props.profile?.uid, (v) => { if (v) uidRef.value = v }, { immediate: true })
onMounted(() => {
  onAuthStateChanged(auth, (u) => {
    if (!uidRef.value) uidRef.value = u?.uid || ''
  })
})

const myUid = computed(() => uidRef.value || '')
const myUserRow = computed(() => raw.users.find(u => String(u._key) === String(myUid.value)) || null)

const myDonorRow = computed(() => {
  const uid = String(myUid.value || '')
  if (!uid) return null
  return raw.donors.find(d =>
    String(d._key) === uid ||
    String(d.key) === uid ||
    String(d.userUid) === uid
  ) || null
})

const myBlood = computed(() => {
  const viaProp = String(props.profile?.bloodType || '').trim()
  if (viaProp) return viaProp.toUpperCase()
  const viaDonor = String(myDonorRow.value?.bloodType || '').trim()
  if (viaDonor) return viaDonor.toUpperCase()
  const viaUser = String(myUserRow.value?.bloodType || '').trim()
  return viaUser ? viaUser.toUpperCase() : ''
})

const range         = ref('30')
const q             = ref('')
const urgency       = ref('all')
const sortBy        = ref('newest')
const compatMode    = ref(false)
const hideResponded = ref(true)
const radiusKm      = ref(100)
const page          = ref(1)
const pageSize      = 20

const toList = (v) => {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x,i)=>({ _key: String(x?._key ?? x?.key ?? i), ...x }))
  return Object.keys(v).map(k=>({ _key:k, ...v[k] }))
}

const toMs = (v) => {
  if (v === null || v === undefined || v === '') return undefined
  if (typeof v === 'number') return v
  const n = Number(v)
  if (Number.isFinite(n)) return n
  const d = new Date(v)
  return isNaN(+d) ? undefined : +d
}
const dt = (ts) => {
  const ms = toMs(ts)
  return ms ? new Date(ms).toLocaleString('ar') : '—'
}
const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')

const startMs = computed(() => {
  if (range.value==='all') return 0
  const d = new Date()
  d.setDate(d.getDate() - parseInt(range.value, 10))
  return +d
})
const inWindow = (ts) => !startMs.value || (toMs(ts) ?? 0) >= startMs.value

const hospitalByAnyId = (hidOrUid) => {
  const s = String(hidOrUid ?? '')
  if (!s) return null
  return raw.hospitals.find(x =>
    String(x._key) === s ||
    String(x.key) === s ||
    String(x.userUid || '') === s
  ) || null
}
const hospitalName = (hidOrUid) =>
  hospitalByAnyId(hidOrUid)?.hospitalName || hospitalByAnyId(hidOrUid)?.name || '—'

function urgencyBadgeBg(u){
  const s = String(u || '').toLowerCase()
  if (s.includes('high')) return 'badge-urgency-high'
  if (s.includes('medium')) return 'badge-urgency-medium'
  if (s.includes('low')) return 'badge-urgency-low'
  return 'badge-soft-muted'
}
function urgencyLabel(u){
  const s = String(u || '').toLowerCase()
  if (s.includes('high')) return 'عالية'
  if (s.includes('medium')) return 'متوسطة'
  if (s.includes('low')) return 'منخفضة'
  return '—'
}

function canDonate(donor, recipient) {
  donor = String(donor || '').toUpperCase()
  recipient = String(recipient || '').toUpperCase()
  const abo = (x)=>x.replace(/[+-]/g,'')
  const rh  = /-$/.test(donor) ? '-' : '+'
  const rrh = /-$/.test(recipient) ? '-' : '+'
  const aboCompat = { O: ['O','A','B','AB'], A: ['A','AB'], B: ['B','AB'], AB: ['AB'] }
  const donorABO = abo(donor)
  const recABO   = abo(recipient)
  const aboOk = (aboCompat[donorABO] || []).includes(recABO)
  const rhOk  = (rh === '-') || (rh === '+' && rrh === '+')
  return aboOk && rhOk
}

function distanceKm(a, b) {
  if (!a || !b || a.lat==null || a.lng==null || b.lat==null || b.lng==null) return null
  const R = 6371
  const toRad = x => x * Math.PI / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const la1 = toRad(a.lat)
  const la2 = toRad(b.lat)
  const h = Math.sin(dLat/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2
  return Math.round(R * 2 * Math.asin(Math.sqrt(h)) * 10) / 10
}

const myLoc = computed(() => {
  const loc = myDonorRow.value?.location || null
  if (!loc || loc.lat == null || loc.lng == null) return null
  return { lat: Number(loc.lat), lng: Number(loc.lng), accuracy: loc.accuracy, updatedAt: loc.updatedAt }
})

const coords   = ref(null)
const geoBusy  = ref(false)
const geoError = ref('')

const coordsEnabled = computed(() => coords.value || myLoc.value || null)
const mapsHref = computed(() => coordsEnabled.value ? `https://maps.google.com/?q=${coordsEnabled.value.lat},${coordsEnabled.value.lng}` : '#')

async function saveDonorLocation(lat, lng, accuracy){
  if (!myUid.value) return
  const donorRow = myDonorRow.value
  const locPath = donorRow?._key ? `donors/${donorRow._key}/location` : `donors/${myUid.value}/location`
  try {
    await set(rtdbRef(db, locPath), { lat, lng, accuracy, updatedAt: Date.now() })
  } catch (e) {
    reportError(e, 'saveDonorLocation', { locPath })
  }
}

function useMyLocation(){
  geoError.value = ''
  geoBusy.value = true
  if (!('geolocation' in navigator)) {
    geoBusy.value = false
    geoError.value = 'تحديد الموقع غير مدعوم على هذا الجهاز.'
    return
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude, accuracy } = pos.coords
      coords.value = { lat:+latitude.toFixed(6), lng:+longitude.toFixed(6), accuracy: Math.round(accuracy||0) }
      geoBusy.value = false
      saveDonorLocation(coords.value.lat, coords.value.lng, coords.value.accuracy)
      if (!radiusKm.value) radiusKm.value = 100
      toast.success('تم التقاط الموقع.')
    },
    err => {
      geoBusy.value = false
      geoError.value =
        err.code===1?'تم رفض الإذن. اسمح بالوصول إلى الموقع من إعدادات المتصفح.':
        err.code===2?'الموقع غير متاح. تحقق من الاتصال أو GPS.':
        'انتهت مهلة محاولة تحديد الموقع.'
    },
    { enableHighAccuracy:true, timeout:10000, maximumAge:30000 }
  )
}

const respondedRequestIds = computed(() => {
  const setIds = new Set()
  const tree = raw.responsesTree || {}
  Object.entries(tree).forEach(([rid, node]) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return
    Object.entries(node).forEach(([uid, val]) => {
      if (String(uid) === String(myUid.value) || String(val?.donorUid||'') === String(myUid.value)) {
        setIds.add(String(rid))
      }
    })
  })
  return setIds
})

function normalizeRequest(r) {
  const id = String(r?._key || r?.key || '')
  const qty = Number(r.quantity ?? 1)
  const fu  = Number(r.fulfilledUnits ?? 0)

  let hospitalId = r.hospitalId || null
  let hospitalUid = r.hospitalUid || null

  if (!hospitalId && hospitalUid) {
    const h = hospitalByAnyId(hospitalUid)
    if (h?._key) hospitalId = h._key
  }
  if (!hospitalUid && hospitalId) {
    const h = hospitalByAnyId(hospitalId)
    if (h?.userUid) hospitalUid = h.userUid
  }

  const rawS = String(r.status || '').toUpperCase()
  const status =
    /CANCEL/.test(rawS) ? 'CANCELED' :
    /COMPLETE|FULFILL/.test(rawS) ? 'COMPLETED' :
    (fu >= qty) ? 'COMPLETED' :
    (fu > 0) ? 'PARTIAL' :
    'ACTIVE'

  const createdAt = toMs(r.createdAt) ?? toMs(r.updatedAt) ?? Date.now()

  return {
    ...r,
    _key: id || String(r.key || ''),
    key: id || String(r.key || ''),
    hospitalId,
    hospitalUid,
    bloodType: String(r.bloodType || '').toUpperCase(),
    quantity: qty,
    fulfilledUnits: fu,
    urgency: String(r.urgency || 'MEDIUM').toUpperCase(),
    status,
    createdAt
  }
}

const filtered = computed(() => {
  const donorType = myBlood.value
  const nameQ = String(q.value || '').trim().toLowerCase()
  const reqUrg = String(urgency.value || 'all').toLowerCase()
  const me = coordsEnabled.value

  let rows = raw.requests
    .map(normalizeRequest)
    .filter(r => /ACTIVE|PARTIAL|OPEN/i.test(String(r.status || 'ACTIVE')))
    .filter(r => inWindow(r.createdAt))
    .filter(r => {
      if (!donorType) return true
      return compatMode.value
        ? canDonate(donorType, String(r.bloodType || '').toUpperCase())
        : String(r.bloodType || '').toUpperCase() === donorType
    })
    .filter(r => {
      if (!nameQ) return true
      const name = String(hospitalName(r.hospitalId || r.hospitalUid) || '').toLowerCase()
      return name.includes(nameQ)
    })
    .filter(r => {
      if (reqUrg === 'all') return true
      return String(r.urgency || '').toLowerCase() === reqUrg
    })
    .filter(r => !hideResponded.value || !respondedRequestIds.value.has(String(r._key)))

  rows = rows.map(r => {
    const h = hospitalByAnyId(r.hospitalId || r.hospitalUid)
    const dist = me && h?.location ? distanceKm(me, h.location) : null
    return { ...r, _dist: dist }
  })

  if (me) {
    const rad = Number(radiusKm.value) || 100
    rows = rows.filter(r => r._dist == null ? true : r._dist <= rad)
  }

  if (sortBy.value === 'urgency') {
    const rank = { high:0, medium:1, low:2 }
    rows.sort((a,b) =>
      (rank[String(a.urgency||'').toLowerCase()] ?? 9) - (rank[String(b.urgency||'').toLowerCase()] ?? 9) ||
      (Number(b.createdAt||0) - Number(a.createdAt||0))
    )
  } else if (sortBy.value === 'nearest' && me) {
    rows.sort((a,b) => (a._dist ?? Infinity) - (b._dist ?? Infinity))
  } else {
    rows.sort((a,b)=> Number(b.createdAt||0) - Number(a.createdAt||0))
  }

  return rows
})

const pageItems = computed(() => filtered.value.slice((page.value-1)*pageSize, page.value*pageSize))

watch([range, q, urgency, sortBy, compatMode, hideResponded, radiusKm, coords], () => { page.value = 1 }, { deep: true })
watch(filtered, (list) => {
  const maxPage = Math.max(1, Math.ceil((list?.length || 0) / pageSize))
  if (page.value > maxPage) page.value = maxPage
})

onMounted(async () => {
  try {
    const [u, dnr, hosp, req, resp, noti, match, don] = await Promise.all([
      get(rtdbRef(db,'users')),
      get(rtdbRef(db,'donors')),
      get(rtdbRef(db,'hospitals')),
      get(rtdbRef(db,'bloodRequests')),
      get(rtdbRef(db,'responses')),
      get(rtdbRef(db,'notifications')),
      get(rtdbRef(db,'matches')),
      get(rtdbRef(db,'donations'))
    ])
    raw.users         = toList(u.val())
    raw.donors        = toList(dnr.val())
    raw.hospitals     = toList(hosp.val())
    raw.requests      = toList(req.val())
    raw.responsesTree = resp.val() || {}
    raw.notifications = toList(noti.val())
    raw.matches       = match.val() || {}
    raw.donations     = toList(don.val())
    console.log('[FindRequests] loaded', {
      users: raw.users.length,
      donors: raw.donors.length,
      hospitals: raw.hospitals.length,
      requests: raw.requests.length,
      donations: raw.donations.length
    })
  } catch (e) {
    reportError(e, 'load')
    toast.error('تعذر تحميل الطلبات.')
  }
})

const busyRespond = ref('')
const modals = reactive({ respond: { show:false, req:null, decision:'' } })
function openRespond(req, decision){
  modals.respond.req = req
  modals.respond.decision = decision
  modals.respond.show = true
}

function findHospitalContact(req){
  const h = hospitalByAnyId(req?.hospitalId || req?.hospitalUid)
  const hospitalId = req?.hospitalId || h?._key || h?.key || ''
  const hospitalUid = req?.hospitalUid || h?.userUid || ''
  const hospitalUser = raw.users.find(u => String(u._key) === String(hospitalUid)) || null

  const toEmail =
    String(hospitalUser?.email || '').trim() ||
    String(h?.email || h?.contactEmail || h?.hospitalEmail || '').trim()

  const toName =
    String(hospitalUser?.userName || '').trim() ||
    String(h?.hospitalName || h?.name || '').trim() ||
    'المستشفى'

  return { h, hospitalId: String(hospitalId || ''), hospitalUid: String(hospitalUid || ''), toEmail, toName }
}

async function createAppointmentIntent(req){
  const uid = myUid.value
  if (!uid) throw new Error('معرف المتبرع غير موجود')

  const existing = raw.donations.find(d =>
    String(d.requestId) === String(req._key) &&
    String(d.donorUid) === String(uid) &&
    !/CANCEL/i.test(String(d.status||''))
  )
  if (existing) return { createdNew: false, donation: existing }

  const { h, hospitalId, hospitalUid, toEmail, toName } = findHospitalContact(req)

  const dRef = push(rtdbRef(db,'donations'))
  const donationId = dRef.key
  const payload = {
    key: donationId, _key: donationId,
    requestId: String(req._key),
    hospitalId: hospitalId || '',
    hospitalUid: hospitalUid || '',
    donorUid: uid,
    units: 1,
    status: 'PENDING',
    createdAt: Date.now(),
    scheduledTime: null
  }

  const updates = {}
  updates[`/donations/${donationId}`] = payload

  if (hospitalUid) {
    const notifRef = push(rtdbRef(db,'notifications'))
    const donorName = String(props.profile?.userName || myUserRow.value?.userName || 'متبرع')
    updates[`/notifications/${notifRef.key}`] = {
      key: notifRef.key, _key: notifRef.key,
      userUid: hospitalUid,
      type: 'donor_accept',
      title: 'قبول جديد من متبرع',
      body: `${donorName} قبل الطلب ${req._key}. يرجى اقتراح وقت للموعد.`,
      meta: { requestId: String(req._key), donorUid: uid, donationId, hospitalId: hospitalId || '' },
      status: 'unread',
      sentAt: Date.now()
    }
  }

  console.log('[FindRequests] creating donation + notif', {
    requestId: req._key,
    donationId,
    donorUid: uid,
    hospitalId,
    hospitalUid
  })

  await update(rtdbRef(db), updates)
  raw.donations.unshift(payload)

  // ✅ ACCEPT TEMPLATE ONLY: email hospital on accept (catch-all, no breaking)
  const donorName = String(props.profile?.userName || myUserRow.value?.userName || 'متبرع')
  if (toEmail) {
    try {
      console.log('[FindRequests] sending ACCEPT email to hospital', { toEmail, toName, requestId: req._key })
      const res = await sendDonorAcceptedEmail({
        toName,
        toEmail,
        donorName,
        donorBlood: myBlood.value,
        requestId: String(req._key),
        units: String(req.quantity || 1),
        urgency: String(req.urgency || ''),
        ctaUrl: `${location.origin}/dashboard/hospital/requests`
      })
      console.log('[FindRequests] accept email result', res || '(no result)')
    } catch (e) {
      reportError(e, 'sendDonorAcceptedEmail', { toEmail, requestId: req?._key })
    }
  } else {
    console.warn('[FindRequests] hospital email missing; skipped email', { hospitalId, hospitalUid, requestId: req._key, hospitalName: h?.hospitalName })
  }

  return { createdNew: true, donation: payload }
}

async function confirmRespond({ decision, request }){
  const req = request
  if (!req || !decision || !myUid.value) return
  busyRespond.value = req._key

  try {
    const payload = {
      donorUid: myUid.value,
      requestId: String(req._key),
      status: decision,
      respondedAt: Date.now()
    }

    console.log('[FindRequests] response write', payload)

    await set(child(rtdbRef(db), `responses/${req._key}/${myUid.value}`), payload)

    if (!raw.responsesTree[req._key]) raw.responsesTree[req._key] = {}
    raw.responsesTree[req._key][myUid.value] = payload

    if (decision === 'Accepted') {
      const out = await createAppointmentIntent(req)
      if (out.createdNew) toast.success('تم القبول وتنبيه المستشفى وإنشاء موعد قيد الانتظار.')
      else toast.success('تم القبول. لديك موعد قيد الانتظار لهذا الطلب بالفعل.')
    } else {
      toast.success('تم تسجيل الرد.')
    }
  } catch (e) {
    reportError(e, 'confirmRespond', { decision, requestId: req?._key, donorUid: myUid.value })
    toast.error('تعذر تسجيل ردك.')
  } finally {
    busyRespond.value = ''
  }
}
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px  rgba(220,53,69,.25);
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}
.hero-admin{ border: none; box-shadow: none; }
.hero-title{ font-family:'Fredoka',system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial; font-weight:700; }
.user-name-pill{
  font-family:'Fredoka',system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial;
  font-weight:800; background:rgba(var(--ld-brand-rgb),.08);
  border:1px solid rgba(var(--ld-brand-rgb),.25);
  color:var(--ld-brand); padding:.1rem .5rem; border-radius:999px; letter-spacing:.2px;
}
.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; transition:box-shadow .2s ease, transform .2s ease; }
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{ border-bottom:1px solid rgba(0,0,0,.05); padding:.875rem 1.1rem .25rem 1.1rem; }
.card.elevated .card-body{ padding:1rem 1.1rem 1.1rem 1.1rem; }
.table-modern{
  --row-pad-y:.85rem; --row-pad-x:.95rem;
  border-collapse:separate; border-spacing:0;
  font-family:'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}
.table-modern thead th{
  position: sticky; top: 0; background: #fff; color: var(--ld-brand);
  border-bottom: 1px solid rgba(0,0,0,.06) !important;
  padding: var(--row-pad-y) var(--row-pad-x); font-weight: 700;
}
.table-modern tbody td{
  color: #212529; padding: var(--row-pad-y) var(--row-pad-x);
  vertical-align: middle; border-top: 1px solid rgba(0,0,0,.04);
}
.table-modern tbody tr:hover{ background: rgba(var(--ld-brand-rgb), .08); }
.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-muted     { background: rgba(0,0,0,.06);        color: rgba(0,0,0,.55); }
.badge-urgency-high   { background: rgba(220,53,69,.14); }
.badge-urgency-medium { background: rgba(255,193,7,.18); }
.badge-urgency-low    { background: rgba(108,117,125,.14); }
.brand-addon{ background: transparent !important; color: var(--bs-primary) !important; border-color: #ced4da; }
</style>
