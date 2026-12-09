/**
 * The Library: the work, shelf by shelf, and the pieces it leads with.
 *
 * Curated by hand from the GitHub account and from the pull requests merged into
 * other people's repositories. Every public repository that is a project in its
 * own right is here; forks, reproductions of bugs, demos and one-off experiments
 * are left out. A repository that is private is left out too, because a visitor
 * could not open it.
 *
 * Shape:
 *   name       the entry's address, `/library/<name>`
 *   title      the name it is known by
 *   tagline    one line: what it is
 *   body       what it does and why, a paragraph each
 *   points     what is worth knowing about it, one line each
 *   shelf      which shelf it sits on
 *   language   the main language
 *   stack      what it is built with
 *   url        the repository, or the list of merged pull requests for outside work
 *   homepage   the project's site, when it has one
 *   archived   whether it is finished with
 *   repo       the repository under Hebilicious, for the star count; none for outside work
 *   started    the year it began
 *   ended      the year it stopped, or none while it is maintained
 *   featured   its place on the Library's front page, or none
 *   repositories  for outside work, the repositories whose merged pull requests it is
 *   links      pages worth reading, for a project of his own
 *   cover      the picture its cover draws (`components/Cover.vue`)
 */

export interface PortfolioLink {
	readonly label: string
	readonly url: string
	readonly date?: string
}

export interface PortfolioEntry {
	readonly name: string
	readonly title: string
	readonly tagline: string
	readonly body: readonly string[]
	readonly points: readonly string[]
	readonly shelf: Shelf
	readonly language: string
	readonly stack: readonly string[]
	readonly url: string
	readonly homepage?: string
	readonly archived?: boolean
	readonly repo?: string
	readonly started: number
	readonly ended?: number
	readonly featured?: number
	readonly links?: readonly PortfolioLink[]
	/**
	 * The repositories whose merged pull requests are this entry, for outside work.
	 * The pull requests themselves are in `contributions.ts`, and the entry lists
	 * every one.
	 */
	readonly repositories?: readonly string[]
	readonly cover: string
}

export type Shelf = "projects" | "nuxt" | "tools" | "work" | "upstream"

/** The shelves, in the order the Library reads them, each with the line under its title. */
export const shelves: readonly { slug: Shelf; label: string; blurb: string }[] = [
	{
		slug: "projects",
		label: "Projects",
		blurb:
			"Systems built end to end: a forecaster, a market API, a specification and the stacks on top of it."
	},
	{
		slug: "nuxt",
		label: "Nuxt & Vue",
		blurb: "Modules for Nuxt and components for Vue, several of them listed on nuxt.com."
	},
	{
		slug: "tools",
		label: "Tools",
		blurb: "Design tokens, release hygiene, build plugins, agent skills and a few libraries."
	},
	{
		slug: "work",
		label: "Work",
		blurb: "Public codebases written for clients and employers, read through their pull requests."
	},
	{
		slug: "upstream",
		label: "Upstream",
		blurb:
			"Every pull request merged into somebody else's project, from a framework's internals to a typo in a readme."
	}
]

const GH = "https://github.com/Hebilicious"
const pulls = (repository: string) =>
	`https://github.com/${repository}/pulls?q=is%3Apr+author%3AHebilicious+is%3Amerged`

