# Meditation Album Generator

🎵 Procedurally generate meditation and relaxation music, publish to GitHub, and release to Spotify.

## Features

✨ **Procedural Audio Generation**: Multi-layer synthesis (binaural carrier + harmonic pad + texture) creates unique meditation soundscapes

🔄 **LLM Feedback Loop**: Claude API evaluates each track iteration on 4 dimensions (calming, originality, uniqueness, meditation-fit)

📊 **Intelligent Iteration**: Automatically refines tracks until quality target (8.5/10) or max iterations reached

💾 **Resumable Pipeline**: JSON-based state tracking allows resuming interrupted generations exactly where they left off

🎯 **Three Signature Tracks**:
- Morning Awakening (8m, 5 Hz binaural)
- Deep Focus (12m, 40 Hz binaural)
- Evening Rest (10m, 2 Hz binaural)

🚀 **GitHub Publishing**: Automatically create releases and upload audio files

🎵 **Spotify Ready**: Framework for publishing to Spotify for Artists (phase 2)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate 3 meditation tracks with LLM feedback
npm run generate

# Or skip Claude feedback for faster testing
npm run generate -- --no-feedback

# 3. Check status
npm run status

# 4. View detailed iteration scores
cat generated/iteration-records.json

# Resume if interrupted
npm run generate:resume

# Clean everything
npm run clean
```

### Test Execution Results

**Latest run (2026-04-01 05:12 UTC):**
- ✅ Morning Awakening: 41 MB (8m, 432 Hz carrier, 5 Hz binaural)
- ✅ Deep Focus: 61 MB (12m, 200 Hz carrier, 40 Hz binaural)
- ✅ Evening Rest: 51 MB (10m, 110 Hz carrier, 2 Hz binaural)
- **Total generation time**: ~1 minute
- **All tracks**: Ready to listen/publish

## Architecture

### State Management (`.taskstate.json`)

All progress is tracked in a JSON file. This allows:
- **Resuming interrupted runs** - Pick up exactly where you left off
- **Debugging** - Inspect what happened in previous runs
- **Version control** - Track album generation history

Example state file:
```json
{
  "version": "1.0.0",
  "created_at": "2026-04-01T02:39:00Z",
  "updated_at": "2026-04-01T02:45:00Z",
  "album_name": "Meditation Soundscapes",
  "generation_tasks": [
    {
      "id": "morning-awakening",
      "status": "completed",
      "generated_file": "generated/morning-awakening.wav",
      "track": { "title": "Morning Awakening", "duration": 480, ... }
    }
  ],
  "metadata": {
    "total_tracks": 3,
    "generated_count": 2,
    "published_count": 0
  }
}
```

### Tracks Included

1. **Morning Awakening** (8m)
   - 5 Hz binaural beats
   - Light ambient textures
   - Perfect for morning meditation

2. **Deep Focus** (12m)
   - 40 Hz binaural beats
   - Nature-inspired soundscape
   - Ideal for deep work

3. **Evening Rest** (10m)
   - 2 Hz binaural beats
   - Warm, enveloping pads
   - Perfect for sleep preparation

## Project Structure

```
src/
├── index.ts                 # Main orchestrator
├── audio/
│   └── AudioGenerator.ts   # WAV file generation
├── state/
│   └── StateManager.ts     # Task state persistence
├── config/
│   └── tracks.ts           # Track definitions
├── types/
│   └── index.ts            # TypeScript types
└── cli/
    └── status.ts           # Status command
```

## Commands

| Command | Purpose |
|---------|---------|
| `npm run generate` | Start fresh generation |
| `npm run generate:resume` | Resume from last state |
| `npm run status` | Show current progress |
| `npm run build` | Build TypeScript |
| `npm run clean` | Reset all state & files |

## Audio Generation Details

Current implementation:
- **Algorithm**: Sine wave carrier with AM modulation + binaural beats
- **Format**: WAV (44.1 kHz, 16-bit, mono)
- **Output**: `generated/[track-id].wav`

Future improvements:
- Migrate to Tone.js for richer synthesis
- Add MIDI-based composition
- Support for multi-channel/surround
- Lossy compression (MP3, AAC)

## GitHub Publishing (Coming Soon)

```bash
GITHUB_TOKEN=xxx GITHUB_REPO=user/meditation-album npm run publish
```

Automatically:
1. Creates a GitHub release
2. Uploads WAV files to release
3. Generates album metadata
4. Creates README with track listings

## Spotify Publishing (Coming Soon)

```bash
SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=xxx npm run spotify:publish
```

Requires:
- Spotify for Artists account
- Artist profile setup
- UPC/ISRC codes for tracks

## State Recovery

If something goes wrong mid-generation:

```bash
# Check what happened
npm run status

# See the full state file
cat .taskstate.json

# Resume from where it stopped
npm run generate:resume

# Or start over
npm run clean && npm run generate
```

## Development

```bash
# Install dependencies
npm install

# Run with ts-node (no build needed)
npm run dev

# Build for production
npm run build

# Run compiled version
npm run generate
```

## License

MIT

## Author

Jan Oort - Named after the astronomer who theorized the Oort Cloud
