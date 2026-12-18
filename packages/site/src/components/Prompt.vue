<script setup lang="ts">
/**
 * The prompt: a floating command bar over the bottom of the site.
 *
 * A native modal keeps focus here and the page underneath at its original size
 * without darkening or hiding the reading pane. Results and completions grow
 * upward above the input line, capped in height so the page stays visible.
 *
 * The commands are `shell/terminal.ts`; this component reads the index they run
 * over through Flamme, keeps the history, and carries out what a command asks.
 */
import { nextTick, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { applyTheme, setMouse, toggleTheme, useShell } from "../shell/shell.js"
import { useSiteIndex } from "../shell/site-index.js"
import { complete, run } from "../shell/terminal.js"

const shell = useShell()
const router = useRouter()
const index = useSiteIndex()

const dialog = ref<HTMLDialogElement | null>(null)
const results = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const line = ref("")
const output = ref("")
const cwd = ref("/")
const matches = ref<string[]>([])
const active = ref(0)

const history: string[] = []
let cursor = -1
let draft = ""

const close = () => {
	shell.dialog = null
}

const execute = (raw: string) => {
	const text = raw.trim()
	if (text === "") return
	history.unshift(text)
	if (history.length > 100) history.pop()
	cursor = -1

	const result = run(text, cwd.value, index.value)
	cwd.value = result.cwd
	output.value = result.output === "" ? "" : `❯ ${text}\n${result.output}`

	const action = result.action
	if (action === undefined) return
	switch (action.kind) {
		case "go":
			close()
			void router.push(action.href)
			break
		case "open":
			window.open(action.url, "_blank", "noopener,noreferrer")
			break
		case "theme":
			if (action.theme === "toggle") toggleTheme(shell)
			else applyTheme(shell, action.theme)
			break
		case "mouse":
			setMouse(shell, action.on)
			break
		case "clear":
			output.value = ""
			break
		case "exit":
			close()
			break
		default:
	}
}

const onSubmit = (command = line.value) => {
	execute(command)
	line.value = ""
	matches.value = []
	results.value?.scrollTo(0, 0)
	if (shell.dialog?.kind === "prompt") input.value?.focus()
}

const onInput = () => {
	matches.value = line.value.trim() === "" ? [] : complete(line.value, cwd.value, index.value)
	active.value = 0
}

/** Complete the word being typed with the highlighted candidate. */
const accept = (index = active.value) => {
	const choice = matches.value[index]
	if (choice === undefined) return
	const words = line.value.split(/\s+/)
	words[words.length - 1] = choice
	// A directory stays open for the next segment; anything else is a finished word.
	line.value = words.join(" ") + (choice.endsWith("/") ? "" : " ")
	onInput()
	input.value?.focus()
}

/** Up and Down walk the history, as in any shell; Down past the newest returns to the draft. */
const recall = (delta: number) => {
	if (history.length === 0) return
	if (cursor === -1) draft = line.value
	const next = cursor + delta
	if (next < -1 || next >= history.length) return
	cursor = next
	line.value = cursor === -1 ? draft : (history[cursor] ?? "")
	matches.value = []
	void nextTick(() => input.value?.setSelectionRange(line.value.length, line.value.length))
}

const onKeydown = (event: KeyboardEvent) => {
	if (event.isComposing) return
	if (event.key === "Tab") {
		if (matches.value.length === 0) onInput()
		if (matches.value.length === 0) return
		event.preventDefault()
		if (event.shiftKey)
			active.value = (active.value - 1 + matches.value.length) % matches.value.length
		else accept()
		return
	}
	if (event.key === "ArrowUp") {
		event.preventDefault()
		recall(1)
		return
	}
	if (event.key === "ArrowDown") {
		event.preventDefault()
		recall(-1)
		return
	}
	if (event.ctrlKey && (event.key === "n" || event.key === "p") && matches.value.length > 0) {
		event.preventDefault()
		const step = event.key === "n" ? 1 : -1
		active.value = (active.value + step + matches.value.length) % matches.value.length
		return
	}
	if (event.ctrlKey && event.key === "l") {
		event.preventDefault()
		output.value = ""
		return
	}
	if (event.key === "PageDown" || event.key === "PageUp") {
		event.preventDefault()
		const pane = results.value
		if (pane) pane.scrollBy(0, pane.clientHeight * (event.key === "PageDown" ? 1 : -1))
	}
}

watch(
	[matches, active],
	() => {
		if (matches.value.length > 0)
			results.value?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" })
	},
	{ flush: "post" }
)

// A phone keyboard can resize and pan the visual viewport without changing 100dvh.
watch(
	() => shell.dialog,
	(state, _, cleanup) => {
		const element = dialog.value
		if (element === null || state?.kind !== "prompt") return
		const viewport = window.visualViewport
		const fit = () => {
			if (!viewport) return
			element.style.top = `${viewport.offsetTop}px`
			element.style.height = `${viewport.height}px`
			const keyboardOpen = window.innerHeight - viewport.height > 120
			element.dataset["keyboard"] = keyboardOpen ? "true" : "false"
		}
		fit()
		viewport?.addEventListener("resize", fit)
		viewport?.addEventListener("scroll", fit)
		element.showModal()
		input.value?.focus()
		if (state.help) onSubmit("help")
		cleanup(() => {
			viewport?.removeEventListener("resize", fit)
			viewport?.removeEventListener("scroll", fit)
			element.style.top = ""
			element.style.height = ""
			delete element.dataset["keyboard"]
			element.close()
			matches.value = []
			line.value = ""
			output.value = ""
			cursor = -1
		})
	}
)
</script>

<template>
	<Teleport to="body">
		<dialog
			ref="dialog"
			class="Console"
			aria-modal="true"
			data-prompt
			aria-labelledby="prompt-title"
			@cancel.prevent="close"
			@click.self="close">
			<section class="Sheet CommandSheet">
				<header class="Heading">
					<div class="HeadingLead">
						<h2 id="prompt-title" class="Overline label">Prompt</h2>
						<div v-if="!output && matches.length === 0" class="Examples" aria-label="Examples">
							<button
								v-for="example of ['help', 'ls', 'grep plato']"
								:key="example"
								type="button"
								class="Example"
								@click="onSubmit(example)">
								{{ example }}
							</button>
						</div>
					</div>
					<button type="button" class="Close" @click="close"><kbd>esc</kbd> Close</button>
				</header>

				<div v-if="matches.length > 0 || output" ref="results" class="Results">
					<ul v-if="matches.length > 0" class="Matches" aria-label="Completions">
						<li v-for="(match, i) of matches" :key="match">
							<button type="button" class="Match" :data-active="i === active" @click="accept(i)">
								{{ match }}
							</button>
						</li>
					</ul>
					<pre v-else-if="output" class="Out" role="status">{{ output }}</pre>
				</div>

				<form class="Line" @submit.prevent="onSubmit()">
					<label class="visually-hidden" for="prompt-input">Command</label>
					<span class="Where" aria-hidden="true">{{ cwd }}</span>
					<span class="Sign" aria-hidden="true">❯</span>
					<input
						id="prompt-input"
						ref="input"
						v-model="line"
						class="Input"
						type="text"
						name="command"
						autocomplete="off"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						enterkeyhint="go"
						placeholder="help · ls · grep plato"
						@input="onInput"
						@keydown="onKeydown" />
					<button class="Run" type="submit" aria-label="Run command">Run ↵</button>
				</form>
			</section>
		</dialog>
	</Teleport>
</template>

<style scoped>
.Console:not([open]) {
	display: none;
}

/* Float near the bottom over the clear page: no scrim, no blur, no layout shift. */
.Console {
	position: fixed;
	inset: 0;
	z-index: 30;
	display: grid;
	grid-template: minmax(0, 1fr) / minmax(0, 1fr);
	align-items: end;
	justify-items: center;
	width: 100%;
	height: 100dvh;
	max-width: none;
	max-height: none;
	margin: 0;
	padding: var(--spacing_fluid-tight-space-tight-l) var(--spacing_fluid-gutter-space-gutter-s)
		calc(3.75rem + env(safe-area-inset-bottom));
	border: 0;
	background: transparent;
	color: var(--ink);
}

.Console::backdrop {
	background: transparent;
}

.Console[data-keyboard="true"] {
	padding-bottom: var(--spacing_fluid-tight-space-tight-s);
}

.CommandSheet {
	width: min(100%, 48rem);
	max-height: min(46dvh, 24rem);
	min-height: 0;
	gap: var(--spacing_fluid-tight-space-tight-s);
	padding: var(--spacing_fluid-tight-space-tight-m);
	border: var(--spacing-size-rule) double var(--rule-strong);
	background: var(--surface);
	box-shadow:
		0 0 0 var(--spacing-size-hairline) var(--paper),
		0 0.75rem 2.5rem rgb(0 0 0 / 42%);
	font-size: var(--typography_fluid-micro-font-size-micro-m);
}

.Heading,
.HeadingLead,
.Examples,
.Line,
.Close {
	display: flex;
	align-items: center;
	gap: var(--spacing_fluid-tight-space-tight-s);
}

.Heading {
	justify-content: space-between;
	gap: var(--spacing_fluid-tight-space-tight-m);
}

.HeadingLead {
	min-width: 0;
	flex-wrap: wrap;
	gap: 0.35rem var(--spacing_fluid-tight-space-tight-m);
}

.Examples {
	flex-wrap: wrap;
	gap: 0.35rem;
}

.Example {
	padding: 0.12em 0.55em;
	border: var(--spacing-size-hairline) solid var(--rule-strong);
	color: var(--muted);
	font-size: var(--typography_fluid-micro-font-size-micro-s);
	line-height: 1.45;
}

.Example:hover,
.Example:focus-visible {
	background: var(--sunk);
	border-color: var(--accent);
	color: var(--accent);
}

.Close,
.Run {
	flex: none;
	color: var(--muted);
	font-size: var(--typography_fluid-micro-font-size-micro-s);
	letter-spacing: 0.1em;
	text-transform: uppercase;
}

.Close kbd {
	padding-inline: 0.35em;
	border: var(--spacing-size-hairline) solid var(--faint);
	border-bottom-width: 2px;
	font: inherit;
}

.Close:hover {
	color: var(--accent);
}

.Line {
	flex: none;
	padding: 0.3rem 0.3rem 0.3rem var(--spacing_fluid-tight-space-tight-m);
	border: var(--spacing-size-hairline) solid var(--faint);
	background: var(--paper);
	font-size: 1rem;
}

.Line:focus-within {
	border-color: var(--accent);
	box-shadow: inset var(--spacing-size-rule) 0 var(--accent);
}

.Where {
	color: var(--muted);
}

.Sign {
	color: var(--accent);
}

.Input {
	flex: 1;
	min-width: 0;
	padding: 0;
	border: 0;
	background: none;
	color: var(--ink);
	font: inherit;
	outline: none;
	caret-color: var(--accent);
}

.Input::placeholder {
	color: var(--faint);
	text-overflow: ellipsis;
}

.Run {
	padding: 0.4rem 0.65rem;
	background: var(--accent);
	color: var(--accent-ink);
}

.Results {
	min-height: 0;
	max-height: min(32dvh, 16rem);
	padding-top: var(--spacing_fluid-tight-space-tight-xs);
	border-top: var(--spacing-size-hairline) solid var(--rule);
	overflow-y: auto;
	overscroll-behavior: contain;
	overflow-wrap: anywhere;
}

.Out {
	font: inherit;
	line-height: 1.5;
	white-space: pre-wrap;
}

.Out::first-line {
	color: var(--accent);
	font-weight: var(--typography-weight-body-bold);
}

.Matches {
	display: flex;
	flex-wrap: wrap;
	gap: var(--spacing_fluid-tight-space-tight-s);
}

.Match {
	padding: 0.3em 0.7em;
	border: var(--spacing-size-hairline) solid var(--faint);
	color: var(--muted);
}

.Match[data-active="true"],
.Match:hover {
	background: var(--sunk);
	border-color: var(--accent);
	color: var(--accent);
}

@media (max-width: 40rem), (max-height: 32rem) {
	.Console {
		padding: max(var(--spacing_fluid-tight-space-tight-m), env(safe-area-inset-top))
			var(--spacing_fluid-tight-space-tight-m) calc(3.4rem + env(safe-area-inset-bottom));
	}

	.CommandSheet {
		max-height: min(52dvh, 22rem);
		padding: var(--spacing_fluid-tight-space-tight-s) var(--spacing_fluid-tight-space-tight-m);
	}

	.Results {
		max-height: min(34dvh, 14rem);
	}

	.Close kbd {
		display: none;
	}

	.Close {
		padding-block: 0.25rem;
	}

	.Where {
		font-size: var(--typography_fluid-micro-font-size-micro-s);
	}
}
</style>
