import type { PlacementSound } from '../../game/placement'
import { useSettings } from '../../game/settings'

let ctx: AudioContext | null = null
let muted = false

export function setPlacementMuted(value: boolean) {
  muted = value
}

export function isPlacementMuted(): boolean {
  return muted
}

function ensureAudio(): AudioContext | null {
  const settings = useSettings.getState()
  if (muted || settings.muted || settings.volume <= 0 || typeof window === 'undefined') return null
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(ac: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, gainValue: number) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(gainValue, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  osc.connect(gain).connect(ac.destination)
  osc.start(at)
  osc.stop(at + dur + 0.02)
}

function noise(ac: AudioContext, at: number, dur: number, gainValue: number, from: number, to: number) {
  const length = Math.floor(ac.sampleRate * dur)
  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.2
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + dur)
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(gainValue, at + dur * 0.35)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(filter).connect(gain).connect(ac.destination)
  src.start(at)
  src.stop(at + dur + 0.02)
}

/** 轻量合成音效：不依赖任何音频素材文件 */
export function playPlacementCue(cue: PlacementSound) {
  const ac = ensureAudio()
  if (!ac) return
  const gain = useSettings.getState().volume
  const now = ac.currentTime + 0.01
  if (cue === 'whoosh') {
    noise(ac, now, 0.16, 0.018 * gain, 500, 2400)
  } else if (cue === 'snap') {
    tone(ac, 980, now, 0.045, 'square', 0.025 * gain)
    tone(ac, 220, now, 0.06, 'sine', 0.03 * gain)
  } else if (cue === 'screw') {
    for (let i = 0; i < 3; i++) tone(ac, 1500 + i * 80, now + i * 0.05, 0.028, 'square', 0.015 * gain)
  } else if (cue === 'done') {
    tone(ac, 660, now, 0.09, 'sine', 0.03 * gain)
    tone(ac, 990, now + 0.07, 0.12, 'sine', 0.03 * gain)
  }
}
