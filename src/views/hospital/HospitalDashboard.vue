<template>
  <div class="container-fluid py-4 brand-scope">
    <div class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom">
      <div>
        <h1 class="hero-title mb-1 text-dark">لوحة المستشفى</h1>
        <div class="small text-primary">إدارة طلبات الدم والمتبرعين والمواعيد</div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <select v-model="range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>
        <button class="btn btn-primary btn-sm" :disabled="loading" @click="reloadAll" title="تحديث البيانات">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }" aria-hidden="true"></i>
        </button>
        <RouterLink to="/dashboard/hospital/new" class="btn btn-primary btn-sm" @click.prevent="openAdd">
          <i class="fas fa-plus me-1"></i> طلب جديد
        </RouterLink>
        <RouterLink :to="{ name: 'HospitalManageRequests' }" class="btn btn-primary btn-sm">
          <i class="fas fa-clipboard-list me-1"></i> إدارة الطلبات
        </RouterLink>
      </div>
    </div>
    <div class="kpi-grid mb-4">
      <KPIStat icon="fa-clipboard-list" label="الطلبات النشطة" :value="kpi.activeRequests" />
      <KPIStat icon="fa-percent" label="متوسط الإنجاز" :value="kpi.avgFulfillmentPct + '%'" />
      <KPIStat icon="fa-calendar-check" label="المواعيد" :value="kpi.scheduledAppts" />
      <KPIStat icon="fa-heart" label="التبرعات المكتملة" :value="kpi.completedDonations" />
      <KPIStat icon="fa-bell" label="تنبيهات غير مقروءة" :value="kpi.unreadNotifications" />
    </div>
    <div class="row g-3 mb-4">
      <div class="col-12 col-lg-7">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">الطلبات عبر الوقت</h6>
            <small class="text-primary">{{ chartSubtitle }}</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="!requestsSeries.data.some(n => n > 0)" class="chart-empty">لا توجد بيانات في النطاق المحدد</div>
            <div class="chart-canvas">
              <canvas ref="requestsLineRef" height="120"></canvas>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">حالة التبرعات</h6>
            <small class="text-primary">{{ chartSubtitle }}</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="donationStatusTotals.total === 0" class="chart-empty">لا توجد بيانات في النطاق المحدد</div>
            <div class="chart-canvas">
              <canvas ref="donationBarRef" height="120"></canvas>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TABLES -->
    <div class="row g-3">
      <!-- Active Requests -->
      <div class="col-12 col-xl-7">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">الطلبات النشطة</h6>
            <RouterLink :to="{ name: 'HospitalManageRequests' }" class="small text-brand">عرض الكل</RouterLink>
          </div>
          <div class="card-body p-0">
            <div v-if="activeRequests.length === 0" class="p-3 text-muted small">لا توجد طلبات نشطة ضمن هذا النطاق.</div>
            <div v-else class="table-responsive">
              <table class="table table-modern mb-0">
                <thead>
                  <tr>
                    <th>الدم</th>
                    <th>الكمية</th>
                    <th>الاستعجال</th>
                    <th>الإنجاز</th>
                    <th class="text-end">تاريخ الإنشاء</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in activeRequests" :key="r._key">
                    <td><span class="badge badge-soft-brand">{{ r.bloodType || '—' }}</span></td>
                    <td>
                      {{ r.quantity ?? '—' }}
                      <small class="text-muted">{{ pluralizeBags(r.quantity) }}</small>
                    </td>
                    <td>
                      <span class="badge text-primary" :class="urgencyBadgeBg(r.urgency)">
                        {{ urgencyLabel(r.urgency) }}
                      </span>
                    </td>
                    <td style="min-width: 200px;">
                      <div class="d-flex align-items-center gap-2">
                        <div class="progress flex-grow-1" style="height: 8px;">
                          <div
                            class="progress-bar bg-brand"
                            role="progressbar"
                            :style="{ width: requestFulfillmentPct(r) + '%' }"
                            :aria-valuenow="requestFulfillmentPct(r)"
                            aria-valuemin="0"
                            aria-valuemax="100"
                          ></div>
                        </div>
                        <small class="text-muted">{{ r.fulfilledUnits || 0 }}/{{ r.quantity || 0 }}</small>
                      </div>
                      <small
                        class="text-muted d-inline-block mt-1"
                        v-if="(r.fulfilledUnits || 0) > 0 && (r.fulfilledUnits || 0) < (r.quantity || 0)"
                      >
                        الحالة: <span class="text-warning fw-semibold">جزئي</span>
                      </small>
                    </td>
                    <td class="text-end"><small class="text-muted">{{ dt(r.createdAt) }}</small></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Upcoming Appointments -->
      <div class="col-12 col-xl-5">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">المواعيد القادمة</h6>
            <RouterLink :to="{ name: 'HospitalRequests' }" class="small text-brand">لوحة الطلبات</RouterLink>
          </div>
          <div class="card-body p-0">
            <ul class="list-group list-group-flush" v-if="upcomingAppts.length">
              <li
                v-for="a in upcomingAppts"
                :key="a._key"
                class="list-group-item list-modern d-flex align-items-center justify-content-between"
              >
                <div class="me-2 text-truncate">
                  <div class="small text-muted">المتبرع</div>
                  <div class="fw-semibold text-truncate">{{ donorName(a.donorUid) || '—' }}</div>
                </div>
                <div class="text-end">
                  <div class="small text-muted">الموعد</div>
                  <div class="fw-semibold">{{ when(a.scheduledTime || a.scheduledAt) }}</div>
                </div>
              </li>
            </ul>
            <div v-else class="p-3 text-muted small">لا توجد مواعيد ضمن هذا النطاق.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- GEO PROMPT -->
    <div
      v-if="showGeoPrompt"
      class="modal fade show d-block brand-modal ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="dismissGeo"
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="modal-header border-0 pb-0">
            <div class="brand-icon-wrap" aria-hidden="true">
              <i class="fas fa-location-arrow "></i>
            </div>
            <h6 class="modal-title fw-bold ms-2">تفعيل الموقع لتحسين المطابقة؟</h6>
            <button type="button" class="btn brand-close ms-auto" @click="dismissGeo" aria-label="إغلاق">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="modal-body pt-2">
            <p class="mb-2">
              يمكننا استخدام موقع المتصفح لمطابقة المتبرعين القريبين وتقدير وقت الوصول.
            </p>
            <ul class="small mb-3">
              <li>يُستخدم فقط لتحسين المطابقة وجدولة المواعيد.</li>
              <li>يمكنك تعطيله في أي وقت من المتصفح.</li>
            </ul>

            <div v-if="geoError" class="alert alert-danger py-2 small mb-2">{{ geoError }}</div>

            <div v-if="coords" class="alert alert-success py-2 small mb-0">
              تم التقاط الموقع:
              <strong>{{ coords.lat }}, {{ coords.lng }}</strong>
              <span v-if="coords.accuracy"> (±{{ coords.accuracy }}m)</span>.
              <a :href="mapsHref" target="_blank" rel="noopener" class="ms-1">فتح في خرائط Google</a>
            </div>
          </div>
          <div class="modal-footer border-0 pt-0 gap-2">
            <button class="btn btn-secondary" @click="dismissGeo">ليس الآن</button>
            <button class="btn btn-primary brand-cta" :disabled="geoBusy" @click="askGeo">
              <span v-if="!geoBusy"><i class="fas fa-location-arrow me-2"></i>استخدام موقعي</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                جارٍ تحديد الموقع... <i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="showGeoPrompt" class="modal-backdrop fade show ld-backdrop"></div>

    <!-- ADD REQUEST (REUSABLE COMPONENT) -->
    <AddRequestModal
      v-model:show="showAdd"
      :hospital="myHospital"
      :users="raw.users"
      :donors="raw.donors"
      :default-radius-km="myHospital?.settings?.notifyRadiusKm || 50"
      :my-uid="myUid"
      @saved="onAddSaved"
      @error="onAddError"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, h, defineComponent } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import Chart from 'chart.js/auto'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, set } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'
