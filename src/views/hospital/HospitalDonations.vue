<template>
  <div class="container-fluid py-4 brand-scope">
    <div
      class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom"
    >
      <div>
        <h1 class="hero-title mb-1 text-dark">التبرعات والمواعيد</h1>
        <div class="small text-primary">
          جدولة التبرعات ومتابعتها وإكمالها. التبرعات المكتملة تحدّث إنجاز الطلبات.
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <select v-model="filters.range" class="form-select form-select-sm w-auto" aria-label="النطاق الزمني" :disabled="loading">
          <option value="7">آخر 7 أيام</option>
          <option value="30">آخر 30 يومًا</option>
          <option value="90">آخر 90 يومًا</option>
          <option value="all">كل الوقت</option>
        </select>

        <select v-model="filters.status" class="form-select form-select-sm w-auto" aria-label="الحالة" :disabled="loading">
          <option value="">كل الحالات</option>
          <option value="PENDING">قيد الانتظار</option>
          <option value="SCHEDULED">مجدول</option>
          <option value="COMPLETED">مكتمل</option>
          <option value="CANCELED">ملغي</option>
        </select>

        <select v-model="filters.requestId" class="form-select form-select-sm w-auto" aria-label="الطلب" :disabled="loading">
          <option value="">كل الطلبات</option>
          <option v-for="r in myRequests" :key="r._key" :value="r._key">
            {{ r.bloodType }} — {{ r.quantity }} {{ pluralizeBags(r.quantity) }} · {{ capUrgency(r.urgency) }}
          </option>
        </select>

        <div class="input-group input-group-sm w-auto">
          <span class="input-group-text"><i class="fas fa-search"></i></span>
          <input
            v-model.trim="filters.q"
            type="search"
            class="form-control"
            placeholder="ابحث عن متبرع / بريد / هاتف"
            :disabled="loading"
          />
        </div>

        <button class="btn btn-primary btn-sm" :disabled="loading" @click="reloadAll" title="تحديث">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>
    </div>

    <div class="kpi-grid mb-4">
      <KPIStat icon="fa-hourglass-half" label="قيد الانتظار" :value="kpi.pending" />
      <KPIStat icon="fa-calendar-check" label="مجدولة" :value="kpi.scheduled" />
      <KPIStat icon="fa-heart" label="مكتملة" :value="kpi.completed" />
      <KPIStat icon="fa-ban" label="ملغية" :value="kpi.canceled" />
      <KPIStat icon="fa-check-double" label="الوحدات المنجزة" :value="`${kpi.fulfilledUnits} / ${kpi.requestedUnits}`" />
    </div>

    <div class="card elevated brand-shadow">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">التبرعات</h6>
        <small class="text-primary">المستشفى: {{ myHospital?.hospitalName || myHospital?.name || '—' }}</small>
      </div>

      <div class="card-body p-0">
        <div v-if="!donationsVM.length" class="p-3 text-muted small">
          لا توجد تبرعات حسب عوامل التصفية المحددة.
        </div>

        <div v-else class="table-responsive">
          <table class="table table-modern mb-0 align-middle">
            <thead>
              <tr>
                <th>المتبرع</th>
                <th>الدم</th>
                <th>الطلب</th>
                <th>الوحدات</th>
                <th>الحالة</th>
                <th>الموعد</th>
                <th class="text-end">الإجراءات</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="d in donationsVM" :key="d._key">
                <td class="text-truncate" style="max-width:260px">
                  <div class="fw-semibold">{{ d.donorName || 'متبرع' }}</div>
                  <div class="small text-muted">
                    <span v-if="d.donorEmail"><i class="far fa-envelope me-1"></i>{{ d.donorEmail }}</span>
                    <span v-if="d.donorPhone" class="ms-2"><i class="fas fa-phone me-1"></i>{{ d.donorPhone }}</span>
                  </div>
                </td>

                <td><span class="badge badge-soft-brand">{{ d.donorBlood || '—' }}</span></td>

                <td class="text-truncate" style="max-width:320px">
                  <div>
                    {{ d.req?.bloodType || '—' }} · {{ d.req?.quantity || 0 }} {{ pluralizeBags(d.req?.quantity) }}
                    <span class="text-muted">·</span> {{ capUrgency(d.req?.urgency) }}
                  </div>
                  <small class="text-muted" v-if="d.req">
                    الطلب:
                    <span
                      class="fw-semibold"
                      :class="{
                        'text-success': reqStatus(d.req)==='COMPLETED',
                        'text-warning': reqStatus(d.req)==='PARTIAL'
                      }"
                    >
                      {{ requestStatusLabel(reqStatus(d.req)) }}
                    </span>
                    · المنجز {{ d.req?.fulfilledUnits || 0 }}/{{ d.req?.quantity || 0 }}
                  </small>
                </td>

                <td>{{ d.units || 1 }}</td>

                <td>
                  <span
                    class="badge"
                    :class="{
                      'badge-soft-secondary': d.status==='PENDING' || d.status==='SCHEDULED',
                      'badge-soft-success': d.status==='COMPLETED',
                      'badge-soft-danger': d.status==='CANCELED'
                    }"
                  >
                    {{ donationStatusLabel(d.status) }}
                  </span>
                </td>

                <td><small class="text-muted">{{ d.scheduledTime ? dt(d.scheduledTime) : '—' }}</small></td>

                <td class="text-end">
                  <div class="btn-group btn-group-sm" role="group" aria-label="الإجراءات">
                    <button class="btn btn-outline-primary" @click="openSchedule(d)" :disabled="isBusy(d)" title="جدولة / تغيير الموعد">
                      <i class="fas fa-calendar"></i>
                    </button>
                    <button
                      class="btn btn-outline-success"
                      @click="openConfirm('complete', d)"
                      :disabled="isBusy(d) || d.status==='CANCELED' || d.status==='COMPLETED'"
                      title="تحديد التبرع كمكتمل"
                    >
                      <i class="fas fa-check"></i>
                    </button>
                    <button
                      class="btn btn-outline-danger"
                      @click="openConfirm('cancel', d)"
                      :disabled="isBusy(d) || d.status==='COMPLETED' || d.status==='CANCELED'"
                      title="إلغاء التبرع"
                    >
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="donationsVM.length" class="p-2 border-top small text-muted">
          إكمال التبرعات يزيد الوحدات المنجزة في الطلب المرتبط وقد يغلق الطلب تلقائيًا.
        </div>
      </div>
    </div>

    <div v-if="modals.schedule.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h6 class="modal-title mb-0">جدولة التبرع</h6>
              <div class="small text-muted">
                المستشفى يحدد الوقت • المنطقة الزمنية: <strong>{{ localTz }}</strong>
              </div>
            </div>
            <button type="button" class="btn-close" @click="closeSchedule" :disabled="busyId!==''"></button>
          </div>

          <div class="modal-body">
            <div class="row g-2">
              <div class="col-12">
                <div class="small text-muted">
                  التبرع: <strong>{{ modals.schedule.donation?._key }}</strong>
                  <span class="mx-1">•</span>
                  الطلب: <strong>{{ modals.schedule.donation?.requestId }}</strong>
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label small mb-1">التاريخ والوقت</label>
                <input
                  v-model="modals.schedule.whenLocal"
                  type="datetime-local"
                  class="form-control form-control-sm"
                  :disabled="busyId!==''"
                />
              </div>

              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">الوحدات</label>
                <input
                  v-model.number="modals.schedule.units"
                  type="number"
                  min="1"
                  class="form-control form-control-sm"
                  :disabled="busyId!==''"
                />
              </div>

              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">الحالة</label>
                <select v-model="modals.schedule.status" class="form-select form-select-sm" :disabled="busyId!==''">
                  <option value="PENDING">قيد الانتظار</option>
                  <option value="SCHEDULED">مجدول</option>
                  <option value="COMPLETED">مكتمل</option>
                  <option value="CANCELED">ملغي</option>
                </select>
              </div>

              <div class="col-12">
                <label class="form-label small mb-1">ملاحظة (اختياري)</label>
                <input
                  v-model.trim="modals.schedule.note"
                  type="text"
                  class="form-control form-control-sm"
                  placeholder="مثال: يرجى الحضور قبل الموعد بـ 10 دقائق"
                  :disabled="busyId!==''"
                />
              </div>

              <div class="col-12">
                <div class="alert alert-light border small mb-0">
                  <div><strong>مهم:</strong> عند الحفظ بحالة <strong>مجدول</strong> سيصل إلى المتبرع:</div>
                  <ul class="mb-0">
                    <li><strong>إشعار داخل التطبيق</strong></li>
                    <li><strong>بريد إلكتروني</strong> إذا كان لدى المتبرع بريد في ملفه الشخصي</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeSchedule" :disabled="busyId!==''">إلغاء</button>
            <button class="btn btn-primary" @click="openConfirm('saveSchedule', modals.schedule.donation)" :disabled="busyId!=='' || !canSaveSchedule">
              حفظ
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.schedule.show" class="modal-backdrop fade show"></div>

    <div v-if="confirm.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h6 class="modal-title">{{ confirm.title }}</h6>
            <button type="button" class="btn-close" @click="closeConfirm" :disabled="busyId!==''"></button>
          </div>
          <div class="modal-body">
            <p class="mb-0" v-html="confirm.message"></p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeConfirm" :disabled="busyId!==''">إلغاء</button>
            <button class="btn" :class="confirm.btnClass" @click="confirmProceed" :disabled="busyId!==''">
              <i v-if="busyId!==''" class="fas fa-spinner fa-spin me-1"></i>
              {{ confirm.btnLabel }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="confirm.show" class="modal-backdrop fade show"></div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h, defineComponent } from 'vue'
