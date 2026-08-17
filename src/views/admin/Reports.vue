<template>
  <div class="container py-4 reports-page">
    <!-- Page header -->
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <div>
        <h2 class="h4 m-0 text-primary">تقارير الإدارة</h2>
        <div class="text-muted small">إنشاء وتصدير تقارير النظام بصيغة PDF</div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <button class="btn btn-outline-secondary" :disabled="busy" @click="resetFilters">
          <i class="bi-arrow-counterclockwise me-1"></i> إعادة ضبط
        </button>
        <button class="btn btn-primary" :disabled="busy" @click="generate">
          <span v-if="!busy"><i class="bi-graph-up me-1"></i> إنشاء التقرير</span>
          <span v-else class="d-inline-flex align-items-center gap-2">
            <i class="fas fa-spinner fa-spin"></i> جارٍ التحميل...
          </span>
        </button>
        <button class="btn btn-success" :disabled="busy || filteredRows.length===0" @click="exportPdf">
          <i class="bi-filetype-pdf me-1"></i> تصدير PDF
        </button>
      </div>
    </div>

    <!-- Type chooser -->
    <div class="card shadow-sm mb-3">
      <div class="card-body py-3">
        <div class="d-none d-md-flex flex-wrap gap-2">
          <button
            v-for="t in REPORT_TYPES"
            :key="t.key"
            class="btn btn-pill"
            :class="reportType===t.key ? 'btn-primary' : 'btn-outline-primary'"
            @click="reportType = t.key"
          >
            <i :class="t.icon" class="me-2"></i>{{ t.label }}
          </button>
        </div>
        <div class="d-md-none">
          <label class="form-label fw-semibold mb-1">نوع التقرير</label>
          <select class="form-select" v-model="reportType">
            <option v-for="t in REPORT_TYPES" :key="t.key" :value="t.key">{{ t.label }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label fw-semibold">من</label>
            <input type="date" class="form-control" v-model="dateFromStr" />
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label fw-semibold">إلى</label>
            <input type="date" class="form-control" v-model="dateToStr" />
          </div>

          <!-- quick ranges -->
          <div class="col-12 col-lg-4">
            <div class="d-flex flex-wrap gap-2">
              <button class="btn btn-outline-secondary btn-sm" @click="setRange('7d')">آخر 7 أيام</button>
              <button class="btn btn-outline-secondary btn-sm" @click="setRange('30d')">آخر 30 يومًا</button>
              <button class="btn btn-outline-secondary btn-sm" @click="setRange('month')">هذا الشهر</button>
              <button class="btn btn-outline-secondary btn-sm" @click="setRange('ytd')">من بداية السنة</button>
            </div>
          </div>

          <div class="col-6 col-md-3 col-lg-2" v-if="showBloodFilter">
            <label class="form-label fw-semibold">فصيلة الدم</label>
            <select class="form-select" v-model="bloodFilter">
              <option value="">الكل</option>
              <option v-for="b in BLOODS" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2" v-if="showStatusFilter">
            <label class="form-label fw-semibold">الحالة</label>
            <select class="form-select" v-model="statusFilter">
              <option value="">الكل</option>
              <option v-for="s in statusOptions" :key="s" :value="s">{{ statusLabel(s) }}</option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2" v-if="reportType==='users'">
            <label class="form-label fw-semibold">الدور</label>
            <select class="form-select" v-model="roleFilter">
              <option value="">الكل</option>
              <option value="ADMIN">مدير</option>
              <option value="SUPERADMIN">مدير عام</option>
              <option value="HOSPITAL">مستشفى</option>
              <option value="DONOR">متبرع</option>
            </select>
          </div>

          <div class="col-12 col-md">
            <label class="form-label fw-semibold">البحث</label>
            <input
              class="form-control"
              type="search"
              v-model.trim="q"
              placeholder="الاسم أو البريد أو المستشفى أو العنوان أو الملاحظات..."
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="row g-3 mb-3">
      <div class="col-6 col-lg-3">
        <div class="card border-0 soft-shadow stat">
          <div class="card-body">
            <div class="small text-muted">السجلات</div>
            <div class="h4 m-0 fw-bold">{{ filteredRows.length }}</div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3" v-if="reportType==='donations'">
        <div class="card border-0 soft-shadow stat">
          <div class="card-body">
            <div class="small text-muted">الوحدات (المجموع)</div>
            <div class="h4 m-0 fw-bold">{{ summary.units }}</div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3" v-if="reportType==='donations' || reportType==='requests'">
        <div class="card border-0 soft-shadow stat">
          <div class="card-body">
            <div class="small text-muted">مفتوحة</div>
            <div class="h4 m-0 fw-bold">{{ summary.open }}</div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3" v-if="reportType==='donations' || reportType==='requests'">
        <div class="card border-0 soft-shadow stat">
          <div class="card-body">
            <div class="small text-muted">مكتملة / منجزة</div>
            <div class="h4 m-0 fw-bold">{{ summary.done }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Results -->
    <div class="card shadow-sm position-relative">
      <div v-if="busy" class="loading-overlay">
        <div class="spinner-border" role="status"></div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive table-h">
          <table class="table table-striped table-hover align-middle m-0">
            <thead class="table-primary sticky-top">
              <tr>
                <th v-for="c in columns" :key="c.key" class="text-nowrap">{{ c.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!busy && filteredRows.length===0">
                <td :colspan="columns.length" class="text-center text-muted py-4">
                  لا توجد نتائج. عدّل عوامل التصفية ثم اضغط على <strong>إنشاء التقرير</strong>.
                </td>
              </tr>
              <tr v-for="(r, i) in filteredRows" :key="r.__key || i">
                <td v-for="c in columns" :key="c.key" class="text-nowrap">
                  <span v-if="c.type==='datetime'">{{ fmt(r[c.key]) }}</span>
                  <span v-else>{{ formatCell(r, c) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer d-flex justify-content-between small text-muted">
        <div>عرض <strong>{{ filteredRows.length }}</strong> من {{ rows.length }} في تقرير {{ reportTypeLabel(reportType) }}.</div>
        <div>الفترة: {{ fmtDate(dateFrom) }} – {{ fmtDate(endOfDay(dateTo)) }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useToast } from 'vue-toastification'

import { db } from '@/lib/firebase'
import { ref as rtdbRef, get } from 'firebase/database'

import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const toast = useToast()
const busy = ref(false)

const BRAND_NAME = 'Life Drop'

/* Report types:
   - requests => uses your node "bloodRequests"
*/
const REPORT_TYPES = [
  { key: 'donations', label: 'التبرعات', icon: 'bi bi-droplet' },
  { key: 'requests',  label: 'طلبات الدم', icon: 'bi bi-clipboard2-pulse' },
  { key: 'users',     label: 'المستخدمون', icon: 'bi bi-people' },
  { key: 'hospitals', label: 'المستشفيات', icon: 'bi bi-building' }
]
const reportType = ref('donations')

/* date range defaults */
const dateFrom = ref(startOfDay(addDays(new Date(), -30)))
const dateTo   = ref(endOfDay(new Date()))

const dateFromStr = computed({
  get: () => toYYYYMMDD(dateFrom.value),
  set: (v) => { dateFrom.value = startOfDay(new Date(v || new Date())) }
})
const dateToStr = computed({
  get: () => toYYYYMMDD(dateTo.value),
  set: (v) => { dateTo.value = endOfDay(new Date(v || new Date())) }
})

const BLOODS = ['A+','A-','B+','B-','AB+','AB-','O+','O-']

const bloodFilter  = ref('')
const statusFilter = ref('')
const roleFilter   = ref('')
const q = ref('')

/* data */
const rows = ref([])
const columns = ref([])

/* maps (preloaded for joins) */
const usersMap      = ref({})
const donorsMap     = ref({})
const hospitalsMap  = ref({})
const requestsMap   = ref({}) // bloodRequests

/* summaries */
const summary = ref({ open: 0, done: 0, units: 0 })

/* derived */
const showBloodFilter  = computed(() => ['donations', 'requests'].includes(reportType.value))
const showStatusFilter = computed(() => ['donations', 'requests'].includes(reportType.value))

/* status dropdown comes from data (works with Pending/ACTIVE/etc.) */
const statusOptions = computed(() => {
  if (!showStatusFilter.value) return []
  const set = new Set()
  for (const r of rows.value) {
    const s = String(r.status || '').trim()
    if (s) set.add(s)
  }
  return Array.from(set).sort((a,b) => statusLabel(a).localeCompare(statusLabel(b), 'ar'))
})

const filteredRows = computed(() => {
  const ql = q.value.trim().toLowerCase()

  const inRange = (ts) => {
    const t = Number(ts || 0)
    if (!t) return false
    return t >= dateFrom.value.getTime() && t <= dateTo.value.getTime()
  }

  return rows.value.filter(r => {
    const tsKey = r.__tsKey || 'createdAt'
    if (!inRange(r[tsKey])) return false

    if (showBloodFilter.value && bloodFilter.value && String(r.bloodType || '') !== bloodFilter.value) return false

    if (showStatusFilter.value && statusFilter.value) {
      // case-insensitive compare
      if (String(r.status || '').toLowerCase() !== String(statusFilter.value).toLowerCase()) return false
    }

    if (reportType.value === 'users' && roleFilter.value) {
      if (String(r.role || '').toUpperCase() !== String(roleFilter.value).toUpperCase()) return false
    }

    if (ql) {
      const hay = String(r.__search || '').toLowerCase()
      if (!hay.includes(ql)) return false
    }

    return true
  })
})

watch(reportType, () => {
  // reset filters that might not apply
  bloodFilter.value = ''
  statusFilter.value = ''
  roleFilter.value = ''
  q.value = ''
  generate()
})

onMounted(async () => {
  await preloadMaps()
  await generate()
})

/* Actions */
async function generate () {
  busy.value = true
  try {
    // refresh maps so admin sees latest
    await preloadMaps()

    let list = []
    if (reportType.value === 'donations') list = buildDonationsReport()
    else if (reportType.value === 'requests') list = buildRequestsReport()
    else if (reportType.value === 'users') list = buildUsersReport()
    else if (reportType.value === 'hospitals') list = buildHospitalsReport()

    rows.value = list
    columns.value = columnsForType(reportType.value)
    computeSummary()
  } catch (e) {
    console.error(e)
    toast.error('تعذر إنشاء التقرير.')
  } finally {
    busy.value = false
  }
}

function resetFilters () {
  bloodFilter.value = ''
  statusFilter.value = ''
  roleFilter.value = ''
  q.value = ''
  dateFrom.value = startOfDay(addDays(new Date(), -30))
  dateTo.value   = endOfDay(new Date())
}

/* quick ranges */
function setRange(kind) {
  const now = new Date()
  if (kind === '7d')    { dateFrom.value = startOfDay(addDays(now,-7));  dateTo.value=endOfDay(now) }
  if (kind === '30d')   { dateFrom.value = startOfDay(addDays(now,-30)); dateTo.value=endOfDay(now) }
  if (kind === 'month') { const s=new Date(now.getFullYear(), now.getMonth(),1); dateFrom.value=startOfDay(s); dateTo.value=endOfDay(now) }
  if (kind === 'ytd')   { const s=new Date(now.getFullYear(),0,1); dateFrom.value=startOfDay(s); dateTo.value=endOfDay(now) }
}

/* ---------------- Maps + Fetch ---------------- */
async function preloadMaps () {
  // pull everything we need once
  const [uSnap, dSnap, hSnap, rSnap, donSnap] = await Promise.all([
    get(rtdbRef(db, 'users')),
    get(rtdbRef(db, 'donors')),
    get(rtdbRef(db, 'hospitals')),
    get(rtdbRef(db, 'bloodRequests')),
    get(rtdbRef(db, 'donations'))
  ])

  usersMap.value     = uSnap.exists() ? (uSnap.val() || {}) : {}
  donorsMap.value    = dSnap.exists() ? (dSnap.val() || {}) : {}
  hospitalsMap.value = hSnap.exists() ? (hSnap.val() || {}) : {}
  requestsMap.value  = rSnap.exists() ? (rSnap.val() || {}) : {}

  // cache donations raw for report builder (optional but convenient)
  _donationsRaw.value = donSnap.exists() ? (donSnap.val() || {}) : {}
}

/* internal cache */
const _donationsRaw = ref({})

function userLabel(uid) {
  const u = usersMap.value?.[uid]
  if (!u) return uid || '-'
  return u.userName || u.email || uid || '-'
}
function hospitalLabel(uid) {
  const h = hospitalsMap.value?.[uid]
  const u = usersMap.value?.[uid]
  return h?.hospitalName || u?.userName || u?.email || uid || '-'
}
function donorInfo(uid) {
  return donorsMap.value?.[uid] || null
}
function hospitalInfo(uid) {
  return hospitalsMap.value?.[uid] || null
}
function requestInfo(requestId) {
  return requestsMap.value?.[requestId] || null
}

/* -------------- Report Builders (match your DB) -------------- */
function buildDonationsReport () {
  // donations node is keyed by donationId
  const list = normalizeList(_donationsRaw.value)

  return list.map(d => {
    const donationId = d.__key
    const donorUid = String(d.donorUid || '')
    const hospUid = String(d.hospitalId || d.hospitalUid || '')
    const reqId = String(d.requestId || '')

    const req = reqId ? requestInfo(reqId) : null
    const donor = donorUid ? donorInfo(donorUid) : null
    const hosp = hospUid ? hospitalInfo(hospUid) : null

    const createdAt = Number(d.createdAt || d.updatedAt || 0)

    const bloodType = String(req?.bloodType || donor?.bloodType || '')
    const units = Number(req?.quantity || 0) // in your DB, request has "quantity"
    const status = String(d.status || '').trim()

    const notes =
      String(req?.notes || '').trim()

    const row = {
      __key: donationId,
      __tsKey: 'createdAt',
      createdAt,

      donationId,
      donor: userLabel(donorUid),
      donorPhone: donor?.phone || '',
      hospital: hosp?.hospitalName || hospitalLabel(hospUid),
      hospitalPhone: hosp?.phone || '',

      requestId: reqId,
      bloodType,
      units,
      status,
      notes
    }

    row.__search = [
      row.donationId, row.donor, row.donorPhone, row.hospital, row.hospitalPhone,
      row.requestId, row.bloodType, row.status, row.notes
    ].join(' ')

    return row
  })
}

function buildRequestsReport () {
  // your requests node name is "bloodRequests"
  const list = normalizeList(requestsMap.value)

  return list.map(r => {
    const requestId = r.__key
    const hospitalId = String(r.hospitalId || '')
    const hosp = hospitalId ? hospitalInfo(hospitalId) : null

    // some requests can have only updatedAt (your sample has one like that)
    const createdAt = Number(r.createdAt || r.updatedAt || 0)

    const row = {
      __key: requestId,
      __tsKey: 'createdAt',
      createdAt,

      requestId,
      hospital: hosp?.hospitalName || hospitalLabel(hospitalId),
      hospitalPhone: hosp?.phone || '',
      bloodType: String(r.bloodType || ''),
      quantity: Number(r.quantity || 0),
      fulfilledUnits: Number(r.fulfilledUnits || 0),
      urgency: String(r.urgency || ''),
      status: String(r.status || '').trim(),
      notes: String(r.notes || '').trim()
    }

    row.__search = [
      row.requestId, row.hospital, row.hospitalPhone,
      row.bloodType, row.quantity, row.fulfilledUnits,
      row.urgency, row.status, row.notes
    ].join(' ')

    return row
  })
}

function buildUsersReport () {
  const list = normalizeList(usersMap.value)

  return list.map(u => {
    const uid = u.__key
    const role = String(u.role || '').toUpperCase()
    const donor = donorInfo(uid)
    const hosp = hospitalInfo(uid)

    const createdAt = Number(u.createdAt || u.updatedAt || 0)

    const address =
      role === 'DONOR' ? (donor?.address || '') :
      role === 'HOSPITAL' ? (hosp?.address || '') :
      ''

    const bloodType =
      role === 'DONOR' ? (donor?.bloodType || '') : ''

    const phone =
      role === 'DONOR' ? (donor?.phone || u.phone || '') :
      role === 'HOSPITAL' ? (hosp?.phone || u.phone || '') :
      (u.phone || '')

    const row = {
      __key: uid,
      __tsKey: 'createdAt',
      createdAt,

      uid,
      name: u.userName || '-',
      email: u.email || '-',
      role,
      phone,
      bloodType,
      address,
      disabled: !!u.disabled ? 'نعم' : 'لا'
    }

    row.__search = [
      row.uid, row.name, row.email, row.role, row.phone, row.bloodType, row.address, row.disabled
    ].join(' ')

    return row
  })
}

function buildHospitalsReport () {
  const list = normalizeList(hospitalsMap.value)

  return list.map(h => {
    const uid = h.__key
    const u = usersMap.value?.[uid] || {}

    // hospitals node doesn’t always have createdAt; use users.createdAt fallback
    const createdAt = Number(u.createdAt || h.createdAt || h.updatedAt || h.location?.updatedAt || 0)

    const row = {
      __key: uid,
      __tsKey: 'createdAt',
      createdAt,

      uid,
      hospitalName: h.hospitalName || '-',
      address: h.address || '',
      phone: h.phone || '',
      email: u.email || '',
      notifyRadiusKm: Number(h.settings?.notifyRadiusKm ?? 0)
    }

    row.__search = [
      row.uid, row.hospitalName, row.address, row.phone, row.email, row.notifyRadiusKm
    ].join(' ')

    return row
  })
}

/* Columns */
function columnsForType (type) {
  if (type === 'donations') {
    return [
      { key: 'createdAt',    label: 'تاريخ الإنشاء', type: 'datetime' },
      { key: 'donationId',   label: 'رقم التبرع' },
      { key: 'donor',        label: 'المتبرع' },
      { key: 'donorPhone',   label: 'هاتف المتبرع' },
      { key: 'hospital',     label: 'المستشفى' },
      { key: 'hospitalPhone',label: 'هاتف المستشفى' },
      { key: 'requestId',    label: 'رقم الطلب' },
      { key: 'bloodType',    label: 'فصيلة الدم' },
      { key: 'units',        label: 'الوحدات' },
      { key: 'status',       label: 'الحالة' },
      { key: 'notes',        label: 'الملاحظات' }
    ]
  }

  if (type === 'requests') {
    return [
      { key: 'createdAt',      label: 'تاريخ الإنشاء', type: 'datetime' },
      { key: 'requestId',      label: 'رقم الطلب' },
      { key: 'hospital',       label: 'المستشفى' },
      { key: 'hospitalPhone',  label: 'هاتف المستشفى' },
      { key: 'bloodType',      label: 'فصيلة الدم' },
      { key: 'quantity',       label: 'الكمية' },
      { key: 'fulfilledUnits', label: 'المنجز' },
      { key: 'urgency',        label: 'الأولوية' },
      { key: 'status',         label: 'الحالة' },
      { key: 'notes',          label: 'الملاحظات' }
    ]
  }

  if (type === 'users') {
    return [
      { key: 'createdAt', label: 'تاريخ الإنشاء', type: 'datetime' },
      { key: 'uid',       label: 'معرّف المستخدم' },
      { key: 'name',      label: 'الاسم' },
      { key: 'email',     label: 'البريد الإلكتروني' },
      { key: 'role',      label: 'الدور' },
      { key: 'phone',     label: 'الهاتف' },
      { key: 'bloodType', label: 'فصيلة الدم' },
      { key: 'address',   label: 'العنوان' },
      { key: 'disabled',  label: 'معطل' }
    ]
  }

  // hospitals
  return [
    { key: 'createdAt',      label: 'تاريخ الإنشاء', type: 'datetime' },
    { key: 'uid',            label: 'معرّف المستخدم' },
    { key: 'hospitalName',   label: 'المستشفى' },
    { key: 'address',        label: 'العنوان' },
    { key: 'phone',          label: 'الهاتف' },
    { key: 'email',          label: 'البريد الإلكتروني' },
    { key: 'notifyRadiusKm', label: 'نطاق التنبيه (كم)' }
  ]
}

/* Summary */
function computeSummary () {
  const type = reportType.value
  const f = filteredRows.value
  const res = { open: 0, done: 0, units: 0 }

  const norm = (s) => String(s || '').trim().toLowerCase()

  if (type === 'donations') {
    res.units = f.reduce((n, r) => n + Number(r.units || 0), 0)
    res.open  = f.filter(r => ['pending','accepted','in_progress','scheduled'].includes(norm(r.status))).length
    res.done  = f.filter(r => ['completed','fulfilled'].includes(norm(r.status))).length
  } else if (type === 'requests') {
    res.open = f.filter(r => ['active','open'].includes(norm(r.status))).length
    res.done = f.filter(r => ['fulfilled','completed','done'].includes(norm(r.status))).length
  }

  summary.value = res
}

/* PDF */
function exportPdf () {
  try {
    const headLabels = columns.value.map(c => c.label)
    const body = filteredRows.value.map(r =>
      columns.value.map(c => c.type==='datetime' ? fmt(r[c.key]) : formatCell(r, c))
    )

    const landscape = columns.value.length > 7
    const doc = new jsPDF(landscape ? 'l' : 'p', 'pt', 'a4')

    const brand = cssVarRGB('--bs-primary') || [13,110,253]
    doc.setFillColor(...brand)
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F')
    doc.setTextColor(255,255,255)
    doc.setFontSize(18)
    doc.text(`${BRAND_NAME} - تقرير ${reportTypeLabel(reportType.value)}`, 40, 42)
    doc.setFontSize(10)
    doc.text(`الفترة: ${fmtDate(dateFrom.value)} - ${fmtDate(endOfDay(dateTo.value))}`, 40, 60)
    doc.text(`تم الإنشاء: ${fmtDateTime(new Date())}`, 280, 60)

    const stats = []
    if (reportType.value === 'donations') {
      stats.push(`الوحدات: ${summary.value.units}`)
      stats.push(`مفتوحة: ${summary.value.open}`)
      stats.push(`مكتملة: ${summary.value.done}`)
    } else if (reportType.value === 'requests') {
      stats.push(`مفتوحة: ${summary.value.open}`)
      stats.push(`منجزة: ${summary.value.done}`)
    }
    if (stats.length) {
      doc.text(
        stats.join('   -   '),
        doc.internal.pageSize.getWidth() - 40,
        60,
        { align: 'right' }
      )
    }

    autoTable(doc, {
      startY: 90,
      head: [headLabels],
      body,
      styles: { fontSize: 9, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: brand, textColor: [255,255,255] },
      alternateRowStyles: { fillColor: [248,249,250] },
      margin: { left: 40, right: 40, top: 90, bottom: 40 },
      didDrawPage: () => {
        const page = doc.internal.getNumberOfPages()
        doc.setFontSize(9)
        doc.setTextColor(120)
        doc.text(
          `${BRAND_NAME} - صفحة ${page}`,
          doc.internal.pageSize.getWidth() - 40,
          doc.internal.pageSize.getHeight() - 18,
          { align: 'right' }
        )
      }
    })

    doc.save(fileName())
  } catch (e) {
    console.error(e)
    toast.error('تعذر تصدير ملف PDF.')
  }
}

function fileName () {
  const type = reportType.value
  const from = toYYYYMMDD(dateFrom.value).replaceAll('-','')
  const to   = toYYYYMMDD(dateTo.value).replaceAll('-','')
  return `lifedrop_${type}_${from}-${to}.pdf`
}

/* helpers */
function normalizeList(objOrArr) {
  if (!objOrArr) return []
  if (Array.isArray(objOrArr)) {
    return objOrArr.filter(Boolean).map((x, i) => ({ __key: String(i), ...(x || {}) }))
  }
  return Object.keys(objOrArr).map(k => ({ __key: k, ...(objOrArr[k] || {}) }))
}

/* dates */
function addDays(d, n){ const x=new Date(d); x.setDate(x.getDate()+n); return x }
function startOfDay(d){ const x=new Date(d); x.setHours(0,0,0,0); return x }
function endOfDay(d){ const x=new Date(d); x.setHours(23,59,59,999); return x }
function toYYYYMMDD(d){ const x=new Date(d); const m=String(x.getMonth()+1).padStart(2,'0'); const day=String(x.getDate()).padStart(2,'0'); return `${x.getFullYear()}-${m}-${day}` }
function fmt(ts){ return ts ? fmtDateTime(new Date(Number(ts))) : '-' }
function fmtDate(d){ const x=new Date(d); return x.toLocaleDateString('ar',{year:'numeric',month:'short',day:'numeric'}) }
function fmtDateTime(d){ const x=new Date(d); return x.toLocaleString('ar',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) }
function reportTypeLabel(type){
  return REPORT_TYPES.find(t => t.key === type)?.label || 'التقرير'
}
function roleLabel(role) {
  const r = String(role || '').toUpperCase()
  return {
    DONOR: 'متبرع',
    HOSPITAL: 'مستشفى',
    ADMIN: 'مدير',
    SUPERADMIN: 'مدير عام'
  }[r] || role || '-'
}
function statusLabel(status) {
  const s = String(status || '').trim().toLowerCase()
  return {
    pending: 'قيد الانتظار',
    accepted: 'مقبول',
    in_progress: 'قيد التنفيذ',
    scheduled: 'مجدول',
    completed: 'مكتمل',
    fulfilled: 'منجز',
    active: 'نشط',
    open: 'مفتوح',
    done: 'منجز',
    cancelled: 'ملغي',
    canceled: 'ملغي',
    rejected: 'مرفوض',
    expired: 'منتهي',
    disabled: 'معطل'
  }[s] || status || '-'
}
function urgencyLabel(urgency) {
  const u = String(urgency || '').trim().toLowerCase()
  return {
    critical: 'حرجة',
    high: 'عالية',
    medium: 'متوسطة',
    normal: 'عادية',
    low: 'منخفضة'
  }[u] || urgency || '-'
}
function formatCell(row, column) {
  const value = row[column.key]
  if (column.key === 'role') return roleLabel(value)
  if (column.key === 'status') return statusLabel(value)
  if (column.key === 'urgency') return urgencyLabel(value)
  return value ?? '-'
}

/* css var -> rgb */
function cssVarRGB(varName){
  try{
    const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
    if (!v) return null
    if (v.startsWith('#')) return hexToRgb(v)
    if (v.startsWith('rgb')) {
      const [r,g,b] = v.replace(/[^\d,]/g,'').split(',').map(n => parseInt(n,10))
      return [r,g,b]
    }
  } catch {}
  return null
}
function hexToRgb(hex){
  let c = hex.replace('#','')
  if (c.length===3) c = c.split('').map(x => x+x).join('')
  const num = parseInt(c,16)
  return [(num>>16)&255, (num>>8)&255, num&255]
}
</script>

<style scoped>
.reports-page .btn-pill {
  border-radius: 999px;
  padding: .4rem .9rem;
}
.table-h { max-height: 64vh; }
thead.sticky-top th { position: sticky; top: 0; z-index: 2; }

.soft-shadow { box-shadow: 0 .25rem .75rem rgba(0,0,0,.05); }
.stat .card-body { padding: .9rem 1rem; }

.loading-overlay {
  position: absolute; inset: 0;
  background: rgba(255,255,255,.6);
  display: grid; place-items: center;
  z-index: 5;
}
</style>
