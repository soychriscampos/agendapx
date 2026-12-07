'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './voice-call-demo.module.css'
import { getVoiceCallSegmentIndex, voiceCallSegments } from './segments'

type PlaybackState = 'idle' | 'playing' | 'paused' | 'ended' | 'error'
type WindowWithWebkitAudioContext = Window & { webkitAudioContext?: typeof AudioContext }

function paintSphere(
  context: CanvasRenderingContext2D,
  phase: number,
  energy: number,
) {
  const radius = 143
  context.clearRect(0, 0, 480, 440)
  context.save()
  context.translate(240, 220)
  const halo = context.createRadialGradient(0, 0, radius * 0.85, 0, 0, radius * 1.48)
  halo.addColorStop(0, 'rgba(91,177,219,.23)')
  halo.addColorStop(0.6, 'rgba(100,182,230,.065)')
  halo.addColorStop(1, 'rgba(100,182,230,0)')
  context.fillStyle = halo
  context.fillRect(-220, -220, 440, 440)

  context.beginPath()
  context.arc(0, 0, radius, 0, Math.PI * 2)
  context.clip()
  const base = context.createLinearGradient(-130, -140, 120, 150)
  base.addColorStop(0, '#e8faff')
  base.addColorStop(0.35, '#8fccea')
  base.addColorStop(0.75, '#478ac0')
  base.addColorStop(1, '#345b98')
  context.fillStyle = base
  context.fillRect(-180, -180, 360, 360)

  const colors = [
    'rgba(226,253,255,.94)',
    'rgba(48,108,189,.8)',
    'rgba(136,235,249,.85)',
    'rgba(240,251,255,.8)',
    'rgba(77,151,210,.75)',
    'rgba(117,188,238,.8)',
  ]
  for (let index = 0; index < 6; index += 1) {
    const x = Math.sin(phase * (0.4 + index * 0.08) + index * 2) * radius * 0.65
    const y = Math.cos(phase * (0.6 + index * 0.04) + index * 1.7) * radius * 0.7
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius * (0.8 + energy * 0.25))
    gradient.addColorStop(0, colors[index])
    gradient.addColorStop(1, 'rgba(80,160,220,0)')
    context.fillStyle = gradient
    context.fillRect(-180, -180, 360, 360)
  }

  context.restore()
}

