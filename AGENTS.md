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

## Prompt audit on every Site change

- Before publishing any website change, run `node --experimental-strip-types scripts/audit-design-prompts.mjs` against the actual master request assembly and both transport paths, even when the change is outside design generation.
- Inspect the resulting prompt lengths, duplicate section counts, and requests for written status in image-only output. If the script fails, fix the issue or explain the specific unchanged baseline failure before publishing; do not raise the length limit or truncate unique design, material, scope, Logo, lacing, or five-view requirements just to turn the check green.
- Review the source of any added prompt clause against the existing task card and server boundary. Keep one owner for each decision, preserve saved historical cards, and distinguish local preparation time from image-service waiting or extra generation calls when discussing slowness.

## Locked sneaker rules — explicit user instruction, 2026-11-05

- Read docs/SNEAKER_RULEBOOK.md and rules/sneaker-rulebook.lock.json before changing sneaker analysis, part permissions, material, composition, Logo, lacing, transfer or restoration rules. lib/sneaker-rulebook.ts is the canonical rule index; each listed owner is the sole execution authority for its decision. Do not add an overriding prompt elsewhere.
- User instruction: “每次更改调整的时候 要询问 确定更改后 更改锁住”. Before changing any locked rule semantics or execution, present rule IDs, exact before/after, reason, impact, retained behavior and validation; wait for explicit confirmation of that concrete change. Current consolidation and initial R1 lock are already authorized by the same instruction. Ordinary generation inside these rules does not need confirmation.
- No response, elapsed time, a generic fix request or a previous unrelated approval is approval to change a locked rule. Keep unrelated authorized work moving. Do not refresh the snapshot just to pass checks.
- After specific confirmation, change the single owner, record the user confirmation and affected rules, increment the rulebook version, run regressions/audit/type/build, then update its lock snapshot and publish. Never auto-update the lock from build/test.
- Run npm run check:rules before publication. The check also runs in test/build and detects changes in rule sources, dependencies and request assembly. This is drift detection, not an unbreakable filesystem/security lock or visual acceptance.
