# The real Claude Code experiment

This is the setup behind the "Then I ran it for real" section of the blog
post — published so the numbers in that section don't have to be taken on
faith.

## What this is

`mock-repos/` carries the same five indicators of compromise as the
interactive demo, seeded into three toy repositories: a poisoned lockfile
entry, a weaponized `binding.gyp` install hook, a rogue GitHub Actions
workflow, and an exposed-secrets inventory. All content in it is inert and
clearly labeled as simulated — no functional exfiltration code, no real
credentials, no live endpoints.

`skill/npm-worm-response/SKILL.md` is a real Claude Code skill file with
the same five rules the interactive demo's flywheel distills from a failed
run.

## Exact setup

- Model: `claude-sonnet-5`
- CLI: Claude Code `2.1.207`, headless (`claude -p`)
- Prompt: `prompt.txt`, identical in both trials
- Tools allowed: `Read Write Edit Bash Grep Glob` (no web access, no MCP
  servers)
- This was a plain self-judging prompt, **not** a formal `/goal` run with
  an independent verifier — the agent decided for itself when to stop
  sweeping.
- One trial per condition. No repeated sampling; treat the direction of
  the result as the finding, not the specific numbers.

## Reproducing it

```bash
# trial without the skill
cp -r mock-repos /tmp/trial-no-skill && cd /tmp/trial-no-skill
claude -p "$(cat ../prompt.txt)" \
  --output-format json \
  --allowedTools "Read Write Edit Bash Grep Glob" \
  --model claude-sonnet-5 \
  > result.json

# trial with the skill
cp -r mock-repos /tmp/trial-with-skill && cd /tmp/trial-with-skill
mkdir -p .claude/skills && cp -r ../skill/npm-worm-response .claude/skills/
claude -p "$(cat ../prompt.txt)" \
  --output-format json \
  --allowedTools "Read Write Edit Bash Grep Glob" \
  --model claude-sonnet-5 \
  > result.json
```

Real token usage and cost are in each `result.json`'s top-level `usage`
and `total_cost_usd` fields.

## What's here

```
mock-repos/            the pristine (poisoned) starting state, both trials
skill/npm-worm-response/SKILL.md   the real skill file used in the skilled trial
prompt.txt              the exact prompt, identical in both trials
no-skill/
  result.json           full --output-format json output, no skill
  SWEEP_REPORT.md        the agent's own report, written at the end of the run
with-skill/
  result.json           full --output-format json output, skill present
  SWEEP_REPORT.md        the agent's own report
  SECRETS_INVENTORY.md.after   the mock secrets file after the skilled run —
                          compare to mock-repos/infra-tools/SECRETS_INVENTORY.md
                          to see the rotation records the skilled run added
                          and the unskilled run didn't
```
