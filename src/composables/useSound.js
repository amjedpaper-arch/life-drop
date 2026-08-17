// composables/useSound.js (your useAudioBell)
import { ref, onBeforeUnmount } from 'vue'

export function useAudioBell () {
  const enabled = ref(localStorage.getItem('notifSound') !== 'off')
  let ctx = null

  function ensureCtx () {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    return ctx
  }

  // call once after a user gesture so browsers allow audio
  function arm () {
    const c = ensureCtx()
    // try immediately
    c.resume?.().catch(() => {})
    if (c.state === 'running') return
    const unlock = async () => {
      try { await c.resume() } catch {}
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
  }

  function ping () {
    if (!enabled.value) return
    const c = ensureCtx()
    if (c.state === 'suspended') c.resume().catch(() => {})

    const now = c.currentTime
    const o1 = c.createOscillator(), g1 = c.createGain()
    o1.type = 'sine'; o1.frequency.setValueAtTime(1046, now)
    g1.gain.setValueAtTime(0.0001, now)
    g1.gain.exponentialRampToValueAtTime(0.15, now + 0.01)
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    o1.connect(g1).connect(c.destination); o1.start(now); o1.stop(now + 0.2)

    const o2 = c.createOscillator(), g2 = c.createGain()
    o2.type = 'triangle'; o2.frequency.setValueAtTime(1568, now + 0.22)
    g2.gain.setValueAtTime(0.0001, now + 0.22)
    g2.gain.exponentialRampToValueAtTime(0.12, now + 0.24)
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.40)
    o2.connect(g2).connect(c.destination); o2.start(now + 0.22); o2.stop(now + 0.42)

    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([40, 40, 30])
  }

  function mute (v = true) {
    enabled.value = !v
    localStorage.setItem('notifSound', enabled.value ? 'on' : 'off')
  }

  onBeforeUnmount(() => { try { ctx && ctx.close() } catch {} ctx = null })
  return { enabled, arm, ping, mute }
}
