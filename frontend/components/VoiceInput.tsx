'use client'

import { useState, useRef } from 'react'
import { Mic, Square } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'

interface VoiceInputProps {
  onTranscription: (text: string) => void
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>
}

interface SpeechRecognitionErrorLike { error: string }
interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

function speechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

// Web Speech API runs entirely in the user's browser — no audio upload,
// no API key, no backend round-trip. Chrome/Edge support hi-IN well, which
// covers Hindi, English, and Hinglish mix. Firefox does not implement
// SpeechRecognition; users on Firefox will see "voice not supported" and
// can fall back to the text input.
export default function VoiceInput({ onTranscription }: VoiceInputProps) {
  const { isListening, setListening, transcription, setTranscription, isProcessing, settings } = useGANGUStore()
  const [isSupported] = useState(() => Boolean(speechRecognitionConstructor()))
  const [voiceError, setVoiceError] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const finalTextRef = useRef<string>('')

  const startListening = () => {
    const SR = speechRecognitionConstructor()
    if (!SR) {
      setVoiceError('Voice input is unavailable in this browser. You can type your request below.')
      return
    }

    setVoiceError('')
    finalTextRef.current = ''
    setTranscription('')

    const recognition = new SR()
    // hi-IN handles Hindi + Roman-script English / Hinglish on Chrome.
    recognition.lang = settings.language === 'en' ? 'en-IN' : 'hi-IN'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript
        if (event.results[i].isFinal) final += t
        else interim += t
      }
      if (final) {
        finalTextRef.current = (finalTextRef.current + ' ' + final).trim()
        setTranscription(finalTextRef.current)
      } else if (interim) {
        setTranscription((finalTextRef.current + ' ' + interim).trim())
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorLike) => {
      if (event.error === 'no-speech') {
        setVoiceError('We did not hear anything. Tap the microphone and try again, or type below.')
      } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceError('Microphone access is blocked. Select the site controls beside the address bar, allow Microphone, then try again—or type below.')
      } else if (event.error === 'network') {
        setVoiceError('Voice recognition could not reach the network. Check your connection or type below.')
      } else if (event.error === 'aborted') {
        setVoiceError('Voice input stopped. You can try again or type below.')
      } else {
        setVoiceError('Voice input could not start. Please try again or type your request below.')
      }
      setListening(false)
    }

    recognition.onend = () => {
      setListening(false)
      const finalText = finalTextRef.current.trim()
      if (finalText) onTranscription(finalText)
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
      setListening(true)
    } catch {
      setVoiceError('The microphone could not start. Please try again or type below.')
      setListening(false)
    }
  }

  const stopListening = () => {
    try {
      recognitionRef.current?.stop()
    } catch {}
    setListening(false)
  }

  const disabled = !isSupported || isProcessing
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
              <span><span lang="hi">सुन रहा हूँ</span>, listening</span>
              <span className="voice-wave" aria-hidden><i /><i /><i /><i /></span>
            </p>
            <p className="voice-status-hint">Tap the button again when you finish.</p>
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
          <p className={transcription ? '' : 'is-empty'}>{transcription || 'Bolna shuru kijiye…'}</p>
        </div>
      )}
    </div>
  )
}
