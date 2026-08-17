import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getDatabase } from 'firebase-admin/database'
import serviceAccount from '../serviceAccount.json' with { type: 'json' }

/* --------------------------- firebase init --------------------------- */
initializeApp({
  credential : cert(serviceAccount),
  databaseURL: 'https://lifedrop-397ab-default-rtdb.firebaseio.com'
})
const auth = getAuth()
const db   = getDatabase()

/* ------------------------------ helpers ------------------------------ */
const now = () => Date.now()
const toLower = (v = '') => String(v || '').toLowerCase()
const encodeKey = (s = '') => toLower(String(s)).replaceAll('.', ',')
const ensureCapitalStart = (pw = '') => (pw ? pw[0].toUpperCase() + pw.slice(1) : pw)
const isNumericKey = (k) => /^\d+$/.test(String(k))
const safeKey = (k) => (isNumericKey(k) ? `u_${k}` : String(k))

const ageInYears = (iso) => {
  try {
    const d = new Date(iso)
    const n = new Date()
    let y = n.getFullYear() - d.getFullYear()
    const m = n.getMonth() - d.getMonth()
    if (m < 0 || (m === 0 && n.getDate() < d.getDate())) y--
    return y
  } catch { return 0 }
}
const computeEligibility = (dobIso) => {
  const yrs = ageInYears(dobIso)
  if (yrs < 15) return { status: 'Underage',        ageYears: yrs, calculatedAt: now() }
  if (yrs < 18) return { status: 'ConsentRequired', ageYears: yrs, calculatedAt: now() }
  return            { status: 'Ready',              ageYears: yrs, calculatedAt: now() }
}

/* ------------------------------ seed data ---------------------------- */
const USERS = [
  // ADMIN
  { uid: 'uid_admin',           email: 'admin1234@gmail.com',   password: 'Admin@1234',   userName: 'Admin',      username: 'Admin',      phone: '+966555000001', role: 'ADMIN' },
  // DONORS
  { uid: 'uid_donor_ali',       email: 'donorA@gmail.com',      password: 'DonorA@123',   userName: 'Ali',        username: 'Ali',        phone: '+966555000002', role: 'DONOR' },
  { uid: 'uid_donor_sara',      email: 'donorB@gmail.com',      password: 'DonorB@123',   userName: 'Sara',       username: 'Sara',       phone: '+966555000003', role: 'DONOR' },
  { uid: 'uid_donor_nasser',    email: 'donorC@gmail.com',      password: 'DonorC@123',   userName: 'Nasser',     username: 'Nasser',     phone: '+966555000004', role: 'DONOR' },
  { uid: 'uid_donor_fatimah',   email: 'donorD@gmail.com',      password: 'DonorD@123',   userName: 'Fatimah',    username: 'Fatimah',    phone: '+966555000005', role: 'DONOR' },
  // HOSPITALS
  { uid: 'uid_hosp_wds',        email: 'info@wds-hosp.sa',      password: 'Hospital@123', userName: 'WDS-Gen',    username: 'WDS-Gen',    phone: '+966555000006', role: 'HOSPITAL' },
  { uid: 'uid_hosp_amal',       email: 'contact@amal-clinic.sa',password: 'Hospital@123', userName: 'Al-Amal',    username: 'Al-Amal',    phone: '+966555000007', role: 'HOSPITAL' },
  { uid: 'uid_hosp_rawdah',     email: 'info@rawdah-mc.sa',     password: 'Hospital@123', userName: 'Al-Rawdah',  username: 'Al-Rawdah',  phone: '+966555000008', role: 'HOSPITAL' },
  { uid: 'uid_hosp_royal',      email: 'admin@royalcare.sa',    password: 'Hospital@123', userName: 'Royal-Care', username: 'Royal-Care', phone: '+966555000009', role: 'HOSPITAL' }
]

const ADMINS = [ { key: 'uid_admin', role: 'SUPERADMIN', userUid: 'uid_admin' } ]

