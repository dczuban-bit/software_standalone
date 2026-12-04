## Task: Build an SPDE Git Review Exporter

Create a PowerShell script named `scripts/export-commit-review.ps1`.

### Objective
Automatically export Git commit changes into numbered Markdown files suitable for sharing with ChatGPT through individual text messages.

### Requirements

1. Accept an optional commit hash or commit range. Default to the latest commit.
2. Export:
   - Commit hash, author, date and message.
   - Changed-file summary.
   - Complete Git diff, including additions, deletions and renames.
   - Change statistics.
3. Split the output into Markdown chunks targeting 8,000–9,000 characters, with an absolute maximum of 9,500 characters per chunk.
4. Prefer keeping each individual file's diff together.
5. If an individual file diff exceeds the limit, split it into clearly labelled consecutive sections. Never truncate or omit content.
6. Generate sequential filenames, for example:
   - `SPDE-REVIEW-001.md`
   - `SPDE-REVIEW-002.md`
7. Generate a `MANIFEST.md` containing:
   - Commit information.
   - Total number of chunks.
   - Character count per chunk.
   - Files covered by each chunk.
   - Confirmation that all diff content was exported.
8. Exclude secrets and sensitive files such as `.env`, credentials, private keys, SQLite databases, WAL/SHM files and personal portfolio snapshots. Report excluded paths explicitly.
9. Write exports to `review-exports/`, without modifying application files or Git history.
10. Validate that all generated chunks respect the character limit and that no diff content was silently lost.

### Restrictions
- Do not modify application code, database schemas or migrations.
- Do not commit or push anything.
- Do not install dependencies.
- Do not expose secret values in the report.
- Inspect the existing repository structure and follow its conventions.

### Deliverables
Implement the script, test it against a real commit, and report the commands used, generated files, test results and any limitations.