
import * as emailjs from '@emailjs/browser'
const EMAILJS_PUBLIC_KEY  = 'V5Z5pV8PcpsQ_mC4j'
const EMAILJS_SERVICE_ID  = 'service_0ciye0n'
const EMAILJS_TEMPLATE_ID = 'template_x8i6sdm' 
const EMAIL_FROM_NAME = 'Life Drop'
const EMAIL_REPLY_TO  = 'lifedrop38@gmail.com'
const EMAIL_DEBUG = true
const SEND_TIMEOUT_MS = 15000
let _initState = { ok: false, error: null, at: 0 }
export function ensureInit () {
  try {
    if (_initState.ok) return _initState
    if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID) {
      const e = new Error('[EmailJS][ThankYou] Missing configuration (PUBLIC_KEY / SERVICE_ID / TEMPLATE_ID).')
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
    if (EMAIL_DEBUG) console.log('[EmailJS][ThankYou] init OK')
    return _initState
  } catch (error) {
    _initState = { ok: false, error, at: Date.now() }
    console.error('[EmailJS][ThankYou] init failed:', error)
    return _initState
  }
}

function withTimeout (promise, ms, label = 'email request') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[EmailJS][ThankYou] ${label} timed out after ${ms}ms`)), ms)
    promise.finally(() => clearTimeout(t)).then(resolve, reject)
  })
}

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim())
export async function sendDonationThankYouEmail (opts = {}) {
  const init = ensureInit()

  try {
    const toEmail = String(opts?.toEmail || '').trim()
    if (!toEmail || !isEmail(toEmail)) {
      if (EMAIL_DEBUG) console.warn('[EmailJS][ThankYou] missing/invalid toEmail:', toEmail)
      return { ok: false, reason: 'invalid_email' }
    }

    if (!init.ok) {
      const e = init.error || new Error('[EmailJS][ThankYou] Not initialized')
      console.error(e)
      return { ok: false, reason: 'not_initialized', error: e }
    }

    const params = {
      to_email: toEmail,
      to_name: opts?.toName || 'المتبرع',
      from_name: EMAIL_FROM_NAME,
      reply_to: EMAIL_REPLY_TO,

      hospital_name: opts?.hospitalName || 'المستشفى',
      blood_type: String(opts?.bloodType || '').toUpperCase(),
      units: String(opts?.units ?? '1'),

      donation_id: String(opts?.donationId || ''),
      request_id: String(opts?.requestId || ''),

      completed_at: String(opts?.completedAt || ''),

      cta_url:
        opts?.ctaUrl ||
        (typeof location !== 'undefined' && location?.origin
          ? `${location.origin}/dashboard/donor/appointments`
          : 'https://lifedrop-423be.web.app/dashboard/donor/appointments')
    }
    if (EMAIL_DEBUG) console.log('[EmailJS][ThankYou] sending →', toEmail, params)

    const res = await withTimeout(
      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params, EMAILJS_PUBLIC_KEY),
      SEND_TIMEOUT_MS,
      `send to ${toEmail}`
    )

    if (res?.status === 200) {
      if (EMAIL_DEBUG) console.log('[EmailJS][ThankYou] sent OK →', toEmail)
      return { ok: true, status: 200 }
    }

    console.error('[EmailJS][ThankYou] send failed (non-200):', res)
    return { ok: false, reason: 'non_200', error: res }
  } catch (error) {
    console.error('[EmailJS][ThankYou] send failed:', error)
    return { ok: false, reason: 'send_failed', error }
  }
}
