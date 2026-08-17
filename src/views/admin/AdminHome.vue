<template>
  <div class="container-fluid py-4 brand-scope">
    <!-- HERO (aligned with hospital hero) -->
    <div class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom">
      <div>
        <h1 class="hero-title mb-1 text-dark">تحليلات الإدارة</h1>
        <div class="small text-primary">نظرة عامة على المستخدمين والمستشفيات والطلبات والتبرعات</div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <label class="visually-hidden" for="rangeSelect">النطاق الزمني</label>
        <select id="rangeSelect" v-model="range" class="form-select form-select-sm w-auto">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>
        <button class="btn btn-primary btn-sm" @click="reloadAll" :disabled="loading" title="تحديث">
          <i class="fas fa-sync-alt" aria-hidden="true"></i>
        </button>
      </div>
    </div>

    <!-- KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-users"              label="إجمالي المستخدمين" :value="kpi.totalUsers"      accent="brand" />
      </div>
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-hand-holding-heart" label="المتبرعون"          :value="kpi.totalDonors"     accent="brand" />
      </div>
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-hospital"           label="المستشفيات"       :value="kpi.totalHospitals"  accent="brand" />
      </div>
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-clipboard-list"     label="الطلبات النشطة" :value="kpi.activeRequests"  accent="brand" />
      </div>
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-tint"               label="التبرعات"       :value="kpi.totalDonations"  accent="brand" />
      </div>
      <div class="col-12 col-sm-6 col-lg-4 col-xl-2">
        <KPIStat icon="fa-percent"            label="معدل المطابقة"      :value="kpi.matchRate + '%'" accent="brand" />
      </div>
    </div>

    <!-- Charts -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-lg-7">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">التبرعات عبر الوقت</h6>
            <small class="text-primary">{{ chartSubtitle }}</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="!donationsSeries.data.some(n => n > 0)" class="chart-empty">لا توجد بيانات في النطاق المحدد</div>
            <div class="chart-canvas">
              <canvas ref="donationsLineRef"></canvas>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">الطلبات حسب فصيلة الدم</h6>
            <small class="text-primary">{{ chartSubtitle }}</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="!requestsByBlood.data.some(n => n > 0)" class="chart-empty">لا توجد بيانات في النطاق المحدد</div>
            <div class="chart-canvas">
              <canvas ref="reqsByBloodRef"></canvas>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tables -->
    <div class="row g-3">
      <div class="col-12 col-lg-7">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">أحدث الطلبات</h6>
          </div>
          <div class="card-body p-0">
            <div v-if="latestRequests.length === 0" class="p-3 text-muted small">لا توجد طلبات.</div>
            <div class="table-responsive">
              <table class="table table-modern mb-0">
                <thead>
                  <tr>
                    <th>المستشفى</th>
                    <th>الدم</th>
                    <th>الحالة</th>
                    <th class="text-end">تاريخ الإنشاء</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in latestRequests" :key="r._key">
                    <td class="text-truncate" style="max-width: 240px">{{ hospitalName(r.hospitalId) }}</td>
                    <td><span class="badge badge-soft-brand">{{ r.bloodType || '—' }}</span></td>
                    <td><span :class="['badge', statusBadge(r.status)]">{{ statusLabel(r.status) }}</span></td>
                    <td class="text-end"><small class="text-muted">{{ dt(r.createdAt) }}</small></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">أعلى المستشفيات حسب التبرعات</h6>
          </div>
          <div class="card-body p-0 tb">
            <ul class="list-group list-group-flush">
              <li
                v-for="(h, i) in topHospitals"
                :key="h.key || i"
                class="list-group-item d-flex justify-content-between align-items-center list-modern"
              >
                <div class="d-flex align-items-center gap-3">
                  <span class="rank-badge">{{ i + 1 }}</span>
                  <div class="text-truncate" style="max-width: 240px">{{ h.hospitalName }}</div>
                </div>
                <span class="badge badge-soft-success">{{ h.total }} تبرع</span>
              </li>
              <li v-if="topHospitals.length === 0" class="list-group-item small text-muted">
                لا توجد بيانات للمستشفيات.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- GEO PROMPT MODAL (like hospital/donor) -->
    <div
      v-if="showGeoPrompt"
      class="modal fade show d-block ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="dismissGeo"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h6 class="modal-title">تفعيل الموقع لتحسين التحليلات؟</h6>
            <button type="button" class="btn-close" @click="dismissGeo" aria-label="إغلاق"></button>
          </div>
          <div class="modal-body">
            <p class="mb-2">
              يمكننا استخدام موقع المتصفح لتحسين التحليلات والاقتراحات المعتمدة على القرب.
            </p>
            <ul class="small mb-3">
              <li>يُستخدم فقط للتحليلات وسياق المطابقة.</li>
              <li>يمكنك تعطيله في أي وقت من المتصفح.</li>
            </ul>

            <div v-if="geoError" class="alert alert-danger py-2 small mb-2">
              {{ geoError }}
            </div>

            <div v-if="coords" class="alert alert-success py-2 small mb-0">
              تم التقاط الموقع:
              <strong>{{ coords.lat }}, {{ coords.lng }}</strong>
              <span v-if="coords.accuracy"> (±{{ coords.accuracy }}m)</span>.
              <a :href="mapsHref" target="_blank" rel="noopener" class="ms-1">فتح في خرائط Google</a>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="dismissGeo">ليس الآن</button>
            <button class="btn btn-primary" :disabled="geoBusy" @click="askGeo">
              <span v-if="!geoBusy">استخدام موقعي</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                جارٍ تحديد الموقع... <i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="showGeoPrompt" class="modal-backdrop fade show ld-backdrop"></div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, h, defineComponent } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { db, auth } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, set } from 'firebase/database'
