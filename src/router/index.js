
import { createRouter, createWebHistory } from 'vue-router'

import Landing from '@/views/Landing.vue'
import Login from '@/views/auth/Login.vue'
import Register from '@/views/auth/Register.vue'
import ForgotPassword from '@/views/auth/ForgotPassword.vue'

const Dashboard              = () => import('@/views/Dashboard.vue')
const Home                   = () => import('@/views/Home.vue')
const Profile                = () => import('@/views/Profile.vue')

const DonorHome              = () => import('@/views/donor/DonorHome.vue')
const DonorFindRequests      = () => import('@/views/donor/DonorFindRequests.vue')
const DonorDonations         = () => import('@/views/donor/DonorDonations.vue')

// Hospital
const HospitalRequests       = () => import('@/views/hospital/HospitalDashboard.vue') // dashboard
const HospitalManageRequests = () => import('@/views/hospital/HospitalManageRequests.vue')
const HospitalDonors         = () => import('@/views/hospital/HospitalDonors.vue')
const HospitalDonations      = () => import('@/views/hospital/HospitalDonations.vue')

// Admin
const AdminHome              = () => import('@/views/admin/AdminHome.vue')
const AdminManageUsers       = () => import('@/views/admin/AdminManageUsers.vue')
const AdminHospitals         = () => import('@/views/admin/AdminHospitals.vue')
const Reports                = () => import('@/views/admin/Reports.vue')

const Chat                   = () => import('@/views/chat.vue')
const Notifications          = () => import('@/views/notifications.vue')

import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged, setPersistence, browserLocalPersistence } from 'firebase/auth'
import { ref as rtdbRef, child, get, query, orderByChild, equalTo } from 'firebase/database'

setPersistence(auth, browserLocalPersistence).catch(() => {})

/* ---------- Auth bootstrap ---------- */
let _authReady
const authReady = () => {
  if (_authReady) return _authReady
  _authReady = new Promise(resolve => {
    const off = onAuthStateChanged(auth, () => { off(); resolve() })
  })
  return _authReady
}

/* ---------- Cached role ---------- */
let cachedUid  = null
let cachedRole = null

async function getEffectiveRole () {
  const u = auth.currentUser
  if (!u) return ''
  if (cachedUid === u.uid && cachedRole) return cachedRole

  let role = ''
  try {
    const usnap = await get(child(rtdbRef(db), `users/${u.uid}`))
    role = (usnap.val()?.role || '').toUpperCase()
  } catch {}

  try {
    const qAdmins = query(rtdbRef(db, 'admins'), orderByChild('userUid'), equalTo(u.uid))
    const asnap = await get(qAdmins)
    if (asnap.exists()) {
      const v   = asnap.val()
      const row = Array.isArray(v) ? v.find(Boolean) : v[Object.keys(v)[0]]
      const ak  = (row?.role || '').toUpperCase()
      if (ak === 'ADMIN' || ak === 'SUPERADMIN') role = ak
    }
  } catch {}

  cachedUid  = u.uid
  cachedRole = role
  return role
}

const DEFAULT_AUTH_HOME = '/dashboard/home'

function roleToPath (role) {
  if (role === 'ADMIN' || role === 'SUPERADMIN') return '/dashboard/admin'
  if (role === 'HOSPITAL') return '/dashboard/hospital'
  if (role === 'DONOR') return '/dashboard/donor'
  return DEFAULT_AUTH_HOME
}

function safeNextRedirect (to, next, dst) {
  if (!dst || dst === to.fullPath) return next()
  return next(dst)
}

/* ---------- Email verification helpers ---------- */
async function refreshUser () {
  const u = auth.currentUser
  if (!u) return null
  try { await u.reload() } catch {}
  return auth.currentUser
}

function isUserVerified (u) {
  const providers = (u?.providerData || []).map(p => p.providerId)
  // Google sign-in is inherently verified; otherwise require emailVerified
  return !!u?.emailVerified || providers.includes('google.com')
}

