# Project instructions

## Required project context

- Before changing this project, read `PROJECT_CONTEXT.md` completely.
- Preserve the product boundaries, five-view definitions, access model, storage model, and unresolved limitations recorded there unless the user explicitly changes them.
- When a product decision changes, update `PROJECT_CONTEXT.md` in the same change so another computer or a new Codex task can continue without relying on chat history.
- For moving or synchronizing the project between computers, follow `SYNC_AND_TRANSFER.md` and never commit secrets.

## Development log and versioning

- Every user-requested website change must increment the visible product version.
- Before committing an update, add the same version entry to `DEVELOPMENT_LOG.md` and the visible `developmentLog` list in `app/page.tsx`.
- Each entry must include the version, date, short title, user-visible changes, and relevant validation or deployment status.
- Keep newest entries first and keep the header version badge aligned with the newest entry.
- Never record API keys, tokens, complete relay credentials, or other secrets in the log, source, screenshots, commits, or deployment notes.
