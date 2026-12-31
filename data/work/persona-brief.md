# Brief: write one listener's inner narrative

You are writing the inner narrative of one simulated listener: a stream of consciousness that runs in their head while they listen to an interview. It is for a private demonstration video of a research idea. Work only with the files named in your instructions. Do not explore the repo and do not use the web.

## Input

`/Users/patcon/repos/narrative-thread-valence-video/data/work/spans.txt` is a 2018 Channel 4 News interview excerpt in which Cathy Newman questions Jordan Peterson about the gender pay gap. It is split into 32 numbered spans of roughly ten seconds each, marked `[0]` to `[31]`.

## What to write

For every span, in order, write:

- `valence`: how this listener feels at that moment, from -1 (pushed away) through 0 (neutral) to 1 (drawn in), to one decimal. Use the whole range; a listener who is not moved by a span is near 0.
- `thoughts`: exactly 16 thoughts, in the order they occur to the listener.

Rules for the thoughts:

1. First person, present tense, the listener's private voice. Each thought is one short sentence, 6 to 18 words. No quotation marks around the speakers' words, no stage directions, no lists.
2. It is a stream: every thought follows from the one before it. Do not write 16 separate comments on the span.
3. Thought 1 is the immediate gut reaction to what was just said. It must make sense on its own, because one version of the video uses only thought 1 of each span.
4. Thoughts 2 to 4 follow that reaction a little further. Thoughts 1 to 4 must read well as a set, because another version uses only those.
5. Thoughts 5 to 16 are what a faster thinker has time for. They relate this moment to earlier parts of the conversation (what either speaker said before, and what the listener thought then), notice patterns and contradictions, test the claim against the listener's own experience, and reconsider. Refer to earlier moments concretely. In span 0 there is no earlier conversation, so draw on what the listener brings with them.
6. The listener hears the interview once, in order. In span N, never use anything said after span N.
7. Stay in character, but be a person, not a mouthpiece. Real listeners drift, doubt themselves, concede a point they dislike, and get irritated by tone as well as content. Do not soften or sanitise their views, and do not caricature them.
8. Be specific to what is said in each span. Avoid stock phrases that repeat from span to span.

## Output

Write one JSON file at the path given in your instructions:

```json
{
  "persona": "<id>",
  "spans": [
    { "i": 0, "valence": -0.4, "thoughts": ["...", "... (16 in all)"] }
  ]
}
```

Then check it with a short script: valid JSON, 32 spans with `i` from 0 to 31, 16 non-empty thoughts in each, every valence between -1 and 1, and no thought over 22 words. Fix what fails.

Your final reply must be brief: confirm the counts and name any span where you found the character hard to hold. Do not paste the thoughts back.
