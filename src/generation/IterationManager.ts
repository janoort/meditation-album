import * as fs from 'fs'
import * as path from 'path'
import { TrackMetadata, AudioConfig } from '../types'
import {
  GenerationParams,
  TrackIterationRecord,
  VibeScore,
  ClaudeVibeFeedback,
} from '../llm/ClaudeVibeFeedback'
import { ToneBasedSynthesis } from '../audio/ToneBasedSynthesis'
import { StateManager } from '../state/StateManager'

/**
 * Manages the iterative generation process for tracks
 * - Generates track with parameters
 * - Gets LLM feedback
 * - Iterates parameters until score >= 8.5 or max iterations
 */
export class IterationManager {
  private feedback: ClaudeVibeFeedback
  private synthesis: ToneBasedSynthesis
  private stateManager: StateManager
  private iterationRecords: Map<string, TrackIterationRecord[]> = new Map()
  private generatedDir = 'generated'

  constructor(audioConfig: AudioConfig, stateManager: StateManager) {
    this.feedback = new ClaudeVibeFeedback()
    this.synthesis = new ToneBasedSynthesis(audioConfig)
    this.stateManager = stateManager
    this.loadIterationRecords()
  }

  /**
   * Get default parameters for a track
   */
  getDefaultParams(track: TrackMetadata): GenerationParams {
    const paramMap: Record<string, GenerationParams> = {
      'morning-awakening': {
        binauralHz: 5,
        carrierHz: 180,
        padFreq: 0.4,
        textureIntensity: 0.3,
        reverbAmount: 0.4,
        envelopeShape: 'gentle',
        layerCount: 3,
      },
      'deep-focus': {
        binauralHz: 40,
        carrierHz: 200,
        padFreq: 0.6,
        textureIntensity: 0.5,
        reverbAmount: 0.5,
        envelopeShape: 'moderate',
        layerCount: 4,
      },
      'evening-rest': {
        binauralHz: 2,
        carrierHz: 120,
        padFreq: 0.3,
        textureIntensity: 0.2,
        reverbAmount: 0.6,
        envelopeShape: 'gentle',
        layerCount: 3,
      },
    }

    return (
      paramMap[track.id] || {
        binauralHz: 10,
        carrierHz: 200,
        padFreq: 0.5,
        textureIntensity: 0.4,
        reverbAmount: 0.5,
        envelopeShape: 'moderate',
        layerCount: 3,
      }
    )
  }

