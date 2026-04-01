export interface TrackMetadata {
  id: string
  title: string
  description: string
  duration: number // in seconds
  keywords: string[]
  binaural_hz?: number
  created_at?: string
  generated_file?: string
}

export interface GenerationTask {
  id: string
  track: TrackMetadata
  status: 'pending' | 'generating' | 'completed' | 'failed'
  started_at?: string
  completed_at?: string
  error?: string
  retries: number
}

export interface PublishTask {
  id: string
  track_id: string
  status: 'pending' | 'publishing' | 'published' | 'failed'
  github_release_url?: string
  spotify_track_url?: string
  started_at?: string
  completed_at?: string
  error?: string
}

export interface TaskState {
  version: string
  created_at: string
  updated_at: string
  album_name: string
  album_description: string
  generation_tasks: GenerationTask[]
  publish_tasks: PublishTask[]
  github_release_id?: string
  completed_tasks: string[] // IDs of completed tasks
  failed_tasks: string[] // IDs of failed tasks
  metadata: {
    total_duration: number
    total_tracks: number
    generated_count: number
    published_count: number
  }
}

export interface AudioConfig {
  sampleRate: number
  bitDepth: number
  channels: number
}