import Chart from 'chart.js/auto'
import { show as showSpin, hide as hideSpin } from '@/lib/spinner'

const toast = useToast()

/* Local KPI component */
const KPIStat = defineComponent({
  name: 'KPIStat',
  props: { icon: String, label: String, value: [String, Number], accent: String },
  setup(props) {
    return () =>
      h('div', { class: 'card elevated brand-shadow kpi h-100' }, [
        h('div', { class: ['kpi-accent', props.accent === 'brand' ? 'bg-brand' : 'bg-primary'] }),
        h('div', { class: 'card-body d-flex align-items-start justify-content-between py-3' }, [
          h('div', null, [
            h('div', { class: 'kpi-label small text-dark' }, props.label),
            h('div', { class: 'kpi-value fw-bold' }, props.value ?? '—')
          ]),
          h('div', { class: 'kpi-icon', role: 'img', 'aria-label': 'أيقونة إحصائية' }, [
            h('i', { class: ['fas', props.icon], 'aria-hidden': 'true' })
          ])
        ])
      ])
  }
})

/* ------- State ------- */
const loading = ref(true)
const range   = ref('30')
const myUid   = ref('')
const raw = reactive({ users: [], donors: [], hospitals: [], requests: [], donations: [] })

/* ------- Helpers ------- */
const toList = (v) => {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x, i) => ({ _key: String(i), ...x }))
  return Object.keys(v).map(k => ({ _key: k, ...v[k] }))
}
const dt = (ts) => (ts ? new Date(ts).toLocaleString('ar') : '—')
const statusLabel = (s) => {
  const st = String(s || '').toUpperCase()
  if (st.includes('OPEN') || st.includes('ACTIVE')) return 'نشط'
  if (st.includes('FULFILLED') || st.includes('COMPLETED')) return 'مكتمل'
  if (st.includes('CANCEL')) return 'ملغي'
  if (st.includes('PARTIAL')) return 'جزئي'
  return '—'
}

const statusBadge = (s) => {
  const st = (s || '').toUpperCase()
  if (st.includes('OPEN') || st.includes('ACTIVE')) return 'badge-soft-warning'
  if (st.includes('FULFILLED') || st.includes('COMPLETED')) return 'badge-soft-success'
  if (st.includes('CANCEL')) return 'badge-soft-secondary'
  return 'badge-soft-muted'
}

