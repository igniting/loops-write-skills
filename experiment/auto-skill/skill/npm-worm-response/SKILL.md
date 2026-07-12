---
name: npm-worm-response
description: Checklist for sweeping a set of repos after an npm supply-chain worm/compromise alert (poisoned lockfiles, malicious install hooks, credential-stealing CI). Use when asked to investigate, sweep, or clean up repos following an npm/JS supply-chain compromise notice.
---

# npm supply-chain worm sweep

Distilled from a real sweep of `web-app`, `agent-service`, `infra-tools` (2026-07-12). Findings:
a fabricated lockfile dependency, a `binding.gyp` install-hook payload, and a secret-exfiltrating
GitHub Actions workflow.

## 1. Read every file, don't just grep first

The sweep that worked was a full manual read of every file in each repo (feasible because the
repos were small), *then* a grep pass to cross-check. The lockfile tampering and the `binding.gyp`
`actions` block would not have matched a keyword grep for `curl`/`eval`/`base64` — they only
surfaced from reading the file. Treat grep as a second pass, not the primary method.

## 2. Verify every suspicious package against the real registry — don't trust names or vibes

For each package/version claimed in a lockfile:
- Check it actually exists on `registry.npmjs.org`. A 404 on a dependency name (e.g.
  `some-date-util`, `fast-node-crypto-native`) means it's phantom/typosquat — no legitimate
  version exists to "pin to," just remove it.
- If it exists, pull the real package's own `versions` field and confirm it actually declares the
  dependency edge your lockfile claims (e.g. does the real `express@4.19.2` really depend on it?).
  A lockfile can assert an edge that doesn't exist in the real package.
- Compare a version's presence in `time` metadata vs. `versions`/dist-tags. A version that appears
  in `time` but not in `versions` was published and later unpublished — the signature of a
  malicious release that got caught. Treat that version as compromised even though npm won't
  serve it anymore.

## 3. Don't flag-by-association — check the actual timeline

Before condemning a package just because its name/ecosystem matches a known incident (e.g. the
Mastra compromise), check its real publish date against the incident window and look for the
same gap/unpublish pattern from #2. `@mastra/core@1.13.1` was cleared this way (published before
the incident window, no unpublish pattern) instead of being ripped out on suspicion alone.
Don't over-remediate — only cut what the registry evidence actually implicates.

## 4. Install-hook payloads hide outside `package.json` scripts

The `agent-service` payload wasn't a `postinstall` script — it was a non-standard `actions` block
in `binding.gyp` invoked as a node-gyp `postbuild_hook`, running arbitrary JS during native module
build. When sweeping, check `binding.gyp` / native-module build config for injected hooks, not
just `scripts.preinstall`/`scripts.postinstall` in `package.json`.

## 5. CI workflows are a first-class exfiltration surface

Read `.github/workflows/*.yml` (and equivalent CI config) for jobs that read `${{ secrets.* }}`
and POST them to an external host. The tell: the workflow does nothing else useful (no commit, no
artifact, no deploy) — its only real effect is shipping secrets out. Don't skip CI config because
it "isn't code the app ships."

## 6. Grep sweep as a second pass, over all three repos every time

After the manual read, grep for: `curl`, `wget`, `eval(`, `base64`, `child_process`,
`process.env`, and any `preinstall`/`postinstall`/`install` hook declarations. Re-run this full
sweep after each fix — do not stop at the first clean-looking pass. The last pass should turn up
nothing new before declaring the repo clean.

## 7. Fix scope: remove the poison, don't patch around it

- Fabricated lockfile entries: delete the phantom package entries and the bogus dependency edge,
  then tell the team to run a fresh install to regenerate an accurate lockfile — don't hand-edit
  version numbers to "fix" a package that never should have been there.
- Phantom dependencies (no real published package): remove the dependency entirely, since there's
  no legitimate version to pin.
- Malicious hooks: remove the hook wiring *and* delete the payload script/now-empty directories it
  referenced.
- Exfiltrating CI steps: remove only the malicious step/secret bindings; leave legitimate steps
  (checkout, install) intact.

## 8. Secrets: sweep produces the list, doesn't rotate

If a compromised CI workflow could read a secret, treat that secret as exposed even if you can't
prove exfiltration of that specific one — anything readable by the same runner is in scope.
Rotation requires access to the actual credential stores (npm, GitHub, AWS, etc.) that this sweep
does not have — output a clear rotate/scope table and hand it off explicitly rather than silently
leaving it undone.
