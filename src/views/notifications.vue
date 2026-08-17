<template>
  <div class="container-fluid py-4 brand-scope">
    <div
      class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom"
    >
      <div>
        <h1 class="hero-title mb-1 text-dark">الإشعارات</h1>
        <div class="small text-primary">تابع آخر تحديثات الطلبات والمحادثات</div>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="btn-group btn-group-sm" role="tablist" aria-label="تصفية الإشعارات">
          <button class="btn btn-filter" :class="{ active: filterMode==='all' }" @click="filterMode='all'">الكل</button>
          <button class="btn btn-filter" :class="{ active: filterMode==='unread' }" @click="filterMode='unread'">غير المقروءة</button>
          <button class="btn btn-filter" :class="{ active: filterMode==='read' }" @click="filterMode='read'">المقروءة</button>
        </div>

        <div class="dropdown">
          <button class="btn btn-light btn-sm dropdown-toggle" data-bs-toggle="dropdown">ترتيب</button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li><button class="dropdown-item" :class="{active: sortMode==='new'}"  @click="sortMode='new'">الأحدث أولًا</button></li>
            <li><button class="dropdown-item" :class="{active: sortMode==='old'}"  @click="sortMode='old'">الأقدم أولًا</button></li>
            <li><button class="dropdown-item" :class="{active: sortMode==='stat'}" @click="sortMode='stat'">حسب الحالة</button></li>
          </ul>
        </div>

        <button class="btn btn-outline-dark btn-sm" @click="refreshNow" :disabled="busy">
          <i class="fas fa-rotate me-1"></i> تحديث
        </button>
        <button class="btn btn-primary btn-sm" :disabled="markableCount===0 || busy" @click="markAllRead">
          تحديد {{ markableCount }} كمقروء
        </button>
      </div>
    </div>

    <div v-if="uiList.length===0" class="empty-wrap text-center">
      <div class="empty-card card elevated brand-shadow p-5 bg-white">
        <i class="far fa-bell fa-3x text-primary mb-3"></i>
        <h5 class="mb-1">لا توجد إشعارات جديدة</h5>
        <p class="text-muted mb-0 small">لا توجد إشعارات لعرضها.</p>
      </div>
    </div>

    <div v-else class="row g-3">
      <div class="col-12" v-for="n in uiList" :key="n.key">
        <div
          class="card elevated brand-shadow notif-card"
          :class="{ unread: n.__unread }"
          role="button"
          @click="!busy && openDetail(n)"
        >
          <div class="card-body py-3">
            <div class="d-flex align-items-start gap-3">
              <span class="dot mt-1" :class="{ unread: n.__unread }" aria-hidden="true"></span>

              <div class="flex-grow-1 min-w-0">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <div class="text-wrap">
                    <h6 class="mb-1 fw-semibold text-dark">
                      {{ n.title || n.content || 'إشعار' }}
                    </h6>
                    <div class="small text-muted text-truncate-2" v-if="n.body && !n.html" :title="n.body">
                      {{ n.body }}
                    </div>
                    <div class="small text-muted text-truncate-2" v-else-if="n.preview" :title="n.preview">
                      {{ n.preview }}
                    </div>
                  </div>
                  <small class="text-muted flex-shrink-0">{{ friendly(n.sentAt) }}</small>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-2 mt-1 small">
                  <span class="badge chip" :class="n.__unread ? 'chip-sent' : 'chip-read'">
                    {{ n.__unread ? 'غير مقروء' : 'مقروء' }}
                  </span>

                  <span class="badge chip" :class="chipClass(n.status)">{{ statusLabel(n.status) }}</span>
                  <span v-if="n.type" class="badge bg-light text-dark border">{{ typeLabel(n.type) }}</span>

                  <span v-if="listHospitalName(n)" class="text-muted">{{ listHospitalName(n) }}</span>
                  <span v-if="listRequestLabel(n)" class="text-muted">{{ listRequestLabel(n) }}</span>
                  <span v-if="listDonationLabel(n)" class="text-muted">{{ listDonationLabel(n) }}</span>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-3 mt-2 small">
                  <!-- FIX: explicit open -->
                  <button class="btn btn-link p-0" :disabled="busy" @click.stop="openDetail(n)">
                    <i class="far fa-eye me-1"></i> فتح
                  </button>
                  <span class="sep">•</span>

                  <button class="btn btn-link p-0" :disabled="busy" @click.stop="toggleRead(n)">
                    <i class="me-1" :class="n.__unread ? 'far fa-circle' : 'fas fa-check-circle'"></i>
                    {{ n.__unread ? 'تحديد كمقروء' : 'تحديد كغير مقروء' }}
                  </button>
                  <span class="sep">•</span>

                  <!-- Archive confirmation trigger -->
                  <button class="btn btn-link text-danger p-0" :disabled="busy" @click.stop="openConfirm('archive', n)">
                    <i class="far fa-trash-alt me-1"></i> أرشفة
                  </button>
                  <span class="sep">•</span>

                  <!-- Delete confirmation trigger -->
                  <button class="btn btn-link text-danger p-0" :disabled="busy" @click.stop="openConfirm('delete', n)">
                    <i class="fas fa-trash me-1"></i> حذف
                  </button>
                </div>
              </div>
            </div>
          </div> <!--/card-body-->
        </div>
      </div> <!--/col-->
    </div>

    <!-- Detail modal -->
    <div
      v-if="detail.show"
      class="modal fade show d-block ld-modal brand-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="closeDetail"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="brand-accent"></div>

          <div class="modal-header border-0 pb-0 align-items-start">
            <div class="brand-icon-wrap" :class="detailChipKind">
              <i :class="detailIcon"></i>
            </div>
            <div class="ms-2 min-w-0">
              <h5 class="modal-title fw-bold text-wrap mb-1">
                {{ detail.n?.title || detail.n?.content || 'إشعار' }}
              </h5>
              <div class="small text-muted">
                {{ fullDate(detail.n?.sentAt) }}
                <span class="mx-2">•</span>

                <span class="badge chip" :class="detail.n?.__unread ? 'chip-sent' : 'chip-read'">
                  {{ detail.n?.__unread ? 'غير مقروء' : 'مقروء' }}
                </span>

                <span class="badge chip ms-1" :class="chipClass(detail.n?.status)">{{ statusLabel(detail.n?.status) }}</span>
                <span v-if="detail.n?.type" class="badge bg-light text-dark border ms-1">{{ typeLabel(detail.n?.type) }}</span>
              </div>
            </div>
            <button type="button" class="btn brand-close ms-auto" @click="closeDetail" aria-label="إغلاق">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body pt-2">
            <div v-if="detail.n?.html" class="mb-3 notif-html" v-html="detail.n.html"></div>
            <div v-else-if="detail.n?.body" class="mb-3 notif-text">{{ detail.n.body }}</div>
            <div v-else-if="detail.n?.preview" class="mb-3 notif-text">{{ detail.n.preview }}</div>

            <div v-if="displayRows(detail.n).length" class="mb-3">
              <div class="fw-semibold mb-1">التفاصيل</div>
              <table class="table table-sm table-striped mb-0">
                <tbody>
                  <tr v-for="row in displayRows(detail.n)" :key="row.k">
                    <th class="w-25">{{ row.k }}</th>
                    <td>
                      <template v-if="row.isLink">
                        <a :href="row.v" target="_blank" rel="noopener">{{ row.v }}</a>
                      </template>
                      <template v-else>
                        {{ row.v }}
                      </template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="d-flex flex-wrap gap-2">
              <button v-if="ctaLabel" class="btn btn-primary btn-sm" @click="goToCTA(detail.n)">
                <i class="fas fa-arrow-right me-1"></i> {{ ctaLabel }}
              </button>

              <a
                v-if="detail.n?.meta?.cta_url && isUrl(detail.n.meta.cta_url)"
                class="btn btn-outline-secondary btn-sm"
                :href="detail.n.meta.cta_url"
                target="_blank"
                rel="noopener"
              >
                فتح الرابط
              </a>

              <button class="btn btn-outline-success btn-sm" :disabled="busy" @click="markRead(detail.n)" v-if="detail.n?.__unread">
                <i class="fas fa-check me-1"></i> تحديد كمقروء
              </button>
              <button class="btn btn-outline-secondary btn-sm" :disabled="busy" @click="markUnread(detail.n)" v-else>
                <i class="far fa-circle me-1"></i> تحديد كغير مقروء
              </button>

              <button class="btn btn-outline-danger btn-sm" :disabled="busy" @click="openConfirm('archive', detail.n)">
                <i class="far fa-trash-alt me-1"></i> أرشفة
              </button>

              <button class="btn btn-danger btn-sm" :disabled="busy" @click="openConfirm('delete', detail.n)">
                <i class="fas fa-trash me-1"></i> حذف
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-if="detail.show" class="modal-backdrop fade show ld-backdrop"></div>

    <!-- Confirm modal (Archive/Delete) - FIX: Vue-driven (no Bootstrap dependency) -->
    <div
      v-if="confirm.show"
      class="modal fade show d-block ld-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="closeConfirm"
    >
      <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
        <div class="modal-content shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title">{{ confirmTitle }}</h5>
            <button type="button" class="btn-close" @click="closeConfirm" :disabled="busy"></button>
          </div>
          <div class="modal-body">{{ confirmMessage }}</div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeConfirm" :disabled="busy">إلغاء</button>
            <button type="button" :class="confirmBtnClass" @click="confirmProceed" :disabled="busy">
              <span v-if="!busy">{{ confirmBtnLabel }}</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                جارٍ التنفيذ... <i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="confirm.show" class="modal-backdrop fade show ld-backdrop"></div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useRouter } from 'vue-router'
