import {
  ref as rtdbRef,
  push,
  set,
  update,
  get
} from 'firebase/database'
import {
  matchDonorsAndNotify,
  estimateMatchCount as _estimateMatchCount,
} from '@/services/matchingService'

const DEBUG = !!import.meta?.env?.VITE_EMAIL_DEBUG || false

function toList (val) {
  if (!val) return []
  if (Array.isArray(val)) {
    return val.filter(Boolean).map((row, i) => ({ _key: String(row.key ?? i), ...row }))
  }
  return Object.keys(val).map(k => ({ _key: k, ...val[k] }))
}

const ucase = (v) => String(v || '').toUpperCase()
const nnum  = (v, def = 0) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : def
}

export async function createBloodRequest (db, { hospitalId, bloodType, quantity, urgency, notes }) {
  try {
    if (!hospitalId) throw new Error('معرّف المستشفى غير موجود.')

    const ref = push(rtdbRef(db, 'bloodRequests'))
    const key = ref.key
    if (!key) throw new Error('تعذر إنشاء معرّف الطلب.')

    const payload = {
      key, _key: key,
      hospitalId,
      bloodType: ucase(bloodType),
      quantity: nnum(quantity, 1),
      fulfilledUnits: 0,
      urgency: ucase(urgency || 'MEDIUM'),
      status: 'ACTIVE',
      notes: notes || '',
      createdAt: Date.now()
    }

    await set(ref, payload)
    if (DEBUG) console.log('[requestService] createBloodRequest ok', payload)
    return payload
  } catch (e) {
    console.error('[requestService] createBloodRequest failed', e)
    throw e
  }
}

export async function saveHospitalNotifyRadius (db, hospitalId, radiusKm) {
  try {
    if (!hospitalId) throw new Error('معرّف المستشفى غير موجود.')
    await set(rtdbRef(db, `hospitals/${hospitalId}/settings/notifyRadiusKm`), nnum(radiusKm, 50))
    if (DEBUG) console.log('[requestService] saveHospitalNotifyRadius ok', hospitalId, radiusKm)
  } catch (e) {
    console.error('[requestService] saveHospitalNotifyRadius failed', e)
    throw e
  }
}

/**
 * ✅ FIXED: Merge updates into the existing request instead of overwriting the whole object.
 */
export async function updateBloodRequest (db, requestId, patch) {
  try {
    if (!requestId) throw new Error('معرّف الطلب غير موجود.')

    const clean = {}
    if ('bloodType' in patch) clean.bloodType = ucase(patch.bloodType)
    if ('quantity'  in patch) clean.quantity  = nnum(patch.quantity, 1)
    if ('urgency'   in patch) clean.urgency   = ucase(patch.urgency)
    if ('notes'     in patch) clean.notes     = patch.notes || ''
    if ('fulfilledUnits' in patch) clean.fulfilledUnits = nnum(patch.fulfilledUnits, 0)

    clean.updatedAt = Date.now()

    // ✅ update child path (MERGE), do not replace the whole /bloodRequests/{id} object
    await update(rtdbRef(db, `bloodRequests/${requestId}`), clean)

    if (DEBUG) console.log('[requestService] updateBloodRequest ok', requestId, clean)
  } catch (e) {
    console.error('[requestService] updateBloodRequest failed', e)
    throw e
  }
}

/**
 * ✅ FIXED: Merge status/fulfilledUnits into existing request.
 */
export async function setRequestStatus (db, requestId, { status, fulfilledUnits }) {
  try {
    if (!requestId) throw new Error('معرّف الطلب غير موجود.')

    const patch = { status: ucase(status || 'ACTIVE'), updatedAt: Date.now() }
    if (fulfilledUnits != null) patch.fulfilledUnits = nnum(fulfilledUnits, 0)

    await update(rtdbRef(db, `bloodRequests/${requestId}`), patch)

    if (DEBUG) console.log('[requestService] setRequestStatus ok', requestId, patch)
  } catch (e) {
    console.error('[requestService] setRequestStatus failed', e)
    throw e
  }
}

