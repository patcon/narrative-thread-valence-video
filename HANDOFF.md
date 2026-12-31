# Handoff: planning the narrative-thread video

Salvaged from session `4ab1e8b9-18c3-4629-a9df-4ca0d90966cc` (2026-12-30/31), which ran out of credits during an unrelated prompt audit. The audit is left out; it changed no files.

**Where it stopped:** a `/grill-with-docs` planning interview, partway through round 2. Q1–Q10 are settled. Q11–Q16 were asked but not answered. No code or script has been written. `GLOSSARY.md` holds the four terms from Q4 and is uncommitted.

**To continue:** get answers to Q11–Q16 (full text below), then carry on the interview. Don't re-ask Q1–Q10 or re-survey the repos.

## Settled

| Q | Decision |
| --- | --- |
| 1 Purpose | For the public: open eyes to what might be possible and galvanize interest. There is no event to join. |
| 2 Real or illustrative | Illustrative first, looking as real as possible. Real calculations and data may be back-filled after a draft. |
| 3 Circularity | When the real pipeline runs on simulated data, make it a blind test: profiling sees only traces and transcript, then planted and recovered are compared. |
| 4 Terms | Archetype, Group, Profile, Persona, as in `GLOSSARY.md`. |
| 5 Passes | Two passes are fine to start. The user would like groups to emerge from growing traces, but shifting profiles and personas may be too complex for now. |
| 6 Valence axis | Drawn in / neutral / pushed away. The user suggested engaged / baseline / disengaged and deferred to Claude, who kept a signed axis so groups split in opposite directions. |
| 7 Faster thinker | More rounds of thought, each building on the last. The user deferred to Claude, who ruled out hidden reasoning because it leaves no words to embed. |
| 8 Talk | One speaker with complex views who polarizes the audience a bit. Specific talk still open: Q11. |
| 9 Scope | Pre-survey and realtime operation are out. |
| 10 Honesty | It proposes a research topic, for demonstration only. It must not claim to be real or mislead, so say on screen that the audience is simulated. |

## Existing work to reuse

- `~/repos/egregorigami-exploration`: growing 3D path (warm-started UMAP plus Procrustes alignment), tube and glow renderers, up to four parallel sessions. See `src/liveLayout.ts`, `src/livePathVisuals.ts`, `src/procrustes.ts`, `src/ScatterPlot3DMulti.tsx`. Shaders are inline template strings in the TypeScript.
- `~/scratch/ui-sdk-test-2` (GitHub: `participatory-playtest-kit`): `packages/features/valence-canvas`, `packages/features/valence-watch-party`, `packages/simulator`, `packages/clustering`, `packages/valence-traces`.
- `~/repos/collective-intelligence-playtest-kit`: an embedding viewer in `packages/ui/src/EmbeddingViewer`.
- This Mac is an Intel i5 with 8 GB of RAM, so large models need an API.

## Original intention (user, verbatim)

> I'd like to tell you about my intention first. I'd like to script a video that will show a proposed audience activity that I would like to try to communicate. The idea is to embed a linear narrative of embeddings in 3D, inspired partly by my egregorigami project in ~/repos. The embedding need no happen in the browser, so we could use a larger model or even an LLM. We probably need a better chunking method. I am interested to do in in realtime, but the demo can be with a recorded video from youtube. A single speaker is likely simpler.
> 
> The idea is to progressively embed a linear narrative in 3D, and show it growing and carving through 3D using the shader or something else that looks really cool. The additional things that's never been done is to have an audience of maybe 100 people, perhaps with a 3-5 personas dictating how they react, with some variance. they are listening to the video and reacting using a valence canvas. we'd be doing dimensional reduction along or leiden along the full trace, identifying correlated groups. I'd like the groups to recognize the emotional beats in the narrative (though some people will be more sensitive and reactive to them, or some people will react to moments that other groups or people won't notice).
> 
> The idea is that valence responses will allow th groups to be detected, and then the way that each group reacts will allow a profiling of that correlated group, determining a personality. This profile can be used to instantiate an LLM persona for that correlated group.
> 
> Now the truly interesting part. We should take each of those personas and feed them the growing video or audio or even just transcript (ideally the higher fidelity one). The trnascript may need to be processed to include more context (e.g., names instead of pronouns, etc), though maybe a model doesn't need that. But the idea is that we simulate a reaction to the spoken narrative, seeded with context of the discovered persona from the valence. we'd want to give the model a certain number of seconds of thinking time for every second of video realtime, such that we could roughly simulate the inner speech thought processes of listeners. We might at first offer something comparable to a quick human listener. we would then also embed each group's inner narrative embedded alongside the spoken narrative (maybe sharing embedding context to help keep them close in embedding space). So we'd see not just the spoken story, but the narratives of the listeners as exposed as general groups.
> 
> Further, to simulate how a faster and faster thinker might be simulated, we could give them more and more time to process and think about the spoken narrative. This might approximate the effect of faster and faster agents following along with our broadcasts. The shape of the embedding might be interested to see, as it expands.
> 
> We might also do a quick survey first, to help build better profiles of the groups that emerge in realtime.

