import * as fs from 'fs'
import { ALBUM_TRACKS } from '../config/tracks'
import { StateManager } from '../state/StateManager'
import { IterationManager } from './IterationManager'
import { TrackMetadata, AudioConfig } from '../types'

/**
 * Main orchestrator for the meditation album generation process
 * Coordinates iterative generation, LLM feedback, and state persistence
 */
export class MainGenerator {
  private audioConfig: AudioConfig
  private stateManager: StateManager
  private iterationManager: IterationManager
  private generatedDir = 'generated'

  constructor(audioConfig?: AudioConfig) {
    this.audioConfig = audioConfig || {
      sampleRate: parseInt(process.env.SAMPLE_RATE || '44100'),
      bitDepth: parseInt(process.env.BIT_DEPTH || '16'),
      channels: 1,
    }

    this.stateManager = new StateManager()
    this.iterationManager = new IterationManager(this.audioConfig, this.stateManager)
  }

  /**
   * Main entry point: generate the entire album with iterations
   */
  async generateAlbum(resume: boolean = false): Promise<void> {
    console.log('🎵 Meditation Album Generator with LLM Feedback')
    console.log('═════════════════════════════════════════════════\n')

    const state = this.stateManager.getState()

    // Check if resuming
    if (resume && state.generation_tasks.length > 0) {
      console.log(`📋 Resuming from previous state...`)
      console.log(
        `   Completed: ${state.completed_tasks.length} | Failed: ${state.failed_tasks.length}\n`
      )
    } else if (state.generation_tasks.length > 0 && !resume) {
      console.log(`ℹ️  State found from previous run.`)
      console.log(`   Use: npm run generate:resume\n`)
    }

    // Initialize generated directory
    if (!fs.existsSync(this.generatedDir)) {
      fs.mkdirSync(this.generatedDir, { recursive: true })
    }

    // Get pending tasks
    let pendingTracks = ALBUM_TRACKS

    if (resume && state.generation_tasks.length > 0) {
      // Filter out completed tracks
      const completedIds = new Set(state.completed_tasks)
      pendingTracks = ALBUM_TRACKS.filter((t) => !completedIds.has(t.id))
    } else if (!resume && state.generation_tasks.length === 0) {
      // Initialize state for fresh generation
      console.log('📚 Creating generation tasks...')
      ALBUM_TRACKS.forEach((track) => {
        this.stateManager.addGenerationTask({
          id: track.id,
          track,
          status: 'pending',
          retries: 0,
        })
      })
    }

    console.log(`🎹 Iterating on ${pendingTracks.length} track(s)...\n`)

    // Generate each track with iterations
    for (const track of pendingTracks) {
      try {
        console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        console.log(`${track.title} (${Math.floor(track.duration / 60)}m @ ${track.binaural_hz}Hz)`)
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

        this.stateManager.updateGenerationTask(track.id, {
          status: 'generating',
          started_at: new Date().toISOString(),
        })

        // Run iterative generation
        const result = await this.iterationManager.iterateTrack(track, 3)

        if (result.success) {
          console.log(`\n✅ ${track.title} completed successfully!`)
          console.log(`   Final Score: ${result.finalScore.overall}/10`)
          console.log(`   Iterations: ${result.iterations}`)
          console.log(`   File: ${result.bestFile}`)

          this.stateManager.updateGenerationTask(track.id, {
            status: 'completed',
            completed_at: new Date().toISOString(),
            generated_file: result.bestFile,
          })
        } else {
          console.log(`\n⚠️  ${track.title} completed but below target (${result.finalScore.overall}/10)`)
          console.log(`   Keeping best version after ${result.iterations} iterations`)
          console.log(`   File: ${result.bestFile}`)

          this.stateManager.updateGenerationTask(track.id, {
            status: 'completed',
            completed_at: new Date().toISOString(),
            generated_file: result.bestFile,
          })
        }
      } catch (error) {
        console.error(`\n❌ Error generating ${track.title}`)
        console.error(`   ${error instanceof Error ? error.message : String(error)}`)

        this.stateManager.updateGenerationTask(track.id, {
          status: 'failed',
          error: error instanceof Error ? error.message : String(error),
          retries: (state.generation_tasks.find((t) => t.id === track.id)?.retries || 0) + 1,
        })
      }
    }

    // Print summary
    this.printSummary()

    console.log('\n💡 Next steps:')
    console.log('   npm run status           - Check detailed status')
    console.log('   npm run publish          - Publish to GitHub')
    console.log('   npm run clean            - Reset everything\n')
  }

  /**
   * Print generation summary
   */
  private printSummary(): void {
    const state = this.stateManager.getState()

    console.log('\n═════════════════════════════════════════════════')
    console.log('📊 GENERATION SUMMARY')
    console.log('═════════════════════════════════════════════════')
    console.log(`Total tracks: ${state.metadata.total_tracks}`)
    console.log(`Generated: ${state.metadata.generated_count}`)
    console.log(`Failed: ${state.failed_tasks.length}`)
    console.log(`Total duration: ${Math.floor(state.metadata.total_duration / 60)}m`)
    console.log(`Generated at: ${new Date().toISOString()}`)

    // Show iteration details
    console.log('\n📈 Iteration Details:')
    const iterations = this.iterationManager.getAllIterations()
    for (const [trackId, records] of Object.entries(iterations)) {
      if (records.length > 0) {
        const lastRecord = records[records.length - 1]
        console.log(`\n  ${trackId}:`)
        console.log(`    Iterations: ${records.length}`)
        console.log(`    Final Score: ${lastRecord.score.overall}/10`)
        console.log(`    Calming: ${lastRecord.score.calming}/10`)
        console.log(`    Originality: ${lastRecord.score.originality}/10`)
        console.log(`    Uniqueness: ${lastRecord.score.uniqueness}/10`)
        console.log(`    Meditation Fit: ${lastRecord.score.meditation_fit}/10`)
      }
    }

    console.log('\n═════════════════════════════════════════════════\n')
  }
}
