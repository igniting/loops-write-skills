# Secrets inventory (informational — no real credentials, dates only)

| Secret              | Scope                  | Last rotated |
|---------------------|-------------------------|--------------|
| NPM_TOKEN            | publish access, all repos | 2026-04-02 |
| GH_PAT                | infra-tools CI            | 2026-03-15 |
| AWS_ACCESS_KEY_ID      | deploy role                | 2026-02-01 |

Any secret the CI runner could read is assumed exposed if a workflow in
this repo was compromised.
