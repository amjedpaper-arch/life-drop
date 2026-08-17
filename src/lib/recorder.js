// src/lib/recorder.js
export function useRecorder() {
  let mediaRec = null
  let chunks = []
  let startedAt = 0

  async function canRecord() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  }

  async function start() {
    if (!(await canRecord())) throw new Error('This browser cannot record audio.')
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    chunks = []
    mediaRec = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' })
    startedAt = Date.now()

    return await new Promise((resolve) => {
      mediaRec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data) }
      mediaRec.onstart = () => resolve(true)
      mediaRec.start(100) // timeslice
    })
  }

  async function stop() {
    if (!mediaRec) return null
    await new Promise((resolve) => {
      mediaRec.onstop = () => resolve(true)
      mediaRec.stop()
    })
    const durMs = Date.now() - startedAt
    const blob = new Blob(chunks, { type: 'audio/webm' })
    // cleanup mic tracks
    mediaRec.stream.getTracks().forEach(t => t.stop())
    mediaRec = null
    chunks = []
    return { blob, durMs }
  }

  return { start, stop, canRecord }
}
