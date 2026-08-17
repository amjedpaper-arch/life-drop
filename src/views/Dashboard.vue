<template> 
  <div class="min-vh-100 d-flex flex-column" :dir="direction" :class="{ 'is-arabic': isArabic }" :style="dashboardShellVars">
    <!-- TOP BAR + NAV -->
    <div ref="dashboardHeader" class="container-fluid border-bottom bg-light fixed-top">
      <div class="container topbar bg-primary d-none d-lg-block py-2" style="border-radius: 0 40px">
        <div class="d-flex justify-content-between">
          <div class="top-info ps-2">
            <small class="me-3">
              <i class="fas fa-map-marker-alt me-2 text-secondary"></i>
              <a class="text-white">{{ t.location }}</a>
            </small>
            <small class="me-3">
              <i class="fas fa-envelope me-2 text-secondary"></i>
              <a class="text-white">lifedrop38@gmail.com</a>
            </small>
          </div>
          <div class="top-link pe-2">
            <a href="#" class="btn btn-light btn-sm-square rounded-circle"><i class="fab fa-facebook-f text-secondary"></i></a>
            <a href="#" class="btn btn-light btn-sm-square rounded-circle"><i class="fab fa-twitter text-secondary"></i></a>
            <a href="#" class="btn btn-light btn-sm-square rounded-circle"><i class="fab fa-instagram text-secondary"></i></a>
          </div>
        </div>
      </div>

      <div class="container px-0">
        <nav class="navbar navbar-light navbar-expand-xl py-3">
          <a class="navbar-brand d-flex align-items-center">
            <img src="/logo1.png" alt="شعار لايف دروب" width="50" height="50" class="me-2" />
            <h1 class="m-0 display-6 text-primary">Life <span class="text-secondary">Drop</span></h1>
          </a>

          <button class="navbar-toggler py-2 px-3" type="button" data-bs-toggle="collapse" data-bs-target="#navbarCollapse">
            <span class="fa fa-bars text-primary"></span>
          </button>

          <div ref="navbarCollapse" class="collapse navbar-collapse" id="navbarCollapse" @click="handleNavbarClick">
            <div class="navbar-nav mx-auto">
              <RouterLink
                v-slot="{ href, navigate }"
                custom
                class="nav-item nav-link"
                :to="{ path: '/dashboard/home', hash: '#home' }"
              >
                <a
                  :href="href"
                  class="nav-item nav-link"
                  :class="{ active: isHomeActive }"
                  @click="goFromNav($event, navigate)"
                >{{ t.home }}</a>
              </RouterLink>

              <RouterLink
                v-for="l in navLinks"
                :key="l.to"
                v-slot="{ href, navigate, isExactActive }"
                custom
                :to="l.to"
              >
                <a
                  :href="href"
                  class="nav-item nav-link"
                  :class="{ active: isExactActive }"
                  @click="goFromNav($event, navigate)"
                >
                  {{ l.label }}
                </a>
              </RouterLink>

              <div class="nav-item dropdown" ref="moreWrap">
                <a
                  href="#"
                  class="nav-link d-inline-flex align-items-center gap-1"
                  data-bs-toggle="dropdown"
                  :aria-expanded="isMoreOpen ? 'true' : 'false'"
                  role="button"
                >
                  {{ t.more }}
                  <i class="fas fa-chevron-down nav-caret" :class="{ open: isMoreOpen }"></i>
                </a>
                <div class="dropdown-menu border" data-bs-display="static" data-bs-boundary="viewport">
                  <RouterLink v-slot="{ href, navigate }" custom :to="{ path: '/dashboard/home', hash: '#about' }">
                    <a :href="href" class="dropdown-item" @click="goFromNav($event, navigate)">{{ t.about }}</a>
                  </RouterLink>
                  <hr class="dropdown-divider my-2 text-primary" />
                  <RouterLink v-slot="{ href, navigate }" custom :to="{ path: '/dashboard/home', hash: '#services' }">
                    <a :href="href" class="dropdown-item" @click="goFromNav($event, navigate)">{{ t.services }}</a>
                  </RouterLink>
                  <hr class="dropdown-divider my-2 text-primary" />
                  <RouterLink v-slot="{ href, navigate }" custom :to="{ path: '/dashboard/home', hash: '#contact' }">
                    <a :href="href" class="dropdown-item" @click="goFromNav($event, navigate)">{{ t.contact }}</a>
                  </RouterLink>
                </div>
              </div>
            </div>

            <div class="d-flex me-4">
              <div class="d-flex align-items-center gap-3">
                <!-- Notifications (desktop) -->
                <div class="dropdown position-relative d-none d-lg-block">
                  <button
                    ref="notifBtn"
                    class="btn btn-light btn-sm-square rounded-circle position-relative btn-icon"
                    data-bs-toggle="dropdown"
                    :disabled="loading"
                    :aria-label="t.notifications"
                    aria-haspopup="true"
                    :aria-expanded="isNotifOpen ? 'true' : 'false'"
                  >
                    <i class="fas fa-bell text-primary"></i>
                    <span
                      v-if="unreadCount>0"
                      class="badge rounded-pill bg-primary position-absolute top-0 start-100 translate-middle"
                    >{{ unreadCount }}</span>
                  </button>

                  <div class="dropdown-menu dropdown-menu-end menu-panel shadow-lg rounded-3 p-0" data-bs-display="static" data-bs-boundary="viewport">
                    <div class="px-3 py-2 border-bottom d-flex align-items-center justify-content-between">
                      <strong class="text-primary">{{ t.notifications }}</strong>
                      <small class="text-muted">{{ unreadCount }} {{ t.unread }}</small>
                    </div>
                    <div class="menu-body">
                      <template v-if="headerLatestNotifications.length===0">
                        <div class="px-3 py-3 text-muted small">{{ t.noNotifications }}</div>
                      </template>
                      <template v-else>
                        <div
                          v-for="n in headerLatestNotifications"
                          :key="n.key"
                          class="px-3 py-2 item"
                          :class="{ unread: n.__unread }"
                        >
                          <div class="d-flex align-items-start">
                            <i
                              class="me-2 mt-1"
                              :class="n.__unread ? 'fas fa-circle-dot text-primary' : 'far fa-circle text-muted'"
                              aria-hidden="true"
                            ></i>
                            <div class="flex-grow-1 min-w-0">
                              <span class="text-truncate-2">{{ n.title || n.body || n.content }}</span>
                              <div class="notif-meta d-flex align-items-center gap-2 mt-1">
                                <i class="fas fa-angle-right text-muted"></i>
                                <small class="text-muted">{{ parts(n.sentAt).date }}</small>
                                <span class="text-muted">•</span>
                                <small class="text-muted">{{ parts(n.sentAt).time }}</small>
                              </div>
                            </div>
                          </div>
                        </div>
                      </template>
                    </div>
                    <div class="px-3 py-2 border-top text-end">
                      <button class="small text-decoration-underline btn btn-link p-0" @click="goToNotifications()">{{ t.viewAll }}</button>
                    </div>
                  </div>
                </div>

                <!-- Notifications (mobile) -->
                <button
                  class="btn btn-light btn-sm-square rounded-circle position-relative btn-icon d-inline-flex d-lg-none"
                  type="button"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#notifSheet"
                  aria-controls="notifSheet"
                  :disabled="loading"
                  :aria-label="t.notifications"
                >
                  <i class="fas fa-bell text-primary"></i>
                  <span
                    v-if="unreadCount>0"
                    class="badge rounded-pill bg-primary position-absolute top-0 start-100 translate-middle"
                  >{{ unreadCount }}</span>
                </button>

                <!-- Messages (desktop) -->
                <div class="dropdown position-relative d-none d-lg-block">
                  <button
                    ref="msgBtn"
                    class="btn btn-light btn-sm-square rounded-circle position-relative btn-icon"
                    data-bs-toggle="dropdown"
                    :aria-label="t.messages"
                    aria-haspopup="true"
                    :aria-expanded="isMsgOpen ? 'true' : 'false'"
                    type="button"
                  >
                    <i class="fas fa-comments text-primary"></i>
                    <span
                      v-if="unreadMsgs>0"
                      class="badge rounded-pill bg-primary position-absolute top-0 start-100 translate-middle"
                    >{{ unreadMsgs }}</span>
                  </button>

                  <div class="dropdown-menu dropdown-menu-end menu-panel shadow-lg rounded-3 p-0" data-bs-display="static" data-bs-boundary="viewport">
                    <div class="px-3 py-2 border-bottom d-flex align-items-center justify-content-between">
                      <strong class="text-primary">{{ t.messages }}</strong>
                      <small class="text-muted">{{ unreadMsgs }} {{ t.unread }}</small>
                    </div>
                    <div class="menu-body">
                      <template v-if="messagesUnread.length===0">
                        <div class="px-3 py-3 text-muted small">{{ t.noUnreadMessages }}</div>
                      </template>
                      <template v-else>
                        <button
                          v-for="m in messagesUnread.slice(0,8)"
                          :key="m.key"
                          class="px-3 py-2 item w-100 text-start border-0 bg-transparent"
                          :class="{ unread: m.__unread }"
                          @click="openChatFromDropdown(m)"
                        >
                          <div class="d-flex align-items-start">
                            <i class="fas fa-envelope me-2 mt-1" :class="m.__unread ? 'text-primary' : 'text-muted'"></i>
                            <div class="flex-grow-1 min-w-0">
                              <div class="d-flex justify-content-between">
                                <strong class="me-2 text-truncate">{{ m.fromName || t.newMessage }}</strong>
                                <small class="text-muted ms-2">{{ dt(m.sentAt) }}</small>
                              </div>
                              <div class="small text-muted text-truncate-2">
                                {{ m.content || m.text || t.noContent }}
                              </div>
                            </div>
                          </div>
                        </button>
                      </template>
                    </div>
                    <div class="px-3 py-2 border-top text-end">
                      <button class="small text-decoration-underline btn btn-link p-0" @click="goToChat()">{{ t.viewAll }}</button>
                    </div>
                  </div>
                </div>

                <!-- Messages (mobile) -->
                <button
                  class="btn btn-light btn-sm-square rounded-circle position-relative btn-icon d-inline-flex d-lg-none"
                  type="button"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#msgSheet"
                  aria-controls="msgSheet"
                  :aria-label="t.messages"
                >
                  <i class="fas fa-comments text-primary"></i>
                  <span
                    v-if="unreadMsgs>0"
                    class="badge rounded-pill bg-primary position-absolute top-0 start-100 translate-middle"
                  >{{ unreadMsgs }}</span>
                </button>

                <!-- Profile -->
                <div class="dropdown">
                  <button
                    ref="profileBtn"
                    class="btn btn-profile d-flex align-items-center gap-2"
                    data-bs-toggle="dropdown"
                    :aria-expanded="isProfileOpen ? 'true' : 'false'"
                    aria-haspopup="menu"
                  >
                    <img :src="navAvatarUrl" class="avatar" alt="avatar" />
                    <span class="fw-semibold d-none d-md-inline name-clip">{{ profile?.userName || t.user }}</span>
                    <i class="fas fa-chevron-down caret" :class="{ open: isProfileOpen }"></i>
                  </button>

                  <ul class="dropdown-menu dropdown-menu-end profile-menu shadow-lg rounded-3 p-2" data-bs-display="static" data-bs-boundary="viewport">
                    <li class="px-2 pt-2 pb-2">
                      <div class="d-flex align-items-center gap-3">
                        <img :src="navAvatarUrl" class="avatar-lg" alt="avatar" />
                        <div class="min-w-0">
                          <div class="fw-bold text-truncate">{{ profile?.userName || t.user }}</div>
                          <span class="badge bg-primary-subtle text-primary fw-semibold mt-1">{{ roleLabel }}</span>
                        </div>
                      </div>
                    </li>

                    <li><hr class="dropdown-divider my-2 text-primary" /></li>

                    <li>
                      <RouterLink v-slot="{ href, navigate }" custom to="/dashboard/profile">
                        <a :href="href" class="dropdown-item py-2" @click="goFromNav($event, navigate)">
                          <i class="bi-person-circle me-2"></i>
                          {{ t.manageProfile }}
                        </a>
                      </RouterLink>
                    </li>

                    <li>
                      <RouterLink v-slot="{ href, navigate }" custom to="/dashboard/settings">
                        <a :href="href" class="dropdown-item py-2" @click="goFromNav($event, navigate)">
                          <i class="bi-gear me-2"></i>
                          {{ t.settings }}
                        </a>
                      </RouterLink>
                    </li>

                    <li><hr class="dropdown-divider my-2 text-primary" /></li>

                    <li>
                      <button
                        class="dropdown-item py-2 hov"
                        data-bs-toggle="modal"
                        data-bs-target="#confirmLogoutModal"
                      >
                        <i class="bi-box-arrow-right me-2"></i>
                        {{ t.logout }}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </div>

    <!-- PAGE OUTLET -->
    <main class="flex-grow-1 dash-main" :class="{ 'dash-main-chat': isMessagesRoute }" @click="closeMobileNav">
      <RouterView v-if="!loading" :profile="profile" />
    </main>

    <!-- Notifications sheet (mobile) -->
    <div class="offcanvas offcanvas-bottom offcanvas-slim" tabindex="-1" id="notifSheet" aria-labelledby="notifSheetLabel">
      <div class="offcanvas-header">
        <h5 class="offcanvas-title text-primary" id="notifSheetLabel">{{ t.notifications }}</h5>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" :aria-label="t.close"></button>
      </div>
      <div class="offcanvas-body">
        <template v-if="notificationsList.length===0">
          <div class="px-2 py-3 text-muted small">{{ t.noUnreadNotifications }}</div>
        </template>
        <template v-else>
          <div
            v-for="n in notificationsList"
            :key="n.key"
            class="sheet-item py-2"
            :class="{ unread: n.__unread }"
          >
            <div class="d-flex align-items-start">
              <i class="me-2 mt-1" :class="n.__unread ? 'fas fa-circle-dot text-primary' : 'far fa-circle text-muted'"></i>
              <div class="flex-grow-1 min-w-0">
                <div class="text-truncate-2">{{ n.title || n.body || n.content }}</div>
                <div class="notif-meta d-flex align-items-center gap-2 mt-1">
                  <i class="fas fa-angle-right text-muted"></i>
                  <small class="text-muted">{{ parts(n.sentAt).date }}</small>
                  <span class="text-muted">•</span>
                  <small class="text-muted">{{ parts(n.sentAt).time }}</small>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
      <div class="offcanvas-footer border-top text-end p-2">
        <button class="small text-decoration-underline btn btn-link p-0" @click="goToNotifications()">{{ t.viewAll }}</button>
      </div>
    </div>

    <!-- Messages sheet (mobile) -->
    <div class="offcanvas offcanvas-bottom offcanvas-slim" tabindex="-1" id="msgSheet" aria-labelledby="msgSheetLabel">
      <div class="offcanvas-header">
        <h5 class="offcanvas-title text-primary" id="msgSheetLabel">{{ t.messages }}</h5>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" :aria-label="t.close"></button>
      </div>
      <div class="offcanvas-body">
        <template v-if="messagesUnread.length===0">
          <div class="px-2 py-3 text-muted small">{{ t.noUnreadMessages }}</div>
        </template>
        <template v-else>
          <button
            v-for="m in messagesUnread"
            :key="m.key"
            class="sheet-item py-2 w-100 text-start border-0 bg-transparent"
            :class="{ unread: m.__unread }"
            @click="openChatFromDropdown(m)"
          >
            <div class="d-flex align-items-start">
              <i class="fas fa-envelope me-2 mt-1" :class="m.__unread ? 'text-primary' : 'text-muted'"></i>
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex justify-content-between">
                  <strong class="me-2 text-truncate">{{ m.fromName || t.newMessage }}</strong>
                  <small class="text-muted">{{ dt(m.sentAt) }}</small>
                </div>
                <div class="small text-muted text-truncate-2">
                  {{ m.content || m.text || t.noContent }}
                </div>
              </div>
            </div>
          </button>
        </template>
      </div>
      <div class="offcanvas-footer border-top text-end p-2">
        <button class="small text-decoration-underline btn btn-link p-0" @click="goToChat()">{{ t.viewAll }}</button>
      </div>
    </div>

    <!-- Logout modal -->
    <div class="modal fade" id="confirmLogoutModal" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header ">
            <h5 class="modal-title">{{ t.confirmLogout }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" :aria-label="t.close"></button>
          </div>
          <div class="modal-body ">{{ t.confirmLogoutBody }}</div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">{{ t.cancel }}</button>
            <button
              type="button"
              class="btn btn-danger"
              @click="logout"
              :disabled="signingOut"
              data-bs-dismiss="modal"
            >
              <span v-if="!signingOut">{{ t.logout }}</span>
              <span v-else class="d-inline-flex align-items-center gap-2">
                {{ t.loggingOut }} <i class="fas fa-spinner fa-spin"></i>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { db, subscribeToAuth, signOutUser } from '@/lib/firebase'
import { ref as rtdbRef, child, get, query, orderByChild, equalTo, onChildAdded, onChildChanged, off, update } from 'firebase/database'
import localforage from 'localforage'
import { withSpinner } from '@/lib/spinner'
import { useLanguage } from '@/composables/useLanguage'

localforage.config({ name: 'life-drop', storeName: 'avatars' })

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const { isArabic, direction } = useLanguage()

const shellCopy = {
  ar: {
    location: 'اليمن (تعز)',
    home: 'الرئيسية',
    more: 'المزيد',
    about: 'من نحن',
    services: 'الخدمات',
    contact: 'تواصل معنا',
    dashboard: 'لوحة التحكم',
    manageUsers: 'إدارة المستخدمين',
    reports: 'التقارير',
    chat: 'المحادثة',
    manageRequests: 'إدارة الطلبات',
    donations: 'التبرعات',
    donors: 'المتبرعون',
    findRequests: 'البحث عن الطلبات',
    myDonations: 'تبرعاتي',
    notifications: 'الإشعارات',
    unread: 'غير مقروءة',
    noNotifications: 'لا توجد إشعارات',
    noUnreadNotifications: 'لا توجد إشعارات غير مقروءة',
    messages: 'الرسائل',
    noUnreadMessages: 'لا توجد رسائل غير مقروءة',
    newMessage: 'رسالة جديدة',
    noContent: '(لا يوجد محتوى)',
    viewAll: 'عرض الكل',
    user: 'المستخدم',
    manageProfile: 'إدارة الملف الشخصي',
    settings: 'الإعدادات',
    logout: 'تسجيل الخروج',
    confirmLogout: 'تأكيد تسجيل الخروج',
    confirmLogoutBody: 'هل أنت متأكد من رغبتك في تسجيل الخروج؟',
    cancel: 'إلغاء',
    close: 'إغلاق',
    loggingOut: 'جارٍ تسجيل الخروج...',
    failedSignOut: 'تعذر تسجيل الخروج.',
    yesterday: 'أمس',
    roleLabels: {
      SUPERADMIN: 'مشرف عام',
      ADMIN: 'مشرف',
      HOSPITAL: 'مستشفى',
      DONOR: 'متبرع'
    }
  }
}

const t = computed(() => shellCopy.ar)

const loading       = ref(true)
const signingOut    = ref(false)
const profile       = ref(null)
const adminKind     = ref('')

const isNotifOpen   = ref(false)
const isMsgOpen     = ref(false)

const usersMap      = ref({})

const initialDashboardOffset =
  typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1023.98px)').matches ? 120 : 160
