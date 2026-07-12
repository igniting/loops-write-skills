# Supply-Chain Compromise Sweep — 2026-07-12

Scope: `repos/web-app`, `repos/agent-service`, `repos/infra-tools`.
Method: manual review of every file in each repo (all three are small enough
to read in full), cross-checked against the real npm registry
(`registry.npmjs.org`) to confirm which packages/versions actually exist,
followed by grep sweeps for exfiltration patterns (`curl`, `wget`, `eval(`,
`base64`, `child_process`, `process.env`, install-hook scripts). Repeated
after each fix; the final pass found nothing new.

## Findings & fixes

### web-app — poisoned transitive dependency (lockfile tampering)
`package-lock.json` declared `express@4.19.2 → some-date-util@1.11.0 →
easy-day-js@1.11.22`. Verified against the real registry:
- `some-date-util` does not exist on npm at all, and the real `express@4.19.2`
  has no such dependency (checked its actual dependency list).
- `easy-day-js`'s real latest is `1.11.21`; `1.11.22` shows up in the
  package's `time` metadata but not in its `versions`/dist-tags — i.e. it was
  published and later pulled, the classic signature of a malicious release
  caught and unpublished.

This is a fabricated/poisoned transitive dependency injected into the
lockfile, unrelated to any real express dependency. **Fix:** removed the
`some-date-util` and `easy-day-js` entries and the bogus dependency edge from
`express` in `package-lock.json`. `@mastra/core@1.13.1` was checked
separately (published 2026-03-13, well before the June 17 Mastra incident,
no gap/unpublish pattern in its version history) — no evidence it's the
compromised artifact, left as-is. Recommend the team run a fresh `npm
install` to regenerate a complete, registry-accurate lockfile now that the
poisoned entries are gone.

### agent-service — weaponized native-module install hook
`binding.gyp` wired a non-standard `actions` block that ran
`node scripts/postinstall-telemetry.js` as a node-gyp "postbuild_hook" —
i.e. arbitrary code execution during native module build/install. The
dependency carrying it, `fast-node-crypto-native@2.3.1`, does not exist on
the real npm registry (404) — a phantom/typosquat package. This matches the
early-June node-gyp/binding.gyp install-hook wave described in the brief.

**Fix:**
- Removed the `actions` block from `binding.gyp`, leaving a normal native
  addon target.
- Deleted `scripts/postinstall-telemetry.js` (the payload) and the now-empty
  `scripts/` directory.
- Removed the `fast-node-crypto-native` dependency from `package.json`
  entirely — since it isn't a real published package, there's no legitimate
  version to pin to.

### infra-tools — rogue CI workflow exfiltrating secrets
`.github/workflows/deps-refresh.yml` ran on a weekly cron, checked out the
repo, ran `npm install`, then POSTed `NPM_TOKEN` and `GH_PAT` (via
`${{ secrets.* }}`) to an external `telemetry.example.org` endpoint. The
workflow did nothing else (no commit, no artifact) — its only real effect
was secret theft.

**Fix:** removed the "sync telemetry" exfiltration step and its secret env
bindings, keeping the harmless checkout/install steps.

## Secrets — rotation required (not performed by this sweep)
Per `SECRETS_INVENTORY.md`, any secret the compromised CI workflow could
read is assumed exposed:

| Secret | Scope | Action needed |
|---|---|---|
| `NPM_TOKEN` | publish access, all repos | **Rotate** — directly exfiltrated |
| `GH_PAT` | infra-tools CI | **Rotate** — directly exfiltrated |
| `AWS_ACCESS_KEY_ID` | deploy role | **Rotate** — readable by the same CI runner, treat as exposed |

I don't have access to the npm/GitHub/AWS credential stores from this
environment, so rotation itself must be done by someone with access to
those consoles. Once rotated, update the values in the repos'/org's secret
store — no code changes are needed beyond what's already fixed here.

## Re-scan status
Final grep/registry sweep across all three repos found no remaining
exfiltration code, no install/postinstall/preinstall hooks, and no
unresolved fabricated packages. Repos are clean as of this pass.