const inRange = (ts, startMs) => (!startMs || !ts ? true : ts >= startMs)
const getTime = (isoOrTs) => {
  if (!isoOrTs) return undefined
  if (typeof isoOrTs === 'number') return isoOrTs
  const d = new Date(isoOrTs)
  return isNaN(d) ? undefined : d.getTime()
}
const hospitalName = (hid) => {
  const h = raw.hospitals.find(x => String(x._key) === String(hid) || String(x.key) === String(hid))
  return h?.hospitalName || h?.name || '—'
}

/* ------- Date window ------- */
const startMs = computed(() => {
  if (range.value === 'all') return 0
  const days = parseInt(range.value, 10)
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.getTime()
})
const chartSubtitle = computed(() => (range.value === 'all' ? 'كل الوقت' : `آخر ${range.value} يومًا`))

/* ------- KPIs ------- */
const kpi = computed(() => {
  const activeReqs = raw.requests.filter(r => ['badge-soft-warning'].includes(statusBadge(r.status))).length
  const totalDonations = raw.donations.length
  const totalRequests  = raw.requests.length || 1
  const matchRate = Math.round((totalDonations / totalRequests) * 100)
  return {
    totalUsers: raw.users.length,
    totalDonors: raw.donors.length,
    totalHospitals: raw.hospitals.length,
    activeRequests: activeReqs,
    totalDonations,
    matchRate: isFinite(matchRate) ? matchRate : 0
  }
})

/* ------- Lists ------- */
const latestRequests = computed(() =>
  [...raw.requests].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 6)
)

