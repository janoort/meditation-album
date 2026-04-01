import path from 'path'
import { StateManager } from './state/StateManager'
import { AudioGenerator } from './audio/AudioGenerator'
import { ALBUM_TRACKS } from './config/tracks'
import { GenerationTask } from './types'
import * as fs from 'fs'

const GENERATED_DIR = 'generated'

async function main() {
  const args = process.argv.slice(2)
  const resume = args.includes('--resume')

  console.log('🎵 Meditation Album Generator')
  console.log('================================\n')

  const stateManager = new StateManager()
  const state = stateManager.getState()

  // Check if we're resuming
  if (resume && state.generation_tasks.length > 0) {
    console.log(`📋 Resuming from previous state...`)
    console.log(
      `   Completed: ${state.completed_tasks.length} | Failed: ${state.failed_tasks.length}\n`
    )
  } else if (state.generation_tasks.length > 0 && !resume) {
    console.log(`📋 State found from previous run. Use --resume to continue, or starting fresh...\n`)
  }

  // Initialize audio generator
  const audioConfig = {
    sampleRate: parseInt(process.env.SAMPLE_RATE || '44100'),
    bitDepth: parseInt(process.env.BIT_DEPTH || '16'),
    channels: 1,
  }

  const audioGenerator = new AudioGenerator(audioConfig)

  // Ensure generated directory exists
  if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true })
  }

  // Get pending tasks
  let pendingTasks = stateManager.getPendingGenerationTasks()

  // If no pending tasks and not resuming, create them from album tracks
  if (pendingTasks.length === 0 && !resume) {
    console.log('📚 Creating generation tasks for all tracks...')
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

  // Generate each track
  for (const task of pendingTasks) {
    try {
      console.log(`[${task.track.id}] Starting generation...`)
      stateManager.updateGenerationTask(task.id, {
        status: 'generating',
        started_at: new Date().toISOString(),
      })

      const outputPath = path.join(GENERATED_DIR, `${task.track.id}.wav`)

      // Generate audio
      await audioGenerator.generateTrack(task.track, outputPath)

      // Mark as complete
      stateManager.updateGenerationTask(task.id, {
        status: 'completed',
        completed_at: new Date().toISOString(),
        generated_file: outputPath,
      })

      console.log(`✅ ${task.track.title} (${Math.floor(task.track.duration / 60)}m)`)
    } catch (error) {
      console.error(`❌ Failed to generate ${task.track.title}`)
      stateManager.updateGenerationTask(task.id, {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
        retries: task.retries + 1,
      })
    }
  }

  console.log()
  printSummary(stateManager)

  console.log('\n💡 Next steps:')
  console.log('   npm run status           - Check current state')
  console.log('   npm run generate:resume  - Resume if interrupted')
  console.log('   npm run clean            - Reset everything\n')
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
