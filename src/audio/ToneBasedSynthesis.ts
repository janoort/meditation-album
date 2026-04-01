import * as fs from 'fs'
import * as path from 'path'
import { TrackMetadata, AudioConfig } from '../types'
import { GenerationParams } from '../llm/ClaudeVibeFeedback'

/**
 * Enhanced audio synthesis engine inspired by Tone.js patterns
 * Creates multi-layer meditation soundscapes:
 * - Binaural carrier layer
 * - Harmonic pad layer
 * - Texture/ambient layer
 */
export class ToneBasedSynthesis {
  private config: AudioConfig

  constructor(config: AudioConfig) {
    this.config = config
  }

  /**
   * Generate a meditation track with multi-layer synthesis
   */
  async generateTrack(
    track: TrackMetadata,
    params: GenerationParams,
    outputPath: string
  ): Promise<void> {
    const sampleCount = this.config.sampleRate * track.duration
    const samples = new Float32Array(sampleCount)

    // Layer 1: Binaural carrier (left/right difference simulation)
    const binauralLayer = this.generateBinauralLayer(track, params, sampleCount)

    // Layer 2: Harmonic pad (rich, sustained)
    const padLayer = this.generateHarmonicPad(track, params, sampleCount)

    // Layer 3: Texture/ambient (evolving, subtle)
    const textureLayer = this.generateTextureLayer(track, params, sampleCount)

    // Mix layers with careful amplitude balancing
    for (let i = 0; i < sampleCount; i++) {
      samples[i] = binauralLayer[i] * 0.4 + padLayer[i] * 0.35 + textureLayer[i] * 0.25
    }

    // Apply master envelope (fade in/out)
    this.applyMasterEnvelope(samples, track.duration)

    // Normalize to prevent clipping
    this.normalizeAudio(samples)

    // Write to WAV file
    const wavBuffer = this.createWavFile(samples)
    const dir = path.dirname(outputPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(outputPath, wavBuffer)
  }

  /**
   * Layer 1: Binaural beats with carrier tone
   * Creates the foundational frequency that guides meditation state
   */
  private generateBinauralLayer(
    track: TrackMetadata,
    params: GenerationParams,
    sampleCount: number
  ): Float32Array {
    const samples = new Float32Array(sampleCount)
    const binauralHz = track.binaural_hz || 10
    const carrierHz = params.carrierHz || 200

    for (let i = 0; i < sampleCount; i++) {
      const t = i / this.config.sampleRate

      // Main carrier frequency
      const carrier = Math.sin((2 * Math.PI * carrierHz * t) % (2 * Math.PI))

      // Binaural modulation (amplitude modulation with the beat frequency)
      const binaural = Math.sin((2 * Math.PI * binauralHz * t) % (2 * Math.PI))
      const amplitude = 0.5 + 0.4 * binaural // 0.1 to 0.9

      // Create the binaural beat by modulating the carrier
      samples[i] = carrier * amplitude * 0.6
    }

    return samples
  }

  /**
   * Layer 2: Harmonic pad
   * Creates a rich, enveloping pad using multiple harmonic frequencies
   */
  private generateHarmonicPad(
    track: TrackMetadata,
    params: GenerationParams,
    sampleCount: number
  ): Float32Array {
    const samples = new Float32Array(sampleCount)
    const baseFreq = params.padFreq || 0.5 // Very slow oscillation

    for (let i = 0; i < sampleCount; i++) {
      const t = i / this.config.sampleRate

      // Harmonic series: fundamental + overtones
      let harmonic = 0

      // Fundamental (very slow evolution)
      harmonic += Math.sin((2 * Math.PI * baseFreq * t) % (2 * Math.PI)) * 0.4

      // 3rd harmonic (adds richness)
      harmonic += Math.sin((2 * Math.PI * baseFreq * 3 * t) % (2 * Math.PI)) * 0.2

      // 5th harmonic (adds shimmer)
      harmonic += Math.sin((2 * Math.PI * baseFreq * 5 * t) % (2 * Math.PI)) * 0.1

      // 7th harmonic (subtle complexity)
      harmonic += Math.sin((2 * Math.PI * baseFreq * 7 * t) % (2 * Math.PI)) * 0.05

      // Normalize harmonic sum
      samples[i] = harmonic / (0.4 + 0.2 + 0.1 + 0.05)
    }

    return samples
  }

  /**
   * Layer 3: Texture/ambient layer
   * Adds evolving, organic texture using noise modulation and variation
   */
  private generateTextureLayer(
    track: TrackMetadata,
    params: GenerationParams,
    sampleCount: number
  ): Float32Array {
    const samples = new Float32Array(sampleCount)
    const intensity = params.textureIntensity || 0.5

    for (let i = 0; i < sampleCount; i++) {
      const t = i / this.config.sampleRate

      // Perlin-like noise simulation using multiple sine waves at different frequencies
      let noise = 0

      // Low-frequency modulation
      noise += Math.sin((2 * Math.PI * 0.1 * t) % (2 * Math.PI)) * 0.3

      // Mid-frequency texture
      noise += Math.sin((2 * Math.PI * 0.3 * t) % (2 * Math.PI)) * 0.2

      // Pseudo-random variation (deterministic but varied)
      const seed = Math.sin(i * 0.001) * 10000
      const random = (Math.sin(seed) % 1) * 2 - 1
      noise += random * 0.3

      // Apply envelope to texture (waxes and wanes)
      const envelopeFreq = 0.05
      const textureEnvelope = 0.5 + 0.5 * Math.sin((2 * Math.PI * envelopeFreq * t) % (2 * Math.PI))

      samples[i] = noise * intensity * textureEnvelope * 0.5
    }

    return samples
  }

  /**
   * Apply master envelope: fade in and fade out
   */
  private applyMasterEnvelope(samples: Float32Array, duration: number): void {
    const fadeInTime = Math.min(3, duration / 10) // 10% of track or 3 seconds
    const fadeOutTime = Math.min(5, duration / 8) // 12.5% of track or 5 seconds

    const fadeInSamples = Math.ceil(this.config.sampleRate * fadeInTime)
    const fadeOutSamples = Math.ceil(this.config.sampleRate * fadeOutTime)

    // Fade in with smooth curve
    for (let i = 0; i < fadeInSamples && i < samples.length; i++) {
      const t = i / fadeInSamples
      const envelope = t * t // Quadratic easing
      samples[i] *= envelope
    }

    // Fade out with smooth curve
    for (let i = 0; i < fadeOutSamples && i < samples.length; i++) {
      const sampleIdx = samples.length - 1 - i
      const t = i / fadeOutSamples
      const envelope = 1 - t * t // Reverse quadratic easing
      samples[sampleIdx] *= envelope
    }
  }

  /**
   * Normalize audio to prevent clipping
   */
  private normalizeAudio(samples: Float32Array): void {
    let maxAmplitude = 0
    for (let i = 0; i < samples.length; i++) {
      maxAmplitude = Math.max(maxAmplitude, Math.abs(samples[i]))
    }

    // Normalize if necessary, leave headroom
    if (maxAmplitude > 0.95) {
      const normalizer = 0.9 / maxAmplitude
      for (let i = 0; i < samples.length; i++) {
        samples[i] *= normalizer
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
    buffer.writeUInt16LE(1, (offset += 4))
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
