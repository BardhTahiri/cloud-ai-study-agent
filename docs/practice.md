# Practice and course sources

Swagger at /docs is generated from the same FastAPI routes as /openapi.json. All resources below require a revocable study_session. Browser writes require a trusted Origin. Clients without Origin must include X-Study-Request with value 1. Foreign resource IDs return 404.

| Method and path | Behavior |
| --- | --- |
| GET /api/quizzes | Three most recently answered packages for the student |
| GET /api/quizzes/{task} | Latest practice or a prior attempt via number |
| PUT /api/quizzes/{task}/attempts/{number}/answers/{key} | Send a zero-based selection. A repeat returns saved state. A conflict returns 409 |
| GET or POST /api/courses/{course_id}/materials | List versions or upload a PDF as multipart field file |
| DELETE /api/materials/{key} | Revoke file access and remove page text |
| POST /api/courses/{course_id}/packages | Generate from up to ten selected versions in this course |
| GET /api/study-tasks/{task}/evidence | Exact matches for summary and quiz answers in selected, accessible files |
| GET /api/materials/{key}/pages/{page} | Return the private original after page and owner validation. Append #page=N in a PDF viewer |

## Decisions

Question identity v1 uses the immutable task ID and original position, preserving packages with repeated prompts. Regeneration must create a new task. The first saved selection creates the attempt, including a retry. Older attempts are read-only. Task ownership controls access and the task carries the course reference. Practice packages retain answer-bearing Markdown exports. Never reuse them as active exam transport.

PostgreSQL uses numbered SQL files with an advisory transaction lock and checksum ledger. This preserves existing 0001 through 0005 installations. New migrations must be contiguous and append-only. The runner checks column names against SQLAlchemy. It does not compare every index, type or constraint. SQLite remains a development and unit test path. See [release procedures](release.md) before upgrading.

A PDF version belongs to one course. Re-uploading the same bytes in that course is rejected. A changed file of the same name gets a new version. Limits are 25 MB, 300 pages and one million extracted characters. Empty pages retain physical numbering. Encrypted, malformed and image-only PDFs require correction outside the application. Single-file figure extraction and pasted notes remain available separately.

Evidence is computed from literal matches of at least 12 characters in normalized page text. A citation contains a version-specific page and half-open character range. A match proves occurrence only. Paraphrases without exact evidence are marked unverified. The original is private and the page fragment depends on PDF viewer support. Removing a file clears its page text, bytes and active digest. Its name and version remain. Existing packages retain copied text until deleted. Deleting a package cascades through attempts, answers and material links. It does not delete reusable course PDFs. Redis jobs may remain for seven days and backups follow the operator retention schedule.

Offline practice preserves source quotes and can issue English or Albanian questions and instructions. Live providers receive the output language and a directive to ignore instructions embedded in materials. The worker bounds input using UTF-8 byte length as a conservative byte-level token bound, preserves section input and interleaves distinct candidates. It refuses workloads above eight sections or with insufficient requested output slots. It does not yet measure provider-specific token use or guarantee balanced coverage of each file.
