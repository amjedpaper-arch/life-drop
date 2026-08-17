// src/lib/spinner.js
// Global spinner singleton + helpers (+ router/axios/fetch/i18n plugin)

import { ref, readonly, watch } from 'vue'

/* -------------------- Core state -------------------- */
const _active = ref(false)
let _locks = 0

export const active = readonly(_active)

export function show () {
  _locks += 1
  if (_locks === 1) _active.value = true
}
export function hide () {
  if (_locks > 0) _locks -= 1
  if (_locks === 0) _active.value = false
}
export function reset () {
  _locks = 0
  _active.value = false
}
export async function withSpinner (fnOrPromise) {
  show()
  try {
    return typeof fnOrPromise === 'function' ? await fnOrPromise() : await fnOrPromise
  } finally {
    hide()
  }
}

/* -------------------- Router integration -------------------- */
export function attachRouter (router, { delay = 0, minVisible = 0 } = {}) {
  let navDepth = 0
  let shownAt = 0
  let delayTimer = null
  let shownForThisNav = false

  function startNav () {
    navDepth += 1
    if (delay > 0) {
      clearTimeout(delayTimer)
      delayTimer = setTimeout(() => {
        show()
        shownForThisNav = true
        shownAt = performance.now()
      }, delay)
    } else {
      show()
      shownForThisNav = true
      shownAt = performance.now()
    }
  }
  async function endNav () {
    navDepth = Math.max(0, navDepth - 1)
    if (navDepth === 0) {
      clearTimeout(delayTimer)
      if (shownForThisNav && minVisible > 0) {
        const elapsed = performance.now() - shownAt
        const remain = minVisible - elapsed
        if (remain > 0) await new Promise(r => setTimeout(r, remain))
      }
      queueMicrotask(() => requestAnimationFrame(() => hide()))
      shownForThisNav = false
    }
  }

  router.beforeEach((_to, _from, next) => { startNav(); next() })
  router.afterEach(() => { endNav() })
  router.onError(() => { navDepth = 0; clearTimeout(delayTimer); shownForThisNav = false; hide() })
}

/* -------------------- fetch() integration -------------------- */
function shouldIgnoreUrl (url, ignore) {
  const s = String(url || '')
  return ignore.some(p => p instanceof RegExp ? p.test(s) : (typeof p === 'string' && s.includes(p)))
}

/**
 * Auto-show spinner around window.fetch
 */
export function patchFetch ({ ignore = [], delay = 120, minVisible = 200 } = {}) {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') return
  if (window.__ld_fetch_patched__) return
  window.__ld_fetch_patched__ = true

  const origFetch = window.fetch
  window.fetch = async function patchedFetch (input, init) {
    const url = (typeof input === 'string') ? input : (input && input.url) || ''
    if (shouldIgnoreUrl(url, ignore)) return origFetch.call(this, input, init)

    let shown = false
    let startAt = 0
    let t = null

    if (delay > 0) {
      t = setTimeout(() => { show(); shown = true; startAt = performance.now() }, delay)
    } else {
      show(); shown = true; startAt = performance.now()
    }

    try {
      return await origFetch.call(this, input, init)
    } finally {
      clearTimeout(t)
      if (shown) {
        if (minVisible > 0) {
          const elapsed = performance.now() - startAt
          const remain = minVisible - elapsed
          if (remain > 0) await new Promise(r => setTimeout(r, remain))
        }
        hide()
      }
    }
  }
}

/* -------------------- Axios integration (optional) -------------------- */
export function patchAxios (axios, { ignore = [], delay = 120, minVisible = 200 } = {}) {
  if (!axios || axios.__ld_patched__) return
  axios.__ld_patched__ = true

  const timers = new WeakMap()
  const shown  = new WeakMap()
  const start  = new WeakMap()

  axios.interceptors.request.use(cfg => {
    if (!shouldIgnoreUrl(cfg?.url, ignore)) {
      if (delay > 0) {
        const t = setTimeout(() => { show(); shown.set(cfg, true); start.set(cfg, performance.now()) }, delay)
        timers.set(cfg, t)
      } else {
        show(); shown.set(cfg, true); start.set(cfg, performance.now())
      }
    }
    return cfg
  })

  const finalize = async (cfg = {}) => {
    if (shouldIgnoreUrl(cfg?.url, ignore)) return
    const t = timers.get(cfg); if (t) clearTimeout(t)
    timers.delete(cfg)

    if (shown.get(cfg)) {
      const s = start.get(cfg) || 0
      shown.delete(cfg); start.delete(cfg)
      if (minVisible > 0 && s) {
        const elapsed = performance.now() - s
        const remain = minVisible - elapsed
        if (remain > 0) await new Promise(r => setTimeout(r, remain))
      }
      hide()
    }
  }

  axios.interceptors.response.use(
    async res  => { await finalize(res.config); return res },
    async err  => { await finalize(err?.config); throw err }
  )
}

/* -------------------- i18n integration (optional) -------------------- */
/**
 * Show spinner while locale changes; if you pass a lazy loader, it will be awaited.
 * Example loader: (loc) => import(`../locales/${loc}.json`)
 */
export function attachI18n (i18n, { lazyLoader } = {}) {
  const loc = i18n?.global?.locale
  if (!loc || typeof loc !== 'object' || !('value' in loc)) return
  let first = true
  watch(loc, async (newLoc, oldLoc) => {
    if (first) { first = false; return }
    await withSpinner(async () => {
      if (typeof lazyLoader === 'function') {
        const msgs = await lazyLoader(newLoc)
        if (msgs) i18n.global.setLocaleMessage(newLoc, msgs.default || msgs)
      }
      // (locale itself already changed; we just cover the loading)
    })
  })
}

/* -------------------- Vue plugin -------------------- */
export function createSpinnerPlugin (opts = {}) {
  const {
    router,
    axios,
    i18n,
    fetchOptions,
    axiosOptions,
    routerOptions,
    i18nOptions
  } = opts

  return {
    install(app) {
      // Global helpers
      const $spin = Object.freeze({ show, hide, withSpinner, active })
      app.config.globalProperties.$spin = (cb) =>
        typeof cb === 'function' || (cb && cb.then) ? withSpinner(cb) : $spin
      app.provide('ld:spin', $spin)

      // Hooks
      if (router) attachRouter(router, routerOptions)
      patchFetch(fetchOptions)
      if (axios) patchAxios(axios, axiosOptions)
      if (i18n)  attachI18n(i18n, i18nOptions)
    }
  }
}
