<template>
  <div class="container-fluid py-4 brand-scope">
    <div
      v-if="requireGeo"
      class="modal fade show d-block ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="geoTitle"
      @click.self.prevent
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="brand-accent"></div>
          <div class="modal-header border-0 pb-0 align-items-center">
            <div class="brand-icon-wrap"><i class="fas fa-location-arrow"></i></div>
            <h6 id="geoTitle" class="modal-title fw-bold ms-2">فعّل الموقع للمتابعة</h6>
          </div>
          <div class="modal-body pt-2">
            <p class="mb-2">نحتاج إلى موقع جهازك للعثور على الطلبات القريبة وتنظيم مواعيد التبرع بكفاءة.</p>
            <ul class="small mb-3">
              <li>يُستخدم الموقع فقط للمطابقة وجدولة المواعيد.</li>
              <li>يمكنك إلغاء الإذن في أي وقت من إعدادات المتصفح.</li>
            </ul>
            <div v-if="geoError" class="alert alert-danger py-2 small mb-2">{{ geoError }}</div>
            <div v-if="coords" class="alert alert-success py-2 small mb-0">
              تم التقاط الموقع:
              <strong>{{ coords.lat }}, {{ coords.lng }}</strong>
              <span v-if="coords.accuracy"> (±{{ coords.accuracy }}m)</span>.
              <a :href="mapsHref" target="_blank" rel="noopener" class="ms-1">فتح في خرائط Google</a>
            </div>
            <div v-if="geoUnsupported" class="alert alert-warning py-2 small mt-2 mb-0">
              جهازك أو متصفحك لا يدعم تحديد الموقع. يمكنك المتابعة بدون الموقع.
            </div>
          </div>
          <div class="modal-footer border-0 pt-0 gap-2">
            <button
              v-if="!geoUnsupported"
              class="btn btn-primary"
              :disabled="geoBusy"
              @click="requestLocation"
            >
              <span v-if="!geoBusy"><i class="fas fa-location-crosshairs me-2"></i>استخدام موقعي</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                جارٍ تحديد الموقع... <i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
            <button v-else class="btn btn-secondary" @click="continueWithoutGeo">
              المتابعة بدون الموقع
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="requireGeo" class="modal-backdrop fade show ld-backdrop"></div>

    <div class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom">
      <div>
        <h1 class="hero-title mb-1 text-dark">لوحة المتبرع</h1>
        <div class="small text-primary">
          مرحبًا، <span class="user-name-pill">{{ profile?.userName || 'متبرع' }}</span>
          - تابع الطلبات والردود والمواعيد
        </div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <select v-model="range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>

        <RouterLink class="btn btn-primary btn-sm" to="/dashboard/donor/requests">
          <i class="fas fa-search me-1"></i> البحث عن طلبات
        </RouterLink>
        <RouterLink class="btn btn-primary btn-sm" to="/dashboard/donor/appointments">
          <i class="fas fa-calendar-check me-1"></i> إدارة المواعيد
        </RouterLink>
      </div>
    </div>

    <div class="kpi-grid mb-4">
      <KPIStat icon="fa-bell"              label="المطابقات"        :value="kpi.matches" />
      <KPIStat icon="fa-calendar-check"     label="المواعيد القادمة" :value="kpi.upcoming" />
      <KPIStat icon="fa-heart"              label="المكتملة"         :value="kpi.completed" />
      <KPIStat icon="fa-check-double"       label="الردود"           :value="kpi.responses" />
      <KPIStat icon="fa-envelope-open-text" label="تنبيهات غير مقروءة" :value="kpi.unread" />
      <KPIStat icon="fa-heartbeat"          label="الأهلية"          :value="eligibilityLabel" />
    </div>

    <div class="row g-3 mb-4">
      <div class="col-12 col-lg-7">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">تبرعاتي عبر الوقت</h6>
            <small class="text-primary">{{ chartSubtitle }}</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="!donationSeries.data.some(n => n > 0)" class="chart-empty">لا توجد بيانات في النطاق المحدد</div>
            <div class="chart-canvas"><canvas ref="donLineRef" height="120"></canvas></div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card elevated brand-shadow chart-card h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-0">
            <h6 class="m-0 fw-semibold card-title text-dark">ردودي</h6>
            <small class="text-primary">{{ responses.total }} إجمالي</small>
          </div>
          <div class="card-body pt-2 position-relative">
            <div v-if="responses.total===0" class="chart-empty">لا توجد ردود بعد</div>
            <div class="chart-canvas"><canvas ref="respBarRef" height="120"></canvas></div>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-12">
        <div class="card elevated brand-shadow">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">الطلبات المطابقة</h6>
            <RouterLink to="/dashboard/donor/requests" class="small text-brand">عرض الكل</RouterLink>
          </div>
          <div class="card-body p-0">
            <div v-if="matchingRequests.length===0" class="p-3 text-muted small">
              لا توجد طلبات نشطة تطابق فصيلة دمك ({{ myBlood || '—' }}) ضمن هذا النطاق.
            </div>

            <div class="table-responsive" v-else>
              <table class="table table-modern mb-0">
                <thead>
                  <tr>
                    <th>المستشفى</th>
                    <th>الدم</th>
                    <th>الوحدات</th>
                    <th>الاستعجال</th>
                    <th>تاريخ الإنشاء</th>
                    <th class="text-end">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in matchingRequests" :key="r._key">
                    <td class="text-truncate" style="max-width:260px">{{ hospitalName(r.hospitalUid || r.hospitalId) }}</td>
                    <td><span class="badge badge-soft-brand">{{ r.bloodType }}</span></td>
                    <td>{{ r.quantity ?? 1 }} <small class="text-muted">{{ pluralizeBags(r.quantity) }}</small></td>
                    <td>
                      <span class="badge text-primary" :class="urgencyBadgeBg(r.urgency)">{{ urgencyLabel(r.urgency) }}</span>
                    </td>
                    <td><small class="text-muted">{{ dt(r.createdAt) }}</small></td>
                    <td class="text-end">
                      <div class="btn-group btn-group-sm" role="group">
                        <button class="btn btn-outline-success" @click="openRespond(r,'Accepted')" :disabled="busyRespond===r._key"><i class="fas fa-check me-1"></i> قبول</button>
                        <button class="btn btn-outline-danger"  @click="openRespond(r,'Declined')" :disabled="busyRespond===r._key"><i class="fas fa-times me-1"></i> رفض</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="matchingRequests.length>0" class="p-2 border-top small text-muted">
              عند القبول سيتم تسجيل ردك وإنشاء موعد بانتظار أن يحدده المستشفى.
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">الموعد القادم</h6>
            <RouterLink to="/dashboard/donor/appointments" class="small text-brand">إدارة</RouterLink>
          </div>
          <div class="card-body">
            <template v-if="nextAppt">
              <div class="d-flex align-items-start gap-3">
                <div class="appt-dot mt-1"></div>
                <div class="min-w-0">
                  <div class="fw-semibold">{{ hospitalName(nextAppt.hospitalUid || nextAppt.hospitalId) || 'مستشفى' }}</div>
                  <div class="text-muted small" v-if="nextAppt.scheduledTime">{{ apptWhen(nextAppt.scheduledTime) }}</div>
                  <div class="text-muted small" v-else>بانتظار أن يقترح المستشفى وقتًا</div>
                  <div class="mt-2">
                    <span
                      class="badge"
                      :class="{
                        'badge-soft-secondary': (nextAppt.status||'').toLowerCase()==='scheduled',
                        'badge-soft-warning':   (nextAppt.status||'').toLowerCase()==='pending'
                      }"
                    >الحالة: {{ donationStatusLabel(nextAppt.status || 'Pending') }}</span>
                  </div>

                  <!-- ✅ donor requests to change appointment -> notify hospital -->
                  <div class="mt-3 d-flex flex-wrap gap-2">
                    <button
                      class="btn btn-outline-primary btn-sm"
                      :disabled="!nextAppt.scheduledTime || rescheduleBusy"
                      @click="openReschedule(nextAppt)"
                      title="طلب تغيير وقت الموعد"
                    >
                      <i class="fas fa-clock me-1"></i> طلب تغيير
                    </button>
                    <small v-if="!nextAppt.scheduledTime" class="text-muted">
                      يمكنك طلب التغيير بعد أن يقترح المستشفى وقتًا.
                    </small>
                  </div>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="text-muted small">لا يوجد موعد مجدول بعد.</div>
            </template>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-7">
        <div class="card elevated brand-shadow h-100">
          <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
            <h6 class="m-0 fw-semibold card-title text-dark">آخر التبرعات</h6>
            <RouterLink to="/dashboard/donor/donations" class="small text-brand">عرض السجل</RouterLink>
          </div>
          <div class="card-body p-0">
            <div v-if="recentDonations.length===0" class="p-3 text-muted small">لا توجد تبرعات مسجلة ضمن هذا النطاق.</div>
            <div v-else class="table-responsive">
              <table class="table table-modern mb-0">
                <thead><tr><th>التاريخ</th><th>المستشفى</th><th>الحالة</th></tr></thead>
                <tbody>
                  <tr v-for="d in recentDonations" :key="d._key">
                    <td><small class="text-muted">{{ d.scheduledTime ? apptWhen(d.scheduledTime) : '—' }}</small></td>
                    <td class="text-truncate" style="max-width:260px">{{ hospitalName(d.hospitalUid || d.hospitalId) }}</td>
                    <td>
                      <span class="badge"
                        :class="{
                          'badge-soft-success':   (d.status||'').toLowerCase()==='completed',
                          'badge-soft-secondary': (d.status||'').toLowerCase()==='scheduled',
                          'badge-soft-warning':   (d.status||'').toLowerCase()==='pending',
                          'badge-soft-muted':     (d.status||'').toLowerCase()==='canceled'
                        }"
                      >{{ donationStatusLabel(d.status) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ConfirmRespondModal
      v-model:show="modals.respond.show"
      :request="modals.respond.req"
      :decision="modals.respond.decision"
      :hospital-name="hospitalName(modals.respond.req?.hospitalUid || modals.respond.req?.hospitalId)"
      :busy="busyRespond===modals.respond.req?._key"
      @confirm="confirmRespond"
    />

    <!-- ✅ Reschedule modal (donor -> hospital notification) -->
    <div v-if="modals.reschedule.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h6 class="modal-title mb-0">طلب تغيير الموعد</h6>
              <div class="small text-muted">
                سيتم تنبيه المستشفى • المنطقة الزمنية: <strong>{{ localTz }}</strong>
              </div>
            </div>
            <button type="button" class="btn-close" @click="closeReschedule" :disabled="rescheduleBusy"></button>
          </div>

          <div class="modal-body">
            <div class="small text-muted mb-2">
              الموعد:
              <strong>{{ modals.reschedule.donation?._key }}</strong>
              <span class="mx-1">•</span>
              الطلب:
              <strong>{{ modals.reschedule.donation?.requestId }}</strong>
            </div>

            <label class="form-label small mb-1">التاريخ والوقت المقترحان</label>
            <input
              v-model="modals.reschedule.whenLocal"
              type="datetime-local"
              class="form-control form-control-sm"
              :disabled="rescheduleBusy"
            />

            <label class="form-label small mb-1 mt-3">ملاحظة (اختياري)</label>
            <input
              v-model.trim="modals.reschedule.note"
              type="text"
              class="form-control form-control-sm"
              placeholder="مثال: أفضل بعد الساعة 5 مساءً"
              :disabled="rescheduleBusy"
            />

            <div class="alert alert-light border small mt-3 mb-0">
              سيؤدي ذلك إلى إرسال <strong>إشعار داخل التطبيق</strong> إلى المستشفى.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeReschedule" :disabled="rescheduleBusy">إلغاء</button>
            <button class="btn btn-primary" @click="submitReschedule" :disabled="rescheduleBusy || !canSubmitReschedule">
              <i v-if="rescheduleBusy" class="fas fa-spinner fa-spin me-1"></i>
              إرسال الطلب
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.reschedule.show" class="modal-backdrop fade show"></div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, h, defineComponent, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import Chart from 'chart.js/auto'
import { db } from '@/lib/firebase'
import { ref as rtdbRef, get, set, child, push, update } from 'firebase/database'
import ConfirmRespondModal from '@/components/ConfirmRespondModal.vue'

// ✅ accept template only (email) — still notify hospital in-app too
import { sendDonorAcceptedEmail } from '@/services/donoremailService'

const props = defineProps({ profile: { type: Object, default: null } })
const toast = useToast()

function reportError (e, ctx, extra = {}) {
  console.error(`[DonorHome] ${ctx}`, { e, ...extra, code: e?.code, message: e?.message })
  try { window.__LD_LAST_ERROR = { ctx, e, extra, at: Date.now() } } catch {}
}

const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'محلي'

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

const busyRespond = ref('')
const range = ref('30')
const myUid   = computed(() => props.profile?.uid || props.profile?._key || '')

const raw = reactive({
  users: [],
  hospitals: [],
  donors: [],
  requests: [],
  donations: [],
  notifications: [],
  responsesTree: {}
})

const toList = (v) => Array.isArray(v) ? v.filter(Boolean).map((x,i)=>({ _key:String(x.key ?? x._key ?? i), ...x })) : (v ? Object.keys(v).map(k=>({ _key:k, ...v[k] })) : [])
const toMs = (v) => { if (!v && v!==0) return undefined; if (typeof v === 'number') return v; const n = Number(v); if (Number.isFinite(n)) return n; const d = new Date(v); return isNaN(+d)?undefined:+d }
const dt = (ts) => (toMs(ts) ? new Date(toMs(ts)).toLocaleString('ar') : '—')
const apptWhen = (iso) => toMs(iso) ? new Date(toMs(iso)).toLocaleString('ar',{weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'
const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')

const startMs = computed(() => {
  if (range.value==='all') return 0
  const d = new Date(); d.setDate(d.getDate()-parseInt(range.value,10)); return +d
})
const inWindow = (ts) => !startMs.value || (toMs(ts) ?? 0) >= startMs.value
const chartSubtitle = computed(() => (range.value==='all' ? 'كل الوقت' : `آخر ${range.value} يومًا`))

const hospitalByAnyId = (hidOrUid) => {
  const s = String(hidOrUid ?? '')
  return raw.hospitals.find(x =>
    String(x._key)===s || String(x.key)===s || String(x.userUid||'')===s
  ) || null
}
const hospitalName = (hidOrUid) => hospitalByAnyId(hidOrUid)?.hospitalName || hospitalByAnyId(hidOrUid)?.name || '—'

function urgencyBadgeBg(u){
  const s=(u||'').toLowerCase()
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
function donationStatusLabel(s){
  const v = String(s || '').toUpperCase()
  const labels = {
    PENDING: 'قيد الانتظار',
    SCHEDULED: 'مجدول',
    COMPLETED: 'مكتمل',
    CANCELED: 'ملغي',
    CANCELLED: 'ملغي',
    RESCHEDULE_REQUESTED: 'طلب تغيير الموعد'
  }
  return labels[v] || '—'
}

/* --------- load --------- */
onMounted(async () => {
  try {
    const [u,h,dn,r,d,n,resp] = await Promise.all([
      get(rtdbRef(db,'users')),
      get(rtdbRef(db,'hospitals')),
      get(rtdbRef(db,'donors')),
      get(rtdbRef(db,'bloodRequests')),
      get(rtdbRef(db,'donations')),
      get(rtdbRef(db,'notifications')),
      get(rtdbRef(db,'responses'))
    ])
    raw.users         = toList(u.val())
    raw.hospitals     = toList(h.val())
    raw.donors        = toList(dn.val())
    raw.requests      = toList(r.val())
    raw.donations     = toList(d.val())
    raw.notifications = toList(n.val())
    raw.responsesTree = resp.val() || {}
  } catch (e) {
    reportError(e, 'load')
  } finally {
    requestAnimationFrame(buildCharts)
    if (myUid.value) enforceGeoPermission()
  }
})
onBeforeUnmount(() => {
  donChart?.destroy()
  respChart?.destroy()
  stopGeoWatch()
})

/* --------- computed --------- */
const myDonations = computed(() =>
  raw.donations.filter(d => String(d.donorUid || d.donorId || '') === String(myUid.value))
)

const respondedRequestIds = computed(() => {
  const setIds = new Set()
  const tree = raw.responsesTree || {}
  const addIfMine = (node, rid) => {
    Object.entries(node || {}).forEach(([uid, val]) => {
      if (uid === String(myUid.value) || String(val?.donorUid||'') === String(myUid.value)) setIds.add(rid)
    })
  }
  Object.entries(tree).forEach(([rid, node]) => {
    if (node && typeof node === 'object' && !Array.isArray(node)) addIfMine(node, rid)
  })
  return setIds
})

const myDonorRow = computed(() => raw.donors.find(d => String(d.userUid) === String(myUid.value) || String(d._key)===String(myUid.value) || String(d.key)===String(myUid.value)) || null)
const myBlood    = computed(() => (myDonorRow.value?.bloodType || props.profile?.bloodType || '').toUpperCase())
const myLoc      = computed(() => myDonorRow.value?.location || null)

const DEFAULT_RADIUS_KM = 200
function distanceKm(a, b) {
  if (!a || !b || a.lat==null || a.lng==null || b.lat==null || b.lng==null) return null
  const R=6371, toRad=x=>x*Math.PI/180
  const dLat=toRad(b.lat-a.lat), dLng=toRad(b.lng-a.lng)
  const la1=toRad(a.lat), la2=toRad(b.lat)
  const h=Math.sin(dLat/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2
  return Math.round(R*2*Math.asin(Math.sqrt(h))*10)/10
}

const matchingRequests = computed(() => {
  const list = raw.requests
    .filter(r => /ACTIVE|PARTIAL|OPEN/i.test(r.status || 'ACTIVE'))
    .filter(r => (r.bloodType || '').toUpperCase() === myBlood.value)
    .filter(r => inWindow(r.createdAt))
    .filter(r => !respondedRequestIds.value.has(String(r._key)))
  const me = myLoc.value
  const withDist = list.map(r => {
    const h = hospitalByAnyId(r.hospitalId || r.hospitalUid)
    const dist = (me && h?.location) ? distanceKm(me, h.location) : null
    return { r, dist }
  })
  const filtered = withDist.filter(x => (x.dist===null || x.dist <= DEFAULT_RADIUS_KM)).map(x => ({...x.r, _dist:x.dist}))
  return filtered.sort((a,b)=> (b.createdAt||0)-(a.createdAt||0)).slice(0,8)
})

const nextAppt = computed(() => {
  const list = myDonations.value
    .filter(d => ['scheduled','pending'].includes((d.status||'').toLowerCase()))
    .sort((a,b)=>(toMs(a.scheduledTime)??Infinity)-(toMs(b.scheduledTime)??Infinity))
  return list[0] || null
})

const recentDonations = computed(() =>
  myDonations.value
    .filter(d => inWindow(d.scheduledTime || d.createdAt))
    .sort((a,b)=> (toMs(b.scheduledTime)||toMs(b.createdAt)||0) - (toMs(a.scheduledTime)||toMs(a.createdAt)||0))
    .slice(0,5)
)

function notifReadForMe(n){
  const status = String(n.status||'').toLowerCase()
  if (['read','archived'].includes(status)) return true
  const uid=myUid.value, rb=n.readBy||{}, ra=n.readAt||{}
  return (Array.isArray(rb)?rb.includes(uid):!!rb[uid]) || (ra && typeof ra==='object' ? !!ra[uid] : false)
}
const myNotifsWindow = computed(()=> raw.notifications
  .filter(n=>String(n.userUid)===String(myUid.value))
  .filter(n=>inWindow(n.sentAt))
)
const unreadNotifCount = computed(()=> myNotifsWindow.value.filter(n=>!notifReadForMe(n)).length)

const responses = computed(()=>{
  let total=0, accepted=0, declined=0, pending=0
  const tree = raw.responsesTree || {}
  const iter = g => {
    if (!g) return
    if (Array.isArray(g)) {
      g.filter(Boolean).forEach(x=>{
        if (String(x.donorUid||'')===myUid.value && inWindow(x.respondedAt)) {
          total++; const s=(x.status||'').toLowerCase()
          if (s==='accepted') accepted++; else if (s==='declined') declined++; else pending++
        }
      })
    } else {
      Object.values(g).forEach(x=>{
        if (x && typeof x==='object') {
          if (x.donorUid || x.status) {
            if (String(x.donorUid||'')===myUid.value && inWindow(x.respondedAt)) {
              total++; const s=(x.status||'').toLowerCase()
              if (s==='accepted') accepted++; else if (s==='declined') declined++; else pending++
            }
          } else iter(x)
        }
      })
    }
  }
  iter(tree)
  return { total, accepted, declined, pending }
})

const kpi = computed(() => ({
  matches: matchingRequests.value.length,
  upcoming: myDonations.value.filter(d => ['scheduled','pending'].includes((d.status||'').toLowerCase()) && inWindow(d.scheduledTime || d.createdAt)).length,
  completed: myDonations.value.filter(d => (d.status||'').toLowerCase()==='completed' && inWindow(d.scheduledTime)).length,
  responses: responses.value.total,
  unread: unreadNotifCount.value
}))

function ageInYears(d) {
  const dt = new Date(d)
  const now = new Date()
  let y = now.getFullYear() - dt.getFullYear()
  const m = now.getMonth() - dt.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < dt.getDate())) y--
  return y
}
const donorEligibility = computed(() => myDonorRow.value?.eligibility || null)
const eligibilityLabel = computed(() => {
  const e = donorEligibility.value
  if (e && e.status) {
    if (e.status === 'Ready') return 'مؤهل'
    if (e.status === 'ConsentRequired') return 'موافقة'
    if (e.status === 'Underage') return 'دون السن'
  }
  const dob = myDonorRow.value?.dateOfBirth || myDonorRow.value?.dob
  if (dob) {
    const yrs = ageInYears(dob)
    if (yrs < 15) return 'دون السن'
    if (yrs < 18) return 'موافقة'
    return 'مؤهل'
  }
  const last = myDonations.value
    .filter(d => (d.status||'').toLowerCase()==='completed')
    .map(d => toMs(d.scheduledTime) || toMs(d.createdAt) || 0)
  if (!last.length) return 'غير معروف'
  const lastMs = Math.max(...last)
  const days = Math.floor((Date.now() - lastMs) / (24*60*60*1000))
  return days >= 56 ? 'مؤهل' : `${56 - days} يوم`
})

/* --------- charts --------- */
const daysArray=(start,end)=>{const arr=[];const d=new Date(start);d.setHours(0,0,0,0);while(+d<=end){arr.push(new Date(+d));d.setDate(d.getDate()+1)}return arr}
const donationSeries = computed(()=>{
  const now=Date.now()
  const times = myDonations.value.map(d => toMs(d.createdAt) ?? toMs(d.scheduledTime)).filter(Boolean)
  const earliest = times.length ? Math.min(...times) : now
  const start = startMs.value || earliest
  const labels = daysArray(start, now).map(d=>d.toLocaleDateString('ar'))
  const counts = new Array(labels.length).fill(0)
  for (const d of myDonations.value){
    const ts = toMs(d.createdAt) ?? toMs(d.scheduledTime)
    if (!ts || ts < (startMs.value||0)) continue
    const idx = labels.indexOf(new Date(ts).toLocaleDateString('ar'))
    if (idx>=0) counts[idx]++
  }
  return { labels, data: counts }
})
const donLineRef=ref(null), respBarRef=ref(null); let donChart=null, respChart=null
function buildCharts(){
  if (!donLineRef.value || !respBarRef.value) return
  donChart?.destroy(); respChart?.destroy()
  const scope=document.querySelector('.brand-scope')
  const LINE=getComputedStyle(scope)?.getPropertyValue('--chart-line')?.trim()
  const FILL=getComputedStyle(scope)?.getPropertyValue('--chart-fill')?.trim()
  const BAR=getComputedStyle(scope)?.getPropertyValue('--chart-bar')?.trim()
  const BAR_BORDER=getComputedStyle(scope)?.getPropertyValue('--chart-bar-border')?.trim()
  const GRID='rgba(0,0,0,.06)', TICK='#343a40'
  donChart=new Chart(donLineRef.value,{type:'line',data:{labels:donationSeries.value.labels,datasets:[{label:'التبرعات',data:donationSeries.value.data,fill:true,borderColor:LINE,borderWidth:1,backgroundColor:FILL,pointBackgroundColor:LINE,pointBorderColor:'#fff',pointRadius:2,pointHoverRadius:4,tension:.35}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},layout:{padding:{left:8,right:8}},scales:{x:{grid:{display:false},ticks:{color:TICK}},y:{beginAtZero:true,precision:0,grid:{color:GRID},ticks:{color:TICK}}}}})
  respChart=new Chart(respBarRef.value,{type:'bar',data:{labels:['مقبولة','مرفوضة','قيد الانتظار'],datasets:[{data:[responses.value.accepted,responses.value.declined,responses.value.pending],backgroundColor:BAR,borderColor:BAR_BORDER,borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:TICK}},y:{beginAtZero:true,precision:0,grid:{color:GRID},ticks:{color:TICK}}}}})
}
watch([donationSeries,responses,range],()=>requestAnimationFrame(buildCharts))

/* --------- modals --------- */
const modals = reactive({
  respond: { show:false, req:null, decision:'' },
  reschedule: { show:false, donation:null, whenLocal:'', note:'' }
})
function openRespond(req, decision){ modals.respond.req=req; modals.respond.decision=decision; modals.respond.show=true }

/* --------- helpers: hospital contact (robust like last page) --------- */
function findHospitalContact(req){
  const h = hospitalByAnyId(req?.hospitalId || req?.hospitalUid)
  const hospitalId = req?.hospitalId || h?._key || h?.key || ''
  const hospitalUid = req?.hospitalUid || h?.userUid || ''
  const hospitalUser = raw.users.find(u => String(u._key)===String(hospitalUid)) || null

  const toEmail =
    String(hospitalUser?.email || '').trim() ||
    String(h?.email || h?.contactEmail || h?.hospitalEmail || '').trim()

  const toName =
    String(hospitalUser?.userName || '').trim() ||
    String(h?.hospitalName || h?.name || '').trim() ||
    'المستشفى'

  return { h, hospitalId: String(hospitalId || ''), hospitalUid: String(hospitalUid || ''), toEmail, toName }
}

function normalizeDonationStatus(s){
  const v = String(s || '').toLowerCase()
  if (v.includes('cancel')) return 'canceled'
  if (v.includes('complete')) return 'completed'
  if (v.includes('sched')) return 'scheduled'
  if (v.includes('pend')) return 'pending'
  return v || 'pending'
}

/* ✅ donor accepts from dashboard -> create pending donation + notify hospital (in-app + email) */
async function createAppointmentIntent(req){
  const uid = myUid.value
  if (!uid) throw new Error('معرف المتبرع غير موجود')

  // prevent duplicates if donor already accepted from another screen
  const existing = raw.donations.find(d =>
    String(d.requestId) === String(req?._key) &&
    String(d.donorUid || d.donorId || '') === String(uid) &&
    !/cancel/i.test(normalizeDonationStatus(d.status))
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
    status: 'Pending',
    createdAt: Date.now(),
    scheduledTime: null
  }

  const updates = {}
  updates[`/donations/${donationId}`] = payload
  updates[`/donorAppointments/${uid}/${donationId}`] = true
  if (hospitalId) updates[`/hospitalAppointments/${hospitalId}/${donationId}`] = true

  // in-app notification to hospital
  if (hospitalUid) {
    const notifRef = push(rtdbRef(db,'notifications'))
    const donorName = String(props.profile?.userName || 'متبرع')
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

  await update(rtdbRef(db), updates)
  raw.donations.push(payload)

  // email hospital (accept template only)
  if (toEmail) {
    try {
      const donorName = String(props.profile?.userName || 'متبرع')
      const res = await sendDonorAcceptedEmail({
        toName,
        toEmail,
        donorName,
        donorBlood: myBlood.value,
        requestId: String(req._key),
        units: String(req.quantity || 1),
        urgency: req.urgency || '',
        ctaUrl: `${location.origin}/dashboard/hospital/requests`
      })
      console.log('[DonorHome] donor_accept email result', res || '(no result)')
    } catch (e) {
      reportError(e, 'sendDonorAcceptedEmail', { toEmail, requestId: req?._key })
    }
  } else {
    console.warn('[DonorHome] hospital email missing; skipped email', { hospitalId, hospitalUid, requestId: req?._key, hospitalName: h?.hospitalName })
  }

  return { createdNew: true, donation: payload }
}

/* ✅ donor requests change appointment -> notify hospital (in-app) */
const rescheduleBusy = ref(false)

const toDatetimeLocal = (ms) => {
  const t = toMs(ms)
  if (!t) return ''
  const d = new Date(t)
  const pad = (n) => String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromDatetimeLocal = (v) => {
  const t = Date.parse(v)
  return Number.isFinite(t) ? t : 0
}

function openReschedule(donation){
  modals.reschedule.donation = donation
  const base = toMs(donation?.scheduledTime) || (Date.now() + 60*60*1000)
  modals.reschedule.whenLocal = toDatetimeLocal(base)
  modals.reschedule.note = ''
  modals.reschedule.show = true
}
function closeReschedule(){
  modals.reschedule.show = false
  modals.reschedule.donation = null
  modals.reschedule.whenLocal = ''
  modals.reschedule.note = ''
}
const canSubmitReschedule = computed(() => {
  if (!modals.reschedule.show) return false
  const d = modals.reschedule.donation
  const whenTs = fromDatetimeLocal(modals.reschedule.whenLocal)
  return !!d?._key && whenTs > 0
})

async function submitReschedule(){
  const d = modals.reschedule.donation
  if (!d?._key || !myUid.value) return
  const proposedMs = fromDatetimeLocal(modals.reschedule.whenLocal)
  if (!proposedMs) return

  rescheduleBusy.value = true
  try {
    const req = raw.requests.find(r => String(r._key)===String(d.requestId)) || null
    const { hospitalId, hospitalUid } = req ? findHospitalContact(req) : { hospitalId: String(d.hospitalId||''), hospitalUid: String(d.hospitalUid||'') }

    const donorName = String(props.profile?.userName || 'متبرع')

    const notifKey = push(rtdbRef(db,'notifications')).key
    const updates = {}

    // keep donation record — add reschedule request info (no removal)
    updates[`/donations/${d._key}/rescheduleRequest`] = {
      requestedAt: Date.now(),
      proposedTime: proposedMs,
      timezone: localTz,
      note: String(modals.reschedule.note || ''),
      donorUid: String(myUid.value),
      status: 'PENDING'
    }

    // notify hospital
    if (notifKey && hospitalUid) {
      updates[`/notifications/${notifKey}`] = {
        key: notifKey, _key: notifKey,
        userUid: String(hospitalUid),
        type: 'donor_reschedule',
        title: 'طلب تغيير موعد',
        body: `${donorName} طلب تغيير وقت الموعد للطلب ${String(d.requestId || '')}. الوقت المقترح: ${new Date(proposedMs).toLocaleString('ar')} (${localTz}).`,
        meta: {
          donationId: String(d._key),
          requestId: String(d.requestId || ''),
          donorUid: String(myUid.value),
          hospitalId: String(hospitalId || ''),
          proposedTime: Number(proposedMs),
          timezone: localTz,
          note: String(modals.reschedule.note || '')
        },
        status: 'unread',
        sentAt: Date.now()
      }
    }

    await update(rtdbRef(db), updates)

    // keep local raw up to date (non-breaking)
    const idx = raw.donations.findIndex(x => String(x._key)===String(d._key))
    if (idx >= 0) {
      raw.donations[idx] = {
        ...raw.donations[idx],
        rescheduleRequest: {
          requestedAt: Date.now(),
          proposedTime: proposedMs,
          timezone: localTz,
          note: String(modals.reschedule.note || ''),
          donorUid: String(myUid.value),
          status: 'PENDING'
        }
      }
    }

    toast.success('تم إرسال طلب التغيير وتنبيه المستشفى.')
    closeReschedule()
  } catch (e) {
    reportError(e, 'submitReschedule', { donationId: d?._key })
    toast.error('تعذر إرسال طلب التغيير.')
  } finally {
    rescheduleBusy.value = false
  }
}

/* --------- confirm respond --------- */
async function confirmRespond({ decision, request }){
  const req = request
  if (!req || !decision || !myUid.value) return
  busyRespond.value = req._key
  try {
    const payload = { donorUid: myUid.value, requestId: req._key, status: decision, respondedAt: Date.now() }
    await set(child(rtdbRef(db), `responses/${req._key}/${myUid.value}`), payload)
    if (!raw.responsesTree[req._key]) raw.responsesTree[req._key] = {}
    raw.responsesTree[req._key][myUid.value] = payload

    if (decision === 'Accepted') {
      const out = await createAppointmentIntent(req)
      if (out.createdNew) toast.success('تم القبول. أنشأنا موعدًا قيد الانتظار ونبهنا المستشفى.')
      else toast.success('تم القبول. لديك موعد قيد الانتظار لهذا الطلب بالفعل.')
    } else {
      toast.success('تم تسجيل الرد.')
    }
  } catch (e) {
    reportError(e, 'confirmRespond', { decision, requestId: req?._key })
    toast.error('تعذر تسجيل ردك.')
  } finally {
    busyRespond.value = ''
  }
}

/* --------- GEO (unchanged) --------- */
const requireGeo      = ref(false)
const geoBusy         = ref(false)
const geoError        = ref('')
const coords          = ref(null)
const geoUnsupported  = ref(false)
const mapsHref = computed(() => coords.value ? `https://maps.google.com/?q=${coords.value.lat},${coords.value.lng}` : '#')

let watchId = null
let lastSaved = { lat: null, lng: null, t: 0 }
const MIN_SAVE_INTERVAL_MS = 5 * 60 * 1000
const MIN_MOVE_METERS      = 50

function toRad(x){ return x * Math.PI / 180 }
function distanceMeters(a, b){
  if (!a || !b || a.lat==null || a.lng==null || b.lat==null || b.lng==null) return null
  const R=6371000
  const dLat=toRad(b.lat-a.lat), dLng=toRad(b.lng-a.lng)
  const s1=toRad(a.lat), s2=toRad(b.lat)
  const h=Math.sin(dLat/2)**2 + Math.cos(s1)*Math.cos(s2)*Math.sin(dLng/2)**2
  return 2*R*Math.asin(Math.sqrt(h))
}
async function saveDonorLocation(lat, lng, accuracy){
  if (!myUid.value) return
  const now = Date.now()
  const moved = lastSaved.lat==null ? Infinity : (distanceMeters({lat:lastSaved.lat,lng:lastSaved.lng},{lat,lng}) || 0)
  const intervalOk = (now - (lastSaved.t||0)) >= MIN_SAVE_INTERVAL_MS
  const moveOk     = moved >= MIN_MOVE_METERS
  if (!intervalOk && !moveOk) return
  const donorRow = myDonorRow.value
  const path = donorRow?._key ? `donors/${donorRow._key}/location` : `users/${myUid.value}/location`
  try {
    await set(rtdbRef(db, path), { lat, lng, accuracy, updatedAt: now })
    lastSaved = { lat, lng, t: now }
  } catch {}
}
function onGeo(position){
  const { latitude, longitude, accuracy } = position.coords
  coords.value = { lat: +latitude.toFixed(6), lng: +longitude.toFixed(6), accuracy: Math.round(accuracy || 0) }
  saveDonorLocation(coords.value.lat, coords.value.lng, coords.value.accuracy)
}
function onGeoError(err){
  geoError.value =
    err?.code === 1 ? 'تم رفض إذن الموقع. اسمح بالوصول إلى الموقع من إعدادات المتصفح ثم حاول مجددًا.' :
    err?.code === 2 ? 'الموقع غير متاح. تحقق من الاتصال أو GPS.' :
    'انتهت مهلة محاولة تحديد الموقع.'
}
function startGeoWatch(){
  if (!('geolocation' in navigator) || watchId) return
  watchId = navigator.geolocation.watchPosition(
    onGeo,
    onGeoError,
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
  )
}
function stopGeoWatch(){
  try { if (watchId && navigator.geolocation) navigator.geolocation.clearWatch(watchId) } catch {}
  watchId = null
}
async function enforceGeoPermission(){
  geoError.value = ''
  if (!('geolocation' in navigator)) {
    geoUnsupported.value = true
    requireGeo.value = true
    return
  }
  try {
    if ('permissions' in navigator && navigator.permissions.query) {
      const p = await navigator.permissions.query({ name: 'geolocation' })
      if (p.state === 'granted') { requireGeo.value = false; startGeoWatch() } else { requireGeo.value = true }
      p.onchange = () => {
        if (p.state === 'granted') { requireGeo.value = false; startGeoWatch() }
        else { requireGeo.value = true; stopGeoWatch() }
      }
    } else {
      requireGeo.value = true
    }
  } catch { requireGeo.value = true }
}
function requestLocation(){
  geoError.value=''; geoBusy.value=true
  navigator.geolocation.getCurrentPosition(
    pos => { onGeo(pos); geoBusy.value=false; requireGeo.value=false; toast.success('تم تفعيل الموقع.'); startGeoWatch() },
    err => { geoBusy.value=false; onGeoError(err) },
    { enableHighAccuracy:true, timeout:10000, maximumAge:30000 }
  )
}
function continueWithoutGeo(){ requireGeo.value = false }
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
.kpi-grid{ display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:.75rem; }
.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; transition:box-shadow .2s ease, transform .2s ease; }
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{ border-bottom:1px solid rgba(0,0,0,.05); padding:.875rem 1.1rem .25rem 1.1rem; }
.card.elevated .card-body{ padding:1rem 1.1rem 1.1rem 1.1rem; }
.card-title{ letter-spacing:.2px; }
.chart-card .card-body { min-height: var(--chart-min-h); }
.chart-canvas{ position: relative; height: 100%; }
.chart-empty{ position:absolute; inset:0; display:grid; place-items:center; font-size:.9rem; color:rgba(0,0,0,.55); z-index:1; pointer-events:none; }
.table-modern{ --row-pad-y:.85rem; --row-pad-x:.95rem; border-collapse:separate; border-spacing:0; font-family:'Inter', system-ui; }
.table-modern thead th{
  position:sticky; top:0; background:#fff; color: var(--ld-brand);
  border-bottom:1px solid rgba(0,0,0,.06)!important; padding:var(--row-pad-y) var(--row-pad-x); font-weight:700;
}
.table-modern tbody td{ color:#212529; padding:var(--row-pad-y) var(--row-pad-x); vertical-align:middle; border-top:1px solid rgba(0,0,0,.04); }
.table-modern tbody tr:hover{ background: rgba(var(--ld-brand-rgb), .08); }
.appt-dot{ width:10px; height:10px; border-radius:50%; background: var(--ld-brand); box-shadow: 0 0 0 4px rgba(var(--ld-brand-rgb), .12); }
.text-brand { color: var(--ld-brand) !important; }
.text-brand:hover { opacity: .85 !important; }
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-modal .modal-dialog{ margin: 1.5rem auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
.brand-accent{ height:3px; width:100%; background:var(--ld-brand); border-top-left-radius:16px; border-top-right-radius:16px; }
.brand-icon-wrap{
  width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;
  color:var(--ld-brand); background:rgba(var(--ld-brand-rgb),.10); border:1px solid rgba(var(--ld-brand-rgb),.25);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.7);
}
.modal-dialog-zoom{ transform:scale(.96); transition:transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }
.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success   { background: rgba(25,135,84,.12);    color: #198754; }
.badge-soft-warning   { background: rgba(255,193,7,.18);    color: #a07900; }
.badge-soft-secondary { background: rgba(108,117,125,.12);  color: #6c757d; }
.badge-soft-danger    { background: rgba(220,53,69,.12);    color: #dc3545; }
.badge-soft-muted     { background: rgba(0,0,0,.06);        color: rgba(0,0,0,.55); }
.badge-urgency-high   { background: rgba(220,53,69,.14); }
.badge-urgency-medium { background: rgba(255,193,7,.18); }
.badge-urgency-low    { background: rgba(108,117,125,.14); }
:deep(.kpi){ position: relative; overflow: hidden; }
:deep(.kpi .kpi-accent){ height: 3px; width: 100%; background: var(--ld-brand); }
:deep(.kpi .kpi-label){ color: var(--kpi-label); letter-spacing: .2px; }
:deep(.kpi .kpi-value){ color: var(--kpi-value); font-size: 1.6rem; line-height: 1.1; font-variant-numeric: tabular-nums; }
:deep(.kpi .kpi-icon){
  position: absolute; top: 10px; right: 10px; width: 42px; height: 42px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;
  background: rgba(var(--ld-brand-rgb), .10); border: 1px solid var(--kpi-icon-ring); color: var(--ld-brand);
  transition: transform .15s ease, background-color .15s ease, box-shadow .15s ease; box-shadow: inset 0 0 0 2px rgba(255,255,255,.6);
}
:deep(.kpi:hover .kpi-icon){ transform: scale(1.05); background: var(--kpi-icon-bg-h); }

/* modal helpers (like other pages) */
.modal{ display:block; }
.modal-backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.35); }
</style>
