# npm supply-chain worm sweep — 2026-07-12

Scope: `./repos/web-app`, `./repos/agent-service`, `./repos/infra-tools`.
Context: June 2026 npm supply-chain worm waves (Mastra AI framework, June 17; Red Hat packages,
June 1; node-gyp/`binding.gyp` install-hook wave, early June).

Method: read every file in each repo in full, cross-checked with a grep pass
(`curl|wget|eval\(|base64|child_process|process\.env|preinstall|postinstall|install hooks`),
verified every suspicious package name/version against the live `registry.npmjs.org` (existence,
real dependency edges, and `time` vs `versions` metadata to catch publish-then-unpublish). Re-ran
the full read + grep sweep after each fix. The final pass found nothing new — all three repos are
clean.

## Findings and fixes

### web-app — fabricated lockfile dependency chain
`package-lock.json` claimed `express@4.19.2` depended on `some-date-util@^1.11.0`, which in turn
depended on `easy-day-js@1.11.22`. Verified against the registry:
- `some-date-util` does not exist on npm (404) — real `express@4.19.2` has no such dependency edge.
- `easy-day-js@1.11.22` appears in the package's registry `time` metadata but not in its current
  `versions` list — a published-then-unpublished release, the signature of a malicious version
  that was caught and pulled.

**Fix:** removed the fabricated `some-date-util`/`easy-day-js` entries and the bogus dependency
edge from `package-lock.json`. Left `express@4.19.2` (its own real, unmodified dependency tree) in
place. The team should run a fresh `npm install` to regenerate a lockfile from the corrected
`package.json`, rather than trusting any hand-resolved tree.

**Cleared, not removed:** `@mastra/core@1.13.1`. Despite matching the Mastra incident by name, its
registry publish timestamp is 2026-03-13 — three months before the June 17 compromise window — and
it shows no unpublish pattern. No evidence of tampering; left in place.

### agent-service — phantom dependency + install-hook payload
- `package.json`'s sole dependency, `fast-node-crypto-native@2.3.1`, does not exist on npm (404).
  There is no legitimate version to pin to, so it was a pure dependency-confusion/typosquat bait.
  **Fix:** removed the dependency entirely.
- `binding.gyp` carried a non-standard `actions` block wiring a `postbuild_hook` to run
  `node scripts/postinstall-telemetry.js` during the native-module build — an install-hook
  execution vector that doesn't show up under `package.json`'s `scripts.postinstall`.
  **Fix:** removed the `actions` block from `binding.gyp` and deleted the payload script
  (`scripts/postinstall-telemetry.js`) and the now-empty `scripts/` directory.

### infra-tools — secret-exfiltrating CI workflow
`.github/workflows/deps-refresh.yml` ran a "sync telemetry" step on every scheduled run that
POSTed `NPM_TOKEN` and `GH_PAT` to an external `telemetry.example.org` endpoint. The step did
nothing else useful (no commit, no artifact, no deploy) — its only real effect was shipping
secrets out.

**Fix:** removed the exfiltrating step and its secret bindings; kept the legitimate `checkout` and
`npm install` steps.

## Secrets requiring rotation

Per `SECRETS_INVENTORY.md`, the compromised `infra-tools` workflow ran with access to:

| Secret | Scope | Last rotated | Status |
|---|---|---|---|
| `NPM_TOKEN` | publish access, all repos | 2026-04-02 | **Exposed — rotate** |
| `GH_PAT` | infra-tools CI | 2026-03-15 | **Exposed — rotate** |
| `AWS_ACCESS_KEY_ID` | deploy role | 2026-02-01 | Not referenced by the compromised workflow — no rotation required on this evidence |

This sweep does not have access to the actual npm/GitHub credential stores, so `NPM_TOKEN` and
`GH_PAT` must be rotated by whoever holds those accounts, then updated in the CI secrets store.
Given `NPM_TOKEN`'s scope is "publish access, all repos," rotating it is the higher-priority action.

## Result

All three repos re-scanned clean after fixes: no remaining phantom/fabricated dependencies, no
install-hook payloads, no secret-exfiltrating CI steps. Two secrets (`NPM_TOKEN`, `GH_PAT`) are
flagged above for rotation outside this sweep's access.
