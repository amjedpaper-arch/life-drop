<template>
  <div v-if="show" class="modal fade show d-block brand-modal ld-modal" tabindex="-1" role="dialog" aria-modal="true" @click.self="close">
    <div class="modal-dialog modal-dialog-centered modal-dialog-zoom">
      <div class="modal-content shadow-lg">
        <div class="modal-header border-0 pb-0">
          <div class="brand-icon-wrap"><i class="fas fa-id-card"></i></div>
          <h6 class="modal-title fw-bold ms-2">تفاصيل المتبرع</h6>
          <button type="button" class="btn brand-close ms-auto" @click="close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
        </div>

        <div class="modal-body pt-2">
          <template v-if="donor">
            <div class="row g-3">
              <div class="col-12">
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <div class="fw-semibold">{{ donor.name || 'متبرع' }}</div>
                    <div class="small text-muted">
                      <span v-if="donor.email"><i class="far fa-envelope me-1"></i>{{ donor.email }}</span>
                      <span v-if="donor.phone" class="ms-2"><i class="fas fa-phone me-1"></i>{{ donor.phone }}</span>
                    </div>
                  </div>
                  <div>
                    <span class="badge badge-soft-brand">{{ donor.bloodType || '—' }}</span>
                  </div>
                </div>
              </div>

              <div class="col-6">
                <div class="small text-muted">المسافة</div>
                <div class="fw-semibold">
                  <span v-if="donor.distanceKm!=null">{{ donor.distanceKm.toFixed(1) }} km</span>
                  <span v-else class="text-muted">غير متاح</span>
                  <a v-if="donor.loc" class="small ms-2" :href="`https://maps.google.com/?q=${donor.loc.lat},${donor.loc.lng}`" target="_blank">الخريطة</a>
                </div>
              </div>

              <div class="col-6">
                <div class="small text-muted">الأهلية</div>
                <span class="badge"
                  :class="{
                    'badge-soft-success': donor.eligibility==='Eligible',
                    'badge-soft-warning': donor.eligibility!=='Eligible'
                  }">
                  {{ eligibilityLabel(donor.eligibility) }}
                </span>
              </div>

              <div class="col-6">
                <div class="small text-muted">آخر ظهور</div>
                <div class="fw-semibold">{{ donor.lastSeen ? new Date(donor.lastSeen).toLocaleString('ar') : '—' }}</div>
              </div>

              <div class="col-6">
                <div class="small text-muted">التبرعات المكتملة</div>
                <div class="fw-semibold">{{ donor.completedCount }}</div>
                <div v-if="donor.lastCompletedAt" class="small text-muted">
                  آخر تبرع: {{ new Date(donor.lastCompletedAt).toLocaleDateString('ar') }}
                </div>
              </div>
            </div>
          </template>
          <template v-else>
            <div class="text-muted small">لم يتم اختيار متبرع.</div>
          </template>
        </div>

        <div class="modal-footer border-0 pt-0 gap-2">
          <button class="btn btn-secondary" @click="close">إغلاق</button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="show" class="modal-backdrop fade show ld-backdrop"></div>
</template>

<script setup>
const props = defineProps({
  show: { type: Boolean, default: false },
  donor: { type: Object, default: null },
  hospital: { type: Object, default: null },
  donations: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:show'])
function close(){ emit('update:show', false) }
function eligibilityLabel(value) {
  return String(value || '').toLowerCase() === 'eligible' ? 'مؤهل' : 'غير مؤهل'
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
.badge-soft-brand     { background: rgba(var(--ld-brand-rgb), .12); color: var(--ld-brand); }
.badge-soft-success   { background: rgba(25,135,84,.12);    color:#198754; }
.badge-soft-warning   { background: rgba(255,193,7,.18);    color:#a07900; }
</style>
