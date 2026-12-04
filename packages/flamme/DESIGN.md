# The Flamme build of emmanuel.style

This document describes what the site is, how it is built, and the traps found while building it. It started as a
handoff between agent sessions in October 2026 and was checked against the code in December 2026. `AGENTS.md` at the
root holds the working rules (branches, checks, dev servers); this file holds the design.

## What the site is

A personal site with a terminal and newspaper look. The shell is one fixed screen: a bar at the top, a reading pane,
and a dock at the bottom. Nothing scrolls. `n` and `p` turn a page, and a page turn is a View Transition with a sheet
animation.

## Requirements

These are the owner's standing requirements. A change must keep every one of them.

- No scrollbar, ever. Keyboard shortcuts move between pages, vim style.
- Sections show their shortcut as a superscript next to the nav link.
- The mouse is disabled by default. Two clicks in a row open a dialog to re-enable it. A tap always works.
- Footnotes appear under the page that cites them, not at the end of the article.
- Blocks fit the available screen space. Nothing is cropped.
- The whole site works offline.
- External links open in a new tab.
- The nameplate sits in the bar with the date, centred.
- On mobile only, the layout changes to one column.

## Packages

- `packages/flamme`: the site, on Flamme, with Vize compiling the single-file components (`vite.config.ts` is
  `plugins: [vize(), flamme()]`; `@vitejs/plugin-vue` is not used).
- `packages/api`: the Cloudflare Worker for favourites and star counts. It answers `/api/*` on emmanuel.style, in front
  of the site, with `/api/health` and `/api/graphql`. Its `/` returns 404, which is correct.
- `packages/schema`: the GraphQL schema the two share, written with Pothos.
- `packages/site`: the site's build, packed as a Cloudflare Worker of static files.
- `packages/astro`: the previous build, kept as the reference implementation.
- `vendor/flamme`: Flamme itself, vendored because it is not published. `AGENTS.md` says how to get its builds.

## How it works

**Pagination.** Every route paginates through `src/components/Pager.vue` and `src/utils/paginate.ts`. The pager
measures each block off screen and splits a block between two lines when it does not fit, so columns fill to the
foot. Footnotes sit under the column that cites them. Two columns at 60rem and up, one below. `n`/`p`, the arrows,
Space, the dock's buttons, a swipe on touch, and the wheel once the mouse is on all turn the page.

**The shell.** ``src/shell/`` holds the shared state (``shell.ts``, provided by the layout), the keyboard layer
(``keyboard.ts``: ``g`` sequences, ``t``, ``j``/``k``, ``G``, ``gg``, Enter, ``/``, ``:``, ``?``, Ctrl+``), the mouse gate (``pointer.ts``),
the cursor, the footnote jumps, the prompt's commands (``terminal.ts``) and the WebMCP tools (``webmcp.ts`).

**Data.** Stars and favourites go to the worker through the GraphQL documents in `src/documents/`. The transport sends
them to `VITE_API_BASE` if it is set, to the local worker in dev, and otherwise to the site's own origin. Favourites are
local first: a toggle made offline is queued and replayed on reconnect. The content comes from markdown, built into
`.content/content.ts` by `pnpm --filter @emmanuel/flamme run content`. The experience data is exported from another
repository into `scripts/data/experience.generated.ts`; never edit that file by hand.

**Offline.** Every route loads with the network off and no console errors. `scripts/build.ts` versions the service
worker per build, so a returning reader gets the new build, and a tab left open across a deploy recovers by loading the
target page when a stale chunk fails. Article images are WebP (`pnpm run images`) and Nabla is a Latin subset
(`pnpm run fonts`, sources in `assets/fonts`), to keep the precache small.

**Deploy.** A merge to `main` deploys the worker, then the site, as `AGENTS.md` describes.

## Known traps

Each of these cost hours. Read them before you debug something that looks new.

- **Editing a page while `vite dev` runs empties `.flamme/records/`** and drops every route loader
  (Hebilicious/flamme#28). Restart the dev server after a change under `src/pages`.
- **Do not run `flamme generate` while `vite dev` is up.** The two write the same `.flamme` tree, and an incremental run
  has emptied `.flamme/records/` while leaving `routes.ts`, so every page import fails with TS2307. The `typecheck`
  script runs `flamme generate` first for this reason.
- **Flamme's durable snapshot answers content from an older build** (Hebilicious/flamme#27). The IndexedDB database is
  named after the content (`src/client.ts`), so a new build starts a new snapshot. Keep it that way.
- **TypeScript does not descend into a dot directory with a wildcard.** The generated files in `tsconfig.json` are
  listed by name. With `".flamme/**/*.ts"` the module augmentation in `.flamme/routes.ts` never applies and
  `usePageQuery` is typed over `never`.
- **Do not pass a type argument to `usePageQuery`.** The generated record module (`$flamme/records/<record>`) exports a
  `usePageQuery` already typed to its document. A type argument is only for a component that reads another record.
- **The generated content module stays plain data.** No `import type` and no annotated `const`: tsx hands a generated
  `.ts` file to Node's type stripping, and a file with both fails with "Missing initializer in const declaration".
  `src/content.ts` is the typed wrapper.
- **`keyRaw` is the printer's form of a field**, for example `post(slug: $slug)`. Parse the arguments from inside the
  parentheses; a split on `:` over the whole string renders an empty article.
- **Two copies of `vue-router` break `RouterView`.** pnpm can place a second copy for the vendored packages, and the
  injection keys then differ. `resolve.dedupe: ["vue", "vue-router"]` in `vite.config.ts` fixes it. Keep it.
- **Pothos fields are nullable unless you say otherwise.** Every content field is `{ nullable: false }` in
  `packages/schema/src/index.ts`; a nullable field makes every result type `T | null`.
- **`packages/astro/src/data/*` must not be imported by the Flamme build.** It pulls the Astro sources into this
  program, where they fail under the stricter config. `scripts/data/` holds copies.
- **The measuring layer stays `opacity: 0`.** A descendant with `visibility: visible` paints through
  `visibility: hidden`.
- **The pager reads the lead gap from `.Measure`'s computed `column-gap`.** Reading `--lead-gap` returns the unresolved
  `var(…)`, and a guessed value made every column under a headline run past the pane.
- **One `view-transition-name` per document.** With two elements claiming the same name, Chrome aborts the transition.
- **The service worker must not fetch its manifest per request.** Offline that fetch throws, and a rejected
  `respondWith` is a network error rather than a cache miss. It also matches with `ignoreVary` and a URL fallback: a
  module script request did not match its own cached response otherwise.
- **WebKit on Linux ignores Nabla's palettes** while `CSS.supports` says they apply. `index.html` sets `NoPalette` from
  `navigator.platform`, and `global.css` falls back to a filter correction there.
- **Safari does not draw COLRv1**, so Nabla falls back to Monaspace there by design (the `tech(color-COLRv1)` hint).
- **`dprint` treats its arguments as globs.** Escape the brackets in `src/pages/blog/[slug].vue` when you pass it by
  name.

## Not yet done

- WebMCP was tested only with a stand-in `navigator.modelContext`.
- Real iOS and macOS Safari are untested. Playwright's WebKit passes in the official Docker image
  (`mcr.microsoft.com/playwright`) on phone and desktop sizes, for every route, page turns and offline. The host's own
  WebKit build does not run on Arch.

## Open decisions

- The favourite's shape. The worker implements a per-reader toggle, which a local-first queue replays safely. A counter
  is a different schema.
- Whether `packages/astro` is deleted once the Flamme build reaches parity.
