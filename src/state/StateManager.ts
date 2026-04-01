import fs from 'fs'
import path from 'path'
import { TaskState, GenerationTask, PublishTask } from '../types'

const STATE_FILE = '.taskstate.json'

export class StateManager {
  private state: TaskState

  constructor() {
    this.state = this.loadState()
  }

  private loadState(): TaskState {
    if (fs.existsSync(STATE_FILE)) {
      const data = fs.readFileSync(STATE_FILE, 'utf-8')
      return JSON.parse(data)
    }

    // Create initial state
    return {
      version: '1.0.0',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      album_name: 'Meditation Soundscapes',
      album_description: 'Procedurally generated meditation and relaxation music',
      generation_tasks: [],
      publish_tasks: [],
      completed_tasks: [],
      failed_tasks: [],
      metadata: {
        total_duration: 0,
        total_tracks: 0,
        generated_count: 0,
        published_count: 0,
      },
    }
  }

  save(): void {
    this.state.updated_at = new Date().toISOString()
    fs.writeFileSync(STATE_FILE, JSON.stringify(this.state, null, 2))
  }

  addGenerationTask(task: GenerationTask): void {
    this.state.generation_tasks.push(task)
    this.state.metadata.total_tracks++
    this.state.metadata.total_duration += task.track.duration
    this.save()
  }

  updateGenerationTask(taskId: string, updates: Partial<GenerationTask>): void {
    const task = this.state.generation_tasks.find((t) => t.id === taskId)
    if (task) {
      Object.assign(task, updates)
      if (updates.status === 'completed') {
        if (!this.state.completed_tasks.includes(taskId)) {
          this.state.completed_tasks.push(taskId)
        }
        this.state.metadata.generated_count++
      } else if (updates.status === 'failed') {
        if (!this.state.failed_tasks.includes(taskId)) {
          this.state.failed_tasks.push(taskId)
        }
      }
      this.save()
    }
  }

  addPublishTask(task: PublishTask): void {
    this.state.publish_tasks.push(task)
    this.save()
  }

  updatePublishTask(taskId: string, updates: Partial<PublishTask>): void {
    const task = this.state.publish_tasks.find((t) => t.id === taskId)
    if (task) {
      Object.assign(task, updates)
      if (updates.status === 'published') {
        if (!this.state.completed_tasks.includes(taskId)) {
          this.state.completed_tasks.push(taskId)
        }
        this.state.metadata.published_count++
      }
      this.save()
    }
  }

  getState(): TaskState {
    return this.state
  }

  getPendingGenerationTasks(): GenerationTask[] {
    return this.state.generation_tasks.filter((t) => t.status === 'pending')
  }

  getPendingPublishTasks(): PublishTask[] {
    return this.state.publish_tasks.filter((t) => t.status === 'pending')
  }

  getCompletedTasks(): string[] {
    return this.state.completed_tasks
  }

  getFailedTasks(): string[] {
    return this.state.failed_tasks
  }

  setGitHubReleaseId(releaseId: string): void {
    this.state.github_release_id = releaseId
    this.save()
  }

  reset(): void {
    if (fs.existsSync(STATE_FILE)) {
      fs.unlinkSync(STATE_FILE)
    }
    this.state = this.loadState()
  }
}
