# React game planning studio

## Purpose
A separate planning application at repository root, used to explore ideas, edit records, review suggestions, manage concept art and connect game content. The studio is not a renderer or runtime simulation. Its mutable file-backed data belongs under docs/temp.

## Proposed navigation
Dashboard (counts, review queue, unresolved dependencies); Ideas and suggestions; Game design catalog (camps/maps, levels, missions, waves, towers, weapons/tools, enemies, skills, rewards, story/cinematics, audio); Campaign graph and unlock planner; Visual exploration board; Documents and original prompts; Exports/validation and settings. Category views share reusable record editor, relation picker, comments, status chips, search/filter and history.

## Suggestion review
User can add, edit and remove/archive their inputs; import a batch of assistant suggestions; view author and linked references; accept with plus/check icon, reject with cross, request changes with a comment, or defer. Provide accessible labels/tooltips and undo or history. Acceptance can create a linked entity or update a candidate entity revision only after review. Rejected and deferred records are filterable and never promoted automatically.

## Relationships
Entity details show outbound and inbound links. For example, camp → levels → waves/missions → rewards → unlocks → tower/weapon/skill. Campaign graph shows prerequisites, mandatory/optional paths, reachability and reward timeline. Skill tree editor displays branching and prerequisites. Detect dangling IDs, duplicate IDs, cycles and unlocks that occur after their required use. Avoid duplicating a definition in multiple records; use references.

## Visual review
Select ideas or catalog records, add visual briefs, mark needs generation, batch export requests, import multiple concept images, compare variants, approve/reject individually, mark regeneration with comments, preserve all prior variants and provenance. Show current selected art on the entity and older candidates in history. No direct AI/image provider integration is assumed for first implementation.

## Proposed file layout
```text
docs/temp/
  data/
    manifest.json
    ideas/<id>.json
    entities/<type>/<id>.json
    comments/<id>.json
    reviews/<id>.json
    relations/<id>.json
    art-jobs/<id>.json
    art-variants/<id>.json
  images/<entity-id>/<variant-id>.<extension>
  exports/
  history/
```
Choose a single authority for relationships (canonical relation records or entity-owned links) before coding. Derived reverse indexes are rebuilt, not independently edited. File records carry IDs, schema, revision, author/source, timestamps, status and payload. Keep import/export schema documented.

## Persistence
A browser alone cannot reliably edit arbitrary repository files. Use a small local API/file service constrained to docs/temp (or an explicitly authorized file-system workflow). React requests list/read/create/update/archive/import/export and image operations. Validate types and paths, reject traversal/symlinks escaping the root, restrict upload formats/size, avoid arbitrary command execution. Use atomic temp-write + rename, revision checks for concurrent writes, and transactional journal/recovery for multi-file changes. Reject conflicting edits with a visible reload/merge option. Archive records by default if referenced; hard delete requires confirmation and dependency resolution. Persist state across refresh and process restart. Do not use browser storage as canonical record storage.

## Documents
Read baseline Markdown for reference, allow user proposals linked to document headings, and export a reviewed patch rather than silently editing main. Prompt archive retains exact user text. Provide clear indication of draft vs accepted vs promoted.

## Initial milestones
S1: root React shell, local file API and record schema; no provider integration.
S2: user input and assistant suggestion review/comments/history.
S3: game entity catalog, bidirectional links, campaign/unlock graph and validation.
S4: visual jobs, variant import/review and regeneration comments.
S5: export approved content snapshot and reviewed docs patch, round-trip import and tests.

Use pnpm for local development if chosen tooling supports it; record exact commands in README when implementation exists. Do not fabricate working commands before then. Test persistence, concurrent edits, access boundaries and full workflow. See [planning workflow](../PLANNING_WORKFLOW.md) and [tests](../tests/PLANNING_STUDIO_TESTS.md).
