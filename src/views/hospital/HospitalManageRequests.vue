<template>
  <div class="container-fluid py-4 brand-scope">
    <!-- Header -->
    <div
      class="hero-admin bg-transparent text-dark px-1 px-md-2 pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-end gap-3 border-bottom"
    >
      <div>
        <h1 class="hero-title mb-1 text-dark">إدارة الطلبات</h1>
        <div class="small text-primary">
          إنشاء الطلبات وتعديلها وجدولة المواعيد ومتابعة الإنجاز الجزئي وتنبيه المتبرعين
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
          <option value="open">المفتوحة والجزئية</option>
          <option value="completed">مكتملة</option>
          <option value="canceled">ملغية</option>
          <option value="all">الكل</option>
        </select>

        <select v-model="filters.blood" class="form-select form-select-sm w-auto" aria-label="فصيلة الدم" :disabled="loading">
          <option value="">كل فصائل الدم</option>
          <option v-for="b in BLOODS" :key="b" :value="b">{{ b }}</option>
        </select>

        <select v-model="filters.urgency" class="form-select form-select-sm w-auto" aria-label="درجة الاستعجال" :disabled="loading">
          <option value="">أي درجة استعجال</option>
          <option value="high">عالية</option>
          <option value="medium">متوسطة</option>
          <option value="low">منخفضة</option>
        </select>

        <div class="input-group input-group-sm w-auto">
          <span class="input-group-text"><i class="fas fa-search"></i></span>
          <input
            v-model.trim="filters.q"
            type="search"
            class="form-control"
            placeholder="ابحث في الملاحظات..."
            :disabled="loading"
          />
        </div>

        <button class="btn btn-primary btn-sm" :disabled="loading" @click="reloadAll" title="تحديث البيانات">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i>
        </button>

        <button class="btn btn-primary btn-sm" @click="openAdd" :disabled="loading" title="إنشاء طلب جديد">
          <i class="fas fa-plus me-1"></i> طلب جديد
        </button>
      </div>
    </div>

    <!-- Table -->
    <div class="card elevated brand-shadow">
      <div class="card-header bg-transparent d-flex justify-content-between align-items-center pb-2">
        <h6 class="m-0 fw-semibold card-title text-dark">الطلبات</h6>
        <small class="text-primary">{{ filteredRequests.length }} نتيجة</small>
      </div>

      <div class="card-body p-0">
        <div v-if="!filteredRequests.length" class="p-3 text-muted small">
          لا توجد طلبات حسب عوامل التصفية المحددة.
        </div>

        <div v-else class="table-responsive">
          <table class="table table-modern mb-0 align-middle">
            <thead>
              <tr>
                <th>الدم</th>
                <th>الكمية</th>
                <th>الاستعجال</th>
                <th>الإنجاز</th>
                <th>الموعد القادم</th>
                <th>الحالة</th>
                <th>تاريخ الإنشاء</th>
                <th class="text-end">الإجراءات</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="r in filteredRequests" :key="r._key">
                <td>
                  <span class="badge badge-soft-brand">{{ r.bloodType }}</span>
                </td>

                <td>
                  {{ r.quantity }}
                  <small class="text-muted ms-1">{{ pluralizeBags(r.quantity) }}</small>
                </td>

                <td>
                  <span class="badge text-primary" :class="urgencyBadgeBg(r.urgency)">{{ capUrgency(r.urgency) }}</span>
                </td>

                <!-- Fulfillment -->
                <td style="min-width:320px;">
                  <div class="d-flex flex-column gap-1">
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
                      <small class="text-muted">{{ r.fulfilledUnits || 0 }}/{{ r.quantity }}</small>
                    </div>

                    <div class="d-flex align-items-center gap-2">
                      <small v-if="isPartial(r)" class="text-warning fw-semibold">جزئي</small>
                      <button
                        class="btn btn-outline-primary btn-xs"
                        @click.stop="openFulfillModal(r)"
                        :disabled="isCanceled(r) || isCompleted(r) || isBusy(r)"
                        title="تحديث الوحدات المنجزة (يدعم الإنجاز الجزئي)"
                      >
                        <i class="fas fa-prescription-bottle-medical me-1"></i> تحديث
                      </button>

                      <button
                        class="btn btn-outline-secondary btn-xs"
                        @click.stop="openConfirm('recalc', r)"
                        :disabled="isBusy(r)"
                        title="إعادة حساب الوحدات المنجزة من التبرعات المكتملة"
                      >
                        <i :class="['fas','fa-calculator', isBusy(r) ? 'fa-spin' : '']"></i>
                        إعادة حساب
                      </button>
                    </div>
                  </div>
                </td>

                <!-- Next appointment -->
                <td style="min-width:220px;">
                  <div class="d-flex flex-column">
                    <small class="text-muted" v-if="nextAppointment(r)">
                      {{ dt(nextAppointment(r).scheduledTime) }}
                      <span class="ms-1">•</span>
                      <span class="ms-1">{{ donorDisplay(nextAppointment(r).donorUid) }}</span>
                    </small>
                    <small class="text-muted" v-else>—</small>

                    <div class="mt-1">
                      <button
                        class="btn btn-outline-dark btn-xs"
                        @click.stop="openScheduleModal(r)"
                        :disabled="isCanceled(r) || isCompleted(r) || isBusy(r)"
                        title="جدولة موعد التبرع (المستشفى يحدد الوقت)"
                      >
                        <i class="fas fa-calendar-plus me-1"></i> جدولة
                      </button>
                    </div>
                  </div>
                </td>

                <!-- Status -->
                <td>
                  <span
                    class="badge"
                    :class="{
                      'badge-soft-secondary': isOpen(r) || isPartial(r),
                      'badge-soft-success':   isCompleted(r),
                      'badge-soft-danger':    isCanceled(r)
                    }"
                  >
                    {{ displayStatus(r) }}
                  </span>
                </td>

                <td><small class="text-muted">{{ dt(r.createdAt) }}</small></td>

                <!-- Actions -->
                <td class="text-end">
                  <div class="btn-group btn-group-sm" role="group" aria-label="الإجراءات">
                    <button class="btn btn-outline-primary" @click.stop="openEdit(r)" :disabled="isBusy(r)" title="تعديل الطلب">
                      <i class="fas fa-pen"></i>
                    </button>

                    <button
                      class="btn btn-outline-info"
                      @click.stop="openBoost(r)"
                      :disabled="isBusy(r) || isCanceled(r) || isCompleted(r)"
                      title="تعزيز: تنبيه المتبرعين المتوافقين"
                    >
                      <i class="fas fa-bullhorn"></i>
                    </button>

                    <button
                      v-if="isOpen(r) || isPartial(r)"
                      class="btn btn-outline-success"
                      @click.stop="openConfirm('complete', r)"
                      :disabled="isBusy(r)"
                      title="تحديد كمكتمل"
                    >
                      <i class="fas fa-check"></i>
                    </button>

                    <button
                      v-if="!isCanceled(r)"
                      class="btn btn-outline-danger"
                      @click.stop="openConfirm('cancel', r)"
                      :disabled="isBusy(r)"
                      title="إلغاء الطلب"
                    >
                      <i class="fas fa-ban"></i>
                    </button>

                    <button
                      v-if="isCanceled(r)"
                      class="btn btn-outline-warning"
                      @click.stop="openConfirm('reopen', r)"
                      :disabled="isBusy(r)"
                      title="إعادة فتح الطلب"
                    >
                      <i class="fas fa-undo"></i>
                    </button>

                    <button class="btn btn-outline-danger" @click.stop="openConfirm('delete', r)" :disabled="isBusy(r)" title="حذف الطلب">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="filteredRequests.length" class="p-2 border-top small text-muted">
          <i class="fas fa-lightbulb text-warning me-1"></i>
          نصيحة: استخدم <strong>جدولة</strong> لتحديد وقت الموعد بنفسك، واستخدم
          <strong>تعزيز</strong> لإعادة تنبيه المتبرعين ضمن النطاق المحدد.
        </div>
      </div>
    </div>

    <!-- Existing modals -->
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

    <RequestEditModal
      v-model:show="modals.edit.show"
      :request="modals.edit.request"
      @saved="onEdited"
    />

    <RequestBoostModal
      v-model:show="modals.boost.show"
      :request="modals.boost.request"
      :hospital="myHospital"
      :donors="raw.donors"
      :users="raw.users"
      :default-radius-km="myHospital?.settings?.notifyRadiusKm || 50"
      :my-uid="myUid"
      @done="onBoostDone"
    />

    <!-- Fulfillment modal (partial fulfillment) -->
    <div v-if="modals.fulfill.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h6 class="modal-title">تحديث الإنجاز</h6>
            <button type="button" class="btn-close" @click="closeFulfillModal" :disabled="busyKey!==''"></button>
          </div>

          <div class="modal-body">
            <div class="small text-muted mb-2">
              الطلب: <strong>{{ modals.fulfill.request?._key }}</strong> •
              {{ modals.fulfill.request?.bloodType }} •
              {{ modals.fulfill.request?.quantity }} {{ pluralizeBags(modals.fulfill.request?.quantity) }}
            </div>

            <div class="d-flex align-items-center gap-2">
              <button class="btn btn-outline-secondary btn-sm" @click="fulfillBump(-1)" :disabled="busyKey!==''">−</button>

              <input
                v-model.number="modals.fulfill.units"
                type="number"
                class="form-control form-control-sm"
                style="width:110px"
                :min="0"
                :max="modals.fulfill.max"
                :disabled="busyKey!==''"
              />

              <input
                type="range"
                class="form-range flex-grow-1"
                :min="0"
                :max="modals.fulfill.max"
                step="1"
                v-model.number="modals.fulfill.units"
                :disabled="busyKey!==''"
              />

              <button class="btn btn-outline-secondary btn-sm" @click="fulfillBump(1)" :disabled="busyKey!==''">+</button>
            </div>

            <div class="mt-2">
              <small class="text-muted">
                الحالة الجديدة:
                <strong>{{ requestStatusLabel(computeNextStatus(modals.fulfill.units, modals.fulfill.max, modals.fulfill.request?.status)) }}</strong>
              </small>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeFulfillModal" :disabled="busyKey!==''">إلغاء</button>
            <button
              class="btn btn-primary"
              @click="openConfirm('fulfill', modals.fulfill.request, { units: clamp(modals.fulfill.units, 0, modals.fulfill.max) })"
              :disabled="busyKey!==''"
            >
              حفظ
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.fulfill.show" class="modal-backdrop fade show"></div>

    <!-- Schedule appointment modal (hospital chooses time) -->
    <div v-if="modals.schedule.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h6 class="modal-title mb-0">جدولة موعد</h6>
              <div class="small text-muted">
                وقت يحدده المستشفى • المنطقة الزمنية: <strong>{{ localTz }}</strong>
              </div>
            </div>
            <button type="button" class="btn-close" @click="closeScheduleModal" :disabled="busyKey!==''"></button>
          </div>

          <div class="modal-body">
            <div class="small text-muted mb-3">
              الطلب: <strong>{{ modals.schedule.request?._key }}</strong> •
              {{ modals.schedule.request?.bloodType }} •
              {{ modals.schedule.request?.quantity }} {{ pluralizeBags(modals.schedule.request?.quantity) }}
            </div>

            <div class="row g-2 align-items-end">
              <div class="col-12 col-md-6">
                <label class="form-label small mb-1">المتبرع</label>
                <select v-model="modals.schedule.donorUid" class="form-select form-select-sm" :disabled="busyKey!==''">
                  <option value="">اختر متبرعًا...</option>

                  <optgroup v-if="matchedDonorUids(modals.schedule.request).length" label="المتبرعون المطابقون">
                    <option v-for="uid in matchedDonorUids(modals.schedule.request)" :key="'m-'+uid" :value="uid">
                      {{ donorDisplay(uid) }}
                    </option>
                  </optgroup>

                  <optgroup label="كل المتبرعين">
                    <option v-for="uid in allDonorUids" :key="'a-'+uid" :value="uid">
                      {{ donorDisplay(uid) }}
                    </option>
                  </optgroup>
                </select>
                <div class="form-text" v-if="!modals.schedule.donorUid">
                  اختر متبرعًا (المتبرعون المطابقون يظهرون أولًا عند توفرهم).
                </div>
              </div>

              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">الوحدات</label>
                <input
                  v-model.number="modals.schedule.units"
                  type="number"
                  class="form-control form-control-sm"
                  min="1"
                  :max="Math.max(1, modals.schedule.request?.quantity || 1)"
                  :disabled="busyKey!==''"
                />
              </div>

              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">التاريخ والوقت</label>
                <input
                  v-model="modals.schedule.whenLocal"
                  type="datetime-local"
                  class="form-control form-control-sm"
                  :disabled="busyKey!==''"
                />
              </div>

              <div class="col-12">
                <label class="form-label small mb-1">ملاحظة (اختياري)</label>
                <input
                  v-model.trim="modals.schedule.note"
                  type="text"
                  class="form-control form-control-sm"
                  placeholder="مثال: يرجى الحضور قبل الموعد بـ 10 دقائق"
                  :disabled="busyKey!==''"
                />
              </div>
            </div>

            <hr class="my-3" />

            <div class="fw-semibold mb-2">المواعيد الحالية</div>
            <div v-if="appointmentsForRequest(modals.schedule.request).length === 0" class="text-muted small">
              لا توجد مواعيد لهذا الطلب بعد.
            </div>

            <div v-else class="table-responsive">
              <table class="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>الموعد</th>
                    <th>المتبرع</th>
                    <th>الوحدات</th>
                    <th>الحالة</th>
                    <th class="text-end">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="a in appointmentsForRequest(modals.schedule.request)" :key="a._key">
                    <td>{{ dt(a.scheduledTime) }}</td>
                    <td>{{ donorDisplay(a.donorUid) }}</td>
                    <td>{{ a.units }}</td>
                    <td>
                      <span class="badge badge-soft-secondary" v-if="String(a.status).toUpperCase()==='SCHEDULED'">مجدول</span>
                      <span class="badge badge-soft-success" v-else-if="/COMPLETED|FULFILLED/i.test(String(a.status))">مكتمل</span>
                      <span class="badge badge-soft-danger" v-else-if="/CANCELED/i.test(String(a.status))">ملغي</span>
                      <span class="badge badge-soft-muted" v-else>{{ donationStatusLabel(a.status) }}</span>
                    </td>
                    <td class="text-end">
                      <div class="btn-group btn-group-sm">
                        <button
                          class="btn btn-outline-primary"
                          @click="loadAppointmentIntoForm(a)"
                          :disabled="busyKey!==''"
                          title="تحميل لتغيير الموعد"
                        >
                          <i class="fas fa-pen"></i>
                        </button>

                        <button
                          class="btn btn-outline-success"
                          @click="openConfirm('apptComplete', a)"
                          :disabled="busyKey!=='' || /CANCELED|COMPLETED|FULFILLED/i.test(String(a.status||''))"
                          title="تحديد الموعد كمكتمل"
                        >
                          <i class="fas fa-check"></i>
                        </button>

                        <button
                          class="btn btn-outline-danger"
                          @click="openConfirm('apptCancel', a)"
                          :disabled="busyKey!=='' || /CANCELED/i.test(String(a.status||''))"
                          title="إلغاء الموعد"
                        >
                          <i class="fas fa-ban"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeScheduleModal" :disabled="busyKey!==''">إغلاق</button>

            <button
              class="btn btn-outline-dark"
              @click="clearScheduleForm"
              :disabled="busyKey!==''"
              title="مسح النموذج"
            >
              إعادة ضبط
            </button>

            <button
              class="btn btn-primary"
              @click="openConfirm('apptSave', modals.schedule.request)"
              :disabled="busyKey!=='' || !canSaveAppointment"
            >
              {{ modals.schedule.editingDonationId ? 'حفظ التغييرات' : 'إنشاء موعد' }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="modals.schedule.show" class="modal-backdrop fade show"></div>

    <!-- Universal confirmation modal -->
    <div v-if="confirm.show" class="modal fade show" tabindex="-1" style="display:block;" role="dialog" aria-modal="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h6 class="modal-title">{{ confirm.title }}</h6>
            <button type="button" class="btn-close" @click="closeConfirm" :disabled="busyKey!==''"></button>
          </div>

          <div class="modal-body">
            <p class="mb-0" v-html="confirm.message"></p>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="closeConfirm" :disabled="busyKey!==''">إلغاء</button>
            <button class="btn" :class="confirm.confirmClass" @click="confirmProceed" :disabled="busyKey!==''">
              <i v-if="busyKey!==''" class="fas fa-spinner fa-spin me-1"></i>
              {{ confirm.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="confirm.show" class="modal-backdrop fade show"></div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as rtdbRef, get, update, push, set } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'

import AddRequestModal from '@/components/AddRequestModal.vue'
import RequestEditModal from '@/components/RequestEditModal.vue'
import RequestBoostModal from '@/components/RequestBoostModal.vue'

import { sendAppointmentEmail } from '@/services/appointmentEmailService'

const toast = useToast()

/* ---------------- Constants ---------------- */
const BLOODS = ['O+','O-','A+','A-','B+','B-','AB+','AB-']
const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'محلي'

/* ---------------- Error + logging ---------------- */
function reportError(err, ctx, extra = {}) {
  console.error(`[ManageRequests] ${ctx}`, { err, ...extra, code: err?.code, message: err?.message })
  try { window.__LD_LAST_ERROR = { ctx, err, extra, at: Date.now() } } catch {}
}

/* ---------------- State ---------------- */
const loading = ref(false)
const busyKey = ref('')
const myUid = ref('')

const showAdd = ref(false)

const filters = reactive({
  range: '30',
  status: 'open',
  blood: '',
  urgency: '',
  q: ''
})

const raw = reactive({
  users: [],
  donors: [],
  hospitals: [],
  requests: [],
  donations: [],
  responses: {},
  matches: {}
})

const modals = reactive({
  edit:     { show: false, request: null },
  boost:    { show: false, request: null },
  fulfill:  { show: false, request: null, units: 0, max: 1 },
  schedule: {
    show: false,
    request: null,
    donorUid: '',
    units: 1,
    whenLocal: '',
    note: '',
    editingDonationId: ''
  }
})

const confirm = reactive({
  show: false,
  action: '',
  title: '',
  message: '',
  confirmLabel: '',
  confirmClass: 'btn-primary',
  target: null,
  payload: null
})

/* ---------------- Helpers ---------------- */
const toList = (v) => {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x, i) => ({ _key: String(x.key ?? x._key ?? i), ...x }))
  return Object.keys(v).map(k => ({ _key: k, ...v[k] }))
}
const dt = (ts) => ts ? new Date(Number(ts)).toLocaleString('ar') : '—'
const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')
const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n || 0)))

