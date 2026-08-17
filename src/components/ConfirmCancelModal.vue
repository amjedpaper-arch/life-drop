<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="brand-accent"></div>
        <div class="modal-header border-0 pb-0 align-items-center">
          <div class="brand-icon-wrap danger"><i class="fas fa-times-circle"></i></div>
          <h6 class="modal-title fw-bold ms-2">إلغاء التبرع؟</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body pt-2">
          <p class="mb-2">سيتم وضع علامة <strong>ملغى</strong> على التبرع وتنبيه المتبرع.</p>
          <div class="form-floating">
            <textarea v-model.trim="reason" class="form-control" style="height:90px" placeholder="السبب (اختياري)"></textarea>
            <label>السبب (اختياري)</label>
          </div>
        </div>
        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">رجوع</button>
          <button class="btn btn-danger" @click="doCancel" :disabled="busy">
            <span v-if="!busy"><i class="fas fa-check me-2"></i>تأكيد</span>
            <span v-else class="d-inline-flex align-items-center gap-2">جارٍ التنفيذ... <i class="fas fa-spinner fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
import { ref } from 'vue'
import { db } from '@/lib/firebase'
import { ref as rtdbRef, update, push } from 'firebase/database'

const props = defineProps({
  show: { type: Boolean, default: false },
  donation: { type: Object, default: null }
})
const emit = defineEmits(['update:show','canceled'])

const busy = ref(false)
const reason = ref('')

function close(){ if (!busy.value) emit('update:show', false) }

async function doCancel(){
  if (!props.donation?._key) return
  busy.value = true
  try {
    const updates = {}
    const id = props.donation._key
    updates[`/donations/${id}/status`] = 'CANCELED'
    updates[`/donations/${id}/canceledAt`] = Date.now()
    if (reason.value) updates[`/donations/${id}/cancelReason`] = reason.value

    const notifKey = push(rtdbRef(db,'notifications')).key
    updates[`/notifications/${notifKey}`] = {
      key: notifKey, _key: notifKey,
      userUid: props.donation.donorUid || props.donation.donorId,
      type: 'appt_update',
      title: 'تم إلغاء موعد التبرع',
      body: reason.value ? reason.value : 'تم إلغاء موعد تبرعك من قبل المستشفى.',
      meta: { donationId: id, requestId: props.donation.requestId, status: 'CANCELED' },
      status: 'unread',
      sentAt: Date.now()
    }

    await update(rtdbRef(db), updates)
    emit('canceled', { donationId: id })
    emit('update:show', false)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.brand-accent{ height:3px; width:100%; background:var(--ld-brand); border-top-left-radius:16px; border-top-right-radius:16px; }
.brand-icon-wrap{
  width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;
  color:#dc3545; background:rgba(220,53,69,.12); border:1px solid rgba(220,53,69,.25);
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
</style>
