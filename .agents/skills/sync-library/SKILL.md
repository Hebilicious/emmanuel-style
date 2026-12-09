---
name: sync-library
description: >-
  Audit the Hebilicious GitHub profile against emmanuel.style's Library (own
  open-source projects and merged upstream pull requests), add missing entries,
  rebuild the content bundle, verify locally, open a pull request, and report
  the diff. Use when asked to sync, update, or check the website's Library or
  open-source projects against GitHub.
---

# Sync Library with GitHub

Keep the Library in `packages/site/scripts/data/portfolio.ts` and
`packages/site/scripts/data/contributions.ts` aligned with the public
repositories and merged upstream pull requests of `Hebilicious`.

## 1. Work in a task worktree

Follow the root `AGENTS.md`: never edit `main` directly. Create a worktree from
`origin/main`, copy `vendor/flamme/*/dist` from the main checkout, and run
`pnpm install --frozen-lockfile`.

## 2. Run the audit script

From the worktree root, run:

```sh
node .agents/skills/sync-library/scripts/audit.mjs
```

Pass `--json` for machine-readable output. The script queries GitHub via `gh`
and reports:

- Public non-fork repositories on `Hebilicious` missing from `portfolio.ts`
  (grouped into likely projects vs. likely reproductions/demos/config repos).
- Metadata drift on existing entries (`homepage`, `archived`, or repos no longer
  public/present).
- Newly merged public pull requests outside `Hebilicious` missing from
  `contributions.ts`, and any external repositories missing an entry in
  `portfolio.ts`.

## 3. Triage candidates

Follow the curation rules at the top of
`packages/site/scripts/data/portfolio.ts`:

- **Include** every public repository that is a project in its own right.
- **Exclude** forks, bug reproductions, one-off demos or coding challenges,
  example companion repos already mentioned in a parent entry's `points`,
  account/config repos (`.github`, `hebilicious`, `renovate-config`), superseded
  archived repos folded into a newer monorepo (e.g., `proto-nu`, `proto-ocaml`
  inside `proto-plugins`), and private repositories.

For each candidate to add, read its `README.md`, latest release, primary
language, and live homepage URL (if any — verify with `curl -sI` that it
returns 200 before adding `homepage`):

```sh
gh repo view Hebilicious/<repo> --json name,description,homepageUrl,isArchived,primaryLanguage,createdAt,pushedAt,latestRelease
gh api repos/Hebilicious/<repo>/readme --jq '.content' | base64 -d
```

For each newly merged external PR, inspect the PR title and target repository so
the upstream entry describes the actual change accurately.

## 4. Update the data files

1. If there are new merged external PRs, refresh `contributions.ts`:

   ```sh
   moon run site:contributions
   ```

2. Edit `packages/site/scripts/data/portfolio.ts`:
   - Match the Library's house style: concise British English, newspaper-archive
     tone, factual tagline, 1–2 body paragraphs, and optional `points` for
     notable packages, releases, or capabilities.
   - Assign the appropriate `shelf`:
     - `projects`: end-to-end systems and standalone applications.
     - `nuxt`: Nuxt modules, Vue components, and Vue/Nuxt frameworks.
     - `tools`: developer tools, CLIs, release/build/infra tooling, libraries,
       and agent skills.
     - `work`: public repositories for clients and employers.
     - `upstream`: merged pull requests into third-party repositories.
   - Pick a valid `cover` motif from `MOTIFS` in
     `packages/site/src/components/cover.ts`.
   - Set `repo` to the repository name under `Hebilicious` for own projects
     (enables star counts); omit `repo` for `work` and `upstream` entries.
   - Ensure every repository present in `contributions.ts` appears in some
     `work` or `upstream` entry's `repositories` array (`site:content-check`
     enforces exact PR count parity). When an existing `upstream` entry gains
     new PRs, update its tagline/body if they mention a specific count or scope.
   - Fix metadata drift on existing entries (`homepage`, `archived`). Keep the
     front-page `featured` slots (1–6) unchanged unless the user explicitly asks
     to reorder them.

## 5. Rebuild content and run checks

`packages/site/.content/content.ts` is committed, so regenerate it after data
edits and run the verification tasks:

```sh
moon run site:content
moon run site:content-check
moon run root:format-fix
moon run root:format root:lint
moon run site:typecheck
```

## 6. Verify on the worktree dev server

Start the dev server from the task worktree (and the API worker so star counts
resolve), following the port rules in `AGENTS.md`:

```sh
moon run api:dev -- --port 8787
moon run site:dev -- --port 4399
```

Open `/library` on the dev server and inspect the new cards, shelf counts, and
project dialogs (`?open=<name>`), confirming zero console errors and intact
pagination/layout.

## 7. Open a pull request and report

1. Commit the changes with a semantic commit title (for example,
   `feat(site): sync Library with GitHub`).
2. Push the branch and open a pull request against `main` (do not merge without
   human approval).
3. Report concisely:
   - Projects added (with shelf and summary)
   - Existing entries updated (metadata drift and upstream PRs)
   - Public non-fork repos skipped and why
   - Clickable PR URL and worktree dev server URL