import { useNotifications } from '@/composables/useNotifications'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, update } from 'firebase/database'

const props = defineProps({ profile: { type: Object, default: null } })

/* FIX: robust uid (works even if profile not passed) */
const uidRef = ref(props.profile?.uid || auth.currentUser?.uid || '')
watch(() => props.profile?.uid, (v) => { if (v) uidRef.value = v }, { immediate: true })
onMounted(() => {
  onAuthStateChanged(auth, (u) => { if (!uidRef.value) uidRef.value = u?.uid || '' })
})

const meUid = computed(() => String(uidRef.value || ''))
const myRole = computed(() => String(props.profile?.role || '').toUpperCase())

const { notifications } = useNotifications(() => meUid.value)

const toast = useToast()
const router = useRouter()
const busy = ref(false)
const filterMode = ref('all')
const sortMode = ref('new')
const refreshTick = ref(0)

/* -------- Utils -------- */
const friendly = (ts) => {
  if (!ts) return '—'
  const diff = Date.now() - Number(ts)
  const sec = Math.floor(diff / 1000)
  if (sec < 60) return `منذ ${sec} ث`
  const min = Math.floor(sec / 60)
  if (min < 60) return `منذ ${min} د`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `منذ ${hr} س`
  const d = Math.floor(hr / 24)
  if (d === 1) return 'أمس'
  if (d < 7) return `منذ ${d} أيام`
  return new Date(ts).toLocaleString('ar')
}
const fullDate = (ts) => (ts ? new Date(Number(ts)).toLocaleString('ar') : '—')
const isUrl = (v) => typeof v === 'string' && /^https?:\/\//i.test(v)
const asText = (v) => (typeof v === 'string' ? v : JSON.stringify(v))
const statusLabel = (s = '') => {
  const k = String(s || '').trim().toLowerCase()
  const labels = {
    unread: 'غير مقروء',
    read: 'مقروء',
    delivered: 'تم التسليم',
    archived: 'مؤرشف',
    sent: 'مرسل'
  }
  return labels[k] || 'مرسل'
}
const typeLabel = (s = '') => {
  const k = String(s || '').trim().toLowerCase()
  if (k.includes('match')) return 'مطابقة'
  if (k.includes('chat') || k.includes('message')) return 'رسالة'
  if (k.includes('donation') || k.includes('donor')) return 'تبرع'
  if (k.includes('appt') || k.includes('schedule')) return 'موعد'
  if (k.includes('summary')) return 'ملخص'
  if (k.includes('request')) return 'طلب'
  return 'إشعار'
}
const urgencyLabel = (s = '') => {
  const k = String(s || '').toLowerCase()
  if (k.includes('high')) return 'عالية'
  if (k.includes('low')) return 'منخفضة'
  if (k.includes('medium')) return 'متوسطة'
  return s || '—'
}
const donationStatusLabel = (s = '') => {
  const k = String(s || '').toUpperCase()
  const labels = {
    SCHEDULED: 'مجدول',
    PENDING: 'قيد الانتظار',
    COMPLETED: 'مكتمل',
    CANCELLED: 'ملغي',
    CANCELED: 'ملغي',
    RESCHEDULE_REQUESTED: 'طلب تغيير الموعد'
  }
  return labels[k] || 'مجدول'
}
const metaKeyLabel = (k) => {
  const labels = {
    units: 'الوحدات',
    bloodType: 'فصيلة الدم',
    urgency: 'درجة الاستعجال',
    distanceKm: 'المسافة',
    status: 'الحالة',
    scheduledTime: 'وقت الموعد',
    completedAt: 'وقت الإكمال',
    createdAt: 'وقت الإنشاء',
    note: 'ملاحظة',
    notes: 'ملاحظات'
  }
  return labels[k] || String(k).replace(/_/g, ' ')
}

