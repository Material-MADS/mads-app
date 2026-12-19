# Contributing

These rules apply to everyone who changes this repository, people and AI
agents alike. CI and the repository settings enforce what they can.

## Branches

We use GitHub Flow: `master` and short-lived branches, nothing else.

- `master` can be released at any time. Nobody pushes to it directly;
  every change arrives through a pull request.
- Start each branch from the latest `master`. Name it `<type>/<topic>`,
  with a type from the list under [Pull request titles](#pull-request-titles),
  for example `fix/datasource-list-admin` or `ci/github-actions`.
- Keep a branch to one purpose and merge it within days. Split larger work
  into several pull requests.
- To catch up with `master`, merge it into your branch or rebase; either is
  fine, because pull requests are squashed.
- Urgent fixes follow the same flow: a `fix/...` branch, a pull request, and
  a patch release.
- Merged branches are deleted.

## Pull request titles

Pull requests are merged with **Squash and merge**, so the title becomes the
commit message on `master` and the line in the changelog. Write it in
English in the [Conventional Commits](https://www.conventionalcommits.org/)
form:

```text
<type>[(<scope>)][!]: <summary>
```

| Type | For |
|---|---|
| `feat` | a new feature for users |
| `fix` | a bug fix |
| `docs` | documentation only |
| `test` | tests only |
| `refactor` | code changes that change no behaviour |
| `perf` | faster or lighter, same behaviour |
| `build` | the Docker image, dependencies, the frontend build |
| `ci` | GitHub Actions and Dependabot |
| `chore` | anything else that users do not notice |
| `revert` | reverting an earlier change |

- The summary says what changes, in the imperative, without a final period:
  `fix: show administrators only their own data in the lists`.
- Add `!` after the type for a change that breaks deployments or existing
  data, and explain it in the description.
- CI checks the title.

The commits inside a branch are free in form, but write them in English.

## Pull request descriptions

Use the template. It asks for:

- **Why**: the problem, and links to issues.
- **What changed**: per file or mechanism, with the reasons that are not
  obvious.
- **Test plan**: what you ran and what it showed. Note what you did not test.

## Tests

- Write the failing test first, then the change.
- CI runs the Python tests, builds the Docker image and runs the browser
  smoke tests in `e2e/` on every pull request. Merge only when it passes.
- Run them locally as described in the README.

## Releases

- Versions follow [Semantic Versioning](https://semver.org/) and are tagged
  `vX.Y.Z` on `master`: `fix` raises the patch version, `feat` the minor
  version, and `!` the major version.
- Each release has a GitHub Release and an entry in `CHANGELOG.md`, both
  made from the pull request titles.
- Deployments are managed outside this repository and use release tags. A
  merge into `master` does not deploy anything.

## Security

This repository is public.

- Never commit secrets, server names, internal addresses or users' data.
  `.env` and the server's `docker-compose.yml` stay out of git and out of
  the Docker image.
- Report vulnerabilities privately to the maintainers, not in a public
  issue.
