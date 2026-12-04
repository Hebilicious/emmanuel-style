# Agent instructions

emmanuel.style is a personal site in a pnpm monorepo. `packages/site` is the site (Flamme, Vize, Vue),
`packages/api` the Cloudflare Worker behind it (favourites and star counts), `packages/schema` the GraphQL schema the
two share, and `packages/site-worker` the site's build as a Cloudflare Worker. The previous builds live on their own
branches: `legacy/astro` (Astro) and `legacy/nuxt` (Nuxt, older still).

Read [packages/site/DESIGN.md](packages/site/DESIGN.md) before you change the site: it holds the owner's requirements,
how the site works, and the traps found while building it.

## Branches and pull requests

- Never work directly on `main`. Changes go in through a pull request that is merged with a squash merge.
- Each issue or task gets its own branch and its own worktree in `.worktrees/<branch>`. Create it from `main` with
  `git fetch origin && git worktree add .worktrees/<branch> -b <branch> origin/main`, and do all the work in that
  worktree. Keep the main worktree as you found it: scratch scripts, logs and screenshots go under `.artifacts/` in the
  task worktree, or into the commit when they are review evidence.
- A new worktree does not run until it has the vendored Flamme builds, which git ignores: copy
  `vendor/flamme/*/dist` from the main checkout (or rebuild them with `pnpm -r --filter "./vendor/flamme/*" --no-sort --workspace-concurrency=1 build`),
  then `pnpm install --frozen-lockfile`.
- When you start a subagent, tell it which branch and worktree it uses: the parent's, or a new one that you name. The
  subagent does not choose.
- Commit titles and pull request titles are semantic: `type(scope): subject`, for example
  `fix(flamme): keep the blog's layout stable`. The types are `feat`, `fix`, `docs`, `style`, `refactor`, `perf`,
  `test`, `build`, `ci`, `chore` and `revert`. The pull request title and body become the commit on `main`.
- Push the branch and open a pull request against `main` with `gh pr create --base main --head <branch>`, before the
  first handoff. A pull request that closes an issue says `Closes #<number>` in its body.
- When a change is too large for one pull request, use `gh stack` (see
  [.agents/skills/gh-stack/SKILL.md](.agents/skills/gh-stack/SKILL.md), upstream's skill from `github/gh-stack`, kept
  byte-identical and excluded from oxfmt): one branch and one pull request for each layer, in one worktree. Use it
  when the work splits into layers that a reviewer can read one at a time.
- A branch that starts from another unmerged branch is a layer of a stack: use `gh stack`. Never open a pull request to
  `main` that holds the commits of another open pull request.
- Every command is a moon task, declared in the `moon.yml` of its package (`moon query tasks` lists them). The
  `package.json` files hold no scripts. A task names its tool directly (`vite`, `cf`), without `pnpm exec`: moon puts
  the workspace's binaries on the path.
- Every dependency version lives in the `catalog` of `pnpm-workspace.yaml`. A `package.json` names `catalog:` (or
  `workspace:*` for a package of this workspace), never a version.
- Before you hand off a pull request, run the checks by hand, so a failure is found before the push. CI
  ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs them on every pull request too:
  - `moon run site:typecheck api:typecheck`
  - `moon run site:test api:test`
  - `moon run site:content-check`
  - `moon run site-worker:deploy-check` (builds the site, packs it and runs a dry deploy)
  - `moon run root:format root:lint`
- Every handoff includes the clickable URL of the pull request, or of every pull request in its stack, each time,
  including handoffs after a review correction. Copy it from `gh pr view --json url` or `gh stack view`.
- Every handoff also includes the URL of one dev server, the site's, started from the task's worktree with
  `moon run site:dev -- --port <port>` and serving the commit being handed off, each time. That URL
  is the only server a handoff names: the worker (`moon run api:dev -- --port 8787`, from the same worktree)
  runs behind it when the change reads favourites or stars, and no built preview is needed. A server started from the
  main checkout or from another worktree does not count. Use port 4399 unless another worktree holds it, then the next
  free one. Restart the servers after a rebase or any other history rewrite in the worktree: they reload the
  intermediate states the rewrite passes through and can keep an old one. Open the dev server and check the change there
  before handing off; a handoff without it is incomplete.
- Restart the dev server after a file under `packages/site/src/pages` changes, by an edit or by the pre-commit hook's
  formatting: until Hebilicious/flamme#28 is fixed, such a change empties `.flamme/records/` and drops every route's
  loader. `ls .flamme/records` lists one module per page when the tree is whole.
- A human reviews each pull request. Hand off the pull request URL. Merge only after the human accepts the work, or
  when the human explicitly says to merge without review.
- One exception: a pull request that only carries an export from the career repository (the `.generated.ts` files under
  `packages/site/scripts/data/` and the rebuilt `packages/site/.content/content.ts`) is merged by the agent that
  opened it, once its CI passes, at Emmanuel's instruction.
- Each session owns its own branch. Do not push to, rebase or merge a branch that another session owns.
- The session that merges a branch makes CI pass on it. Rebase on `main`, fix what fails, and merge only when every
  check is green. Never skip or weaken a check to make it pass.
- To bring a branch up to date with `main`, rebase it and push it with `--force-with-lease`. Do not use
  `gh pr update-branch`: it adds a merge commit. Push only when `git status` shows no rebase in progress.
- Merge a stack with `gh stack merge <top pull request> --yes --squash`.
- Merging to `main` publishes: the same workflow deploys the API worker and then the site to emmanuel.style with `cf`
  (`packages/api/cloudflare.config.ts`, `packages/site-worker/cloudflare.config.ts`). Do not deploy by hand from a branch;
  `moon run site-worker:deploy-pr` uploads a preview instead. The workflow needs the repository secret
  `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`.
- "Merge" means the work is on `main` both locally and on `origin`: merge the pull request and pull `main`. It is one
  step: never stop halfway, and never ask whether to do the second half. `main` and `origin/main` are always the same
  commit: check before reporting a merge as done, and if you find them apart, pull.
- After the merge, remove the worktree with `git worktree remove .worktrees/<branch>`, and every other worktree made
  for the task (a baseline, a comparison).

Install the git hooks once per clone with `pnpm exec lefthook install`. The pre-commit hook formats the staged files
with oxfmt.
