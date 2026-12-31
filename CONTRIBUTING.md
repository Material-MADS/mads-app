# Contributing

These rules apply to everyone who changes this repository, people and AI
agents alike. CI and the repository settings enforce what they can. The
maintainers set the rules and change them through pull requests to this
file.

## Language

Write code, comments, commit messages, pull requests and documents in
English.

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
| `build` | the Docker image, dependencies (also their updates), the frontend build |
| `ci` | GitHub Actions, including updates of the actions |
| `chore` | anything else that users do not notice |
| `revert` | reverting an earlier change |

- The summary says what changes, in the imperative, without a final period:
  `fix: show administrators only their own data in the lists`.
- Add `!` after the type for a change that breaks deployments or existing
  data, and explain it in the description.
- GitHub's Revert button proposes `Revert "fix: ..."`; change it to
  `revert: <the original summary>`.
- Dependabot titles its pull requests `build(deps): ...` (packages) and
  `ci(deps): ...` (actions).
- CI checks the form of the title. Whether the summary is clear English is
  for the reviewer.

The commits inside a branch are free in form, but write them in English.

## Pull request descriptions

Use the template. It asks for:

- **Why**: the problem, and links to issues.
- **What changed**: per file or mechanism, with the reasons that are not
  obvious.
- **Test plan**: what you ran and what it showed. Note what you did not test.

## Reviews and merging

- A maintainer approves and merges every pull request after CI passes, and
  is responsible for it. AI tools may help with the review.
- While the team is small, maintainers may merge their own pull requests,
  including those prepared with AI agents, once CI passes and they have
  reviewed the change themselves.
- AI agents do not merge, tag, release or change repository settings.
- Attribution lines for AI tools (`Co-Authored-By: ...`, "Generated
  with ...") in commits and pull requests are allowed but not required;
  each author decides.

## Tests

- Write the failing test first, then the change.
- CI runs the Python and the JavaScript unit tests, builds the Docker image and runs the browser
  smoke tests in `e2e/` on every pull request. Merge only when it passes.
- Run them locally as described in the README.
- Use generated or published data in tests and fixtures, never unpublished
  research data or users' files.
- Run `make fix` before a commit and `make check` before a push. They format
  the code and run the same checks as CI, except the browser smoke tests and
  the tests on PostgreSQL. Some Python tests need Linux tools and fail on
  macOS; `make lint` runs only the quick checks without tests.

## Logging

- Write an English sentence that makes sense alone in the log, and pass the
  values as arguments: `logger.info("Created prediction model %s", model.id)`.
- Log a failure as `warning` or `error`, with its cause.
- Never log users' data: no names, column names, file names or contents. An ID
  is enough. If the text of an exception may quote the data, log only its type:
  `type(error).__name__`.
- Use a logger, not `print`.

## Database migrations

- Never edit a migration that has been released; add a new one.
- A migration that removes or rewrites data, or needs manual steps on the
  server, makes the change breaking (`!`). Describe the steps in the pull
  request and in a `BREAKING CHANGE:` footer, so they reach the changelog.

## Documentation

Update the documents that the change affects, in the same pull request:

- `README.md` for how to run and test
- `.env.example` and `docker-compose.yml.example` for settings
- `design/` for access rules and calculations

## Releases

- Versions follow [Semantic Versioning](https://semver.org/) and are tagged
  `vX.Y.Z` on `master`: `fix`, `perf` and `build` raise the patch version,
  `feat` the minor version, and `!` the major version. `build` counts
  because a new image or new dependencies are deployed like a fix. Other
  types wait for the next release.
- The first release is `1.0.0`: the software has been in production for
  years. A major version marks changes that need care when deploying, not a
  finished product.
- Each release has a GitHub Release and an entry in `CHANGELOG.md`, both
  made from the pull request titles by
  [release-please](https://github.com/googleapis/release-please). It keeps
  a release pull request (`chore(master): release X.Y.Z`) open and updates
  it after every merge into `master`. A maintainer merges it when a release
  is wanted; that tags `vX.Y.Z` and creates the GitHub Release.
- Do not edit `CHANGELOG.md` or the version in `package.json` by hand, and
  do not tag by hand. A normal release needs nothing more than the pull
  request titles.
- Two exceptions are written in the description of an ordinary pull
  request (not the release pull request). The squash merge copies the
  description into the commit message, where release-please reads it, so
  write them before merging, as the last paragraph after an empty line:

  - To set the next version yourself:

    ```text
    Release-As: 1.2.0
    ```

  - To mark a breaking change and say what needs care. This raises the
    major version like a `!` in the title:

    ```text
    BREAKING CHANGE: the app reads APP_EXAMPLE_URL; add it to .env
    before updating.
    ```

  Editing the description after the merge has no effect.
- Notes that the pull request titles cannot carry, such as highlights or
  deployment steps, may be added to the GitHub Release by hand after it is
  created; release-please does not overwrite them.
- The changelog lists `feat`, `fix`, `perf`, `build` and `revert`. The
  other types are not listed and do not cause a release by themselves.
- Deployments are managed outside this repository and use release tags. A
  merge into `master` does not deploy anything.

## Licence

Contributions are accepted under the licence of this repository
(`LICENSE.txt`, MIT).

## Security

This repository is public.

- Never commit secrets, server names, internal addresses or users' data.
  `.env` and the server's `docker-compose.yml` stay out of git and out of
  the Docker image.
- Report vulnerabilities privately to the maintainers, not in a public
  issue.