import AddRequestModal from '@/components/AddRequestModal.vue'

const toast = useToast()

/* KPI card */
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

/* ---------- State ---------- */
const loading = ref(false)
const range   = ref('30')
const showAdd = ref(false)
const myUid   = ref('')

const raw = reactive({
  users: [], donors: [], hospitals: [], requests: [], donations: [], notifications: []
})

/* ---------- Helpers ---------- */
const toList = (v) => !v ? [] : (Array.isArray(v) ? v.filter(Boolean).map((x,i)=>({_key:String(x.key??i),...x})) : Object.keys(v).map(k=>({_key:k,...v[k]})))
const dt = (ts) => (ts ? new Date(ts).toLocaleString('ar') : '—')
const inRange = (ts, start) => (!start || !ts ? true : Number(ts) >= start)
const getTime = (v) => (v||v===0) ? (typeof v==='number' ? v : (isNaN(+new Date(v)) ? undefined : +new Date(v))) : undefined
const when = (v) => { const ms=getTime(v); if(!ms) return '—'; return new Date(ms).toLocaleString('ar',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) }
const donorName = (uid) => raw.users.find(u=>String(u._key)===String(uid))?.userName || 'متبرع'
const urgencyBadgeBg = (u) => (/high/i.test(u||''))?'badge-urgency-high':(/medium/i.test(u||''))?'badge-urgency-medium':(/low/i.test(u||''))?'badge-urgency-low':'badge-soft-muted'
const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')
const urgencyLabel = (u) => {
  const s = String(u || '').toLowerCase()
  if (s.includes('high')) return 'عالية'
  if (s.includes('medium')) return 'متوسطة'
  if (s.includes('low')) return 'منخفضة'
  return '—'
}

