<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="brand-accent"></div>
        <div class="modal-header border-0 pb-0 align-items-center">
          <div class="brand-icon-wrap" :class="decision==='Declined' ? 'danger' : 'success'">
            <i :class="decision==='Declined' ? 'fas fa-times-circle' : 'fas fa-check-circle'"></i>
          </div>
          <h6 class="modal-title fw-bold ms-2">تأكيد {{ decisionLabel }}</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body pt-2">
          <p class="mb-2">أنت على وشك <strong>{{ decisionLabel }}</strong> هذا الطلب:</p>
          <ul class="list-unstyled small mb-3">
            <li><strong>المستشفى:</strong> {{ hospitalName || '—' }}</li>
            <li><strong>فصيلة الدم:</strong> {{ request?.bloodType || '—' }}</li>
            <li><strong>الوحدات:</strong> {{ request?.quantity ?? 1 }}</li>
            <li><strong>درجة الاستعجال:</strong> {{ urgencyLabel(request?.urgency) }}</li>
            <li><strong>تاريخ الإنشاء:</strong> {{ dt(request?.createdAt) }}</li>
          </ul>
          <div v-if="decision==='Accepted'" class="alert alert-warning py-2 small mb-0">
            سنقوم بإشعار المستشفى وإنشاء موعد قيد الانتظار ليتمكنوا من اقتراح وقت مناسب.
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">إلغاء</button>
          <button class="btn" :class="decision==='Declined' ? 'btn-danger' : 'btn-success'" @click="doConfirm" :disabled="busy">
            <span v-if="!busy"><i class="fas fa-check me-2"></i>تأكيد</span>
            <span v-else class="d-inline-flex align-items-center gap-2">جارٍ الحفظ... <i class="fas fa-spinner fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({
  show: { type: Boolean, default: false },
  request: { type: Object, default: null },
  decision: { type: String, default: '' },
  hospitalName: { type: String, default: 'المستشفى' },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['update:show','confirm'])

function close(){ if (!props.busy) emit('update:show', false) }
const dt = (ts) => (ts ? new Date(ts).toLocaleString('ar') : '—')
const decisionLabel = computed(() => props.decision === 'Declined' ? 'رفض' : 'قبول')
const urgencyLabel = (u = '') => {
  const v = String(u).toLowerCase()
  if (v === 'high') return 'عالية'
  if (v === 'low') return 'منخفضة'
  return v ? 'متوسطة' : '—'
}

function doConfirm(){
  if (props.busy) return
  emit('confirm', { decision: props.decision, request: props.request })
  emit('update:show', false)
}
</script>

<style scoped>
.brand-modal .modal-content{ border:1px solid rgba(0,0,0,.06); border-radius:16px; background:#fff; }
.brand-accent{ height:3px; width:100%; background:var(--ld-brand); border-top-left-radius:16px; border-top-right-radius:16px; }
.brand-icon-wrap{
  width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;
  color:var(--ld-brand); background:rgba(var(--ld-brand-rgb),.10); border:1px solid rgba(var(--ld-brand-rgb),.25);
  box-shadow: inset 0 0 0 2px rgba(255,255,255,.7);
}
.brand-icon-wrap.success{ color:#198754; background:rgba(25,135,84,.12); border-color:rgba(25,135,84,.25); }
.brand-icon-wrap.danger { color:#dc3545; background:rgba(220,53,69,.12); border-color:rgba(220,53,69,.25); }
.brand-modal .modal-header{
  position: relative;
  padding-inline-end: 54px;
}
.brand-close{
  position: absolute;
  top: 10px;
  right: 12px;
  width:38px; height:38px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center;
  border:1px solid rgba(0,0,0,.12); background:#fff; color:#6c757d;
  margin: 0 !important;
}
.modal-dialog-zoom{ transform:scale(.96); transition: transform .16s ease-out; }
.modal.fade.show .modal-dialog-zoom{ transform:scale(1); }
.ld-modal{ position: fixed; inset: 0; z-index: 2050; overflow-y: auto; pointer-events: auto; }
.ld-backdrop{ z-index: 2040; }
</style>
