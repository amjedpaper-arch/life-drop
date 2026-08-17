// src/composables/useChatSound.js
import { ref, onMounted, onBeforeUnmount } from "vue"

export function useChatSound(options = {}) {
  const KEY_ENABLED = "ld:chat:sound:enabled"
  const KEY_VOLUME  = "ld:chat:sound:volume"

  const enabled = ref(readBool(KEY_ENABLED, true))
  const volume  = ref(readNum(KEY_VOLUME, 0.8))

  const src = {
    incoming: options.incoming || "/ping.mp3",
    outgoing: options.outgoing || "/sent.mp3",
    typing:   options.typing   || "",
  }

  const mk = (url) => {
    if (!url) return null
    const a = new Audio(url)
    a.preload = "auto"
    a.volume = clamp(volume.value, 0, 1)
    return () => {
      const b = a.cloneNode(true)
      b.volume = clamp(volume.value, 0, 1)
      return b
    }
  }

  let mkIncoming = mk(src.incoming)
  let mkOutgoing = mk(src.outgoing)
  let mkTyping   = mk(src.typing)

  let ctx = null
  const armed = ref(false)

  function arm() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx && !ctx) ctx = new Ctx()
      if (ctx?.state === "suspended") ctx.resume()
      armed.value = !!ctx
    } catch { armed.value = false }
  }

  function playBeep({ freq = 880, ms = 80, type = "sine", gain = 0.15 } = {}) {
    if (!enabled.value) return
    try {
      if (!ctx) arm()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const vol = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      vol.gain.value = Math.max(0.01, gain * volume.value)
      osc.connect(vol).connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + ms / 1000)
    } catch {}
  }

  async function safePlay(make) {
    if (!enabled.value || !make) return
    try {
      const a = make()
      a.volume = clamp(volume.value, 0, 1)
      await a.play()
    } catch {
      playBeep()
    }
  }

  const playIncoming = () => safePlay(mkIncoming || (() => null))
  const playOutgoing = () => mkOutgoing ? safePlay(mkOutgoing) : playBeep({ freq: 620, ms: 70 })
  const playTyping   = () => mkTyping   ? safePlay(mkTyping)   : playBeep({ freq: 520, ms: 30, gain: 0.08 })
  const ping = () => playIncoming()

  function toggle() { setEnabled(!enabled.value) }
  function setEnabled(v) {
    enabled.value = !!v
    localStorage.setItem(KEY_ENABLED, enabled.value ? "1" : "0")
  }
  function setVolume(v) {
    volume.value = clamp(Number(v), 0, 1)
    localStorage.setItem(KEY_VOLUME, String(volume.value))
  }
  function setSources(next = {}) {
    if (next.incoming) { src.incoming = next.incoming; mkIncoming = mk(src.incoming) }
    if (next.outgoing) { src.outgoing = next.outgoing; mkOutgoing = mk(src.outgoing) }
    if (next.typing)   { src.typing   = next.typing;   mkTyping   = mk(src.typing)   }
  }
  function test(kind = "incoming") {
    ({ incoming: playIncoming, outgoing: playOutgoing, typing: playTyping }[kind] || playIncoming)()
  }

  const onVis = () => {
    if (document.visibilityState === "visible" && ctx?.state === "suspended") ctx.resume()
  }
  onMounted(() => document.addEventListener("visibilitychange", onVis))
  onBeforeUnmount(() => document.removeEventListener("visibilitychange", onVis))

  return { enabled, volume, armed, arm, toggle, setEnabled, setVolume, setSources, test, playIncoming, playOutgoing, playTyping, ping }
}

/* utils */
function clamp(n, a, b) { return Math.max(a, Math.min(b, isFinite(n) ? n : 0)) }
function readBool(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : v === "1" || v === "true" } catch { return def } }
function readNum(k, def)  { try { const v = Number(localStorage.getItem(k)); return isFinite(v) ? v : def } catch { return def } }
