import path from 'path'
import { StateManager } from './state/StateManager'
import { SynthesisEngine } from './audio/SynthesisEngine'
import { ClaudeVibeFeedback, TrackIterationRecord } from './llm/ClaudeVibeFeedback'
import { ALBUM_TRACKS } from './config/tracks'
import { GenerationTask } from './types'
import * as fs from 'fs'

const GENERATED_DIR = 'generated'
const MAX_ITERATIONS_PER_TRACK = 3
const TARGET_SCORE = 8.5

async function main() {
  const args = process.argv.slice(2)
  const resume = args.includes('--resume')
  const skipFeedback = args.includes('--no-feedback') // For faster testing

  console.log('🎵 Meditation Album Generator with LLM Feedback')
  console.log('==============================================\n')

  const stateManager = new StateManager()
  const state = stateManager.getState()

  // Check if we're resuming
  if (resume && state.generation_tasks.length > 0) {
    console.log(`📋 Resuming from previous state...`)
    console.log(
      `   Completed: ${state.completed_tasks.length} | Failed: ${state.failed_tasks.length}\n`
    )
  } else if (state.generation_tasks.length > 0 && !resume) {
    console.log(
      `📋 Found state from previous run. Use --resume to continue, starting fresh...\n`
    )
    stateManager.reset()
  }

  // Initialize engines
  const audioConfig = {
    sampleRate: parseInt(process.env.SAMPLE_RATE || '44100'),
    bitDepth: parseInt(process.env.BIT_DEPTH || '16'),
    channels: 1,
  }

  const synthesisEngine = new SynthesisEngine(audioConfig)
  const vibeFeedback = new ClaudeVibeFeedback()

  // Ensure output directory exists
  if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true })
  }

  // Get pending tasks
  let pendingTasks = stateManager.getPendingGenerationTasks()

  // If no pending tasks and not resuming, create them
  if (pendingTasks.length === 0 && !resume) {
    console.log('📚 Creating generation tasks for all tracks...\n')
    ALBUM_TRACKS.forEach((track) => {
      const task: GenerationTask = {
        id: track.id,
        track,
        status: 'pending',
        retries: 0,
      }
      stateManager.addGenerationTask(task)
    })
    pendingTasks = stateManager.getPendingGenerationTasks()
  }

  if (pendingTasks.length === 0) {
    console.log('✅ No pending generation tasks. Album generation complete!')
    printSummary(stateManager)
    return
  }

  console.log(`\n🎹 Generating ${pendingTasks.length} track(s)...\n`)
  console.log(
    `Target quality: ${TARGET_SCORE}/10 (max ${MAX_ITERATIONS_PER_TRACK} iterations per track)\n`
  )

  // Track iteration history for reporting
  const iterationRecords: TrackIterationRecord[] = []

  // Generate each track
  for (const task of pendingTasks) {
    try {
      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
      console.log(`🎵 ${task.track.title} (${Math.floor(task.track.duration / 60)}m)`)
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`)

      stateManager.updateGenerationTask(task.id, {
        status: 'generating',
        started_at: new Date().toISOString(),
      })

      let score = null
      let bestScore = 0
      let bestFile = ''
      let iteration = 0

      // Iterative generation with feedback
      while (iteration < MAX_ITERATIONS_PER_TRACK) {
        iteration++
        console.log(`   Iteration ${iteration}/${MAX_ITERATIONS_PER_TRACK}...`)

        const outputPath = path.join(GENERATED_DIR, `${task.track.id}-iter-${iteration}.wav`)

        // Generate audio
        await synthesisEngine.generateTrack(task.track, outputPath)

        // Get feedback (unless skipped for testing)
        if (!skipFeedback) {
          score = await vibeFeedback.getVibeFeedback(
            task.track,
            iteration,
            {
              binauralHz: task.track.binaural_hz || 10,
              carrierHz: 200,
              padFreq: 1.5,
              textureIntensity: 0.15,
              reverbAmount: 0.65,
              envelopeShape: 'gentle',
              layerCount: 3,
            },
            outputPath
          )
          console.log(`\n${vibeFeedback.formatScoreForDisplay(score)}\n`)

          iterationRecords.push({
            trackId: task.track.id,
            iteration,
            params: {
              binauralHz: task.track.binaural_hz || 10,
              carrierHz: 200,
              padFreq: 1.5,
              textureIntensity: 0.15,
              reverbAmount: 0.65,
              envelopeShape: 'gentle',
              layerCount: 3,
            },
            score,
            filePath: outputPath,
          })

          if (score.overall > bestScore) {
            bestScore = score.overall
            bestFile = outputPath
          }

          // Check if we met target
          if (score.overall >= TARGET_SCORE) {
            console.log(`✅ Target score reached! Stopping iterations.\n`)
            break
          }

          // Suggest improvements for next iteration
          if (iteration < MAX_ITERATIONS_PER_TRACK) {
            const adjustments = vibeFeedback.suggestParamAdjustments(score, {
              binauralHz: task.track.binaural_hz || 10,
              carrierHz: 200,
              padFreq: 1.5,
              textureIntensity: 0.15,
              reverbAmount: 0.65,
              envelopeShape: 'gentle',
              layerCount: 3,
            })
            console.log(`💡 Suggested adjustments for next iteration:`)
            console.log(`   ${JSON.stringify(adjustments).substring(0, 100)}...\n`)
          }
        } else {
          bestFile = outputPath
          bestScore = 8.0 // Assume good score in test mode
        }
      }

      // Mark as complete with best file
      stateManager.updateGenerationTask(task.id, {
        status: 'completed',
        completed_at: new Date().toISOString(),
        generated_file: bestFile,
      })

      console.log(
        `✅ ${task.track.title} complete | Score: ${bestScore.toFixed(1)}/10 | File: ${path.basename(bestFile)}\n`
      )
    } catch (error) {
      console.error(`\n❌ Failed to generate ${task.track.title}`)
      console.error(`Error: ${error instanceof Error ? error.message : String(error)}\n`)

      stateManager.updateGenerationTask(task.id, {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
        retries: task.retries + 1,
      })
    }
  }

  // Save iteration records
  if (iterationRecords.length > 0) {
    const recordPath = path.join(GENERATED_DIR, 'iteration-records.json')
    fs.writeFileSync(recordPath, JSON.stringify(iterationRecords, null, 2))
    console.log(`📊 Iteration records saved to: ${recordPath}\n`)
  }

  printSummary(stateManager)

  console.log('\n💡 Next steps:')
  console.log('   npm run status           - Check current state')
  console.log('   npm run generate:resume  - Resume if interrupted')
  console.log('   npm run clean            - Reset everything')
  console.log('   cat generated/iteration-records.json - View detailed scores\n')
}

function printSummary(stateManager: StateManager) {
  const state = stateManager.getState()
  console.log('\n📊 Summary:')
  console.log(`   Total tracks: ${state.metadata.total_tracks}`)
  console.log(`   Generated: ${state.metadata.generated_count}`)
  console.log(`   Published: ${state.metadata.published_count}`)
  console.log(`   Failed: ${state.failed_tasks.length}`)
  console.log(`   Total duration: ${Math.floor(state.metadata.total_duration / 60)}m`)
}

main().catch(console.error)