## Round 1 questions (Claude, verbatim; answered)

❓ **Q1** - **Purpose and deliverable**: Who is the video for, and what should they do after watching? It could recruit people to a live session, pitch collaborators, or share an idea publicly. Is a rendered video the only deliverable, or do you also want an interactive version?

➡️ A 2–3 minute narrated video for curious peers and potential event hosts, ending in "come try this with us". Only the video for now, but built from saved data so an interactive version can come later.

---

❓ **Q2** - **Real or illustrative**: Should the visuals come from a pipeline that actually ran, or can they be staged?

➡️ Really run everything downstream of the audience: clustering, profiling, inner narratives and embeddings. The only fake part is the audience, and the video says so on screen.

---

❓ **Q3** - **Circularity**: If we invent 3–5 personas, simulate 100 people from them, then "discover" 3–5 groups, we're recovering what we planted. A sceptical viewer will notice. How should we handle it?

➡️ Make it a blind test. The profiling step sees only valence traces and the transcript, never the planted personas. Then show planted and recovered side by side, misses included. That demonstrates the method works in principle, but not that real audiences form such groups.

---

❓ **Q4** - **Two meanings of "persona"**: You use the word both for what drives the fake audience and for what we infer from a group. Can we split them?

➡️ Yes:
- **Archetype**: a planted disposition that drives simulated listeners.
- **Group**: listeners whose valence traces correlate.
- **Profile**: the description inferred from a group's reactions.
- **Persona**: an LLM instantiated from a profile.

---

❓ **Q5** - **One pass or two**: You want groups found along the *full* trace, but personas reacting to the *growing* talk. Groups aren't known until the end, so which is it?

➡️ Two passes. In the first, the audience listens and groups are found from the whole trace. In the second, the talk replays and each persona hears only what has been said so far. The video can hint at a live version where groups firm up as the talk goes on.

---

❓ **Q6** - **What valence measures**: Your canvas defaults to agree / pass / disagree, but emotional beats suggest something else, such as "moves me" / "leaves me cold". Someone can disagree and still be deeply moved. Which axis do listeners use?

➡️ One felt axis, "drawn in" / "neutral" / "pushed away", with finger-off recorded as its own signal. It fits a story better than agreement does, and your canvas already supports custom labels.

---

❓ **Q7** - **What "faster thinker" means**: More thinking per second of talk could mean:
- (a) more words of inner speech
- (b) deeper reasoning before the same number of words
- (c) more rounds of thought, each building on the last

These would produce very different shapes.

➡️ (c), with 1× set near human inner speech, then steps such as 4× and 16×. Each round adds points, so the path visibly branches and expands between spoken moments. We'd also need a control, because more text makes a bigger shape even if the thinking isn't any richer.

---

❓ **Q8** - **Source talk**: Do you have one in mind? It needs a single speaker, clear emotional turns, and moments that would divide listeners. Reuse rights also matter if its audio or footage appears in your video.

➡️ A 10–20 minute first-person story under a Creative Commons licence, showing only short excerpts. If you have no favourite, I'll shortlist some.

---

❓ **Q9** - **Scope cuts**: Can we leave the pre-survey and realtime operation out of the build?

➡️ Yes. Mention both in the closing "what's next" section. The survey also muddies the main claim, which is that valence *alone* reveals the groups.

## Round 1 answers (user, verbatim)