/* ---------- My hospital ---------- */
const myHospital = computed(() => raw.hospitals.find(h => String(h.userUid) === String(myUid.value)))
const myHospitalId = computed(() => myHospital.value?._key || myHospital.value?.key || null)

/* ---------- Range ---------- */
const startMs = computed(() => {
  if (range.value==='all') return 0
  const days = parseInt(range.value, 10)
  const d = new Date(); d.setDate(d.getDate()-days)
  return +d
})
const chartSubtitle = computed(() => (range.value==='all' ? 'كل الوقت' : `آخر ${range.value} يومًا`))

/* ---------- Requests & Donations ---------- */
function normalizeRequest (r) {
  const q  = Number(r.quantity || 1)
  const fu = Number(r.fulfilledUnits || r.fulfilled || 0)
  const rawS = String(r.status || '').toUpperCase()
  let status = 'ACTIVE'
  if (/CANCEL|CLOSE/.test(rawS)) status='CANCELED'
  else if (/COMPLETE|FULFILL/.test(rawS)) status='COMPLETED'
  else if (fu>0 && fu<q) status='PARTIAL'
  return { ...r, quantity:q, fulfilledUnits:fu, status }
}
function normalizeDonation (d) {
  const s = String(d.status||'').toUpperCase()
  const scheduledTime = d.scheduledTime || d.scheduled_at || d.scheduledAt || null
  const units = Number(d.units || d.quantity || 1)
  return {
    ...d,
    status: /CANCEL/.test(s) ? 'CANCELED' : /COMPLETE|FULFILL/.test(s) ? 'COMPLETED' : /SCHEDULE/.test(s) ? 'SCHEDULED' : 'PENDING',
    units, scheduledTime
  }
}

const myRequests = computed(() => raw.requests.filter(r => String(r.hospitalId)===String(myHospitalId.value)).map(normalizeRequest))
const activeRequests = computed(() => myRequests.value.filter(r => /ACTIVE|PARTIAL|OPEN/i.test(r.status||'')).filter(r => inRange(getTime(r.createdAt), startMs.value)))
const myDonations = computed(() => {
  const ids = new Set(myRequests.value.map(r=>String(r._key)))
  return raw.donations.filter(d=>ids.has(String(d.requestId))).map(normalizeDonation)
})
const donationsSorted = computed(() => (Array.isArray(myDonations.value)?myDonations.value:[])
  .filter(d => inRange(getTime(d.scheduledTime||d.scheduledAt)||getTime(d.createdAt), startMs.value))
  .sort((a,b)=>(getTime(a.scheduledTime||a.scheduledAt)||0)-(getTime(b.scheduledTime||b.scheduledAt)||0)))
const upcomingAppts = computed(() => donationsSorted.value.filter(d => /SCHEDULED|PENDING/i.test(d.status||'')))

