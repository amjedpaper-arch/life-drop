import * as emailjs from '@emailjs/browser'
const EMAILJS_PUBLIC_KEY  = 'xxhWVbTXT9rx5k0j5'
const EMAILJS_SERVICE_ID  = 'service_6qjtymf'
const TPL_DONOR_TIMECHANGE_HOSPITAL = 'template_ptreard' 
const EMAIL_FROM_NAME = 'Life Drop'
const EMAIL_REPLY_TO  = 'lifedrop38@gmail.com'
const EMAIL_DEBUG = true
const SEND_TIMEOUT_MS = 15000
let _initState = { ok: false, error: null, at: 0 }
export function ensureInit () {
  try {
    if (_initState.ok) return _initState

    if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !TPL_DONOR_TIMECHANGE_HOSPITAL) {
      const e = new Error('[EmailJS] Missing configuration (PUBLIC_KEY / SERVICE_ID / TEMPLATE_ID).')
      _initState = { ok: false, error: e, at: Date.now() }
      console.error(e.message, {
        hasPublicKey: !!EMAILJS_PUBLIC_KEY,
        hasServiceId: !!EMAILJS_SERVICE_ID,
        hasTemplateId: !!TPL_DONOR_TIMECHANGE_HOSPITAL
      })
      return _initState
    }

    emailjs.init(EMAILJS_PUBLIC_KEY)
    _initState = { ok: true, error: null, at: Date.now() }
    if (EMAIL_DEBUG) console.log('[EmailJS][DonorTimeChange->Hospital] init OK')
    return _initState
  } catch (error) {
    _initState = { ok: false, error, at: Date.now() }
    console.error('[EmailJS][DonorTimeChange->Hospital] init failed:', error)
    return _initState
  }
}

function withTimeout (promise, ms, label = 'email request') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[EmailJS] ${label} timed out after ${ms}ms`)), ms)
    promise.finally(() => clearTimeout(t)).then(resolve, reject)
  })
}

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim())

function origin () {
  return (
    (typeof location !== 'undefined' && location?.origin) ||
    (import.meta?.env?.VITE_APP_ORIGIN) ||
    'https://lifedrop-423be.web.app'
  )
}

export async function sendDonorTimeChangeEmailToHospital (opts = {}) {
  const init = ensureInit()
  const report = { ok: false, initOk: init.ok, attempted: 0, sent: 0, skipped: 0, failures: [], errors: [] }

  try {
    if (!init.ok) throw (init.error || new Error('[EmailJS] Not initialized'))

    const params = {
      to_name:       opts.toName || 'المستشفى',
      to_email:      opts.toEmail || '',
      from_name:     EMAIL_FROM_NAME,
      reply_to:      EMAIL_REPLY_TO,

      hospital_name: opts.hospitalName || 'المستشفى',
      donor_name:    opts.donorName || 'المتبرع',
      donor_blood:   opts.donorBlood || '',
      request_id:    opts.requestId || '',
      donation_id:   opts.donationId || '',

      current_time:  opts.currentTime || '',
      proposed_time: opts.proposedTime || '',
      reason:        opts.reason || '',
      timezone:      opts.timezone || (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
      cta_url:       opts.ctaUrl || `${origin()}/dashboard/hospital/requests`
    }

    const toEmail = String(params.to_email || '').trim()
    if (!toEmail || !isEmail(toEmail)) {
      report.skipped++
      if (EMAIL_DEBUG) console.warn('[EmailJS][DonorTimeChange->Hospital] skipped invalid to_email:', toEmail)
      return report
    }

    report.attempted++
    if (EMAIL_DEBUG) console.log('[EmailJS][DonorTimeChange->Hospital] sending →', toEmail, params)

    const res = await withTimeout(
      emailjs.send(EMAILJS_SERVICE_ID, TPL_DONOR_TIMECHANGE_HOSPITAL, params, EMAILJS_PUBLIC_KEY),
      SEND_TIMEOUT_MS,
      `donor_time_change → ${toEmail}`
    )

    if (res?.status === 200) {
      report.ok = true
      report.sent++
      if (EMAIL_DEBUG) console.log('[EmailJS][DonorTimeChange->Hospital] sent OK →', toEmail)
    } else {
      const failure = { to: toEmail, error: res }
      report.failures.push(failure)
      report.errors.push(failure)
      console.error('[EmailJS][DonorTimeChange->Hospital] send failed (non-200) →', toEmail, res)
    }

    return report
  } catch (err) {
    report.errors.push(err)
    report.failures.push({ to: opts?.toEmail, error: err })
    console.error('[EmailJS][DonorTimeChange->Hospital] send failed:', err)
    return report
  }
}
