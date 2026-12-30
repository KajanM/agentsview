# Fork maintenance

Use this runbook to carry the fork's changes onto a new upstream version. Keep
this list current when a fork patch changes or upstream makes it redundant. Use
commit subjects to find patches: rebasing changes their IDs.

## Fork patches

### Pi transcript emphasis

Commits: `feat(transcript): render Pi assistant status pills` and
`feat(transcript): prefix Pi status pills with icons`.

- [MessageContent.svelte](../../frontend/src/lib/components/content/MessageContent.svelte)
  enables emphasis for Pi assistant prose only. Preserve the role and agent
  checks when upstream moves or rewrites transcript components.
- [markdown.ts](../../frontend/src/lib/utils/markdown.ts) and
  [pi-emphasis.ts](../../frontend/src/lib/utils/pi-emphasis.ts) decorate
  parsed Markdown before sanitization. Keep rendering cache entries separate
  for styled and unstyled output. Leave code, escapes, links, and unknown
  markers literal.
- In-session Find computes offsets using the ordinary Markdown text. Keep the
  pill delimiters in the DOM but hide them visually; prefix icons are
  decorative SVGs with no text. Preserve Find's offset contract if upstream
  changes how it indexes text. Copy and exports keep the source Markdown. This
  patch has no parser, API, or archive changes.

### Linux Go SDK installer

Commit: `build(dev): add a Linux Go toolchain installer`.

[install-go.sh](../../scripts/install-go.sh) uses upstream's `go.mod` as the
version source, verifies the official download, and installs without sudo. Keep
its refusal to replace unmanaged `go` and `gofmt` commands. When upstream bumps
Go, take that `go.mod` change rather than adding a second version pin.

## Upstream update

1. Check the worktree and branch with `git status --short --branch`. Use
   `upstream` as the source and `origin` as the fork. Identify the target
   release or upstream commit and record the current fork tip and common base.
1. List the fork commits not already in the target. Follow
   [Contributing](../contributing.md#repository-model) on an approved
   integration branch. Leave published history alone unless the user
   explicitly authorizes rewriting it. Keep the current branch and running
   daemon available while validating the candidate.
1. Resolve each conflict by preserving the new upstream behavior and carrying
   the fork contract above into the new code. Reapply the smallest change at
   the current upstream integration point instead of restoring an older file.
   Inspect the original patch and tests. If upstream already provides an
   equivalent feature, verify the contract before dropping the patch. Use
   `git range-diff` to check that every original fork patch was carried
   forward or deliberately retired.
1. Run the relevant checks below. Try the candidate with a synthetic Pi session
   or an isolated archive copy. Replacing the running daemon is a separate
   step: check for archive upgrades and get permission before touching live
   data or replacing the installed binary.

```bash
make test-frontend TEST_ARGS='src/lib/utils/markdown.test.ts src/lib/components/content/MessageContent.test.ts src/lib/search/block-text.test.ts'
bash scripts/install-go_test.sh
make build DISTRIBUTION=local
```

Use `DISTRIBUTION=local` for the deployed fork so the built-in updater cannot
replace the custom binary with a stock release. Report the target revision,
patches kept or retired, checks run, and what (if anything) was deployed.