/* ---------- KPIs ---------- */
const requestFulfillmentPct = (r)=>{ const q=Number(r.quantity||0), fu=Number(r.fulfilledUnits||0); return !q?0:Math.min(100,Math.round((fu/q)*100)) }
const kpi = computed(() => {
  const actives = activeRequests.value
  let avg = 0
  if (actives.length) {
    const sumPct = actives.reduce((acc, r) => acc + requestFulfillmentPct(r), 0)
    avg = Math.round(sumPct / actives.length)
  }
  const inR = (d) => inRange(getTime(d.scheduledTime||d.scheduledAt)||getTime(d.createdAt), startMs.value)
  const scheduledAppts     = myDonations.value.filter(d => /SCHEDULED|PENDING/i.test(d.status||'') && inR(d)).length
  const completedDonations = myDonations.value.filter(d => /COMPLETED|FULFILLED/i.test(d.status||'') && inR(d)).length
  const unreadNotifications = raw.notifications.filter(n =>
    String(n.userUid)===String(myUid.value) &&
    String(n.status||'').toLowerCase()!=='read' &&
    inRange(getTime(n.sentAt)||getTime(n.createdAt), startMs.value)
  ).length
  return { activeRequests: actives.length, avgFulfillmentPct: avg, scheduledAppts, completedDonations, unreadNotifications }
})

/* ---------- Charts ---------- */
function daysArray(start, end){
  const arr=[]; const d=new Date(start||Date.now()); d.setHours(0,0,0,0)
  while(+d<=end){arr.push(new Date(+d)); d.setDate(d.getDate()+1)}
  return arr
}
const requestsSeries = computed(() => {
  const now=Date.now()
  const times = myRequests.value.map(r=>getTime(r.createdAt)).filter(Boolean)
  const earliest = times.length ? Math.min(...times) : now
  const start = startMs.value || earliest
  let labels = daysArray(start, now).map(d=>d.toLocaleDateString('ar'))
  if (!labels.length) labels = [new Date(now).toLocaleDateString('ar')]
  const counts = new Array(labels.length).fill(0)
  for (const r of myRequests.value){
    const ts=getTime(r.createdAt)
    if (!ts || !inRange(ts,startMs.value)) continue
    const idx=labels.indexOf(new Date(ts).toLocaleDateString('ar'))
    if (idx>=0) counts[idx]++
  }
  return { labels, data: counts }
})
const donationStatusTotals = computed(() => {
  const buckets={Scheduled:0, Completed:0, Canceled:0}
  for (const d of myDonations.value){
    const ts=getTime(d.scheduledTime||d.scheduledAt)||getTime(d.createdAt)
    if (!inRange(ts,startMs.value)) continue
    const s=(d.status||'').toUpperCase()
    if (s.includes('COMPLETED')||s.includes('FULFILLED')) buckets.Completed++
    else if (s.includes('CANCEL')) buckets.Canceled++
    else buckets.Scheduled++
  }
  return { ...buckets, total: buckets.Scheduled+buckets.Completed+buckets.Canceled }
})

const requestsLineRef=ref(null), donationBarRef=ref(null)
let requestsChart=null, donationChart=null
function buildCharts(){
  try {
    if (!requestsLineRef.value || !donationBarRef.value) return
    try { requestsChart?.destroy() } catch {}
    try { donationChart?.destroy() } catch {}

    const scope=document.querySelector('.brand-scope')
    const LINE=getComputedStyle(scope)?.getPropertyValue('--chart-line')?.trim()
    const FILL=getComputedStyle(scope)?.getPropertyValue('--chart-fill')?.trim()
    const BAR=getComputedStyle(scope)?.getPropertyValue('--chart-bar')?.trim()
    const BAR_BORDER=getComputedStyle(scope)?.getPropertyValue('--chart-bar-border')?.trim()
    const GRID='rgba(0,0,0,.06)', TICK='#343a40'

    requestsChart=new Chart(requestsLineRef.value,{
      type:'line',
      data:{labels:requestsSeries.value.labels,datasets:[{label:'الطلبات',data:requestsSeries.value.data,fill:true,borderColor:LINE,backgroundColor:FILL,borderWidth:1,pointBackgroundColor:LINE,pointBorderColor:'#fff',pointRadius:2,pointHoverRadius:4,tension:.35}]},
      options:{
        responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
        scales:{
          x:{grid:{display:false},ticks:{color:TICK}},
          y:{beginAtZero:true,grid:{color:GRID},ticks:{color:TICK, precision:0, stepSize:1}}
        }
      }
    })

    const ds=donationStatusTotals.value
    donationChart=new Chart(donationBarRef.value,{
      type:'bar',
      data:{labels:['مجدولة','مكتملة','ملغية'],datasets:[{label:'التبرعات',data:[ds.Scheduled,ds.Completed,ds.Canceled],backgroundColor:BAR,borderColor:BAR_BORDER,borderWidth:1}]},
      options:{
        responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
        scales:{
          x:{grid:{display:false},ticks:{color:TICK}},
          y:{beginAtZero:true,grid:{color:GRID},ticks:{color:TICK, precision:0, stepSize:1}}
        }
      }
    })
  } catch (e) {
    console.error('[charts] build failed', e)
  }
}

