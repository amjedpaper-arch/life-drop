import * as emailjs from '@emailjs/browser'
const EMAILJS_PUBLIC_KEY = 'FeN8ACmANj2lxaWvQ'
const EMAILJS_SERVICE_ID = 'service_60vjyl8'
const TPL_DONOR_ACCEPT   = 'template_nm9kw1i'
const EMAIL_FROM_NAME = 'Life Drop'
const EMAIL_REPLY_TO  = 'lifedrop38@gmail.com'
const EMAIL_DEBUG = true
const SEND_TIMEOUT_MS = 15000
let _initState = { ok: false, error: null, at: 0 }
export function ensureInit () {
  try {
    if (_initState.ok) return _initState

    if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !TPL_DONOR_ACCEPT) {
      const e = new Error('[EmailJS][Donor->Hospital][Accept] Missing configuration (PUBLIC_KEY / SERVICE_ID / TPL_DONOR_ACCEPT).')
      _initState = { ok: false, error: e, at: Date.now() }
      console.error(e.message, {
        hasPublicKey: !!EMAILJS_PUBLIC_KEY,
        hasServiceId: !!EMAILJS_SERVICE_ID,
        hasTemplateId: !!TPL_DONOR_ACCEPT
      })
      return _initState
    }

    emailjs.init(EMAILJS_PUBLIC_KEY)
    _initState = { ok: true, error: null, at: Date.now() }
    if (EMAIL_DEBUG) console.log('[EmailJS][Donor->Hospital][Accept] init OK')
    return _initState
  } catch (error) {
    _initState = { ok: false, error, at: Date.now() }
    console.error('[EmailJS][Donor->Hospital][Accept] init failed:', error)
    return _initState
  }
}

function withTimeout (promise, ms, label = 'email request') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[EmailJS][Accept] ${label} timed out after ${ms}ms`)), ms)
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
    if (!init.ok) throw (init.error || new Error('[EmailJS][Accept] Not initialized'))
    if (!templateId) {
      const e = new Error('[EmailJS][Accept] Missing templateId')
      report.errors.push(e)
      if (EMAIL_DEBUG) console.warn('[EmailJS][Donor->Hospital][Accept] missing templateId')
      return report
    }

    const toEmail = String(params?.to_email || '').trim()
    if (!toEmail || !isEmail(toEmail)) {
      report.skipped++
      if (EMAIL_DEBUG) console.warn('[EmailJS][Donor->Hospital][Accept] skipped invalid to_email:', toEmail)
      return report
    }

    report.attempted++
    if (EMAIL_DEBUG) console.log('[EmailJS][Donor->Hospital][Accept] sending →', label || templateId, toEmail)

    const res = await withTimeout(
      emailjs.send(EMAILJS_SERVICE_ID, templateId, params, EMAILJS_PUBLIC_KEY),
      SEND_TIMEOUT_MS,
      label || `send to ${toEmail}`
    )

    if (res?.status === 200) {
      report.ok = true
      report.sent++
      if (EMAIL_DEBUG) console.log('[EmailJS][Donor->Hospital][Accept] sent OK →', toEmail)
    } else {
      const failure = { to: toEmail, error: res }
      report.failures.push(failure)
      report.errors.push(failure)
      console.error('[EmailJS][Donor->Hospital][Accept] send failed (non-200) →', toEmail, res)
    }

    return report
  } catch (err) {
    report.errors.push(err)
    report.failures.push({ to: params?.to_email, error: err })
    console.error('[EmailJS][Donor->Hospital][Accept] send failed:', err)
    return report
  }
}
export async function sendDonorAcceptedEmail (opts = {}) {
  try {
    const params = {
      to_name:     opts.toName     || 'المستشفى',
      to_email:    opts.toEmail    || '',
      from_name:   EMAIL_FROM_NAME,
      reply_to:    EMAIL_REPLY_TO,

      donor_name:  opts.donorName  || 'المتبرع',
      donor_blood: opts.donorBlood || '',
      request_id:  opts.requestId  || '',
      units:       String(opts.units ?? '1'),
      urgency:     String(opts.urgency ?? ''),
      cta_url:     opts.ctaUrl     || `${origin()}/dashboard/hospital/manage`
    }

    return await safeSend({
      templateId: TPL_DONOR_ACCEPT,
      params,
      label: `donor_accept → ${params.to_email}`
    })
  } catch (e) {
    console.error('[EmailJS][Donor->Hospital][Accept] sendDonorAcceptedEmail catch-all failed:', e)
    return {
      ok: false,
      initOk: _initState.ok,
      templateId: TPL_DONOR_ACCEPT,
      attempted: 0,
      sent: 0,
      skipped: 0,
      failures: [{ to: opts?.toEmail, error: e }],
      errors: [e]
    }
  }
}
