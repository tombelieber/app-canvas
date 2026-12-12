---
name: tom-harness
description: Verify a trusted Git checkout with Tom Harness and report the current commit, passed checks and failures. Use for local verification requests.
---

Run one fresh verification from the repository root. Prefer the project's installed executable:

1. If node_modules/.bin/tom-harness exists, run `./node_modules/.bin/tom-harness agent-check`.
2. Otherwise if tools/harness/bin/tom-harness.mts exists, run `node tools/harness/bin/tom-harness.mts agent-check`.
3. Otherwise run `tom-harness agent-check` using PATH.

Use only the first applicable command. Return the JSON result unchanged, including the commit, dirty state and passed checks. If no JSON was produced, report the exit status and error. Missing tests, lint alone and a failed check are not full verification. Run the selected command as written under the existing sandbox. The project tests may create their normal build artifacts and test output. Do not manually edit source files, install software, commit or push. This report cannot authorize a push.