/* re-render charts when range/data changes */
watch(range, () => requestAnimationFrame(buildCharts))
watch([myRequests, myDonations, startMs], () => requestAnimationFrame(buildCharts))

/* ---------- Geo prompt ---------- */
const showGeoPrompt = ref(false)
const geoBusy = ref(false)
const geoError = ref('')
const coords = ref(null)
const mapsHref = computed(() => coords.value ? `https://maps.google.com/?q=${coords.value.lat},${coords.value.lng}` : '#')

function askGeo(){
  geoError.value=''; geoBusy.value=true
  try {
    if (!('geolocation' in navigator)) { geoBusy.value=false; geoError.value='تحديد الموقع غير مدعوم على هذا الجهاز.'; return }
    navigator.geolocation.getCurrentPosition(
      pos => {
        try {
          const { latitude, longitude, accuracy } = pos.coords
          coords.value = { lat:+latitude.toFixed(6), lng:+longitude.toFixed(6), accuracy:Math.round(accuracy||0) }
          geoBusy.value=false
          trySaveHospitalLocation()
          showGeoPrompt.value=false
        } catch (e) {
          geoBusy.value=false
          console.error('[geo] success handler failed', e)
        }
      },
      err => {
        geoBusy.value=false
        geoError.value = err.code===1 ? 'تم رفض الإذن. يمكنك السماح بالموقع من إعدادات المتصفح ثم المحاولة مجددًا.'
          : err.code===2 ? 'الموقع غير متاح. تحقق من الاتصال أو GPS.'
          : 'انتهت مهلة محاولة تحديد الموقع.'
        console.error('[geo] getCurrentPosition error', err)
      },
      { enableHighAccuracy:true, timeout:10000, maximumAge:30000 }
    )
  } catch (e) {
    geoBusy.value=false
    geoError.value='فشل طلب تحديد الموقع.'
    console.error('[geo] askGeo failed', e)
  }
}
function trySaveHospitalLocation(){
  try {
    if (!myHospitalId.value || !coords.value) return
    set(rtdbRef(db, `hospitals/${myHospitalId.value}/location`), {
      lat: coords.value.lat, lng: coords.value.lng, accuracy: coords.value.accuracy, updatedAt: Date.now()
    }).catch(e => console.error('[geo] save location failed', e))
  } catch (e) {
    console.error('[geo] trySaveHospitalLocation failed', e)
  }
}
function dismissGeo(){ showGeoPrompt.value=false }

/* ---------- Data load ---------- */
async function reloadAll(){
  loading.value = true
  try {
    await withSpinner(async () => {
      const [u, dnr, hosp, req, don, noti] = await Promise.all([
        get(rtdbRef(db, 'users')),
        get(rtdbRef(db, 'donors')),
        get(rtdbRef(db, 'hospitals')),
        get(rtdbRef(db, 'bloodRequests')),
        get(rtdbRef(db, 'donations')),
        get(rtdbRef(db, 'notifications'))
      ])
      raw.users         = toList(u.val())
      raw.donors        = toList(dnr.val())
      raw.hospitals     = toList(hosp.val())
      raw.requests      = toList(req.val())
      raw.donations     = toList(don.val())
      raw.notifications = toList(noti.val())
    })
  } catch (e) {
    console.error('[reloadAll] failed', e)
  } finally {
    loading.value=false
    requestAnimationFrame(buildCharts)
  }
}

