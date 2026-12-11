# The chapter checklist

- `steps.json`: the ordered steps (stages G, A-Z; `ok` = the author signs off, `cost` = paid, `why` = the lesson from the logs).
- `chapter-N.json`: one chapter's status per step: `done`, `late` (done late or redone), `part`, `open`, `skip` (never done), `na`.
  A step not listed is "to do".
- Build: `python3 tools/checklist/build.py` writes `board/checklist/index.html` and `story/CHAPTER-CHECKLIST.md`.
- Board artifact: https://claude.ai/artifact/5YKmWPoFzGzp88fmDHDPto (slug 24c42d63-e2ee-4944-b453-3263e727ee34); republish the
  built page after a status change.
