<template>
  <div class="container-fluid py-4 brand-scope">
    <div
      class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom"
    >
      <div>
        <h1 class="hero-title mb-1 text-dark">تبرعاتي ومواعيدي</h1>
        <div class="small text-primary">
          مرحبًا،
          <span class="user-name-pill">{{ displayName }}</span>
          <span class="ms-1">({{ myBlood || '—' }})</span>
        </div>
        <div v-if="coordsEnabled" class="small text-muted mt-1">
          <i class="fas fa-map-marker-alt me-1 text-primary"></i>
          {{ coordsEnabled.lat }}, {{ coordsEnabled.lng }}
          <span v-if="coordsEnabled.accuracy"> (±{{ coordsEnabled.accuracy }}m)</span>
        </div>
        <div v-if="geoError" class="text-danger small mt-1">{{ geoError }}</div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <select v-model="range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>

        <button class="btn btn-primary btn-sm" :disabled="geoBusy" @click="useMyLocation" title="استخدام موقعي">
          <span v-if="!coords && !geoBusy"><i class="fas fa-location-arrow me-1"></i> الموقع</span>
          <span v-else-if="geoBusy" class="d-inline-flex align-items-center gap-2">جارٍ التحديد... <i class="fas fa-spinner fa-spin"></i></span>
          <span v-else><i class="fas fa-check-circle me-1"></i> مفعّل</span>
        </button>

        <RouterLink to="/dashboard/donor" class="btn btn-primary btn-sm">
          <i class="fas fa-home me-1"></i> لوحة التحكم
        </RouterLink>
      </div>
    </div>

    <div class="kpi-grid mb-4">
      <KPIStat icon="fa-calendar-check" label="القادمة" :value="kpi.upcoming" />
      <KPIStat icon="fa-heart" label="المكتملة" :value="kpi.completed" />
      <KPIStat icon="fa-ban" label="الملغية" :value="kpi.canceled" />
      <KPIStat icon="fa-stopwatch" label="قيد الانتظار" :value="kpi.pending" />
    </div>

    <div class="card elevated brand-shadow mb-3">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">المواعيد القادمة</h6>
        <small class="text-primary">{{ upcomingList.length }} إجمالي</small>
      </div>

      <div class="card-body">
        <div v-if="upcomingList.length === 0" class="text-muted small">
          لا توجد مواعيد قادمة ضمن هذا النطاق.
        </div>

        <div v-else class="row g-3">
          <div v-for="d in upcomingPageItems" :key="d._key" class="col-12 col-md-6 col-xl-4">
            <div class="mini-card">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div class="min-w-0">
                  <div class="fw-semibold text-truncate">{{ hospitalName(d.hospitalId || d.hospitalUid) }}</div>
                  <div class="small text-muted">
                    الطلب: <span class="badge badge-soft-brand">{{ requestBlood(d.requestId) }}</span>
                  </div>
                </div>

                <span
                  class="badge"
                  :class="{
                    'badge-soft-secondary': (d.status || '').toUpperCase() === 'SCHEDULED',
                    'badge-soft-warning': (d.status || '').toUpperCase() === 'PENDING'
                  }"
                >
                  {{ donationStatusLabel(d.status || 'PENDING') }}
                </span>
              </div>

              <div class="mt-2 small">
                <div class="d-flex align-items-center gap-2 text-muted">
                  <i class="fas fa-clock"></i>
                  <span>{{ when(d.scheduledTime) }}</span>
                </div>

                <div v-if="coordsEnabled" class="d-flex align-items-center gap-2 text-muted mt-1">
                  <i class="fas fa-route"></i>
                  <span v-if="d._dist != null">{{ d._dist }} كم</span>
                  <span v-else>—</span>
                </div>
              </div>

              <div class="mt-3 d-flex justify-content-end gap-2">
                <button class="btn btn-outline-danger btn-sm" @click="openCancel(d)" :disabled="busy.cancel">
                  <i class="fas fa-ban me-1"></i> إلغاء
                </button>
                <button class="btn btn-outline-secondary btn-sm" @click="openReschedule(d)" :disabled="busy.resched">
                  <i class="fas fa-calendar-day me-1"></i> تغيير الموعد
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="upcomingList.length > pageSize" class="pt-3 mt-3 border-top d-flex justify-content-between align-items-center">
          <small class="text-muted">
            عرض {{ (upPage - 1) * pageSize + 1 }}–{{ Math.min(upPage * pageSize, upcomingList.length) }} من {{ upcomingList.length }}
          </small>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-secondary" :disabled="upPage === 1" @click="upPage--"><i class="fas fa-chevron-left"></i></button>
            <button class="btn btn-outline-secondary" :disabled="upPage * pageSize >= upcomingList.length" @click="upPage++"><i class="fas fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
    </div>

    <div class="card elevated brand-shadow">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">سجل التبرعات</h6>
        <small class="text-primary">{{ historyList.length }} سجل</small>
      </div>

      <div class="card-body">
        <div v-if="historyList.length === 0" class="text-muted small">لا يوجد سجل ضمن هذا النطاق.</div>

        <div v-else class="row g-3">
          <div v-for="d in historyPageItems" :key="d._key" class="col-12 col-md-6 col-xl-4">
            <div class="mini-card mini-card-muted">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div class="min-w-0">
                  <div class="fw-semibold text-truncate">{{ hospitalName(d.hospitalId || d.hospitalUid) }}</div>
                  <div class="small text-muted">{{ when(d.scheduledTime || d.createdAt) }}</div>
                </div>

                <span
                  class="badge"
                  :class="{
                    'badge-soft-success': (d.status || '').toUpperCase() === 'COMPLETED',
                    'badge-soft-muted': (d.status || '').toUpperCase() === 'CANCELED',
                    'badge-soft-secondary': (d.status || '').toUpperCase() === 'SCHEDULED',
                    'badge-soft-warning': (d.status || '').toUpperCase() === 'PENDING'
                  }"
                >
                  {{ donationStatusLabel(d.status) }}
                </span>
              </div>

              <div class="mt-2 small">
                <div class="d-flex align-items-center gap-2 text-muted">
                  <i class="fas fa-droplet"></i>
                  <span>الوحدات: {{ d.units || 1 }}</span>
                </div>

                <div class="text-muted mt-1">
                  <span v-if="(d.status || '').toUpperCase() === 'CANCELED' && d.cancelReason">
                    سبب الإلغاء: {{ d.cancelReason }}
                  </span>
                  <span v-else>—</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="historyList.length > pageSize" class="pt-3 mt-3 border-top d-flex justify-content-between align-items-center">
          <small class="text-muted">
            عرض {{ (histPage - 1) * pageSize + 1 }}–{{ Math.min(histPage * pageSize, historyList.length) }} من {{ historyList.length }}
          </small>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-secondary" :disabled="histPage === 1" @click="histPage--"><i class="fas fa-chevron-left"></i></button>
            <button class="btn btn-outline-secondary" :disabled="histPage * pageSize >= historyList.length" @click="histPage++"><i class="fas fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="modals.cancel.show"
      class="modal fade show d-block brand-modal ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="closeCancel"
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="brand-accent"></div>
          <div class="modal-header border-0 pb-0 align-items-center">
            <div class="brand-icon-wrap danger"><i class="fas fa-ban"></i></div>
            <h6 class="modal-title fw-bold ms-2">إلغاء الموعد</h6>
            <button type="button" class="btn brand-close ms-auto" @click="closeCancel" aria-label="إغلاق"><i class="fas fa-times"></i></button>
          </div>
          <div class="modal-body pt-2">
            <ul class="list-unstyled small mb-3">
              <li><strong>المستشفى:</strong> {{ hospitalName(modals.cancel.d?.hospitalId || modals.cancel.d?.hospitalUid) }}</li>
              <li><strong>الموعد:</strong> {{ when(modals.cancel.d?.scheduledTime) || '—' }}</li>
              <li><strong>الحالة:</strong> {{ donationStatusLabel(modals.cancel.d?.status) }}</li>
            </ul>
            <label class="form-label small text-primary">السبب (اختياري)</label>
            <textarea v-model.trim="modals.cancel.reason" class="form-control" rows="3" placeholder="اكتب السبب باختصار..."></textarea>
            <div class="alert alert-secondary py-2 small mt-2 mb-0">سيتم إلغاء موعدك.</div>
          </div>
          <div class="modal-footer border-0 pt-0 gap-2">
            <button class="btn btn-secondary" @click="closeCancel" :disabled="busy.cancel">إغلاق</button>
            <button class="btn btn-danger" @click="confirmCancel" :disabled="busy.cancel">
              <span v-if="!busy.cancel"><i class="fas fa-check me-2"></i>تأكيد الإلغاء</span>
              <span v-else class="d-inline-flex align-items-center gap-2">جارٍ التنفيذ... <i class="fas fa-spinner fa-spin"></i></span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.cancel.show" class="modal-backdrop fade show ld-backdrop"></div>

    <div
      v-if="modals.resched.show"
      class="modal fade show d-block brand-modal ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="closeReschedule"
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="brand-accent"></div>
          <div class="modal-header border-0 pb-0 align-items-center">
            <div class="brand-icon-wrap"><i class="fas fa-calendar-day"></i></div>
            <h6 class="modal-title fw-bold ms-2">طلب تغيير الموعد</h6>
            <button type="button" class="btn brand-close ms-auto" @click="closeReschedule" aria-label="إغلاق"><i class="fas fa-times"></i></button>
          </div>
          <div class="modal-body pt-2">
            <ul class="list-unstyled small mb-3">
              <li><strong>المستشفى:</strong> {{ hospitalName(modals.resched.d?.hospitalId || modals.resched.d?.hospitalUid) }}</li>
              <li><strong>الحالي:</strong> {{ when(modals.resched.d?.scheduledTime) || '—' }}</li>
            </ul>

            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="form-label small text-primary">التاريخ والوقت المقترحان</label>
                <input v-model="modals.resched.newIso" type="datetime-local" class="form-control" />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label small text-primary">السبب</label>
                <input v-model.trim="modals.resched.reason" type="text" class="form-control" placeholder="اختياري" />
              </div>
            </div>

            <div class="alert alert-info py-2 small mt-2 mb-0">سيراجع المستشفى الطلب ويؤكد وقتًا جديدًا.</div>
          </div>
          <div class="modal-footer border-0 pt-0 gap-2">
            <button class="btn btn-secondary" @click="closeReschedule" :disabled="busy.resched">إغلاق</button>
            <button class="btn btn-primary" @click="confirmReschedule" :disabled="busy.resched || !modals.resched.newIso">
              <span v-if="!busy.resched"><i class="fas fa-check me-2"></i>إرسال الطلب</span>
              <span v-else class="d-inline-flex align-items-center gap-2">جارٍ الإرسال... <i class="fas fa-spinner fa-spin"></i></span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.resched.show" class="modal-backdrop fade show ld-backdrop"></div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, h, defineComponent, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, update, set, push, onValue } from 'firebase/database'
