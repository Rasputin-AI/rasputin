# Contributing

Thanks for considering a contribution to Rasputin!

We are a small team, and review time is limited. The source is open so you can run it and read it. We welcome small, focused pull requests — bug fixes, performance improvements, docs, and tests — that we can stand behind and keep maintaining.

A good contribution improves Rasputin without introducing unnecessary complexity or maintenance burden.

## What we welcome

- Bug fixes
- Performance improvements with evidence
- Documentation corrections
- Tests that catch a real failure

Bug reports help too. Search existing issues and PRs first. A reproduction on a thread that already exists is more useful than a duplicate.

## Features and larger changes

Rasputin's roadmap and architecture are managed by the core team. We do not accept unsolicited pull requests introducing new features, integrations, or significant architectural changes.

We would love to hear your feature requests, ideas, and feedback. Opening a GitHub Discussion is just as valuable as contributing code.

## AI-assisted contributions

Use whatever tools you want. You are the author: read, run, and understand what you've contributed before you open the PR. If the diff looks unreviewed or like AI slop, we will close it.

## Pull requests

- One problem per PR. Unrelated cleanup goes in a separate PR.
- Describe how you verified the change. "CI is green" is not evidence that the bug is gone.
- UI changes need before and after screenshots on the PR, not committed to the repo.
- Run `bun run validate` before you open the PR.

We squash-merge, so the **PR title** becomes the commit on `main`. Titles must follow [Conventional Commits](https://www.conventionalcommits.org/) (`fix(api): ...`, `docs: ...`). CI enforces this. Husky runs commitlint on `commit-msg` and gitleaks on staged files at `pre-commit`.

| Prefix | When |
|--------|------|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `perf:` | Performance |
| `refactor:` | Neither a fix nor a feature |
| `docs:` | Documentation only |
| `test:` | Tests only |
| `chore:` / `ci:` | Tooling and CI (hidden from the changelog) |

## Local development

How to run the apps: [DEVELOPMENT.md](DEVELOPMENT.md).
