# Instructions for AI agents

Follow [CONTRIBUTING.md](CONTRIBUTING.md). The points that agents miss most:

- This repository is public. Write code, comments, commits, pull requests
  and documents in English. Never write secrets, server names, internal
  addresses or users' data.
- Work on a `<type>/<topic>` branch from the latest `master`; never push to
  `master`. Never merge, tag, release or change repository settings; a
  maintainer does that.
- Add attribution lines (`Co-Authored-By`, "Generated with") only if the
  person you work for wants them.
- Pull request titles follow Conventional Commits; they become the commit
  message on `master` and the changelog entry.
- Write the failing test first. Python tests: `uv run python manage.py test`.
  JavaScript unit tests: `pnpm test`.
  Browser smoke tests: `E2E_IMAGE=<image> e2e/run.sh` (see README).
- Run `make fix` before a commit and `make check` before a push.
- Read the design notes before changing access rules or calculations:
  [design/access-control.md](design/access-control.md) and
  [design/calculations.md](design/calculations.md). Update them with the
  code.