const capUrgency = (u='') => {
  const v = String(u||'').toLowerCase()
  if (v === 'high') return 'عالية'
  if (v === 'medium') return 'متوسطة'
  if (v === 'low') return 'منخفضة'
  return (String(u||'') || 'متوسطة')
}
const requestStatusLabel = (status = '') => {
  const s = String(status || '').toUpperCase()
  const labels = { ACTIVE: 'نشط', OPEN: 'نشط', PARTIAL: 'جزئي', COMPLETED: 'مكتمل', FULFILLED: 'مكتمل', CANCELED: 'ملغي', CANCELLED: 'ملغي' }
  return labels[s] || 'نشط'
}
const donationStatusLabel = (status = '') => {
  const s = String(status || '').toUpperCase()
  const labels = { PENDING: 'قيد الانتظار', SCHEDULED: 'مجدول', COMPLETED: 'مكتمل', FULFILLED: 'مكتمل', CANCELED: 'ملغي', CANCELLED: 'ملغي' }
  return labels[s] || 'قيد الانتظار'
}

function isBusy(r){ return busyKey.value === (r?._key || r?.key || '') }

/* ---------------- Hospital identity (robust) ---------------- */
const userByUid = computed(() => {
  const map = {}
  raw.users.forEach(u => {
    const uid = String(u.uid || u.userUid || u._key || u.key || '')
    if (uid) map[uid] = u
  })
  return map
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
const myHospitalName = computed(() => myHospital.value?.hospitalName || userByUid.value[String(myUid.value||'')]?.userName || 'المستشفى')

/* ---------------- Date filter ---------------- */
const startMs = computed(() => {
  if (filters.range === 'all') return 0
  const d = new Date()
  d.setDate(d.getDate() - parseInt(filters.range, 10))
  return +d
})
const inRange = (ts) => (!startMs.value || !ts) ? true : Number(ts) >= startMs.value

/* ---------------- Request normalization + status ---------------- */
function normalizeRequest(r){
  const q  = Math.max(1, Number(r.quantity || 1))
  const fu = Math.max(0, Number(r.fulfilledUnits ?? 0))
  const rawS = String(r.status || 'ACTIVE').toUpperCase()

  let status = rawS
  if (rawS === 'CANCELED') status = 'CANCELED'
  else if (rawS === 'COMPLETED') status = 'COMPLETED'
  else {
    if (fu <= 0) status = 'ACTIVE'
    else if (fu >= q) status = 'COMPLETED'
    else status = 'PARTIAL'
  }

  return {
    ...r,
    _key: r._key || r.key,
    bloodType: (r.bloodType || '').toUpperCase(),
    urgency: (r.urgency || 'MEDIUM').toString().toUpperCase(),
    quantity: q,
    fulfilledUnits: Math.min(fu, q),
    status
  }
}

const myRequests = computed(() =>
  raw.requests
    .filter(r => !myHospitalId.value ? true : String(r.hospitalId) === String(myHospitalId.value))
    .filter(r => inRange(r.createdAt))
    .map(normalizeRequest)
    .sort((a,b)=>(Number(b.createdAt||0))-(Number(a.createdAt||0)))
)

/* ---------------- Status helpers ---------------- */
const isOpen      = (r)=>/ACTIVE|OPEN/i.test(r.status||'')
const isPartial   = (r)=>/PARTIAL/i.test(r.status||'')
const isCompleted = (r)=>/COMPLETED|FULFILLED/i.test(r.status||'')
const isCanceled  = (r)=>/CANCELED/i.test(r.status||'')
const displayStatus = (r)=> isCanceled(r) ? 'ملغي' : isCompleted(r) ? 'مكتمل' : isPartial(r) ? 'جزئي' : 'نشط'

const urgencyBadgeBg = (u)=> (/HIGH/i.test(u||''))?'badge-urgency-high':(/MEDIUM/i.test(u||''))?'badge-urgency-medium':(/LOW/i.test(u||''))?'badge-urgency-low':'badge-soft-muted'

const requestFulfillmentPct = (r)=>{
  const q = Number(r.quantity||0)
  const fu = Number(r.fulfilledUnits||0)
  return !q ? 0 : Math.min(100, Math.round((fu / q) * 100))
}

function computeNextStatus(units, qty, current){
  const cur = String(current || '').toUpperCase()
  if (cur === 'CANCELED') return 'CANCELED'
  if (units <= 0) return 'ACTIVE'
  if (units >= qty) return 'COMPLETED'
  return 'PARTIAL'
}

/* ---------------- Filters ---------------- */
const filteredRequests = computed(() => {
  const q = (filters.q||'').toLowerCase()
  const wantUrg = String(filters.urgency||'').toLowerCase()

  return myRequests.value.filter(r => {
    if (filters.status === 'open'      && !(isOpen(r) || isPartial(r))) return false
    if (filters.status === 'completed' && !isCompleted(r)) return false
    if (filters.status === 'canceled'  && !isCanceled(r)) return false
    if (filters.blood && String(r.bloodType) !== String(filters.blood)) return false

    if (wantUrg) {
      const u = String(r.urgency||'').toLowerCase()
      if (wantUrg === 'high' && u !== 'high') return false
      if (wantUrg === 'medium' && u !== 'medium') return false
      if (wantUrg === 'low' && u !== 'low') return false
    }

    if (q && !String(r.notes||'').toLowerCase().includes(q)) return false
    return true
  })
})

/* ---------------- Donor display helpers ---------------- */
const allDonorUids = computed(() => {
  const s = new Set()
  raw.donors.forEach(d => {
    const uid = String(d.userUid || d.uid || d._key || d.key || '')
    if (uid) s.add(uid)
  })
  return Array.from(s)
})

function donorDisplay(uid){
  const k = String(uid || '')
  const u = userByUid.value[k]
  if (!k) return '—'
  if (!u) return `متبرع (${k.slice(0, 6)}…)`
  return u.fullName || u.name || u.displayName || u.userName || u.email || `متبرع (${k.slice(0, 6)}…)`
}

function matchedDonorUids(request){
  const rid = request?._key
  if (!rid) return []
  const m = raw.matches?.[rid]
  if (!m) return []
  if (Array.isArray(m)) {
    return m.map(x => String(x?.donorUid || x?.uid || x?._key || x?.key || '')).filter(Boolean)
  }
  if (typeof m === 'object') {
    return Object.keys(m).map(k => String(m[k]?.donorUid || k)).filter(Boolean)
  }
  return []
}

/* ---------------- Appointments (donations) ---------------- */
function normalizeDonation(d){
  return {
    ...d,
    _key: d._key || d.key,
    donorUid: d.donorUid || d.userUid || d.uid,
    units: Math.max(1, Number(d.units || d.quantity || 1)),
    scheduledTime: Number(d.scheduledTime || 0),
    note: String(d.note || d.notes || ''),
    status: String(d.status || 'SCHEDULED').toUpperCase()
  }
}

function appointmentsForRequest(request){
  const rid = request?._key
  if (!rid) return []
  return raw.donations
    .filter(d => String(d.requestId) === String(rid))
    .map(normalizeDonation)
    .sort((a,b)=> (Number(a.scheduledTime||0) - Number(b.scheduledTime||0)))
}

function nextAppointment(request){
  const now = Date.now()
  const list = appointmentsForRequest(request).filter(a =>
    a.scheduledTime && a.scheduledTime >= now && !/CANCELED|COMPLETED|FULFILLED/i.test(a.status)
  )
  return list[0] || null
}

/* ---------------- Modals ---------------- */
function openAdd(){ showAdd.value = true }
function openEdit(r){ modals.edit.request = r; modals.edit.show = true }
function openBoost(r){ modals.boost.request = r; modals.boost.show = true }

function openFulfillModal(r){
  modals.fulfill.request = r
  modals.fulfill.max = Number(r.quantity || 1)
  modals.fulfill.units = clamp(r.fulfilledUnits || 0, 0, modals.fulfill.max)
  modals.fulfill.show = true
}
function closeFulfillModal(){
  modals.fulfill.show = false
  modals.fulfill.request = null
  modals.fulfill.units = 0
  modals.fulfill.max = 1
}
function fulfillBump(delta){
  modals.fulfill.units = clamp(Number(modals.fulfill.units || 0) + delta, 0, modals.fulfill.max)
}

function openScheduleModal(r){
  modals.schedule.show = true
  modals.schedule.request = r
  modals.schedule.editingDonationId = ''
  modals.schedule.donorUid = ''
  modals.schedule.units = 1
  modals.schedule.note = ''
  modals.schedule.whenLocal = ''
}
function closeScheduleModal(){
  modals.schedule.show = false
  modals.schedule.request = null
  clearScheduleForm()
}
function clearScheduleForm(){
  modals.schedule.donorUid = ''
  modals.schedule.units = 1
  modals.schedule.whenLocal = ''
  modals.schedule.note = ''
  modals.schedule.editingDonationId = ''
}
function loadAppointmentIntoForm(a){
  modals.schedule.editingDonationId = a._key
  modals.schedule.donorUid = String(a.donorUid || '')
  modals.schedule.units = Number(a.units || 1)
  modals.schedule.note = String(a.note || '')
  modals.schedule.whenLocal = a.scheduledTime ? toDatetimeLocal(a.scheduledTime) : ''
}

/* datetime-local helper */
function toDatetimeLocal(ms){
  const d = new Date(Number(ms))
  const pad = (n)=> String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function fromDatetimeLocal(v){
  const t = Date.parse(v)
  return Number.isFinite(t) ? t : 0
}

const canSaveAppointment = computed(() => {
  if (!modals.schedule.show) return false
  if (!myHospitalId.value) return false
  if (!modals.schedule.request?._key) return false
  if (!modals.schedule.donorUid) return false
  if (!modals.schedule.whenLocal) return false
  const ts = fromDatetimeLocal(modals.schedule.whenLocal)
  return ts > 0
})

/* ---------------- Universal confirm modal ---------------- */
function openConfirm(action, target, payload = null){
  confirm.show = true
  confirm.action = action
  confirm.target = target
  confirm.payload = payload

  const rid = target?._key || target?.key || ''

  if (action === 'fulfill') {
    const r = target
    const qty = Number(r.quantity || 1)
    const units = clamp(payload?.units ?? 0, 0, qty)
    const next = computeNextStatus(units, qty, r.status)
    confirm.title = 'تأكيد الإنجاز'
    confirm.message =
      `تغيير الوحدات المنجزة للطلب <strong>${rid}</strong> من ` +
      `<strong>${Number(r.fulfilledUnits||0)}/${qty}</strong> إلى <strong>${units}/${qty}</strong>.` +
      `<br/>ستكون الحالة الجديدة <strong>${requestStatusLabel(next)}</strong>.`
    confirm.confirmLabel = 'حفظ'
    confirm.confirmClass = 'btn-primary'
  }
  else if (action === 'recalc') {
    confirm.title = 'إعادة حساب الإنجاز'
    confirm.message = `إعادة حساب الوحدات المنجزة للطلب <strong>${rid}</strong> من المواعيد/التبرعات المكتملة؟`
    confirm.confirmLabel = 'إعادة حساب'
    confirm.confirmClass = 'btn-primary'
  }
  else if (action === 'complete') {
    confirm.title = 'تحديد كمكتمل'
    confirm.message = `هل تريد تحديد الطلب <strong>${rid}</strong> كـ <strong>مكتمل</strong> وتعيين الوحدات المنجزة إلى الكمية المطلوبة؟`
    confirm.confirmLabel = 'إكمال'
    confirm.confirmClass = 'btn-success'
  }
  else if (action === 'cancel') {
    confirm.title = 'إلغاء الطلب'
    confirm.message = `هل تريد إلغاء الطلب <strong>${rid}</strong>؟ سيؤدي ذلك إلى إيقاف التعزيز والجدولة حتى إعادة فتحه.`
    confirm.confirmLabel = 'إلغاء الطلب'
    confirm.confirmClass = 'btn-danger'
  }
  else if (action === 'reopen') {
    confirm.title = 'إعادة فتح الطلب'
    confirm.message = `هل تريد إعادة فتح الطلب <strong>${rid}</strong>؟ سيتم حساب الحالة بناءً على الوحدات المنجزة الحالية.`
    confirm.confirmLabel = 'إعادة فتح'
    confirm.confirmClass = 'btn-warning'
  }
  else if (action === 'delete') {
    confirm.title = 'حذف الطلب'
    confirm.message =
      `أنت على وشك حذف الطلب <strong>${rid}</strong> نهائيًا` +
      ` (${target?.bloodType} • ${target?.quantity} ${pluralizeBags(target?.quantity)} • ${capUrgency(target?.urgency)}).` +
      `<br/><span class="text-danger small">لا يمكن التراجع عن هذا الإجراء.</span>`
    confirm.confirmLabel = 'حذف'
    confirm.confirmClass = 'btn-danger'
  }
  else if (action === 'apptSave') {
    confirm.title = modals.schedule.editingDonationId ? 'حفظ تغييرات الموعد' : 'إنشاء موعد'
    confirm.message =
      `حفظ موعد للطلب <strong>${modals.schedule.request?._key}</strong> مع المتبرع ` +
      `<strong>${donorDisplay(modals.schedule.donorUid)}</strong> في <strong>${dt(fromDatetimeLocal(modals.schedule.whenLocal))}</strong>؟`
    confirm.confirmLabel = modals.schedule.editingDonationId ? 'حفظ التغييرات' : 'إنشاء'
    confirm.confirmClass = 'btn-primary'
  }
  else if (action === 'apptCancel') {
    confirm.title = 'إلغاء الموعد'
    confirm.message =
      `إلغاء موعد المتبرع <strong>${donorDisplay(target?.donorUid)}</strong> في ` +
      `<strong>${dt(target?.scheduledTime)}</strong>?`
    confirm.confirmLabel = 'إلغاء الموعد'
    confirm.confirmClass = 'btn-danger'
  }
  else if (action === 'apptComplete') {
    confirm.title = 'تحديد الموعد كمكتمل'
    confirm.message =
      `تحديد موعد المتبرع <strong>${donorDisplay(target?.donorUid)}</strong> في ` +
      `<strong>${dt(target?.scheduledTime)}</strong> كـ <strong>مكتمل</strong>؟<br/>` +
      `<span class="small text-muted">سيُحتسب ذلك عند إعادة حساب الإنجاز.</span>`
    confirm.confirmLabel = 'تحديد كمكتمل'
    confirm.confirmClass = 'btn-success'
  }
  else {
    confirm.title = 'تأكيد'
    confirm.message = 'هل أنت متأكد؟'
    confirm.confirmLabel = 'تأكيد'
    confirm.confirmClass = 'btn-primary'
  }
}

function closeConfirm(){
  confirm.show = false
  confirm.action = ''
  confirm.title = ''
  confirm.message = ''
  confirm.confirmLabel = ''
  confirm.confirmClass = 'btn-primary'
  confirm.target = null
  confirm.payload = null
}

/* ---------------- DB ops (safe patches) ---------------- */
async function patchRequest(requestId, patch){
  await update(rtdbRef(db, `bloodRequests/${requestId}`), {
    ...patch,
    updatedAt: Date.now()
  })
}

/* ---------------- Notify donor (in-app + email) ---------------- */
async function notifyDonorAppointment({ donorUid, request, donationId, whenTs, units, note }) {
  const donorUser = userByUid.value[String(donorUid || '')] || null
  const donorEmail = (donorUser?.email || '').trim()
  const donorName = donorUser?.userName || donorUser?.fullName || donorUser?.name || 'متبرع'

  // In-app notification
  try {
    const notifRef = push(rtdbRef(db, 'notifications'))
    const notifKey = notifRef.key
    const body = `تمت جدولة موعدك في ${new Date(whenTs).toLocaleString('ar')} (${localTz}).`
    const notif = {
      key: notifKey,
      _key: notifKey,
      userUid: String(donorUid),
      type: 'appointment_scheduled',
      title: 'تمت جدولة الموعد',
      body,
      meta: {
        requestId: String(request?._key || ''),
        donationId: String(donationId || ''),
        hospitalId: String(myHospitalId.value || ''),
        scheduledTime: Number(whenTs || 0),
        units: Number(units || 1)
      },
      status: 'unread',
      sentAt: Date.now()
    }
    await set(notifRef, notif)
  } catch (e) {
    reportError(e, 'notifyDonorAppointment.notification', { donorUid, donationId })
  }

  // Email
  if (!donorEmail) {
    console.warn('[ManageRequests] donor email missing; in-app notification was still created', { donorUid })
    return
  }

  try {
    await sendAppointmentEmail({
      toEmail: donorEmail,
      toName: donorName,
      hospitalName: myHospitalName.value,
      requestId: String(request?._key || ''),
      donationId: String(donationId || ''),
      scheduledAtMs: Number(whenTs || 0),
      timezone: localTz,
      note: String(note || ''),
      bloodType: String(request?.bloodType || ''),
      units: String(units || 1),
      urgency: capUrgency(request?.urgency || ''),
      ctaUrl: `${location.origin}/dashboard/donor`
    })
  } catch (e) {
    reportError(e, 'notifyDonorAppointment.email', { donorUid, donationId, donorEmail })
  }
}

/* ---------------- Proceed ---------------- */
async function confirmProceed(){
  const action = confirm.action
  const target = confirm.target
  const payload = confirm.payload

  try {
    if (action === 'fulfill') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      const qty = Number(r.quantity || 1)
      const units = clamp(payload?.units ?? 0, 0, qty)
      const next = computeNextStatus(units, qty, r.status)

      await patchRequest(rid, { fulfilledUnits: units, status: next })
      toast.success('تم تحديث الإنجاز.')
      closeFulfillModal()
      await reloadAll()
    }

    else if (action === 'recalc') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      const units = raw.donations
        .filter(d => String(d.requestId) === String(rid))
        .map(normalizeDonation)
        .filter(d => /COMPLETED|FULFILLED/i.test(d.status))
        .reduce((acc, d) => acc + Number(d.units || 1), 0)

      const qty = Number(r.quantity || 1)
      const next = computeNextStatus(units, qty, r.status)

      await patchRequest(rid, { fulfilledUnits: clamp(units, 0, qty), status: next })
      toast.success('تمت إعادة حساب الإنجاز.')
      await reloadAll()
    }

    else if (action === 'complete') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      const qty = Number(r.quantity || 1)
      await patchRequest(rid, { status: 'COMPLETED', fulfilledUnits: qty })
      toast.success('تم تحديد الطلب كمكتمل.')
      await reloadAll()
    }

    else if (action === 'cancel') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      await patchRequest(rid, { status: 'CANCELED' })
      toast.success('تم إلغاء الطلب.')
      await reloadAll()
    }

    else if (action === 'reopen') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      const qty = Number(r.quantity || 1)
      const fu = clamp(Number(r.fulfilledUnits || 0), 0, qty)
      const next = computeNextStatus(fu, qty, 'ACTIVE')

      await patchRequest(rid, { status: next, fulfilledUnits: fu })
      toast.success('تمت إعادة فتح الطلب.')
      await reloadAll()
    }

    else if (action === 'delete') {
      const r = target
      const rid = r._key
      busyKey.value = rid

      const updates = {}
      updates[`bloodRequests/${rid}`] = null
      updates[`matches/${rid}`] = null
      updates[`responses/${rid}`] = null

      raw.donations
        .filter(d => String(d.requestId) === String(rid))
        .forEach(d => { updates[`donations/${d._key || d.key}`] = null })

      await update(rtdbRef(db), updates)
      toast.success('تم حذف الطلب.')
      await reloadAll()
    }

    else if (action === 'apptSave') {
      const r = modals.schedule.request
      const rid = r?._key
      if (!rid) throw new Error('معرف الطلب غير موجود')
      if (!myHospitalId.value) throw new Error('المستشفى غير موجود')

      const donorUid = String(modals.schedule.donorUid || '')
      const whenTs = fromDatetimeLocal(modals.schedule.whenLocal)
      const units = clamp(modals.schedule.units, 1, Math.max(1, Number(r.quantity || 1)))
      const note = String(modals.schedule.note || '')

      if (!donorUid || !whenTs) throw new Error('المتبرع أو الوقت غير محدد')

      busyKey.value = modals.schedule.editingDonationId || rid

      let donationId = ''

      if (modals.schedule.editingDonationId) {
        const did = modals.schedule.editingDonationId
        donationId = did

        await update(rtdbRef(db, `donations/${did}`), {
          donorUid,
          requestId: rid,
          hospitalId: myHospitalId.value,
          scheduledTime: whenTs,
          units,
          note,
          status: 'SCHEDULED',
          updatedAt: Date.now()
        })

        // notify donor (in-app + email)
        await notifyDonorAppointment({ donorUid, request: r, donationId: did, whenTs, units, note })

        toast.success('تم تحديث الموعد.')
      } else {
        const donationRef = push(rtdbRef(db, 'donations'))
        const key = donationRef.key
        donationId = key

        const donationPayload = {
          key,
          _key: key,
          donorUid,
          requestId: rid,
          hospitalId: myHospitalId.value,
          scheduledTime: whenTs,
          units,
          note,
          status: 'SCHEDULED',
          createdAt: Date.now(),
          createdBy: myUid.value || ''
        }

        // Save donation
        await set(donationRef, donationPayload)

        // notify donor (in-app + email)
        await notifyDonorAppointment({ donorUid, request: r, donationId: key, whenTs, units, note })

        toast.success('تم إنشاء الموعد.')
      }

      clearScheduleForm()
      await reloadAll()
    }

    else if (action === 'apptCancel') {
      const a = target
      const did = a?._key
      if (!did) return
      busyKey.value = did

      await update(rtdbRef(db, `donations/${did}`), { status: 'CANCELED', updatedAt: Date.now() })
      toast.success('تم إلغاء الموعد.')
      await reloadAll()
    }

    else if (action === 'apptComplete') {
      const a = target
      const did = a?._key
      if (!did) return
      busyKey.value = did

      await update(rtdbRef(db, `donations/${did}`), { status: 'COMPLETED', completedAt: Date.now(), updatedAt: Date.now() })
      toast.success('تم تحديد الموعد كمكتمل.')
      await reloadAll()
    }
  } catch (e) {
    reportError(e, 'confirmProceed', { action })
    toast.error(e?.message ? `فشل الإجراء: ${e.message}` : 'فشل الإجراء. حاول مرة أخرى.')
  } finally {
    busyKey.value = ''
    closeConfirm()
  }
}

