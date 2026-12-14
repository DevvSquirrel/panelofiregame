import { Howl, Howler } from 'howler'

/**
 * Gerenciador de áudio procedural da floresta amazônica em chamas.
 * Inclui pegadas, som contínuo de incêndio com estalos de madeira, vento nas copas,
 * pássaros tropicais, jato d'água, dano, recarga e resgate de animais.
 */
class AudioManager {
  private ctx: AudioContext | null = null
  private sounds: Record<string, Howl> = {}
  private noiseBuffer: AudioBuffer | null = null

  private lastSpraySound = 0
  private lastDamageSound = 0
  private lastRefillSound = 0
  private lastFootstep = 0
  private lastCrackle = 0
  private nextBirdTime = 0

  // Nós contínuos de ambiente (incêndio + vento da floresta + trilha sonora)
  private ambienceStarted = false
  private masterGain: GainNode | null = null
  private fireGain: GainNode | null = null
  private windGain: GainNode | null = null
  private musicMasterGain: GainNode | null = null
  private padGain: GainNode | null = null
  private nextMusicStepTime = 0
  private musicStep = 0
  private nextFluteTime = 0
  private masterVolume = 0.85
  private musicVolume = 0.85

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) this.ctx = new AudioCtx()
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer
    const length = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buffer
    return buffer
  }

  private getMasterOutput(ctx: AudioContext): AudioNode {
    if (!this.masterGain) {
      const g = ctx.createGain()
      g.gain.value = this.masterVolume
      g.connect(ctx.destination)
      this.masterGain = g
    }
    return this.masterGain
  }

  private ensureAmbienceNodes(ctx: AudioContext) {
    if (this.ambienceStarted) return
    this.ambienceStarted = true

    const out = this.getMasterOutput(ctx)
    const noise = this.getNoiseBuffer(ctx)

    // 1. Rugido grave contínuo de incêndio florestal
    const fireSrc = ctx.createBufferSource()
    fireSrc.buffer = noise
    fireSrc.loop = true

    const fireFilter = ctx.createBiquadFilter()
    fireFilter.type = 'lowpass'
    fireFilter.frequency.value = 240
    fireFilter.Q.value = 1.2

    const fireGain = ctx.createGain()
    fireGain.gain.value = 0

    fireSrc.connect(fireFilter)
    fireFilter.connect(fireGain)
    fireGain.connect(out)
    fireSrc.start()
    this.fireGain = fireGain

    // 2. Vento suave atravessando as copas da Amazônia
    const windSrc = ctx.createBufferSource()
    windSrc.buffer = noise
    windSrc.loop = true

    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'bandpass'
    windFilter.frequency.value = 420
    windFilter.Q.value = 1.8

    const windGain = ctx.createGain()
    windGain.gain.value = 0

    windSrc.connect(windFilter)
    windFilter.connect(windGain)
    windGain.connect(out)
    windSrc.start()
    this.windGain = windGain

    // 3. Trilha sonora florestal (master gain + pad harmônico quente em Ré Dórico)
    const musicMaster = ctx.createGain()
    musicMaster.gain.value = 0
    musicMaster.connect(out)
    this.musicMasterGain = musicMaster

    const padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = 520
    padFilter.connect(musicMaster)

    const padGain = ctx.createGain()
    padGain.gain.value = 0.032
    padGain.connect(padFilter)
    this.padGain = padGain

    // Acorde suave de floresta (D3, A3, F4)
    ;[146.83, 220.0, 349.23].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      osc.type = idx === 0 ? 'triangle' : 'sine'
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.value = idx === 0 ? 0.45 : 0.25
      osc.connect(g)
      g.connect(padGain)
      osc.start()
    })
  }

  register(name: string, src: string[], volume = 0.7) {
    this.sounds[name] = new Howl({ src, volume })
  }

  setVolumes(master: number, music: number) {
    this.masterVolume = master
    this.musicVolume = music
    Howler.volume(master)
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.05)
    }
  }

  setMuted(muted: boolean) {
    Howler.mute(muted)
    if (muted && this.ctx) {
      const now = this.ctx.currentTime
      this.fireGain?.gain.setTargetAtTime(0, now, 0.08)
      this.windGain?.gain.setTargetAtTime(0, now, 0.08)
      this.musicMasterGain?.gain.setTargetAtTime(0, now, 0.08)
    }
  }

  /**
   * Atualiza o som vivo do cenário a cada frame:
   * - fireProximity: 0 (longe) a 1 (bem perto de um foco grande)
   * - activeFireRatio: 0 (floresta salva) a 1 (todos os focos acesos)
   */
  updateAmbience(active: boolean, muted: boolean, fireProximity: number, activeFireRatio: number) {
    const ctx = this.getContext()
    if (!ctx) return
    this.ensureAmbienceNodes(ctx)

    const now = ctx.currentTime
    if (!active || muted) {
      this.fireGain?.gain.setTargetAtTime(0, now, 0.12)
      this.windGain?.gain.setTargetAtTime(0, now, 0.12)
      this.musicMasterGain?.gain.setTargetAtTime(0, now, 0.2)
      return
    }

    // Ativa suavemente a trilha sonora florestal (respeitando o volume da música nas Opções)
    this.musicMasterGain?.gain.setTargetAtTime(this.musicVolume, now, 0.25)
    this.padGain?.gain.setTargetAtTime(0.11 + Math.sin(now * 0.25) * 0.025, now, 0.3)

    // Sequenciador rítmico da trilha (marimba + tambor suave + chocalho + flauta de bambu)
    const nowMs = performance.now()
    const stepMs = activeFireRatio > 0.5 ? 250 : 285
    if (this.nextMusicStepTime === 0) {
      this.nextMusicStepTime = nowMs + 150
      this.nextFluteTime = nowMs + 4200
    }
    if (nowMs >= this.nextMusicStepTime) {
      this.nextMusicStepTime = nowMs + stepMs
      this.playForestMusicStep(ctx, this.musicStep)
      this.musicStep = (this.musicStep + 1) % 16
    }
    if (nowMs >= this.nextFluteTime) {
      this.nextFluteTime = nowMs + 6500 + Math.random() * 4500
      this.playBambooFlutePhrase(ctx)
    }

    // Volume do rugido do fogo: fundo distante + forte ao se aproximar
    const fireLevel =
      activeFireRatio > 0 ? 0.025 * activeFireRatio + fireProximity * 0.22 : 0
    this.fireGain?.gain.setTargetAtTime(fireLevel, now, 0.15)

    // Vento contínuo suave na floresta
    const windLevel = 0.028 + Math.sin(now * 0.35) * 0.01
    this.windGain?.gain.setTargetAtTime(windLevel, now, 0.25)

    // Estalos aleatórios de madeira queimando quando perto do fogo
    if (fireProximity > 0.15 && nowMs - this.lastCrackle > 90 + Math.random() * 190) {
      this.lastCrackle = nowMs
      this.playFireCrackle(ctx, fireProximity)
    }

    // Cantos ocasionais de pássaros amazônicos ao fundo
    if (this.nextBirdTime === 0) {
      this.nextBirdTime = nowMs + 2500
    }
    if (nowMs >= this.nextBirdTime) {
      const interval = 3500 + Math.random() * (4500 + activeFireRatio * 2500)
      this.nextBirdTime = nowMs + interval
      this.playJungleBird(ctx)
    }
  }

  private playForestMusicStep(ctx: AudioContext, step: number) {
    if (!this.musicMasterGain) return
    const now = ctx.currentTime

    // Escala pentatônica / dórica amazônica (D4, F4, G4, A4, C5, D5)
    const marimbaPattern: (number | null)[] = [
      293.66, null, 349.23, 440.0,
      392.0, null, 440.0, 523.25,
      587.33, null, 523.25, 440.0,
      392.0, 349.23, 440.0, null,
    ]
    const note = marimbaPattern[step]
    if (note) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(note, now)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38)

      osc.connect(gain)
      gain.connect(this.musicMasterGain)
      osc.start(now)
      osc.stop(now + 0.36)
    }

    // Tambor orgânico suave nos tempos fortes
    if (step === 0 || step === 6 || step === 8 || step === 14) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const isAccent = step === 0 || step === 8
      osc.frequency.setValueAtTime(isAccent ? 105 : 132, now)
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14)

      gain.gain.setValueAtTime(isAccent ? 0.18 : 0.11, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

      osc.connect(gain)
      gain.connect(this.musicMasterGain)
      osc.start(now)
      osc.stop(now + 0.17)
    }

    // Chocalho / caxixi sutil nos contratempos
    if (step % 2 === 1) {
      const src = ctx.createBufferSource()
      src.buffer = this.getNoiseBuffer(ctx)

      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = 5200

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.042, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)

      src.connect(filter)
      filter.connect(gain)
      gain.connect(this.musicMasterGain)
      src.start(now, Math.random() * 1.5, 0.05)
    }
  }

  private playBambooFlutePhrase(ctx: AudioContext) {
    if (!this.musicMasterGain) return
    const phrases = [
      [587.33, 659.25, 523.25, 440.0],
      [440.0, 523.25, 587.33, 523.25],
      [698.46, 587.33, 523.25, 440.0],
    ]
    const phrase = phrases[Math.floor(Math.random() * phrases.length)]
    const start = ctx.currentTime

    phrase.forEach((freq, i) => {
      const t = start + i * 0.42
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq * 0.99, t)
      osc.frequency.linearRampToValueAtTime(freq, t + 0.06)

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 1350

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.11, t + 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.musicMasterGain!)
      osc.start(t)
      osc.stop(t + 0.42)
    })
  }

  private playFireCrackle(ctx: AudioContext, intensity: number) {
    const duration = 0.02 + Math.random() * 0.03
    const src = ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(ctx)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1600 + Math.random() * 2400
    filter.Q.value = 2.5

    const gain = ctx.createGain()
    const vol = (0.04 + Math.random() * 0.07) * intensity
    gain.gain.setValueAtTime(vol, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.getMasterOutput(ctx))
    src.start(ctx.currentTime, Math.random() * 1.5, duration)
  }

  private playJungleBird(ctx: AudioContext) {
    const start = ctx.currentTime
    const baseFreq = 1650 + Math.random() * 1100
    const notes = Math.random() > 0.45 ? 2 : 3

    for (let i = 0; i < notes; i++) {
      const t = start + i * 0.11
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(baseFreq * (i % 2 === 0 ? 1 : 1.22), t)
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (i % 2 === 0 ? 1.28 : 0.92), t + 0.09)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.07, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)

      osc.connect(gain)
      gain.connect(this.getMasterOutput(ctx))
      osc.start(t)
      osc.stop(t + 0.11)
    }
  }

  /**
   * Som orgânico de pegadas na terra/folhagem da floresta
   */
  playFootstep(muted: boolean) {
    if (muted) return
    const nowMs = performance.now()
    if (nowMs - this.lastFootstep < 310) return
    this.lastFootstep = nowMs

    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    // 1. Batida suave do pé no solo
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    const baseFreq = 82 + Math.random() * 26
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.07)

    oscGain.gain.setValueAtTime(0.16, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)

    osc.connect(oscGain)
    oscGain.connect(this.getMasterOutput(ctx))
    osc.start(now)
    osc.stop(now + 0.08)

    // 2. Crocância leve de folhas/terra sob a bota
    const src = ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(ctx)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 900 + Math.random() * 500
    filter.Q.value = 1.2

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.13, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)

    src.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(this.getMasterOutput(ctx))
    src.start(now, Math.random() * 1.5, 0.07)
  }

  playTone(freq: number, duration = 0.12, type: OscillatorType = 'sine', muted = false, vol = 0.1) {
    if (muted) return
    const ctx = this.getContext()
    if (!ctx) return

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.3, ctx.currentTime + duration)

    gain.gain.setValueAtTime(vol, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

    osc.connect(gain)
    gain.connect(this.getMasterOutput(ctx))
    osc.start()
    osc.stop(ctx.currentTime + duration)
  }

  playJump(muted: boolean) {
    if (this.sounds.jump && !muted) {
      this.sounds.jump.play()
      return
    }
    this.playTone(240, 0.11, 'triangle', muted)
  }

  playSprayPulse(muted: boolean) {
    if (muted) return
    const now = performance.now()
    if (now - this.lastSpraySound < 95) return
    this.lastSpraySound = now

    const ctx = this.getContext()
    if (!ctx) return

    const src = ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(ctx)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    filter.Q.value = 0.9

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.09)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.getMasterOutput(ctx))
    src.start(ctx.currentTime, Math.random() * 1.5, 0.09)
  }

  playDamagePulse(muted: boolean) {
    if (muted) return
    const now = performance.now()
    if (now - this.lastDamageSound < 380) return
    this.lastDamageSound = now
    this.playTone(135, 0.14, 'sawtooth', muted, 0.09)
  }

  playRefillPulse(muted: boolean) {
    if (muted) return
    const now = performance.now()
    if (now - this.lastRefillSound < 240) return
    this.lastRefillSound = now
    this.playTone(440, 0.1, 'sine', muted, 0.06)
  }

  playExtinguish(muted: boolean) {
    if (this.sounds.extinguish && !muted) {
      this.sounds.extinguish.play()
      return
    }
    this.playTone(520, 0.14, 'sine', muted)
    setTimeout(() => this.playTone(760, 0.18, 'sine', muted), 80)
  }

  playAnimalSaved(muted: boolean) {
    if (muted) return
    this.playTone(620, 0.12, 'triangle', muted, 0.09)
    setTimeout(() => this.playTone(820, 0.12, 'triangle', muted, 0.09), 90)
    setTimeout(() => this.playTone(1040, 0.2, 'sine', muted, 0.1), 180)
  }
}

export const audio = new AudioManager()