> Q1 this is for public, to open their eyes to what might be possible. there is no event to join, but it's to galvanize interest
> 
> Q2: illustrative is fine for starters, though after we have a draft, we might back-fill with real calculations and data. Having it look as real as possible without being real is the ideal. 
> 
> Q3: blind test sounds great for when we're running through the real process with simulated data.
> 
> Q4: that seems great. thanks!
> 
> Q5: I'm ok with two passes to start (if that's easier), but I think we can do clustering on the growing traces, so that groups slowly emerge. this shifting would likel mean that the profiles and personas change, which is maybe too complex to start with
> 
> Q6: what about engaged / baseline / disengaged ? If you think yours is better, I'm happy for that. I trust you know better what would simulate
> 
> Q7: more rounds of thought (since thinking is recursive) seems best, but more reasoning might make sense too? I don't know what that means for an LLM. Since this is simulating a human being more of a quick thinker, I trust your opinion
> 
> Q8: I'd love to hear some suggestions. Something from one speaker that holds complex views would be best. I'd like for this person to polarize the audience responses a bit.
> 
> Q9: yes let's leave those out of scope

## Round 2 (Claude, verbatim; only Q10 answered)

I wrote the four terms from Q4 into `GLOSSARY.md` (uncommitted). You left two decisions to me:

- **Valence axis (Q6)**: "drawn in / neutral / pushed away", not engaged / disengaged. Engagement measures intensity, so at a provocative moment every group goes up together and the split you want disappears. A signed axis sends the groups in opposite directions at the same moment, which is what makes them separable.
- **Faster thinker (Q7)**: more rounds of thought. Hidden reasoning leaves no words to embed, so it would add nothing to the shape. A round is one short thought that builds on the last, so 4× means four thoughts between spoken moments where 1× had one.

Your answers open the next round:

---

❓ **Q10** - **Saying it's simulated**: You want the draft to look as real as possible without being real. The audience is the public. If someone later learns the "discovered groups" were drawn by hand, it costs you more than a label would. Should the video say what is simulated?

➡️ Yes. One plain line early on, such as "a simulated audience of 100", and "illustration" in the description until the real pipeline has run. Nothing on screen claims a result.

---

❓ **Q11** - **The talk**: Here are three single speakers with layered views who split a room. Lengths and licences are from memory, and I'll verify the one you pick.

- **Daryl Davis, "Why I, as a black man, attend KKK rallies"** (TEDx, about 18 min). A first-person story with clear scenes. Listeners split between "this is courage" and "this is naive, and it gives racists a platform".
- **Megan Phelps-Roper, "I grew up in the Westboro Baptist Church. Here's why I left"** (TED, about 15 min). A strong emotional arc. It divides people less, since most end up sympathetic.
- **Eisenhower's farewell address** (1961, about 16 min). Public domain, so no rights issue. It is argument more than story, and the emotional beats are fainter.

TED and TEDx talks are normally licensed for unmodified, non-commercial sharing, so showing excerpts would rest on fair-use-style commentary or on permission.

➡️ Daryl Davis. It is the most linear story and has the sharpest split. The split is also about how to treat people you disagree with, which echoes your own subject.

---

❓ **Q12** - **What's real in the first draft**: "Illustrative" could mean every shape is drawn by hand. Two parts are cheap to do for real: embedding the talk (egregorigami already does it) and having an LLM write inner narratives that we then embed. Should the draft use those?

➡️ Yes. The spoken path and the inner-narrative paths are real from the first draft. Only the audience traces, the groups and the profiles are staged, by hand-writing three or four profiles. The shapes are the part you can't fake convincingly, and back-filling later means swapping data files.

---

❓ **Q13** - **How the video is made**: The options are:

- (a) screen-record a live web app
- (b) scripted scenes in HTML, rendered frame by frame to video
- (c) Blender

➡️ (b). It reuses your tube and glow shaders from egregorigami, the timing is exact and repeatable, and each scene reads from a data file. I'd use HyperFrames for the render, since you have that skill installed, after checking it handles WebGL.

---

❓ **Q14** - **Voice**: Who narrates?

➡️ You, in your own voice. The video is partly an introduction to you, and a synthetic voice undercuts that. We'd draft against on-screen captions and you'd record once the script settles.

---

❓ **Q15** - **Arc and length**: Does this seven-beat shape work, at about three minutes?

1. One talk becomes a thread, growing through space as the speaker talks.
2. A hundred listeners, each with a finger on the canvas.
3. Their traces sort into groups.
4. Each group's reactions become a profile, then a persona.
5. Each persona listens, and its inner narrative grows beside the spoken one.
6. The personas think faster: 1×, 4×, 16×. The shape expands.
7. Close on the open question: what happens when the listeners following our broadcasts aren't human-speed?

➡️ Yes, with beats 5 and 6 getting about half the running time, since they are the new part.

---