import { sendDonorTimeChangeEmailToHospital } from '@/services/donorToHospitalEmailService'

const props = defineProps({ profile: { type: Object, default: null } })
const toast = useToast()

const KPIStat = defineComponent({
  name: 'KPIStat',
  props: { icon: String, label: String, value: [String, Number] },
  setup (p) {
    return () =>
      h('div', { class: 'card elevated brand-shadow kpi h-100' }, [
        h('div', { class: 'kpi-accent' }),
        h('div', { class: 'card-body d-flex align-items-start justify-content-between py-3' }, [
          h('div', null, [
            h('div', { class: 'kpi-label small text-dark' }, p.label),
            h('div', { class: 'kpi-value fw-bold' }, p.value ?? '—')
          ]),
          h('div', { class: 'kpi-icon', role: 'img', 'aria-label': 'أيقونة إحصائية' }, [
            h('i', { class: ['fas', p.icon], 'aria-hidden': 'true' })
          ])
        ])
      ])
  }
})

const uidRef = ref(props.profile?.uid || props.profile?._key || auth.currentUser?.uid || '')
watch(() => props.profile?.uid, (v) => { if (v) uidRef.value = v }, { immediate: true })
watch(() => props.profile?._key, (v) => { if (v && !uidRef.value) uidRef.value = v }, { immediate: true })
onMounted(() => onAuthStateChanged(auth, (u) => { if (!uidRef.value) uidRef.value = u?.uid || '' }))
const myUid = computed(() => String(uidRef.value || ''))

