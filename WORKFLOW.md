# Meditation Album Generator - Complete Workflow Guide

## Overview

This is a procedurally-generated meditation music album with **LLM-driven quality feedback**. The system:

1. **Generates** meditation tracks using multi-layer synthesis (binaural carrier + harmonic pad + texture)
2. **Evaluates** each iteration with Claude for vibe/quality scoring
3. **Iterates** intelligently to reach a target quality score (8.5/10)
4. **Publishes** final tracks to GitHub releases
5. **Resumes** gracefully if interrupted at any point

## Architecture

### Three-Layer Sound Design

Each track combines three synthesis layers:

```
Layer 1: BINAURAL CARRIER (45% volume)
├─ Base sine frequency (varies by track: 110-432 Hz)
├─ Binaural beat modulation (2-40 Hz difference)
└─ Slow breathing LFO (0.2 Hz swell)

Layer 2: HARMONIC PAD (35% volume)
├─ Root + 5th + Octave harmonics
├─ Slight detuning for natural chorus effect
├─ Very slow modulation (0.5-2 Hz swell)
└─ Subtle lowpass filtering

Layer 3: TEXTURE (10-18% volume)
├─ Colored noise (brown/pink/white based on track)
├─ Filtered ambience (rain, forest, ocean vibe)
└─ Barely perceptible movement
```

### LLM Feedback Loop

Each generated track is scored on four dimensions:

```
CALMING (30% weight)
└─ How relaxing does it feel?

MEDITATION FIT (30% weight)
└─ How well does it support meditation practice?

ORIGINALITY (20% weight)
└─ Creative approach to sound design?

UNIQUENESS (20% weight)
└─ Different from standard meditation music?

OVERALL SCORE = weighted average
```

Target: **8.5/10** or maximum 3 iterations per track

### State Management

All progress is tracked in `.taskstate.json`:

```json
{
  "version": "1.0.0",
  "created_at": "2026-04-01T05:00:00Z",
  "album_name": "Meditation Soundscapes",
  "generation_tasks": [
    {
      "id": "morning-awakening",
      "status": "completed",
      "generated_file": "generated/morning-awakening-iter-1.wav",
      "track": { "title": "Morning Awakening", "duration": 480, ... }
    }
  ],
  "completed_tasks": ["morning-awakening", "deep-focus", "evening-rest"],
  "metadata": {
    "generated_count": 3,
    "published_count": 0
  }
}
```

This JSON file is your **recovery point** if something crashes or times out.

## Quick Start

### 1. Install & Configure

```bash
cd meditation-album
npm install

# Optional: copy env template
cp .env.example .env.local

# Set your Claude API key (if available)
export CLAUDE_API_KEY="sk-..."
```

### 2. Generate Tracks

```bash
# Full run with LLM feedback (slower, better quality)
npm run generate

# Fast mode (skip Claude feedback)
npm run generate -- --no-feedback

# Resume from last checkpoint
npm run generate:resume
```

### 3. Monitor Progress

```bash
# Check status anytime
npm run status

# View iteration scores
cat generated/iteration-records.json
```

### 4. Results

Files created in `generated/`:

```
generated/
├── morning-awakening-iter-1.wav      # Best version of track 1
├── deep-focus-iter-2.wav             # Best version of track 2
├── evening-rest-iter-1.wav           # Best version of track 3
├── iteration-records.json            # Detailed scores for each iteration
└── .../
```

## The Three Tracks

### 1. Morning Awakening (8 minutes)

**Purpose**: Gentle start to your day, light meditation

**Sound Design**:
- Base frequency: **432 Hz** (Hertz frequency, soothing)
- Binaural: **5 Hz** (Alpha waves - calm alertness)
- Texture: Pink noise (rain ambience)
- Envelope: 3s fade-in, 5s fade-out (gentle)
- Reverb: 65% (spacious, airy)

**Target feeling**: Warm, breathing, organic awakening

### 2. Deep Focus (12 minutes)

**Purpose**: Support deep work and concentration

**Sound Design**:
- Base frequency: **200 Hz** (lower, grounding)
- Binaural: **40 Hz** (Gamma waves - high focus)
- Texture: Pink + brown noise (forest ambience)
- Envelope: 2s fade-in, 3s fade-out (moderate)
- Reverb: 50% (more defined, less airy)

**Target feeling**: Energizing but calm, locked-in focus

### 3. Evening Rest (10 minutes)

**Purpose**: Wind down before sleep, deep relaxation

**Sound Design**:
- Base frequency: **110 Hz** (very low, sedating)
- Binaural: **2 Hz** (Delta waves - sleep/trance)
- Texture: Brown noise (ocean waves ambience)
- Envelope: 3s fade-in, 5s fade-out (very gentle)
- Reverb: 80% (lush, enveloping)

**Target feeling**: Deep, sedative, drift toward sleep

## Workflow in Detail

### Phase 1: Initialization

```
npm run generate
├─ Loads or creates .taskstate.json
├─ Creates generation tasks for 3 tracks
├─ Sets up synthesis engine & LLM feedback
└─ Begins iteration loop
```

### Phase 2: Iterative Generation (Per Track)