❓ **Q16** - **More terms**: Can I add these to the glossary?

- **Listener**: one member of the audience.
- **Valence trace**: one listener's valence over the whole talk.
- **Spoken narrative**: what the speaker says.
- **Inner narrative**: what a persona thinks while listening.
- **Thread**: a narrative drawn as a path in 3D.
- **Thinking rate**: rounds of thought per spoken moment, where 1× is near human.

➡️ Yes, as written.

## Round 2 answer so far (user, verbatim)

> Q10, yes, its fine that this is just to propose a research topic. I don't want to claim this is real, and it should not mislead. It's for demonstration only.

## Update, 2026-12-31 (later session): rounds 2 and 3 settled

Q11–Q20 are settled. `GLOSSARY.md` now holds ten terms. Don't re-ask these.

| Q | Decision |
| --- | --- |
| 1 Purpose (revised) | Shown privately to individuals, not posted publicly. Still meant to open eyes. |
| 11 Source | Channel 4 News, Cathy Newman interviewing Jordan Peterson, https://www.youtube.com/watch?v=aMcjxSThD54 (29:45). Auto captions are in `data/source/peterson-channel4.vtt`: no punctuation, no speaker labels. |
| 12 Real in draft | Real embeddings of the spoken narrative and of LLM-written inner narratives. Traces, groups and profiles are hand-staged. |
| 13 Production | Scripted HTML scenes rendered frame by frame with HyperFrames, reusing egregorigami shaders. Start with a short test render on this Mac. |
| 14 Voice | The user narrates. Draft against captions first. |
| 15 Arc | Seven beats, about three minutes, beats 5 and 6 get about half. Beat 3: traces shown as a grid in random order, then shuffled into groups as they are found. Reference: branch `prototype/response-matrix` in `~/repos/collective-intelligence-playtest-kit` (`examples/004-quizzes/src/prototype/`). |
| 16 Terms | Listener, Valence trace, Spoken narrative, Inner narrative, Thread, Thinking rate, as in `GLOSSARY.md`. |
| 17 Two speakers | One thread covering both speakers, coloured by who is speaking. An LLM pass adds punctuation and speaker labels. |
| 18 Excerpt | Claude chooses. The user's test: "complex" means someone on the left might find something Peterson says reasonable; not just polarizing along the usual lines. |
| 19 Footage | The video shows the actual interview footage; quotes alone would defeat the effect. Copyright is not a concern for private showing. |
| 20 Tone | No political correctness. Fair, grounded in reality, and a compelling example of the technology. Rigour about balanced views is not the goal. |

YouTube blocks anonymous downloads from this machine (yt-dlp, youtube-transcript-api, headless browser). The user fetched the VTT by hand; the video file needs the same.

## Round 4 (Claude, verbatim; asked 2026-12-31, not yet answered)

**To continue:** get answers to Q21–Q26, record them in a "settled" table here, then recompute the frontier. Still needed from the user: the interview's video file (see the note under Q26). Keep this file current after every round; the user wants a weaker model to be able to resume from it.

❓ **Q21** - **The excerpt**: You asked me to pick the stretch with the most complex views. Is the pay-gap stretch right, from about 5:05 to 11:20 (roughly six minutes)?

It has the most lines that cut across the usual camps:
- Peterson says the gap "doesn't exist", then that gender is one cause among many, then "there is prejudice, there's no doubt about that".
- He describes coaching women to negotiate, saying many tripled their pay in five years.
- He closes on the career-and-family squeeze women face around 30, which is sympathetic.
- Newman's "so you're saying" restatements irritate some listeners and strike others as fair pushback.

The free-speech exchange (21:20–23:40) has one strong cross-cutting line, "I would call them she", but the Mao comparison after it splits listeners along the usual lines.

➡️ Yes, 5:05–11:20. I'll set exact in and out points on sentence boundaries once the transcript is cleaned.

---

❓ **Q22** - **The groups**: For the draft, the profiles are hand-written. Are these four right?

- **With her**: pushed away by most of what Peterson says, drawn in when Newman challenges him.
- **With him**: drawn in by Peterson, pushed away each time Newman restates him.
- **Left, but follows the data**: pushed away at "doesn't exist", drawn in at "multivariate", "there is prejudice" and the negotiation coaching, and increasingly annoyed by the restatements.
- **Lives it**: mostly flat on the statistics, pushed away by the agreeableness generalisation, strongly drawn in at the career-and-family squeeze.