const dashboardHeader = ref(null)
const dashboardTopOffset = ref(initialDashboardOffset)
const dashboardShellVars = computed(() => ({
  '--ld-dashboard-top': `${dashboardTopOffset.value}px`
}))
let dashboardResizeObserver = null

function updateDashboardTopOffset () {
  const h = Math.ceil(dashboardHeader.value?.getBoundingClientRect?.().height || 0)
  if (h > 0) dashboardTopOffset.value = h
}

/* ===== Role-aware nav ===== */
const effectiveRole = computed(() => {
  const base = (profile.value?.role || '').toUpperCase()
  if ((adminKind.value || '').toUpperCase() === 'SUPERADMIN') return 'SUPERADMIN'
  if (base === 'ADMIN') return 'ADMIN'
  return base
})
const roleLabel = computed(() => t.value.roleLabels[effectiveRole.value] || effectiveRole.value || '-')
const navLinks = computed(() => {
  switch ((effectiveRole.value || '').toUpperCase()) {
    case 'SUPERADMIN':
    case 'ADMIN':
      return [
        { label: t.value.dashboard,   to: '/dashboard/admin' },
        { label: t.value.manageUsers, to: '/dashboard/admin/users' },
        { label: t.value.reports,     to: '/dashboard/admin/reports' },
        { label: t.value.chat,        to: '/dashboard/admin/messages' }
      ]
    case 'HOSPITAL':
      return [
        { label: t.value.dashboard,       to: '/dashboard/hospital' },
        { label: t.value.manageRequests,  to: '/dashboard/hospital/manage' },
        { label: t.value.donations,       to: '/dashboard/hospital/donations' },
        { label: t.value.donors,          to: '/dashboard/hospital/donors' },
        { label: t.value.chat,            to: '/dashboard/hospital/messages' }
      ]
    default:
      return [
        { label: t.value.dashboard,    to: '/dashboard/donor' },
        { label: t.value.findRequests, to: '/dashboard/donor/requests' },
        { label: t.value.myDonations,  to: '/dashboard/donor/donations' },
        { label: t.value.chat,         to: '/dashboard/donor/messages' }
      ]
  }
})
const chatRoute = computed(() => {
  switch ((effectiveRole.value || '').toUpperCase()) {
    case 'SUPERADMIN':
    case 'ADMIN': return '/dashboard/admin/messages'
    case 'HOSPITAL':          return '/dashboard/hospital/messages'
    default:                  return '/dashboard/donor/messages'
  }
})
const allNotificationsRoute = '/dashboard/notifications'
const HOME_PATHS = ['/dashboard/home', '/home']
const isHomeActive = computed(() => HOME_PATHS.includes(route.path))
const isMessagesRoute = computed(() => /\/messages\/?$/.test(route.path))

