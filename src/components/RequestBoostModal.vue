<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-bullhorn"></i></div>
          <h6 class="modal-title fw-bold ms-2">تعزيز الطلب وتنبيه المتبرعين</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <ul class="small mb-3">
            <li><strong>فصيلة الدم:</strong> {{ request?.bloodType }}</li>
            <li><strong>الكمية:</strong> {{ request?.quantity }} {{ pluralizeBags(request?.quantity) }}</li>
            <li><strong>درجة الاستعجال:</strong> {{ urgencyLabel(request?.urgency) }}</li>
          </ul>

          <div class="row g-3 align-items-end">
            <div class="col-6">
              <label class="form-label small text-primary">نطاق التنبيه</label>
              <div class="input-group">
                <input v-model.number="radiusKm" type="number" min="1" max="500" class="form-control" :disabled="busy" />
                <span class="input-group-text brand-addon">كم</span>
              </div>
            </div>
            <div class="col-6">
              <div class="small  text-dark estimate-line d-flex align-items-center gap-1">
                <i class="fas fa-map-marker-alt text-primary "></i>
                <span>المطابقون المتوقعون: <strong>{{ previewCount }}</strong></span>
              </div>
            </div>
          </div>

          <div class="alert alert-info small mt-3 mb-0">
            يتم اختيار المتبرعين حسب توافق فصيلة الدم والمسافة، وسيتم إرسال إشعارات داخل التطبيق وبالبريد الإلكتروني.
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">إلغاء</button>
          <button class="btn btn-success" @click="boost" :disabled="busy">
            <span v-if="!busy"><i class="fas fa-paper-plane me-2"></i>إرسال التعزيز</span>
            <span v-else class="d-inline-flex align-items-center gap-2">جارٍ التنفيذ... <i class="fas fa-spinner fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { estimateMatchCount, matchDonorsAndNotify } from '@/services/matchingService'

const props = defineProps({
  show: { type: Boolean, default: false },
  request: { type: Object, default: null },
  hospital: { type: Object, default: null },
  donors: { type: Array, default: () => [] },
  users: { type: Array, default: () => [] },
  defaultRadiusKm: { type: Number, default: 50 },
  myUid: { type: String, default: '' }
})
const emit = defineEmits(['update:show','done'])

const busy = ref(false)
const radiusKm = ref(props.defaultRadiusKm || 50)
const hospitalLoc = computed(() => props.hospital?.location || null)
const previewCount = ref(0)

function pluralizeBags(q){ return (Number(q)||0)===1 ? 'كيس' : 'أكياس' }
const urgencyLabel = (u = '') => {
  const v = String(u).toLowerCase()
  if (v === 'high') return 'عالية'
  if (v === 'low') return 'منخفضة'
  return v ? 'متوسطة' : '—'
}
function close(){ if(!busy.value) emit('update:show', false) }

watch([() => props.request, () => radiusKm.value, () => props.show], () => {
  if (!props.show || !props.request) return
  previewCount.value = estimateMatchCount({
    donors: props.donors || [],
    users: props.users || [],
    bloodType: props.request?.bloodType || '',
    hospitalLoc: hospitalLoc.value,
    radiusKm: Number(radiusKm.value)||50
  })
}, { immediate: true })

async function boost(){
  if (!props.request) return
  busy.value = true
  try {
    const { matches, emailed } = await matchDonorsAndNotify({
      db: (await import('@/lib/firebase')).db, // dynamic import to avoid circular in SSR
      request: props.request,
      hospital: props.hospital || {},
      donors: props.donors || [],
      users: props.users || [],
      radiusKm: Number(radiusKm.value)||50,
      myUid: props.myUid || ''
    })
    emit('done', { matches, emailed })
    emit('update:show', false)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.brand-modal .modal-content{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; }
.brand-modal .modal-header{ padding:1rem 1rem .25rem 1rem; }
.brand-modal .modal-body{ padding:.5rem 1rem 1rem 1rem; }
.brand-modal .modal-footer{ padding:0 1rem 1rem 1rem; }
.brand-icon-wrap{
  width:44px; height:44px; border-radius:12px; display:inline-flex; align-items:center; justify-content:center;
  color:var(--ld-brand); background:rgba(var(--ld-brand-rgb), .10); border:1px solid rgba(var(--ld-brand-rgb), .25);
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.7);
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
.input-group-text.brand-addon{ background: transparent !important; color: var(--bs-primary) !important; border-color: #ced4da; }
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
.modal-dialog-zoom{ transform:scale(.96); transition: transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }
.form-label { color: var(--bs-primary) !important; }
.form-control, .form-select, textarea { border-radius: 10px; }
.estimate-line { color: var(--bs-body-color, #70747f); }
</style>
