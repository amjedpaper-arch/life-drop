import { supabase } from './supabaseClient'

/** Option A: Google OAuth popup (simple if user has Google) */
export async function ensureSupabaseSessionGoogle() {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user) return session.user

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { skipBrowserRedirect: true } // popup
  })
  if (error) throw error

  return new Promise((resolve, reject) => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => {
      if (sess?.user) { resolve(sess.user); sub.subscription.unsubscribe() }
    })
    setTimeout(() => {
      sub.subscription.unsubscribe()
      reject(new Error('Supabase login timed out'))
    }, 60000)
  })
}

/** Option B: Magic link using user's email */
export async function ensureSupabaseSessionMagic(email) {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user) return session.user
  if (!email) throw new Error('Email required for magic link')

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin }
  })
  if (error) throw error

  alert('We sent a login link to your email to enable uploads. Open it, then return here.')
  return new Promise((resolve, reject) => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => {
      if (sess?.user) { resolve(sess.user); sub.subscription.unsubscribe() }
    })
    setTimeout(() => {
      sub.subscription.unsubscribe()
      reject(new Error('Supabase login timed out'))
    }, 10 * 60 * 1000)
  })
}