export const portfolio: readonly PortfolioEntry[] = [
	/* ---------------------------------------------------------------- projects */
	{
		name: "fr2027-forecaster",
		title: "France 2027",
		tagline: "A probabilistic forecast of the 2027 French presidential election that runs itself.",
		body: [
			"The polls are the backbone: a Kalman filter aggregates them by political bloc, and a two-round Monte Carlo turns the aggregate into each candidate's chances of reaching and winning the second round. Other signals move the forecast at weights the owner sets: spikes of news and Wikipedia attention widen a candidate's uncertainty, momentum in attention and in support on X tilts the first round, and prediction markets inform who will be on the ballot.",
			"No person is in the loop. A Cloudflare Worker's cron starts a GitHub Actions pipeline every hour that collects, refits when the polls or the configuration change, commits the data and publishes the site. Grok Bot routines send in new polls, events and measurements; a poll counts only once a second, blind run of the routine agrees on every number."
		],
		points: [
			"Backtested on the 2017 and 2022 elections, with the error settings fitted from replays of 2002 to 2022",
			"33 polls from April to October 2026, 32 checked against the pollster's own notice",
			"Rust for the model, the collectors and the CLI; Vue for the site, in French and thirteen other languages",
			"Replays any date: `fr2027 forecast --as-of 2026-09-01` uses only the polls published by then"
		],
		shelf: "projects",
		language: "Rust",
		stack: ["Rust", "TypeScript", "Vue", "Cloudflare Workers", "GitHub Actions", "moon", "proto"],
		url: `${GH}/fr2027-forecaster`,
		homepage: "https://fr2027.hebilicious.workers.dev/",
		repo: "fr2027-forecaster",
		started: 2026,
		featured: 1,
		cover: "polls"
	},
	{
		name: "acidcat",
		title: "AcidCat",
		tagline:
			"One catalog, every surface: describe what an application can do once, serve it everywhere.",
		body: [
			"AcidCat is a language-neutral specification. An application writes one catalog, a JSON document listing its capabilities with their inputs, outputs and failures, and the targets that may use each one. Bindings turn the catalog into each surface: a command line, an MCP server, WebMCP tools for agents in the page, HTTP endpoints, and typed functions in the application's own language.",
			"The catalog is checked at build time and never read at run time, so the surfaces cannot drift from one another or from the code that implements them."
		],
		points: [
			"Bindings for TypeScript, Python, Go and Rust, with the schema in JSON Schema 2020-12 and Pkl",
			"`aircon.temperature.set` becomes a CLI command, an MCP tool, a WebMCP tool and a POST route from one entry",
			"Published on npm as `@acid-cat/cli`; the specification is a 0.1 draft"
		],
		shelf: "projects",
		language: "TypeScript",
		stack: ["TypeScript", "Python", "Go", "Rust", "Pkl", "JSON Schema", "MCP"],
		url: `${GH}/acidcat`,
		homepage: "https://acidcat.hebilicious.workers.dev/",
		repo: "acidcat",
		started: 2026,
		featured: 2,
		cover: "catalog"
	},
	{
		name: "quadratique",
		title: "Quadratique",
		tagline: "A local issue tracker for one human and many AI agents in the same git repository.",
		body: [
			"Built for running several coding agents on one machine, each in its own git worktree, without a hosted service. Agents find ready work, claim an issue atomically, record notes and mark it ready for review; the person follows the board in a local web app; and git moves issues to merged and done once the merge lands and its GitHub checks pass.",
			"Everything stays on `127.0.0.1` in a single Rust binary with the Vue web app embedded, backed by DoltLite for version-controlled SQLite storage and AcidCat for its CLI, MCP and HTTP surfaces."
		],
		points: [
			"Published on npm (`quadratique`), crates.io and as prebuilt binaries with the web app inside",
			"Atomic issue claims, DoltLite versioned storage, and automatic status transitions from git merges and CI",
			"Runs behind systemd on Linux or launchd on macOS"
		],
		shelf: "projects",
		language: "Rust",
		stack: ["Rust", "Vue", "DoltLite", "AcidCat", "MCP", "moon"],
		url: `${GH}/quadratique`,
		repo: "quadratique",
		started: 2026,
		cover: "list"
	},
	{
		name: "agris",
		title: "Agris",
		tagline: "The Black Desert Online Central Market as a federated GraphQL API you run yourself.",
		body: [
			"Pearl Abyss's trade servers answer with undocumented positional rows, some of them Huffman-compressed, and know items only by number. Agris gives them a typed GraphQL schema: prices, stock, order books, price history, hot items and the registration queue for every market region, joined with item names in twelve languages and a search by name.",
			"It deploys to your own Cloudflare account with no API key and nobody else's traffic. Each field has its own freshness window at the edge, from seconds for an order book to much longer for an item's name, and many items, regions and histories are batched into one upstream round."
		],
		points: [
			"GraphQL Federation v2 behind Hive Gateway, on Cloudflare Workers",
			'`searchItems(query: "memory frag")` matches part of a name, ignoring case and accents',
			"A public demo API and a documentation site"
		],
		shelf: "projects",
		language: "TypeScript",
		stack: [
			"TypeScript",
			"GraphQL Federation",
			"Hive Gateway",
			"Effect",
			"XState",
			"Cloudflare Workers"
		],
		url: `${GH}/agris`,
		homepage: "https://agris-docs.hebilicious.workers.dev",
		repo: "agris",
		started: 2026,
		featured: 3,
		cover: "market"
	},
	{
		name: "heb-stack",
		title: "heb-stack",
		tagline: "One AcidCat catalog served to a Vue Vapor page, WebMCP, a CLI, MCP and capnweb.",
		body: [
			"A starter for an Effect application on Cloudflare. A capability is written once, as an Effect Schema input, output and failure plus one Effect computation, and its owner runs the lifecycle in an XState machine. AcidCat then serves it to every surface: the page over capnweb, an agent in the page through WebMCP, a terminal, an MCP client, and code through a typed RPC API.",
			"The demo is a prime checker in Rust compiled to WebAssembly, kept as small as the wiring allows, so what is left to read is the wiring."
		],
		points: [
			"Effect 4, XState 6, Vue 3.6 Vapor, Rust to WebAssembly, moon",
			"A live preview with `/mcp` and `/rpc` beside the page",
			'"A fence that makes the shortcut the wrong path"'
		],
		shelf: "projects",
		language: "TypeScript",
		stack: [
			"Effect",
			"XState",
			"Vue Vapor",
			"capnweb",
			"Rust",
			"WebAssembly",
			"Cloudflare Workers"
		],
		url: `${GH}/heb-stack`,
		homepage: "https://heb-stack-preview.hebilicious.workers.dev",
		repo: "heb-stack",
		started: 2026,
		cover: "surfaces"
	},
	{
		name: "emmanuel-style",
		title: "emmanuel.style",
		tagline: "This paper: a terminal folded into a broadsheet, read a spread at a time.",
		body: [
			"The site is built on Flamme, a compiler-first GraphQL client for Vue. Every page is a GraphQL document answered from the bundle, so the paper reads with the network off; the favourites and the star counts come from a Cloudflare Worker and its Durable Objects through the same cache.",
			"Nothing scrolls. A pager measures every block off screen and packs it into pages, and every move through the paper, a page or a section, is a View Transition that turns a leaf."
		],
		points: [
			"Vue, Vite and Vize, with the design tokens generated by CSS Forge",
			"Driven from the keyboard like a pager in a terminal, with a prompt for the rest",
			"A press drawn on the GPU: three.js, ink simulated on WebGPU, emblems rendered in Blender, HTML-in-canvas where the browser has it",
			"Offline after the first visit"
		],
		shelf: "projects",
		language: "TypeScript",
		stack: ["Vue", "Flamme", "GraphQL", "Pothos", "Cloudflare Workers", "View Transitions"],
		url: `${GH}/emmanuel-style`,
		homepage: "https://emmanuel.style",
		repo: "emmanuel-style",
		started: 2020,
		cover: "paper"
	},
	{
		name: "xiaomi-aircon",
		title: "xiaomi-aircon",
		tagline:
			"A Xiaomi air conditioner run from the terminal, from an agent, or from the desktop bar.",
		body: [
			"A CLI for every control the Mi Home app has, and the readings it hides: room and outdoor temperature, energy use, compressor speed and fault codes. The same controls are an MCP server, so an agent can run the air conditioner, and a panel in the Omarchy bar with sliders and toggles.",
			"Control stays on the local network, over miIO on UDP. Xiaomi's cloud is used once, to fetch the device's token."
		],
		points: [
			"Static binaries for Linux x86_64 and macOS on Apple silicon",
			"`aircon mcp` exposes the controls to Claude and other agents"
		],
		shelf: "projects",
		language: "Rust",
		stack: ["Rust", "miIO", "MCP", "Omarchy"],
		url: `${GH}/xiaomi-aircon`,
		repo: "xiaomi-aircon",
		started: 2026,
		cover: "signal"
	},
	{
		name: "shelfkit",
		title: "ShelfKit",
		tagline: "A registry and curation layer for AI agent context, built on APM and OpenAPM.",
		body: [
			"A shelf is a Git repository of curated agent context: skills, prompts, instructions, agents, hooks, plugins and MCP definitions. A profile is a named selection compiled into an `apm.yml`. ShelfKit serves an OpenAPM-conformant registry so APM can install directly from it, alongside a self-hosted Cloudflare Worker with a Vue web UI and an MCP endpoint.",
			"The core lives in Rust crates compiled natively for the `shelfkit` CLI and to WebAssembly for the Worker, so the browser preview and the command line always agree on what a profile compiles to."
		],
		points: [
			"Rust core compiled native for the CLI and to WebAssembly for Cloudflare Workers",
			"Self-hosted on one Worker with Durable Objects, R2 archive locking and Queues",
			"Serves MCP server definitions and an OpenAPM HTTP registry"
		],
		shelf: "projects",
		language: "Rust",
		stack: ["Rust", "WebAssembly", "TypeScript", "Vue", "Cloudflare Workers", "MCP", "moon"],
		url: `${GH}/shelfkit`,
		repo: "shelfkit",
		started: 2026,
		cover: "cache"
	},
	{
		name: "kodi-dual-subtitles",
		title: "Kodi Dual Subtitles",
		tagline:
			"A Kodi add-on that shows two subtitle tracks at once, each with its own style, position and timing.",
		body: [
			"Built for watching with two languages on screen together, such as Thai above English, without transcoding on the server. It reads prepared SRT, ASS or WebVTT tracks from Jellyfin or from subtitle files beside the video, merges them into one styled ASS file in about 30 ms, and hands it to Kodi's own libass renderer.",
			"Every setting — track selection, swapping, three layouts and live ±0.1 s or ±1 s timing nudges per track — updates during playback without restarting the video, from a remote's D-pad or from scripts and agents over Kodi's JSON-RPC."
		],
		points: [
			"Pure Python for Kodi 21+, one zip across CoreELEC, LibreELEC, Android TV, webOS and desktops",
			"Includes Thai and Japanese fonts with word-aware line wrapping and HDR-friendly default grey",
			"Remembers the chosen pair per show or film"
		],
		shelf: "projects",
		language: "Python",
		stack: ["Python", "Kodi", "Jellyfin", "libass", "JSON-RPC"],
		url: `${GH}/kodi-dual-subtitles`,
		repo: "kodi-dual-subtitles",
		started: 2026,
		cover: "snapshot"
	},
	{
		name: "bot-drop",
		title: "bot-drop",
		tagline: "A private drop box for the reports bots write, on one Worker and one R2 bucket.",
		body: [
			"Bots upload self-contained HTML reports of up to 25 MB over an API; a person opens a web page to browse and read them. Cloudflare Access guards the whole hostname, and the Worker checks the Access token again before it touches the bucket, so a half-configured deployment fails closed."
		],
		points: ["No database, no build step, no runtime dependencies"],
		shelf: "projects",
		language: "JavaScript",
		stack: ["Cloudflare Workers", "R2", "Cloudflare Access"],
		url: `${GH}/bot-drop`,
		repo: "bot-drop",
		started: 2026,
		cover: "box"
	},

	/* ------------------------------------------------------------- nuxt & vue */
	{
		name: "vaporpress",
		title: "VaporPress",
		tagline: "A documentation site framework on Vue 3.6 Vapor, Sätteri Markdown and AcidCat.",
		body: [
			"A framework for documentation sites where every component runs in Vue 3.6 Vapor mode and Markdown pages are compiled by Sätteri. Routes come from files through Vue Router 5, each page builds to static HTML that hydrates in the browser, and page changes stay client-side without loading a new document.",
			"A site owns its layout, homepage, components and styles and imports only what it needs. Built-in plugins generate sitemaps, `robots.txt`, `llms.txt`, social cards and AcidCat agent surfaces, with an adapter for deploying to Cloudflare Workers."
		],
		points: [
			"Published on npm as `vaporpress`, `@vaporpress/core`, `@vaporpress/acidcat` and `@vaporpress/cloudflare`",
			"Ships an agent skill installable with `gh skill install Hebilicious/vaporpress vaporpress`",
			"A documentation site built with itself"
		],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Vue Vapor", "Vue Router", "Sätteri", "AcidCat", "Cloudflare Workers", "TypeScript"],
		url: `${GH}/vaporpress`,
		homepage: "https://vaporpress-docs.hebilicious.workers.dev",
		repo: "vaporpress",
		started: 2026,
		cover: "pages"
	},
	{
		name: "joki-ui",
		title: "joki-ui",
		tagline:
			"Accessible, unstyled components for Vue Vapor, with every popup in the browser's top layer.",
		body: [
			"A Vapor-native component library for Vue 3.6 with no virtual DOM. Each component follows its WAI-ARIA pattern for roles, attributes, keyboard navigation and focus, drives its state through XState, and exposes `data-` attributes so the application owns every style.",
			"Popups open in the browser's top layer so no parent `overflow`, `z-index` or `transform` can clip them. Components render on the server, hydrate in the browser, and tree-shake down to roughly 7 kB gzipped."
		],
		points: [
			"Published on npm as `joki-ui`",
			"Dialog, Popover, Menu, Select, Command, Collapsible and Tabs",
			"SSR and hydration support with XState state machines underneath"
		],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Vue Vapor", "XState", "TypeScript", "WAI-ARIA", "moon"],
		url: `${GH}/joki-ui`,
		repo: "joki-ui",
		started: 2026,
		cover: "switch"
	},
	{
		name: "authjs-nuxt",
		title: "Auth.js for Nuxt",
		tagline: "Edge-compatible authentication for Nuxt, on the Auth.js core.",
		body: [
			"A Nuxt module over the Auth.js core implementation that runs wherever Nuxt does, edge runtimes such as Cloudflare Workers included.",
			"It is finished with now, and its readme points to the modules that took its place."
		],
		points: [
			"The most starred module on the shelf",
			"Listed on nuxt.com/modules",
			"A documentation site and a repository of examples"
		],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "Auth.js", "Nitro", "h3"],
		url: `${GH}/authjs-nuxt`,
		homepage: "https://authjs-nuxt.pages.dev/",
		archived: true,
		repo: "authjs-nuxt",
		started: 2023,
		ended: 2025,
		featured: 4,
		cover: "lock"
	},
	{
		name: "form-actions-nuxt",
		title: "Form Actions for Nuxt",
		tagline:
			"Form actions and server loaders for Nuxt: forms that work before the JavaScript does.",
		body: [
			"Form actions send data to the server with native HTML forms, and enhance them progressively once the page is interactive. Server loaders load type-safe data from the server into a page or a component without writing an API route to fetch it from."
		],
		points: ["Listed on nuxt.com/modules", "A documentation site and a repository of examples"],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "Nitro", "h3", "Vue"],
		url: `${GH}/form-actions-nuxt`,
		homepage: "https://form-actions-nuxt.pages.dev/",
		repo: "form-actions-nuxt",
		started: 2023,
		featured: 5,
		cover: "form"
	},
	{
		name: "server-block-nuxt",
		title: "Server Block",
		tagline:
			"`<server>` blocks in Nuxt page components: the API handler next to the page that calls it.",
		body: [
			"A Nuxt module that lets a page component carry its own server code in a `<server>` block, compiled into an API handler. A Volar extension, installed with the module, gives the block types and completion in the editor."
		],
		points: ["Experimental, and listed on nuxt.com/modules"],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "Vite", "Volar"],
		url: `${GH}/server-block-nuxt`,
		repo: "server-block-nuxt",
		started: 2023,
		cover: "block"
	},
	{
		name: "vue-query-nuxt",
		title: "Vue Query for Nuxt",
		tagline: "TanStack Query in Nuxt with no configuration.",
		body: [
			"A light Nuxt module that installs and configures Vue Query and auto-imports its composables. It needs no configuration, and every option of Vue Query is still there for an application that needs one."
		],
		points: ["Listed on nuxt.com/modules", "Installable with `nuxi module add vue-query`"],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "TanStack Query"],
		url: `${GH}/vue-query-nuxt`,
		repo: "vue-query-nuxt",
		started: 2023,
		cover: "cache"
	},
	{
		name: "dom-snapshot-nuxt",
		title: "DOM Snapshot",
		tagline: "Keep what the reader typed when they navigate away and come back.",
		body: [
			"Ephemeral DOM state, the content of a form or the scroll of a sidebar, is lost when a reader follows a link and then presses back. After SvelteKit's snapshots, this module takes a snapshot of that state on the way out and restores it on the way back."
		],
		points: [],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "Vue Router"],
		url: `${GH}/dom-snapshot-nuxt`,
		repo: "dom-snapshot-nuxt",
		started: 2023,
		cover: "snapshot"
	},
	{
		name: "vue-switch-match",
		title: "Vue Switch Match",
		tagline: "`<Switch>` and `<Match>` components for Vue and Nuxt, after Solid's.",
		body: [
			"Pattern matching in a template: the first `<Match>` whose condition holds renders, and `<Fallback>` renders when none does. Packaged for Vue and as a Nuxt module."
		],
		points: [],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Vue", "Nuxt"],
		url: `${GH}/vue-switch-match`,
		repo: "vue-switch-match",
		started: 2024,
		cover: "switch"
	},
	{
		name: "nuxtpress",
		title: "Nuxtpress",
		tagline: "Markdown files as Nuxt pages.",
		body: [
			"A Nuxt module over `vite-plugin-vue-markdown`, with all its options, that turns markdown files into pages."
		],
		points: [],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "Vite", "Markdown"],
		url: `${GH}/nuxtpress`,
		repo: "nuxtpress",
		started: 2023,
		ended: 2025,
		cover: "pages"
	},
	{
		name: "nuxt-module-template",
		title: "Nuxt Module Template",
		tagline: "The template the modules on this shelf started from.",
		body: [
			"A pnpm monorepo for a Nuxt module with its documentation and its tests: the module built with the Nuxt module builder as valid ESM and CommonJS, documentation in VitePress, tests in Vitest, continuous integration, releases and a changelog from one command."
		],
		points: [],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Nuxt", "pnpm", "Bun", "VitePress", "Vitest"],
		url: `${GH}/nuxt-module-template`,
		repo: "nuxt-module-template",
		started: 2023,
		cover: "template"
	},

	{
		name: "vueflare",
		title: "Vueflare",
		tagline: "A proof of concept: Vue 3 streamed as HTML from Cloudflare Workers, with islands.",
		body: [
			"An edge-rendered Vue micro-framework: the page streams from a Worker with Vue's web stream renderer, and only the components in `islands/` hydrate in the browser."
		],
		points: [],
		shelf: "nuxt",
		language: "TypeScript",
		stack: ["Vue", "Vite", "Cloudflare Workers"],
		url: `${GH}/vueflare`,
		repo: "vueflare",
		started: 2022,
		ended: 2022,
		cover: "signal"
	},

	/* ------------------------------------------------------------------ tools */
	{
		name: "cssforge",
		title: "CSS Forge",
		tagline: "Design tokens to CSS custom properties at build time, with nothing at run time.",
		body: [
			"The tokens are one serialisable schema: palettes, gradients and themes converted to OKLCH, fluid typography and spacing in the manner of Utopia, durations and easing curves checked against motion guidelines. CSS Forge writes them out as plain CSS, TypeScript or JSON, so it fits any framework or none.",
			"Every colour, size and gap on this site is a CSS Forge token."
		],
		points: ["Fluid type and space scales", "Colours in OKLCH", "A documentation site"],
		shelf: "tools",
		language: "TypeScript",
		stack: ["TypeScript", "CSS", "OKLCH"],
		url: `${GH}/cssforge`,
		homepage: "https://cssforge.hebilicious.workers.dev/",
		repo: "cssforge",
		started: 2025,
		featured: 6,
		cover: "palette"
	},
	{
		name: "kazix",
		title: "Kazix",
		tagline:
			"Release notes, semantic versions, changelogs and CI release automation for single repos and monorepos.",
		body: [
			"Kazix stores package changes as structured JSON notes under `.kazix/notes/`, computes semantic bumps and internal dependency cascades, syncs versions in place across `package.json`, `Cargo.toml`, `Cargo.lock` and source constants without disturbing formatting, and publishes GitHub Releases.",
			"Configured once with typed Pkl presets (`kazix.pkl`) or plain `kazix.json`, it ships as a single static Rust binary, a Composite GitHub Action, and an optional zero-secret Cloudflare Worker GitHub App gated on repo-committed configuration."
		],
		points: [
			"Authored narrative releases with media and translations, or deterministic `CHANGELOG.md` rendering",
			"Single static Rust binary with shell installer, proto plugin and `Hebilicious/kazix@v1` Action",
			"Internal work folds into the next real release instead of triggering phantom versions"
		],
		shelf: "tools",
		language: "Rust",
		stack: ["Rust", "Pkl", "GitHub Actions", "Cloudflare Workers", "proto"],
		url: `${GH}/kazix`,
		repo: "kazix",
		started: 2026,
		cover: "box"
	},
	{
		name: "gommage",
		title: "Gommage",
		tagline: "Authorship policy for git history: keep AI co-authors out of it, in CI and in hooks.",
		body: [
			"A CLI and a GitHub Action that check commits against a policy in `.gommage.yml`: AI co-author trailers, blocked patterns and domains, the number of authors. It runs where the work already happens, in commit hooks, in CI and in pull request checks, and it can clean up a history that already has them."
		],
		points: ["Published as `@gommage/cli`"],
		shelf: "tools",
		language: "TypeScript",
		stack: ["TypeScript", "GitHub Actions"],
		url: `${GH}/gommage`,
		repo: "gommage",
		started: 2026,
		cover: "erase"
	},
	{
		name: "wrangler-builds",
		title: "wrangler-builds",
		tagline: "Cloudflare Workers Builds triggers kept in sync with a file in the repository.",
		body: [
			"Each Worker's build triggers are written in a checked-in `workers-build.jsonc`, and the tool syncs them to Cloudflare or shows what Cloudflare has. It never creates or deletes a trigger during a sync: a trigger missing on Cloudflare fails the run, so drift stays visible."
		],
		points: ["Published as `@hebilicious/wrangler-builds`"],
		shelf: "tools",
		language: "TypeScript",
		stack: ["TypeScript", "Cloudflare API"],
		url: `${GH}/wrangler-builds`,
		repo: "wrangler-builds",
		started: 2026,
		cover: "sync"
	},
	{
		name: "proto-plugins",
		title: "proto plugins",
		tagline: "Plugins for the proto toolchain manager: OCaml, Nushell and hk.",
		body: [
			"A moon monorepo of plugins for proto. Tools that ship prebuilt releases use proto's TOML plugin format; OCaml, which needs a real install, is a Rust plugin compiled to WebAssembly. The plugins are in proto's own registry."
		],
		points: ["OCaml as a Rust WASM plugin", "Nushell and hk as TOML plugins"],
		shelf: "tools",
		language: "Rust",
		stack: ["Rust", "WebAssembly", "proto", "moon"],
		url: `${GH}/proto-plugins`,
		repo: "proto-plugins",
		started: 2026,
		cover: "plug"
	},
	{
		name: "talos-rpi5-radio",
		title: "talos-rpi5-radio",
		tagline:
			"Talos Linux for the Raspberry Pi 5 with Wi-Fi, Bluetooth and Active Cooler fan control.",
		body: [
			"The stock arm64 Talos Linux kernel omits the Wi-Fi and Bluetooth stack. This repository builds Sidero's official kernel with the radio modules and Raspberry Pi's RP1 PWM fan driver enabled, packages the kernel modules, firmware and `wpa_supplicant` as a system extension, and publishes custom imager and installer images to GHCR for each Talos release."
		],
		points: [
			"Publishes `installer`, `imager`, `installer-base` and `rpi5-radio` arm64 OCI images on GHCR",
			"Adds Raspberry Pi's RP1 PWM driver so the Active Cooler tracks temperature and reports RPM"
		],
		shelf: "tools",
		language: "Shell",
		stack: ["Talos Linux", "Linux kernel", "Raspberry Pi 5", "Docker", "GitHub Actions"],
		url: `${GH}/talos-rpi5-radio`,
		repo: "talos-rpi5-radio",
		started: 2026,
		cover: "signal"
	},
	{
		name: "nats-ml",
		title: "NATS for OCaml",
		tagline: "A lean NATS client for OCaml, built on Async.",
		body: [
			"A small protocol core with its codecs and an Async runtime on top: publishing with headers, subscriptions, request and reply, keepalive and reconnection with backoff. Released to opam as `nats-client` and `nats-client-async`."
		],
		points: ["Published on opam"],
		shelf: "tools",
		language: "OCaml",
		stack: ["OCaml", "Async", "NATS", "dune"],
		url: `${GH}/nats-ml`,
		repo: "nats-ml",
		started: 2026,
		cover: "signal"
	},
	{
		name: "ungraphql-parse-info",
		title: "ungraphql-parse-info",
		tagline: "An edge-compatible, ESM GraphQL resolve-info parser.",
		body: [
			"A port of Benjie Gillam's `graphql-parse-resolve-info` that runs on the edge: it parses a resolver's info into the tree of fields being asked for, so a resolver can look ahead and fetch only what the query needs."
		],
		points: ["Published on JSR"],
		shelf: "tools",
		language: "TypeScript",
		stack: ["TypeScript", "GraphQL"],
		url: `${GH}/ungraphql-parse-info`,
		homepage: "https://jsr.io/@hebilicious/ungraphql-parse-info",
		repo: "ungraphql-parse-info",
		started: 2024,
		cover: "tree"
	},
	{
		name: "reproduire",
		title: "Reproduire",
		tagline: "A GitHub Action that asks incomplete issues for a reproduction.",
		body: [
			"When an issue is labelled as needing a reproduction, the action comments with a message the repository writes in markdown. With a stale action beside it, issues that never get one close themselves. Nuxt runs it on its own issue tracker."
		],
		points: [],
		shelf: "tools",
		language: "JavaScript",
		stack: ["GitHub Actions"],
		url: `${GH}/reproduire`,
		repo: "reproduire",
		started: 2023,
		cover: "hook"
	},
	{
		name: "ataski",
		title: "Ataski",
		tagline:
			"An agent skill for project work as files: tasks, dependencies, worktrees, sub-agents.",
		body: [
			"Tasks are markdown files with front matter in `todo`, `in-progress` and `done`, with dependencies declared as `blockedBy`. The skill is opinionated: red-green test-driven development, a git worktree and a sub-agent per task by default."
		],
		points: ["Installable with `npx skills add Hebilicious/ataski`"],
		shelf: "tools",
		language: "Markdown",
		stack: ["Agent skills", "git worktrees"],
		url: `${GH}/ataski`,
		repo: "ataski",
		started: 2026,
		cover: "list"
	},
	{
		name: "skills",
		title: "Skills",
		tagline: "A curated collection of agent skills, vendored and pinned.",
		body: [
			"Favourite agent skills gathered in one repository, each installable on its own. The upstream ones are tracked with vendir and pinned in a lock file, so an update is a reviewed diff."
		],
		points: [],
		shelf: "tools",
		language: "Markdown",
		stack: ["Agent skills", "vendir"],
		url: `${GH}/skills`,
		repo: "skills",
		started: 2026,
		cover: "list"
	},
	{
		name: "serverless-esbuild-template",
		title: "Serverless esbuild",
		tagline: "A template for the Serverless framework in TypeScript, bundled with esbuild.",
		body: [
			"A slightly opinionated starting point for AWS Lambda behind API Gateway, with esbuild doing the bundling, tests, and one command to deploy."
		],
		points: [],
		shelf: "tools",
		language: "TypeScript",
		stack: ["Serverless", "esbuild", "AWS Lambda"],
		url: `${GH}/serverless-esbuild-template`,
		repo: "serverless-esbuild-template",
		started: 2020,
		ended: 2023,
		cover: "template"
	},
	{
		name: "gatsby-remark-component",
		title: "gatsby-remark-component",
		tagline: "Custom components in Gatsby markdown.",
		body: [
			"A gatsby-transformer-remark plugin that lets custom components sit in markdown, by giving them a div for a parent. Archived since MDX made it unnecessary."
		],
		points: [],
		shelf: "tools",
		language: "JavaScript",
		stack: ["Gatsby", "remark"],
		url: `${GH}/gatsby-remark-component`,
		archived: true,
		repo: "gatsby-remark-component",
		started: 2018,
		ended: 2020,
		cover: "block"
	},
	{
		name: "mnemonic-to-private-key",
		title: "mnemonic-to-private-key",
		tagline: "A seed phrase to a private key and an address, from `npx`.",
		body: [
			"A small package that generates a seed phrase, or converts one, into a master private key, a public address and a keystore."
		],
		points: [],
		shelf: "tools",
		language: "JavaScript",
		stack: ["Node.js", "Ethereum"],
		url: `${GH}/mnemonic-to-private-key`,
		repo: "mnemonic-to-private-key",
		started: 2021,
		ended: 2023,
		cover: "lock"
	},

	{
		name: "graphql-crawler",
		title: "GraphQL crawler",
		tagline: "A crawler for one domain, driven and watched over GraphQL, that builds sitemaps.",
		body: [
			"Start a crawl with a mutation, limit its speed so it never takes the site down, and follow it live through a subscription: the page being crawled and the count so far. The pages run in parallel, and the URLs come back by query to build a sitemap from."
		],
		points: [],
		shelf: "tools",
		language: "TypeScript",
		stack: ["TypeScript", "GraphQL", "Subscriptions"],
		url: `${GH}/graphql-crawler`,
		repo: "graphql-crawler",
		started: 2020,
		ended: 2020,
		cover: "tree"
	},
	{
		name: "spacebudz-identity",
		title: "SpaceBudz Identity",
		tagline: "A nickname and an identity for a SpaceBudz NFT, on Cardano.",
		body: [
			"A library to give a SpaceBud an identity, written on chain as identity tokens with Lucid, and to read it back."
		],
		points: ["Published on npm as `@spacebudz/spacebudz-identity`"],
		shelf: "tools",
		language: "TypeScript",
		stack: ["Cardano", "Lucid", "Plutus"],
		url: `${GH}/spacebudz-identity`,
		repo: "spacebudz-identity",
		started: 2022,
		ended: 2022,
		cover: "lock"
	},
	{
		name: "plutus-guide",
		title: "Plutus guide",
		tagline: "Notes and links for writing Plutus smart contracts on Cardano.",
		body: [
			"A working guide to the Plutus toolchain: setting up the environment, the official and developer documentation, and the IOG repositories worth knowing."
		],
		points: [],
		shelf: "tools",
		language: "Haskell",
		stack: ["Plutus", "Cardano", "Haskell", "Docker"],
		url: `${GH}/plutus-guide`,
		repo: "plutus-guide",
		started: 2022,
		ended: 2022,
		cover: "pages"
	},

	/* ------------------------------------------------------------------- work */
	{
		name: "lumina",
		title: "Lumina DEX",
		tagline:
			"A decentralised exchange on Mina: its SDK, its CDN of compiled contracts, its signers.",
		body: [
			"Seventy-six pull requests from the first commit of the monorepo onwards. The SDK and its publication to npm; a CDN, then a versioning system, for the compiled zero-knowledge contracts; the pool and token services; the wallet and transaction state machines in XState; contracts compiled once and proved one after another; and the signer service, deployed on Cloudflare containers and then rolled out with NixOS to each network.",
			"Along the way, the monorepo moved to moon, and the documentation gained an `llms.txt`."
		],
		points: [],
		shelf: "work",
		language: "TypeScript",
		stack: ["TypeScript", "o1js", "Mina", "XState", "React", "Cloudflare", "NixOS", "moon"],
		url: pulls("Lumina-DEX/lumina"),
		homepage: "https://luminadex.com",
		started: 2024,
		ended: 2026,
		repositories: ["Lumina-DEX/lumina"],
		cover: "timeline"
	},
	{
		name: "zeko",
		title: "Zeko",
		tagline:
			"A zero-knowledge rollup: its bridge, its faucet, its indexers and its documentation, with the SDKs and CLIs around them.",
		body: [
			"The rollup's whole web platform, in one monorepo, from its first commit. The bridge between the two layers as an SDK, a web app and a command line written for agents first. The faucet, with its own CLI, rate limiting and automatic bans. The documentation site. The leaderboard with its indexer, its API and its admin. And the actions indexer and API the bridge reads its history from, with a diagnostics CLI and a status dashboard.",
			"Around it: the monorepo on moon, previews and deploys on Cloudflare with the build configuration kept in the repository, Sentry triage tied to the Linear board, and a published agent skill for building on Zeko. In the protocol, the JetStream publish contract; beside it, a zkVerify proof of concept and a range query for zkApp commands in Mina's archive API."
		],
		points: [],
		shelf: "work",
		language: "TypeScript",
		stack: [
			"TypeScript",
			"Nuxt",
			"Cloudflare Workers",
			"o1js",
			"Mina",
			"moon",
			"OCaml",
			"NATS JetStream"
		],
		url: "https://github.com/search?q=org%3Azeko-labs+author%3AHebilicious+is%3Apr+is%3Amerged&type=pullrequests",
		homepage: "https://zeko.io",
		started: 2024,
		repositories: [
			"zeko-labs/zeko-ui",
			"zeko-labs/zeko",
			"zeko-labs/zk-verify-poc",
			"zeko-labs/zeko-landing-new",
			"o1-labs/Archive-Node-API"
		],
		cover: "timeline"
	},

	/* --------------------------------------------------------------- upstream */
	{
		name: "nitro",
		title: "Nitro",
		tagline:
			"The server engine under Nuxt: deploy presets, prerendering, cookies and runtime config.",
		body: [
			"Nineteen pull requests from May to October 2023, mostly where Nitro meets the platforms it deploys to: the static Cloudflare Pages preset and its detection, export conditions for workers, binary bodies and cookies on AWS and Netlify Lambda, cookies split correctly, retries and redirects in the prerenderer, and the documentation and tests for runtime config and environment variables."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Nitro", "Cloudflare", "AWS Lambda", "Netlify"],
		url: pulls("nitrojs/nitro"),
		homepage: "https://nitro.build",
		started: 2023,
		ended: 2023,
		repositories: ["nitrojs/nitro"],
		cover: "timeline"
	},
	{
		name: "nuxt",
		title: "Nuxt",
		tagline:
			"The framework itself: a kit helper, the reproduction bot, documentation, and the modules list.",
		body: [
			"`addTypeTemplate` in Nuxt Kit, for modules to register type templates; less reliance on `event.node`; the bot that asks issues for a reproduction; and a run of documentation, from the experimental features to styling. In the modules list, the entries for the modules on the Nuxt shelf."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Nuxt", "Nuxt Kit"],
		url: pulls("nuxt/nuxt"),
		homepage: "https://nuxt.com",
		started: 2023,
		ended: 2024,
		repositories: ["nuxt/nuxt", "nuxt/modules"],
		cover: "timeline"
	},
	{
		name: "h3",
		title: "h3",
		tagline: "The HTTP framework under Nitro: form data, headers and cookies on web responses.",
		body: [
			"Seven pull requests in July 2023: `readFormData`, `event.method` and `event.headers`, utilities to remove and clear response headers, `set-cookie` values split and appended correctly on web responses, and the readme split into sections with the missing helpers documented."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["h3"],
		url: pulls("h3js/h3"),
		homepage: "https://h3.dev",
		started: 2023,
		ended: 2023,
		repositories: ["h3js/h3"],
		cover: "timeline"
	},
	{
		name: "unjs",
		title: "UnJS",
		tagline: "unstorage, db0, ofetch and unenv: batching, libSQL, retries and headers.",
		body: [
			"Experimental operation batching, a fix for R2's metadata and a test for the GitHub driver in unstorage, libSQL support in db0, `retryDelay` in ofetch, numeric headers preserved in unenv, and the organisation's pull request template."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["unstorage", "db0", "ofetch", "unenv"],
		url: "https://github.com/search?q=org%3Aunjs+author%3AHebilicious+is%3Apr+is%3Amerged&type=pullrequests",
		homepage: "https://unjs.io",
		started: 2023,
		ended: 2023,
		repositories: ["unjs/unstorage", "unjs/db0", "unjs/ofetch", "unjs/unenv", "unjs/.github"],
		cover: "timeline"
	},
	{
		name: "simulationcraft",
		title: "SimulationCraft",
		tagline:
			"The World of Warcraft simulator: Rogue profiles and action lists for the Nighthold raid.",
		body: [
			"Five pull requests in January 2017, the oldest run of work on this shelf: Subtlety, Assassination and Outlaw gear profiles for the heroic and mythic Nighthold raid, a generator for them, and tweaks to the Rogue action priority lists."
		],
		points: [],
		shelf: "upstream",
		language: "C++",
		stack: ["SimulationCraft"],
		url: pulls("simulationcraft/simc"),
		homepage: "https://www.simulationcraft.org",
		started: 2017,
		ended: 2017,
		repositories: ["simulationcraft/simc"],
		cover: "timeline"
	},
	{
		name: "proto",
		title: "proto",
		tagline:
			"The toolchain manager and its official plugins: registry entries and a Rust install fix.",
		body: [
			"The plugins on the Tools shelf, entered in proto's registry so that `proto install ocaml` works out of the box and kept current as they moved to TOML, plus a fix in `moonrepo/plugins` so a Rust toolchain counts as installed only when `cargo` is present."
		],
		points: [],
		shelf: "upstream",
		language: "Rust",
		stack: ["proto", "moon"],
		url: "https://github.com/search?q=org%3Amoonrepo+author%3AHebilicious+is%3Apr+is%3Amerged&type=pullrequests",
		homepage: "https://moonrepo.dev/proto",
		started: 2026,
		repositories: ["moonrepo/proto", "moonrepo/plugins"],
		cover: "timeline"
	},
	{
		name: "vize",
		title: "Vize",
		tagline: "The Rust toolchain for Vue that compiles this site: four fixes, including Vapor SSR.",
		body: [
			"The Vite plugin finds optimised Vue under Vite's configured cache directory and compiles Vapor server builds as Vapor; the type checker emits the instantiation of a generic component as valid TSX; and the SSR compiler renders multi-root Vapor templates as one hydration range. Found while building this paper and VaporPress."
		],
		points: [],
		shelf: "upstream",
		language: "Rust",
		stack: ["Vize", "Vite", "Vue"],
		url: pulls("ubugeeei-prod/vize"),
		homepage: "https://vizejs.dev",
		started: 2026,
		repositories: ["ubugeeei-prod/vize"],
		cover: "merge"
	},
	{
		name: "lucia",
		title: "Lucia",
		tagline: "The authentication library: an unstorage adapter, then expiry for it.",
		body: [
			"An adapter that stores Lucia's sessions in any unstorage driver, and time-to-live support for it."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Lucia", "unstorage"],
		url: pulls("lucia-auth/lucia"),
		started: 2023,
		ended: 2023,
		repositories: ["lucia-auth/lucia"],
		cover: "merge"
	},
	{
		name: "use-wagmi",
		title: "use-wagmi",
		tagline: "Vue composables for Ethereum: its Nuxt module.",
		body: [
			"The Nuxt module rebuilt on the Nuxt module builder, and an option to leave chosen composables out of the auto-imports."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Vue", "Nuxt", "wagmi"],
		url: pulls("unicape/use-wagmi"),
		started: 2023,
		ended: 2023,
		repositories: ["unicape/use-wagmi"],
		cover: "merge"
	},
	{
		name: "opam",
		title: "opam repository",
		tagline: "OCaml's package index: the releases of the NATS client.",
		body: [
			"`nats-client` and `nats-client-async`, the NATS client on the Tools shelf, released to OCaml's package repository."
		],
		points: [],
		shelf: "upstream",
		language: "OCaml",
		stack: ["OCaml", "opam"],
		url: pulls("ocaml/opam-repository"),
		started: 2026,
		repositories: ["ocaml/opam-repository"],
		cover: "merge"
	},
	{
		name: "vue-core",
		title: "Vue",
		tagline: "The framework itself: function directives in server rendering.",
		body: [
			"`getSSRProps` called for function directives in `@vue/server-renderer`, found while building VaporPress."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Vue", "SSR"],
		url: pulls("vuejs/core"),
		homepage: "https://vuejs.org",
		started: 2026,
		ended: 2026,
		repositories: ["vuejs/core"],
		cover: "merge"
	},
	{
		name: "workers-sdk",
		title: "Cloudflare Workers SDK",
		tagline: "The Vitest plugin for Workers: resolving `vitest/worker` from the plugin itself.",
		body: [
			"`@cloudflare/vitest-plugin` resolves its runner's `vitest/worker` import from the plugin rather than the project root, fixing strict package-manager setups."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Cloudflare Workers", "Vitest"],
		url: pulls("cloudflare/workers-sdk"),
		homepage: "https://developers.cloudflare.com/workers/",
		started: 2026,
		ended: 2026,
		repositories: ["cloudflare/workers-sdk"],
		cover: "merge"
	},
	{
		name: "xstate",
		title: "XState",
		tagline: "The state-machine library: lazy inspection events in `@xstate/effect`.",
		body: [
			"`@xstate/effect` builds inspection events only while `actor.inspect()` has a subscriber, avoiding unnecessary work on hot paths."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["XState", "Effect"],
		url: pulls("statelyai/xstate"),
		homepage: "https://stately.ai/docs",
		started: 2026,
		ended: 2026,
		repositories: ["statelyai/xstate"],
		cover: "merge"
	},
	{
		name: "doltlite",
		title: "DoltLite",
		tagline: "Version-controlled SQLite: lock sidecar lookup on Windows verbatim paths.",
		body: [
			"Fixed lock sidecar path resolution when DoltLite opens a store through a Windows verbatim path, found while porting Quadratique to Windows."
		],
		points: [],
		shelf: "upstream",
		language: "C",
		stack: ["C", "SQLite", "DoltLite"],
		url: pulls("dolthub/doltlite"),
		homepage: "https://www.dolthub.com",
		started: 2026,
		ended: 2026,
		repositories: ["dolthub/doltlite"],
		cover: "merge"
	},
	{
		name: "elysia-node",
		title: "Elysia Node",
		tagline: "The Node.js adapter for Elysia: storing `app.server` so `app.stop()` works.",
		body: [
			"`@elysiajs/node` assigns `app.server` in `listen`, so calling `app.stop()` cleanly shuts down the HTTP server instead of throwing."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Elysia", "Node.js"],
		url: pulls("elysiajs/node"),
		started: 2026,
		ended: 2026,
		repositories: ["elysiajs/node"],
		cover: "merge"
	},
	{
		name: "bdo-data-extractor",
		title: "BDO Data Extractor",
		tagline:
			"A Go CLI for Black Desert client data: newer client versions and per-quest conditions.",
		body: [
			"Added decoding for Black Desert client versions 3464 and 3513 and attached each quest's own conditions cleanly in the extracted output."
		],
		points: [],
		shelf: "upstream",
		language: "Go",
		stack: ["Go"],
		url: pulls("iDevelopThings/bdo-data-extractor"),
		started: 2026,
		ended: 2026,
		repositories: ["iDevelopThings/bdo-data-extractor"],
		cover: "merge"
	},
	{
		name: "houdini",
		title: "Houdini",
		tagline: "The GraphQL client: support for the `using` keyword.",
		body: [
			"Houdini's compiler understands `using` declarations, TypeScript's explicit resource management."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Houdini", "GraphQL"],
		url: pulls("HoudiniGraphql/houdini"),
		started: 2024,
		ended: 2024,
		repositories: ["HoudiniGraphql/houdini"],
		cover: "merge"
	},
	{
		name: "vike",
		title: "Vike",
		tagline: "The Vite framework: a `defineVikeConfig` helper.",
		body: ["A helper that types a Vike configuration file, the way `defineConfig` does for Vite."],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Vike", "Vite"],
		url: pulls("vikejs/vike"),
		started: 2023,
		ended: 2023,
		repositories: ["vikejs/vike"],
		cover: "merge"
	},
	{
		name: "vercel-ai",
		title: "Vercel AI SDK",
		tagline: "The SDK's Nuxt example, streaming as it should.",
		body: [
			"The Nuxt example updated so that a response reaches the page as it is generated, rather than all at once."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Vercel AI", "Nuxt"],
		url: pulls("vercel/ai"),
		started: 2023,
		ended: 2023,
		repositories: ["vercel/ai"],
		cover: "merge"
	},
	{
		name: "vueuse",
		title: "VueUse",
		tagline: "`useElementBounding` measures when the component mounts.",
		body: [
			"`useElementBounding` calls `update` on mount, so the first read is the element's real box rather than zeros."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["VueUse", "Vue"],
		url: pulls("vueuse/vueuse"),
		started: 2022,
		ended: 2022,
		repositories: ["vueuse/vueuse"],
		cover: "merge"
	},
	{
		name: "postgres-js",
		title: "Postgres.js",
		tagline: "The Postgres client for JavaScript: its export conditions.",
		body: [
			"An update to the package's export conditions, which decide the build a runtime is given."
		],
		points: [],
		shelf: "upstream",
		language: "JavaScript",
		stack: ["Postgres.js"],
		url: pulls("porsager/postgres"),
		started: 2024,
		ended: 2024,
		repositories: ["porsager/postgres"],
		cover: "merge"
	},
	{
		name: "graphql-hive",
		title: "GraphQL Hive",
		tagline: "The schema registry's console: `crypto` by its `node:` specifier.",
		body: [
			"`crypto` imported as `node:crypto`, which runtimes other than Node need in order to resolve it."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["GraphQL Hive"],
		url: pulls("graphql-hive/console"),
		started: 2024,
		ended: 2024,
		repositories: ["graphql-hive/console"],
		cover: "merge"
	},
	{
		name: "drizzle-docs",
		title: "Drizzle ORM docs",
		tagline: "Upserts with composite indexes, documented.",
		body: [
			"A section of the documentation on upserting into a table whose conflict target is a composite index."
		],
		points: [],
		shelf: "upstream",
		language: "MDX",
		stack: ["Drizzle ORM"],
		url: pulls("drizzle-team/drizzle-orm-docs"),
		started: 2024,
		ended: 2024,
		repositories: ["drizzle-team/drizzle-orm-docs"],
		cover: "merge"
	},
	{
		name: "nuxtr",
		title: "Nuxtr",
		tagline: "The Nuxt extension for VS Code: PostCSS as a style language.",
		body: [
			"PostCSS added to the style languages the extension offers when it scaffolds a component."
		],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["VS Code", "Nuxt"],
		url: pulls("nuxtrdev/nuxtr-vscode"),
		started: 2023,
		ended: 2023,
		repositories: ["nuxtrdev/nuxtr-vscode"],
		cover: "merge"
	},
	{
		name: "cardano-index",
		title: "Cardano open source index",
		tagline: "A list of Cardano's open source projects: formatting and readability.",
		body: ["The index reformatted so that it reads as a list."],
		points: [],
		shelf: "upstream",
		language: "Markdown",
		stack: ["Cardano"],
		url: pulls("micahkendall/cardano-opensource-index"),
		started: 2023,
		ended: 2023,
		repositories: ["micahkendall/cardano-opensource-index"],
		cover: "merge"
	},
	{
		name: "edge-logger",
		title: "Baselime edge logger",
		tagline: "A logger for edge runtimes: typos in the readme.",
		body: ["Typos in the readme, fixed."],
		points: [],
		shelf: "upstream",
		language: "Markdown",
		stack: ["Baselime"],
		url: pulls("baselime/edge-logger"),
		started: 2024,
		ended: 2024,
		repositories: ["baselime/edge-logger"],
		cover: "merge"
	},
	{
		name: "firstcommit",
		title: "firstcommit.is",
		tagline: "Daniel Roe's first-commit finder: a typo in its description.",
		body: ["A typo in the description the page gives to search engines and link previews, fixed."],
		points: [],
		shelf: "upstream",
		language: "TypeScript",
		stack: ["Nuxt"],
		url: pulls("danielroe/firstcommit.is"),
		started: 2023,
		ended: 2023,
		repositories: ["danielroe/firstcommit.is"],
		cover: "merge"
	},
	{
		name: "eslint-plugin-replyguy",
		title: "eslint-plugin-replyguy",
		tagline: "A joke ESLint plugin: a rule against classes.",
		body: ["A `no-class` rule, for the reply guy who tells you not to use classes."],
		points: [],
		shelf: "upstream",
		language: "JavaScript",
		stack: ["ESLint"],
		url: pulls("jlengstorf/eslint-plugin-replyguy"),
		started: 2020,
		ended: 2020,
		repositories: ["jlengstorf/eslint-plugin-replyguy"],
		cover: "merge"
	},
	{
		name: "ream",
		title: "Ream",
		tagline: "A Vue framework from 2020: typos in the readme.",
		body: ["Typos in the readme, fixed."],
		points: [],
		shelf: "upstream",
		language: "Markdown",
		stack: ["Vue"],
		url: pulls("ream/ream"),
		started: 2020,
		ended: 2020,
		repositories: ["ream/ream"],
		cover: "merge"
	},
	{
		name: "prisma",
		title: "Prisma 1",
		tagline: "The first Prisma: a correction to the introspection guide.",
		body: ["A correction to the documentation of `prisma introspect`."],
		points: [],
		shelf: "upstream",
		language: "MDX",
		stack: ["Prisma"],
		url: pulls("prisma/prisma1"),
		started: 2019,
		ended: 2019,
		repositories: ["prisma/prisma1"],
		cover: "merge"
	},
	{
		name: "vue-docs",
		title: "Vue.js documentation",
		tagline: "The first pull request here: an example in the Vue 1 guide, corrected in 2015.",
		body: [
			"`this` for `self` in an example of the guide, in October 2015. The oldest merged pull request on the account."
		],
		points: [],
		shelf: "upstream",
		language: "Markdown",
		stack: ["Vue"],
		url: pulls("vuejs/v2.vuejs.org"),
		started: 2015,
		ended: 2015,
		repositories: ["vuejs/v2.vuejs.org"],
		cover: "merge"
	}
]