const HOSPITALS = [
  { userUid: 'uid_hosp_wds',   hospitalName: 'Wadi Ad-Dawāsir General Hospital', address: 'King Abdullah Rd., WDS', phone: '19910',       settings: { notifyRadiusKm: 50 } },
  { userUid: 'uid_hosp_amal',  hospitalName: 'Al-Amal Clinic',                    address: 'Al-Faisaliah Dist., WDS', phone: '9200123456', settings: { notifyRadiusKm: 50 } },
  { userUid: 'uid_hosp_rawdah',hospitalName: 'Al-Rawdah Medical Ctr',             address: 'King Fahd Rd., WDS',      phone: '0112345678', settings: { notifyRadiusKm: 50 } },
  { userUid: 'uid_hosp_royal', hospitalName: 'Royal Care Hospital',               address: 'Madina Rd., WDS',         phone: '8001234567', settings: { notifyRadiusKm: 50 } }
]

const DONORS = [
  { userUid: 'uid_donor_ali',     bloodType: 'O+',  dateOfBirth: '1998-05-12', address: 'Al-Nakhil Dist., WDS' },
  { userUid: 'uid_donor_sara',    bloodType: 'A-',  dateOfBirth: '2000-11-23', address: 'Al-Dakhil Dist., WDS' },
  { userUid: 'uid_donor_nasser',  bloodType: 'B+',  dateOfBirth: '1995-02-17', address: 'Al-Nahda Dist., WDS'  },
  { userUid: 'uid_donor_fatimah', bloodType: 'AB+', dateOfBirth: '1993-08-02', address: 'Al-Safa Dist., WDS'   }
]

const BLOOD_REQUESTS = [
  { seedKey: 'req_wds_o_pos',   hospitalUid: 'uid_hosp_wds',   bloodType: 'O+',  quantity: 2, urgency: 'HIGH',   location: 'ER – WDS General',  status: 'ACTIVE',   createdAt: now() - 60000 },
  { seedKey: 'req_wds_a_neg',   hospitalUid: 'uid_hosp_wds',   bloodType: 'A-',  quantity: 1, urgency: 'MEDIUM', location: 'ICU – WDS General', status: 'ACTIVE',   createdAt: now() - 50000 },
  { seedKey: 'req_royal_b_pos', hospitalUid: 'uid_hosp_royal', bloodType: 'B+',  quantity: 3, urgency: 'HIGH',   location: 'Royal Care OR',     status: 'ACTIVE',   createdAt: now() - 40000 },
  { seedKey: 'req_amal_ab_pos', hospitalUid: 'uid_hosp_amal',  bloodType: 'AB+', quantity: 1, urgency: 'LOW',    location: 'Al-Amal Clinic',    status: 'CANCELED', createdAt: now() - 30000 }
]

const DONATIONS = [
  { donorUid: 'uid_donor_ali',     seedRequest: 'req_wds_o_pos',   scheduledTime: '2025-05-22T10:00:00+03:00', status: 'SCHEDULED' },
  { donorUid: 'uid_donor_sara',    seedRequest: 'req_wds_a_neg',   scheduledTime: '2025-05-23T14:00:00+03:00', status: 'COMPLETED' },
  { donorUid: 'uid_donor_nasser',  seedRequest: 'req_royal_b_pos', scheduledTime: '2025-05-24T09:00:00+03:00', status: 'CANCELED'  },
  { donorUid: 'uid_donor_fatimah', seedRequest: 'req_amal_ab_pos', scheduledTime: '2025-05-24T11:30:00+03:00', status: 'SCHEDULED' }
]

const NOTIFICATIONS = [
  { text: 'Urgent need: 2 units O+',        status: 'SENT',      userUid: 'uid_donor_ali',  seedRequest: 'req_wds_o_pos' },
  { text: 'Donation confirmed – thank you', status: 'DELIVERED', userUid: 'uid_donor_sara', seedRequest: 'req_wds_a_neg' },
  { text: 'Reminder: appointment tomorrow', status: 'READ',      userUid: 'uid_donor_ali',  seedRequest: 'req_wds_o_pos' },
  { text: 'Request canceled by hospital',   status: 'SENT',      userUid: 'uid_donor_sara', seedRequest: 'req_amal_ab_pos' }
]

