<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap" aria-hidden="true">
            <i :class="step==='form' ? 'fas fa-notes-medical' : 'fas fa-paper-plane'"></i>
          </div>
          <h6 class="modal-title fw-bold ms-2">
            {{ step==='form' ? 'نشر طلب جديد' : 'نشر الطلب وتنبيه المتبرعين' }}
          </h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body pt-2">
          <!-- form -->
          <div v-if="step==='form'">
            <div class="row g-3">
              <div class="col-6">
                <label class="form-label small text-primary">فصيلة الدم</label>
                <select v-model="form.bloodType" class="form-select" :class="{ 'is-invalid': touched && !form.bloodType }">
                  <option value="">اختر</option>
                  <option v-for="b in BLOODS" :key="b" :value="b">{{ b }}</option>
                </select>
                <div class="invalid-feedback">يرجى اختيار فصيلة الدم.</div>
              </div>

              <div class="col-6">
                <label class="form-label small text-primary">الكمية</label>
                <div class="input-group">
                  <input v-model.number="form.quantity" type="number" min="1" class="form-control" :class="{ 'is-invalid': touched && !isQtyValid }" />
                  <span class="input-group-text brand-addon">{{ pluralizeBags(form.quantity) }}</span>
                </div>
                <div class="invalid-feedback">أدخل رقمًا صحيحًا (الحد الأدنى 1).</div>
              </div>

              <div class="col-6">
                <label class="form-label small text-primary">درجة الاستعجال</label>
                <select v-model="form.urgency" class="form-select" :class="{ 'is-invalid': touched && !form.urgency }">
                  <option value="">اختر</option>
                  <option value="High">عالية</option>
                  <option value="Medium">متوسطة</option>
                  <option value="Low">منخفضة</option>
                </select>
                <div class="invalid-feedback">يرجى اختيار درجة الاستعجال.</div>
              </div>

              <div class="col-6">
                <label class="form-label small text-primary">نطاق التنبيه</label>
                <div class="input-group">
                  <input v-model.number="radiusKm" type="number" min="1" max="500" class="form-control" />
                  <span class="input-group-text brand-addon">كم</span>
                </div>
                <div class="form-check mt-2">
                  <input id="saveDefault" class="form-check-input" type="checkbox" v-model="saveRadiusDefault" />
                  <label class="form-check-label small" for="saveDefault">حفظه كافتراضي لهذا المستشفى</label>
                </div>
              </div>

              <div class="col-12">
                <label class="form-label small text-primary">ملاحظات</label>
                <textarea v-model.trim="form.notes" class="form-control" rows="3" placeholder="مثال: الوقت المفضل، متطلبات خاصة..."></textarea>
              </div>

              <div class="col-12" v-if="previewCount !== null">
                <div class="small text-dark estimate-line d-flex align-items-center gap-1">
                  <i class="fas fa-map-marker-alt text-primary"></i>
                  <span>ضمن {{ radiusKm }} كم، سيتم تنبيه نحو {{ previewCount }} متبرعًا مطابقًا.</span>
                </div>
              </div>
            </div>
          </div>

          <!-- confirm -->
          <div v-else>
            <p class="mb-2">أنت على وشك نشر طلب جديد:</p>
            <ul class="small mb-3">
              <li><strong>فصيلة الدم:</strong> {{ form.bloodType }}</li>
              <li><strong>الكمية:</strong> {{ form.quantity }} {{ pluralizeBags(form.quantity) }}</li>
              <li><strong>درجة الاستعجال:</strong> {{ urgencyLabel(form.urgency) }}</li>
              <li><strong>نطاق المطابقة:</strong> {{ radiusKm }} كم</li>
              <li><strong>عدد المتبرعين المتوقع تنبيههم:</strong> {{ previewCount }}</li>
            </ul>
            <div class="text-primary small mb-0">
              يتم اختيار المتبرعين حسب توافق فصيلة الدم والمسافة الجغرافية، وسيتم إرسال إشعارات داخل التطبيق وبالبريد الإلكتروني.
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <template v-if="step==='form'">
            <button class="btn btn-secondary" @click="close" :disabled="saving">إلغاء</button>
            <button class="btn btn-primary brand-cta" :disabled="saving || !canProceed" @click="goConfirm">
              <span v-if="!saving"><i class="fas fa-eye me-2"></i>مراجعة ونشر</span>
              <span v-else class="d-inline-flex align-items-center gap-2">جارٍ الحفظ... <i class="fas fa-spinner fa-spin"></i></span>
            </button>
          </template>
          <template v-else>
            <button class="btn btn-secondary" @click="step='form'" :disabled="saving">رجوع</button>
            <button class="btn btn-success" :disabled="saving" @click="save">
              <span v-if="!saving"><i class="fas fa-check me-2"></i>تأكيد</span>
              <span v-else class="d-inline-flex align-items-center gap-2">جارٍ التنفيذ... <i class="fas fa-spinner fa-spin"></i></span>
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { db } from '@/lib/firebase'
import { withSpinner } from '@/lib/spinner'
import { createBloodRequest, saveHospitalNotifyRadius } from '@/services/requestService'
import { estimateMatchCount, matchDonorsAndNotify } from '@/services/matchingService'

