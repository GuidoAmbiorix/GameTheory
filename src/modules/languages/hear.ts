// Oído del propio navegador: convierte tu voz en texto sin servidor nuestro. En Chrome el audio pasa por Google.
interface Rec extends EventTarget {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecClass = new () => Rec
const w = typeof window === 'undefined' ? undefined : (window as unknown as { SpeechRecognition?: RecClass; webkitSpeechRecognition?: RecClass })
const Recognition = () => w?.SpeechRecognition ?? w?.webkitSpeechRecognition
export const canHear = () => !!Recognition()

export interface Heard {
  texts: string[]
  /** no-speech, not-allowed, network… Vacío si todo fue bien. */
  error?: string
}
let current: Rec | undefined
export const stopHearing = () => current?.stop()
export function cancelHearing() {
  current?.abort()
  current = undefined
}

/** Escucha una frase. `partial` recibe lo que va entendiendo. */
export function hear(lang: string, partial: (text: string) => void, limit = 9000): Promise<Heard> {
  const C = Recognition()
  if (!C) return Promise.resolve({ texts: [], error: 'unsupported' })
  cancelHearing()
  return new Promise((done) => {
    const rec = new C()
    current = rec
    let texts: string[] = []
    let error: string | undefined
    let closed = false
    const close = () => {
      if (closed) return
      closed = true
      clearTimeout(soft)
      clearTimeout(hard)
      if (current === rec) current = undefined
      done({ texts, error: texts.length ? undefined : (error ?? 'no-speech') })
    }
    rec.lang = lang
    rec.interimResults = true
    rec.maxAlternatives = 5
    rec.continuous = false
    rec.onresult = (e) => {
      const parts = Array.from(e.results)
      const depth = Math.max(...parts.map((p) => p.length))
      texts = [...new Set(Array.from({ length: depth }, (_, i) => parts.map((p) => (p[i] ?? p[0]).transcript).join('')))].filter((t) => t.trim())
      partial(texts[0] ?? '')
    }
    rec.onerror = (e) => { error = e.error }
    rec.onend = close
    // Algunos teléfonos nunca avisan de que terminaron.
    const soft = setTimeout(() => rec.stop(), limit)
    const hard = setTimeout(() => { rec.abort(); close() }, limit + 2500)
    try {
      rec.start()
    } catch {
      error = 'start'
      close()
    }
  })
}

/** Grabadora para comparar tu voz cuando el navegador no sabe escuchar. Nada sale del dispositivo. */
export async function startRecording(): Promise<() => Promise<string>> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const rec = new MediaRecorder(stream)
  const parts: Blob[] = []
  rec.ondataavailable = (e) => parts.push(e.data)
  rec.start()
  return () => new Promise((done) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      done(URL.createObjectURL(new Blob(parts, { type: rec.mimeType })))
    }
    rec.stop()
  })
}
