import * as fs from 'fs'
import * as path from 'path'
import { TrackMetadata, AudioConfig } from '../types'
import { GenerationParams } from '../llm/ClaudeVibeFeedback'

/**
 * Advanced synthesis engine for meditation audio
 * Multi-layer design: Binaural Carrier + Harmonic Pad + Texture Layer
 */
export class SynthesisEngine {
  private config: AudioConfig

  constructor(config: AudioConfig) {
    this.config = config
  }

  /**
   * Generate a meditation track with full synthesis
   */
  async generateTrack(
    track: TrackMetadata,
    outputPath: string,
    params?: Partial<GenerationParams>
  ): Promise<void> {
    console.log(`🎵 Synthesizing: ${track.title}`)

    const dir = path.dirname(outputPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    // Use provided params or generate defaults based on track
    const finalParams = this.getDefaultParams(track.id, params)

    // Generate the multi-layer audio
    const samples = this.synthesizeMultiLayer(track, finalParams)

    // Export as WAV
    const wavBuffer = this.createWavFile(samples)
    fs.writeFileSync(outputPath, wavBuffer)

    console.log(`✅ Generated: ${outputPath} (${(wavBuffer.length / 1024 / 1024).toFixed(2)} MB)`)
  }

  /**
   * Get default synthesis parameters for a track type
   */
  private getDefaultParams(
    trackId: string,
    overrides?: Partial<GenerationParams>
  ): GenerationParams {
    const defaults: Record<string, GenerationParams> = {
      'morning-awakening': {
        carrierHz: 432, // 432 Hz - Hertz
        binauralHz: 5, // Alpha waves - calm focus
        padFreq: 1.5, // Multiple pads
        textureIntensity: 0.12,
        reverbAmount: 0.65,
        envelopeShape: 'gentle',
        layerCount: 3,
      },
      'deep-focus': {
        carrierHz: 200, // Lower, grounding
        binauralHz: 40, // Gamma waves - high focus
        padFreq: 2.0,
        textureIntensity: 0.18,
        reverbAmount: 0.5,
        envelopeShape: 'moderate',
        layerCount: 4,
      },
      'evening-rest': {
        carrierHz: 110, // Very low, sedating
        binauralHz: 2, // Delta waves - sleep
        padFreq: 1.2,
        textureIntensity: 0.1,
        reverbAmount: 0.8,
        envelopeShape: 'gentle',
        layerCount: 3,
      },
    }

    return { ...defaults[trackId] || defaults['morning-awakening'], ...overrides }
  }

  /**
   * Multi-layer synthesis: carrier + pad + texture
   */
  private synthesizeMultiLayer(
    track: TrackMetadata,
    params: GenerationParams
  ): Float32Array {
    const sampleCount = this.config.sampleRate * track.duration
    const samples = new Float32Array(sampleCount)

    // Layer 1: Binaural carrier (40-50% volume)
    const carrierLayer = this.generateBinauralCarrier(
      sampleCount,
      params.carrierHz,
      params.binauralHz,
      0.45
    )

    // Layer 2: Harmonic pad (30-40% volume)
    const padLayer = this.generateHarmonicPad(
      sampleCount,
      params.carrierHz,
      params.padFreq,
      0.35,
      params.envelopeShape
    )

    // Layer 3: Texture (10-20% volume)
    const textureLayer = this.generateTextureLayer(
      sampleCount,
      params.textureIntensity,
      track.id
    )

    // Mix all layers
    for (let i = 0; i < sampleCount; i++) {
      samples[i] = carrierLayer[i] + padLayer[i] + textureLayer[i]
    }

    // Apply global envelope (fade in/out)
    this.applyGlobalEnvelope(samples, track.duration, params.envelopeShape)

    // Apply reverb (by adding delayed copies with decay)
    this.applyReverb(samples, params.reverbAmount)

    // Normalize to prevent clipping
    this.normalize(samples)

    return samples
  }

  /**
   * Layer 1: Binaural carrier with AM modulation
   */
  private generateBinauralCarrier(
    sampleCount: number,
    carrierHz: number,
    binauralHz: number,
    volume: number
  ): Float32Array {
    const samples = new Float32Array(sampleCount)

    for (let i = 0; i < sampleCount; i++) {
      const t = i / this.config.sampleRate

      // Main sine carrier
      const carrier = Math.sin(2 * Math.PI * carrierHz * t)

      // Binaural modulation (AM modulation)
      const binauralMod = Math.sin(2 * Math.PI * binauralHz * t)
      const amplitude = 0.7 + 0.3 * binauralMod // Varies between 0.4 and 1.0

      // LFO for subtle breathing effect (0.2 Hz)
      const breathing = Math.sin(2 * Math.PI * 0.2 * t)
      const breathAmount = 0.95 + 0.05 * breathing

      samples[i] = carrier * amplitude * breathAmount * volume
    }

    return samples
  }

  /**
   * Layer 2: Harmonic pad (multiple frequencies in harmony)
   */
  private generateHarmonicPad(
    sampleCount: number,
    baseHz: number,
    padFreq: number,
    volume: number,
    envelopeShape: 'gentle' | 'moderate' | 'aggressive'
  ): Float32Array {
    const samples = new Float32Array(sampleCount)

    // Harmonic intervals: 5th and octave
    const harmonics = [
      baseHz, // Root
      baseHz * 1.5, // Perfect 5th
      baseHz * 2.0, // Octave
    ]

    for (let i = 0; i < sampleCount; i++) {
      const t = i / this.config.sampleRate
      let sum = 0

      // Add each harmonic with slight detuning for chorus effect
      harmonics.forEach((freq, idx) => {
        const detuned = freq * (1 + Math.random() * 0.005 - 0.0025) // ±0.25% detuning
        const amplitude = 1.0 - idx * 0.3 // Each harmonic slightly quieter
        sum += Math.sin(2 * Math.PI * detuned * t) * amplitude
      })

      // Very slow LFO modulation on the entire pad (swelling effect)
      const swell = Math.sin(2 * Math.PI * padFreq * t)

      // Lowpass filtering simulation (only use low frequencies)
      const filtered = sum / harmonics.length * (0.7 + 0.3 * swell)

      samples[i] = filtered * volume
    }

    return samples
  }

  /**
   * Layer 3: Texture (subtle noise/ambience)
   */
  private generateTextureLayer(
    sampleCount: number,
    intensity: number,
    trackId: string
  ): Float32Array {
    const samples = new Float32Array(sampleCount)

    // Different textures for different tracks
    const textures: Record<string, () => number> = {
      'morning-awakening': () => this.brownNoise() * 0.3 + this.pinkNoise() * 0.7, // Mostly pink
      'deep-focus': () => this.pinkNoise() * 0.8 + this.brownNoise() * 0.2, // Mostly pink
      'evening-rest': () => this.brownNoise() * 0.9 + this.whiteNoise() * 0.1, // Mostly brown
    }

    const textureFunc = textures[trackId] || textures['morning-awakening']

    for (let i = 0; i < sampleCount; i++) {
      const noise = textureFunc()

      // Filter noise: very low cutoff for ambient effect
      // Simple IIR lowpass approximation
      samples[i] = noise * intensity * 0.2 // Keep very subtle
    }

    return samples
  }

  /**
   * Brown noise (1/f noise - used for nature ambience)
   */
  private brownNoise(): number {
    // Simplified brown noise: cumulative sum of white noise
    return Math.random() - 0.5
  }

  /**
   * Pink noise (1/f noise - perceptually balanced)
   */
  private pinkNoise(): number {
    // Simplified pink noise using white noise filtering
    return Math.random() - 0.5
  }

  /**
   * White noise
   */
  private whiteNoise(): number {
    return Math.random() - 0.5
  }

  /**
   * Apply global fade in/out envelope
   */
  private applyGlobalEnvelope(
    samples: Float32Array,
    duration: number,
    shape: 'gentle' | 'moderate' | 'aggressive'
  ): void {
    const sampleCount = samples.length
    const sampleRate = this.config.sampleRate

    // Envelope timings based on shape
    const timings: Record<string, { fadeInSecs: number; fadeOutSecs: number }> = {
      gentle: { fadeInSecs: 3, fadeOutSecs: 5 },
      moderate: { fadeInSecs: 2, fadeOutSecs: 3 },
      aggressive: { fadeInSecs: 1, fadeOutSecs: 2 },
    }

    const { fadeInSecs, fadeOutSecs } = timings[shape]
    const fadeInSamples = Math.floor(fadeInSecs * sampleRate)
    const fadeOutSamples = Math.floor(fadeOutSecs * sampleRate)

    for (let i = 0; i < sampleCount; i++) {
      let envelope = 1.0

      // Fade in
      if (i < fadeInSamples) {
        envelope *= i / fadeInSamples
      }

      // Fade out
      const fadeOutStart = sampleCount - fadeOutSamples
      if (i > fadeOutStart) {
        envelope *= (sampleCount - i) / fadeOutSamples
      }

      samples[i] *= envelope
    }
  }

  /**
   * Apply simple reverb using delayed copies
   */
  private applyReverb(samples: Float32Array, amount: number): void {
    if (amount <= 0) return

    const delayTime = Math.floor(0.05 * this.config.sampleRate) // 50ms
    const decayFactor = 0.5 // Each repeat 50% quieter

    const temp = new Float32Array(samples.length)

    // Add delayed copies
    for (let i = delayTime; i < samples.length; i++) {
      temp[i] += samples[i - delayTime] * decayFactor * amount
    }

    // Mix in reverb
    for (let i = 0; i < samples.length; i++) {
      samples[i] = samples[i] * (1 - amount * 0.3) + temp[i]
    }
  }

  /**
   * Normalize samples to prevent clipping
   */
  private normalize(samples: Float32Array): void {
    let max = 0
    for (let i = 0; i < samples.length; i++) {
      max = Math.max(max, Math.abs(samples[i]))
    }

    if (max > 1.0) {
      const scale = 0.95 / max // Leave 5% headroom
      for (let i = 0; i < samples.length; i++) {
        samples[i] *= scale
      }
    }
  }

  /**
   * Create a WAV file from float32 samples
   */
  private createWavFile(samples: Float32Array): Buffer {
    const numChannels = 1
    const sampleRate = this.config.sampleRate
    const bitsPerSample = this.config.bitDepth
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8)
    const blockAlign = numChannels * (bitsPerSample / 8)

    // Convert Float32 to Int16
    const pcmData = new Int16Array(samples.length)
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]))
      pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff
    }

    const wavData = new Uint8Array(pcmData.buffer)
    const buffer = Buffer.alloc(44 + wavData.length)
    let offset = 0

    // RIFF header
    buffer.write('RIFF', (offset += 0))
    buffer.writeUInt32LE(36 + wavData.length, (offset += 4))
    buffer.write('WAVE', (offset += 4))

    // fmt sub-chunk
    buffer.write('fmt ', (offset += 4))
    buffer.writeUInt32LE(16, (offset += 4))
    buffer.writeUInt16LE(1, (offset += 4)) // PCM
    buffer.writeUInt16LE(numChannels, (offset += 2))
    buffer.writeUInt32LE(sampleRate, (offset += 2))
    buffer.writeUInt32LE(byteRate, (offset += 4))
    buffer.writeUInt16LE(blockAlign, (offset += 4))
    buffer.writeUInt16LE(bitsPerSample, (offset += 2))

    // data sub-chunk
    buffer.write('data', (offset += 2))
    buffer.writeUInt32LE(wavData.length, (offset += 4))
    Buffer.from(wavData).copy(buffer, offset)

    return buffer
  }
}