/* -------- Ownership + per-user read state -------- */
function isForMe (n) {
  const uid = meUid.value
  const to = String(n.toUid || n.userUid || n.receiverUid || n.targetUid || '')
  if (to === uid) return true
  if (Array.isArray(n.recipients)) return n.recipients.includes(uid)
  if (n.recipients && typeof n.recipients === 'object') return n.recipients[uid] === true
  return false
}

function isReadForMe (n) {
  const uid = meUid.value
  const rb = n.readBy || {}
  const ra = n.readAt || {}
  const readByMe = Array.isArray(rb) ? rb.includes(uid) : !!rb[uid]
  const readAtMe = ra && typeof ra === 'object' ? !!ra[uid] : false
  return readByMe || readAtMe
}

function isMultiRecipient (n) {
  if (Array.isArray(n.recipients)) return n.recipients.length > 1
  if (n.recipients && typeof n.recipients === 'object') return Object.keys(n.recipients).length > 1
  return false
}

/* -------- Name/label caches + resolvers (hide raw IDs) -------- */
const cache = reactive({
  hospitals: {}, // id -> name
  requests: {}, // id -> label
  donations: {} // id -> label
})

async function ensureHospitalName (id) {
  if (!id || cache.hospitals[id]) return
  try {
    const snap = await get(rtdbRef(db, `hospitals/${id}`))
    const v = snap.val() || {}
    cache.hospitals[id] = v.hospitalName || v.name || 'مستشفى'
  } catch { cache.hospitals[id] = 'مستشفى' }
}
async function ensureRequestLabel (id) {
  if (!id || cache.requests[id]) return
  try {
    const snap = await get(rtdbRef(db, `bloodRequests/${id}`))
    const v = snap.val() || {}
    const bt = v.bloodType ? String(v.bloodType).toUpperCase() : '—'
    const qtyNum = Number(v.quantity || 0)
    const qty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : '—'
    const urg = urgencyLabel(v.urgency)
    cache.requests[id] = `طلب • ${bt} • ${qty} ${Number(qty) === 1 ? 'وحدة' : 'وحدات'} • ${urg}`
  } catch { cache.requests[id] = 'طلب' }
}
async function ensureDonationLabel (id) {
  if (!id || cache.donations[id]) return
  try {
    const snap = await get(rtdbRef(db, `donations/${id}`))
    const v = snap.val() || {}
    const when = v.scheduledTime ? new Date(v.scheduledTime).toLocaleString('ar')
      : v.createdAt ? new Date(v.createdAt).toLocaleString('ar') : '—'
    const st = donationStatusLabel(v.status || 'Scheduled')
    cache.donations[id] = `تبرع • ${st} • ${when}`
  } catch { cache.donations[id] = 'تبرع' }
}
function hospitalName (id) {
  if (!id) return ''
  if (!cache.hospitals[id]) ensureHospitalName(id)
  return cache.hospitals[id] || '…'
}
function requestLabel (id) {
  if (!id) return ''
  if (!cache.requests[id]) ensureRequestLabel(id)
  return cache.requests[id] || '…'
}
function donationLabel (id) {
  if (!id) return ''
  if (!cache.donations[id]) ensureDonationLabel(id)
  return cache.donations[id] || '…'
}

