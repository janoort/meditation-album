# Meditation Album Generator - Task List

## Phase 1: Project Setup
- [ ] Create Node.js project structure
- [ ] Set up TypeScript config
- [ ] Install audio generation dependencies (Tone.js + audio-context)
- [ ] Create GitHub repo
- [ ] Add .gitignore for generated audio files
- [ ] Set up ESLint + Prettier

## Phase 2: Task State Management
- [ ] Create task queue/state system (JSON-based for persistence)
- [ ] Implement progress tracking (which songs generated, which published, etc.)
- [ ] Create state recovery system (resume interrupted runs)
- [ ] Add logging for transparency
- [ ] Create `.taskstate.json` schema

## Phase 3: Audio Generation Engine
- [ ] Design meditation sound palette:
  - [ ] Binaural beats (40 Hz, 432 Hz variants)
  - [ ] Ambient pad layers (reverb, sustained notes)
  - [ ] Nature sounds (rain, ocean, forest ambience)
  - [ ] Breathing guides (optional vocal cues)
  - [ ] Bell/chime transitions
- [ ] Create tone generators (sine, square, noise)
- [ ] Build sound mixing/layering system
- [ ] Implement dynamic parameter variation (evolving soundscapes)
- [ ] Add audio export to WAV/MP3

## Phase 4: Song Composition
- [ ] Create song template system (structure: intro → main loop → outro)
- [ ] Define meditation tracks:
  - Track 1: "Morning Awakening" (8 min, 5 Hz binaural, light ambient)
  - Track 2: "Deep Focus" (12 min, 40 Hz binaural, nature sounds)
  - Track 3: "Evening Rest" (10 min, 2 Hz binaural, warm pad)
- [ ] Add metadata (title, duration, description, keywords)
- [ ] Create generation pipeline (compose → render → export)

## Phase 5: GitHub Integration
- [ ] Initialize GitHub repo connection (octokit)
- [ ] Create releases automatically
- [ ] Upload generated audio files to releases
- [ ] Push metadata/manifest to repo
- [ ] Generate README with track listings

## Phase 6: Spotify Publishing (Optional - Future)
- [ ] Set up Spotify API credentials
- [ ] Create album metadata
- [ ] Publish tracks to Spotify for Artists
- [ ] Track submission status

## Phase 7: Execution
- [ ] Generate Track 1 (Morning Awakening)
- [ ] Generate Track 2 (Deep Focus)
- [ ] Generate Track 3 (Evening Rest)
- [ ] Publish all 3 to GitHub release
- [ ] Test audio quality + metadata

## Phase 8: Resumability & Monitoring
- [ ] Add `npm run generate:resume` to pick up from last state
- [ ] Create dashboard/status command
- [ ] Add error recovery (retry failed tasks)
- [ ] Implement cleanup (orphaned files, failed attempts)

---

## Key Design Decisions

**Why JSON-based state?**
- Easy to inspect and debug
- Can be version controlled
- Survives process crashes

**Why GitHub releases vs just uploading?**
- Free CDN for audio files
- Version control for album versions
- Easy to iterate

**Audio generation approach:**
- Tone.js (runs in Node via synthetic audio context)
- Or: Python + librosa + soundfile (more powerful but slower setup)

**Recommendation:** Start with Node.js + Tone.js for speed, can migrate to Python later if needed

---

## Success Criteria
- [ ] 3 unique meditation tracks generated
- [ ] All tracks published to GitHub release
- [ ] Can resume generation if interrupted
- [ ] Audio quality acceptable for preview
- [ ] State is persistent and inspectable
