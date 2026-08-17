<template>
 
  <router-view />

</template>
<script setup>
</script>
<style>
html,
body,
#app {
  direction: rtl;
  margin: 0;
  width: 100%;
  max-width: 100%;
  min-height: 100%;
  height: 100%;
}

body {
  direction: rtl;
  text-align: right;
  font-family: 'Cairo', Tahoma, Arial, sans-serif;
  overflow-x: hidden;
  min-height: 100svh;
  min-height: 100dvh;
}

input,
select,
textarea,
button {
  font-family: inherit;
}

[dir="rtl"] .text-start {
  text-align: right !important;
}

[dir="rtl"] .ms-1 { margin-right: .25rem !important; margin-left: 0 !important; }
[dir="rtl"] .ms-2 { margin-right: .5rem !important; margin-left: 0 !important; }
[dir="rtl"] .ms-3 { margin-right: 1rem !important; margin-left: 0 !important; }
[dir="rtl"] .ms-4 { margin-right: 1.5rem !important; margin-left: 0 !important; }
[dir="rtl"] .ms-auto { margin-right: auto !important; margin-left: 0 !important; }

[dir="rtl"] .me-1 { margin-left: .25rem !important; margin-right: 0 !important; }
[dir="rtl"] .me-2 { margin-left: .5rem !important; margin-right: 0 !important; }
[dir="rtl"] .me-3 { margin-left: 1rem !important; margin-right: 0 !important; }
[dir="rtl"] .me-4 { margin-left: 1.5rem !important; margin-right: 0 !important; }
[dir="rtl"] .me-auto { margin-left: auto !important; margin-right: 0 !important; }

[dir="rtl"] .ps-1 { padding-right: .25rem !important; padding-left: 0 !important; }
[dir="rtl"] .ps-2 { padding-right: .5rem !important; padding-left: 0 !important; }
[dir="rtl"] .ps-3 { padding-right: 1rem !important; padding-left: 0 !important; }
[dir="rtl"] .ps-4 { padding-right: 1.5rem !important; padding-left: 0 !important; }

[dir="rtl"] .pe-1 { padding-left: .25rem !important; padding-right: 0 !important; }
[dir="rtl"] .pe-2 { padding-left: .5rem !important; padding-right: 0 !important; }
[dir="rtl"] .pe-3 { padding-left: 1rem !important; padding-right: 0 !important; }
[dir="rtl"] .pe-4 { padding-left: 1.5rem !important; padding-right: 0 !important; }

[dir="rtl"] .form-control,
[dir="rtl"] .form-select,
[dir="rtl"] .dropdown-menu,
[dir="rtl"] .modal,
[dir="rtl"] .offcanvas,
[dir="rtl"] .card,
[dir="rtl"] .table {
  text-align: right;
}

[dir="rtl"] input[type="email"],
[dir="rtl"] input[type="url"],
[dir="rtl"] input[type="tel"],
[dir="rtl"] input[type="number"],
[dir="rtl"] input[type="date"],
[dir="rtl"] input[type="datetime-local"],
[dir="rtl"] .email-like,
[dir="rtl"] .number-like {
  direction: ltr;
  text-align: left;
}

[dir="rtl"] .brand-scope {
  direction: rtl;
  text-align: right;
}

[dir="rtl"] .kpi .card-body {
  padding-inline-end: 4.5rem !important;
}

[dir="rtl"] .kpi .kpi-icon {
  right: auto !important;
  left: 10px !important;
}

[dir="rtl"] .kpi .kpi-label,
[dir="rtl"] .kpi .kpi-value {
  text-align: right;
}

[dir="rtl"] .btn i,
[dir="rtl"] .dropdown-item i,
[dir="rtl"] .nav-link i {
  line-height: 1;
}

[dir="rtl"] .fa-angle-right,
[dir="rtl"] .fa-arrow-right,
[dir="rtl"] .bi-arrow-right {
  transform: rotate(180deg);
}

[dir="rtl"] .back-to-top {
  right: auto;
  left: 30px;
}

.brand-close {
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

[dir="rtl"] .brand-close {
  right: auto;
  left: 12px;
}

.brand-modal .modal-header {
  padding-inline-end: 54px;
}
</style>