/* --------------------------- validations ----------------------------- */
function validateIdentities () {
  const seen = { uid: new Set(), email: new Map(), phone: new Map(), unameExact: new Map() }
  const dup = []
  for (const u of USERS) {
    const uid   = String(u.uid)
    const email = toLower(u.email)
    const phone = String(u.phone || '')
    const uname = String(u.username || u.userName || '')

    if (seen.uid.has(uid)) dup.push(`Duplicate uid: ${uid}`); else seen.uid.add(uid)
    if (seen.email.has(email)) dup.push(`Duplicate email: ${email}`); else seen.email.set(email, uid)
    if (!uname) dup.push(`Missing username for uid=${uid}`)
    if (seen.unameExact.has(uname)) dup.push(`Duplicate username (exact): ${uname}`); else seen.unameExact.set(uname, uid)
    if (phone) {
      if (seen.phone.has(phone)) dup.push(`Duplicate phone: ${phone}`); else seen.phone.set(phone, uid)
    }
  }
  if (dup.length) throw new Error('Identity validation failed:\n - ' + dup.join('\n - '))
}

const HOSPITAL_PHONE_PATTERNS = [
  /^19\d{3}$/,                    // 199xx
  /^9200\d{6}$/,                  // 9200xxxxxx (10 digits total)
  /^0(11|12|13|14|16|17)\d{7}$/,  // 0(11|12|13|14|16|17)xxxxxxx
  /^800\d{7}$/                    // 800xxxxxxx
]
function validateHospitalPhones () {
  const dup = []
  const seen = new Map()
  for (const h of HOSPITALS) {
    const phRaw = String(h.phone || '')
    const ph    = phRaw.replace(/\D/g, '')
    if (!HOSPITAL_PHONE_PATTERNS.some(re => re.test(ph))) {
      dup.push(`Invalid hospital phone for ${h.hospitalName}: ${phRaw}`)
    }
    if (seen.has(ph)) dup.push(`Duplicate hospital phone: ${phRaw}`)
    else seen.set(ph, true)
  }
  if (dup.length) {
    throw new Error(
      'Hospital phone validation failed:\n - ' +
      dup.join('\n - ') +
      '\n\nUse a valid Saudi hospital number: 199xx, 9200xxxxxx, 0(11|12|13|14|16|17)xxxxxxx, or 800xxxxxxx.'
    )
  }
}

/* ---------------------------- auth upserts --------------------------- */
async function upsertAuthUser (u) {
  const password = ensureCapitalStart(u.password)
  const base = {
    uid: u.uid,
    email: u.email,
    password,
    displayName: u.userName,
    emailVerified: true,
    disabled: false
  }
  if (u.phone) base.phoneNumber = u.phone

  try {
    await auth.updateUser(u.uid, base)
    console.log(`Auth↑ ${u.uid}`)
  } catch {
    await auth.createUser(base)
    console.log(`Auth＋ ${u.uid}`)
  }
  const role = String(u.role || 'DONOR').toUpperCase()
  await auth.setCustomUserClaims(u.uid, { role })
}

/* -------------------------- structure writers ------------------------ */
// MINIMAL users/ doc (no role-specific fields here)
function userProfileRecord (u) {
  return {
    email: String(u.email),
    userName: String(u.userName),
    role: String(u.role || 'DONOR').toUpperCase(),
    createdAt: now()
  }
}

