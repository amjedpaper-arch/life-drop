<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-paper-plane"></i></div>
          <h6 class="modal-title fw-bold ms-2">دعوة المتبرعين إلى طلب</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label small text-primary">الطلب</label>
              <select v-model="requestId" class="form-select" :disabled="busy">
                <option value="">اختر طلبًا</option>
                <option v-for="r in requests" :key="r._key" :value="r._key">
                  {{ r.bloodType }} — {{ r.quantity }} {{ pluralizeBags(r.quantity) }} · {{ r.urgency }}
                </option>
              </select>
            </div>

            <div class="col-6">
              <label class="form-label small text-primary">نطاق التنبيه</label>
              <div class="input-group">
                <input v-model.number="radiusKm" type="number" min="1" max="500" class="form-control" :disabled="busy" />
                <span class="input-group-text brand-addon">كم</span>
              </div>
            </div>

            <div class="col-6 d-flex align-items-end">
              <div class="small estimate-line">
                المطابقون المتوقعون ضمن الاختيار: <strong>{{ previewCount }}</strong>
              </div>
            </div>

            <div class="col-12">
              <div class="alert alert-info small mb-0">
                سيتم تنبيه المتبرعين المتوافقين مع فصيلة الدم والموجودين ضمن النطاق من موقع المستشفى فقط.
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">إلغاء</button>
          <button class="btn btn-success" @click="send" :disabled="busy || !requestId">
            <span v-if="!busy"><i class="fas fa-check me-2"></i>إرسال الدعوات</span>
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
  donors: { type: Array, default: () => [] }, // donor VMs (subset from page)
  hospital: { type: Object, default: null },
  users: { type: Array, default: () => [] },
  requests: { type: Array, default: () => [] },
  defaultRadiusKm: { type: Number, default: 50 },
  myUid: { type: String, default: '' }
})
const emit = defineEmits(['update:show','done'])

const busy = ref(false)
const requestId = ref('')
const radiusKm = ref(props.defaultRadiusKm || 50)
const hospitalLoc = computed(() => props.hospital?.location || null)
const previewCount = ref(0)

const currentRequest = computed(() => props.requests.find(r => String(r._key)===String(requestId.value)) || null)

function pluralizeBags(q){ return (Number(q)||0)===1 ? 'كيس' : 'أكياس' }
function close(){ if(!busy.value) emit('update:show', false) }

watch([() => props.show, () => requestId.value, () => radiusKm.value], () => {
  if (!props.show || !currentRequest.value) { previewCount.value = 0; return }
  const donors = (props.donors || []).map(d => ({
    userUid: d.uid,
    bloodType: d.bloodType,
    location: d.loc
  }))
  const users = (props.users || []).filter(u => donors.some(d => String(d.userUid)===String(u._key)))
  previewCount.value = estimateMatchCount({
    donors,
    users,
    bloodType: currentRequest.value.bloodType,
    hospitalLoc: hospitalLoc.value,
    radiusKm: Number(radiusKm.value)||50
  })
}, { immediate: true })

async function send(){
  if (!currentRequest.value) return
  busy.value = true
  try {
    // Narrow donors to the selection only
    const donors = (props.donors || []).map(d => ({ userUid: d.uid, bloodType: d.bloodType, location: d.loc }))
    const users  = (props.users || []).filter(u => donors.some(d => String(d.userUid)===String(u._key)))

    const { matches, emailed } = await matchDonorsAndNotify({
      db: (await import('@/lib/firebase')).db,
      request: currentRequest.value,
      hospital: props.hospital || {},
      donors,
      users,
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
.form-control, .form-select { border-radius: 10px; }
.estimate-line { color: var(--bs-body-color, #70747f); }
</style>
