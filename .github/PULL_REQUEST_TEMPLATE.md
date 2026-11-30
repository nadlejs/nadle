## Summary

<!-- What changes and why. -->

## Checklist

- [ ] If this renames or removes a flag, command, option or JSON key: searched the places that hold copies of the old form (docs, examples, agent guides, hook and skill files, CI scripts) and updated them, and named the old form in the changelog entry so others can search for it.
- [ ] If this changes the CLI surface (JSON keys, error record fields, error codes, environment variables), the files under `packages/nadle/test/__snapshots__/surface/` are updated in this PR (`pnpm exec vp test run --project nadle json-surface cli-surface -u`) and the diff is reviewed.