➡️ Yes. The third and fourth are what make this more than left against right, and they are where the inner narratives will be most interesting.

---

❓ **Q23** - **Footage and sound**: Should the interview play in a corner inset with its own audio, with the thread filling the rest of the frame, and your narration over the top with the interview ducked underneath?

➡️ Yes. The inset is large in beat 1 so the viewer connects words to thread, then shrinks. The current line also appears as a caption at the head of the thread.

---

❓ **Q24** - **Time**: Six minutes of interview don't fit in a three-minute video. Should we play about 30–40 seconds at real speed in beat 1, then time-lapse the rest?

➡️ Yes. Real speed for one exchange in beat 1. After that, the footage and thread run fast (about 8×) and slow to real speed for two or three chosen moments where the groups diverge.

---

❓ **Q25** - **Spoken moments and thinking rates**: Thinking rate is counted per spoken moment, so the moment needs a size. Should a moment be one sentence or clause group of about 8–15 seconds, never crossing a change of speaker, with rates of 1×, 4× and 16×?

➡️ Yes. That gives about 30–40 moments in the excerpt. At 16× each persona produces around 500–600 thoughts, which is enough to see the shape expand. Each thought is one short sentence, embedded as its own point.

---

❓ **Q26** - **Who writes and embeds**: This Mac can't run a large model, and I see no API key set up for this project. For the draft, should the inner narratives be written in Claude Code sessions (one fresh sub-agent per persona, seeing only its profile and the interview so far), and embedded locally with a small model?

➡️ Yes. It costs no API setup. I'd use the same embedding model egregorigami uses, so the look carries over, and check it runs in Node or Python on this Mac. Moving to an API later only changes the scripts that produce the data files.

**Also needed:** the interview's video file. YouTube blocks downloads from this machine, so please drop an MP4 into `~/Downloads` the way you did the captions. 720p is plenty.

## Update: round 4 partly settled (2026-12-31)

| Q | Decision |
| --- | --- |
| 23 Footage and sound | Interview plays in a corner inset with its own audio; thread fills the frame; narration over the top with the interview ducked. Inset large in beat 1, then shrinks. Current line as a caption at the head of the thread. |
| 24 Time | 30–40 s at real speed in beat 1, then about 8× with slow-downs to real speed for two or three moments where groups diverge. |
| 25 Moments and rates | A spoken moment is 8–15 s of speech, never crossing a change of speaker. Rates 1×, 4×, 16×. Each thought is one short sentence, embedded as its own point. |
| 26 Who writes and embeds | Inner narratives written in Claude Code sessions (a fresh sub-agent per persona, seeing only its profile and the interview so far). Embeddings with transformers.js, as in egregorigami. |

**Q21 (excerpt) and Q22 (groups) are still unanswered.** Re-ask them.

Facts found:
- Video is at `data/source/peterson-channel4.mp4` (git-ignored): 640×360, 25 fps, h264/aac, 29:55. Small, so it suits an inset, not full frame.
- egregorigami uses `@huggingface/transformers` ^3.8.1, `umap-js`, `three` ^0.183. Embedding models listed in `src/embedSegments.ts` (`Xenova/all-MiniLM-L6-v2` and others) and `src/embedder.ts` (`onnx-community/embeddinggemma-300m-ONNX`).
- ffmpeg is installed; Node is v26.
- The user said (2026-12-31): Opus, not Fable, can do the transcript work.

## Round 5 (Claude; asked 2026-12-31, not yet answered)

Q21 and Q22 are re-asked exactly as in round 4. New questions:

❓ **Q27** - **Fixed space or growing layout**: egregorigami re-fits the layout as points arrive, so the whole shape shifts while it grows. For a rendered video we could instead fit the layout once on everything (spoken narrative plus every inner narrative at every rate) and then reveal it over time. Should we fit once?

➡️ Yes. Points stay where they first appear, so the viewer can compare 1×, 4× and 16× in the same space, and "the shape expands" is a true statement about one space, not a re-layout. The growing look comes from the thread's head carving forward and the camera following it.

---

❓ **Q28** - **Who speeds up**: In beat 6, should all four personas go to 4× and 16× together?

➡️ No: one persona first ("Left, but follows the data"), so the viewer can read what the extra thoughts are, then all four at 16× for the final wide shot. Yes accepts this.

---

❓ **Q29** - **The control**: In Q7 I said more text makes a bigger shape even if the thinking isn't richer. Should the draft leave the control out?