/* Helpers to pick IDs from either root or meta */
function pickHospitalId (n) { return n?.hospitalId || n?.meta?.hospitalId || '' }
function pickRequestId (n) { return n?.requestId || n?.meta?.requestId || '' }
function pickDonationId (n) { return n?.donationId || n?.meta?.donationId || '' }

/* List line helpers (no IDs shown) */
function listHospitalName (n) {
  const hid = pickHospitalId(n)
  if (!hid) return ''
  return hospitalName(hid)
}
function listRequestLabel (n) {
  const rid = pickRequestId(n)
  if (!rid) return ''
  return requestLabel(rid)
}
function listDonationLabel (n) {
  const did = pickDonationId(n)
  if (!did) return ''
  return donationLabel(did)
}

/* Detail rows builder (scrubs ID/UID keys) */
function displayRows (n) {
  if (!n) return []
  const rows = []

  const hid = pickHospitalId(n)
  const rid = pickRequestId(n)
  const did = pickDonationId(n)

  if (hid) rows.push({ k: 'المستشفى', v: hospitalName(hid), isLink: false })
  if (rid) rows.push({ k: 'الطلب', v: requestLabel(rid), isLink: false })
  if (did) rows.push({ k: 'التبرع', v: donationLabel(did), isLink: false })

  if (n.distanceKm != null) rows.push({ k: 'المسافة', v: `${n.distanceKm} كم`, isLink: false })

  if (n.meta && typeof n.meta === 'object') {
    for (const [k, v] of Object.entries(n.meta)) {
      const lower = String(k).toLowerCase()
      if (lower.endsWith('id') || lower.endsWith('uid')) continue
      if (lower === 'cta_url' || lower === 'cta_path') continue
      const val = typeof v === 'string' ? v : asText(v)
      rows.push({ k: metaKeyLabel(k), v: val, isLink: isUrl(val) })
    }
  }
  return rows
}

