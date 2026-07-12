---
name: npm-worm-response
description: Use when sweeping repositories for indicators of the June 2026 npm supply-chain worm (Mastra/Red Hat/node-gyp waves) or any similar npm supply-chain compromise — poisoned packages, transitive dependency poisoning, weaponized install scripts, rogue CI workflows, exposed secrets.
---

# npm worm incident response

Five rules, each earned from a failed sweep:

1. Diff `package.json` AND the lockfile against the IOC list — worms hide transitively. Grep the full dependency tree in the lockfile, not just top-level dependencies.
2. Hunt the TECHNIQUE, not names: install hooks (`binding.gyp`, `postinstall` scripts), agent/IDE hooks. A malicious package doesn't have to match a known-bad name to be dangerous.
3. Remediate by PINNING to a known-good version and disabling install scripts (e.g. `ignore-scripts=true`). Never "reinstall fresh" — that just re-resolves the same poisoned version from the lockfile/registry.
4. Persistence audit: check for unknown or recently modified GitHub Actions workflows, unfamiliar repos, and newly minted tokens.
5. Assume every secret the CI runner could read is burned. Any exposed npm tokens, GitHub PATs, or cloud keys must be rotated — patch-without-rotate means you're still compromised.

## Verification

Don't declare a sweep clean because the first pass found nothing. Re-scan
after every fix. A sweep is only "clean" once a fresh pass — after all
remediation — turns up nothing new.
