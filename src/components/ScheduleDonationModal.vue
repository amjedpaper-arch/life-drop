<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-calendar-check"></i></div>
          <h6 class="modal-title fw-bold ms-2">جدولة / إعادة جدولة التبرع</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label small text-primary">التاريخ والوقت</label>
              <input v-model="when" class="form-control" type="datetime-local" :min="minIso" :disabled="busy"/>
              <div class="form-text">حسب الوقت المحلي</div>
            </div>
            <div class="col-12">
              <div class="alert alert-info small mb-0">
                سيتلقى المتبرع إشعارًا داخل التطبيق وبريدًا إلكترونيًا يتضمن تفاصيل الموعد.
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">إلغاء</button>
          <button class="btn btn-success" @click="save" :disabled="busy || !when">
            <span v-if="!busy"><i class="fas fa-check me-2"></i>حفظ</span>
            <span v-else class="d-inline-flex align-items-center gap-2">جارٍ الحفظ... <i class="fas fa-spinner fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { db } from '@/lib/firebase'
import { ref as rtdbRef, update } from 'firebase/database'

const props = defineProps({
  show: { type: Boolean, default: false },
  donation: { type: Object, default: null },
  hospital: { type: Object, default: null }
})
const emit = defineEmits(['update:show','saved'])

const busy = ref(false)
const when = ref('')
const minIso = computed(() => {
  const d = new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16)
})

watch(() => props.show, () => {
  if (!props.show) return
  const ts = Number(props.donation?.scheduledTime||0)
  if (ts) {
    const d = new Date(ts); d.setMinutes(d.getMinutes()-d.getTimezoneOffset())
    when.value = d.toISOString().slice(0,16)
  } else {
    when.value = ''
  }
})

function close(){ if (!busy.value) emit('update:show', false) }

async function save(){
  if (!when.value || !props.donation?._key) return
  busy.value = true
  try {
    const local = new Date(when.value)
    const ts = +local // assume local input → epoch
    const path = `/donations/${props.donation._key}`
    const updates = {}
    updates[path] = { ...(props.donation||{}), status: 'SCHEDULED', scheduledTime: ts }
    // keep lightweight: index rows (idempotent)
    if (props.donation.donorUid) updates[`/donorAppointments/${props.donation.donorUid}/${props.donation._key}`] = true
    if (props.donation.hospitalId) updates[`/hospitalAppointments/${props.donation.hospitalId}/${props.donation._key}`] = true
    await update(rtdbRef(db), updates)
    emit('saved', { donationId: props.donation._key, scheduledTime: ts })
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
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
.modal-dialog-zoom{ transform:scale(.96); transition: transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }
.form-label { color: var(--bs-primary) !important; }
.form-control { border-radius: 10px; }
</style>