  /**
   * Iteratively generate and refine a track
   * Stops when score >= 8.5 or maxIterations reached
   */
  async iterateTrack(
    track: TrackMetadata,
    maxIterations: number = 3
  ): Promise<{
    success: boolean
    finalScore: VibeScore
    iterations: number
    bestFile: string
  }> {
    console.log(`\n🎵 Starting iteration for ${track.title}...`)

    let currentParams = this.getDefaultParams(track)
    let bestScore: VibeScore | null = null
    let bestFile: string | null = null
    let iteration = 0

    // Ensure generated directory exists
    if (!fs.existsSync(this.generatedDir)) {
      fs.mkdirSync(this.generatedDir, { recursive: true })
    }

    for (iteration = 1; iteration <= maxIterations; iteration++) {
      console.log(`\n  📍 Iteration ${iteration}/${maxIterations}`)

      // Generate track with current parameters
      const fileName = `${track.id}-iter${iteration}.wav`
      const outputPath = path.join(this.generatedDir, fileName)

      try {
        await this.synthesis.generateTrack(track, currentParams, outputPath)
        console.log(`     ✓ Generated: ${outputPath}`)

        // Get feedback from LLM
        const score = await this.feedback.getVibeFeedback(track, iteration, currentParams, outputPath)
        console.log(`\n${this.feedback.formatScoreForDisplay(score)}`)

        // Record this iteration
        const record: TrackIterationRecord = {
          trackId: track.id,
          iteration,
          params: currentParams,
          score,
          filePath: outputPath,
        }
        this.recordIteration(record)

        // Check if we've met the target
        if (score.overall >= 8.5) {
          console.log(`\n✅ TARGET MET! Score ${score.overall}/10`)
          bestScore = score
          bestFile = outputPath
          break
        }

        // Save as best if it's the best so far
        if (!bestScore || score.overall > bestScore.overall) {
          bestScore = score
          bestFile = outputPath
        }

        // Suggest parameter adjustments for next iteration
        if (iteration < maxIterations) {
          const adjustments = this.feedback.suggestParamAdjustments(score, currentParams)
          currentParams = { ...currentParams, ...adjustments }
          console.log(`\n  🔧 Adjusting parameters for next iteration...`)
        }
      } catch (error) {
        console.error(`     ❌ Error: ${error instanceof Error ? error.message : String(error)}`)
        continue
      }
    }

    // Clean up intermediate files, keep best
    this.cleanupIterationFiles(track.id, bestFile)

    if (!bestScore || !bestFile) {
      return {
        success: false,
        finalScore: {
          calming: 0,
          originality: 0,
          uniqueness: 0,
          meditation_fit: 0,
          overall: 0,
          strengths: [],
          weaknesses: ['Generation failed'],
          feedback: 'Generation failed',
          iteration: 0,
          timestamp: new Date().toISOString(),
        },
        iterations: iteration,
        bestFile: '',
      }
    }

    // Rename best file to final name
    const finalPath = path.join(this.generatedDir, `${track.id}-final.wav`)
    fs.copyFileSync(bestFile, finalPath)

    return {
      success: bestScore.overall >= 8.5,
      finalScore: bestScore,
      iterations: iteration,
      bestFile: finalPath,
    }
  }

  /**
   * Record an iteration for later analysis
   */
  private recordIteration(record: TrackIterationRecord): void {
    if (!this.iterationRecords.has(record.trackId)) {
      this.iterationRecords.set(record.trackId, [])
    }
    this.iterationRecords.get(record.trackId)!.push(record)
    this.saveIterationRecords()
  }

  /**
   * Save iteration records to JSON
   */
  private saveIterationRecords(): void {
    const records: Record<string, TrackIterationRecord[]> = {}
    for (const [trackId, items] of this.iterationRecords) {
      records[trackId] = items
    }

    const recordPath = path.join(this.generatedDir, '.iteration-records.json')
    fs.writeFileSync(recordPath, JSON.stringify(records, null, 2))
  }

  /**
   * Load iteration records from disk if they exist
   */
  private loadIterationRecords(): void {
    const recordPath = path.join(this.generatedDir, '.iteration-records.json')
    if (fs.existsSync(recordPath)) {
      const data = JSON.parse(fs.readFileSync(recordPath, 'utf-8'))
      for (const [trackId, items] of Object.entries(data)) {
        this.iterationRecords.set(trackId, items as TrackIterationRecord[])
      }
    }
  }

  /**
   * Clean up intermediate files from iterations, keep only the best
   */
  private cleanupIterationFiles(trackId: string, bestFile: string | null): void {
    const pattern = new RegExp(`^${trackId}-iter\\d+\\.wav$`)

    const files = fs.readdirSync(this.generatedDir)
    for (const file of files) {
      if (pattern.test(file)) {
        const filePath = path.join(this.generatedDir, file)
        if (filePath !== bestFile) {
          fs.unlinkSync(filePath)
          console.log(`     🗑️  Cleaned up: ${file}`)
        }
      }
    }
  }

  /**
   * Get iteration history for a track
   */
  getIterationHistory(trackId: string): TrackIterationRecord[] {
    return this.iterationRecords.get(trackId) || []
  }

  /**
   * Get all iterations
   */
  getAllIterations(): Record<string, TrackIterationRecord[]> {
    const result: Record<string, TrackIterationRecord[]> = {}
    for (const [trackId, records] of this.iterationRecords) {
      result[trackId] = records
    }
    return result
  }
}
