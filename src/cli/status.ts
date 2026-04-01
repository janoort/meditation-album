import { StateManager } from '../state/StateManager'
import * as fs from 'fs'

function main() {
  const stateManager = new StateManager()
  const state = stateManager.getState()

  console.log('\n🎵 Meditation Album Generator - Status')
  console.log('=====================================\n')

  console.log(`📁 Album: ${state.album_name}`)
  console.log(`📝 Description: ${state.album_description}\n`)

  console.log('📊 Progress:')
  console.log(`   Total Tracks: ${state.metadata.total_tracks}`)
  console.log(`   Generated: ${state.metadata.generated_count}`)
  console.log(`   Published: ${state.metadata.published_count}`)
  console.log(`   Failed: ${state.failed_tasks.length}`)
  console.log(`   Total Duration: ${Math.floor(state.metadata.total_duration / 60)}m\n`)

  if (state.generation_tasks.length > 0) {
    console.log('🎵 Generation Tasks:')
    state.generation_tasks.forEach((task) => {
      const statusIcon =
        task.status === 'completed'
          ? '✅'
          : task.status === 'failed'
            ? '❌'
            : task.status === 'generating'
              ? '⏳'
              : '⏱️'

      const duration = Math.floor(task.track.duration / 60)
      const fileExists =
        task.generated_file && fs.existsSync(task.generated_file) ? '📄' : '  '

      console.log(
        `   ${statusIcon} ${task.track.title} (${duration}m) - ${task.status} ${fileExists}`
      )
    })
  }

  if (state.publish_tasks.length > 0) {
    console.log('\n📤 Publishing Tasks:')
    state.publish_tasks.forEach((task) => {
      const statusIcon =
        task.status === 'published'
          ? '✅'
          : task.status === 'failed'
            ? '❌'
            : '⏳'
      console.log(`   ${statusIcon} Track ${task.track_id} - ${task.status}`)
    })
  }

  console.log(`\n⏰ Last Updated: ${state.updated_at}`)
  console.log()
}

main()
