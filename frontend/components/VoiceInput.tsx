'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'

interface VoiceInputProps {
  onTranscription: (text: string) => void
}

interface SpeechRecognitionResultLike {
  0: { transcript: string }
  isFinal: boolean
}
interface SpeechRecognitionEventLike { results: ArrayLike<SpeechRecognitionResultLike> }
interface SpeechRecognitionErrorLike { error: string }
interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

// How long a pause ends the request. The browser's own cut-off is about a
// second, which is too quick for someone thinking through a grocery list.
const PAUSE_MS = 2500
// Some browsers never report an ending when no sound arrives.
const NOTHING_HEARD_MS = 12000

const NOTHING_HEARD = 'We did not hear anything. Tap the microphone and speak close to it, or type below.'

const ERROR_MESSAGES: Record<string, string> = {
  'no-speech': NOTHING_HEARD,
  'audio-capture': 'No microphone was found. Connect one, or type your request below.',
  'not-allowed': 'The microphone is blocked. Select the icon beside the web address, allow Microphone, then try again.',
  'service-not-allowed': 'This browser does not allow voice input here. Open GANGU in Chrome or Edge, or type below.',
  network: 'Voice needs the internet and a browser that supports it. Check your connection, or open GANGU in Chrome or Edge.',
  'language-not-supported': 'This browser cannot understand Hindi speech. Change the language in Settings, or type below.',
}

function speechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

// Reads the whole result list each time. Chrome on Android repeats the earlier
// words in every new result, so a result that starts with the last one replaces it.
function readTranscript(results: ArrayLike<SpeechRecognitionResultLike>): string {
  const parts: string[] = []
  for (let i = 0; i < results.length; i++) {
    const text = results[i][0].transcript.trim()
    if (!text) continue
    const last = parts[parts.length - 1]
    if (last && text.toLowerCase().startsWith(last.toLowerCase())) parts[parts.length - 1] = text
    else parts.push(text)
  }
  return parts.join(' ')
}

// Uses the browser's own speech recognition, so GANGU's server never receives
// audio. Chrome and Edge send it to their own speech service and support hi-IN,
// which covers Hindi, English and a mix. Firefox has no speech recognition.
export default function VoiceInput({ onTranscription }: VoiceInputProps) {
  const { isListening, setListening, transcription, setTranscription, isProcessing, settings } = useGANGUStore()
  const [isSupported] = useState(() => Boolean(speechRecognitionConstructor()))
  const [isStarting, setStarting] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }

  // Leaving the page must release the microphone and must not send a request.
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    const recognition = recognitionRef.current
    if (!recognition) return
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null
    recognition.abort()
    recognitionRef.current = null
    useGANGUStore.getState().setListening(false)
  }, [])

  const startListening = () => {
    if (recognitionRef.current) return
    const SR = speechRecognitionConstructor()
    if (!SR) return
    if (!window.isSecureContext) {
      setVoiceError('The microphone only works on a secure page. Open GANGU with https, or type below.')
      return
    }

    let heard = ''
    let failed = false
    const recognition = new SR()
    recognition.lang = settings.language === 'en' ? 'en-IN' : 'hi-IN'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    const stopAfter = (ms: number) => {
      clearTimer()
      timerRef.current = setTimeout(() => recognition.stop(), ms)
    }

    recognition.onstart = () => {
      setStarting(false)
      setListening(true)
      stopAfter(NOTHING_HEARD_MS)
    }

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      // Keep unfinished words too: some browsers stop without marking them final.
      heard = readTranscript(event.results) || heard
      setTranscription(heard)
      stopAfter(PAUSE_MS)
    }

    recognition.onerror = (event: SpeechRecognitionErrorLike) => {
      if (event.error === 'no-speech' && heard) return
      failed = true
      setVoiceError(ERROR_MESSAGES[event.error] ?? 'The microphone stopped. Try again, or type your request below.')
    }

    recognition.onend = () => {
      clearTimer()
      recognitionRef.current = null
      setStarting(false)
      setListening(false)
      if (failed) return
      if (heard) onTranscription(heard)
      else setVoiceError(NOTHING_HEARD)
    }

    setVoiceError('')
    setTranscription('')
    setStarting(true)
    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setStarting(false)
      setVoiceError('The microphone could not start. Try again, or type your request below.')
    }
  }

  const stopListening = () => {
    clearTimer()
    recognitionRef.current?.stop()
  }

  const disabled = !isSupported || isProcessing || isStarting
  const languageHint = settings.language === 'en'
    ? 'Say your list in English'
    : <><span lang="hi">हिंदी</span>, English or Hinglish</>

  return (
    <div className="voice-block">
      <button
        type="button"
        onClick={isListening ? stopListening : startListening}
        className={`mic-button${isListening ? ' is-listening' : ''}`}
        disabled={disabled}
        aria-pressed={isListening}
        aria-label={isListening ? 'Stop listening' : 'Start speaking'}
      >
        {isListening ? <Square aria-hidden fill="currentColor" /> : <Mic aria-hidden strokeWidth={2.2} />}
      </button>

      <div className="voice-status" aria-live="polite">
        {isListening ? (
          <>
            <p className="voice-status-title">
              {settings.language === 'hi' ? <span lang="hi">सुन रहा हूँ</span> : <span>Listening</span>}
              <span className="voice-wave" aria-hidden><i /><i /><i /><i /></span>
            </p>
            <p className="voice-status-hint">Pause when you finish, or tap the button.</p>
          </>
        ) : isStarting ? (
          <>
            <p className="voice-status-title">Opening the microphone</p>
            <p className="voice-status-hint">If your browser asks, choose Allow.</p>
          </>
        ) : isProcessing ? (
          <>
            <p className="voice-status-title">Working on your list</p>
            <p className="voice-status-hint">You can watch each agent under Request progress.</p>
          </>
        ) : isSupported ? (
          <>
            <p className="voice-status-title">Tap and speak</p>
            <p className="voice-status-hint">{languageHint}</p>
          </>
        ) : (
          <>
            <p className="voice-status-title">Voice is not available in this browser</p>
            <p className="voice-status-hint">Type your list below, or open GANGU in Chrome or Edge.</p>
          </>
        )}
      </div>

      {voiceError && <p className="voice-error" role="alert">{voiceError}</p>}

      {isListening && (
        <div className="live-transcript" aria-live="polite">
          <span className="sr-only">You said: </span>
          <p className={transcription ? '' : 'is-empty'}>{transcription || 'Start speaking…'}</p>
        </div>
      )}
    </div>
  )
}
