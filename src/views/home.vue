<template>
  <div class="home-page" :dir="direction" :class="{ 'is-arabic': isArabic }">
    <!-- Hero Start -->
    <div id="home" class="container-fluid py-5 hero-header wow fadeIn mt-0" data-wow-delay="0.1s">
      <div class="container py-5">
        <div class="row g-5 justify-content-start">
          <div class="col-lg-6 col-md-12 text-end pe-lg-5">
            <h1 class="mb-3 display-1 text-black" id="donate">{{ hero.title1 }}</h1>
            <h1 class="mb-5 display-1 text-white" id="donate1">{{ hero.title2 }}</h1>
            <button
              type="button"
              class="btn btn-primary btn-white px-4 py-3 px-md-5 btn-border-radius ms-4"
              style="background-color:#fff;color:var(--bs-primary);border:2px solid var(--bs-primary);transition:background-color .3s, color .3s;"
              @click="goToDashboard"
              onmouseover="this.style.backgroundColor=getComputedStyle(document.documentElement).getPropertyValue('--bs-primary');this.style.color='#fff';"
              onmouseout="this.style.backgroundColor='#fff';this.style.color=getComputedStyle(document.documentElement).getPropertyValue('--bs-primary');"
            >
              {{ t.goToDashboard }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- Hero End -->

    <!-- About Start -->
    <div id="about" class="container-fluid py-5 about bg-light">
      <div class="container py-5">
        <div class="row g-5 align-items-center">
          <div
            class="col-lg-5 wow fadeIn"
            :class="{ 'order-lg-2': isArabic }"
            data-wow-delay="0.1s"
          >
            <img :alt="t.about.imageAlt" src="/assets/img/about-blood.png" class="img-fluid rounded border" />
          </div>
          <div
            class="col-lg-7 wow fadeIn"
            :class="{ 'order-lg-1 text-end': isArabic }"
            data-wow-delay="0.3s"
          >
            <h4 class="text-primary mb-4 border-bottom border-primary border-2 d-inline-block p-2 title-border-radius">
              {{ t.about.kicker }}
            </h4>
            <h1 class="text-dark mb-4 display-5">{{ t.about.title }}</h1>
            <p class="text-dark mb-4">{{ t.about.paragraphs[0] }}</p>
            <p class="text-dark mb-4">{{ t.about.paragraphs[1] }}</p>
            <div class="row mb-4">
              <div
                v-for="(column, columnIndex) in t.about.features"
                :key="columnIndex"
                class="col-lg-6"
              >
                <h6
                  v-for="feature in column"
                  :key="feature.text"
                  class="mb-3"
                >
                  <i :class="featureIconClass(feature.primary)"></i>{{ feature.text }}
                </h6>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- About End -->

    <!-- Services Start -->
    <div id="services" class="container-fluid service py-5">
      <div class="container py-5">
        <div class="mx-auto text-center wow fadeIn" data-wow-delay="0.1s" style="max-width: 700px;">
          <h4 class="text-primary mb-4 border-bottom border-primary border-2 d-inline-block p-2 title-border-radius">
            {{ t.services.kicker }}
          </h4>
          <h1 class="mb-5 display-3">{{ t.services.title }}</h1>
          <p class="mb-5 text-secondary">{{ t.services.subtitle }}</p>
        </div>
        <div class="row g-5">
          <div
            v-for="(service, index) in t.services.items"
            :key="service.title"
            class="col-md-6 col-lg-6 col-xl-3 wow fadeIn"
            :data-wow-delay="`${0.1 + index * 0.2}s`"
          >
            <div class="text-center border-primary border bg-white service-item">
              <div class="service-content d-flex align-items-center justify-content-center p-4">
                <div class="service-content-inner">
                  <div class="p-4"><i :class="[service.icon, 'fa-6x text-primary']"></i></div>
                  <a href="#" class="h4">{{ service.title }}</a>
                  <p class="my-3">{{ service.body }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Services End -->

    <!-- Contact Start -->
    <div id="contact" class="container-fluid py-5">
      <div class="container py-5">
        <div class="p-5 bg-light rounded">
          <div class="mx-auto text-center wow fadeIn" data-wow-delay="0.1s" style="max-width: 700px">
            <h4 class="text-primary mb-4 border-bottom border-primary border-2 d-inline-block p-2 title-border-radius">
              {{ t.contact.kicker }}
            </h4>
            <p class="mb-5">{{ t.contact.body }}</p>
          </div>

          <div class="row g-5 mb-5">
            <div
              v-for="item in t.contact.cards"
              :key="item.title"
              class="col-md-4 wow fadeIn"
              data-wow-delay="0.1s"
            >
              <div class="d-flex border border-primary p-4 rounded bg-white contact-card">
                <i :class="[item.icon, 'fa-2x text-primary', isArabic ? 'ms-4' : 'me-4']"></i>
                <div>
                  <h4>{{ item.title }}</h4>
                  <p class="mb-0 contact-field d-inline-flex align-items-center gap-2">
                    <span v-if="item.flag" class="yemen-flag" role="img" :aria-label="t.yemenFlag"></span>
                    <span>{{ item.value }}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Contact form -->
          <div class="row">
            <div class="col-lg-12 wow fadeIn" data-wow-delay="0.3s">
              <form action="/contact" method="POST" @submit.prevent="handleSubmit">
                <div class="row g-3">
                  <div class="col-md-6">
                    <input
                      type="text"
                      class="form-control py-3 border-primary"
                      :class="{ 'is-invalid': !!errors.name }"
                      name="name"
                      :placeholder="t.form.name"
                      required
                      v-model="form.name"
                      @blur="validateField('name')"
                    />
                    <div class="invalid-feedback">{{ errors.name }}</div>
                  </div>
                  <div class="col-md-6">
                    <input
                      type="email"
                      class="form-control py-3 border-primary"
                      :class="{ 'is-invalid': !!errors.email }"
                      name="email"
                      :placeholder="t.form.email"
                      required
                      v-model="form.email"
                      @blur="validateField('email')"
                    />
                    <div class="invalid-feedback">{{ errors.email }}</div>
                  </div>
                  <div class="col-12">
                    <input
                      type="text"
                      class="form-control py-3 border-primary"
                      :class="{ 'is-invalid': !!errors.subject }"
                      name="subject"
                      :placeholder="t.form.subject"
                      required
                      v-model="form.subject"
                      @blur="validateField('subject')"
                    />
                    <div class="invalid-feedback">{{ errors.subject }}</div>
                  </div>
                  <div class="col-12">
                    <textarea
                      class="form-control border-primary"
                      :class="{ 'is-invalid': !!errors.message }"
                      name="message"
                      rows="6"
                      :placeholder="t.form.message"
                      required
                      v-model="form.message"
                      @blur="validateField('message')"
                    ></textarea>
                    <div class="invalid-feedback">{{ errors.message }}</div>
                  </div>
                  <div class="col-12 text-center">
                    <button
                      class="btn btn-primary px-5 py-3 border-primary text-white"
                      type="submit"
                      :disabled="loading"
                      :aria-busy="loading"
                    >
                      <span
                        v-if="loading"
                        class="spinner-border spinner-border-sm"
                        :class="isArabic ? 'ms-2' : 'me-2'"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      {{ t.form.submit }}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
          <!-- /Contact form -->
        </div>
      </div>
    </div>
    <!-- Contact End -->

    <!-- Copyright Start -->
    <div class="container-fluid copyright bg-dark py-4">
      <div class="container">
        <div class="row">
          <div class="col-12 text-center">
            <i class="fas fa-copyright text-light" :class="isArabic ? 'ms-2' : 'me-2'"></i>
            <span class="text-white">2025 - </span>
            <span class="text-primary">Live Drop</span>
            <span class="text-light">{{ t.footerRights }}</span>
          </div>
        </div>
      </div>
    </div>
    <!-- Copyright End -->
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import emailjs from '@emailjs/browser'
import { useToast } from 'vue-toastification'
import { db, subscribeToAuth } from '@/lib/firebase'
import { ref as rtdbRef, child, get, query, orderByChild, equalTo, push, set, update } from 'firebase/database'
import { withSpinner } from '@/lib/spinner'
import { useLanguage } from '@/composables/useLanguage'

const router = useRouter()
const toast = useToast()
const { isArabic, direction } = useLanguage()

const copy = {
  ar: {
    goToDashboard: 'الانتقال إلى لوحة التحكم',
    yemenFlag: 'علم اليمن',
    hero: {
      DONOR: { title1: 'تبرع بالدم اليوم', title2: 'قطرتك قد تنقذ حياة إنسان' },
      HOSPITAL: { title1: 'انشر الطلبات العاجلة', title2: 'صل إلى المتبرعين المطابقين بسرعة' },
      ADMIN: { title1: 'مركز تحكم المشرف', title2: 'إدارة المنصة بأمان' },
      SUPERADMIN: { title1: 'مركز تحكم المشرف', title2: 'إدارة المنصة بأمان' },
      DEFAULT: { title1: 'تبرع بالدم اليوم', title2: 'قطرتك قد تنقذ حياة إنسان' }
    },
    about: {
      imageAlt: 'التبرع بالدم',
      kicker: 'من نحن',
      title: 'نربط المستشفيات بالمتبرعين في الوقت الحقيقي',
      paragraphs: [
        'لايف دروب هو الجسر بين المستشفيات التي تحتاج إلى الدم بشكل عاجل ومجتمع من المتبرعين المستعدين للمساعدة. تتيح المنصة للمستشفيات نشر طلبات الدم وتتبعها وإدارتها فورياً، بينما يتلقى المتبرعون المؤهلون تنبيهات آمنة وسريعة.',
        'مهمتنا هي تعزيز التكافل المجتمعي من خلال جعل التبرع بالدم بسيطاً وآمناً ومؤثراً. معاً نحول كل تبرع إلى أمل لمن هم في أمس الحاجة إليه.'
      ],
      features: [
        [
          { text: 'استجابة عاجلة وسريعة', primary: false },
          { text: 'مطابقة المتبرعين اعتماداً على البيانات', primary: true },
          { text: 'تعزيز المشاركة والتكافل المجتمعي', primary: false },
          { text: 'وصول عادل لكل مريض', primary: true }
        ],
        [
          { text: 'منصة آمنة وتحافظ على السرية', primary: false },
          { text: 'تحسين مستمر لجودة الخدمة', primary: true },
          { text: 'تحليلات وتقارير واضحة', primary: false },
          { text: 'شراكة منقذة للحياة بين المستشفى والمتبرع', primary: true }
        ]
      ]
    },
    services: {
      kicker: 'ماذا نقدم',
      title: 'تمكين المستشفيات والمتبرعين معاً',
      subtitle: 'من التسجيل الآمن إلى التنبيهات الفورية والمراسلة السلسة، تجعل لايف دروب رحلة التبرع بالدم أكثر تنظيماً وسهولة.',
      items: [
        {
          icon: 'fas fa-user-lock',
          title: 'تسجيل آمن',
          body: 'تسجيل سريع ومشفر للمستشفيات والمتبرعين مع صلاحيات مناسبة لكل دور.'
        },
        {
          icon: 'fas fa-notes-medical',
          title: 'إدارة الطلبات',
          body: 'تستطيع المستشفيات نشر طلبات الدم العاجلة وتتبعها وتحديثها في الوقت الحقيقي.'
        },
        {
          icon: 'fas fa-map-marker-alt',
          title: 'مطابقة فورية',
          body: 'تساعد خوارزميات الموقع في ربط الطلبات بأقرب المتبرعين المؤهلين بسرعة.'
        },
        {
          icon: 'fas fa-comments',
          title: 'تواصل داخل التطبيق',
          body: 'مراسلة سهلة وتحديثات حالة تبقي المستشفيات والمتبرعين على تنسيق دائم.'
        }
      ]
    },
    contact: {
      kicker: 'تواصل معنا',
      body: 'لديك سؤال أو تحتاج إلى مساعدة؟ سواء كنت مستشفى ينشر طلباً عاجلاً أو متبرعاً لديه استفسار، نحن هنا لخدمتك. استخدم بيانات التواصل أدناه أو أرسل لنا رسالة.',
      cards: [
        { icon: 'fas fa-map-marker-alt', title: 'العنوان', value: 'اليمن _ تعز' },
        { icon: 'fas fa-envelope', title: 'البريد الإلكتروني', value: 'lifedrop38@gmail.com' },
        { icon: 'fa fa-phone-alt', title: 'الهاتف', value: '+967775704401', flag: true }
      ]
    },
    form: {
      name: 'الاسم',
      email: 'البريد الإلكتروني',
      subject: 'الموضوع',
      message: 'رسالتك',
      submit: 'إرسال الرسالة'
    },
    errors: {
      name: 'يجب أن يتكون الاسم من حرفين على الأقل.',
      email: 'يرجى إدخال بريد إلكتروني صحيح.',
      subject: 'يجب أن يتكون الموضوع من 4 أحرف على الأقل.',
      message: 'يجب أن تتكون الرسالة من 10 أحرف على الأقل.'
    },
    fixFields: 'يرجى تصحيح الحقول المحددة.',
    sent: 'تم إرسال الرسالة. سيتواصل معك فريقنا قريباً.',
    failed: 'تعذر إرسال رسالتك.',
    emailNotConfigured: 'خدمة البريد الإلكتروني غير مهيأة.',
    notificationTitle: 'رسالة تواصل جديدة',
    footerRights: '.Life Drop 2026 جميع الحقوق محفوظة.'
  }
}

const t = computed(() => copy.ar)

/* ===== Auth context (optional) ===== */
const profile = ref(null)
const adminKind = ref('')

const effectiveRole = computed(() => {
  const base = (profile.value?.role || '').toUpperCase()
  if (adminKind.value === 'SUPERADMIN') return 'SUPERADMIN'
  if (base === 'ADMIN') return 'ADMIN'
  return base || ''
})

const hero = computed(() => t.value.hero[effectiveRole.value] || t.value.hero.DEFAULT)

function featureIconClass(primary) {
  return ['fas fa-check-circle', isArabic.value ? 'ms-2' : 'me-2', primary ? 'text-primary' : '']
}

function roleToPath(role) {
  if (role === 'ADMIN' || role === 'SUPERADMIN') return '/dashboard/admin'
  if (role === 'HOSPITAL') return '/dashboard/hospital'
  if (role === 'DONOR') return '/dashboard/donor'
  return '/login?redirect=/dashboard'
}

function goToDashboard() {
  router.push(roleToPath(effectiveRole.value || ''))
}

onMounted(() => {
  subscribeToAuth(async (u) => {
    if (!u) { profile.value = null; adminKind.value = ''; return }
    await withSpinner(async () => {
      const usnap = await get(child(rtdbRef(db), `users/${u.uid}`))
      profile.value = { uid: u.uid, ...(usnap.val() || {}) }
      try {
        const q = query(rtdbRef(db, 'admins'), orderByChild('userUid'), equalTo(u.uid))
        const asnap = await get(q)
        if (asnap.exists()) {
          const v = asnap.val()
          const row = Array.isArray(v) ? v.find(Boolean) : v[Object.keys(v)[0]]
          adminKind.value = (row?.role || '').toUpperCase()
        } else adminKind.value = ''
      } catch { adminKind.value = '' }
    })
  })
})

/* ===== EmailJS config ===== */
const PUBLIC_KEY  = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY  || '').trim()
const SERVICE_ID  = (import.meta.env.VITE_EMAILJS_SERVICE_ID  || '').trim()
const TEMPLATE_ID = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim()
const TO_EMAILS   = 'lifedrop38@gmail.com'

/* ===== Form state ===== */
const form = reactive({ name: '', email: '', subject: '', message: '' })
const errors = reactive({ name: '', email: '', subject: '', message: '' })
const loading = ref(false)

/* ===== Validation ===== */
const validators = {
  name: v => v.trim().length >= 2,
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  subject: v => v.trim().length >= 4,
  message: v => v.trim().length >= 10
}

function validateField(key) {
  const ok = validators[key](form[key] ?? '')
  errors[key] = ok ? '' : t.value.errors[key]
  return ok
}
function validateAll() {
  let ok = true
  for (const k of Object.keys(validators)) if (!validateField(k)) ok = false
  return ok
}
function resetForm() {
  form.name = ''
  form.email = ''
  form.subject = ''
  form.message = ''
}

/* ===== Admin recipients (for in-app notifications) ===== */
function toList(v) {
  if (!v) return []
  if (Array.isArray(v)) return v.filter(Boolean).map((x, i) => ({ _key: String(x.key ?? i), ...x }))
  return Object.keys(v).map(k => ({ _key: k, ...v[k] }))
}
async function getAdminUids() {
  try {
    const snap = await get(rtdbRef(db, 'admins'))
    const rows = toList(snap.val())
    const setUids = new Set(
      rows
        .filter(r => /ADMIN|SUPERADMIN/i.test(String(r.role || '')))
        .map(r => String(r.userUid || ''))
        .filter(Boolean)
    )
    return Array.from(setUids)
  } catch {
    return []
  }
}

/* ===== Create in-app notifications for admins ===== */
async function notifyAdminsAboutContact(contactId, payload) {
  const adminUids = await getAdminUids()
  const now = Date.now()
  const title = t.value.notificationTitle
  const body  = `${payload.name} - ${payload.subject}`

  const recipients = adminUids.length ? adminUids : ['_broadcast_']

  const updates = {}
  for (const uid of recipients) {
    const key = push(rtdbRef(db, 'notifications')).key
    updates[`/notifications/${key}`] = {
      key, _key: key,
      userUid: uid === '_broadcast_' ? null : uid,
      type: 'contact_message',
      title, body,
      meta: {
        contactId,
        email: payload.email,
        fromName: payload.name,
        subject: payload.subject,
        length: (payload.message || '').length
      },
      status: 'unread',
      sentAt: now
    }
  }
  try { await update(rtdbRef(db), updates) } catch {}
}

/* ===== Persist contact message ===== */
async function saveContactMessage(payload) {
  const ref = push(rtdbRef(db, 'contactMessages'))
  const row = {
    key: ref.key, _key: ref.key,
    ...payload,
    createdAt: Date.now()
  }
  await set(ref, row)
  return row.key
}

/* ===== EmailJS send ===== */
function ensureEmailInit() {
  try { if (PUBLIC_KEY) emailjs.init(PUBLIC_KEY) } catch {}
}
async function sendEmail(payload) {
  if (!PUBLIC_KEY || !SERVICE_ID || !TEMPLATE_ID) {
    throw new Error(t.value.emailNotConfigured)
  }
  ensureEmailInit()
  const params = {
    to_email:        TO_EMAILS,
    from_name:       payload.name,
    reply_to:        payload.email,
    message_subject: payload.subject,
    message_content: payload.message
  }
  return withSpinner(async () =>
    emailjs.send(SERVICE_ID, TEMPLATE_ID, params, PUBLIC_KEY)
  )
}

/* ===== Submit ===== */
async function handleSubmit() {
  if (!validateAll()) { toast.error(t.value.fixFields); return }

  loading.value = true
  try {
    const basePayload = {
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
      senderUid: profile.value?.uid || null,
      senderRole: profile.value?.role || null
    }
    const contactId = await saveContactMessage(basePayload)

    await notifyAdminsAboutContact(contactId, basePayload)
    await sendEmail(basePayload)

    toast.success(t.value.sent)
    resetForm()
  } catch (e) {
    const msg = e?.message || e?.text || t.value.failed
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>

<style>
html { scroll-behavior: smooth; }
.hero-header { margin-top: 100px; }
.home-page.is-arabic {
  text-align: right;
}
.home-page.is-arabic .form-control {
  text-align: right;
}
.home-page.is-arabic input[type="email"] {
  text-align: left;
}
.yemen-flag {
  width: 1.35rem;
  height: .9rem;
  border: 1px solid rgba(0,0,0,.18);
  border-radius: 2px;
  box-shadow: 0 1px 2px rgba(0,0,0,.1);
  background: linear-gradient(to bottom, #ce1126 0 33.33%, #fff 33.33% 66.66%, #000 66.66% 100%);
  flex: 0 0 auto;
}
.contact-card {
  min-height: 100%;
}
.contact-field {
  font-size: 13px !important;
  overflow-wrap: break-word;
  word-break: break-word;
  white-space: normal;
}
</style>