```
For each track (max 3 iterations):
  ├─ Generate audio using SynthesisEngine
  │  ├─ Layer 1: Binaural carrier
  │  ├─ Layer 2: Harmonic pad
  │  └─ Layer 3: Texture layer
  ├─ Render to WAV file
  ├─ Get Claude feedback (score 1-10)
  ├─ Store iteration record
  └─ If score >= 8.5: DONE
     Else if iteration < 3: TWEAK & RETRY
     Else: USE BEST VERSION
```

### Phase 3: Finalization

```
├─ Move best version of each track to final location
├─ Save iteration-records.json with all scores
├─ Update .taskstate.json with completion status
└─ Display summary (scores, file sizes, durations)
```

### Phase 4: Publishing (Future)

```
npm run publish
├─ Create GitHub release
├─ Upload all 3 WAV files
├─ Create album metadata (JSON)
└─ Generate README with track info
```

## Understanding the State File

### `.taskstate.json` Structure

```json
{
  "version": "1.0.0",
  "created_at": "ISO timestamp when generation started",
  "updated_at": "ISO timestamp of last update",
  
  "album_name": "Meditation Soundscapes",
  "album_description": "...",
  
  "generation_tasks": [
    {
      "id": "morning-awakening",
      "track": { /* TrackMetadata */ },
      "status": "completed|pending|generating|failed",
      "started_at": "ISO timestamp",
      "completed_at": "ISO timestamp",
      "generated_file": "generated/morning-awakening-iter-1.wav",
      "error": null,
      "retries": 0
    }
  ],
  
  "publish_tasks": [],
  
  "completed_tasks": ["morning-awakening", "deep-focus", "evening-rest"],
  "failed_tasks": [],
  
  "github_release_id": null,
  
  "metadata": {
    "total_tracks": 3,
    "total_duration": 1800,
    "generated_count": 3,
    "published_count": 0
  }
}
```

### Why This Matters

- **Resumable**: Each task has `status` and `completed_at`
- **Debuggable**: Full error messages stored in `error` field
- **Trackable**: `metadata` shows progress at a glance
- **Versionable**: Each update timestamped

If generation crashes:
1. Check `.taskstate.json` for what completed
2. Run `npm run generate:resume`
3. System picks up where it left off

## Commands Reference

```bash
# Full generation with LLM feedback
npm run generate

# Fast mode (no Claude feedback)
npm run generate -- --no-feedback

# Resume from checkpoint
npm run generate:resume

# Check status
npm run status

# Build TypeScript
npm run build

# Run with ts-node (no build)
npm run dev

# Clean everything
npm run clean
```

## Advanced: Custom Parameters

To regenerate with different synthesis parameters:

```typescript
// In src/index.ts, modify before calling synthesisEngine.generateTrack():

const customParams = {
  carrierHz: 250,      // Lower frequency
  binauralHz: 8,       // Different binaural freq
  reverbAmount: 0.9,   // More reverb
  textureIntensity: 0.2, // More texture
};

await synthesisEngine.generateTrack(track, outputPath, customParams);
```

## Troubleshooting

### Generation takes too long

**Solution**: Use `--no-feedback` flag to skip Claude scoring:
```bash
npm run generate -- --no-feedback
```

### "Cannot find module 'Tone.js'"

We use native synthesis, not Tone.js. If you see this error, run:
```bash
npm install
npm run build
```

### Generation got interrupted

No problem! Run:
```bash
npm run status              # Check what completed
npm run generate:resume     # Pick up where it left off
```

### WAV files are corrupted

Check the WAV file size. They should be roughly:
- 44,100 Hz * 16-bit * duration = file size in bytes
- Morning (8m): ~8.5 MB
- Deep Focus (12m): ~12.8 MB
- Evening Rest (10m): ~10.6 MB

If much smaller, something went wrong in synthesis.

## Performance Notes

**Synthesis times** (44.1 kHz, 16-bit):
- 8-minute track: ~5-10 seconds
- 12-minute track: ~8-15 seconds
- 10-minute track: ~7-12 seconds

**With Claude feedback**: Add ~2-3 seconds per iteration (API call)

**Typical full run**: 3-5 minutes total (3 tracks × 1-3 iterations each)

## Next Steps After Generation

1. **Listen to the tracks**
   ```bash
   # On Mac
   open generated/morning-awakening-iter-1.wav
   
   # On Linux
   aplay generated/morning-awakening-iter-1.wav
   ```

2. **View detailed scores**
   ```bash
   cat generated/iteration-records.json | jq '.'
   ```

3. **Publish to GitHub** (future phase)
   ```bash
   npm run publish
   ```

4. **Publish to Spotify** (future phase)
   ```bash
   npm run spotify:publish
   ```

## Architecture Files

```
src/
├── index.ts                    # Main orchestrator
├── audio/
│   └── SynthesisEngine.ts     # Multi-layer synthesis
├── llm/
│   └── ClaudeVibeFeedback.ts  # Quality feedback loop
├── state/
│   └── StateManager.ts        # Persistence & recovery
├── config/
│   └── tracks.ts              # Track definitions
├── types/
│   └── index.ts               # TypeScript interfaces
└── cli/
    └── status.ts              # Status command
```

## License

MIT - Free to use and modify for your own meditation albums
