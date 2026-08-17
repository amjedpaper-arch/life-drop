import { ref as rtdbRef, push, update } from 'firebase/database'
import { sendBulkDonorMatchEmails } from '@/services/requestemailService'
import { sendBulkDonorMatchSMS } from '@/services/smsService'

// ✅ module load log
console.log('[match] module loaded', {
  hasEmailFn: typeof sendBulkDonorMatchEmails === 'function',
  hasSmsFn: typeof sendBulkDonorMatchSMS === 'function'
})

export function canDonate(donor, recipient){
  donor = (donor || '').toUpperCase()
  recipient = (recipient || '').toUpperCase()
  const abo = x => x.replace(/[+-]/g,'')
  const rh  = /-$/.test(donor) ? '-' : '+'
  const rrh = /-$/.test(recipient) ? '-' : '+'
  const aboCompat = { O:['O','A','B','AB'], A:['A','AB'], B:['B','AB'], AB:['AB'] }
  const aboOk = (aboCompat[abo(donor)] || []).includes(abo(recipient))
  const rhOk  = (rh === '-') || (rh === '+' && rrh === '+')

  // ✅ log
  console.log('[match] canDonate', { donor, recipient, aboOk, rhOk, ok: (aboOk && rhOk) })

  return aboOk && rhOk
}

