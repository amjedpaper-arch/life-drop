import { supabase } from './supabaseClient'
import { auth as fbAuth, db } from '@/lib/firebase'
import { ref as rtdbRef, child, update } from 'firebase/database'
import { ensureSupabaseSessionGoogle /* or ensureSupabaseSessionMagic */ } from './ensureSupabaseSession'

const BUCKET = 'avatars'

function sanitize(name = 'avatar.jpg') {
  return name.replace(/[^\w.\-]+/g, '_')
}
function makePath(supaUid, fileName) {
  const now = new Date()
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return `${supaUid}/${ym}/${Date.now()}-${Math.random().toString(36).slice(2,6)}-${sanitize(fileName)}`
}

/** Upload to Supabase Storage, save URL+path in Firebase /users/<firebaseUid> */
export async function uploadAvatarAndSaveToFirebase(file, { requireMagic = false } = {}) {
  if (!file) throw new Error('لم يتم اختيار أي ملف.')
  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) throw new Error('يرجى اختيار ملف صورة.')
  if (file.size > 4 * 1024 * 1024) throw new Error('الحد الأقصى لحجم الصورة هو 4MB.')

  // 1) Ensure Supabase session
  let supaUser
  if (requireMagic) {
    const email = (fbAuth.currentUser?.email || '').trim()
    supaUser = await ensureSupabaseSessionMagic(email)
  } else {
    supaUser = await ensureSupabaseSessionGoogle()
  }

  // 2) Upload into folder that starts with supabase uid -> satisfies RLS
  const path = makePath(supaUser.id, file.name)
  const { error: upErr } = await supabase
    .storage.from(BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type })
  if (upErr) throw upErr

  // 3) Public URL
  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path)
  const url = pub?.publicUrl || ''

  // 4) Save to Firebase (URL + path)
  const fbUser = fbAuth.currentUser
  if (!fbUser) throw new Error('لم يتم تسجيل الدخول إلى Firebase.')
  await update(child(rtdbRef(db), `users/${fbUser.uid}`), {
    avatarUrl: url,
    avatarPath: path,
    avatarOwnerSupabaseUid: supaUser.id,
    avatarUpdatedAt: Date.now()
  })

  return { url, path }
}

/** Delete previous file in Supabase (if you saved avatarPath) */
export async function deleteAvatarFile(prevPath) {
  if (!prevPath) return
  try { await supabase.storage.from(BUCKET).remove([prevPath]) } catch {}
}
