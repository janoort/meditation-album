import { TrackMetadata } from '../types'

export const ALBUM_TRACKS: TrackMetadata[] = [
  {
    id: 'morning-awakening',
    title: 'Morning Awakening',
    description:
      'A gentle introduction to your day with subtle binaural beats and light ambient textures. Perfect for morning meditation and mindfulness.',
    duration: 8 * 60, // 8 minutes in seconds
    keywords: ['morning', 'awakening', 'gentle', 'binaural', 'light'],
    binaural_hz: 5,
  },
  {
    id: 'deep-focus',
    title: 'Deep Focus',
    description:
      'Immersive soundscape with 40Hz binaural beats combined with nature-inspired ambient layers. Ideal for deep work and concentration.',
    duration: 12 * 60, // 12 minutes
    keywords: ['focus', 'work', 'concentration', 'binaural', 'ambient', 'nature'],
    binaural_hz: 40,
  },
  {
    id: 'evening-rest',
    title: 'Evening Rest',
    description:
      'A soothing composition with low-frequency binaural beats and warm, enveloping pad sounds. Perfect for winding down before sleep.',
    duration: 10 * 60, // 10 minutes
    keywords: ['evening', 'sleep', 'rest', 'relaxation', 'binaural', 'warm'],
    binaural_hz: 2,
  },
]