const range = ref('30')
const pageSize = 9
const upPage = ref(1)
const histPage = ref(1)

const raw = reactive({ users: [], donors: [], hospitals: [], requests: [], donations: [] })

const toList = (v) =>
  Array.isArray(v)
    ? v.filter(Boolean).map((x, i) => ({ _key: String(x.key ?? x._key ?? i), ...x }))
    : (v ? Object.keys(v).map(k => ({ _key: k, ...v[k] })) : [])

const getTime = (v) => {
  try {
    if (v === null || v === undefined || v === '') return undefined
    if (typeof v === 'number') return v
    const n = Number(v)
    if (Number.isFinite(n)) return n
    const d = new Date(v)
    return isNaN(+d) ? undefined : +d
  } catch {
    return undefined
  }
}

const when = (isoOrTs) => {
  try {
    const ms = getTime(isoOrTs)
    if (!ms) return '—'
    const d = new Date(ms)
    return d.toLocaleString('ar', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return '—'
  }
}

const startMs = computed(() => {
  if (range.value === 'all') return 0
  const d = new Date()
  d.setDate(d.getDate() - parseInt(range.value, 10))
  return +d
})

const myUserRow = computed(() => raw.users.find(u => String(u._key) === myUid.value) || null)
const myDonorRow = computed(() => {
  const uid = myUid.value
  if (!uid) return null
  return raw.donors.find(d => String(d.userUid || d._key || d.key) === uid) || null
})

const displayName = computed(() => props.profile?.userName || myUserRow.value?.userName || 'متبرع')
const myBlood = computed(() => {
  const viaProp = (props.profile?.bloodType || '').trim()
  if (viaProp) return viaProp.toUpperCase()
  const viaDonor = (myDonorRow.value?.bloodType || '').trim()
  if (viaDonor) return viaDonor.toUpperCase()
  const viaUser = (myUserRow.value?.bloodType || '').trim()
  return viaUser ? viaUser.toUpperCase() : ''
})

const hospitalByAnyId = (hidOrUid) => {
  const s = String(hidOrUid ?? '')
  if (!s) return null
  return raw.hospitals.find(x => String(x._key) === s || String(x.key) === s || String(x.userUid || '') === s) || null
}
const hospitalName = (hidOrUid) => hospitalByAnyId(hidOrUid)?.hospitalName || hospitalByAnyId(hidOrUid)?.name || '—'
const requestById = (rid) => raw.requests.find(r => String(r._key) === String(rid)) || null
const requestBlood = (rid) => (requestById(rid)?.bloodType || '—').toUpperCase()
function donationStatusLabel (status) {
  const s = String(status || '').toUpperCase()
  const labels = {
    PENDING: 'قيد الانتظار',
    SCHEDULED: 'مجدول',
    COMPLETED: 'مكتمل',
    CANCELED: 'ملغي',
    CANCELLED: 'ملغي'
  }
  return labels[s] || '—'
}

const canonDonorUid = (d) => String(d?.donorUid || d?.userUid || d?.uid || d?.donorId || d?.donor_id || '')

function normalizeDonation (d) {
  const statusRaw = String(d.status || '').toUpperCase()
  const status =
    /CANCEL/.test(statusRaw) ? 'CANCELED'
      : /COMPLETE|FULFILL/.test(statusRaw) ? 'COMPLETED'
        : /SCHEDULE/.test(statusRaw) ? 'SCHEDULED'
          : 'PENDING'

  const units = Math.max(1, Number(d.units || d.quantity || 1))
  const scheduledTime = d.scheduledTime || d.scheduled_at || d.scheduledAt || null
  const hospitalId = d.hospitalId || (hospitalByAnyId(d.hospitalUid)?._key || null)
  const hospitalUid = d.hospitalUid || (hospitalByAnyId(hospitalId)?.userUid || null)

  return { ...d, _key: d._key || d.key, donorUid: canonDonorUid(d), status, units, scheduledTime, hospitalId, hospitalUid }
}

function distanceKm (a, b) {
  try {
    if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null
    const R = 6371
    const toRad = x => x * Math.PI / 180
    const dLat = toRad(b.lat - a.lat)
    const dLng = toRad(b.lng - a.lng)
    const la1 = toRad(a.lat)
    const la2 = toRad(b.lat)
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
    return Math.round(R * 2 * Math.asin(Math.sqrt(h)) * 10) / 10
  } catch {
    return null
  }
}

const myLoc = computed(() => {
  const loc = myDonorRow.value?.location || null
  if (!loc || loc.lat == null || loc.lng == null) return null
  return { lat: Number(loc.lat), lng: Number(loc.lng), accuracy: loc.accuracy, updatedAt: loc.updatedAt }
})

const coords = ref(null)
const geoBusy = ref(false)
const geoError = ref('')
const coordsEnabled = computed(() => coords.value || myLoc.value || null)

async function saveDonorLocation (lat, lng, accuracy) {
  if (!myUid.value) return
  const donorNodeKey = myDonorRow.value?._key || myUid.value
  try {
    await set(rtdbRef(db, `donors/${donorNodeKey}/location`), { lat, lng, accuracy, updatedAt: Date.now() })
  } catch (e) {
    console.error('saveDonorLocation failed:', e)
  }
}

function useMyLocation () {
  geoError.value = ''
  geoBusy.value = true
  if (!('geolocation' in navigator)) { geoBusy.value = false; geoError.value = 'تحديد الموقع غير مدعوم.'; return }

  navigator.geolocation.getCurrentPosition(
    pos => {
      try {
        const { latitude, longitude, accuracy } = pos.coords
        coords.value = { lat: +latitude.toFixed(6), lng: +longitude.toFixed(6), accuracy: Math.round(accuracy || 0) }
        geoBusy.value = false
        saveDonorLocation(coords.value.lat, coords.value.lng, coords.value.accuracy)
        toast.success('تم التقاط الموقع.')
      } catch (e) {
        geoBusy.value = false
        geoError.value = 'تعذر قراءة الموقع.'
        console.error('geolocation success handler failed:', e)
      }
    },
    err => {
      geoBusy.value = false
      geoError.value = err.code === 1 ? 'تم رفض الإذن.' : err.code === 2 ? 'الموقع غير متاح.' : 'انتهت المهلة.'
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  )
}

const myDonationsAll = computed(() =>
  raw.donations.map(normalizeDonation).filter(d => String(d.donorUid || '') === myUid.value)
)

const myDonationsInRange = computed(() =>
  myDonationsAll.value.filter(d => {
    const t = getTime(d.scheduledTime) || getTime(d.createdAt) || 0
    return !startMs.value || t >= startMs.value
  })
)

const viewList = computed(() => {
  const me = coordsEnabled.value
  return myDonationsInRange.value.map(d => {
    const h = hospitalByAnyId(d.hospitalId || d.hospitalUid)
    const dist = (me && h?.location) ? distanceKm(me, h.location) : null
    return { ...d, _dist: dist }
  })
})

const upcomingList = computed(() =>
  viewList.value
    .filter(d => d.status === 'SCHEDULED' || d.status === 'PENDING')
    .slice()
    .sort((a, b) =>
      (getTime(a.scheduledTime) || Infinity) - (getTime(b.scheduledTime) || Infinity) ||
      (getTime(b.createdAt) || 0) - (getTime(a.createdAt) || 0)
    )
)

const historyList = computed(() =>
  viewList.value
    .filter(d => d.status === 'COMPLETED' || d.status === 'CANCELED')
    .slice()
    .sort((a, b) =>
      (getTime(b.scheduledTime) || getTime(b.createdAt) || 0) - (getTime(a.scheduledTime) || getTime(a.createdAt) || 0)
    )
)

const upcomingPageItems = computed(() => upcomingList.value.slice((upPage.value - 1) * pageSize, upPage.value * pageSize))
const historyPageItems = computed(() => historyList.value.slice((histPage.value - 1) * pageSize, histPage.value * pageSize))

const kpi = computed(() => {
  let upcoming = 0; let completed = 0; let canceled = 0; let pending = 0
  for (const d of myDonationsInRange.value) {
    if (d.status === 'SCHEDULED') upcoming++
    else if (d.status === 'PENDING') { upcoming++; pending++ }
    else if (d.status === 'COMPLETED') completed++
    else if (d.status === 'CANCELED') canceled++
  }
  return { upcoming, completed, canceled, pending }
})

watch([range, coords], () => { upPage.value = 1; histPage.value = 1 })

let stopDonations = null
function subscribeDonations () {
  try {
    if (stopDonations) stopDonations()
    stopDonations = onValue(
      rtdbRef(db, 'donations'),
      (snap) => {
        try { raw.donations = toList(snap.val()) } catch (e) { console.error('subscribeDonations parse failed:', e) }
      },
      (err) => { console.error('subscribeDonations onValue failed:', err) }
    )
  } catch (e) {
    console.error('subscribeDonations failed:', e)
  }
}
onUnmounted(() => { try { if (stopDonations) stopDonations() } catch {} })

onMounted(async () => {
  try {
    const [u, dnr, hosp, req] = await Promise.all([
      get(rtdbRef(db, 'users')),
      get(rtdbRef(db, 'donors')),
      get(rtdbRef(db, 'hospitals')),
      get(rtdbRef(db, 'bloodRequests'))
    ])
    raw.users = toList(u.val())
    raw.donors = toList(dnr.val())
    raw.hospitals = toList(hosp.val())
    raw.requests = toList(req.val())
    subscribeDonations()
  } catch (e) {
    console.error('DonorDonations load failed:', e)
  }
})

const modals = reactive({
  cancel: { show: false, d: null, reason: '' },
  resched: { show: false, d: null, newIso: '', reason: '' }
})
const busy = reactive({ cancel: false, resched: false })

function openCancel (d) { modals.cancel.show = true; modals.cancel.d = d; modals.cancel.reason = '' }
function closeCancel () {
  if (busy.cancel) return
  modals.cancel.show = false
  modals.cancel.d = null
  modals.cancel.reason = ''
}

function openReschedule (d) { modals.resched.show = true; modals.resched.d = d; modals.resched.newIso = ''; modals.resched.reason = '' }
function closeReschedule () {
  if (busy.resched) return
  modals.resched.show = false
  modals.resched.d = null
  modals.resched.newIso = ''
  modals.resched.reason = ''
}

function safeOrigin () {
  try { return (typeof location !== 'undefined' && location?.origin) ? location.origin : '' } catch { return '' }
}

function safeHospitalEmail (hospitalUid) {
  try {
    const u = raw.users.find(x => String(x._key) === String(hospitalUid)) || null
    return (u?.email || u?.userEmail || '').trim()
  } catch {
    return ''
  }
}

async function notifyHospital ({ hospitalUid, type, title, body, meta }) {
  try {
    if (!hospitalUid) return
    const notifRef = push(rtdbRef(db, 'notifications'))
    const payload = {
      key: notifRef.key,
      _key: notifRef.key,
      userUid: hospitalUid,
      type, title, body,
      meta: meta || {},
      status: 'unread',
      sentAt: Date.now()
    }
    await set(notifRef, payload).catch(() => {})
  } catch (e) {
    console.error('notifyHospital failed:', e)
  }
}

async function confirmCancel () {
  const d = modals.cancel.d
  if (!d || !myUid.value) return

  busy.cancel = true
  try {
    const h = hospitalByAnyId(d.hospitalId || d.hospitalUid)
    const hospitalUid = d.hospitalUid || h?.userUid || null
    const hospitalId = d.hospitalId || h?._key || null

    await update(rtdbRef(db, `donations/${d._key}`), {
      donorUid: myUid.value,
      hospitalUid,
      hospitalId,
      status: 'CANCELED',
      cancelReason: modals.cancel.reason || '',
      canceledAt: Date.now(),
      updatedAt: Date.now()
    })

    toast.success('تم إلغاء الموعد.')
    closeCancel()
  } catch (e) {
    console.error(e)
    toast.error('تعذر الإلغاء.')
  } finally {
    busy.cancel = false
  }
}

async function confirmReschedule () {
  const d = modals.resched.d
  if (!d || !myUid.value || !modals.resched.newIso) return

  busy.resched = true
  try {
    const proposedMs = getTime(modals.resched.newIso)
    if (!proposedMs) { toast.error('التاريخ أو الوقت غير صالح.'); return }

    const h = hospitalByAnyId(d.hospitalId || d.hospitalUid)
    const hospitalUid = d.hospitalUid || h?.userUid || null
    const hospitalId = d.hospitalId || h?._key || null

    const reqKeyRef = push(rtdbRef(db, `donations/${d._key}/rescheduleRequests`))
    const reqKey = reqKeyRef.key
    const proposedIso = new Date(proposedMs).toISOString()
    const currentTimeStr = when(d.scheduledTime) || ''
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

    try {
      await set(rtdbRef(db, `donations/${d._key}/rescheduleRequests/${reqKey}`), {
        key: reqKey,
        _key: reqKey,
        donorUid: myUid.value,
        proposedTime: proposedIso,
        reason: modals.resched.reason || '',
        createdAt: Date.now()
      })
    } catch (e) {
      console.error('save reschedule request failed:', e)
    }

    try {
      await update(rtdbRef(db, `donations/${d._key}`), {
        donorUid: myUid.value,
        hospitalUid,
        hospitalId,
        updatedAt: Date.now()
      })
    } catch (e) {
      console.error('update donation linkage failed:', e)
    }

    await notifyHospital({
      hospitalUid,
      type: 'donation_reschedule',
      title: 'طلب متبرع تغيير الموعد',
      body: `${displayName.value} طلب وقتًا جديدًا.`,
      meta: {
        donationId: d._key,
        requestId: d.requestId,
        donorUid: myUid.value,
        proposedTime: proposedIso,
        currentTime: currentTimeStr,
        reason: modals.resched.reason || ''
      }
    })

    try {
      const toEmail = safeHospitalEmail(hospitalUid)
      await sendDonorTimeChangeEmailToHospital({
        toName: h?.hospitalName || 'المستشفى',
        toEmail,
        hospitalName: h?.hospitalName || hospitalName(d.hospitalId),
        donorName: displayName.value,
        donorBlood: myBlood.value,
        requestId: d.requestId,
        donationId: d._key,
        currentTime: currentTimeStr,
        proposedTime: proposedIso,
        reason: modals.resched.reason || '',
        timezone: tz,
        ctaUrl: `${safeOrigin()}/dashboard/hospital/requests`
      })
    } catch (e) {
      console.error('sendDonorTimeChangeEmailToHospital failed:', e)
    }

    toast.success('تم إرسال طلب تغيير الموعد وتنبيه المستشفى.')
    closeReschedule()
  } catch (e) {
    console.error(e)
    toast.error('تعذر إرسال طلب تغيير الموعد.')
  } finally {
    busy.resched = false
  }
}
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --kpi-icon-bg:     rgba(var(--ld-brand-rgb), .10);
  --kpi-icon-bg-h:   rgba(var(--ld-brand-rgb), .14);
  --kpi-icon-ring:   rgba(var(--ld-brand-rgb), .22);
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
.kpi-grid{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: .75rem; }
:deep(.kpi){ position: relative; overflow: hidden; }
:deep(.kpi .kpi-accent){ height: 3px; width: 100%; background: var(--ld-brand); }
:deep(.kpi .kpi-label){ color: rgba(0,0,0,.55); letter-spacing: .2px; }
:deep(.kpi .kpi-value){ color: #0f172a; font-size: 1.6rem; line-height: 1.1; font-variant-numeric: tabular-nums; }
:deep(.kpi .kpi-icon){
  position: absolute; top: 10px; right: 10px; width: 42px; height: 42px; border-radius: 12px;
  display:flex; align-items:center; justify-content:center;
  background: var(--kpi-icon-bg); border: 1px solid var(--kpi-icon-ring);
  color: var(--ld-brand); transition: transform .15s ease, background-color .15s ease, box-shadow .15s ease;
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.6);
}
:deep(.kpi:hover .kpi-icon){ transform: scale(1.05); background: var(--kpi-icon-bg-h); }
.brand-shadow { box-shadow: 0 4px 12px rgba(220,53,69,.25), 0 1px 3px rgba(220,53,69,.25); }
.card.elevated{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; transition:box-shadow .2s ease, transform .2s ease; }
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{ border-bottom:1px solid rgba(0,0,0,.05); padding:.875rem 1.1rem .25rem 1.1rem; }
.mini-card{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 14px;
  padding: 1rem;
  background: #fff;
  box-shadow: 0 1px 3px rgba(220,53,69,.18);
  transition: transform .15s ease, box-shadow .15s ease;
}
.mini-card:hover{
  transform: translateY(-1px);
  box-shadow: 0 10px 18px rgba(220,53,69,.16), 0 2px 6px rgba(220,53,69,.14);
}
.mini-card-muted{ opacity: .98; }
.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success   { background: rgba(25,135,84,.12);    color: #198754; }
.badge-soft-warning   { background: rgba(255,193,7,.18);    color: #a07900; }
.badge-soft-secondary { background: rgba(108,117,125,.12);  color: #6c757d; }
.badge-soft-muted     { background: rgba(0,0,0,.06);        color: rgba(0,0,0,.55); }
.brand-modal .modal-content{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; }
.brand-modal .brand-accent{ height:3px; width:100%; background:var(--ld-brand); border-top-left-radius:16px; border-top-right-radius:16px; }
.brand-modal .modal-header{ padding:1rem 1rem .25rem 1rem; }
.brand-modal .modal-body{ padding:.5rem 1rem 1rem 1rem; }
.brand-modal .modal-footer{ padding:0 1rem 1rem 1rem; }
.brand-modal .brand-icon-wrap{
  width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;
  color:var(--ld-brand); background:rgba(var(--ld-brand-rgb),.10); border:1px solid rgba(var(--ld-brand-rgb),.25);
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.7);
}
.brand-modal .brand-icon-wrap.danger{ color:#dc3545; background:rgba(220,53,69,.12); border-color:rgba(220,53,69,.25); }
.brand-modal .modal-header{
  position: relative;
  padding-inline-end: 54px;
}
.brand-close{
  position: absolute;
  top: 10px;
  right: 12px;
  width:38px;
  height:38px;
  border-radius:10px;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  border:1px solid rgba(0,0,0,.12);
  background:#fff;
  color:#6c757d;
  margin: 0 !important;
}
.brand-close:hover{ background:#f8f9fa; color:#343a40; }
.modal-dialog-zoom{ transform:scale(.96); transition:transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
</style>