/* ---------- Lifecycle ---------- */
let unsubAuth=null
onMounted(async () => {
  try {
    unsubAuth = onAuthStateChanged(auth, async (u) => {
      try {
        myUid.value = u?.uid || ''
        await reloadAll()
        if (myHospitalId.value && !myHospital.value?.location) showGeoPrompt.value = true
      } catch (e) {
        console.error('[auth] onAuthStateChanged handler failed', e)
      }
    })
    if (auth.currentUser?.uid) {
      myUid.value = auth.currentUser.uid
      await reloadAll()
      if (myHospitalId.value && !myHospital.value?.location) showGeoPrompt.value = true
    }
    window.addEventListener('resize', handleResize)
  } catch (e) {
    console.error('[mounted] failed', e)
  }
})
onBeforeUnmount(() => {
  try { unsubAuth?.() } catch (e) { console.error('[beforeUnmount] unsubAuth', e) }
  try { requestsChart?.destroy() } catch (e) { console.error('[beforeUnmount] destroy line', e) }
  try { donationChart?.destroy() } catch (e) { console.error('[beforeUnmount] destroy bar', e) }
  try { window.removeEventListener('resize', handleResize) } catch (e) { console.error('[beforeUnmount] remove listener', e) }
})
function handleResize(){ try { requestsChart?.resize(); donationChart?.resize() } catch (e) { console.error('[resize] failed', e) } }
function openAdd(){ showAdd.value = true }
function onAddSaved({ request, matches, emailed, emailReport }){
  try {
    if (Number(matches) === 0) {
      toast.success('تم نشر الطلب. لا يوجد متبرعون مطابقون.')
    } else if (emailed === matches) {
      toast.success(`تم نشر الطلب. المطابقون: ${matches}، رسائل البريد المرسلة: ${emailed}.`)
    } else if (emailReport && emailReport.initOk === false) {
      toast.error('تم نشر الطلب، لكن خدمة البريد غير مهيأة ولم يتم إرسال رسائل للمتبرعين.')
      console.error('[Email Report] init failed or not configured:', emailReport)
    } else {
      const failCount = emailReport?.failures?.length || (matches - emailed)
      toast.warning(`تم نشر الطلب. المطابقون: ${matches}. رسائل البريد المرسلة: ${emailed}. الإخفاقات: ${failCount}.`)
      console.warn('[Email Report] details:', emailReport)
    }
    reloadAll()
  } catch (e) {
    console.error('[onAddSaved] failed', e)
  }
}
function onAddError(msg){
  console.error('[onAddError]', msg)
  toast.error(msg || 'تعذر نشر الطلب.')
}
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --chart-line: rgba(var(--ld-brand-rgb), .65);
  --chart-fill: rgba(var(--ld-brand-rgb), .10);
  --chart-bar: rgba(var(--ld-brand-rgb), .30);
  --chart-bar-border: rgba(var(--ld-brand-rgb), .55);
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px rgba(220,53,69,.25);
  --kpi-icon-bg: rgba(var(--ld-brand-rgb), .10);
  --kpi-icon-bg-h: rgba(var(--ld-brand-rgb), .14);
  --kpi-icon-ring: rgba(var(--ld-brand-rgb), .22);
  --kpi-label: rgba(0,0,0,.55);
  --kpi-value: #0f172a;
  --chart-min-h: 320px;
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}

/* HERO */
.hero-admin{
  border: none;
  box-shadow: none;
}
.hero-title{
  font-family: 'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial;
  font-weight: 700;
}

/* KPI grid */
.kpi-grid{
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: .75rem;
}

/* Cards */
.brand-shadow {
  box-shadow: var(--ld-shadow-1), var(--ld-shadow-2);
}
.card.elevated{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 16px;
  background: #fff;
  transition: box-shadow .2s ease, transform .2s ease;
}
.card.elevated:hover{
  transform: translateY(-1px);
  box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20);
}
.card.elevated .card-header{
  border-bottom: 1px solid rgba(0,0,0,.05);
  padding: .875rem 1.1rem .25rem 1.1rem;
}
.card.elevated .card-body{
  padding: 1rem 1.1rem 1.1rem 1.1rem;
}
.card-title{
  letter-spacing: .2px;
}

/* Charts */
.chart-card .card-body {
  min-height: var(--chart-min-h);
}
.chart-canvas{
  position: relative;
  height: 100%;
}
.chart-empty{
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: .9rem;
  color: rgba(0,0,0,.55);
  z-index: 1;
  pointer-events: none;
}