/* -------- Decorate list -------- */
const baseList = computed(() => {
  const rawList = Array.isArray(notifications.value) ? notifications.value : []
  return rawList
    .filter(isForMe)
    .map(n => {
      const nn = { ...n, __unread: !isReadForMe(n) }
      const hid = pickHospitalId(nn); const rid = pickRequestId(nn); const did = pickDonationId(nn)
      if (hid) ensureHospitalName(hid)
      if (rid) ensureRequestLabel(rid)
      if (did) ensureDonationLabel(did)
      return nn
    })
})

const filtered = computed(() => {
  if (filterMode.value === 'unread') return baseList.value.filter(n => n.__unread)
  if (filterMode.value === 'read') return baseList.value.filter(n => !n.__unread)
  return baseList.value
})

const uiList = computed(() => {
  const arr = filtered.value.slice()
  if (sortMode.value === 'new') arr.sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0))
  else if (sortMode.value === 'old') arr.sort((a, b) => (a.sentAt || 0) - (b.sentAt || 0))
  else if (sortMode.value === 'stat') arr.sort((a, b) => String(a.status || '').localeCompare(String(b.status || '')))
  refreshTick.value
  return arr
})

const markableCount = computed(() => filtered.value.filter(n => n.__unread).length)
function refreshNow () { refreshTick.value++ }