async function writeBaseTrees () {
  const updates = {}

  // users (write ONLY identity fields)
  for (const u of USERS) {
    const roleUp = String(u.role || 'DONOR').toUpperCase()
    const userKey = safeKey(u.uid)

    updates[`users/${userKey}`] = userProfileRecord(u)
    updates[`indexes/usersByRole/${roleUp}/${userKey}`] = true

    // Lookups (values are the Auth UID)
    const unameExact = String(u.username || u.userName)
    updates[`lookups/username/${unameExact}`] = u.uid
    updates[`lookups/userByEmail/${encodeKey(u.email)}`] = u.uid
    if (u.phone) updates[`lookups/userByPhone/${encodeKey(u.phone)}`] = u.uid

    // Map Auth UID -> user doc key
    updates[`lookups/userDocKeyByUid/${u.uid}`] = userKey
  }

  // hospitals (role-specific collection)
  for (const h of HOSPITALS) {
    const hk = safeKey(h.userUid)
    updates[`hospitals/${hk}`] = {
      userUid: h.userUid,
      hospitalName: h.hospitalName,
      address: h.address,
      phone: String(h.phone || ''),
      settings: h.settings || { notifyRadiusKm: 50 }
    }
    updates[`indexes/hospitalsByUser/${hk}/${hk}`] = true
    if (h.phone) updates[`lookups/hospitalByPhone/${encodeKey(h.phone)}`] = h.userUid
  }

  // donors (role-specific collection)
  for (const d of DONORS) {
    const u = USERS.find(x => x.uid === d.userUid) || {}
    const dk = safeKey(d.userUid)
    const elig = computeEligibility(d.dateOfBirth)
    updates[`donors/${dk}`] = {
      userUid: d.userUid,
      address: d.address,
      bloodType: d.bloodType,
      dateOfBirth: d.dateOfBirth,
      phone: String(u.phone || ''),
      eligibility: elig
    }
    updates[`indexes/donorsByUser/${dk}/${dk}`] = true
    updates[`indexes/donorsByBlood/${d.bloodType}/${dk}`] = true
  }

  // admins
  for (const a of ADMINS) {
    const ak = safeKey(a.key)
    updates[`admins/${ak}`] = { ...a, role: String(a.role || 'ADMIN').toUpperCase() }
  }

  await db.ref().update(updates)
}

/* --------- optional: one-time cleanup to strip old duplicated fields ---------- */
async function cleanupDuplicatedUserFields () {
  const snap = await db.ref('users').get()
  if (!snap.exists()) return

  const removableKeys = new Set([
    // donor-only
    'phone','dob','donorAddress','bloodType','eligibility',
    // hospital-only
    'hospitalName','hospitalAddress','hospitalPhone'
  ])

  const updates = {}
  snap.forEach(child => {
    const uid = child.key
    const val = child.val() || {}
    for (const k of Object.keys(val)) {
      if (removableKeys.has(k)) {
        updates[`users/${uid}/${k}`] = null
      }
    }
  })
  if (Object.keys(updates).length) {
    await db.ref().update(updates)
    console.log('Cleaned duplicated role-specific fields from users/')
  }
}

/* ------------------- human request ID generation --------------------- */
async function genUniqueReqHumanId (start = 1001) {
  let n = start
  while (true) {
    const id = `rqs-${n}`
    const snap = await db.ref(`lookups/requestByHumanId/${id}`).get()
    if (!snap.exists()) return id
    n++
  }
}