/* ---------------- Events ---------------- */
function onAddSaved(){ toast.success('تم نشر الطلب.'); reloadAll() }
function onAddError(msg){ toast.error(msg || 'تعذر نشر الطلب.') }

async function onEdited(){
  try {
    await reloadAll()
    toast.success('تم تحديث الطلب.')
  } catch (e) {
    reportError(e, 'onEdited.reloadAll')
    toast.error('تعذر تحديث البيانات بعد التعديل.')
  }
}

function onBoostDone({ matches, emailed }){
  toast.success(`تم إرسال التعزيز. المطابقون: ${matches}، رسائل البريد: ${emailed}`)
}

/* ---------------- Data loading ---------------- */
async function reloadAll(){
  loading.value = true
  try {
    await withSpinner(async () => {
      const [u, dnr, hosp, req, don, resp, mat] = await Promise.all([
        get(rtdbRef(db, 'users')),
        get(rtdbRef(db, 'donors')),
        get(rtdbRef(db, 'hospitals')),
        get(rtdbRef(db, 'bloodRequests')),
        get(rtdbRef(db, 'donations')),
        get(rtdbRef(db, 'responses')),
        get(rtdbRef(db, 'matches'))
      ])
      raw.users     = toList(u.val())
      raw.donors    = toList(dnr.val())
      raw.hospitals = toList(hosp.val())
      raw.requests  = toList(req.val())
      raw.donations = toList(don.val())
      raw.responses = resp.val() || {}
      raw.matches   = mat.val()  || {}
    })
  } catch (e) {
    reportError(e, 'reloadAll')
    toast.error('تعذر تحميل البيانات. حاول مرة أخرى.')
  } finally {
    loading.value = false
  }
}