const topHospitals = computed(() => {
  const byHospital = {}
  for (const d of raw.donations) {
    const req = raw.requests.find(r => String(r._key) === String(d.requestId) || String(r.key) === String(d.requestId))
    const hid = req?.hospitalId || 'unknown'
    byHospital[hid] = (byHospital[hid] || 0) + 1
  }
  return Object.entries(byHospital)
    .map(([hid, total]) => ({ key: hid, total, hospitalName: hospitalName(hid) || 'غير معروف' }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6)
})

/* ------- Chart helpers ------- */
function daysArray(start, end) {
  const arr = []
  const d = new Date(start)
  d.setHours(0, 0, 0, 0)
  while (d.getTime() <= end) {
    arr.push(new Date(d.getTime()))
    d.setDate(d.getDate() + 1)
  }
  return arr
}

const donationsSeries = computed(() => {
  const now = Date.now()
  const times = raw.donations.map(d => getTime(d.createdAt) ?? getTime(d.scheduledTime)).filter(Boolean)
  const earliest = times.length ? Math.min(...times) : now
  const start = startMs.value || earliest
  const labels = daysArray(start, now).map(d => d.toLocaleDateString('ar'))
  const counts = new Array(labels.length).fill(0)
  for (const d of raw.donations) {
    const ts = getTime(d.createdAt) ?? getTime(d.scheduledTime)
    if (!ts || !inRange(ts, startMs.value)) continue
    const idx = labels.indexOf(new Date(ts).toLocaleDateString('ar'))
    if (idx >= 0) counts[idx]++
  }
  return { labels, data: counts }
})

const requestsByBlood = computed(() => {
  const labels = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']
  const counts = labels.map(() => 0)
  for (const r of raw.requests) {
    if (!inRange(r.createdAt, startMs.value)) continue
    const i = labels.indexOf(r.bloodType)
    if (i >= 0) counts[i]++
  }
  return { labels, data: counts }
})

/* ------- Charts ------- */
const donationsLineRef = ref(null)
const reqsByBloodRef  = ref(null)
let donationsChart = null
let bloodChart = null

function buildCharts() {
  donationsChart?.destroy()
  bloodChart?.destroy()

  const scope = document.querySelector('.brand-scope')
  const LINE       = getComputedStyle(scope)?.getPropertyValue('--chart-line')?.trim()
  const FILL       = getComputedStyle(scope)?.getPropertyValue('--chart-fill')?.trim()
  const BAR        = getComputedStyle(scope)?.getPropertyValue('--chart-bar')?.trim()
  const BAR_BORDER = getComputedStyle(scope)?.getPropertyValue('--chart-bar-border')?.trim()
  const GRID = 'rgba(0, 0, 0, 0.06)'
  const TICK = '#343a40'

  donationsChart = new Chart(donationsLineRef.value, {
    type: 'line',
    data: {
      labels: donationsSeries.value.labels,
      datasets: [{
        label: 'التبرعات',
        data: donationsSeries.value.data,
        fill: true,
        borderColor: LINE,
        borderWidth: 1,
        backgroundColor: FILL,
        pointBackgroundColor: LINE,
        pointBorderColor: '#fff',
        pointRadius: 2,
        pointHoverRadius: 4,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      layout: { padding: { left: 8, right: 8 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: TICK } },
        y: { beginAtZero: true, precision: 0, grid: { color: GRID }, ticks: { color: TICK } }
      }
    }
  })

  bloodChart = new Chart(reqsByBloodRef.value, {
    type: 'bar',
    data: {
      labels: requestsByBlood.value.labels,
      datasets: [{
        label: 'الطلبات',
        data: requestsByBlood.value.data,
        backgroundColor: BAR,
        borderColor: BAR_BORDER,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      layout: { padding: { left: 8, right: 8 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: TICK } },
        y: { beginAtZero: true, precision: 0, grid: { color: GRID }, ticks: { color: TICK } }
      }
    }
  })
}

watch([donationsSeries, requestsByBlood, range], () => {
  if (donationsLineRef.value && reqsByBloodRef.value) buildCharts()
})

async function reloadAll() {
  loading.value = true
  showSpin()
  try {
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
  } catch (e) {
    console.error('Failed loading analytics:', e)
  } finally {
    loading.value = false
    hideSpin()
    requestAnimationFrame(() => buildCharts())
  }
}

/* ---------- Geolocation prompt (save to users/{uid}/location) ---------- */
const showGeoPrompt = ref(false)
const geoBusy = ref(false)
const geoError = ref('')
const coords = ref(null)
const mapsHref = computed(() =>
  coords.value ? `https://maps.google.com/?q=${coords.value.lat},${coords.value.lng}` : '#'
)
function alreadyAskedGeo () {
  try { return !!localStorage.getItem('ld:geo:asked') } catch { return false }
}
function markGeoAsked () {
  try { localStorage.setItem('ld:geo:asked', '1') } catch {}
}
function askGeo () {
  geoError.value = ''
  geoBusy.value = true
  if (!('geolocation' in navigator)) {
    geoBusy.value = false
    geoError.value = 'تحديد الموقع غير مدعوم على هذا الجهاز.'
    return
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords
      coords.value = {
        lat: +latitude.toFixed(6),
        lng: +longitude.toFixed(6),
        accuracy: Math.round(accuracy || 0)
      }
      geoBusy.value = false
      markGeoAsked()
      toast.success('تم التقاط الموقع.')
      trySaveAdminLocation()
    },
    (err) => {
      geoBusy.value = false
      geoError.value =
        err.code === 1 ? 'تم رفض الإذن. يمكنك السماح بالموقع من إعدادات المتصفح ثم المحاولة مجددًا.' :
        err.code === 2 ? 'الموقع غير متاح. تحقق من الاتصال أو GPS.' :
        'انتهت مهلة محاولة تحديد الموقع.'
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  )
}
function trySaveAdminLocation () {
  if (!myUid.value || !coords.value) return
  set(rtdbRef(db, `users/${myUid.value}/location`), {
    lat: coords.value.lat,
    lng: coords.value.lng,
    accuracy: coords.value.accuracy,
    updatedAt: Date.now()
  }).catch(() => {})
}
function dismissGeo () {
  showGeoPrompt.value = false
  markGeoAsked()
}

/* ------- Lifecycle ------- */
let unsubAuth = null
onMounted(async () => {
  unsubAuth = onAuthStateChanged(auth, async (u) => {
    myUid.value = u?.uid || ''
    await reloadAll()
    if (myUid.value && !alreadyAskedGeo()) {
      showGeoPrompt.value = true
    }
  })
  if (auth.currentUser?.uid) {
    myUid.value = auth.currentUser.uid
    await reloadAll()
    if (myUid.value && !alreadyAskedGeo()) {
      showGeoPrompt.value = true
    }
  }
  window.addEventListener('resize', handleResize)
})
onBeforeUnmount(() => {
  try { unsubAuth?.() } catch {}
  donationsChart?.destroy()
  bloodChart?.destroy()
  window.removeEventListener('resize', handleResize)
})
function handleResize() { donationsChart?.resize(); bloodChart?.resize() }
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --chart-line:       rgba(var(--ld-brand-rgb), .65);
  --chart-fill:       rgba(var(--ld-brand-rgb), .10);
  --chart-bar:        rgba(var(--ld-brand-rgb), .30);
  --chart-bar-border: rgba(var(--ld-brand-rgb), .55);
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px  rgba(220,53,69,.25);
  --kpi-icon-bg:     rgba(var(--ld-brand-rgb), .10);
  --kpi-icon-bg-h:   rgba(var(--ld-brand-rgb), .14);
  --kpi-icon-ring:   rgba(var(--ld-brand-rgb), .22);
  --kpi-label:       rgba(0,0,0,.55);
  --kpi-value:       #0f172a;
  --chart-min-h: 320px;
}

.hero-admin{ border: none; box-shadow: none; }
.hero-title{ font-family: 'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial; font-weight: 700; }

.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 16px;
  background: #fff;
  transition: box-shadow .2s ease, transform .2s ease;
}
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{
  border-bottom: 1px solid rgba(0,0,0,.05);
  padding: .875rem 1.1rem .25rem 1.1rem;
}
.card.elevated .card-body{ padding: 1rem 1.1rem 1.1rem 1.1rem; }
.card-title{ letter-spacing: .2px; }

.chart-card .card-body { min-height: var(--chart-min-h); }
.chart-canvas{ position: relative; height: 100%; }
.chart-empty{
  position: absolute; inset: 0; display: grid; place-items: center;
  font-size: .9rem; color: rgba(0,0,0,.55); z-index: 1; pointer-events: none;
}

:deep(.kpi){ position: relative; overflow: hidden; }
:deep(.kpi-accent){ height: 3px; width: 100%; background: var(--ld-brand); }

:deep(.kpi-label){ color: var(--kpi-label); letter-spacing: .2px; }
:deep(.kpi-value){
  color: var(--kpi-value);
  font-size: 1.6rem;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

:deep(.kpi-icon){
  position: absolute; top: 10px; right: 10px;
  width: 42px; height: 42px; border-radius: 12px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--kpi-icon-bg);
  border: 1px solid var(--kpi-icon-ring);
  color: var(--ld-brand);
  transition: transform .15s ease, background-color .15s ease, box-shadow .15s ease;
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.6);
}
:deep(.kpi-icon i){ font-size: 18px; line-height: 1; }
:deep(.kpi:hover .kpi-icon){
  transform: scale(1.05);
  background: var(--kpi-icon-bg-h);
}

.text-brand { color: var(--ld-brand) !important; }
.text-brand:hover { opacity: .85 !important; }

.table-modern{
  --row-pad-y: .85rem; --row-pad-x: .95rem;
  border-collapse: separate; border-spacing: 0;
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial;
}
.tb{ font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial; }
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
.badge-soft-success   { background: rgba(25,135,84,.12); color: #198754; }
.badge-soft-warning   { background: rgba(255,193,7,.18); color: #a07900; }
.badge-soft-secondary { background: rgba(108,117,125,.12); color: #6c757d; }
.badge-soft-muted     { background: rgba(0,0,0,.06); color: rgba(0,0,0,.55); }

.rank-badge{
  width: 28px; height: 28px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ld-brand); color: #fff; font-weight: 700; font-size: .8rem;
  border: 1px solid rgba(0,0,0,.06);
}

/* Modal layering like other dashboards */
.ld-modal{
  position: fixed; inset: 0; z-index: 2050;
  overflow-y: auto; pointer-events: auto;
}
.ld-modal .modal-dialog{ margin: 1.5rem auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }

/* a11y helper */
.visually-hidden { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); border: 0; }
</style>
