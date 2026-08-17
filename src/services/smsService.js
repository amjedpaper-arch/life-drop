const FN_URL  = (import.meta.env.VITE_TWILIO_FN_URL || '').trim()
const SHARED  = (import.meta.env.VITE_SMS_SECRET || '').trim()
const DEBUG   = !!import.meta.env.VITE_SMS_DEBUG
const TIMEOUT = 15000
const PAUSE   = 150

// ✅ LOG #1 (module load)
console.log('[SMS] loaded', {
  FN_URL,
  hasSecret: !!SHARED,
  secretLen: SHARED?.length || 0,
  debug: DEBUG
})

function isE164(n){ return /^\+\d{7,15}$/.test(String(n||'').trim()) }
function strip(n){ return String(n||'').replace(/[()\-\s\u00A0]/g,'').trim() }

// Yemen-friendly + keeps original behavior for other numbers
function toE164(n){
  const s = strip(n)
  if (!s) return ''

  if (s.startsWith('+')) return isE164(s) ? s : ''

  const digits = s.replace(/\D+/g, '')

  // 7XXXXXXXX -> +9677XXXXXXXX
  if (/^7\d{8}$/.test(digits)) return `+967${digits}`

  // fallback: treat as full countrycode+number digits
  if (/^\d{7,15}$/.test(digits)) return `+${digits}`

  return ''
}
function urgencyLabel(v){
  const u = String(v || '').toUpperCase()
  return { CRITICAL:'حرجة', HIGH:'عالية', MEDIUM:'متوسطة', LOW:'منخفضة' }[u] || u
}

function sleep(ms){ return new Promise(r=>setTimeout(r,ms)) }
function withTimeout(promise, ms, label='sms'){
  return new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(new Error(`[SMS] ${label} timed out after ${ms}ms`)),ms)
    promise.finally(()=>clearTimeout(t)).then(resolve,reject)
  })
}

function ensure(){
  const ok = !!FN_URL && !!SHARED
  if(!ok && DEBUG) console.error('[SMS] Missing VITE_TWILIO_FN_URL or VITE_SMS_SECRET',{FN_URL,SHARED:!!SHARED})
  return ok
}

export async function sendOneSms(to, body){
  // ✅ LOG (per send)
  console.log('[SMS] sendOneSms called', { to, bodyLen: String(body||'').length })

  if(!ensure()) throw new Error('خدمة الرسائل النصية غير مهيأة.')

  const e164 = toE164(to)

  // ✅ LOG (after normalize)
  console.log('[SMS] normalized', { rawTo: to, e164 })

  if(!e164) throw new Error('رقم الهاتف غير صالح.')

  let res
  try{
    // ✅ LOG (before fetch)
    console.log('[SMS] fetching', {
      FN_URL,
      headers: { 'Content-Type':'application/json', 'X-Secret': SHARED ? '(set)' : '(missing)' },
      payload: { to:e164, body:String(body||'').slice(0,140) }
    })

    res = await withTimeout(fetch(FN_URL,{
      method:'POST',
      headers:{ 'Content-Type':'application/json','X-Secret':SHARED },
      body: JSON.stringify({ to:e164, body:String(body||'').slice(0,140) })
    }), TIMEOUT, `send to ${e164}`)

    // ✅ LOG (after fetch)
    console.log('[SMS] fetch response', { ok: res.ok, status: res.status })
  }catch(e){
    if(DEBUG) console.error('[SMS] fetch failed', e)
    throw e
  }

  if(!res.ok){
    const text = await res.text().catch(()=> '')
    const msg = text || `HTTP ${res.status}`
    if(DEBUG) console.error('[SMS] non-OK response', msg)
    throw new Error(msg)
  }

  const json = await res.json().catch(()=> ({}))

  // ✅ LOG (parsed json)
  console.log('[SMS] response json', json)

  if(json && json.error) throw new Error(json.error || 'تعذر إرسال الرسالة.')
  return json
}

export async function sendBulkDonorMatchSMS({ candidates=[], hospitalName, request }){
  // ✅ LOG #2 (bulk start)
  console.log('[SMS] bulk start', {
    initOk: ensure(),
    candidates: candidates?.length,
    hospitalName,
    requestId: request?._key || request?.key,
    FN_URL,
    hasSecret: !!SHARED
  })

  const report = { sent:0, attempted:0, skipped:0, failures:[], initOk:ensure(), errors:[] }
  if(!candidates.length) return report
  if(!report.initOk){ report.errors.push({error:'خدمة الرسائل النصية غير مهيأة.'}); return report }

  const units = String(request?.quantity??'').trim()
  const urg   = urgencyLabel(request?.urgency)
  const blood = String(request?.bloodType||'').toUpperCase()
  const hosp  = hospitalName || 'المستشفى'
  const seen  = new Set()

  for(const item of candidates){
    const raw = String(item?.donor?.phone || item?.user?.phone || '').trim()

    // ✅ LOG (each candidate raw phone)
    console.log('[SMS] candidate phone raw=', raw)

    const phone = toE164(raw)

    // ✅ LOG (each candidate normalized)
    console.log('[SMS] candidate phone normalized=', { raw, phone })

    if(!phone || seen.has(phone)){
      report.skipped++
      if(DEBUG) console.warn('[SMS] skip',{reason:(!phone?'invalid':'duplicate'), phone:raw, uid:item?.user?._key})
      continue
    }
    seen.add(phone)

    const dist = item?.distance==null ? '' : `، حوالي ${item.distance} كم`
    const text = `Life Drop: ${hosp} يحتاج إلى فصيلة ${blood} (${units} ${+units===1?'كيس':'أكياس'}، ${urg}${dist}). افتح التطبيق للرد.`

    try{
      report.attempted++
      const res = await sendOneSms(phone, text)
      if(res?.sid) report.sent++
      else report.failures.push({ to:phone, error:res||'خطأ غير معروف' })
    }catch(e){
      report.failures.push({ to:phone, error:e?.message||String(e) })
      report.errors.push({ error:e?.message||String(e) })
      if(DEBUG) console.error('[SMS] send failed', phone, e)
    }

    if(PAUSE>0) await sleep(PAUSE)
  }

  // ✅ LOG (bulk done)
  console.log('[SMS] bulk done', report)

  return report
}