import { useToast } from 'vue-toastification'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, update, push, set } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'
import { sendAppointmentEmail } from '@/services/appointmentemailService'
import { sendDonationThankYouEmail } from '@/services/donationThankYouEmailService'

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

const toast = useToast()
const loading = ref(false)
const busyId = ref('')

const filters = reactive({ range: '30', status: '', requestId: '', q: '' })

const raw = reactive({
  users: [],
  donors: [],
  hospitals: [],
  requests: [],
  donations: []
})

const myUid = ref('')
const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'محلي'

const modals = reactive({
  schedule: { show: false, donation: null, whenLocal: '', units: 1, status: 'SCHEDULED', note: '' }
})

const confirm = reactive({
  show: false,
  action: '',
  title: '',
  message: '',
  btnLabel: '',
  btnClass: 'btn-primary',
  target: null
})

function reportError (e, ctx, extra = {}) {
  console.error(`[DonationsAppointments] ${ctx}`, { e, ...extra, code: e?.code, message: e?.message })
  try { window.__LD_LAST_ERROR = { ctx, e, extra, at: Date.now() } } catch {}
}

const toList = (v) => {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x, i) => ({ _key: String(x.key ?? x._key ?? i), ...x }))
  return Object.keys(v).map(k => ({ _key: k, ...v[k] }))
}
const dt = (ts) => (ts ? new Date(Number(ts)).toLocaleString('ar') : '—')
const pluralizeBags = (q) => ((Number(q) || 0) === 1 ? 'كيس' : 'أكياس')
const capUrgency = (u = '') => {
  const v = String(u || '').toLowerCase()
  if (v === 'high') return 'عالية'
  if (v === 'medium') return 'متوسطة'
  if (v === 'low') return 'منخفضة'
  return String(u || '')
}
function donationStatusLabel (status) {
  const s = String(status || '').toUpperCase()
  const labels = { PENDING: 'قيد الانتظار', SCHEDULED: 'مجدول', COMPLETED: 'مكتمل', CANCELED: 'ملغي', CANCELLED: 'ملغي' }
  return labels[s] || '—'
}
function requestStatusLabel (status) {
  const s = String(status || '').toUpperCase()
  const labels = { ACTIVE: 'نشط', PARTIAL: 'جزئي', COMPLETED: 'مكتمل', CANCELED: 'ملغي', CANCELLED: 'ملغي' }
  return labels[s] || 'نشط'
}
const toDatetimeLocal = (ms) => {
  if (!ms) return ''
  const d = new Date(Number(ms))
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromDatetimeLocal = (v) => {
  const t = Date.parse(v)
  return Number.isFinite(t) ? t : 0
}
const startMs = computed(() => {
  if (filters.range === 'all') return 0
  const d = new Date()
  d.setDate(d.getDate() - parseInt(filters.range, 10))
  return +d
})
const inWindow = (ts) => !startMs.value || (Number(ts) || 0) >= startMs.value
const isBusy = (d) => busyId.value === String(d?._key || d?.key || '')

const canonDonorUid = (d) => String(d?.donorUid || d?.userUid || d?.uid || d?.donorId || d?.donor_id || '')

const userMap = computed(() => {
  const m = new Map()
  for (const u of raw.users) {
    const uid = String(u.uid || u.userUid || u._key || u.key || '')
    if (uid) m.set(uid, u)
  }
  return m
})

const donorMap = computed(() => {
  const m = new Map()
  for (const d of raw.donors) {
    const uid = String(d.userUid || d.uid || d._key || d.key || '')
    if (uid) m.set(uid, d)
  }
  return m
})

const myHospital = computed(() => {
  const uid = String(myUid.value || '')
  return raw.hospitals.find(h =>
    String(h._key) === uid ||
    String(h.key) === uid ||
    String(h.userUid) === uid
  ) || null
})
const myHospitalId = computed(() => myHospital.value?._key || myHospital.value?.key || null)
const myHospitalName = computed(() => myHospital.value?.hospitalName || myHospital.value?.name || 'المستشفى')

const myRequests = computed(() =>
  raw.requests
    .map(r => ({ ...r, _key: r._key || r.key }))
    .filter(r => String(r.hospitalId) === String(myHospitalId.value))
    .sort((a, b) => (Number(b.createdAt || 0)) - (Number(a.createdAt || 0)))
)

const requestMap = computed(() => {
  const map = new Map()
  for (const r of myRequests.value) map.set(String(r._key), r)
  return map
})

function normalizeDonation (d) {
  const statusRaw = String(d.status || '').toUpperCase()
  const status =
    /CANCEL/.test(statusRaw) ? 'CANCELED' :
    /COMPLETE|FULFILL/.test(statusRaw) ? 'COMPLETED' :
    /SCHEDULE/.test(statusRaw) ? 'SCHEDULED' :
    'PENDING'

  return {
    ...d,
    _key: d._key || d.key,
    status,
    units: Math.max(1, Number(d.units || d.quantity || 1)),
    donorUid: canonDonorUid(d),
    scheduledTime: Number(d.scheduledTime || 0),
    createdAt: Number(d.createdAt || 0),
    hospitalId: d.hospitalId || '',
    hospitalUid: d.hospitalUid || '',
    requestId: d.requestId || ''
  }
}

const donationsVM = computed(() => {
  const q = (filters.q || '').toLowerCase()

  let list = raw.donations
    .map(normalizeDonation)
    .filter(d => String(requestMap.value.get(String(d.requestId))?.hospitalId || '') === String(myHospitalId.value))
    .filter(d => inWindow(d.scheduledTime || d.createdAt))
    .map(d => {
      const u = userMap.value.get(String(d.donorUid)) || {}
      const donor = donorMap.value.get(String(d.donorUid)) || {}
      const req = requestMap.value.get(String(d.requestId)) || null

      return {
        ...d,
        donorName: u.userName || u.fullName || u.name || donor.name || 'متبرع',
        donorEmail: u.email || '',
        donorPhone: donor.phone || u.phone || '',
        donorBlood: (donor.bloodType || u.bloodType || '').toUpperCase(),
        req
      }
    })

  if (filters.status) list = list.filter(d => d.status === filters.status)
  if (filters.requestId) list = list.filter(d => String(d.requestId) === String(filters.requestId))

  if (q) {
    list = list.filter(d =>
      String(d.donorName || '').toLowerCase().includes(q) ||
      String(d.donorEmail || '').toLowerCase().includes(q) ||
      String(d.donorPhone || '').toLowerCase().includes(q)
    )
  }

  list.sort((a, b) =>
    (Number(a.scheduledTime || Infinity) - Number(b.scheduledTime || Infinity)) ||
    (Number(b.createdAt || 0) - Number(a.createdAt || 0))
  )
  return list
})

const kpi = computed(() => {
  const mine = raw.donations
    .map(normalizeDonation)
    .filter(d => String(requestMap.value.get(String(d.requestId))?.hospitalId || '') === String(myHospitalId.value))
    .filter(d => inWindow(d.scheduledTime || d.createdAt))

  const pending = mine.filter(d => d.status === 'PENDING').length
  const scheduled = mine.filter(d => d.status === 'SCHEDULED').length
  const completed = mine.filter(d => d.status === 'COMPLETED').length
  const canceled = mine.filter(d => d.status === 'CANCELED').length

  const reqsInWin = myRequests.value.filter(r => inWindow(r.createdAt))
  const requestedUnits = reqsInWin.reduce((sum, r) => sum + Number(r.quantity || 0), 0)
  const fulfilledUnits = reqsInWin.reduce((sum, r) => sum + Number(r.fulfilledUnits || 0), 0)

  return { pending, scheduled, completed, canceled, fulfilledUnits, requestedUnits }
})

function reqStatus (r) {
  const q = Number(r.quantity || 0)
  const fu = Number(r.fulfilledUnits || 0)
  if (fu <= 0) return 'ACTIVE'
  if (fu > 0 && fu < q) return 'PARTIAL'
  if (fu >= q) return 'COMPLETED'
  return 'ACTIVE'
}

function openSchedule (d) {
  modals.schedule.donation = d
  modals.schedule.whenLocal = toDatetimeLocal(d.scheduledTime || Date.now())
  modals.schedule.units = Math.max(1, Number(d.units || 1))
  modals.schedule.status = d.status || 'SCHEDULED'
  modals.schedule.note = String(d.note || d.notes || '')
  modals.schedule.show = true
}
function closeSchedule () {
  modals.schedule.show = false
  modals.schedule.donation = null
  modals.schedule.whenLocal = ''
  modals.schedule.units = 1
  modals.schedule.status = 'SCHEDULED'
  modals.schedule.note = ''
}

const canSaveSchedule = computed(() => {
  if (!modals.schedule.show) return false
  const whenTs = fromDatetimeLocal(modals.schedule.whenLocal)
  return !!modals.schedule.donation?._key && whenTs > 0 && Number(modals.schedule.units || 0) >= 1
})

async function createDonorNotification ({ donorUid, donationId, requestId, scheduledTime, units, note }) {
  const notifRef = push(rtdbRef(db, 'notifications'))
  const notifKey = notifRef.key
  if (!notifKey) throw new Error('تعذر إنشاء مفتاح الإشعار.')

  const payload = {
    key: notifKey,
    _key: notifKey,
    userUid: String(donorUid),
    type: 'appointment_scheduled',
    title: 'تمت جدولة موعد التبرع',
    body: `${myHospitalName.value} حدد موعد تبرعك في ${new Date(scheduledTime).toLocaleString('ar')} (${localTz}).`,
    meta: {
      donationId: String(donationId || ''),
      requestId: String(requestId || ''),
      hospitalId: String(myHospitalId.value || ''),
      scheduledTime: Number(scheduledTime || 0),
      units: Number(units || 1),
      note: String(note || '')
    },
    status: 'unread',
    sentAt: Date.now()
  }

  await set(notifRef, payload)
  return notifKey
}

async function sendDonorAppointmentEmail ({ donorUid, donationId, requestId, scheduledTime, units, note }) {
  const u = userMap.value.get(String(donorUid)) || null
  const toEmail = String(u?.email || '').trim()
  if (!toEmail) return { ok: false, reason: 'missing_email' }

  const req = requestMap.value.get(String(requestId)) || null

  try {
    await sendAppointmentEmail({
      toName: u?.userName || u?.fullName || u?.name || 'متبرع',
      toEmail,
      hospitalName: myHospitalName.value,
      requestId: String(requestId || ''),
      donationId: String(donationId || ''),
      scheduledAt: new Date(Number(scheduledTime || 0)),
      scheduledAtMs: Number(scheduledTime || 0),
      timezone: localTz,
      note: String(note || ''),
      bloodType: String(req?.bloodType || ''),
      units: String(units || 1),
      urgency: capUrgency(req?.urgency || ''),
      ctaUrl: `${location.origin}/dashboard/donor/appointments`
    })
    return { ok: true }
  } catch (e) {
    reportError(e, 'sendDonorAppointmentEmail', { donorUid, donationId, toEmail })
    return { ok: false, reason: 'send_failed' }
  }
}

async function notifyDonorOnSchedule ({ donorUid, donationId, requestId, scheduledTime, units, note }) {
  try {
    await createDonorNotification({ donorUid, donationId, requestId, scheduledTime, units, note })
  } catch (e) {
    reportError(e, 'createDonorNotification', { donorUid, donationId })
    toast.warning('تم حفظ الموعد، لكن تعذر إنشاء الإشعار.')
  }

  const emailRes = await sendDonorAppointmentEmail({ donorUid, donationId, requestId, scheduledTime, units, note })
  if (!emailRes.ok) {
    if (emailRes.reason === 'missing_email') toast.info('تم حفظ الموعد. لا يوجد بريد للمتبرع في ملفه الشخصي وتم إرسال إشعار داخل التطبيق.')
    else toast.warning('تم حفظ الموعد. تعذر إرسال البريد وتم إرسال إشعار داخل التطبيق.')
  }
}

async function notifyDonorThankYouOnCompleted ({ donorUid, donationId, requestId, unitsOverride }) {
  try {
    const donorUser = userMap.value.get(String(donorUid)) || null
    const toEmail = String(donorUser?.email || '').trim()
    if (!toEmail) return { ok: false, reason: 'missing_email' }

    const req = requestMap.value.get(String(requestId)) || null
    const units = String(unitsOverride ?? '1')
    const completedAtStr = new Date().toLocaleString()

    try {
      await sendDonationThankYouEmail({
        toName: donorUser?.userName || donorUser?.fullName || 'متبرع',
        toEmail,
        hospitalName: myHospitalName.value,
        bloodType: String(req?.bloodType || ''),
        units,
        donationId: String(donationId || ''),
        requestId: String(requestId || ''),
        completedAt: completedAtStr,
        ctaUrl: `${location.origin}/dashboard/donor/appointments`
      })
    } catch (e) {
      reportError(e, 'sendDonationThankYouEmail failed', { donorUid, donationId, toEmail })
    }

    return { ok: true }
  } catch (e) {
    reportError(e, 'notifyDonorThankYouOnCompleted catch-all', { donorUid, donationId, requestId })
    return { ok: false, reason: 'failed' }
  }
}

function openConfirm (action, target) {
  confirm.show = true
  confirm.action = action
  confirm.target = target

  if (action === 'saveSchedule') {
    confirm.title = 'حفظ الجدولة'
    confirm.message = 'هل تريد حفظ تغييرات الجدولة لهذا التبرع؟'
    confirm.btnLabel = 'حفظ'
    confirm.btnClass = 'btn-primary'
  } else if (action === 'complete') {
    confirm.title = 'إكمال التبرع'
    confirm.message = 'هل تريد تحديد هذا التبرع كـ <strong>مكتمل</strong>؟ سيُحتسب ضمن إنجاز الطلب.'
    confirm.btnLabel = 'إكمال'
    confirm.btnClass = 'btn-success'
  } else if (action === 'cancel') {
    confirm.title = 'إلغاء التبرع'
    confirm.message = 'هل تريد إلغاء موعد هذا التبرع؟'
    confirm.btnLabel = 'إلغاء التبرع'
    confirm.btnClass = 'btn-danger'
  }
}

function closeConfirm () {
  confirm.show = false
  confirm.action = ''
  confirm.title = ''
  confirm.message = ''
  confirm.btnLabel = ''
  confirm.btnClass = 'btn-primary'
  confirm.target = null
}

async function confirmProceed () {
  const action = confirm.action
  const t = confirm.target
  if (!t?._key) return

  busyId.value = String(t._key)

  try {
    const donorUid = canonDonorUid(t)
    const hospitalId = String(myHospitalId.value || t.hospitalId || '')
    const hospitalUid = String(myUid.value || myHospital.value?.userUid || '')
    const requestId = String(t.requestId || '')

    if (action === 'saveSchedule') {
      const whenTs = fromDatetimeLocal(modals.schedule.whenLocal)
      const units = Math.max(1, Number(modals.schedule.units || 1))
      const status = String(modals.schedule.status || 'SCHEDULED').toUpperCase()
      const note = String(modals.schedule.note || '')

      const prevStatus = String(t.status || '').toUpperCase()
      const prevTime = Number(t.scheduledTime || 0)

      const shouldNotifySchedule =
        status === 'SCHEDULED' &&
        whenTs > 0 &&
        (prevStatus !== 'SCHEDULED' || prevTime !== whenTs)

      const becameCompleted = (status === 'COMPLETED' && prevStatus !== 'COMPLETED')

      await update(rtdbRef(db, `donations/${t._key}`), {
        donorUid,
        hospitalId,
        hospitalUid,
        requestId,
        scheduledTime: whenTs,
        units,
        status,
        note,
        ...(becameCompleted ? { completedAt: Date.now() } : {}),
        updatedAt: Date.now()
      })

      if (shouldNotifySchedule) {
        await notifyDonorOnSchedule({
          donorUid,
          donationId: t._key,
          requestId,
          scheduledTime: whenTs,
          units,
          note
        })
      }

      if (becameCompleted) {
        await notifyDonorThankYouOnCompleted({
          donorUid,
          donationId: t._key,
          requestId,
          unitsOverride: units
        })
      }

      toast.success('تم تحديث جدولة التبرع.')
      closeSchedule()
      await reloadAll()
    } else if (action === 'complete') {
      await update(rtdbRef(db, `donations/${t._key}`), {
        donorUid,
        hospitalId,
        hospitalUid,
        requestId,
        status: 'COMPLETED',
        completedAt: Date.now(),
        updatedAt: Date.now()
      })

      await notifyDonorThankYouOnCompleted({
        donorUid,
        donationId: t._key,
        requestId,
        unitsOverride: t.units || 1
      })

      toast.success('تم إكمال التبرع.')
      await reloadAll()
    } else if (action === 'cancel') {
      await update(rtdbRef(db, `donations/${t._key}`), {
        donorUid,
        hospitalId,
        hospitalUid,
        requestId,
        status: 'CANCELED',
        updatedAt: Date.now()
      })
      toast.success('تم إلغاء التبرع.')
      await reloadAll()
    }
  } catch (e) {
    reportError(e, 'confirmProceed', { action, donationId: t?._key })
    toast.error(e?.message ? `فشل الإجراء: ${e.message}` : 'فشل الإجراء. حاول مرة أخرى.')
  } finally {
    busyId.value = ''
    closeConfirm()
  }
}

async function reloadAll () {
  if (!myUid.value) return
  loading.value = true
  try {
    await withSpinner(async () => {
      const [u, dnr, hosp, req, don] = await Promise.all([
        get(rtdbRef(db, 'users')),
        get(rtdbRef(db, 'donors')),
        get(rtdbRef(db, 'hospitals')),
        get(rtdbRef(db, 'bloodRequests')),
        get(rtdbRef(db, 'donations'))
      ])
      raw.users = toList(u.val())
      raw.donors = toList(dnr.val())
      raw.hospitals = toList(hosp.val())
      raw.requests = toList(req.val())
      raw.donations = toList(don.val())
    })
  } catch (e) {
    reportError(e, 'reloadAll')
    toast.error('تعذر تحميل البيانات. حاول مرة أخرى.')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  onAuthStateChanged(auth, async (u) => { myUid.value = u?.uid || ''; await reloadAll() })
  if (auth.currentUser?.uid) { myUid.value = auth.currentUser.uid; await reloadAll() }
})
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --kpi-label:       rgba(0,0,0,.55);
  --kpi-value:       #0f172a;
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px  rgba(220,53,69,.25);
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial !important;
}
.hero-admin{ border: none; box-shadow: none; }
.hero-title{ font-family:'Fredoka',system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial; font-weight:700; }
.kpi-grid{ display:grid; grid-template-columns: repeat(auto-fit, minmax(180px,1fr)); gap:.75rem; }
.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; transition:box-shadow .2s ease, transform .2s ease; }
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }
.card.elevated .card-header{ border-bottom:1px solid rgba(0,0,0,.05); padding:.875rem 1.1rem .25rem 1.1rem; }
.card.elevated .card-body{ padding:1rem 1.1rem 1.1rem; }
.table-modern{ --row-pad-y:.85rem; --row-pad-x:.95rem; border-collapse:separate; border-spacing:0; font-family:'Inter',system-ui; }
.table-modern thead th{ position:sticky; top:0; background:#fff; color:var(--ld-brand); border-bottom:1px solid rgba(0,0,0,.06)!important; padding:var(--row-pad-y) var(--row-pad-x); font-weight:700; }
.table-modern tbody td{ color:#212529; padding:var(--row-pad-y) var(--row-pad-x); vertical-align:middle; border-top:1px solid rgba(0,0,0,.04); }
.table-modern tbody tr:hover{ background: rgba(var(--ld-brand-rgb), .08); }
.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success   { background: rgba(25,135,84,.12);    color:#198754; }
.badge-soft-secondary { background: rgba(108,117,125,.12);  color:#6c757d; }
.badge-soft-danger    { background: rgba(220,53,69,.12);    color:#dc3545; }
:deep(.kpi){ position:relative; overflow:hidden; }
:deep(.kpi .kpi-accent){ height:3px; width:100%; background:var(--ld-brand); }
:deep(.kpi .kpi-value){ font-size:1.6rem; line-height:1.1; font-variant-numeric: tabular-nums; }
:deep(.kpi .kpi-icon){
  position:absolute; top:10px; right:10px; width:42px;height:42px;border-radius:12px;
  display:inline-flex;align-items:center;justify-content:center;
  background:rgba(var(--ld-brand-rgb), .10); border:1px solid rgba(var(--ld-brand-rgb), .22);
  color:var(--ld-brand); box-shadow: inset 0 0 0 2px rgba(255,255,255,.6);
}
.modal{ display:block; }
.modal-backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.35); }
</style>
