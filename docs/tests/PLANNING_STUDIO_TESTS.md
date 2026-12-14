# Planning studio test plan

All cases planned, not run.

| ID | Workflow | Expected |
|---|---|---|
| STU-01 | Enter an idea, reload/restart | Exact content and ID persist on disk |
| STU-02 | Import assistant suggestions, accept/reject/comment | Independent statuses, author and history retained |
| STU-03 | Request revision, import new proposal | Old revision/comments preserved |
| STU-04 | Link camp/level/mission/reward/skill/tower | Both directions resolve; no duplicated definitions |
| STU-05 | Create cyclic prerequisites or dangling ID | Validation identifies offending records |
| STU-06 | Archive/delete a referenced record | Warn/reject or explicit dependency resolution |
| STU-07 | Select items for art, export request | Correct IDs/revisions and comments in payload |
| STU-08 | Import multiple image variants | Correct entity links and provenance |
| STU-09 | Select/reject/regenerate variants | Earlier images preserved; new job carries feedback |
| STU-10 | Promote accepted and rejected mixed batch | Only accepted records with valid dependencies export |
| STU-11 | Concurrent edits with stale revisions | Conflict visible; no lost update |
| STU-12 | Invalid path, symlink escape, oversized/invalid image | Rejected; no external writes |
| STU-13 | Interrupted multi-file update | Recovery or rollback without dangling references |
| STU-14 | Read docs and export proposed patch | No silent main branch changes |
| STU-15 | Search/filter and keyboard review actions | Accessible labels, accurate filtering, no accidental decisions |
| STU-16 | Export/import reviewed content | Round trip preserves IDs, links and schema |
| STU-17 | Modify draft during running simulation | Active content snapshot unchanged |
