<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-check-double"></i></div>
          <h6 class="modal-title fw-bold ms-2">إكمال التبرع</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <div class="row g-3">
            <div class="col-6">
              <label class="form-label small text-primary">الوحدات المجمعة</label>
              <input v-model.number="units" type="number" min="1" class="form-control" :disabled="busy" />
              <div class="form-text">{{ pluralizeBags(units) }}</div>
            </div>
            <div class="col-6">
              <label class="form-label small text-primary">وقت الإكمال</label>
              <input v-model="when" type="datetime-local" class="form-control" :max="maxIso" :disabled="busy" />
            </div>
            <div class="col-12">
              <label class="form-label small text-primary">ملاحظات (اختياري)</label>
              <textarea v-model.trim="notes" class="form-control" rows="2" :disabled="busy"></textarea>
            </div>
            <div class="col-12">
              <div class="alert alert-info small mb-0">
                سيتم تحديث الوحدات المنجزة في الطلب المرتبط، وسيتلقى المتبرع بريد شكر وإشعار تأكيد داخل التطبيق.
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close" :disabled="busy">إلغاء</button>
          <button class="btn btn-success" @click="complete" :disabled="busy || !units || units<1">
            <span v-if="!busy"><i class="fas fa-check me-2"></i>تحديد كمكتمل</span>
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
import { db } from '@/lib/firebase'
import { ref as rtdbRef, update, get, push } from 'firebase/database'
import { sendThankYouEmail } from '@/services/emailService'

const props = defineProps({
  show: { type: Boolean, default: false },
  donation: { type: Object, default: null },
  request: { type: Object, default: null },
  hospital: { type: Object, default: null }
})
const emit = defineEmits(['update:show','completed'])

const busy = ref(false)
const units = ref(1)
const when = ref('')
const notes = ref('')

const maxIso = computed(() => {
  const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16)
})

watch(() => props.show, () => {
  if (!props.show) return
  units.value = Number(props.donation?.units || 1) || 1
  const now = new Date(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset())
  when.value = now.toISOString().slice(0,16)
  notes.value = ''
})

function close(){ if (!busy.value) emit('update:show', false) }

function pluralizeBags(q){ return (Number(q)||0)===1 ? 'كيس' : 'أكياس' }

async function complete(){
  if (!props.donation?._key || !props.request?._key) return
  busy.value = true
  try {
    // Calculate fulfillment
    const addUnits = Number(units.value)||1
    const reqId = props.request._key
    const donId = props.donation._key

    // Get the latest request snapshot to avoid race conditions
    const reqSnap = await get(rtdbRef(db, `bloodRequests/${reqId}`))
    const req = reqSnap.val() || props.request
    const newFulfilled = Number(req.fulfilledUnits||0) + addUnits
    const quantity = Number(req.quantity||0)
    const newReqStatus = newFulfilled >= quantity ? 'COMPLETED' : (newFulfilled>0 ? 'PARTIAL' : (req.status||'ACTIVE'))

    const completedAt = new Date(when.value).getTime() || Date.now()

    const updates = {}
    // donation
    updates[`/donations/${donId}`] = {
      ...(props.donation||{}),
      status: 'COMPLETED',
      units: addUnits,
      completedAt,
      notes: notes.value || props.donation?.notes || ''
    }
    // request fulfillment
    updates[`/bloodRequests/${reqId}/fulfilledUnits`] = newFulfilled
    updates[`/bloodRequests/${reqId}/status`] = newReqStatus

    // notifications
    const donorUid = props.donation.donorUid || props.donation.donorId
    const notifKey = (path)=>push(rtdbRef(db,'notifications')).key
    const now = Date.now()

    // to hospital (summary)
    const k1 = notifKey()
    updates[`/notifications/${k1}`] = {
      key: k1, _key: k1,
      userUid: props.hospital?.userUid || null,
      type: 'donation_complete',
      title: 'تم إكمال التبرع',
      body: `+${addUnits} ${pluralizeBags(addUnits)} للطلب ${reqId}. الإنجاز الحالي: ${newFulfilled}/${quantity}.`,
      meta: { requestId: reqId, donationId: donId, units: addUnits },
      status: 'unread',
      sentAt: now
    }

    // to donor (in-app)
    const k2 = notifKey()
    updates[`/notifications/${k2}`] = {
      key: k2, _key: k2,
      userUid: donorUid,
      type: 'donation_thanks',
      title: 'شكرًا لتبرعك!',
      body: `تم تسجيل تبرعك بعدد ${addUnits} ${pluralizeBags(addUnits)}. نقدر دعمك ومساهمتك.`,
      meta: { donationId: donId, requestId: reqId, units: addUnits },
      status: 'unread',
      sentAt: now
    }

    await update(rtdbRef(db), updates)

    // Thank-you email
    // Fetch donor user
    const donorSnap = await get(rtdbRef(db, `users/${donorUid}`))
    const donorUser = donorSnap.val() || {}
    await sendThankYouEmail({
      toName: donorUser?.userName || 'المتبرع',
      toEmail: donorUser?.email || '',
      hospitalName: props.hospital?.hospitalName || 'المستشفى',
      bloodType: props.request?.bloodType || '',
      units: String(addUnits),
      requestQuantity: String(quantity),
      fulfilledNow: String(newFulfilled),
      ctaUrl: `${location.origin}/dashboard/donor/donations`
    })

    emit('completed', { donationId: donId, unitsCollected: addUnits })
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
.form-label{ color: var(--bs-primary) !important; }
.form-control, textarea{ border-radius: 10px; }
</style>