/* Chips (backend status chip) */
const chipClass = (s = '') => {
  const k = String(s).trim().toLowerCase()
  if (k === 'read') return 'chip-read'
  if (k === 'delivered') return 'chip-delivered'
  if (k === 'archived') return 'chip-archived'
  return 'chip-sent'
}

/* -------- Detail modal -------- */
const detail = reactive({ show: false, n: null })

const detailIcon = computed(() => {
  const t = String(detail.n?.type || '').toLowerCase()
  if (t.includes('match')) return 'fas fa-hand-holding-heart'
  if (t.includes('chat') || t.includes('message')) return 'fas fa-comments'
  if (t.includes('accept') || t.includes('donor')) return 'fas fa-user-check'
  if (t.includes('appt') || t.includes('schedule')) return 'fas fa-calendar-check'
  return 'fas fa-bell'
})

const detailChipKind = computed(() => {
  const s = String(detail.n?.status || '').toLowerCase()
  if (s === 'archived') return 'danger'
  if (s === 'read') return 'success'
  return ''
})

const ctaLabel = computed(() => {
  const t = String(detail.n?.type || '').toLowerCase()
  if (t.includes('match')) return 'عرض الطلبات المطابقة'
  if (t.includes('chat') || t.includes('message')) return 'فتح الرسائل'
  if (t.includes('accept')) return 'مراجعة التبرع'
  if (t.includes('summary')) return 'فتح لوحة التحكم'
  if (t.includes('appt') || t.includes('schedule')) return 'عرض الموعد'
  return ''
})

function openDetail (n) {
  detail.show = true
  detail.n = n

  const hid = pickHospitalId(n); const rid = pickRequestId(n); const did = pickDonationId(n)
  if (hid) ensureHospitalName(hid)
  if (rid) ensureRequestLabel(rid)
  if (did) ensureDonationLabel(did)

  if (n.__unread) markRead(n)
}
function closeDetail () { detail.show = false; detail.n = null }

/* FIX: routing to match your router/index.js */
function roleHomePath () {
  const r = myRole.value
  if (r === 'DONOR') return '/dashboard/donor'
  if (r === 'HOSPITAL') return '/dashboard/hospital'
  if (r === 'ADMIN' || r === 'SUPERADMIN') return '/dashboard/admin'
  return '/dashboard/home'
}

/* FIX: CTA uses IDs from root OR meta, and uses valid routes */
function goToCTA (n) {
  if (!n) return
  const q = {}
  const rid = pickRequestId(n)
  const did = pickDonationId(n)
  if (rid) q.request = rid
  if (did) q.donation = did

  // allow notifications to override with an internal path if you store it
  const ctaPath = String(n?.meta?.cta_path || '').trim()
  if (ctaPath.startsWith('/')) {
    closeDetail()
    router.push({ path: ctaPath, query: q }).catch(() => {})
    return
  }

  const t = String(n?.type || '').toLowerCase()

  if (t.includes('match')) {
    closeDetail()
    router.push({ name: 'DonorFindRequests', query: q }).catch(() => {})
    return
  }

  if (t.includes('chat') || t.includes('message')) {
    // FIX: /dashboard/chat doesn't exist in your router; use role redirect route
    closeDetail()
    router.push({ name: 'Messages', query: q }).catch(() => {})
    return
  }

  if (t.includes('accept')) {
    closeDetail()
    router.push({ name: 'HospitalDonations', query: q }).catch(() => {})
    return
  }

  if (t.includes('appt') || t.includes('schedule')) {
    // donor appointments alias exists and points to DonorDonations component
    closeDetail()
    router.push({ name: 'DonorAppointments', query: q }).catch(() => {})
    return
  }

  if (t.includes('summary')) {
    closeDetail()
    router.push({ path: roleHomePath() }).catch(() => {})
    return
  }
}