➡️ Yes. The draft is an illustration; the narration says "the shape expands" and nothing about what that proves. The control belongs to the back-fill, and the closing beat can name it as an open question.

---

❓ **Q30** - **Models**: You said Opus can do the transcript. Should Opus also write the inner narratives, with Fable kept for planning and scene code?

➡️ Yes. Opus sub-agents for transcript cleanup (punctuation, speaker labels, moments) and for all persona thoughts.

---

❓ **Q31** - **Format**: Should the video be 1920×1080 at 25 fps?

➡️ Yes. The footage is 25 fps, so matching it avoids judder in the inset. The footage is only 640×360, which is fine for an inset up to about a third of the frame width.

**Q30 settled (user, 2026-12-31):** sub-agents don't need Fable. Use Opus sub-agents for transcript cleanup and persona thoughts. Don't re-ask Q30.

## Update: round 5 settled (2026-12-31)

| Q | Decision |
| --- | --- |
| 21 Excerpt | Pay-gap stretch, about 5:05–11:20. Exact in and out points on sentence boundaries after the transcript is cleaned. |
| 22 Groups | Four hand-written profiles: **With her**, **With him**, **Left, but follows the data**, **Lives it** (definitions in round 4, Q22). |
| 27 Layout | Build both and render each for comparison: (a) fit once on everything, then reveal; (b) growing layout re-fitted as points arrive (egregorigami's warm-started UMAP plus Procrustes). |
| 28 Who speeds up | Left to Claude: "Left, but follows the data" goes to 4× and 16× alone first, then all four at 16× for the final wide shot. |
| 29 Control | Left out of the draft. The closing beat names it as an open question. |
| 30 Models | Opus sub-agents for transcript cleanup and persona thoughts. Fable is not needed for sub-agents. |
| 31 Format | 1920×1080 at 25 fps. |
| 32 Relating back (user's idea) | With more time to think, a persona relates the current moment to earlier parts of the conversation. At 1× a thought reacts to the present moment; at higher rates the extra rounds reach back. |

## Round 6 (Claude; asked 2026-12-31, not yet answered)

❓ **Q33** - **How the traces are staged**: Should a script generate the 100 valence traces from the four profiles, with no clustering run in the draft?

Per profile, a target valence for each spoken moment (written by an Opus sub-agent from the profile and the transcript). Each listener is that curve plus their own sensitivity, lag and noise, and a few listeners barely react. Group sizes uneven, such as 32 / 30 / 22 / 16. In beat 3 the grid shuffles by the planted profile.

➡️ Yes. It looks real, costs little, and the real clustering replaces the planted labels at back-fill without changing the scene.

---

❓ **Q34** - **Embedding the thoughts**: Your original note suggested sharing context so inner narratives stay near the spoken one. Should each thought be embedded on its own, with the context prefix as a switch in the script?

➡️ Yes. Prefixing each thought with the spoken moment pulls every persona onto the spoken thread and hides their differences. Embedding thoughts alone lets the threads diverge; they stay in the neighbourhood anyway because they are about the same topic. The switch lets us try the other way in one re-run.

---

❓ **Q35** - **Where it lives and what comes first**: Should everything be built in this repo, copying the shader and layout code from egregorigami, in this order?

1. A ten-second test render: HyperFrames plus the tube and glow shaders on this Mac, with the footage inset.
2. Data: clean transcript, moments, embeddings, staged traces, persona thoughts at 1×, 4×, 16×.
3. Scenes for the seven beats, both layout variants, with captions.
4. Claude drafts the narration script; the user edits and records.

➡️ Yes. Step 1 comes first because it is the only part that might not work on this hardware. Claude writes `PLAN.md` from these decisions before any code.

## Update: round 6 settled, interview complete (2026-12-31)

| Q | Decision |
| --- | --- |
| 33 Traces | A script generates 100 traces from the four profiles. No clustering in the draft. |
| 34 Embedding thoughts | The inner narrative is a stream of consciousness and is embedded as a linear stream, like the spoken narrative. Claude's reading: each point is embedded with a trailing window of its own narrative (`stream` mode). Keep `alone` mode (each thought by itself) so both can be rendered for comparison. This amends Q25: a thought is still one point, but not embedded in isolation by default. |
| 35 Repo and order | Everything in this repo. Order: test render, data, scenes, narration. |

**The design tree is fully visited. The plan is in `PLAN.md`; work from that file.** Nothing has been built and nothing is committed. Next: the user confirms the plan, then step 1 (the ten-second test render).