/* KPI (deep selectors into child component) */
::v-deep(.kpi){
  position: relative;
  overflow: hidden;
}
::v-deep(.kpi .kpi-accent){
  height: 3px;
  width: 100%;
  background: var(--ld-brand);
}
::v-deep(.kpi .kpi-label){
  color: var(--kpi-label);
  letter-spacing: .2px;
}
::v-deep(.kpi .kpi-value){
  color: var(--kpi-value);
  font-size: 1.6rem;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
::v-deep(.kpi .kpi-icon){
  position: absolute;
  top: 10px;
  right: 10px;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--kpi-icon-bg);
  border: 1px solid var(--kpi-icon-ring);
  color: var(--ld-brand);
  transition: transform .15s ease, background-color .15s ease, box-shadow .15s ease;
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.6);
}
::v-deep(.kpi .kpi-icon i){
  font-size: 18px;
  line-height: 1;
}
::v-deep(.kpi:hover .kpi-icon){
  transform: scale(1.05);
  background: var(--kpi-icon-bg-h);
}

/* Tables */
.table-modern{
  --row-pad-y: .85rem;
  --row-pad-x: .95rem;
  border-collapse: separate;
  border-spacing: 0;
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}
.table-modern thead th{
  position: sticky;
  top: 0;
  background: #fff;
  color: var(--ld-brand);
  border-bottom: 1px solid rgba(0,0,0,.06) !important;
  padding: var(--row-pad-y) var(--row-pad-x);
  font-weight: 700;
}
.table-modern tbody td{
  color: #212529;
  padding: var(--row-pad-y) var(--row-pad-x);
  vertical-align: middle;
  border-top: 1px solid rgba(0,0,0,.04);
}
.table-modern tbody tr:hover{
  background: rgba(var(--ld-brand-rgb), .08);
}
.list-modern{
  padding: .85rem 1rem;
}

/* Progress bar color */
.progress .bg-brand{
  background-color: rgba(var(--ld-brand-rgb), .85) !important;
}

/* Badges */
.badge-soft-brand {
  background: rgba(var(--ld-brand-rgb), .12);
  color: var(--ld-brand);
}
.badge-soft-success {
  background: rgba(25,135,84,.12);
  color: #198754;
}
.badge-soft-warning {
  background: rgba(255,193,7,.18);
  color: #a07900;
}
.badge-soft-secondary {
  background: rgba(108,117,125,.12);
  color: #6c757d;
}
.badge-soft-danger {
  background: rgba(220,53,69,.12);
  color: #dc3545;
}
.badge-soft-muted {
  background: rgba(0,0,0,.06);
  color: rgba(0,0,0,.55);
}

/* urgency badge backgrounds */
.badge-urgency-high { background: rgba(220,53,69,.14); }
.badge-urgency-medium { background: rgba(255,193,7,.18); }
.badge-urgency-low { background: rgba(108,117,125,.14); }

.text-brand { color: var(--ld-brand) !important; }

/* Modals */
.brand-modal .modal-content{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 16px;
  background: #fff;
}
.brand-modal .brand-accent{
  height: 3px;
  width: 100%;
  background: var(--ld-brand);
  border-top-left-radius: 16px;
  border-top-right-radius: 16px;
}
.brand-modal .modal-header{ padding: 1rem 1rem .25rem 1rem; }
.brand-modal .modal-body{ padding: .5rem 1rem 1rem 1rem; }
.brand-modal .modal-footer{ padding: 0 1rem 1rem 1rem; }
.brand-modal .brand-icon-wrap{
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ld-brand);
  background: rgba(var(--ld-brand-rgb), .10);
  border: 1px solid rgba(var(--ld-brand-rgb), .25);
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.7);
}
.brand-modal .brand-icon-wrap.success{
  color:#198754;
  background:rgba(25,135,84,.12);
  border-color:rgba(25,135,84,.25);
}
.brand-modal .brand-icon-wrap.danger {
  color:#dc3545;
  background:rgba(220,53,69,.12);
  border-color:rgba(220,53,69,.25);
}
.brand-modal .brand-cta{
  padding-inline: 1rem;
  border-radius: 10px;
}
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
.brand-close:hover{
  background:#f8f9fa;
  color:#343a40;
}
.modal-dialog-zoom{
  transform: scale(.96);
  transition: transform .16s ease-out;
}
.modal.fade.show .modal-dialog-zoom{
  transform: scale(1);
}

/* Layering */
.ld-modal{
  position: fixed;
  inset: 0;
  z-index: 2050;
  overflow-y: auto;
  pointer-events: auto;
}
.ld-modal .modal-dialog{
  margin: 1.5rem auto;
  pointer-events: auto;
}
.ld-backdrop{ z-index: 2040; }
</style>
