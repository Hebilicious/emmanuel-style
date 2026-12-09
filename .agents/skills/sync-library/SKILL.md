---
name: sync-library
description: >-
  Audit the Hebilicious GitHub profile against emmanuel.style's Library (own
  open-source projects and merged upstream pull requests), add or remove entries
  and fix metadata drift, rebuild the content bundle, verify locally, open a
  pull request, and report the diff. Use when asked to sync, update, or check
  the website's Library or open-source projects against GitHub.
---

# Sync Library with GitHub

Keep the Library in `packages/site/scripts/data/portfolio.ts` and
`packages/site/scripts/data/contributions.ts` aligned with the public
repositories and merged upstream pull requests of `Hebilicious`.

## 1. Work in a task worktree

Follow the root `AGENTS.md`: never edit `main` directly. Create a worktree from
`origin/main` (`.worktrees/<branch>`), copy `vendor/flamme/*/dist` from the main
checkout, and run `pnpm install --frozen-lockfile`.

## 2. Run the audit script

Run [audit.mjs](./scripts/audit.mjs) from anywhere in the worktree:

```sh
node .agents/skills/sync-library/scripts/audit.mjs
```

Pass `--json` for machine-readable output. The script queries GitHub via `gh`
and reports:

- Public non-fork repositories on `Hebilicious` missing from `portfolio.ts`
  (split into likely project candidates vs. likely reproductions/demos/config
  repos).
- Tracked entries in `portfolio.ts` that are no longer public on GitHub
  (deleted or made private).
- Metadata drift on tracked entries (`homepage`, `archived`).
- Current front-page `featured` lineup (slots 1–7).
- Newly merged public pull requests outside `Hebilicious` missing from
  `contributions.ts`, and any external repositories missing an entry in
  `portfolio.ts`.

## 3. Triage candidates

Follow the curation rules at the top of
`packages/site/scripts/data/portfolio.ts`:

- **Include** every public repository that is a finished or released project in
  its own right.
- **Exclude** forks, bug reproductions, one-off demos or coding challenges,
  work-in-progress repositories with no release yet (flag these to the user if
  unsure), example companion repos already cited in a parent entry's `points`,
  account/config repos (`.github`, `hebilicious`, `renovate-config`), superseded
  archived repos folded into a newer monorepo (e.g., `proto-nu`, `proto-ocaml`
  inside `proto-plugins`), and private repositories.
- **Remove** any tracked entry that `audit.mjs` reports as no longer public on
  GitHub; check `packages/site/scripts/data/skills.ts` if `site:content-check`
  flags a broken citation.

For each candidate to add, inspect its metadata and `README.md`, and verify any
live homepage URL returns HTTP 200 before setting `homepage`:

```sh
gh repo view Hebilicious/<repo> --json name,description,homepageUrl,isArchived,primaryLanguage,createdAt,pushedAt,latestRelease
gh api repos/Hebilicious/<repo>/readme --jq '.content' | base64 -d
curl -sI -o /dev/null -w "%{http_code}\n" <url>
```

For each newly merged external PR, inspect the PR and target repository so the
upstream entry accurately describes the change.

## 4. Update the data files

1. If there are new merged external PRs, refresh `contributions.ts`:

   ```sh
   moon run site:contributions
   ```

2. Edit `packages/site/scripts/data/portfolio.ts`:
   - Match the Library's house style: concise British English, newspaper-archive
     tone, factual tagline, 1–2 body paragraphs, and optional `points` for
     notable packages, releases, or capabilities.
   - Assign the right `shelf`:
     - `projects`: end-to-end systems and standalone applications.
     - `nuxt`: Nuxt modules, Vue components, and Vue/Nuxt frameworks.
     - `tools`: developer tools, CLIs, release/build/infra tooling, libraries,
       and agent skills.
     - `work`: public repositories for clients and employers.
     - `upstream`: merged pull requests into third-party repositories.
   - Pick a valid `cover` motif from `MOTIFS` in
     `packages/site/src/components/cover.ts`, preferring a distinct motif from
     immediate neighbours on the same shelf when a fitting one exists.
   - Set `repo` to the repository name under `Hebilicious` for own projects
     (enables star counts); omit `repo` for `work` and `upstream` entries.
   - Ensure every repository in `contributions.ts` appears in some `work` or
     `upstream` entry's `repositories` array (`site:content-check` enforces
     exact PR count parity). When an existing `upstream` entry gains new PRs,
     update its tagline and body if they cite a specific count or scope.
   - Fix metadata drift on existing entries (`homepage`, `archived`).
   - The front page holds 7 featured slots (`featured: 1` is the lead story;
     `2–7` fill the right-hand 2×3 grid). Keep them unchanged unless the user
     asks to promote a new release, and do not feature `emmanuel-style` itself.

## 5. Rebuild content and run checks

`packages/site/.content/content.ts` is committed, so regenerate it after data
edits. Run all checks **before** starting `site:dev` (`site:typecheck` runs
`flamme generate`, which must never run while `vite dev` is up):

```sh
moon run site:content
moon run site:content-check
moon run root:format-fix
moon run root:format root:lint
moon run site:typecheck api:typecheck
moon run site:test api:test
moon run site-worker:deploy-check
```

Re-run `node .agents/skills/sync-library/scripts/audit.mjs` to confirm zero
metadata drift, zero new external PRs, and zero uncovered external repos.

## 6. Verify on the worktree dev server

Start the API worker and the site dev server from the task worktree (use port
`4399`, or the next free port such as `4400` if `4399` is busy):

```sh
moon run api:dev -- --port 8787
moon run site:dev -- --port 4399
```

Open `/library` on the dev server and inspect the landing page, front page
(`?page=2`), updated shelves, and newly added project dialogs (`?open=<name>`),
confirming star counts resolve, zero console errors, and clean layout. If any
file under `packages/site/src/pages/` was edited, restart `site:dev` and confirm
`ls packages/site/.flamme/records` lists all route modules.

## 7. Open a pull request and report

1. Commit the changes with a semantic commit title (for example,
   `feat(site): sync Library with GitHub`).
2. Push the branch and open a pull request against `main` (do not merge without
   human approval).
3. Report concisely:
   - Projects added or removed (with shelf and summary)
   - Existing entries updated (metadata drift, featured changes, upstream PRs)
   - Public non-fork repos skipped and why
   - Clickable PR URL and worktree dev server URL