/**
 * ✅ FIXED: Merge fulfilledUnits/status into existing request.
 */
export async function updateFulfilledUnits (db, requestId, units, nextStatusIfAny) {
  try {
    if (!requestId) throw new Error('معرّف الطلب غير موجود.')

    const patch = { fulfilledUnits: nnum(units, 0), updatedAt: Date.now() }
    if (nextStatusIfAny) patch.status = ucase(nextStatusIfAny)

    await update(rtdbRef(db, `bloodRequests/${requestId}`), patch)

    if (DEBUG) console.log('[requestService] updateFulfilledUnits ok', requestId, patch)
  } catch (e) {
    console.error('[requestService] updateFulfilledUnits failed', e)
    throw e
  }
}

export async function fetchUsers (db) {
  try {
    const s = await get(rtdbRef(db, 'users'))
    return toList(s.val())
  } catch (e) {
    console.error('[requestService] fetchUsers failed', e)
    return []
  }
}

export async function fetchDonors (db) {
  try {
    const s = await get(rtdbRef(db, 'donors'))
    return toList(s.val())
  } catch (e) {
    console.error('[requestService] fetchDonors failed', e)
    return []
  }
}

export async function fetchHospitals (db) {
  try {
    const s = await get(rtdbRef(db, 'hospitals'))
    return toList(s.val())
  } catch (e) {
    console.error('[requestService] fetchHospitals failed', e)
    return []
  }
}

export async function fetchHospitalByUserUid (db, userUid) {
  try {
    if (!userUid) return null

    const direct = await get(rtdbRef(db, `hospitals/${userUid}`))
    if (direct.exists()) {
      const v = direct.val()
      return { _key: userUid, key: userUid, ...v }
    }

    const s = await get(rtdbRef(db, 'hospitals'))
    const list = toList(s.val())
    return list.find(h => String(h.userUid) === String(userUid)) || null
  } catch (e) {
    console.error('[requestService] fetchHospitalByUserUid failed', e)
    return null
  }
}

export async function createRequestAndMatch (db, {
  hospital,
  users, donors,
  radiusKm = 50,
  payload
}) {
  try {
    const hospitalId = hospital?._key || hospital?.key
    if (!hospitalId) throw new Error('لم يتم العثور على مستشفى للمستخدم الحالي.')

    const request = await createBloodRequest(db, {
      hospitalId,
      bloodType: payload?.bloodType,
      quantity:  payload?.quantity,
      urgency:   payload?.urgency,
      notes:     payload?.notes
    })

    let _users  = users
    let _donors = donors
    if (!_users  || !_users.length)  _users  = await fetchUsers(db)
    if (!_donors || !_donors.length) _donors = await fetchDonors(db)

    const { matches, emailed, emailReport } = await matchDonorsAndNotify({
      db,
      request,
      hospital,
      donors: _donors,
      users:  _users,
      radiusKm
    })

    if (DEBUG) console.log('[requestService] createRequestAndMatch ->', { matches, emailed, emailReport })
    return { request, matches, emailed, emailReport }
  } catch (e) {
    console.error('[requestService] createRequestAndMatch failed', e)
    throw e
  }
}

export async function createRequestThenMatchWithLookups (db, { myUid, users, donors, radiusKm = 50, payload }) {
  try {
    const hospital = await fetchHospitalByUserUid(db, myUid)
    if (!hospital) throw new Error('لم يتم العثور على مستشفى لهذا الحساب.')
    return await createRequestAndMatch(db, { hospital, users, donors, radiusKm, payload })
  } catch (e) {
    console.error('[requestService] createRequestThenMatchWithLookups failed', e)
    throw e
  }
}

export const estimateMatchCount = _estimateMatchCount
