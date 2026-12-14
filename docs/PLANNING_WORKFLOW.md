# Planning and visual exploration workflow

The planning branch is the creative workspace. The initial main documents describe requirements and starting hypotheses. When the studio exists, use it to capture new ideas, maintain dependencies and review choices.

## Idea lifecycle (proposed)
Draft → submitted → under review → accepted / rejected / revision requested → promoted. Archived is a separate state for records no longer in use. Preserve author, timestamps, prior revisions, rejection reason and comments. Accepted means the user chose the idea, not that it has been implemented.

A user can enter free text, group it by domain, edit it, approve/reject assistant suggestions with labeled icon buttons, add a comment, reopen a rejected idea or link an item to a related entity. A rejected suggestion must not appear in playable content by default. Do not overwrite user input with regenerated suggestions.

## Visual exploration lifecycle (proposed)
1. Select one or more idea/entity IDs and mark “Needs concept art”; optional brief and references.
2. Export a job with entity revisions, constraints, requested variants and user comments. Show the outgoing payload for inspection.
3. An agent or connected generation workflow produces images; store/import variants with job ID, file path, provenance and prompt.
4. Review side by side. Select preferred variants, reject individual images, request regeneration with a comment or keep several alternatives.
5. A regeneration creates a new job linked to the previous one; never overwrites the old images.
6. Mark selected art approved for concept use. Production assets require separate approval.

The initial studio need not call an image-generation service itself. Manual export/import must work. Only add a live generator after choosing a provider and permission model.

## Promotion
Check accepted entity IDs, references, unlock graph and map rules. Export a candidate content snapshot and a human-readable diff. User confirms promotion, then commit accepted design updates or implementation changes through Git. Never copy raw drafts into the simulation automatically. Store transient planning files in docs/temp, not as runtime game state.

## Agent collaboration
An agent should read the baseline and current selected records, propose a small batch with rationale and links, then await review where decisions are needed. Avoid duplicate ideas by searching existing records. Append original user project prompts to prompt.md without rewriting their content.