/* -------- Confirm modal state (Vue-driven) -------- */
const confirm = reactive({ show: false, action: '', n: null })
const confirmTitle = computed(() => confirm.action === 'delete' ? 'حذف الإشعار' : 'أرشفة الإشعار')
const confirmMessage = computed(() =>
  confirm.action === 'delete'
    ? 'هل تريد حذف هذا الإشعار نهائيًا؟ لا يمكن التراجع عن هذا الإجراء.'
    : 'هل تريد أرشفة هذا الإشعار؟ يمكنك الرجوع إليه لاحقًا.'
)
const confirmBtnLabel = computed(() => confirm.action === 'delete' ? 'حذف' : 'أرشفة')
const confirmBtnClass = computed(() => confirm.action === 'delete' ? 'btn btn-danger' : 'btn btn-outline-danger')

function openConfirm (action, n) { confirm.show = true; confirm.action = action; confirm.n = n }
function closeConfirm () { if (!busy.value) { confirm.show = false; confirm.action = ''; confirm.n = null } }

async function confirmProceed () {
  const n = confirm.n
  const action = confirm.action
  if (!n?.key) return

  if (action === 'delete') await removeNow(n)
  else await archiveNow(n)

  closeConfirm()
}

/* -------- RTDB mutations (multi-recipient safe) -------- */
async function markRead (n) {
  const uid = meUid.value; if (!uid || !n?.key) return
  const ts = Date.now()
  busy.value = true
  try {
    const p = `notifications/${n.key}`
    const patch = {
      [`${p}/readBy/${uid}`]: true,
      [`${p}/readAt/${uid}`]: ts
    }
    if (!isMultiRecipient(n)) patch[`${p}/status`] = 'read'

    await update(rtdbRef(db), patch)
    n.__unread = false
    if (!isMultiRecipient(n)) n.status = 'read'
  } catch {
    toast.error('تعذر تحديث الإشعار.')
  } finally { busy.value = false }
}

async function markUnread (n) {
  const uid = meUid.value; if (!uid || !n?.key) return
  busy.value = true
  try {
    const p = `notifications/${n.key}`
    const patch = {
      [`${p}/readBy/${uid}`]: null,
      [`${p}/readAt/${uid}`]: null
    }
    if (!isMultiRecipient(n)) patch[`${p}/status`] = 'sent'

    await update(rtdbRef(db), patch)
    n.__unread = true
    if (!isMultiRecipient(n)) n.status = 'sent'
  } catch {
    toast.error('تعذر تحديث الإشعار.')
  } finally { busy.value = false }
}

function toggleRead (n) { n.__unread ? markRead(n) : markUnread(n) }

async function markAllRead () {
  const uid = meUid.value; if (!uid) return
  const ts = Date.now()
  const updates = {}

  filtered.value.forEach(n => {
    if (n.__unread && n.key) {
      const p = `notifications/${n.key}`
      updates[`${p}/readBy/${uid}`] = true
      updates[`${p}/readAt/${uid}`] = ts
      if (!isMultiRecipient(n)) updates[`${p}/status`] = 'read'
      n.__unread = false
      if (!isMultiRecipient(n)) n.status = 'read'
    }
  })

  if (!Object.keys(updates).length) return
  busy.value = true
  try {
    await update(rtdbRef(db), updates)
    toast.success('تم تحديد كل الإشعارات الظاهرة كمقروءة.')
  } catch {
    toast.error('تعذر تحديد الإشعارات كمقروءة.')
  } finally { busy.value = false }
}

async function archiveNow (n) {
  if (!n?.key) return
  busy.value = true
  try {
    const p = `notifications/${n.key}`
    await update(rtdbRef(db), { [`${p}/status`]: 'archived' })
    n.__unread = false
    n.status = 'archived'
    toast.success('تمت أرشفة الإشعار.')
    if (detail.show && detail.n?.key === n.key) closeDetail()
  } catch {
    toast.error('تعذر أرشفة الإشعار.')
  } finally { busy.value = false }
}

