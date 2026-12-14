# Cinematics and narrative presentation

Cinematics support the story and should not obstruct repeat play. No production assets are required for the first prototype.

## Candidate beats
- Opening: a brief look at scattered settlements, failed infrastructure and incoming threats; introduce player purpose.
- Camp arrival: show its inhabitants and immediate survival problem.
- Major defense resolution: show consequences and departure options.
- Flying train sequence: travel establishes moving-platform mission stakes.
- Leaving Earth: emphasize the cost and reason for departure.
- Orbital/lunar arrival: show change in environment and danger.
- Mars ending: a defended foothold and an unresolved reason to eventually return.

## Implementation requirements (proposed)
Cinematic records contain ID, trigger, prerequisites, storyboard beats, dialogue/subtitles, audio cues, duration/skip policy, completion flag and any gameplay consequences. Skipping or disabling rendering must apply the same narrative flags and unlocks exactly once. A headless agent receives a summary and choice commands, if choices exist, rather than video frames.

Use text cards or scripted placeholders in 2D. Separate gameplay-critical events from purely visual animation. Provide subtitle, volume and skip options. Death/retry should not force repeat viewing unless explicitly chosen. See [story](Game_story.md) and [sound](../sound/README.md).