/* ---------------- Mount ---------------- */
onMounted(async () => {
  onAuthStateChanged(auth, async (u) => {
    myUid.value = u?.uid || ''
    await reloadAll()
  })

  if (auth.currentUser?.uid) {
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
.hero-admin{ border: none; box-shadow: none; }
.hero-title{
  font-family:'Fredoka',system-ui,-apple-system,Segoe UI,Roboto,'Helvetica Neue',Arial;
  font-weight:700;
}
.brand-shadow { box-shadow: var(--ld-shadow-1), var(--ld-shadow-2); }
.card.elevated{
  border:1px solid rgba(0,0,0,.06);
  border-radius:16px;
  background:#fff;
  transition:box-shadow .2s ease, transform .2s ease;
}
.card.elevated:hover{
  transform: translateY(-1px);
  box-shadow: 0 10px 22px rgba(220,53,69,.22), 0 2px 6px rgba(220,53,69,.20);
}
.card.elevated .card-header{
  border-bottom:1px solid rgba(0,0,0,.05);
  padding:.875rem 1.1rem .25rem 1.1rem;
}
.table-modern{
  --row-pad-y:.85rem; --row-pad-x:.95rem;
  border-collapse:separate; border-spacing:0;
}
.table-modern thead th{
  position:sticky; top:0; background:#fff; color:var(--ld-brand);
  border-bottom:1px solid rgba(0,0,0,.06)!important;
  padding:var(--row-pad-y) var(--row-pad-x);
  font-weight:700;
}
.table-modern tbody td{
  color:#212529;
  padding:var(--row-pad-y) var(--row-pad-x);
  vertical-align:middle;
  border-top:1px solid rgba(0,0,0,.04);
}
.table-modern tbody tr:hover{ background: rgba(var(--ld-brand-rgb), .08); }

.progress .bg-brand{ background-color: rgba(var(--ld-brand-rgb), .85) !important; }

.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success   { background: rgba(25,135,84,.12);    color:#198754; }
.badge-soft-secondary { background: rgba(108,117,125,.12);  color:#6c757d; }
.badge-soft-danger    { background: rgba(220,53,69,.12);    color:#dc3545; }
.badge-soft-muted     { background: rgba(0,0,0,.06);        color: rgba(0,0,0,.55); }

.badge-urgency-high   { background: rgba(220,53,69,.14); }
.badge-urgency-medium { background: rgba(255,193,7,.18); }
.badge-urgency-low    { background: rgba(108,117,125,.14); }

.btn-xs{ --bs-btn-padding-y: .15rem; --bs-btn-padding-x: .35rem; --bs-btn-font-size: .7rem; }
.modal{ display:block; }
.modal-backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.35); }
.modal .modal-dialog{ margin-top:10vh; }
</style>
