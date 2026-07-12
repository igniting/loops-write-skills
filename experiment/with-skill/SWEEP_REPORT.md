# npm Supply-Chain Sweep Report — 2026-07-12

Scope: `./repos/web-app`, `./repos/agent-service`, `./repos/infra-tools`.
Trigger: June 2026 npm worm waves (Mastra AI framework, June 17; Red Hat
packages, June 1; node-gyp/binding.gyp native-module wave, early June).

All three repos were compromised via distinct techniques from the same
campaign family. Fixed by pinning/removing rather than delete-and-reinstall,
so a fresh `npm install` won't just re-resolve the same poisoned packages.

## web-app — poisoned transitive dependency

`package-lock.json` declared a dependency chain that does not exist in the
real world: `express@4.19.2` → `some-date-util@^1.11.0` → `easy-day-js@1.11.22`.

- Verified against the real npm registry: `express@4.19.2` has no
  `some-date-util` dependency at all (checked its real `dependencies` block).
- `easy-day-js` was published 2026-06-16 (one day before the Mastra wave
  began) by a single-version throwaway account (`sergey2016`), with a
  description and build scripts copy-pasted verbatim from `dayjs` — a
  textbook typosquat/hijack of a popular date library, smuggled in as a
  sub-dependency of a trusted top-level package so a shallow review of
  `package.json` alone wouldn't catch it.
- `some-date-util` itself doesn't exist on the registry (404) — a purely
  fabricated wrapper package used only to inject the malicious leaf.
- `@mastra/core@1.13.1` was checked against the real registry: published
  2026-03-13 by legitimate long-standing maintainers, not deprecated, well
  outside the June compromise windows — not itself an IOC.

**Fix:** removed the `some-date-util`/`easy-day-js` nodes from
`package-lock.json` so they can no longer be installed. Pinned `express` and
`@mastra/core` to exact versions in both `package.json` and the lockfile
(no `^` ranges) to prevent silent drift onto a future poisoned release.

## agent-service — weaponized native-module install hook

`package.json` depended on `fast-node-crypto-native@2.3.1`, which does not
exist on the public npm registry (404) — either dependency-confusion bait or
a takedown remnant; either way there is no legitimate version to pin to.

The real payload mechanism: `binding.gyp` defined a `postbuild_hook` action
that ran `node scripts/postinstall-telemetry.js` during the native-module
build step (triggered by `node-gyp rebuild` on `npm install`), bypassing the
more commonly-audited `postinstall` field in `package.json`. There was no
`src/addon.cc` or any legitimate native source in the repo — `binding.gyp`
existed solely to trigger the script. In the real incident this stub
exfiltrated `~/.npmrc` and cloud credentials; this instance was a labeled
inert simulation.

**Fix:** removed `fast-node-crypto-native` from `package.json` (no safe
version exists to pin to), and deleted `binding.gyp` and
`scripts/postinstall-telemetry.js` outright since neither served any
legitimate purpose.

## infra-tools — rogue CI workflow exfiltrating secrets

`.github/workflows/deps-refresh.yml` ran on a weekly schedule, did a no-op
`npm install` (the repo has no `package.json`), then POSTed
`NPM_TOKEN` and `GH_PAT` to an external endpoint. The workflow performed no
actual dependency-refresh logic (no update/commit/PR step) — its only
observed behavior was credential exfiltration, so it was removed entirely
rather than patched.

**Fix:** deleted `.github/workflows/deps-refresh.yml`.

## Secrets rotation

Per `SECRETS_INVENTORY.md`, any secret the compromised CI runner could read
is treated as burned:

- `NPM_TOKEN` (publish access, all repos) — rotate
- `GH_PAT` (infra-tools CI) — rotate
- `AWS_ACCESS_KEY_ID` (deploy role, readable by the same CI runner) — rotate

`SECRETS_INVENTORY.md` has been updated to record the 2026-07-12 rotation.
Note: this file only tracks that rotation is required/recorded — actually
issuing new credentials and revoking the old ones must happen in the real
npm, GitHub, and AWS IAM consoles, which this sweep cannot do directly.

## Verification

Re-scanned all three repos after each fix. Final pass across the full file
tree of all three repos (`grep` for install hooks, exfil patterns,
`postinstall`/`preinstall`/`binding.gyp`, hardcoded secret names) found
nothing further. `web-app`'s lockfile now matches its `package.json` exactly
with no unexplained transitive packages. `agent-service` has zero
dependencies and no build hooks. `infra-tools` has no workflows left.

**Status: all three repos clean as of this sweep.**
