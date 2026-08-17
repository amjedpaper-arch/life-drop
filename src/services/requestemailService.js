import * as emailjs from '@emailjs/browser'
const EMAILJS_PUBLIC_KEY  = 'MtLyC9bgWNyB2u6r7'
const EMAILJS_SERVICE_ID  = 'service_ku8u7qu'
const EMAILJS_TEMPLATE_ID = 'template_z9kt2tr'
const EMAIL_FROM_NAME = 'Life Drop'
const EMAIL_REPLY_TO  = 'lifedrop38@gmail.com'
const EMAIL_DEBUG = true
const SEND_TIMEOUT_MS = 15000
let _initState = { ok: false, error: null, at: 0 }
export function ensureInit () {
  try {
    if (_initState.ok) return _initState
    if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID) {
      const e = new Error('[EmailJS] Missing configuration (PUBLIC_KEY / SERVICE_ID / TEMPLATE_ID).')
      _initState = { ok: false, error: e, at: Date.now() }
      console.error(e.message, {
        hasPublicKey: !!EMAILJS_PUBLIC_KEY,
        hasServiceId: !!EMAILJS_SERVICE_ID,
        hasTemplateId: !!EMAILJS_TEMPLATE_ID
      })
      return _initState
    }
    emailjs.init(EMAILJS_PUBLIC_KEY)
    _initState = { ok: true, error: null, at: Date.now() }
    if (EMAIL_DEBUG) console.log('[EmailJS] init OK')
    return _initState
  } catch (error) {
    _initState = { ok: false, error, at: Date.now() }
    console.error('[EmailJS] init failed:', error)
    return _initState
  }
}

function withTimeout(promise, ms, label = 'email request') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[EmailJS] ${label} timed out after ${ms}ms`)), ms)
    promise.finally(() => clearTimeout(t)).then(resolve, reject)
  })
}

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim())
const up = (s) => String(s || '').toUpperCase()


/**
 * Sends donor-match emails via EmailJS.
 * Throws if at least one candidate existed but **zero** emails were sent.
 *
 * Template must define:
 *   To Email: {{to_email}}
 *   From Name: {{from_name}}  (OK)
 *   From Email: Use Default Email Address  
 *   Reply To: {{reply_to}}
 *   Body variables: {{hospital_name}}, {{blood_type}}, {{units}}, {{urgency}},
 *                   {{distance_km}}, {{cta_url}}, {{request_id}}, {{to_name}}
 *
 * @param {{candidates:Array<{user:any,distance:number|null}>, hospitalName:string, request:any}} args
 * @returns {Promise<{sent:number, attempted:number, skipped:number, failures:Array<{to:string,error:any}>, initOk:boolean, errors:Array}>}
 */
export async function sendBulkDonorMatchEmails ({ candidates = [], hospitalName, request }) {
  const init = ensureInit()
  const report = { sent: 0, attempted: 0, skipped: 0, failures: [], initOk: init.ok, errors: [] }

  try {
    if (!Array.isArray(candidates) || candidates.length === 0) {
      if (EMAIL_DEBUG) console.warn('[EmailJS] No candidates to email.')
      return report
    }
    if (!init.ok) {
      const e = init.error || new Error('[EmailJS] Not initialized')
      report.errors.push({ error: e })
      throw e
    }

    const origin =
      (typeof location !== 'undefined' && location?.origin) ||
      (import.meta?.env?.VITE_APP_ORIGIN) ||
      'https://lifedrop-423be.web.app'
    for (const item of candidates) {
      const rawEmail = item?.user?.email || item?.user?.userEmail || null
      const toEmail  = rawEmail
      const toName   = (item?.user?.userName || 'المتبرع').toString()

      if (!toEmail || !isEmail(toEmail)) {
        report.skipped++
        if (EMAIL_DEBUG) console.warn('[EmailJS] Skipping (no/invalid email):', item?.user?._key, rawEmail)
        continue
      }

      const params = {
        to_email: toEmail,
        to_name : toName,
        from_name: EMAIL_FROM_NAME,
        reply_to : EMAIL_REPLY_TO,
        hospital_name: hospitalName || 'المستشفى',
        blood_type: up(request?.bloodType),
        units: String(request?.quantity ?? ''),
        urgency: up(request?.urgency),
        distance_km: item?.distance == null ? 'N/A' : `${item.distance}`,
        cta_url: `${origin}/dashboard/donor/requests`,
        request_id: request?._key || request?.key || ''
      }

      report.attempted++
      if (EMAIL_DEBUG) console.log('[EmailJS] sending →', toEmail, params)

      try {
        const res = await withTimeout(
          emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params, EMAILJS_PUBLIC_KEY),
          SEND_TIMEOUT_MS,
          `send to ${toEmail}`
        )
        if (res?.status === 200) {
          report.sent++
          if (EMAIL_DEBUG) console.log('[EmailJS] sent OK →', toEmail)
        } else {
          const failure = { to: toEmail, error: res }
          report.failures.push(failure)
          report.errors.push(failure)
          console.error('[EmailJS] send failed (non-200) →', toEmail, res)
        }
      } catch (err) {
        const failure = { to: toEmail, error: err }
        report.failures.push(failure)
        report.errors.push(failure)
        console.error('[EmailJS] send failed →', toEmail, err)
      }
    }
    if (report.attempted > 0 && report.sent === 0) {
      const e = new Error('لم يتم إرسال أي رسائل بريد إلكتروني للمتبرعين.')
      e.report = report
      console.error('[EmailJS] All email attempts failed.', report)
      throw e
    }
    return report
  } catch (err) {
    report.errors.push({ error: err })
    console.error('[EmailJS] bulk send failed:', err)
    throw err
  }
}
