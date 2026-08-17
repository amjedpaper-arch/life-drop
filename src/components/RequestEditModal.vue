<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-pen"></i></div>
          <h6 class="modal-title fw-bold ms-2">تعديل الطلب</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <div class="row g-3">
            <div class="col-6">
              <label class="form-label small text-primary">فصيلة الدم</label>
              <select v-model="form.bloodType" class="form-select" :disabled="saving">
                <option v-for="b in BLOODS" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>

            <div class="col-6">
              <label class="form-label small text-primary">الكمية</label>
              <div class="input-group">
                <input v-model.number="form.quantity" type="number" min="1" class="form-control" :disabled="saving" />
                <span class="input-group-text brand-addon">{{ pluralizeBags(form.quantity) }}</span>
              </div>
            </div>

            <div class="col-6">
              <label class="form-label small text-primary">درجة الاستعجال</label>
              <select v-model="form.urgency" class="form-select" :disabled="saving">
                <option value="High">عالية</option>
                <option value="Medium">متوسطة</option>
                <option value="Low">منخفضة</option>
              </select>
            </div>

            <div class="col-6">
              <label class="form-label small text-primary">الوحدات المنجزة</label>
              <input v-model.number="form.fulfilledUnits" type="number" min="0" class="form-control" :disabled="saving" />
              <small class="text-muted">اضبطها إذا كنت تتابع الوحدات يدويًا، ويمكنك أيضًا إعادة الحساب من القائمة.</small>
            </div>

            <div class="col-12">
              <label class="form-label small text-primary">ملاحظات</label>
              <textarea v-model.trim="form.notes" rows="3" class="form-control" :disabled="saving"></textarea>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="saving">إلغاء</button>
          <button class="btn btn-success" @click="save" :disabled="saving || !canSave">
            <span v-if="!saving"><i class="fas fa-check me-2"></i>حفظ</span>
            <span v-else class="d-inline-flex align-items-center gap-2">جارٍ الحفظ... <i class="fas fa-spinner fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { computed, reactive, watch, ref } from 'vue'
import { db } from '@/lib/firebase'
import { updateBloodRequest } from '@/services/requestService'

const props = defineProps({
  show: { type: Boolean, default: false },
  request: { type: Object, default: null }
})
const emit = defineEmits(['update:show','saved'])

const BLOODS = ['O+','O-','A+','A-','B+','B-','AB+','AB-']
const saving = ref(false)
const form = reactive({ _key:'', bloodType:'', quantity:1, urgency:'Medium', fulfilledUnits:0, notes:'' })

const canSave = computed(() => !!form._key && !!form.bloodType && !!form.urgency && Number.isFinite(form.quantity) && form.quantity>=1)

watch(() => props.request, (r)=>{
  if (!r) return
  form._key = r._key
  form.bloodType = r.bloodType
  form.quantity = Number(r.quantity||1)
  form.urgency = r.urgency || 'Medium'
  form.fulfilledUnits = Number(r.fulfilledUnits||0)
  form.notes = r.notes || ''
}, { immediate:true })

function pluralizeBags(q){ return (Number(q)||0)===1 ? 'كيس' : 'أكياس' }
function close(){ if(!saving.value) emit('update:show', false) }

async function save(){
  if (!canSave.value) return
  saving.value = true
  try {
    await updateBloodRequest(db, form._key, {
      bloodType: form.bloodType,
      quantity: Number(form.quantity)||1,
      urgency: form.urgency,
      notes: form.notes || '',
      fulfilledUnits: Number(form.fulfilledUnits)||0
    })
    emit('saved')
    emit('update:show', false)
  } finally {
    saving.value = false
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
</style>