export default function VoiceCallDemo() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const audioGraphAttemptedRef = useRef(false)
  const playbackStateRef = useRef<PlaybackState>('idle')
  const segmentIndexRef = useRef<number | null>(0)
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle')
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(0)
  const [playbackError, setPlaybackError] = useState('')

  const updatePlaybackState = useCallback((nextState: PlaybackState) => {
    playbackStateRef.current = nextState
    setPlaybackState(nextState)
  }, [])

  const updateTranscriptFromAudio = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    const segmentIndex = getVoiceCallSegmentIndex(audio.currentTime)
    if (segmentIndex !== segmentIndexRef.current) {
      segmentIndexRef.current = segmentIndex
      setActiveSegmentIndex(segmentIndex)
    }
  }, [])

  const prepareAudioAnalysis = useCallback(async (audio: HTMLAudioElement) => {
    if (audioGraphAttemptedRef.current) {
      if (audioContextRef.current?.state === 'suspended') await audioContextRef.current.resume()
      return Boolean(analyserRef.current)
    }

    audioGraphAttemptedRef.current = true
    const AudioContextConstructor = window.AudioContext ?? (window as WindowWithWebkitAudioContext).webkitAudioContext
    if (!AudioContextConstructor) return false

    let context: AudioContext | null = null
    let source: MediaElementAudioSourceNode | null = null
    let analyser: AnalyserNode | null = null

    try {
      context = new AudioContextConstructor()
      analyser = context.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.84
      source = context.createMediaElementSource(audio)
      source.connect(analyser)
      analyser.connect(context.destination)

      audioContextRef.current = context
      audioSourceRef.current = source
      analyserRef.current = analyser
      await context.resume()
      return true
    } catch {
      if (source && context) {
        audioContextRef.current = context
        audioSourceRef.current = source
        analyserRef.current = null
        try {
          analyser?.disconnect()
          source.disconnect()
          source.connect(context.destination)
          await context.resume()
        } catch {
          // Keep the native audio playback path as the fallback.
        }
      } else if (context) {
        void context.close().catch(() => undefined)
      }
      analyserRef.current = null
      return false
    }
  }, [])

  const handlePlaybackControl = useCallback(async () => {
    const audio = audioRef.current
    if (!audio) return

    if (playbackStateRef.current === 'playing') {
      audio.pause()
      return
    }

    if (playbackStateRef.current === 'ended' || audio.ended) {
      audio.currentTime = 0
      segmentIndexRef.current = 0
      setActiveSegmentIndex(0)
    }

    setPlaybackError('')
    try {
      await prepareAudioAnalysis(audio)
      await audio.play()
    } catch {
      setPlaybackError('No se pudo reproducir la llamada. Intenta de nuevo.')
      updatePlaybackState('error')
    }
  }, [prepareAudioAnalysis, updatePlaybackState])

  const handleAudioEnded = useCallback(() => {
    segmentIndexRef.current = voiceCallSegments.length - 1
    setActiveSegmentIndex(voiceCallSegments.length - 1)
    updatePlaybackState('ended')
  }, [updatePlaybackState])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return
    const audioElement = audioRef.current

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const samples = new Uint8Array(2048)
    let animationFrame = 0
    let last = 0
    let energy = 0.15
    let phase = 0

    const draw = (timeInMilliseconds: number) => {
      const elapsed = last ? Math.min((timeInMilliseconds - last) / 1000, 0.04) : 0
      last = timeInMilliseconds

      const audio = audioRef.current
      if (audio) updateTranscriptFromAudio()

      let targetEnergy = 0.12
      if (playbackStateRef.current === 'playing' && analyserRef.current) {
        const analyser = analyserRef.current
        analyser.getByteTimeDomainData(samples)
        let squareSum = 0
        for (let index = 0; index < samples.length; index += 1) {
          const sample = (samples[index] - 128) / 128
          squareSum += sample * sample
        }
        const rms = Math.sqrt(squareSum / samples.length)
        targetEnergy = Math.min(1, rms * 6.5)
      }

      energy += (targetEnergy - energy) * 0.035
      if (!motionPreference.matches) phase += elapsed * (0.3 + energy * 0.9)
      paintSphere(context, phase, energy)
    }

    const animate = (time: number) => {
      if (document.hidden) return
      draw(time)
      animationFrame = window.requestAnimationFrame(animate)
    }

    const handleVisibilityChange = () => {
      window.cancelAnimationFrame(animationFrame)
      last = 0
      if (!document.hidden) animationFrame = window.requestAnimationFrame(animate)
    }

    const handleMotionPreferenceChange = () => {
      window.cancelAnimationFrame(animationFrame)
      last = 0
      if (document.hidden) return
      animationFrame = window.requestAnimationFrame(animate)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    motionPreference.addEventListener('change', handleMotionPreferenceChange)
    animationFrame = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      motionPreference.removeEventListener('change', handleMotionPreferenceChange)
      audioElement?.pause()
      audioSourceRef.current?.disconnect()
      analyserRef.current?.disconnect()
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close().catch(() => undefined)
      }
    }
  }, [updateTranscriptFromAudio])

  const statusLabel = {
    idle: 'Escucha una llamada',
    playing: 'Llamada en curso',
    paused: 'Llamada en pausa',
    ended: 'Llamada finalizada',
    error: 'Error de reproducción',
  }[playbackState]
  const activeSegment = activeSegmentIndex === null ? null : voiceCallSegments[activeSegmentIndex]
  const buttonLabel = playbackState === 'playing'
    ? 'Pausar llamada de demostración'
    : playbackState === 'ended'
      ? 'Volver a reproducir la llamada de demostración'
      : 'Reproducir llamada de demostración'

  return (
    <div className={styles.demo} role="region" aria-label="Demostración de llamada de HelloPx">
      <audio
        ref={audioRef}
        className={styles.audio}
        src="/audio/demo-hellopx.mp3"
        preload="none"
        playsInline
        aria-hidden="true"
        onPlay={() => updatePlaybackState('playing')}
        onPause={() => {
          if (!audioRef.current?.ended && playbackStateRef.current !== 'error') updatePlaybackState('paused')
        }}
        onTimeUpdate={updateTranscriptFromAudio}
        onSeeked={updateTranscriptFromAudio}
        onEnded={handleAudioEnded}
        onError={() => {
          setPlaybackError('No se pudo cargar la llamada. Intenta de nuevo más tarde.')
          updatePlaybackState('error')
        }}
      />

      <div className={styles.header}>
        <div className={styles.clinic}>
          <span className={styles.phoneIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none"><path d="M7.1 3.8h2.4l1.2 4.1-1.8 1.7a15 15 0 0 0 5.5 5.5l1.7-1.8 4.1 1.2v2.4a2 2 0 0 1-2.2 2A15.7 15.7 0 0 1 5.1 6 2 2 0 0 1 7.1 3.8Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div className={styles.clinicText}>
            <p className={styles.clinicName}>Consultorio de la Dra. Ruiz</p>
            <p className={styles.clinicTime}>21:37 h · Fuera de horario</p>
          </div>
        </div>
        <div className={styles.status} data-state={playbackState} aria-live="polite">
          <span className={styles.statusDot} aria-hidden="true" />
          <span>{statusLabel}</span>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.sphereWrap}>
          <canvas ref={canvasRef} className={styles.sphere} width={480} height={440} aria-hidden="true" />
          <button type="button" className={styles.control} data-state={playbackState} onClick={handlePlaybackControl} aria-label={buttonLabel}>
            {playbackState === 'playing' ? (
              <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : playbackState === 'ended' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M20 11a8 8 0 1 0 1 4.5M20 5v6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
        </div>

        <p className={styles.context} aria-live="polite">
          {playbackState === 'ended' ? 'Cita agendada' : playbackState === 'error' ? 'La demostración no está disponible' : playbackState === 'idle' ? 'ESCUCHA A HELLOPX EN ACCIÓN' : activeSegment?.context ?? ''}
        </p>

        <div className={styles.transcript} aria-live="polite" aria-hidden={activeSegment === null && playbackState !== 'ended' && playbackState !== 'idle'}>
          {playbackState === 'ended' ? (
            <div className={styles.result} role="status">
              <span className={styles.resultIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none"><path d="M7 3.5v3m10-3v3M4.5 9h15M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V7A1.5 1.5 0 0 1 5 5.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /><path d="m9 14 2 2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className={styles.resultBody}>
                <span className={styles.resultTitle}>Cita agendada</span>
                <span className={styles.resultDetail}>Carlos López · Primera consulta<br />Mañana · 4:00 p. m.</span>
              </span>
            </div>
          ) : playbackState === 'idle' ? (
            <p className={styles.transcriptPrompt}>Presiona play para descubrir cómo sería <span className={styles.promptAccent}>hablar con el asistente.</span></p>
          ) : activeSegment ? (
            <div key={activeSegmentIndex} className={styles.transcriptContent}>
              <p className={styles.speaker}>{activeSegment.label}</p>
              <p className={styles.subtitle}><i>{activeSegment.subtitle}</i></p>
            </div>
          ) : null}
        </div>

        {playbackError ? <p className={styles.error} role="alert">{playbackError}</p> : null}
      </div>

      <p className={styles.disclaimer}>Llamada de demostración en entorno controlado. La experiencia puede variar según la calidad de señal, conectividad y otros factores externos.</p>
    </div>
  )
}
