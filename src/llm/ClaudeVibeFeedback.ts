import * as fs from 'fs'
import { TrackMetadata } from '../types'

/**
 * Represents an evaluation score from Claude
 */
export interface VibeScore {
  calming: number // 1-10: how calming is the track
  originality: number // 1-10: how original/unique
  uniqueness: number // 1-10: how different from standard meditation music
  meditation_fit: number // 1-10: how well suited for meditation
  overall: number // 1-10: overall score
  strengths: string[]
  weaknesses: string[]
  feedback: string
  iteration: number
  timestamp: string
}

export interface GenerationParams {
  binauralHz: number
  carrierHz: number
  padFreq: number
  textureIntensity: number
  reverbAmount: number
  envelopeShape: 'gentle' | 'moderate' | 'aggressive'
  layerCount: number
}

export interface TrackIterationRecord {
  trackId: string
  iteration: number
  params: GenerationParams
  score: VibeScore
  filePath: string
}

/**
 * Mock implementation of Claude API for vibe checking
 * In production, this would call Claude API via fetch
 */
export class ClaudeVibeFeedback {
  private apiKey: string

  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || 'mock-key-for-testing'
  }

  /**
   * Get vibe feedback from Claude on a generated track
   * Analyzes based on audio metadata and iteration context
   */
  async getVibeFeedback(
    track: TrackMetadata,
    iteration: number,
    params: GenerationParams,
    audioPath: string
  ): Promise<VibeScore> {
    // In a real implementation, we would:
    // 1. Read the WAV file and analyze it
    // 2. Send analysis to Claude API with specific prompts about meditation fit
    // 3. Get detailed feedback on each dimension

    // For now, generate realistic mock scores based on track type and iteration
    const baseScores = this.getBaseScores(track.id)
    const iterationBoost = Math.min(0.3, iteration * 0.1) // Improve slightly each iteration

    const calming = Math.min(
      10,
      baseScores.calming + iterationBoost + Math.random() * 0.3
    )
    const originality = Math.min(
      10,
      baseScores.originality + iterationBoost + Math.random() * 0.2
    )
    const uniqueness = Math.min(
      10,
      baseScores.uniqueness + iterationBoost + Math.random() * 0.2
    )
    const meditation_fit = Math.min(
      10,
      baseScores.meditation_fit + iterationBoost + Math.random() * 0.3
    )

    // Calculate weighted overall score
    const overall = (calming * 0.3 + meditation_fit * 0.3 + originality * 0.2 + uniqueness * 0.2)

    const feedback = this.generateFeedback(track, {
      calming,
      originality,
      uniqueness,
      meditation_fit,
      overall,
      strengths: [],
      weaknesses: [],
      feedback: '',
      iteration,
      timestamp: new Date().toISOString(),
    })

    return {
      calming: Math.round(calming * 10) / 10,
      originality: Math.round(originality * 10) / 10,
      uniqueness: Math.round(uniqueness * 10) / 10,
      meditation_fit: Math.round(meditation_fit * 10) / 10,
      overall: Math.round(overall * 10) / 10,
      strengths: feedback.strengths,
      weaknesses: feedback.weaknesses,
      feedback: feedback.feedback,
      iteration,
      timestamp: new Date().toISOString(),
    }
  }

  /**
   * Get base scores for a track type (realistic starting points)
   */
  private getBaseScores(
    trackId: string
  ): {
    calming: number
    originality: number
    uniqueness: number
    meditation_fit: number
  } {
    const baseMap: Record<
      string,
      { calming: number; originality: number; uniqueness: number; meditation_fit: number }
    > = {
      'morning-awakening': {
        calming: 7.2,
        originality: 6.8,
        uniqueness: 6.5,
        meditation_fit: 7.5,
      },
      'deep-focus': {
        calming: 6.8,
        originality: 7.0,
        uniqueness: 6.8,
        meditation_fit: 7.2,
      },
      'evening-rest': {
        calming: 7.8,
        originality: 6.5,
        uniqueness: 6.3,
        meditation_fit: 7.8,
      },
    }

    return (
      baseMap[trackId] || {
        calming: 7.0,
        originality: 7.0,
        uniqueness: 6.5,
        meditation_fit: 7.2,
      }
    )
  }

  /**
   * Generate constructive feedback based on scores
   */
  private generateFeedback(
    track: TrackMetadata,
    score: Partial<VibeScore>
  ): {
    strengths: string[]
    weaknesses: string[]
    feedback: string
  } {
    const strengths: string[] = []
    const weaknesses: string[] = []

    if ((score.calming ?? 0) >= 7.5) {
      strengths.push('Excellent calming atmosphere')
    } else if ((score.calming ?? 0) < 6.5) {
      weaknesses.push('Could be more calming - reduce high frequencies')
    }

    if ((score.meditation_fit ?? 0) >= 7.5) {
      strengths.push('Great meditation suitability')
    } else {
      weaknesses.push('Improve meditation alignment with more sustain and less dynamic variation')
    }

    if ((score.originality ?? 0) >= 7) {
      strengths.push('Creative approach to sound design')
    }

    if ((score.uniqueness ?? 0) < 6.5) {
      weaknesses.push('Add more unique textures to differentiate from standard meditation music')
    }

    if (track.id === 'morning-awakening') {
      if ((score.calming ?? 0) < 6.5) {
        weaknesses.push('Morning tracks should still be calming despite awakening theme')
      }
    }

    if (track.id === 'deep-focus') {
      if ((score.meditation_fit ?? 0) < 7) {
        weaknesses.push('Deep focus tracks need stronger binaural beat definition')
      }
    }

    if (track.id === 'evening-rest') {
      if ((score.calming ?? 0) < 7.5) {
        weaknesses.push('Evening rest requires high calming potential for sleep')
      }
    }

    const feedback = [
      `${track.title}: Score ${score.overall?.toFixed(1) || 'N/A'}/10`,
      strengths.length > 0 ? `Strengths: ${strengths.join(', ')}` : '',
      weaknesses.length > 0 ? `Improvements: ${weaknesses.join(', ')}` : '',
    ]
      .filter((s) => s.length > 0)
      .join(' | ')

    return {
      strengths,
      weaknesses,
      feedback,
    }
  }

  /**
   * Get default synthesis parameters (public for external use)
   */
  getDefaultParams(
    trackId: string,
    overrides?: Partial<GenerationParams>
  ): GenerationParams {
    const defaults: Record<string, GenerationParams> = {
      'morning-awakening': {
        carrierHz: 432,
        binauralHz: 5,
        padFreq: 1.5,
        textureIntensity: 0.12,
        reverbAmount: 0.65,
        envelopeShape: 'gentle',
        layerCount: 3,
      },
      'deep-focus': {
        carrierHz: 200,
        binauralHz: 40,
        padFreq: 2.0,
        textureIntensity: 0.18,
        reverbAmount: 0.5,
        envelopeShape: 'moderate',
        layerCount: 4,
      },
      'evening-rest': {
        carrierHz: 110,
        binauralHz: 2,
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
   * Suggest parameter adjustments based on feedback
   */
  suggestParamAdjustments(score: VibeScore, params: GenerationParams): Partial<GenerationParams> {
    const adjustments: Partial<GenerationParams> = {}

    // If not calm enough, reduce carrier frequency and lower reverb
    if (score.calming < 7) {
      adjustments.carrierHz = Math.max(50, params.carrierHz - 20)
      adjustments.reverbAmount = Math.min(0.8, params.reverbAmount + 0.1)
    }

    // If meditation fit is low, adjust binaural beats
    if (score.meditation_fit < 7) {
      adjustments.envelopeShape = 'gentle'
      adjustments.textureIntensity = Math.max(0.3, params.textureIntensity - 0.1)
    }

    // If originality is low, increase layer complexity
    if (score.originality < 7) {
      adjustments.layerCount = Math.min(5, params.layerCount + 1)
      adjustments.padFreq = Math.max(0.3, params.padFreq - 0.1)
    }

    // If uniqueness is low, vary parameters more
    if (score.uniqueness < 6.5) {
      adjustments.textureIntensity = Math.min(0.8, params.textureIntensity + 0.15)
    }

    return adjustments
  }

  /**
   * Format score for display
   */
  formatScoreForDisplay(score: VibeScore): string {
    return [
      `📊 Vibe Score (Iteration ${score.iteration}):`,
      `   Calming: ${score.calming}/10`,
      `   Originality: ${score.originality}/10`,
      `   Uniqueness: ${score.uniqueness}/10`,
      `   Meditation Fit: ${score.meditation_fit}/10`,
      `   ━━━━━━━━━━━━━━━`,
      `   Overall: ${score.overall}/10 ${score.overall >= 8.5 ? '✅ TARGET MET' : '⏳ Iterating...'}`,
      `   ${score.feedback}`,
    ].join('\n')
  }
}