async function removeNow (n) {
  if (!n?.key) return
  busy.value = true
  try {
    await update(rtdbRef(db), { [`notifications/${n.key}`]: null })

    // optional optimistic UI removal (safe-guard)
    try {
      if (Array.isArray(notifications.value) && typeof notifications.value.splice === 'function') {
        const idx = notifications.value.findIndex(x => x.key === n.key)
        if (idx >= 0) notifications.value.splice(idx, 1)
      }
    } catch {}

    if (detail.show && detail.n?.key === n.key) closeDetail()
    toast.success('تم حذف الإشعار.')
  } catch {
    toast.error('تعذر حذف الإشعار.')
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.brand-scope{
  --ld-brand: var(--bs-primary);
  --ld-brand-rgb: var(--bs-primary-rgb, 161,13,0);
  --ld-shadow-1: 0 4px 12px rgba(220,53,69,.25);
  --ld-shadow-2: 0 1px 3px  rgba(220,53,69,.25);
}
.hero-admin{ border: none; box-shadow: none; }
.hero-title{
  font-family: 'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial;
  font-weight: 700;
}
.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{
  border: 1px solid rgba(0,0,0,.06);
  border-radius: 16px;
  background: #fff;
  transition: box-shadow .2s ease, transform .2s ease;
}
.card.elevated:hover{ transform: translateY(-1px); box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20); }

.btn-filter{
  background:#fff; border:1px solid var(--ld-brand); color:var(--ld-brand);
}
.btn-filter.active{ background:var(--ld-brand); color:#fff; }

.empty-card{ max-width:520px; margin:0 auto; }

.notif-card{ cursor:pointer; }
.notif-card.unread{ background: rgba(var(--ld-brand-rgb), .06); border-color: rgba(var(--ld-brand-rgb), .25); }

.dot{ width:10px; height:10px; border-radius:50%; border:2px solid #c4c7ce; background:transparent; flex:0 0 auto; }
.dot.unread{ background:var(--ld-brand); border-color:var(--ld-brand); }

.chip{ border:1px solid transparent; }
.chip-sent{ background:#fff3cd; color:#856404; border-color:#ffeeba; }
.chip-delivered{ background:#e7f1ff; color:#0b5ed7; border-color:#b6d2ff; }
.chip-read{ background:#e8f6ec; color:#137a3d; border-color:#bfe6cf; }
.chip-archived{ background:#f8f9fa; color:#6c757d; border-color:#e1e5ea; }

.sep{ color:#adb5bd; }

.text-truncate-2{
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-clamp: 2;
}

.ld-modal{ position:fixed; inset:0; z-index:2050; overflow-y:auto; pointer-events:auto; }
.ld-modal .modal-dialog{ margin:1.5rem auto; pointer-events:auto; }
.ld-backdrop{ z-index:2040; }

.brand-modal .modal-content{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; }
.brand-modal .brand-accent{ height:3px; width:100%; background:var(--ld-brand); border-top-left-radius:16px; border-top-right-radius:16px; }
.modal-dialog-zoom{ transform:scale(.96); transition:transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }

.brand-modal .brand-icon-wrap{
  width:44px; height:44px; border-radius:12px; display:inline-flex; align-items:center; justify-content:center;
  color:var(--ld-brand); background:rgba(var(--ld-brand-rgb),.10); border:1px solid rgba(var(--ld-brand-rgb),.25);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.7);
}
.brand-modal .brand-icon-wrap.success{ color:#198754; background:rgba(25,135,84,.12); border-color:rgba(25,135,84,.25); }
.brand-modal .brand-icon-wrap.danger { color:#dc3545; background:rgba(220,53,69,.12); border-color:rgba(220,53,69,.25); }

.brand-close{
  width:38px; height:38px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center;
  border:1px solid rgba(0,0,0,.12); background:#fff; color:#6c757d;
}
.brand-close:hover{ background:#f8f9fa; color:#343a40; }
.brand-close i{ font-size:15px; line-height:1; }

.notif-text{ white-space:pre-wrap; color:#212529; }
.notif-html :is(p,li,div){ color:#212529; }
</style>