/* ---------- Router ---------- */
const router = createRouter({
  history: createWebHistory(),
  linkActiveClass: '',
  linkExactActiveClass: 'active',
  routes: [
    { path: '/', component: Landing },
    { path: '/home', redirect: '/dashboard/home' },
    { path: '/login', component: Login, meta: { guestOnly: true, hideBackToTop: true } },
    { path: '/register', component: Register, meta: { guestOnly: true, hideBackToTop: true } },
    { path: '/forgot-password', component: ForgotPassword, meta: { guestOnly: true, hideBackToTop: true } },
    { path: '/profile', redirect: '/dashboard/profile' },

    {
      path: '/dashboard',
      component: Dashboard,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: async () => {
            const role = await getEffectiveRole()
            return role ? roleToPath(role) : DEFAULT_AUTH_HOME
          }
        },

        // Shared
        { path: 'home', name: 'AppHome', component: Home, meta: { requiresAuth: true } },
        { path: 'profile', name: 'Profile', component: Profile, meta: { requiresAuth: true } },
        { path: 'settings', redirect: { name: 'Profile' } },
        { path: 'notifications', name: 'Notifications', component: Notifications, meta: { requiresAuth: true } },

        // ===== Donor Area =====
        { path: 'donor',              name: 'DonorHome',         component: DonorHome,        meta: { requiresAuth: true, roles: ['DONOR'] } },
        { path: 'donor/requests',     name: 'DonorFindRequests', component: DonorFindRequests, meta: { requiresAuth: true, roles: ['DONOR'] } },
        { path: 'donor/donations',    name: 'DonorDonations',    component: DonorDonations,   meta: { requiresAuth: true, roles: ['DONOR'] } },
        // Alias for legacy buttons (“Manage Appointments”)
        { path: 'donor/appointments', name: 'DonorAppointments', component: DonorDonations,   meta: { requiresAuth: true, roles: ['DONOR'] } },
        { path: 'donor/messages',     name: 'DonorMessages',     component: Chat,             meta: { requiresAuth: true, roles: ['DONOR'], hideBackToTop: true } },

        // ===== Hospital Area =====
        { path: 'hospital',            name: 'HospitalRequests',       component: HospitalRequests,       meta: { requiresAuth: true, roles: ['HOSPITAL'] } },
        { path: 'hospital/manage',     name: 'HospitalManageRequests', component: HospitalManageRequests, meta: { requiresAuth: true, roles: ['HOSPITAL'] } },
        { path: 'hospital/donors',     name: 'HospitalDonors',         component: HospitalDonors,         meta: { requiresAuth: true, roles: ['HOSPITAL'] } },
        { path: 'hospital/donations',  name: 'HospitalDonations',      component: HospitalDonations,      meta: { requiresAuth: true, roles: ['HOSPITAL'] } },
        // Old “new” URL → dashboard (modal opens there)
        { path: 'hospital/new',        redirect: { name: 'HospitalRequests' } },
        { path: 'hospital/messages',   name: 'HospitalMessages',       component: Chat,                    meta: { requiresAuth: true, roles: ['HOSPITAL'], hideBackToTop: true } },

        // ===== Admin Area =====
        { path: 'admin',           name: 'AdminHome',        component: AdminHome,        meta: { requiresAuth: true, roles: ['ADMIN','SUPERADMIN'] } },
        { path: 'admin/users',     name: 'AdminManageUsers', component: AdminManageUsers, meta: { requiresAuth: true, roles: ['ADMIN','SUPERADMIN'] } },
        { path: 'admin/hospitals', name: 'AdminHospitals',   component: AdminHospitals,   meta: { requiresAuth: true, roles: ['ADMIN','SUPERADMIN'] } },
        { path: 'admin/messages',  name: 'AdminMessages',    component: Chat,             meta: { requiresAuth: true, roles: ['ADMIN','SUPERADMIN'], hideBackToTop: true } },
        { path: 'admin/reports',   name: 'AdminReports',     component: Reports,          meta: { requiresAuth: true, roles: ['ADMIN','SUPERADMIN'] } },

        // Role-based messages redirect
        {
          path: 'messages',
          name: 'Messages',
          meta: { requiresAuth: true, hideBackToTop: true },
          redirect: async () => {
            const role = await getEffectiveRole()
            if (role === 'HOSPITAL') return '/dashboard/hospital/messages'
            if (role === 'DONOR')    return '/dashboard/donor/messages'
            if (role === 'ADMIN' || role === 'SUPERADMIN') return '/dashboard/admin/messages'
            return DEFAULT_AUTH_HOME
          }
        }
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior (to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  }
})

/* ---------- Global guard: must be authenticated AND verified ---------- */
router.beforeEach(async (to, from, next) => {
  await authReady()

  // Keep user fresh; emailVerified can change after confirmation
  const user = await refreshUser()
  const verified = isUserVerified(user)

  // Only compute role when we will use it, and only for verified users
  const needRole =
    verified &&
    (to.path === '/' ||
     to.path === '/login' ||
     to.path === '/register' ||
     to.meta.guestOnly === true ||
     to.matched.some(r => Array.isArray(r.meta?.roles)))
  const role = needRole ? await getEffectiveRole() : ''

  // Block all auth-required routes if not signed in OR not verified
  if (to.meta.requiresAuth && (!user || !verified)) {
    const q = { redirect: to.fullPath }
    if (user && !verified) q.verify = '1' // optional flag for your login UI
    return next({ path: '/login', query: q })
  }

  // Do not auto-redirect authenticated-but-unverified users off guest pages
  if (to.meta.guestOnly && user && verified) {
    return safeNextRedirect(to, next, roleToPath(role))
  }

  // Landing/login/register → only bounce to dashboard if verified
  if (user && verified && (to.path === '/' || to.path === '/login' || to.path === '/register')) {
    return safeNextRedirect(to, next, roleToPath(role))
  }

  // Role-gated child routes: must also be verified
  if (to.matched.some(r => Array.isArray(r.meta?.roles))) {
    if (!user || !verified) {
      const q = { redirect: to.fullPath }
      if (user && !verified) q.verify = '1'
      return next({ path: '/login', query: q })
    }
    const allowed = to.matched.find(r => Array.isArray(r.meta?.roles))?.meta.roles || []
    if (!allowed.includes(role)) {
      return safeNextRedirect(to, next, roleToPath(role))
    }
  }

  next()
})

export default router
