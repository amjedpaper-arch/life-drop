// composables/useNotifications.js
import { ref, watch, onBeforeUnmount } from 'vue'
import { db } from '@/lib/firebase'
import {
  ref as rtdbRef, get, onValue, onChildAdded,
  query, orderByChild, equalTo
} from 'firebase/database'

export function useNotifications (getUid, opts = {}) {
  const items = ref([])
  const unreadCount = ref(0)

  let offValue = null
  let offAdded = null
  let inited = false
  let startedAt = Date.now()

  function cleanup () {
    try { offValue && offValue() } catch {}
    try { offAdded && offAdded() } catch {}
    offValue = offAdded = null
    inited = false
  }

  const isUnread = (n, uid) => {
    const status = String(n.status || '').toLowerCase()
    const readBy = n.readBy || {}
    return status !== 'read' && readBy[uid] !== true
  }

  async function start (uid) {
    cleanup()
    if (!uid) return
    startedAt = Date.now()

    // Prefer scoped path notifications/<uid>, else fall back to global query
    const scopedRef = rtdbRef(db, `notifications/${uid}`)
    const scopedSnap = await get(scopedRef).catch(() => null)
    const isScoped = !!(scopedSnap && scopedSnap.exists())

    const base = isScoped
      ? scopedRef
      : query(rtdbRef(db, 'notifications'), orderByChild('userUid'), equalTo(uid))

    offValue = onValue(base, (snap) => {
      const v = snap.val() || (isScoped ? {} : [])
      const arr = Array.isArray(v)
        ? v.filter(Boolean).map((n, i) => ({ key: String(n.key ?? i), ...n }))
        : Object.keys(v).map(k => ({ key: k, ...v[k] }))

      const mapped = arr
        .map(n => ({ ...n, __unread: isUnread(n, uid) }))
        .sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0))

      items.value = mapped
      unreadCount.value = mapped.filter(n => n.__unread).length
      inited = true
    })

    offAdded = onChildAdded(base, (csnap) => {
      if (!inited) return // skip initial hydrate
      const nRaw = { key: csnap.key, ...(csnap.val() || {}) }
      const recent = (nRaw.sentAt || 0) >= startedAt - 500
      if (!recent) return
      const n = { ...nRaw, __unread: isUnread(nRaw, uid) }
      if (n.__unread && typeof opts.onNew === 'function') opts.onNew(n)
    })
  }

  watch(
    () => (typeof getUid === 'function' ? getUid() : getUid),
    uid => { start(uid) },
    { immediate: true }
  )

  onBeforeUnmount(cleanup)
  return { notifications: items, unreadCount, stop: cleanup }
}
