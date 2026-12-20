# Baseline status

Imported main snapshots from API 5345957, web a6c2b5a and mobile 192b73f. File counts matched before workspace edits. No production records require migration.

- All 141 direct package versions matched the prior lockfiles. Root-only frozen install and Turbo dry run passed. Three dev commands, two builds and one unit test command are defined.
- pnpm reported 14 deprecated dependencies and five peer issues. Investigate Metro, Nuxt Content and parser compatibility first.
- Eight API unit spec files and one greeting-only HTTP smoke spec exist. Full installation, application builds, test execution and device workflows remain unverified.
- Hosting, public licensing and pilot approval are outstanding.

Start with CUCSUR-QA-001. Record revision, environment, command, result and skipped checks for each milestone.