const props = defineProps({
  show: { type: Boolean, default: false },
  hospital: { type: Object, default: null },
  users: { type: Array, default: () => [] },
  donors: { type: Array, default: () => [] },
  defaultRadiusKm: { type: Number, default: 50 },
  myUid: { type: String, default: '' }
})
const emit = defineEmits(['update:show', 'saved', 'error'])

const BLOODS = ['O+','O-','A+','A-','B+','B-','AB+','AB-']
const step = ref('form')
const saving = ref(false)
const touched = ref(false)
const form = reactive({ bloodType: '', quantity: 1, urgency: '', notes: '' })
const radiusKm = ref(props.defaultRadiusKm || 50)
const saveRadiusDefault = ref(false)
const previewCount = ref(null)

const hospitalId = computed(() => props.hospital?._key || props.hospital?.key || null)
const hospitalLoc = computed(() => props.hospital?.location || null)
const isQtyValid = computed(() => Number.isFinite(form.quantity) && form.quantity >= 1)
const canProceed = computed(() => !!hospitalId.value && !!form.bloodType && !!form.urgency && isQtyValid.value)
const pluralizeBags = (q)=>((Number(q)||0)===1?'كيس':'أكياس')
const urgencyLabel = (u = '') => {
  const v = String(u).toLowerCase()
  if (v === 'high') return 'عالية'
  if (v === 'low') return 'منخفضة'
  return 'متوسطة'
}

function close(){ if (!saving.value) emit('update:show', false) }
function goConfirm(){ touched.value=true; if(!canProceed.value) return; step.value='confirm' }

async function save(){
  touched.value=true
  if (!canProceed.value) return
  saving.value=true
  try {
    if (saveRadiusDefault.value && hospitalId.value) {
      await saveHospitalNotifyRadius(db, hospitalId.value, Number(radiusKm.value)||50).catch(()=>{})
    }
    const request = await withSpinner(async () => {
      return await createBloodRequest(db, {
        hospitalId: hospitalId.value,
        bloodType: form.bloodType,
        quantity: Number(form.quantity)||1,
        urgency: form.urgency,
        notes: form.notes||''
      })
    })

    const { matches, emailed } = await matchDonorsAndNotify({
      db,
      request,
      hospital: props.hospital || {},
      donors: props.donors || [],
      users: props.users || [],
      radiusKm: Number(radiusKm.value) || 50,
      myUid: props.myUid || ''
    })

    emit('saved', { request, matches, emailed })
    emit('update:show', false)
  } catch (e) {
    console.error(e)
    emit('error', 'تعذر نشر الطلب.')
  } finally {
    saving.value=false
  }
}
function recomputePreview(){
  previewCount.value = estimateMatchCount({
    donors: props.donors || [],
    users: props.users || [],
    bloodType: form.bloodType || '',
    hospitalLoc: hospitalLoc.value,
    radiusKm: Number(radiusKm.value)||50
  })
}
watch([() => form.bloodType, () => radiusKm.value, () => props.hospital, () => props.show], () => {
  if (!props.show) return
  recomputePreview()
}, { immediate: true })
</script>

<style scoped>
.brand-modal .modal-content{ border: 1px solid rgba(0,0,0,.06); border-radius: 16px; background: #fff; }
.brand-modal .modal-header{ position: relative; padding: 1rem 1rem .25rem 1rem; padding-inline-end: 54px; }
.brand-modal .modal-body{ padding: .5rem 1rem 1rem 1rem; }
.brand-modal .modal-footer{ padding: 0 1rem 1rem 1rem; }
.brand-modal .brand-icon-wrap{
  width: 44px; height: 44px; border-radius: 12px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--ld-brand); background: rgba(var(--ld-brand-rgb), .10);
  border: 1px solid rgba(var(--ld-brand-rgb), .25);
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.7);
}
.brand-cta{ padding-inline: 1rem; border-radius: 10px; }
.brand-close{
  position: absolute;
  top: 10px;
  right: 12px;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(0,0,0,.12);
  background: #fff;
  color: #6c757d;
  margin: 0 !important;
}
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-modal .modal-dialog{ margin: 1.5rem auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
.modal-dialog-zoom{ transform: scale(.96); transition: transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform: scale(1); }
/* inputs */
.form-label { color: var(--bs-primary) !important; }
.form-control, .form-select, textarea { border-radius: 10px; }
.input-group-text.brand-addon{ background: transparent !important; color: var(--bs-primary) !important; border-color: #ced4da; }
.estimate-line { color: var(--bs-body-color, #70747f); }
</style>