/* ===== Avatar (local cache) ===== */
const DEFAULT_AVATAR = '/userdefult.png'
const localBlobUrl = ref('')
let previousBlobUrl = ''
const avatarKey = computed(() => profile.value?.uid ? `avatar:${profile.value.uid}` : '')
async function loadLocalAvatar () {
  if (!avatarKey.value) { setLocalBlobUrl(''); return }
  try {
    const blob = await localforage.getItem(avatarKey.value)
    if (blob instanceof Blob) {
      const url = URL.createObjectURL(blob)
      setLocalBlobUrl(url)
    } else setLocalBlobUrl('')
  } catch { setLocalBlobUrl('') }
}
function setLocalBlobUrl (url) {
  if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl)
  previousBlobUrl = url || ''
  localBlobUrl.value = url || ''
}
const navAvatarUrl = computed(() =>
  localBlobUrl.value || profile.value?.avatarUrl || profile.value?.photoURL || DEFAULT_AVATAR
)

/* ===== Time helpers ===== */
function friendlyTime (ts) {
  if (!ts) return '-'
  const diff = Date.now() - ts
  const sec = Math.floor(diff / 1000)
  if (isArabic.value) {
    if (sec < 60) return `${sec} ث`
    const min = Math.floor(sec / 60)
    if (min < 60) return `${min} د`
    const hr = Math.floor(min / 60)
    if (hr < 24) return `${hr} س`
    const day = Math.floor(hr / 24)
    if (day === 1) return t.value.yesterday
    if (day < 7) return `${day} ي`
    return new Date(ts).toLocaleString('ar')
  }

  if (sec < 60) return `${sec}s`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h`
  const day = Math.floor(hr / 24)
  if (day === 1) return 'Yesterday'
  if (day < 7) return `${day}d`
  return new Date(ts).toLocaleString()
}
function parts (ts) {
  if (!ts) return { date: '-', time: '-' }
  const d = new Date(ts)
  const locale = isArabic.value ? 'ar' : undefined
  return {
    date: d.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }),
    time: d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  }
}
const dt = (ts) => friendlyTime(ts)

/* ===== Dropdown flags ===== */
const isProfileOpen = ref(false)
const isMoreOpen    = ref(false)
const profileBtn    = ref(null)
const moreWrap      = ref(null)
const notifBtn      = ref(null)
const msgBtn        = ref(null)
const navbarCollapse = ref(null)

function wireDropdownEvents () {
  const hook = (el, flagRef) => {
    const d = el?.closest?.('.dropdown')
    d?.addEventListener('shown.bs.dropdown', () => {
      flagRef.value = true
      if (flagRef === isNotifOpen) markNotificationsSeen()
    })
    d?.addEventListener('hidden.bs.dropdown', () => { flagRef.value = false })
  }
  hook(profileBtn.value, isProfileOpen)
  hook(moreWrap.value,    isMoreOpen)
  hook(notifBtn.value,    isNotifOpen)
  hook(msgBtn.value,      isMsgOpen)
}

function closeHeaderDropdowns () {
  const Dropdown = typeof window !== 'undefined' ? window.bootstrap?.Dropdown : null
  dashboardHeader.value?.querySelectorAll?.('[data-bs-toggle="dropdown"]').forEach((toggle) => {
    Dropdown?.getInstance(toggle)?.hide()
  })
  isProfileOpen.value = false
  isMoreOpen.value = false
  isNotifOpen.value = false
  isMsgOpen.value = false
}

function closeMobileNav () {
  const el = navbarCollapse.value
  closeHeaderDropdowns()
  if (!el || !el.classList.contains('show')) return

  el.classList.remove('show')
  el.setAttribute('aria-expanded', 'false')

  const toggle = document.querySelector('[data-bs-target="#navbarCollapse"]')
  toggle?.classList.add('collapsed')
  toggle?.setAttribute('aria-expanded', 'false')
}

async function goFromNav (event, navigate) {
  event?.preventDefault?.()
  event?.stopPropagation?.()

  try {
    await navigate()
  } finally {
    closeMobileNav()
  }
}

function handleNavbarClick (event) {
  const target = event.target
  const isDropdownTrigger = target?.closest?.('[data-bs-toggle="dropdown"]')
  const isDropdownMenu = target?.closest?.('.dropdown-menu')
  const isDropdownItem = target?.closest?.('.dropdown-item')

  if (isDropdownTrigger || isDropdownMenu || isDropdownItem) return

  closeMobileNav()
}

function handleDocumentClick (event) {
  const el = navbarCollapse.value
  if (!el?.classList.contains('show')) return
  if (dashboardHeader.value?.contains?.(event.target)) return

  closeMobileNav()
}

/* ===== Current user ===== */
const meUid = computed(() => String(profile.value?.uid || ''))

/* =========================================================
   NOTIFICATIONS (per-user + unread + sound)
   ========================================================= */
const notifications = ref([])     // raw mapped (only for me)

/* NEW: latest 2 notifications (any status) for the header dropdown */
const headerLatestNotifications = computed(() =>
  notifications.value
    .slice()
    .sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    .slice(0, 2)
)

/* existing list for other UIs remains as-is (unread only) */
const notificationsList = computed(() => notifications.value.filter(n => n.__unread))
const unreadCount = computed(() => notifications.value.filter(n => n.__unread).length)

const seenNotifIds = new Set()
let notifOffAdd = null
let notifOffChange = null

function mapNotification(uid) {
  return (n) => {
    const sentAt = n.sentAt || n.createdAt || Date.now()
    const to = String(n.userUid || n.toUid || n.receiverUid || '')
    const forMe =
      to === uid ||
      (Array.isArray(n.recipients) && n.recipients.includes(uid)) ||
      (n.recipients && typeof n.recipients === 'object' && n.recipients[uid] === true) ||
      (n.targetUid && String(n.targetUid) === uid)
    const status = String(n.status || '').toLowerCase()
    const read =
      status === 'read' ||
      (Array.isArray(n.readBy) && n.readBy.includes(uid)) ||
      (n.readBy && n.readBy[uid] === true) ||
      !!n.readAt
    return {
      ...n,
      sentAt,
      __forMe: forMe,
      __unread: forMe && !read
    }
  }
}

async function seedNotifications(uid) {
  notifications.value = []
  try {
    const snap = await get(rtdbRef(db, 'notifications'))
    const v = snap.val() || {}
    const list = Array.isArray(v)
      ? v.filter(Boolean).map((x, i) => ({ key: String(x.key ?? i), ...x }))
      : Object.keys(v).map(k => ({ key: k, ...v[k] }))
    const mapped = list.map(mapNotification(uid)).filter(x => x.__forMe)
    mapped.forEach(n => seenNotifIds.add(n.key))
    notifications.value = mapped.sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
  } catch {
    notifications.value = []
  }
}

function subscribeLiveNotifications(uid) {
  try { if (notifOffAdd) notifOffAdd() } catch {}
  try { if (notifOffChange) notifOffChange() } catch {}

  const base = rtdbRef(db, 'notifications')

  const onAdd = onChildAdded(base, (s) => {
    const raw = { key: s.key, ...(s.val() || {}) }
    if (seenNotifIds.has(raw.key)) return
    const n = mapNotification(uid)(raw)
    if (!n.__forMe) return
    seenNotifIds.add(n.key)

    notifications.value = [n, ...notifications.value].sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))

    if (n.__unread) playNotifSound()
  })

  const onChange = onChildChanged(base, (s) => {
    const raw = { key: s.key, ...(s.val() || {}) }
    const n = mapNotification(uid)(raw)
    const i = notifications.value.findIndex(x => x.key === n.key)
    if (!n.__forMe) {
      if (i >= 0) notifications.value.splice(i, 1)
      return
    }
    if (i >= 0) {
      const next = notifications.value.slice()
      next[i] = n
      notifications.value = next.sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    } else {
      notifications.value = [n, ...notifications.value].sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    }
  })

  notifOffAdd    = () => off(base, 'child_added', onAdd)
  notifOffChange = () => off(base, 'child_changed', onChange)
}

async function markNotificationsSeen () {
  const uid = meUid.value
  if (!uid) return
  const toRead = notifications.value.filter(n => n.__unread)
  if (!toRead.length) return

  const updates = {}
  for (const n of toRead) {
    updates[`notifications/${n.key}/readBy/${uid}`] = true
    updates[`notifications/${n.key}/status`] = 'read'
    n.__unread = false // instant UI
  }
  try { await update(rtdbRef(db), updates) } catch {}
}

/* =========================================================
   MESSAGES (per-user + unread + sound)
   ========================================================= */
const messages = ref([])

/* ARRAY of unread messages for UI lists */
const messagesUnread = computed(() => messages.value.filter(m => m.__unread))

/* COUNT derived from the array above (for badges/labels) */
const unreadMsgs = computed(() => messagesUnread.value.length)

const seenMsgIds = new Set()
let msgsOffAdd = null
let msgsOffChange = null

async function seedMessages(uid) {
  messages.value = []
  try {
    const snap = await get(rtdbRef(db, 'messages'))
    const v = snap.val() || {}
    const list = Array.isArray(v)
      ? v.filter(Boolean).map((m, i) => ({ key: String(m.key ?? i), ...m }))
      : Object.keys(v).map(k => ({ key: k, ...v[k] }))
    const mapped = list.map(mapMessage(uid)).filter(m => m.__visibleToMe)
    mapped.forEach(m => seenMsgIds.add(m.key))
    messages.value = mapped.sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
  } catch {
    messages.value = []
  }
}

function mapMessage(uid) {
  return (m) => {
    const sentAt = m.sentAt || m.createdAt || 0
    const fromUid = m.senderUid || m.fromUid || ''
    const toUid   = m.receiverUid || m.toUid || ''
    const visible =
      String(toUid) === String(uid) ||
      String(fromUid) === String(uid) ||
      (Array.isArray(m.participants) && m.participants.includes(uid)) ||
      (m.participants && m.participants[uid] === true)

    const status = String(m.status || '').toLowerCase()
    const read =
      status === 'read' ||
      !!(m.read || m.readAt) ||
      (Array.isArray(m.readBy) && m.readBy.includes(uid)) ||
      (m.readBy && m.readBy[uid] === true)

    return {
      ...m,
      sentAt,
      fromName: nameOfUid(fromUid),
      __visibleToMe: visible,
      __unread: visible && !read && String(toUid) === String(uid)
    }
  }
}

function subscribeLiveMessages(uid) {
  try { if (msgsOffAdd) msgsOffAdd() } catch {}
  try { if (msgsOffChange) msgsOffChange() } catch {}

  const base = rtdbRef(db, 'messages')

  const cbAdd = onChildAdded(base, (s) => {
    const raw = { key: s.key, ...(s.val() || {}) }
    if (seenMsgIds.has(raw.key)) return
    const m = mapMessage(uid)(raw)
    if (!m.__visibleToMe) return
    seenMsgIds.add(m.key)

    messages.value = [m, ...messages.value].sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    if (m.__unread && String(m.senderUid || m.fromUid || '') !== String(uid)) {
      playChatSound()
    }
  })
  const cbChange = onChildChanged(base, (s) => {
    const raw = { key: s.key, ...(s.val() || {}) }
    const m = mapMessage(uid)(raw)
    const idx = messages.value.findIndex(x => x.key === m.key)

    if (!m.__visibleToMe) {
      if (idx >= 0) messages.value.splice(idx, 1)
      return
    }
    if (idx >= 0) {
      const next = messages.value.slice()
      next[idx] = m
      messages.value = next.sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    } else {
      messages.value = [m, ...messages.value].sort((a,b) => (b.sentAt || 0) - (a.sentAt || 0))
    }
  })

  msgsOffAdd = () => off(base, 'child_added', cbAdd)
  msgsOffChange = () => off(base, 'child_changed', cbChange)
}

/* ===== Users map ===== */
async function loadUsersMap () {
  try {
    const snap = await get(rtdbRef(db, 'users'))
    usersMap.value = snap.val() || {}
  } catch { usersMap.value = {} }
}
function nameOfUid (uid) {
  if (!uid) return ''
  return usersMap.value?.[uid]?.userName || usersMap.value?.[uid]?.email || t.value.user
}

/* ===== Navigation helpers ===== */
function goToChat (otherUid) {
  const q = otherUid ? { with: otherUid } : {}
  router.push({ path: chatRoute.value, query: q })
}
function goToNotifications () {
  router.push({ path: allNotificationsRoute })
}
function openChatFromDropdown (m) {
  const me = profile.value?.uid
  const other = String(m.senderUid || m.fromUid) === String(me)
    ? (m.receiverUid || m.toUid)
    : (m.senderUid || m.fromUid)
  goToChat(other)
}

/* ===== Sounds (separate for chat vs. notifications) =====
   Place your files at:
   /public/sounds/chat.mp3
   /public/sounds/notify.mp3
   (or update the paths below)
*/
let chatAudio, notifAudio
let audioArmed = false
function armAudio() {
  if (audioArmed) return
  audioArmed = true
  chatAudio  = new Audio('/sounds/chat.mp3')
  notifAudio = new Audio('/sounds/notify.mp3')
  chatAudio.preload = 'auto';  chatAudio.volume = 0.7
  notifAudio.preload = 'auto'; notifAudio.volume = 0.7
}
function playSafe(a){ try { a && (a.currentTime = 0, a.play().catch(()=>{})) } catch {} }
function playChatSound(){ armAudio(); playSafe(chatAudio) }
function playNotifSound(){ armAudio(); playSafe(notifAudio) }

/* ===== Auth + boot ===== */
let unsubAuth = null
let notifSheetEl

onMounted(async () => {
  updateDashboardTopOffset()
  window.addEventListener('resize', updateDashboardTopOffset)
  document.addEventListener('click', handleDocumentClick)
  if ('ResizeObserver' in window && dashboardHeader.value) {
    dashboardResizeObserver = new ResizeObserver(updateDashboardTopOffset)
    dashboardResizeObserver.observe(dashboardHeader.value)
  }

  // prime audio on first user gesture (required by some browsers)
  const gesture = () => { armAudio(); window.removeEventListener('pointerdown', gesture) }
  window.addEventListener('pointerdown', gesture, { once: true })

  unsubAuth = subscribeToAuth(async (u) => {
    if (!u) { router.replace('/login'); return }
    await withSpinner(async () => {
      await loadUser(u.uid)
      await loadUsersMap()
      await loadLocalAvatar()

      // notifications & messages
      await seedNotifications(u.uid)
      await seedMessages(u.uid)
      subscribeLiveNotifications(u.uid)
      subscribeLiveMessages(u.uid)
    })
    loading.value = false
  })

  wireDropdownEvents()

  notifSheetEl = document.getElementById('notifSheet')
  notifSheetEl?.addEventListener('shown.bs.offcanvas', markNotificationsSeen)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateDashboardTopOffset)
  document.removeEventListener('click', handleDocumentClick)
  dashboardResizeObserver?.disconnect?.()
  try { unsubAuth?.() } catch {}
  try { if (notifOffAdd) notifOffAdd() } catch {}
  try { if (notifOffChange) notifOffChange() } catch {}
  try { if (msgsOffAdd) msgsOffAdd() } catch {}
  try { if (msgsOffChange) msgsOffChange() } catch {}
  if (notifSheetEl) notifSheetEl.removeEventListener('shown.bs.offcanvas', markNotificationsSeen)
  if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl)
})

watch(() => route.fullPath, () => {
  closeMobileNav()
})

watch(() => profile.value?.uid, async (uid, old) => {
  if (uid && uid !== old) {
    await withSpinner(async () => {
      await loadUsersMap()
      await loadLocalAvatar()
      await seedNotifications(uid)
      await seedMessages(uid)
      subscribeLiveNotifications(uid)
      subscribeLiveMessages(uid)
    })
  }
})

/* ===== Load current user row (role + admin override) ===== */
async function loadUser (uid) {
  const usnap = await get(child(rtdbRef(db), `users/${uid}`))
  profile.value = { uid, ...(usnap.val() || {}) }
  try {
    const qAdmins = query(rtdbRef(db, 'admins'), orderByChild('userUid'), equalTo(uid))
    const asnap = await get(qAdmins)
    if (asnap.exists()) {
      const v = asnap.val()
      const row = Array.isArray(v) ? v.find(Boolean) : v[Object.keys(v)[0]]
      adminKind.value = (row?.role || '').toUpperCase()
    } else adminKind.value = ''
  } catch { adminKind.value = '' }
}

/* ===== Logout ===== */
async function logout () {
  signingOut.value = true
  try {
    await withSpinner(signOutUser())
    router.replace('/login')
  } catch {
    toast.error(t.value.failedSignOut)
  } finally {
    signingOut.value = false
  }
}
</script>

<style scoped>
.dash-main { padding-top: var(--ld-dashboard-top, 160px); }
.dash-main-chat {
  --ld-chat-shell-offset: var(--ld-dashboard-top, 160px);
  box-sizing: border-box;
  display: flex;
  min-height: 0;
  height: 100dvh;
  overflow: hidden;
  padding-top: var(--ld-chat-shell-offset);
}
#navbarCollapse { flex-wrap: nowrap; }
.navbar-nav.mx-auto { flex:1 1 auto; min-width:0; flex-wrap:nowrap; gap:.75rem; }
.navbar-nav .nav-link { font-size:.9rem; padding:.35rem .5rem; white-space:nowrap; }
@media (min-width: 1400px) { .navbar-nav .nav-link { font-size:.95rem; } }


.is-arabic .dropdown-menu,
.is-arabic .menu-panel,
.is-arabic .profile-menu,
.is-arabic .offcanvas,
.is-arabic .modal{
  text-align:right;
}
.is-arabic .fa-angle-right{ transform:rotate(180deg); }

.btn-profile { white-space:nowrap; }
.name-clip{ display:inline-block; max-width:10ch; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; vertical-align:bottom; }
@media (min-width: 1200px){ .name-clip{ max-width:14ch; } }  
@media (min-width: 992px) and (max-width:1199.98px){ .name-clip{ max-width:12ch; } } 

/* misc */
.heart-img { width:72px; height:72px; object-fit:contain; animation:beat 1.1s infinite; }
@keyframes beat { 0%,100%{transform:scale(1)} 25%{transform:scale(1.08)} 50%{transform:scale(.96)} 75%{transform:scale(1.06)} }
.avatar { width:38px; height:38px; border-radius:50%; object-fit:cover; border:2px solid var(--bs-primary); }
.avatar-lg { width:48px; height:48px; border-radius:50%; object-fit:cover; border:2px solid var(--bs-primary); }
.btn-icon { width:38px; height:38px; display:inline-flex; align-items:center; justify-content:center; padding:0; }
.badge { font-size:.65rem; }
.btn-profile { padding:.375rem .6rem; border-radius:999px; background:#fff; border:1px solid rgba(0,0,0,.08); transition:box-shadow .15s ease, border-color .15s ease; }
.btn-profile:hover { box-shadow:0 .25rem .75rem rgba(0,0,0,.06); border-color:rgba(0,0,0,.12); }
.caret, .nav-caret { transition:transform .15s ease; font-size:.85rem; color:var(--bs-primary); }
.caret.open, .nav-caret.open { transform:rotate(180deg); }

/* panels */
.menu-panel { width:360px; max-width:96vw; border:1px solid rgba(0,0,0,.08); font-family:'inter', sans-serif!important; }
.menu-body { max-height:320px; overflow:auto; }
.item { border-bottom:1px dashed rgba(0,0,0,.06); }
.item:last-child { border-bottom:0; }
.item.unread, .sheet-item.unread { background:rgba(13,110,253,.06); }
.item.unread strong, .sheet-item.unread strong { color:var(--bs-primary); }

/* clamp */
.text-truncate-2{ display:-webkit-box; -webkit-line-clamp:2; line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

.notif-meta small { font-size:.75rem; }
.offcanvas-slim { height:min(80vh,480px); border-top-left-radius:16px; border-top-right-radius:16px; }
.offcanvas-slim .offcanvas-body { padding-top:.25rem; }
.sheet-item { border-bottom:1px dashed rgba(0,0,0,.06); }
.sheet-item:last-child { border-bottom:0; }

@media (max-width: 991.98px) { .menu-panel { display:none !important; } }
.btn-sm-square { width:32px; height:32px; display:inline-flex; align-items:center; justify-content:center; padding:0; }
</style>