export function distanceKm(a,b){
  if(!a||!b||a.lat==null||a.lng==null||b.lat==null||b.lng==null) {
    // ✅ log
    console.log('[match] distanceKm missing coords', { a, b })
    return null
  }
  const R=6371, toRad=x=>x*Math.PI/180
  const dLat=toRad(b.lat-a.lat), dLng=toRad(b.lng-a.lng)
  const la1=toRad(a.lat), la2=toRad(b.lat)
  const h=Math.sin(dLat/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2
  const km = Math.round(R*2*Math.asin(Math.sqrt(h))*10)/10

  // ✅ log
  console.log('[match] distanceKm', { a, b, km })

  return km
}

function urgencyLabel(v){
  const u = String(v || '').toUpperCase()
  return { CRITICAL:'حرجة', HIGH:'عالية', MEDIUM:'متوسطة', LOW:'منخفضة' }[u] || u
}

export function estimateMatchCount({ donors, users, bloodType, hospitalLoc, radiusKm }){
  try{
    // ✅ log
    console.log('[match] estimateMatchCount start', {
      donors: donors?.length,
      users: users?.length,
      bloodType,
      hospitalLoc,
      radiusKm
    })

    if(!bloodType) return 0
    const compatible=(donors||[]).filter(d=>
      canDonate((d.bloodType||'').toUpperCase(), (bloodType||'').toUpperCase())
    )

    // ✅ log
    console.log('[match] compatible donors', { count: compatible.length })

    if(!hospitalLoc||hospitalLoc.lat==null) return compatible.length
    const r=Number(radiusKm)||50
    const within = compatible.filter(d=>{
      const dk=d.location||null
      const dist=distanceKm(hospitalLoc, dk)
      return dist===null?false:dist<=r
    }).length

    // ✅ log
    console.log('[match] estimateMatchCount result', { within, radius: r })

    return within
  }catch(e){
    console.error('[match] estimateMatchCount failed', e)
    return 0
  }
}

export async function matchDonorsAndNotify({ db, request, hospital, donors, users, radiusKm }){
  // ✅ entry log
  console.log('[match] matchDonorsAndNotify called', {
    requestId: request?._key || request?.key,
    hospitalId: request?.hospitalId,
    bloodType: request?.bloodType,
    quantity: request?.quantity,
    urgency: request?.urgency,
    donors: donors?.length,
    users: users?.length,
    radiusKm
  })

  const hospitalLoc = hospital?.location || null
  const r = Number(radiusKm) || 50
  const uniqUsers = new Set()

  // ✅ log
  console.log('[match] hospitalLoc/radius', { hospitalLoc, r })

  let candidates = []
  try{
    candidates = (donors||[])
      .filter(d => canDonate((d.bloodType||'').toUpperCase(), (request?.bloodType||'').toUpperCase()))
      .map(d => {
        const u = (users||[]).find(x => String(x._key) === String(d.userUid)) || {}
        const dist = hospitalLoc ? distanceKm(hospitalLoc, d.location||null) : null
        return { donor:d, user:u, distance:dist }
      })
      .filter(x => {
        const ok =
          x.user && x.user._key && !uniqUsers.has(x.user._key) &&
          (x.distance===null || x.distance<=r)

        if (ok) uniqUsers.add(x.user._key)

        // ✅ log each candidate decision (careful: can be noisy)
        console.log('[match] candidate filter', {
          userId: x?.user?._key,
          donorUid: x?.donor?.userUid,
          distance: x?.distance,
          ok
        })

        return ok
      })
      .sort((a,b)=> (a.distance??Infinity) - (b.distance??Infinity))
  }catch(e){
    console.error('[match] candidate build failed', e)
    candidates = []
  }

  const matches = candidates.length
  const now = Date.now()
  const updates = {}
  const matchBase = `/matches/${request._key}`

  // ✅ summary log
  console.log('[match] candidates summary', {
    matches,
    first: candidates[0] ? { user: candidates[0]?.user?._key, dist: candidates[0]?.distance } : null
  })

  try{
    for(const { user, donor, distance } of candidates){
      updates[`${matchBase}/${user._key}`] = {
        donorUid: user._key,
        requestId: request._key,
        hospitalId: request.hospitalId,
        bloodType: donor.bloodType || null,
        distanceKm: distance,
        createdAt: now
      }

      const notifKey = push(rtdbRef(db,'notifications')).key
      updates[`/notifications/${notifKey}`] = {
        key: notifKey, _key: notifKey,
        userUid: user._key,
        type: 'donor_match',
        title: 'مريض قريب يحتاج إلى فصيلة دمك',
        body: `${hospital?.hospitalName || hospital?.name || 'مستشفى'} يحتاج إلى فصيلة ${String(request.bloodType).toUpperCase()} (${request.quantity} ${Number(request.quantity)===1?'كيس':'أكياس'}، ${urgencyLabel(request?.urgency)}).`,
        meta: { requestId: request._key, hospitalId: request.hospitalId, distanceKm: distance },
        status: 'unread',
        sentAt: now
      }

      // ✅ log each update item
      console.log('[match] prepared updates', {
        userId: user._key,
        notifKey,
        distance
      })
    }

    const keys = Object.keys(updates)
    console.log('[match] DB updates count', { count: keys.length })

    if(keys.length) {
      await update(rtdbRef(db), updates)
      console.log('[match] DB update OK')
    }
  }catch(e){
    console.error('[matchDonorsAndNotify] DB update failed', e)
  }

  if(matches===0){
    console.log('[match] no matches -> return empty reports')
    return {
      matches:0,
      emailed:0,
      emailReport:{ sent:0, attempted:0, skipped:0, failures:[], initOk:true, errors:[] },
      smsReport:{ sent:0, attempted:0, skipped:0, failures:[], initOk:true, errors:[] }
    }
  }

  let emailReport = { sent:0, attempted:0, skipped:0, failures:[], initOk:true, errors:[] }

  try{
    console.log('[match] sending emails start', { matches })
    emailReport = await sendBulkDonorMatchEmails({
      candidates,
      hospitalName: hospital?.hospitalName || hospital?.name || 'المستشفى',
      request
    })
    console.log('[match] emails done', emailReport)
  }catch(e){
    console.error('[email] failed', e)
  }

  const smsReport = await sendBulkDonorMatchSMS({
    candidates,
    hospitalName: hospital?.hospitalName || hospital?.name || 'المستشفى',
    request
  }).then(r => {
    console.log('[match] sms done', r)
    return r
  }).catch(e=>{
    console.error('[sms] failed', e)
    const fallback = { sent:0, attempted:0, skipped:0, failures:[{to:'*',error:e}], initOk:false, errors:[e] }
    console.log('[match] sms fallback report', fallback)
    return fallback
  })

  const result = { matches, emailed: emailReport.sent||0, emailReport, smsReport }

 
  console.log('[match] final result', result)

  return result
}