/* ------------------- create requests (push IDs) ---------------------- */
async function writeRequestsDonationsNotifications () {
  const seedKeyToReqId = new Map()
  let humanCounter = 1001

  // requests
  for (const r of BLOOD_REQUESTS) {
    const reqRef = db.ref('bloodRequests').push()
    const reqId  = reqRef.key
    const reqIdHuman = await genUniqueReqHumanId(humanCounter++)

    const record = {
      id: reqId,
      reqIdHuman,
      hospitalId: r.hospitalUid,
      bloodType: String(r.bloodType || '').toUpperCase(),
      quantity: Number(r.quantity || 1),
      fulfilledUnits: 0,
      urgency: String(r.urgency || 'MEDIUM').toUpperCase(),
      status:  String(r.status  || 'ACTIVE').toUpperCase(),
      location: r.location || '',
      createdAt: r.createdAt || now()
    }

    const updates = {}
    updates[`bloodRequests/${reqId}`] = record
    updates[`indexes/requestsByHospital/${safeKey(r.hospitalUid)}/${reqId}`] = true
    updates[`lookups/requestByHumanId/${reqIdHuman}`] = reqId
    await db.ref().update(updates)

    seedKeyToReqId.set(r.seedKey, reqId)
    console.log(`Request＋ ${reqIdHuman} (${reqId})`)
  }

  // donations
  for (const d of DONATIONS) {
    const requestId  = seedKeyToReqId.get(String(d.seedRequest))
    if (!requestId) continue

    const reqSnap    = await db.ref(`bloodRequests/${requestId}`).get()
    const hospitalId = reqSnap.val()?.hospitalId || null

    const donationRef = db.ref('donations').push()
    const donationId  = donationRef.key
    const createdAt   = (() => { try { return new Date(d.scheduledTime).getTime() || now() } catch { return now() } })()

    const rec = {
      id: donationId,
      requestId,
      donorUid: d.donorUid,
      hospitalId,
      scheduledTime: d.scheduledTime,
      createdAt,
      status: String(d.status || 'SCHEDULED').toUpperCase()
    }
    const ups = {}
    ups[`donations/${donationId}`] = rec
    ups[`indexes/donationsByDonor/${safeKey(d.donorUid)}/${donationId}`] = true
    if (hospitalId) ups[`indexes/donationsByHospital/${safeKey(hospitalId)}/${donationId}`] = true
    ups[`indexes/donationsByRequest/${requestId}/${donationId}`] = true
    await db.ref().update(ups)
    console.log(`Donation＋ ${donationId}`)
  }

  // notifications
  for (const n of NOTIFICATIONS) {
    const requestId = seedKeyToReqId.get(String(n.seedRequest)) || null
    const notifRef = db.ref('notifications').push()
    const nid = notifRef.key
    const rec = {
      id: nid,
      userUid: n.userUid,
      type: 'system',
      body: n.text,
      status: String(n.status || 'SENT').toUpperCase(),
      sentAt: now(),
      meta: requestId ? { requestId } : {}
    }
    const ups = {}
    ups[`notifications/${nid}`] = rec
    ups[`indexes/notificationsByUser/${safeKey(n.userUid)}/${nid}`] = true
    await db.ref().update(ups)
    console.log(`Notification＋ ${nid}`)
  }
}

/* -------------------------------- stats ------------------------------- */
async function writeStats () {
  const snapCounts = async (path) => (await db.ref(path).get()).numChildren()
  const [users, admins, hospitals, donors, requests, donations, notifications] = await Promise.all([
    snapCounts('users'),
    snapCounts('admins'),
    snapCounts('hospitals'),
    snapCounts('donors'),
    snapCounts('bloodRequests'),
    snapCounts('donations'),
    snapCounts('notifications')
  ])
  await db.ref('stats/totals').set({
    users, admins, hospitals, donors, requests, donations, notifications,
    updatedAt: now()
  })
}

/* --------------------------------- run -------------------------------- */
async function main () {
  try {
    validateIdentities()
    validateHospitalPhones()

    for (const u of USERS) await upsertAuthUser(u)

    // One-time cleanup for any previously duplicated fields in users/
    await cleanupDuplicatedUserFields()

    await writeBaseTrees()
    await writeRequestsDonationsNotifications()
    await writeStats()

    console.log('\n✅ Seed complete.\n- users/ contains ONLY identity (email, userName, role, createdAt)\n- donors/ & hospitals/ contain ALL role-specific fields\n- lookups/ & indexes/ populated\n')
    process.exit(0)
  } catch (e) {
    console.error('\n❌ Seeder failed:', e?.name || e?.code || 'Error', '\n', e?.message || e)
    process.exit(1)
  }
}

main()
