// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.warn('Supabase env missing: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(url, key, {
  auth: { persistSession: false }, 
})

function safeName(name = 'file') {
  return String(name).replace(/[^\w.\-]+/g, '_')
}

/**
 * Upload to a PUBLIC bucket and get a public URL.
 * @param {string} bucket 'attachments' | 'voice'
 * @param {File|Blob} file
 * @param {string} [objectPath] optional custom path
 */
export async function uploadToBucket(bucket, file, objectPath) {
  const now = new Date()
  const yyyymm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const folder = `uploads/${yyyymm}`
  const path = objectPath || `${folder}/${Date.now()}-${safeName(file.name || 'blob')}`

  const { error } = await supabase
    .storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/octet-stream',
    })

  if (error) throw error

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return {
    url: data?.publicUrl || '',
    path,
    name: file.name || 'file',
    size: file.size ?? 0,
    mime: file.type || 'application/octet-stream',
  }
}

/** Optionally delete (when replacing) */
export async function deleteFromBucket(bucket, path) {
  if (!bucket || !path) return
  try { await supabase.storage.from(bucket).remove([path]) } catch {}
}
