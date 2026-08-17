
import * as emailjs from '@emailjs/browser'
const EMAILJS_PUBLIC_KEY  = 'xxhWVbTXT9rx5k0j5'
const EMAILJS_SERVICE_ID  = 'service_6qjtymf'
const TPL_APPT_SCHEDULED  = 'template_n34peio' 
const EMAIL_FROM_NAME = 'Life Drop'
const EMAIL_REPLY_TO  = 'lifedrop38@gmail.com'
const EMAIL_DEBUG = true
const SEND_TIMEOUT_MS = 15000
let _initState = { ok: false, error: null, at: 0 }
export function ensureInit () {
  try {
    if (_initState.ok) return _initState

    if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !TPL_APPT_SCHEDULED) {
      const e = new Error('[EmailJS][Schedule] Missing configuration (PUBLIC_KEY / SERVICE_ID / TPL_APPT_SCHEDULED).')
      _initState = { ok: false, error: e, at: Date.now() }
      console.error(e.message, {
        hasPublicKey: !!EMAILJS_PUBLIC_KEY,
        hasServiceId: !!EMAILJS_SERVICE_ID,
        hasTemplateId: !!TPL_APPT_SCHEDULED
      })
      return _initState
    }

    emailjs.init(EMAILJS_PUBLIC_KEY)
    _initState = { ok: true, error: null, at: Date.now() }
    if (EMAIL_DEBUG) console.log('[EmailJS][Schedule] init OK')
    return _initState
  } catch (error) {
    _initState = { ok: false, error, at: Date.now() }
    console.error('[EmailJS][Schedule] init failed:', error)
    return _initState
  }
}

function withTimeout (promise, ms, label = 'email request') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[EmailJS][Schedule] ${label} timed out after ${ms}ms`)), ms)
    promise.finally(() => clearTimeout(t)).then(resolve, reject)
  })
}

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim())

function origin () {
  return (
    (typeof location !== 'undefined' && location?.origin) ||
    (import.meta?.env?.VITE_APP_ORIGIN) ||
    'https://lifedrop.app'
  )
}

async function safeSend ({ templateId, params, label }) {
  const init = ensureInit()
  const report = {
    ok: false,
    initOk: init.ok,
    templateId,
    attempted: 0,
    sent: 0,
    skipped: 0,
    failures: [],
    errors: []
  }

  try {
    if (!init.ok) throw (init.error || new Error('[EmailJS][Schedule] Not initialized'))
    if (!templateId) {
      const e = new Error('[EmailJS][Schedule] Missing templateId')
      report.errors.push(e)
      if (EMAIL_DEBUG) console.warn('[EmailJS][Schedule] missing templateId')
      return report
    }

    const toEmail = String(params?.to_email || '').trim()
    if (!toEmail || !isEmail(toEmail)) {
      report.skipped++
      if (EMAIL_DEBUG) console.warn('[EmailJS][Schedule] skipped invalid to_email:', toEmail)
      return report
    }

    report.attempted++
    if (EMAIL_DEBUG) console.log('[EmailJS][Schedule] sending →', label || templateId, toEmail)

    const res = await withTimeout(
      emailjs.send(EMAILJS_SERVICE_ID, templateId, params, EMAILJS_PUBLIC_KEY),
      SEND_TIMEOUT_MS,
      label || `send to ${toEmail}`
    )

    if (res?.status === 200) {
      report.ok = true
      report.sent++
      if (EMAIL_DEBUG) console.log('[EmailJS][Schedule] sent OK →', toEmail)
    } else {
      const failure = { to: toEmail, error: res }
      report.failures.push(failure)
      report.errors.push(failure)
      console.error('[EmailJS][Schedule] send failed (non-200) →', toEmail, res)
    }

    return report
  } catch (err) {
    report.errors.push(err)
    report.failures.push({ to: params?.to_email, error: err })
    console.error('[EmailJS][Schedule] send failed:', err)
    return report
  }
}

export async function sendAppointmentEmail (opts = {}) {
  try {
    const dateObj =
      opts.scheduledAtDate instanceof Date ? opts.scheduledAtDate
        : Number.isFinite(Number(opts.scheduledAtMs)) ? new Date(Number(opts.scheduledAtMs))
          : null

    const params = {
      to_name:       opts.toName || 'المتبرع',
      to_email:      opts.toEmail || '',
      from_name:     EMAIL_FROM_NAME,
      reply_to:      EMAIL_REPLY_TO,

      hospital_name: opts.hospitalName || 'المستشفى',
      request_id:    opts.requestId || '',
      donation_id:   opts.donationId || '',

      scheduled_at:  dateObj ? dateObj.toLocaleString() : '',
      timezone:      opts.timezone || (Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'),
      note:          opts.note || '',

      blood_type:    opts.bloodType || '',
      units:         String(opts.units ?? '1'),
      urgency:       String(opts.urgency ?? ''),

      cta_url:       opts.ctaUrl || `${origin()}/dashboard/donor`
    }

    return await safeSend({
      templateId: TPL_APPT_SCHEDULED,
      params,
      label: `appt_scheduled → ${params.to_email}`
    })
  } catch (e) {
    console.error('[EmailJS][Schedule] sendAppointmentEmail catch-all failed:', e)
    return {
      ok: false,
      initOk: _initState.ok,
      templateId: TPL_APPT_SCHEDULED,
      attempted: 0,
      sent: 0,
      skipped: 0,
      failures: [{ to: opts?.toEmail, error: e }],
      errors: [e]
    }
  }
}
