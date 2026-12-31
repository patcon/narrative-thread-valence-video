# Plan: the narrative-thread video

Written 2026-12-31 from the planning interview recorded in `HANDOFF.md` (Q1–Q35). Terms are defined in `GLOSSARY.md`; use them exactly. For what has been built since, and what went differently, read the "Current state" and "Open problems" sections at the top of `HANDOFF.md`.

## What we are making

A video of about three minutes, 1920×1080 at 25 fps, shown privately to individuals. It proposes a research idea and is an illustration, not a result. A line on screen says the audience is simulated.

- **Source**: Channel 4 News, Cathy Newman interviewing Jordan Peterson. Files: `data/source/peterson-channel4.mp4` (640×360, 25 fps, git-ignored) and `data/source/peterson-channel4.vtt` (auto captions, no punctuation or speaker labels).
- **Excerpt**: the pay-gap stretch, about 5:05–11:20. Set exact in and out points on sentence boundaries after cleanup.
- **Narration**: the user's own voice. Draft with captions first.
- **Tone**: fair and grounded, not politically cautious. The narration does not judge who was right.

## What is real and what is staged in the draft

| Part | Draft |
| --- | --- |
| Spoken narrative embeddings and thread | Real |
| Inner narratives (LLM-written) and their threads | Real |
| Valence traces of 100 listeners | Staged by script from the four profiles |
| Groups | Staged: the planted profile labels, no clustering run |
| Profiles | Hand-written |

Back-fill later: real clustering on the traces, profiling as a blind test (it sees only traces and transcript), and a control for "more text makes a bigger shape".

## The four profiles

- **Newman's supporters**: pushed away by most of what Peterson says, drawn in when Newman challenges him.
- **Peterson's supporters**: drawn in by Peterson, pushed away each time Newman restates him.
- **Evidence-minded progressives**: pushed away at "doesn't exist", drawn in at "multivariate", "there is prejudice" and the negotiation coaching, increasingly annoyed by the restatements.
- **Women weighing career and family**: mostly flat on the statistics, pushed away by the agreeableness generalisation, strongly drawn in at the career-and-family squeeze.

Group sizes are uneven, such as 32 / 30 / 22 / 16.

## The seven beats

Beats 5 and 6 get about half the running time.

1. **Thread**: the interview plays in a large inset at real speed for 30–40 seconds, with its own audio. The spoken narrative grows as a thread, coloured by speaker. The current line is a caption at the head of the thread. Then the inset shrinks.
2. **Listeners**: a hundred simulated listeners, each with a finger on a valence canvas (drawn in / neutral / pushed away).
3. **Groups**: the traces appear as a grid in random order, then shuffle into groups.
4. **Profile, then persona**: each group's reactions become a profile, then a persona.
5. **Inner narratives**: each persona listens, and its inner narrative grows as a thread beside the spoken one.
6. **Faster thinkers**: "Evidence-minded progressives" goes to 4× and 16× alone, so the extra thoughts can be read. Then all four at 16× in a final wide shot.
7. **Close**: the open question. What happens when the listeners following our broadcasts aren't human-speed?

After beat 1, footage and thread run at about 8×, slowing to real speed for two or three moments where the groups diverge. The narration sits over the interview audio, which is ducked.

## Data rules

- **Spoken moment**: 8–15 seconds of speech, never crossing a change of speaker. Expect 30–40 in the excerpt.
- **Thinking rate**: thoughts per spoken moment: 1×, 4×, 16×. Each thought is one short sentence and one point.
- **Stream of consciousness**: a persona's thoughts read as one continuous stream while listening, not as separate comments.
- **Relating back**: at 1× a thought reacts to the present moment. At higher rates the extra rounds relate it to earlier parts of the conversation.
- **Blindness**: a persona sees only its profile and the interview up to the current moment.
- **Embedding**: transformers.js in Node. Start with `Xenova/all-MiniLM-L12-v2`, egregorigami's default. Two modes, both kept so each can be rendered:
  - `stream`: each point is embedded with a trailing window of its own narrative, so the thread behaves as a linear stream. Use this for spoken and inner narratives alike. This is the user's preference.
  - `alone`: each moment or thought is embedded by itself, as egregorigami does today.
- **Layout**: two variants, both rendered for comparison:
  - `fixed`: fit UMAP once on every point (spoken plus all inner narratives at all rates), then reveal over time.
  - `growing`: re-fit as points arrive, with warm-started UMAP and Procrustes alignment, as in egregorigami.
- **Traces**: per profile, a target valence for each spoken moment. Each listener is that curve plus their own sensitivity, lag and noise. A few listeners barely react.

## Who does what

- Opus sub-agents: transcript cleanup (punctuation, speaker labels, moments), per-profile target valence, persona thoughts. One fresh sub-agent per persona.
- Main session: planning, scripts, scene code, narration draft.
- This Mac is an Intel i5 with 8 GB of RAM. No large local models.

## Build order

Everything lives in this repo. Copy code from egregorigami; don't depend on it. Use `pnpm`.

1. **Test render** (do this first; it is the only part that may not work on this hardware). Ten seconds with HyperFrames: a tube-and-glow thread on dummy points, with the footage inset and audio. Read the `hyperframes` and `hyperframes-cli` skills first. Three.js scenes draw from `e.detail.time` in an `hf-seek` listener and must be a pure function of time. Copy from `~/repos/egregorigami-exploration/src/livePathVisuals.ts`, `liveLayout.ts`, `procrustes.ts`.
2. **Data**, each step writing a JSON file under `data/`:
   1. `transcript.json`: cleaned excerpt with speaker labels and word timings from the VTT.
   2. `moments.json`: spoken moments with start, end, speaker, text.
   3. `profiles.json`: the four profiles and group sizes.
   4. `targets.json`, then `traces.json`: per-profile valence targets, then 100 staged traces.
   5. `thoughts-{persona}-{rate}.json`: inner narratives at 1×, 4×, 16×.
   6. `embeddings-{mode}.json`, then `layout-{variant}-{mode}.json`.
3. **Scenes**: the seven beats, reading only the data files. Captions in place of narration. Beat 3's shuffle follows the absolute-position-plus-transform approach in branch `prototype/response-matrix` of `~/repos/collective-intelligence-playtest-kit` (`examples/004-quizzes/src/prototype/README.md`).
4. **Renders for comparison**: `fixed` against `growing`, and `stream` against `alone` if they differ visibly.
5. **Narration**: Claude drafts the script; the user edits and records; mix with the interview ducked.

## Not in scope

Pre-survey, realtime operation, real clustering, the blind test, the control, and public release. Public release would need the footage replaced or cleared.
